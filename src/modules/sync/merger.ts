import type { BookmarkEntry, Folder } from '../../types';
import type { DecryptedSyncPayload, SyncTombstone } from './types';
import { getEntryFolderIds, syncLegacyFolderFields, SPECIAL_FOLDER_IDS } from '../../utils/collections';
import { sanitizeHttpUrl } from '../../utils/dom';
import { normalizeVisitCount } from '../../core/storage';

const TOMBSTONE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export function pruneTombstones(tombstones: SyncTombstone[]): SyncTombstone[] {
  const cutoff = Date.now() - TOMBSTONE_MAX_AGE_MS;
  return tombstones.filter((t) => {
    const time = new Date(t.deletedAt).getTime();
    return !isNaN(time) && time > cutoff;
  });
}

function entriesEqual(a: BookmarkEntry, b: BookmarkEntry): boolean {
  const aIcon = a.iconUrl || a.icon || '';
  const bIcon = b.iconUrl || b.icon || '';
  const aUrl = sanitizeHttpUrl(a.url) || a.url || '';
  const bUrl = sanitizeHttpUrl(b.url) || b.url || '';
  const aHealth = a.health ? `${a.health.status}|${a.health.code ?? ''}|${a.health.error ?? ''}|${a.health.lastChecked ?? ''}` : '';
  const bHealth = b.health ? `${b.health.status}|${b.health.code ?? ''}|${b.health.error ?? ''}|${b.health.lastChecked ?? ''}` : '';
  return (
    a.id === b.id &&
    a.name === b.name &&
    aUrl === bUrl &&
    JSON.stringify(getEntryFolderIds(a)) === JSON.stringify(getEntryFolderIds(b)) &&
    Boolean(a.hiddenFromMain) === Boolean(b.hiddenFromMain) &&
    Boolean(a.isFavorite) === Boolean(b.isFavorite) &&
    (a.description || '') === (b.description || '') &&
    ((a as any).dateModified || '') === ((b as any).dateModified || '') &&
    JSON.stringify(a.categories || []) === JSON.stringify(b.categories || []) &&
    normalizeVisitCount(a.visitCount) === normalizeVisitCount(b.visitCount) &&
    (a.lastVisited || '') === (b.lastVisited || '') &&
    aIcon === bIcon &&
    aHealth === bHealth
  );
}

function foldersEqual(a: Folder, b: Folder): boolean {
  return (
    a.id === b.id &&
    a.name === b.name &&
    (a.icon || '') === (b.icon || '') &&
    (a.color || '') === (b.color || '') &&
    ((a as any).dateModified || '') === ((b as any).dateModified || '')
  );
}

function entrySetsEqual(
  aList: BookmarkEntry[],
  bList: BookmarkEntry[]
): boolean {
  if (aList.length !== bList.length) return false;
  const bMap = new Map<string, BookmarkEntry>();
  for (const b of bList) {
    if (b && b.id) bMap.set(b.id, b);
  }
  if (bMap.size !== aList.length) return false;
  for (const a of aList) {
    const b = bMap.get(a.id);
    if (!b || !entriesEqual(a, b)) return false;
  }
  return true;
}

function folderSetsEqual(aList: Folder[], bList: Folder[]): boolean {
  if (aList.length !== bList.length) return false;
  const bMap = new Map<string, Folder>();
  for (const b of bList) {
    if (b && b.id) bMap.set(b.id, b);
  }
  if (bMap.size !== aList.length) return false;
  for (const a of aList) {
    const b = bMap.get(a.id);
    if (!b || !foldersEqual(a, b)) return false;
  }
  return true;
}

function tombstoneSetsEqual(aList: SyncTombstone[], bList: SyncTombstone[]): boolean {
  if (aList.length !== bList.length) return false;
  const bMap = new Map<string, string>();
  for (const b of bList) {
    if (b && b.id) bMap.set(b.id, b.deletedAt);
  }
  if (bMap.size !== aList.length) return false;
  for (const a of aList) {
    if (bMap.get(a.id) !== a.deletedAt) return false;
  }
  return true;
}

export function mergeSyncPayload(
  localEntries: BookmarkEntry[],
  localFolders: Folder[],
  localTombstones: SyncTombstone[],
  remotePayload: DecryptedSyncPayload,
  canonicalizeEntriesForRemote?: (entries: BookmarkEntry[]) => BookmarkEntry[]
): {
  mergedEntries: BookmarkEntry[];
  mergedFolders: Folder[];
  mergedTombstones: SyncTombstone[];
  hasChanges: boolean;
  localChanged: boolean;
  remoteChanged: boolean;
} {
  // 1. Merge and prune tombstones
  const tombstoneMap = new Map<string, SyncTombstone>();

  for (const t of [...localTombstones, ...(remotePayload.tombstones || [])]) {
    if (!t || !t.id) continue;
    const existing = tombstoneMap.get(t.id);
    if (!existing) {
      tombstoneMap.set(t.id, t);
    } else {
      const existingTime = new Date(existing.deletedAt).getTime();
      const newTime = new Date(t.deletedAt).getTime();
      if (newTime > existingTime) {
        tombstoneMap.set(t.id, t);
      }
    }
  }

  const mergedTombstones = pruneTombstones(Array.from(tombstoneMap.values()));
  const activeTombstoneLookup = new Map<string, number>();
  for (const t of mergedTombstones) {
    activeTombstoneLookup.set(t.id, new Date(t.deletedAt).getTime());
  }

  // 2. Merge Entries
  const entryMap = new Map<string, BookmarkEntry>();

  const processEntry = (entry: BookmarkEntry) => {
    if (!entry || !entry.id) return;
    const safeUrl = sanitizeHttpUrl(entry.url);
    if (!safeUrl) return;

    const normalized = syncLegacyFolderFields(
      { ...entry, url: safeUrl, visitCount: normalizeVisitCount(entry.visitCount) },
      getEntryFolderIds(entry),
      Boolean(entry.hiddenFromMain)
    );

    const entryTime = new Date((normalized as any).dateModified || normalized.dateAdded || 0).getTime();
    const deletedTime = activeTombstoneLookup.get(normalized.id);

    // If deleted after entry was modified, do not include
    if (deletedTime && deletedTime >= entryTime) {
      return;
    }

    if (!entryMap.has(normalized.id)) {
      entryMap.set(normalized.id, normalized);
    } else {
      const current = entryMap.get(normalized.id)!;
      const currentTime = new Date((current as any).dateModified || current.dateAdded || 0).getTime();
      if (entryTime >= currentTime) {
        entryMap.set(normalized.id, normalized);
      }
    }
  };

  for (const item of localEntries) processEntry(item);
  for (const item of remotePayload.entries || []) processEntry(item);

  const mergedEntries = Array.from(entryMap.values());

  // 3. Merge Folders
  const folderMap = new Map<string, Folder>();

  const processFolder = (folder: Folder) => {
    if (!folder || !folder.id) return;
    const deletedTime = activeTombstoneLookup.get(folder.id);
    if (deletedTime && !SPECIAL_FOLDER_IDS.has(folder.id)) {
      return;
    }

    if (!folderMap.has(folder.id)) {
      folderMap.set(folder.id, folder);
    } else {
      const current = folderMap.get(folder.id)!;
      folderMap.set(folder.id, {
        ...current,
        ...folder
      });
    }
  };

  for (const f of localFolders) processFolder(f);
  for (const f of remotePayload.folders || []) processFolder(f);

  const mergedFolders = Array.from(folderMap.values());

  // 4. Order-independent comparison against local state and remote state
  const localChanged =
    !entrySetsEqual(mergedEntries, localEntries) ||
    !folderSetsEqual(mergedFolders, localFolders) ||
    !tombstoneSetsEqual(mergedTombstones, localTombstones);

  const remoteEntriesComparable = canonicalizeEntriesForRemote
    ? canonicalizeEntriesForRemote(mergedEntries)
    : mergedEntries;
  const remoteEntries = remotePayload.entries || [];
  const remoteFolders = remotePayload.folders || [];
  const remoteTombstones = remotePayload.tombstones || [];

  const remoteChanged =
    !entrySetsEqual(remoteEntriesComparable, remoteEntries) ||
    !folderSetsEqual(mergedFolders, remoteFolders) ||
    !tombstoneSetsEqual(mergedTombstones, remoteTombstones);

  return {
    mergedEntries,
    mergedFolders,
    mergedTombstones,
    hasChanges: localChanged,
    localChanged,
    remoteChanged
  };
}
