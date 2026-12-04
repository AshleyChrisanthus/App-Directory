import type { BookmarkEntry } from '../../types';
import { state } from '../../core/state';
import { saveEntries, migrateEntry } from '../../core/storage';
import { getAllCategories } from '../categories/manager';
import { showToast, ensureProtocol } from '../../utils/dom';
import { syncSettingsFromExtension } from '../settings/manager';
import { getEntryFolderIds } from '../../utils/collections';

let isExtensionSyncInitialized = false;
let currentOnDataChanged: (() => void) | null = null;
const recentlyProcessedBookmarks = new Map<string, number>();
const MAX_EXTENSION_CACHED_DATA_URI_LENGTH = 8192;

function sanitizeIconUrlForExtensionCache(iconUrl: string | null | undefined, entryUrl: string): string | null {
  if (!iconUrl) return null;
  if (iconUrl.startsWith('data:') && iconUrl.length > MAX_EXTENSION_CACHED_DATA_URI_LENGTH) {
    try {
      const origin = new URL(entryUrl).origin;
      return `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(origin)}&size=64`;
    } catch {
      return null;
    }
  }
  return iconUrl;
}

function isDuplicateBookmark(key: string): boolean {
  const now = Date.now();
  const lastTime = recentlyProcessedBookmarks.get(key);
  if (lastTime && now - lastTime < 1500) {
    return true;
  }
  recentlyProcessedBookmarks.set(key, now);

  // Tidy up older entries
  if (recentlyProcessedBookmarks.size > 100) {
    for (const [k, time] of recentlyProcessedBookmarks) {
      if (now - time > 5000) {
        recentlyProcessedBookmarks.delete(k);
      }
    }
  }
  return false;
}

export function initExtensionSync(onDataChanged: () => void): void {
  currentOnDataChanged = onDataChanged;

  if (isExtensionSyncInitialized) {
    return;
  }
  isExtensionSyncInitialized = true;

  const broadcastState = (): void => {
    if (typeof window === 'undefined' || typeof window.postMessage !== 'function') return;
    try {
      window.postMessage({
        type: 'APP_DIRECTORY_SYNC_RESPONSE',
        folders: (state.folders || []).map(f => ({
          id: f.id,
          name: f.name,
          icon: f.icon || '📁',
          color: f.color || '#0a84ff'
        })),
        categories: getAllCategories(),
        entries: (state.entries || []).map(e => {
          const folderIds = getEntryFolderIds(e);
          return {
            id: e.id,
            name: e.name,
            url: e.url,
            icon: e.icon || null,
            iconUrl: sanitizeIconUrlForExtensionCache(e.iconUrl, e.url),
            categories: e.categories || [],
            folderIds,
            folderId: folderIds[0] || null,
            hiddenFromMain: Boolean(e.hiddenFromMain),
            dateAdded: e.dateAdded,
            description: e.description || '',
            visitCount: e.visitCount || 0,
            isFavorite: !!e.isFavorite
          };
        })
      }, '*');
    } catch (_) {}
  };

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('message', async (event: MessageEvent) => {
    if (!event.data || typeof event.data !== 'object') return;

    const { type, entry, entries } = event.data;

    if (type === 'APP_DIRECTORY_PING' || type === 'APP_DIRECTORY_GET_STATE') {
      broadcastState();
    } else if (type === 'APP_DIRECTORY_EXTENSION_SETTINGS' && event.data.settings) {
      syncSettingsFromExtension(event.data.settings);
    } else if (type === 'APP_DIRECTORY_NEW_BOOKMARK' && entry) {
      const migrated = migrateEntry(entry);
      if (!migrated) return;

      const dedupeKey = migrated.id || migrated.url;
      if (dedupeKey && isDuplicateBookmark(dedupeKey)) {
        if (typeof window !== 'undefined' && typeof window.postMessage === 'function') {
          window.postMessage({
            type: 'APP_DIRECTORY_SAVE_SUCCESS',
            id: migrated.id
          }, '*');
        }
        return;
      }

      const existingIdx = state.entries.findIndex(e => e.id === migrated.id || e.url === migrated.url);
      if (existingIdx !== -1) {
        state.entries[existingIdx] = migrated;
      } else {
        state.entries.unshift(migrated);
      }

      await saveEntries(state.entries);
      if (currentOnDataChanged) {
        currentOnDataChanged();
      }
      showToast(`Added "${migrated.name}" from extension!`);

      if (typeof window !== 'undefined' && typeof window.postMessage === 'function') {
        window.postMessage({
          type: 'APP_DIRECTORY_SAVE_SUCCESS',
          id: migrated.id
        }, '*');
      }
    } else if (type === 'APP_DIRECTORY_INGEST_PENDING' && Array.isArray(entries) && entries.length > 0) {
      let addedCount = 0;
      let updatedCount = 0;
      let lastAddedName = '';
      let lastUpdatedName = '';

      for (const raw of entries) {
        if (!raw || typeof raw !== 'object') continue;
        const op = raw.__pendingOp === 'update' ? 'update' : 'create';
        const cleanRaw = { ...raw };
        delete cleanRaw.__pendingOp;

        if (op === 'update') {
          if (!cleanRaw.id || !cleanRaw.url) continue;
          const dedupeKey = `update:${cleanRaw.id}:${cleanRaw.dateModified || cleanRaw.url}`;
          if (isDuplicateBookmark(dedupeKey)) {
            continue;
          }
          const match = state.entries.find(e => e.id === cleanRaw.id);
          if (match) {
            const nextUrl = ensureProtocol(String(cleanRaw.url).trim()) || String(cleanRaw.url).trim();
            match.url = nextUrl;
            if (typeof cleanRaw.name === 'string' && cleanRaw.name.trim()) {
              match.name = cleanRaw.name.trim();
            }
            if (typeof cleanRaw.description === 'string') {
              match.description = cleanRaw.description;
            }
            if ('iconUrl' in cleanRaw && cleanRaw.iconUrl) {
              match.iconUrl = cleanRaw.iconUrl;
              delete match.icon;
              match.customIcon = false;
            }
            match.dateModified = cleanRaw.dateModified || new Date().toISOString();
            delete match.health;
            updatedCount++;
            lastUpdatedName = match.name;
          }
          continue;
        }

        const item = migrateEntry(cleanRaw);
        if (!item) continue;
        const dedupeKey = item.id || item.url;
        if (dedupeKey && isDuplicateBookmark(`create:${dedupeKey}`)) {
          continue;
        }
        const exists = state.entries.some(e => e.id === item.id || e.url === item.url);
        if (!exists) {
          state.entries.unshift(item);
          addedCount++;
          lastAddedName = item.name;
        }
      }

      if (addedCount > 0 || updatedCount > 0) {
        await saveEntries(state.entries);
        if (currentOnDataChanged) {
          currentOnDataChanged();
        }
        if (addedCount > 0 && updatedCount > 0) {
          showToast(`Synced ${addedCount} new & ${updatedCount} updated bookmark${updatedCount !== 1 ? 's' : ''} from extension!`);
        } else if (updatedCount === 1 && lastUpdatedName) {
          showToast(`Updated "${lastUpdatedName}" link from extension!`);
        } else if (updatedCount > 1) {
          showToast(`Updated ${updatedCount} bookmarks from extension!`);
        } else if (addedCount === 1 && lastAddedName) {
          showToast(`Added "${lastAddedName}" from extension!`);
        } else {
          showToast(`Imported ${addedCount} bookmarks from extension!`);
        }
      }

      if (typeof window !== 'undefined' && typeof window.postMessage === 'function') {
        window.postMessage({
          type: 'APP_DIRECTORY_INGEST_SUCCESS',
          entryIds: entries.map((e: any) => e.id).filter(Boolean)
        }, '*');
      }
    } else if (type === 'APP_DIRECTORY_RECORD_VISIT' && (event.data.id || event.data.url)) {
      const match = state.entries.find(e => (event.data.id && e.id === event.data.id) || (event.data.url && e.url === event.data.url));
      if (match) {
        match.visitCount = (match.visitCount || 0) + 1;
        match.lastVisited = new Date().toISOString();
        await saveEntries(state.entries);
        if (currentOnDataChanged) {
          currentOnDataChanged();
        }
      }
    }
  });
  }

  // Announce readiness so the bridge knows App Directory is active
  setTimeout(broadcastState, 200);

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        broadcastState();
      }
    });
  }

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('focus', () => {
      broadcastState();
    });
  }
}
