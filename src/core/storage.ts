import type { BookmarkEntry, Folder } from '../types';
import { STORAGE_KEY, STORAGE_FOLDERS_KEY, DEFAULT_FOLDERS } from './constants';
import { state } from './state';
import { getEntryFolderIds, syncLegacyFolderFields } from '../utils/collections';
import {
  openAppDB,
  idbGetAllEntries,
  idbSetAllEntries,
  idbPutEntry,
  idbPutEntriesBatch,
  idbDeleteEntry,
  idbGetAllFolders,
  idbSetAllFolders,
  idbPutFolder,
  idbPutFoldersBatch,
  idbDeleteFolder
} from './idb';

export interface SaveOptions {
  notify?: boolean;
  skipPush?: boolean;
}

const mutationListeners = new Set<() => void>();

export function registerEntriesMutationListener(listener: () => void): () => void {
  mutationListeners.add(listener);
  return () => mutationListeners.delete(listener);
}

function emitEntriesMutated(): void {
  mutationListeners.forEach(fn => {
    try { fn(); } catch (_) {}
  });
}

function notifySyncManager(skipPush?: boolean): void {
  if (skipPush) return;
  try {
    const mgr = (window as any).__APP_SYNC_MANAGER__;
    if (typeof mgr !== 'undefined') {
      if (typeof mgr.markDirty === 'function') {
        mgr.markDirty();
      }
      mgr.schedulePush();
    }
  } catch (_) {}
}

const MIGRATED_FLAG_KEY = 'appDirectory_idb_migrated';

let broadcastChannel: BroadcastChannel | null = null;
try {
  if (typeof BroadcastChannel !== 'undefined') {
    broadcastChannel = new BroadcastChannel('app_directory_sync_v1');
  }
} catch (_) {}

export function notifyOtherTabs(type: 'SYNC_DATA' | 'SYNC_THEME' = 'SYNC_DATA'): void {
  if (broadcastChannel) {
    try {
      broadcastChannel.postMessage({ type });
    } catch (_) {}
  }
}

export function onBroadcastMessage(
  handler: (data: { type: string }) => void
): void {
  if (broadcastChannel) {
    broadcastChannel.onmessage = (event: MessageEvent) => {
      if (event.data) {
        handler(event.data);
      }
    };
  }
}

export function normalizeVisitCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

export function migrateEntry(entry: any): BookmarkEntry | null {
  if (!entry || typeof entry !== 'object') return null;
  const rawUrl = typeof entry.url === 'string' ? entry.url.trim() : '';
  if (rawUrl && !/^https?:\/\//i.test(rawUrl) && /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(rawUrl)) {
    return null;
  }
  if (rawUrl) {
    try {
      const candidate = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
      const parsed = new URL(candidate);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return null;
      }
      entry.url = parsed.href;
    } catch {
      return null;
    }
  }
  entry.visitCount = normalizeVisitCount(entry.visitCount);
  if (!entry.id) {
    entry.id = 'entry_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);
  }
  if (!entry.categories) {
    if (entry.category && typeof entry.category === 'string') {
      entry.categories = [entry.category.trim()];
    } else {
      entry.categories = [];
    }
  }
  delete entry.category;

  // Unify and deduplicate icon/iconUrl to prevent quota exhaustion
  if (entry.iconUrl || entry.icon) {
    entry.iconUrl = entry.iconUrl || entry.icon;
    if (entry.icon && (entry.icon === entry.iconUrl || !entry.customIcon)) {
      delete entry.icon;
    }
  }

  // Migrate single folderId -> folderIds[] and enforce orphan auto-unhide
  const folderIds = getEntryFolderIds(entry);
  syncLegacyFolderFields(entry, folderIds, Boolean(entry.hiddenFromMain));

  return entry as BookmarkEntry;
}

export function getLatestStoredEntries(): BookmarkEntry[] {
  if (state.entries && state.entries.length > 0) {
    return [...state.entries];
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list) && list.length > 0) {
        return list.map(migrateEntry).filter(Boolean) as BookmarkEntry[];
      }
    }
  } catch (_) {}
  return [...(state.entries || [])];
}

export function mergeEntries(localList: BookmarkEntry[], diskList: BookmarkEntry[]): BookmarkEntry[] {
  const map = new Map<string, BookmarkEntry>();

  // 1. Index all disk entries
  for (const item of diskList) {
    if (item && item.id) {
      map.set(item.id, item);
    }
  }

  // 2. Merge local entries
  for (const item of localList) {
    if (!item || !item.id) continue;
    if (!map.has(item.id)) {
      map.set(item.id, item);
    } else {
      const diskItem = map.get(item.id)!;
      const localMod = new Date((item as any).dateModified || item.dateAdded || 0).getTime();
      const diskMod = new Date((diskItem as any).dateModified || diskItem.dateAdded || 0).getTime();
      if (localMod >= diskMod) {
        map.set(item.id, item);
      }
    }
  }

  return Array.from(map.values());
}

/**
 * Initialize storage system.
 * Transparently migrates any legacy localStorage data to IndexedDB.
 * Reads entries and folders into in-memory state.
 */
export async function initStorage(): Promise<void> {
  try {
    await openAppDB();

    let entries = await idbGetAllEntries();
    let folders = await idbGetAllFolders();

    if (entries.length > 0) {
      let needsMigrationWrite = false;
      entries = entries
        .map(raw => {
          const rawAny = raw as any;
          const hadFolderIds = Array.isArray(rawAny?.folderIds);
          const normalizedIds = getEntryFolderIds(rawAny);
          const expectedLegacyId = normalizedIds[0] ?? null;
          const rawFolderId = rawAny?.folderId || null;
          const hadOrphanHidden = Boolean(rawAny?.hiddenFromMain) && normalizedIds.length === 0;
          const hadDirtyIds = hadFolderIds && rawAny.folderIds.length !== normalizedIds.length;
          if (!hadFolderIds || rawFolderId !== expectedLegacyId || hadOrphanHidden || hadDirtyIds) {
            needsMigrationWrite = true;
          }
          return migrateEntry({ ...rawAny });
        })
        .filter(Boolean) as BookmarkEntry[];

      if (needsMigrationWrite) {
        await idbSetAllEntries(entries);
      }
    }

    const alreadyMigrated = localStorage.getItem(MIGRATED_FLAG_KEY) === 'true';

    // Auto-migrate from localStorage if IDB has no entries and we haven't migrated yet
    if (entries.length === 0 && !alreadyMigrated) {
      try {
        const rawEntries = localStorage.getItem(STORAGE_KEY);
        if (rawEntries) {
          const parsed = JSON.parse(rawEntries);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const migrated = parsed.map(migrateEntry).filter(Boolean) as BookmarkEntry[];
            if (migrated.length > 0) {
              await idbSetAllEntries(migrated);
              entries = migrated;
              console.log(`[Storage] Auto-migrated ${entries.length} entries from localStorage to IndexedDB.`);
            }
          }
        }
      } catch (err) {
        console.warn('[Storage] Error reading localStorage during entries migration:', err);
      }
    }

    // Auto-migrate folders or set defaults
    if (folders.length === 0) {
      try {
        const rawFolders = localStorage.getItem(STORAGE_FOLDERS_KEY);
        if (rawFolders) {
          const parsed = JSON.parse(rawFolders);
          if (Array.isArray(parsed) && parsed.length > 0) {
            await idbSetAllFolders(parsed);
            folders = parsed;
            console.log(`[Storage] Auto-migrated ${folders.length} folders from localStorage to IndexedDB.`);
          }
        }
      } catch (err) {
        console.warn('[Storage] Error reading localStorage during folders migration:', err);
      }

      if (folders.length === 0) {
        folders = [...DEFAULT_FOLDERS];
        await idbSetAllFolders(folders);
      }
    }

    // Free up localStorage quota after migration
    if (!alreadyMigrated && (entries.length > 0 || folders.length > 0)) {
      try {
        localStorage.setItem(MIGRATED_FLAG_KEY, 'true');
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(STORAGE_FOLDERS_KEY);
      } catch (_) {}
    }

    state.entries = entries;
    state.folders = folders;
    emitEntriesMutated();
  } catch (err) {
    console.error('[Storage] IndexedDB initialization failed, falling back to localStorage:', err);
    // Fallback if IndexedDB is disabled
    loadFallbackFromLocalStorage();
    emitEntriesMutated();
  }
}

function loadFallbackFromLocalStorage(): void {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    state.entries = Array.isArray(list) ? (list.map(migrateEntry).filter(Boolean) as BookmarkEntry[]) : [];
  } catch {
    state.entries = [];
  }

  try {
    const rawF = localStorage.getItem(STORAGE_FOLDERS_KEY);
    const fList = rawF ? JSON.parse(rawF) : null;
    state.folders = Array.isArray(fList) && fList.length > 0 ? fList : [...DEFAULT_FOLDERS];
  } catch {
    state.folders = [...DEFAULT_FOLDERS];
  }
}

/**
 * Reload state from IndexedDB (e.g. after receiving SYNC_DATA from another tab).
 */
export async function reloadFromStorage(): Promise<void> {
  try {
    const [entries, folders] = await Promise.all([idbGetAllEntries(), idbGetAllFolders()]);
    state.entries = entries.map(e => migrateEntry({ ...e })).filter(Boolean) as BookmarkEntry[];
    emitEntriesMutated();
    if (folders && folders.length > 0) {
      state.folders = folders;
    }
  } catch (err) {
    console.warn('[Storage] Failed to reload from IndexedDB:', err);
  }
}

export function loadEntries(): BookmarkEntry[] {
  return state.entries;
}

export function saveEntries(targetList: BookmarkEntry[] | null = null, options: SaveOptions = {}): Promise<void> {
  if (targetList) {
    state.entries = targetList;
  } else if (!state.entries) {
    state.entries = [];
  }
  emitEntriesMutated();

  // Persist to IndexedDB asynchronously
  return idbSetAllEntries(state.entries)
    .then(() => {
      if (options.notify !== false) notifyOtherTabs('SYNC_DATA');
      notifySyncManager(options.skipPush);
    })
    .catch((err) => {
      console.error('[Storage] Failed to save entries to IndexedDB:', err);
      // Fallback attempt to localStorage if IndexedDB failed
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.entries));
      } catch (_) {}
    });
}

export function saveEntry(entry: BookmarkEntry, options: SaveOptions = {}): Promise<void> {
  if (!state.entries) state.entries = [];
  const idx = state.entries.findIndex(e => e.id === entry.id);
  if (idx !== -1) {
    state.entries[idx] = entry;
  } else {
    state.entries.push(entry);
  }
  emitEntriesMutated();

  return idbPutEntry(entry)
    .then(() => {
      if (options.notify !== false) notifyOtherTabs('SYNC_DATA');
      notifySyncManager(options.skipPush);
    })
    .catch((err) => {
      console.error('[Storage] Failed to save entry to IndexedDB:', err);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.entries));
      } catch (_) {}
    });
}

export function deleteStoredEntry(id: string, options: SaveOptions = {}): Promise<void> {
  if (!state.entries) state.entries = [];
  state.entries = state.entries.filter(e => e.id !== id);
  emitEntriesMutated();

  return idbDeleteEntry(id)
    .then(() => {
      if (options.notify !== false) notifyOtherTabs('SYNC_DATA');
      notifySyncManager(options.skipPush);
    })
    .catch((err) => {
      console.error('[Storage] Failed to delete entry from IndexedDB:', err);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.entries));
      } catch (_) {}
    });
}

export function saveEntriesBatch(entries: BookmarkEntry[], options: SaveOptions = {}): Promise<void> {
  if (!state.entries) state.entries = [];
  if (entries.length === 0) return Promise.resolve();

  const indexMap = new Map<string, number>();
  for (let i = 0; i < state.entries.length; i++) {
    indexMap.set(state.entries[i].id, i);
  }
  for (const entry of entries) {
    const idx = indexMap.get(entry.id);
    if (idx !== undefined) {
      state.entries[idx] = entry;
    } else {
      indexMap.set(entry.id, state.entries.length);
      state.entries.push(entry);
    }
  }
  emitEntriesMutated();

  return idbPutEntriesBatch(entries)
    .then(() => {
      if (options.notify !== false) notifyOtherTabs('SYNC_DATA');
      notifySyncManager(options.skipPush);
    })
    .catch((err) => {
      console.error('[Storage] Failed to save entries batch to IndexedDB:', err);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.entries));
      } catch (_) {}
    });
}

export function loadFolders(): Folder[] {
  return state.folders;
}

export function saveFolders(
  data: Folder[] = state.folders,
  notifyOrOptions: boolean | SaveOptions = true
): Promise<void> {
  const options: SaveOptions =
    typeof notifyOrOptions === 'boolean' ? { notify: notifyOrOptions } : notifyOrOptions;
  state.folders = data;
  return idbSetAllFolders(state.folders)
    .then(() => {
      if (options.notify !== false) notifyOtherTabs('SYNC_DATA');
      notifySyncManager(options.skipPush);
    })
    .catch((err) => {
      console.error('[Storage] Failed to save folders to IndexedDB:', err);
      try {
        localStorage.setItem(STORAGE_FOLDERS_KEY, JSON.stringify(state.folders));
      } catch (_) {}
    });
}

export function saveFolder(folder: Folder, options: SaveOptions = {}): Promise<void> {
  if (!state.folders) state.folders = [];
  const idx = state.folders.findIndex(f => f.id === folder.id);
  if (idx !== -1) {
    state.folders[idx] = folder;
  } else {
    state.folders.push(folder);
  }
  return idbPutFolder(folder)
    .then(() => {
      if (options.notify !== false) notifyOtherTabs('SYNC_DATA');
      notifySyncManager(options.skipPush);
    })
    .catch((err) => {
      console.error('[Storage] Failed to save folder to IndexedDB:', err);
      try {
        localStorage.setItem(STORAGE_FOLDERS_KEY, JSON.stringify(state.folders));
      } catch (_) {}
    });
}

export function saveFoldersBatch(folders: Folder[], options: SaveOptions = {}): Promise<void> {
  if (!state.folders) state.folders = [];
  if (folders.length === 0) return Promise.resolve();

  const indexMap = new Map<string, number>();
  for (let i = 0; i < state.folders.length; i++) {
    indexMap.set(state.folders[i].id, i);
  }
  for (const folder of folders) {
    const idx = indexMap.get(folder.id);
    if (idx !== undefined) {
      state.folders[idx] = folder;
    } else {
      indexMap.set(folder.id, state.folders.length);
      state.folders.push(folder);
    }
  }
  return idbPutFoldersBatch(folders)
    .then(() => {
      if (options.notify !== false) notifyOtherTabs('SYNC_DATA');
      notifySyncManager(options.skipPush);
    })
    .catch((err) => {
      console.error('[Storage] Failed to save folders batch to IndexedDB:', err);
      try {
        localStorage.setItem(STORAGE_FOLDERS_KEY, JSON.stringify(state.folders));
      } catch (_) {}
    });
}

export function deleteStoredFolder(id: string, options: SaveOptions = {}): Promise<void> {
  if (!state.folders) state.folders = [];
  state.folders = state.folders.filter(f => f.id !== id);
  return idbDeleteFolder(id)
    .then(() => {
      if (options.notify !== false) notifyOtherTabs('SYNC_DATA');
      notifySyncManager(options.skipPush);
    })
    .catch((err) => {
      console.error('[Storage] Failed to delete folder from IndexedDB:', err);
      try {
        localStorage.setItem(STORAGE_FOLDERS_KEY, JSON.stringify(state.folders));
      } catch (_) {}
    });
}
