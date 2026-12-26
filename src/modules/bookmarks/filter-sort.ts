import type { BookmarkEntry } from '../../types';
import { state } from '../../core/state';
import { getAllCategories } from '../categories/manager';
import {
  isUserCollectionId,
  getEntryFolderIds,
  entryBelongsToCollection
} from '../../utils/collections';

const tsCache = new Map<string, number>();

function getTimestamp(iso?: string | null): number {
  if (!iso) return 0;
  const cached = tsCache.get(iso);
  if (cached !== undefined) return cached;
  const parsed = Date.parse(iso);
  const val = Number.isNaN(parsed) ? 0 : parsed;
  tsCache.set(iso, val);
  return val;
}

function applySearchAndCategoryFilters(entries: BookmarkEntry[], query: string): BookmarkEntry[] {
  let filtered = entries;

  if (query) {
    filtered = filtered.filter(e =>
      (e.name || '').toLowerCase().includes(query) ||
      (e.url || '').toLowerCase().includes(query) ||
      (e.description || '').toLowerCase().includes(query)
    );
  }

  if (state.selectedFilterCategories.size > 0) {
    if (state.catFilterMode === 'intersect') {
      const required = Array.from(state.selectedFilterCategories);
      filtered = filtered.filter(e => {
        const entryCats = e.categories || [];
        return required.every(reqCat => entryCats.includes(reqCat));
      });
    } else {
      // Union: match ANY selected category
      const allCats = getAllCategories();
      if (state.selectedFilterCategories.size < allCats.length) {
        filtered = filtered.filter(e =>
          (e.categories || []).some(cat => state.selectedFilterCategories.has(cat))
        );
      }
    }
  }

  return filtered;
}

/** Counts hidden bookmarks that match the current main-view search/category filters. */
export function countHiddenSearchMatches(): number {
  if (state.activeFolderId !== 'all' || state.includeHiddenInSearch) return 0;
  const searchInput = document.getElementById('searchInput') as HTMLInputElement | null;
  const query = (searchInput?.value || '').toLowerCase().trim();
  const hiddenEntries = state.entries.filter(e => e.hiddenFromMain);
  if (hiddenEntries.length === 0) return 0;
  return applySearchAndCategoryFilters(hiddenEntries, query).length;
}

export function getFilteredEntries(): BookmarkEntry[] {
  const searchInput = document.getElementById('searchInput') as HTMLInputElement | null;
  const sortSelect = document.getElementById('sortSelect') as HTMLSelectElement | null;
  const query = (searchInput?.value || '').toLowerCase().trim();
  const sortVal = sortSelect?.value || 'dateAdded-desc';
  const [sortField, sortDir] = sortVal.split('-');

  let filtered = applySearchAndCategoryFilters([...state.entries], query);

  // Active Collection / Virtual View Filter
  if (state.activeFolderId === 'favorites') {
    filtered = filtered.filter(e => e.isFavorite);
  } else if (state.activeFolderId === 'unorganized') {
    filtered = filtered.filter(e => getEntryFolderIds(e).length === 0);
  } else if (state.activeFolderId === 'broken') {
    filtered = filtered.filter(e => e.health && e.health.status === 'broken');
  } else if (isUserCollectionId(state.activeFolderId)) {
    // Always show all members inside a user collection regardless of hiddenFromMain
    filtered = filtered.filter(e => entryBelongsToCollection(e, state.activeFolderId));
  } else if (!state.includeHiddenInSearch) {
    // Main ('all') view hides hiddenFromMain entries unless search toggle is active
    filtered = filtered.filter(e => !e.hiddenFromMain);
  }

  // Sort
  filtered.sort((a, b) => {
    // Favorites pinned to top only if pinFavorites is enabled
    if (state.pinFavorites) {
      if (a.isFavorite && !b.isFavorite) return -1;
      if (!a.isFavorite && b.isFavorite) return 1;
    }

    let valA: string | number, valB: string | number;

    if (sortField === 'name') {
      valA = (a.name || '').toLowerCase();
      valB = (b.name || '').toLowerCase();
      const cmp = valA.localeCompare(valB);
      return sortDir === 'asc' ? cmp : -cmp;
    }

    if (sortField === 'visitCount') {
      valA = a.visitCount || 0;
      valB = b.visitCount || 0;
      return sortDir === 'desc' ? valB - valA : valA - valB;
    }

    if (sortField === 'lastVisited') {
      valA = getTimestamp(a.lastVisited);
      valB = getTimestamp(b.lastVisited);
      return sortDir === 'desc' ? valB - valA : valA - valB;
    }

    // dateAdded (default)
    valA = getTimestamp(a.dateAdded);
    valB = getTimestamp(b.dateAdded);
    return sortDir === 'desc' ? valB - valA : valA - valB;
  });

  return filtered;
}

export function updatePinFavoritesButtonState(): void {
  const pinFavoritesBtn = document.getElementById('pinFavoritesBtn');
  if (!pinFavoritesBtn) return;
  pinFavoritesBtn.classList.toggle('active', state.pinFavorites);
  pinFavoritesBtn.setAttribute('aria-pressed', String(state.pinFavorites));
  pinFavoritesBtn.title = state.pinFavorites
    ? 'Favorites pinned to top (Click to restore natural sort)'
    : 'Pin favorites to the top of the list';
}
