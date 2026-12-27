import type { BookmarkEntry, Folder } from '../../types';
import { PIN_FAVORITES_KEY } from '../../core/constants';
import { state } from '../../core/state';
import { getDomain, escapeHtml, showToast, debounce, type DebouncedFunction } from '../../utils/dom';
import { announceDebounced } from '../../utils/announcer';
import { modalDialogController } from '../../utils/dialog';
import { initComboboxListbox, type ComboboxListboxController } from '../../utils/ariaWidgets';
import { getEntryFolderIds } from '../../utils/collections';

export interface CommandPaletteCallbacks {
  openAddModal: () => void;
  toggleTheme: () => void;
  openThemeModal: () => void;
  refreshAllIcons: () => void;
  openHealthModal: () => void;
  exportData: () => void;
  triggerImport: () => void;
  openCatModal: () => void;
  setViewMode: (mode: 'cards' | 'table' | 'icons') => void;
  toggleInsightsDrawer: () => void;
  setActiveFolder: (folderId: string) => void;
  visitEntry: (id: string) => void;
  updateCardsOnly: () => void;
  openSyncModal?: () => void;
  openSettingsModal?: (tab?: string) => void;
}

export interface PaletteItem {
  id: string;
  type: 'action' | 'folder' | 'bookmark';
  title: string;
  subtitle: string;
  icon?: string;
  iconUrl?: string | null;
  badge?: string;
  color?: string | null;
  keywords?: string[];
  run: () => void;
}

const PALETTE_BOOKMARK_BATCH = 50;

interface PaletteFolderIndex {
  folderMap: Map<string, Folder>;
  folderCounts: Map<string, number>;
  visibleMainCount: number;
  favoritesCount: number;
  unorganizedCount: number;
  brokenCount: number;
}

let isCommandPaletteOpen = false;
let paletteSelectedIndex = 0;
let paletteFlatItems: PaletteItem[] = [];
let paletteRowElements: HTMLElement[] = [];
let paletteSelectedRowEl: HTMLElement | null = null;
let paletteIncludeHidden = false;
let paletteMatchedBookmarks: PaletteItem[] = [];
let paletteRenderedBookmarkCount = 0;
let paletteBookmarkSectionEl: HTMLElement | null = null;
let paletteShowMoreRowEl: HTMLElement | null = null;
let paletteNonBookmarkCount = 0;
let paletteIsCappedQuery = false;
let paletteRenderDebounced: DebouncedFunction<(q: string) => void> | null = null;
let paletteCombobox: ComboboxListboxController | null = null;
const boundPaletteResults = new WeakSet<HTMLElement>();

function buildPaletteFolderIndex(): PaletteFolderIndex {
  const folderMap = new Map<string, Folder>();
  for (const f of state.folders) {
    folderMap.set(f.id, f);
  }

  const folderCounts = new Map<string, number>();
  let visibleMainCount = 0;
  let favoritesCount = 0;
  let unorganizedCount = 0;
  let brokenCount = 0;

  for (const entry of state.entries) {
    if (!entry.hiddenFromMain) visibleMainCount++;
    if (entry.isFavorite) favoritesCount++;
    if (entry.health && entry.health.status === 'broken') brokenCount++;
    const fids = getEntryFolderIds(entry);
    if (fids.length === 0) {
      unorganizedCount++;
    } else {
      for (const fid of fids) {
        folderCounts.set(fid, (folderCounts.get(fid) || 0) + 1);
      }
    }
  }

  return {
    folderMap,
    folderCounts,
    visibleMainCount,
    favoritesCount,
    unorganizedCount,
    brokenCount
  };
}

function updatePaletteMatchCountLabel(): void {
  const paletteMatchCount = document.getElementById('paletteMatchCount');
  if (!paletteMatchCount) return;

  const totalBookmarks = paletteMatchedBookmarks.length;
  const totalAll = paletteNonBookmarkCount + totalBookmarks;
  const text =
    paletteIsCappedQuery && paletteRenderedBookmarkCount < totalBookmarks
      ? `Showing ${paletteRenderedBookmarkCount} of ${totalBookmarks} sites (${totalAll} items)`
      : `${totalAll} item${totalAll !== 1 ? 's' : ''}`;
  paletteMatchCount.textContent = text;
  if (paletteIsCappedQuery) {
    announceDebounced('palette-count', text, 400);
  }
}

function createPaletteRowElement(item: PaletteItem, itemIdx: number): HTMLElement {
  const row = document.createElement('div');
  const isSelected = itemIdx === paletteSelectedIndex;
  row.className = `palette-item${isSelected ? ' is-selected' : ''}`;
  row.id = `palette-opt-${itemIdx}`;
  row.setAttribute('data-index', String(itemIdx));
  row.setAttribute('role', 'option');
  row.setAttribute('aria-selected', String(isSelected));

  const iconHtml = item.iconUrl
    ? `<div class="palette-item-icon"><img src="${escapeHtml(item.iconUrl)}" alt=""></div>`
    : `<div class="palette-item-icon" ${item.color ? `style="border-color: ${escapeHtml(item.color)};"` : ''}>${escapeHtml(
        item.icon || '⚡'
      )}</div>`;

  const badgeHtml = item.badge
    ? `<span class="palette-item-badge" ${item.color ? `style="background: ${escapeHtml(item.color)}18; color: ${escapeHtml(item.color)};"` : ''}>${escapeHtml(
        item.badge
      )}</span>`
    : '';

  row.innerHTML = `
        ${iconHtml}
        <div class="palette-item-info">
          <div class="palette-item-title">${escapeHtml(item.title)}</div>
          <div class="palette-item-subtitle">${escapeHtml(item.subtitle)}</div>
        </div>
        ${badgeHtml}
      `;
  return row;
}

function buildShowMoreRow(itemIdx: number, remaining: number): HTMLElement {
  const nextCount = Math.min(PALETTE_BOOKMARK_BATCH, remaining);
  const row = document.createElement('div');
  row.className = 'palette-item palette-show-more';
  row.id = `palette-opt-${itemIdx}`;
  row.setAttribute('data-index', String(itemIdx));
  row.setAttribute('data-action', 'show-more');
  row.setAttribute('role', 'option');
  row.setAttribute('aria-selected', 'false');
  row.innerHTML = `
    <div class="palette-item-info" style="text-align:center;">
      <div class="palette-item-title">Show more (${nextCount} of ${remaining} remaining)</div>
    </div>
  `;
  return row;
}

function appendNextPaletteBookmarkBatch(): void {
  if (!paletteBookmarkSectionEl) return;
  const start = paletteRenderedBookmarkCount;
  const total = paletteMatchedBookmarks.length;
  if (start >= total) return;

  const end = Math.min(total, start + PALETTE_BOOKMARK_BATCH);

  // Remove existing Show more row before appending
  if (paletteShowMoreRowEl) {
    paletteShowMoreRowEl.remove();
    paletteShowMoreRowEl = null;
    const lastItem = paletteFlatItems[paletteFlatItems.length - 1];
    if (lastItem && lastItem.id === '__show_more__') {
      paletteFlatItems.pop();
      paletteRowElements.pop();
    }
  }

  const firstNewIdx = paletteFlatItems.length;
  const frag = document.createDocumentFragment();
  for (let i = start; i < end; i++) {
    const item = paletteMatchedBookmarks[i];
    const itemIdx = paletteFlatItems.length;
    paletteFlatItems.push(item);
    const row = createPaletteRowElement(item, itemIdx);
    paletteRowElements.push(row);
    frag.appendChild(row);
  }
  paletteRenderedBookmarkCount = end;

  if (paletteRenderedBookmarkCount < total) {
    const showMoreIdx = paletteFlatItems.length;
    const remaining = total - paletteRenderedBookmarkCount;
    const showMoreItem: PaletteItem = {
      id: '__show_more__',
      type: 'action',
      title: `Show more`,
      subtitle: `${remaining} remaining`,
      run: () => appendNextPaletteBookmarkBatch()
    };
    paletteFlatItems.push(showMoreItem);
    paletteShowMoreRowEl = buildShowMoreRow(showMoreIdx, remaining);
    paletteRowElements.push(paletteShowMoreRowEl);
    frag.appendChild(paletteShowMoreRowEl);
  }

  paletteBookmarkSectionEl.appendChild(frag);
  paletteSelectedIndex = firstNewIdx;
  updatePaletteMatchCountLabel();
  updatePaletteSelection();
}

function bindPaletteResultsDelegation(container: HTMLElement): void {
  if (boundPaletteResults.has(container)) return;
  boundPaletteResults.add(container);

  container.addEventListener('click', (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    const row = target ? (target.closest('.palette-item') as HTMLElement | null) : null;
    if (!row) return;
    const idxStr = row.getAttribute('data-index');
    if (idxStr === null) return;
    const idx = Number.parseInt(idxStr, 10);
    const item = paletteFlatItems[idx];
    if (!item) return;

    if (item.id === '__show_more__') {
      e.stopPropagation();
      appendNextPaletteBookmarkBatch();
      return;
    }

    closeCommandPalette();
    item.run();
  });

  container.addEventListener('mouseover', (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    const row = target ? (target.closest('.palette-item') as HTMLElement | null) : null;
    if (!row) return;
    const idxStr = row.getAttribute('data-index');
    if (idxStr === null) return;
    const idx = Number.parseInt(idxStr, 10);
    if (!Number.isNaN(idx) && idx !== paletteSelectedIndex) {
      paletteSelectedIndex = idx;
      updatePaletteSelection();
    }
  });

  // Delegated image fallback (avoids inline onerror handlers)
  container.addEventListener(
    'error',
    (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target && target.tagName === 'IMG' && target.parentElement) {
        target.parentElement.textContent = '🌐';
      }
    },
    true
  );
}

function updatePaletteHiddenToggleUI(): void {
  const btn = document.getElementById('commandPaletteHiddenToggle');
  if (!btn) return;
  btn.classList.toggle('is-active', paletteIncludeHidden);
  btn.setAttribute('aria-pressed', String(paletteIncludeHidden));
  btn.title = paletteIncludeHidden
    ? 'Showing hidden webpages in search (click to hide)'
    : 'Hidden webpages excluded from search (click to include)';
  const iconSpan = btn.querySelector('.palette-hidden-icon');
  if (iconSpan) iconSpan.textContent = paletteIncludeHidden ? '👁️' : '🙈';
}

export function openCommandPalette(callbacks: CommandPaletteCallbacks): void {
  const commandPaletteBackdrop = document.getElementById('commandPaletteBackdrop');
  const commandPaletteModal = document.getElementById('commandPaletteModal');
  const commandPaletteInput = document.getElementById('commandPaletteInput') as HTMLInputElement | null;
  const commandPaletteClearBtn = document.getElementById('commandPaletteClearBtn');

  if (!commandPaletteBackdrop || !commandPaletteInput) return;
  isCommandPaletteOpen = true;
  paletteIncludeHidden = false;
  updatePaletteHiddenToggleUI();
  commandPaletteBackdrop.style.display = 'flex';
  commandPaletteInput.value = '';
  if (commandPaletteClearBtn) commandPaletteClearBtn.style.display = 'none';
  paletteCombobox?.setExpanded(true);
  paletteSelectedIndex = 0;
  renderCommandPaletteResults('', callbacks);

  if (commandPaletteModal) {
    modalDialogController.open({
      backdropEl: commandPaletteBackdrop,
      dialogEl: commandPaletteModal,
      initialFocus: commandPaletteInput,
      onRequestClose: closeCommandPalette
    });
  } else {
    setTimeout(() => commandPaletteInput.focus(), 40);
  }
}

export function closeCommandPalette(): void {
  if (paletteRenderDebounced) {
    paletteRenderDebounced.cancel();
  }
  const commandPaletteBackdrop = document.getElementById('commandPaletteBackdrop');
  if (!commandPaletteBackdrop) return;
  isCommandPaletteOpen = false;
  paletteCombobox?.setExpanded(false);
  commandPaletteBackdrop.style.display = 'none';
  modalDialogController.close(commandPaletteBackdrop);
}

export function toggleCommandPalette(callbacks: CommandPaletteCallbacks): void {
  if (isCommandPaletteOpen) {
    closeCommandPalette();
  } else {
    openCommandPalette(callbacks);
  }
}

export function updatePaletteSelection(): void {
  const nextEl = paletteRowElements[paletteSelectedIndex] || null;
  if (paletteSelectedRowEl && paletteSelectedRowEl !== nextEl) {
    paletteSelectedRowEl.classList.remove('is-selected');
    if (typeof paletteSelectedRowEl.setAttribute === 'function') {
      paletteSelectedRowEl.setAttribute('aria-selected', 'false');
    }
  }
  if (nextEl) {
    nextEl.classList.add('is-selected');
    if (typeof nextEl.setAttribute === 'function') {
      nextEl.setAttribute('aria-selected', 'true');
    }
    if (typeof nextEl.scrollIntoView === 'function') {
      nextEl.scrollIntoView({ block: 'nearest' });
    }
  }
  paletteCombobox?.setActiveOption(nextEl);
  paletteSelectedRowEl = nextEl;
}

export function getCommandPaletteActions(callbacks: CommandPaletteCallbacks): PaletteItem[] {
  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
  const actions: PaletteItem[] = [
    {
      id: 'action-add',
      type: 'action',
      title: 'Add Website',
      subtitle: 'Save a new bookmark with title, URL, tags & icon',
      icon: '➕',
      badge: 'Action',
      keywords: ['add', 'new', 'create', 'bookmark', 'website', 'url'],
      run: () => callbacks.openAddModal()
    },
    {
      id: 'action-theme-toggle',
      type: 'action',
      title: isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode',
      subtitle: isDark ? 'Toggle light appearance' : 'Toggle dark appearance',
      icon: isDark ? '☀️' : '🌙',
      badge: 'Theme',
      keywords: ['theme', 'dark', 'light', 'mode', 'color', 'appearance'],
      run: () => callbacks.toggleTheme()
    },
    {
      id: 'action-theme-customizer',
      type: 'action',
      title: 'Customize Theme & Colors',
      subtitle: 'Edit palettes, accent colors, modal surfaces & tag styles',
      icon: '🎨',
      badge: 'Theme',
      keywords: ['theme', 'customizer', 'palette', 'colors', 'accent', 'personalize'],
      run: () => callbacks.openThemeModal()
    },
    {
      id: 'action-refresh-icons',
      type: 'action',
      title: 'Refresh All Icons',
      subtitle: 'Batch update website favicons using multi-source HD resolver',
      icon: '🔄',
      badge: 'Action',
      keywords: ['refresh', 'icon', 'favicon', 'logo', 'update'],
      run: () => callbacks.refreshAllIcons()
    },
    {
      id: 'action-health-check',
      type: 'action',
      title: 'Check Website Health & Broken Links',
      subtitle: 'Probe all saved bookmarks for 404s, timeouts, or dead links',
      icon: '🏥',
      badge: 'Health',
      keywords: ['health', 'broken', 'dead', 'links', 'check', 'status', '404'],
      run: () => callbacks.openHealthModal()
    },
    {
      id: 'action-export-backup',
      type: 'action',
      title: 'Export JSON Backup',
      subtitle: 'Save directory backup directly to your exports folder',
      icon: '💾',
      badge: 'Backup',
      keywords: ['export', 'backup', 'save', 'json', 'download'],
      run: () => callbacks.exportData()
    },
    {
      id: 'action-import-backup',
      type: 'action',
      title: 'Import Bookmarks',
      subtitle: 'Import from JSON backup or browser bookmarks.html (Chrome, Firefox, Safari, Edge)',
      icon: '📥',
      badge: 'Import',
      keywords: ['import', 'restore', 'load', 'json', 'html', 'browser', 'chrome', 'firefox', 'safari', 'edge', 'bookmarks'],
      run: () => callbacks.triggerImport()
    },
    {
      id: 'action-manage-categories',
      type: 'action',
      title: 'Manage Categories & Colors',
      subtitle: 'Rename, recolor, delete, or organize your categories',
      icon: '🏷️',
      badge: 'Categories',
      keywords: ['category', 'categories', 'tags', 'colors', 'manage'],
      run: () => callbacks.openCatModal()
    },
    {
      id: 'action-pin-favorites',
      type: 'action',
      title: state.pinFavorites ? 'Unpin Favorites from Top' : 'Pin Favorites to Top',
      subtitle: state.pinFavorites ? 'Restore natural chronological order' : 'Bring all starred favorites to the top',
      icon: '⭐',
      badge: 'Sort',
      keywords: ['favorite', 'favorites', 'pin', 'star', 'top', 'sort'],
      run: () => {
        state.pinFavorites = !state.pinFavorites;
        localStorage.setItem(PIN_FAVORITES_KEY, String(state.pinFavorites));
        callbacks.updateCardsOnly();
        showToast(state.pinFavorites ? 'Favorites pinned to top ⭐' : 'Natural sort order restored');
      }
    },
    {
      id: 'action-open-settings',
      type: 'action',
      title: 'Settings',
      subtitle: 'Global preferences, Google Gemini AI & companion extension configuration',
      icon: '⚙️',
      badge: 'Settings',
      keywords: ['settings', 'preferences', 'global', 'config', 'options', 'ai', 'gemini'],
      run: () => {
        if (callbacks.openSettingsModal) callbacks.openSettingsModal('ai');
      }
    },
    {
      id: 'action-ai-settings',
      type: 'action',
      title: 'AI & Companion Settings',
      subtitle: 'Configure Google Gemini API key, model selection, Brave search & auto-classification',
      icon: '🤖',
      badge: 'AI',
      keywords: ['ai', 'gemini', 'companion', 'model', 'brave', 'api key', 'classifier', 'tags'],
      run: () => {
        if (callbacks.openSettingsModal) callbacks.openSettingsModal('ai');
      }
    },
    {
      id: 'action-view-cards',
      type: 'action',
      title: 'Switch to Bento Cards View',
      subtitle: 'Rich cards with descriptions, tags, and spotlight hover glow',
      icon: '🎴',
      badge: 'Layout',
      keywords: ['view', 'layout', 'cards', 'bento', 'grid'],
      run: () => callbacks.setViewMode('cards')
    },
    {
      id: 'action-view-table',
      type: 'action',
      title: 'Switch to Compact Table View',
      subtitle: 'High-density tabular rows for fast scanning and power users',
      icon: '📋',
      badge: 'Layout',
      keywords: ['view', 'layout', 'table', 'list', 'compact', 'rows'],
      run: () => callbacks.setViewMode('table')
    },
    {
      id: 'action-view-icons',
      type: 'action',
      title: 'Switch to Minimal Icon Grid',
      subtitle: 'Speed Dial / app launcher style with large squircle icons',
      icon: '📱',
      badge: 'Layout',
      keywords: ['view', 'layout', 'icons', 'speed dial', 'minimal', 'launcher'],
      run: () => callbacks.setViewMode('icons')
    },
    {
      id: 'action-toggle-insights',
      type: 'action',
      title: state.isInsightsOpen ? 'Collapse Insights Dashboard' : 'Open Insights & Usage Dashboard',
      subtitle: 'Speed Dial, site launch analytics, category distribution & dormant links',
      icon: '📊',
      badge: 'Dashboard',
      keywords: ['insights', 'analytics', 'speed dial', 'stats', 'dashboard', 'usage', 'dormant', 'visits'],
      run: () => callbacks.toggleInsightsDrawer()
    }
  ];

  if (callbacks.openSyncModal) {
    actions.push({
      id: 'action-cloud-sync',
      type: 'action',
      title: 'Cloud Sync & Devices (E2EE)',
      subtitle: 'Pair mobile devices via QR code and sync bookmarks end-to-end encrypted',
      icon: '☁️',
      badge: 'Sync',
      keywords: ['sync', 'cloud', 'e2ee', 'devices', 'mobile', 'qr', 'pair', 'vault'],
      run: callbacks.openSyncModal
    });
  }

  return actions;
}

export function getCommandPaletteFolders(
  callbacks: CommandPaletteCallbacks,
  folderIndex?: PaletteFolderIndex
): PaletteItem[] {
  const idx = folderIndex || buildPaletteFolderIndex();
  const list: PaletteItem[] = [
    {
      id: 'folder-all',
      type: 'folder',
      title: 'All Bookmarks',
      subtitle: `View all ${idx.visibleMainCount} visible bookmarks`,
      icon: '📁',
      badge: 'View',
      keywords: ['all', 'bookmarks', 'library'],
      run: () => callbacks.setActiveFolder('all')
    },
    {
      id: 'folder-favorites',
      type: 'folder',
      title: 'Favorites',
      subtitle: `View your starred favorites (${idx.favoritesCount})`,
      icon: '⭐',
      badge: 'View',
      keywords: ['favorite', 'favorites', 'starred'],
      run: () => callbacks.setActiveFolder('favorites')
    },
    {
      id: 'folder-unorganized',
      type: 'folder',
      title: 'Unorganized',
      subtitle: `Bookmarks not in any collection (${idx.unorganizedCount})`,
      icon: '📂',
      badge: 'View',
      keywords: ['unorganized', 'inbox', 'unsorted'],
      run: () => callbacks.setActiveFolder('unorganized')
    }
  ];

  if (idx.brokenCount > 0) {
    list.push({
      id: 'folder-broken',
      type: 'folder',
      title: 'Broken Links',
      subtitle: `${idx.brokenCount} unreachable or dead links found`,
      icon: '⚠️',
      badge: 'Health',
      keywords: ['broken', 'dead', 'offline', 'error'],
      run: () => callbacks.setActiveFolder('broken')
    });
  }

  for (const f of state.folders) {
    const count = idx.folderCounts.get(f.id) || 0;
    list.push({
      id: `folder-${f.id}`,
      type: 'folder',
      title: f.name,
      subtitle: `Collection • ${count} site${count !== 1 ? 's' : ''}`,
      icon: f.icon || '📁',
      badge: 'Collection',
      color: f.color,
      keywords: ['folder', 'collection', f.name.toLowerCase()],
      run: () => callbacks.setActiveFolder(f.id)
    });
  }

  return list;
}

export function getCommandPaletteBookmarks(
  query: string,
  callbacks: CommandPaletteCallbacks,
  folderMapOverride?: Map<string, Folder>
): PaletteItem[] {
  const folderMap = folderMapOverride || buildPaletteFolderIndex().folderMap;
  const searchable = paletteIncludeHidden
    ? state.entries
    : state.entries.filter(e => !e.hiddenFromMain);

  if (!query) {
    return searchable
      .slice()
      .sort((a, b) => (b.visitCount || 0) - (a.visitCount || 0) || new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime())
      .slice(0, 6)
      .map(entry => createBookmarkPaletteItem(entry, 'Frequent', callbacks, folderMap));
  }

  const q = query.toLowerCase().trim();
  const matched: PaletteItem[] = [];

  for (const entry of searchable) {
    let matches =
      (entry.name || '').toLowerCase().includes(q) ||
      (entry.url || '').toLowerCase().includes(q) ||
      (entry.description || '').toLowerCase().includes(q) ||
      (entry.categories || []).some(c => c.toLowerCase().includes(q));

    if (!matches) {
      const fids = getEntryFolderIds(entry);
      for (const fid of fids) {
        const f = folderMap.get(fid);
        if (f && f.name.toLowerCase().includes(q)) {
          matches = true;
          break;
        }
      }
    }

    if (matches) {
      matched.push(createBookmarkPaletteItem(entry, 'Bookmark', callbacks, folderMap));
    }
  }

  return matched;
}

function createBookmarkPaletteItem(
  entry: BookmarkEntry,
  badgeLabel: string,
  callbacks: CommandPaletteCallbacks,
  folderMap: Map<string, Folder>
): PaletteItem {
  const domain = getDomain(entry.url);
  const entryFolders: Folder[] = [];
  for (const fid of getEntryFolderIds(entry)) {
    const f = folderMap.get(fid);
    if (f) entryFolders.push(f);
  }
  const primaryFolder = entryFolders[0] || null;
  let badge = badgeLabel;
  if (primaryFolder) {
    badge = entryFolders.length > 1
      ? `${primaryFolder.name} +${entryFolders.length - 1}`
      : primaryFolder.name;
  }
  if (entry.hiddenFromMain) {
    badge = `${badge} · Hidden`;
  }
  return {
    id: `bookmark-${entry.id}`,
    type: 'bookmark',
    title: entry.name,
    subtitle: `${domain}${entry.description ? ` • ${entry.description}` : ''}`,
    iconUrl: entry.iconUrl || entry.icon,
    badge,
    color: primaryFolder ? primaryFolder.color : null,
    run: () => callbacks.visitEntry(entry.id)
  };
}

export function renderCommandPaletteResults(rawQuery: string, callbacks: CommandPaletteCallbacks): void {
  const commandPaletteResults = document.getElementById('commandPaletteResults');
  const paletteMatchCount = document.getElementById('paletteMatchCount');
  if (!commandPaletteResults) return;

  bindPaletteResultsDelegation(commandPaletteResults);

  const query = (rawQuery || '').trim().toLowerCase();
  paletteFlatItems = [];
  paletteRowElements = [];
  paletteSelectedRowEl = null;
  paletteBookmarkSectionEl = null;
  paletteShowMoreRowEl = null;
  paletteMatchedBookmarks = [];
  paletteRenderedBookmarkCount = 0;
  paletteNonBookmarkCount = 0;
  paletteIsCappedQuery = Boolean(query);

  const folderIndex = buildPaletteFolderIndex();
  const allActions = getCommandPaletteActions(callbacks);
  const allFolders = getCommandPaletteFolders(callbacks, folderIndex);
  const bookmarks = getCommandPaletteBookmarks(query, callbacks, folderIndex.folderMap);
  paletteMatchedBookmarks = bookmarks;

  let filteredActions: PaletteItem[] = [];
  let filteredFolders: PaletteItem[] = [];

  if (!query) {
    filteredActions = allActions;
    filteredFolders = allFolders;
  } else {
    filteredActions = allActions.filter(
      a =>
        a.title.toLowerCase().includes(query) ||
        a.subtitle.toLowerCase().includes(query) ||
        (a.keywords && a.keywords.some(k => k.includes(query)))
    );
    filteredFolders = allFolders.filter(
      f =>
        f.title.toLowerCase().includes(query) ||
        f.subtitle.toLowerCase().includes(query) ||
        (f.keywords && f.keywords.some(k => k.includes(query)))
    );
  }

  commandPaletteResults.innerHTML = '';

  const nonBookmarkSections: { title: string; items: PaletteItem[] }[] = [];
  if (filteredActions.length > 0) {
    nonBookmarkSections.push({ title: 'Quick Actions', items: filteredActions });
  }
  if (filteredFolders.length > 0) {
    nonBookmarkSections.push({ title: 'Collections & Views', items: filteredFolders });
  }

  if (nonBookmarkSections.length === 0 && bookmarks.length === 0) {
    commandPaletteResults.innerHTML = `
      <div class="palette-empty">
        No matches found for "<strong>${escapeHtml(rawQuery)}</strong>"
      </div>
    `;
    if (paletteMatchCount) paletteMatchCount.textContent = '0 items';
    paletteCombobox?.setActiveOption(null);
    if (query) announceDebounced('palette-count', '0 items', 400);
    return;
  }

  const rootFrag = document.createDocumentFragment();

  for (const sec of nonBookmarkSections) {
    const secEl = document.createElement('div');
    secEl.className = 'palette-section';

    const titleEl = document.createElement('div');
    titleEl.className = 'palette-section-title';
    titleEl.textContent = sec.title;
    secEl.appendChild(titleEl);

    for (const item of sec.items) {
      const itemIdx = paletteFlatItems.length;
      paletteFlatItems.push(item);
      paletteNonBookmarkCount++;
      const row = createPaletteRowElement(item, itemIdx);
      paletteRowElements.push(row);
      secEl.appendChild(row);
    }

    rootFrag.appendChild(secEl);
  }

  if (bookmarks.length > 0) {
    const secEl = document.createElement('div');
    secEl.className = 'palette-section';
    const titleEl = document.createElement('div');
    titleEl.className = 'palette-section-title';
    titleEl.textContent = query ? 'Bookmarks' : 'Frequently Visited';
    secEl.appendChild(titleEl);

    const initialBookmarkLimit = query ? PALETTE_BOOKMARK_BATCH : bookmarks.length;
    const renderCount = Math.min(bookmarks.length, initialBookmarkLimit);
    for (let i = 0; i < renderCount; i++) {
      const item = bookmarks[i];
      const itemIdx = paletteFlatItems.length;
      paletteFlatItems.push(item);
      const row = createPaletteRowElement(item, itemIdx);
      paletteRowElements.push(row);
      secEl.appendChild(row);
    }
    paletteRenderedBookmarkCount = renderCount;
    paletteBookmarkSectionEl = secEl;

    if (query && renderCount < bookmarks.length) {
      const showMoreIdx = paletteFlatItems.length;
      const remaining = bookmarks.length - renderCount;
      paletteFlatItems.push({
        id: '__show_more__',
        type: 'action',
        title: 'Show more',
        subtitle: `${remaining} remaining`,
        run: () => appendNextPaletteBookmarkBatch()
      });
      paletteShowMoreRowEl = buildShowMoreRow(showMoreIdx, remaining);
      paletteRowElements.push(paletteShowMoreRowEl);
      secEl.appendChild(paletteShowMoreRowEl);
    }

    rootFrag.appendChild(secEl);
  }

  commandPaletteResults.appendChild(rootFrag);
  updatePaletteMatchCountLabel();

  if (paletteSelectedIndex >= paletteFlatItems.length) {
    paletteSelectedIndex = 0;
  }
  updatePaletteSelection();
}

export function initCommandPalette(callbacks: CommandPaletteCallbacks): void {
  const cmdPaletteTrigger = document.getElementById('cmdPaletteTrigger');
  const commandPaletteBackdrop = document.getElementById('commandPaletteBackdrop');
  const commandPaletteInput = document.getElementById('commandPaletteInput') as HTMLInputElement | null;
  const commandPaletteClearBtn = document.getElementById('commandPaletteClearBtn');
  const commandPaletteEscBadge = document.getElementById('commandPaletteEscBadge');
  const commandPaletteHiddenToggle = document.getElementById('commandPaletteHiddenToggle');
  const cmdPaletteKbdLabel = document.getElementById('cmdPaletteKbdLabel');

  const commandPaletteResults = document.getElementById('commandPaletteResults');
  if (commandPaletteInput && commandPaletteResults) {
    paletteCombobox = initComboboxListbox(commandPaletteInput, commandPaletteResults);
  }

  paletteRenderDebounced = debounce((q: string) => {
    paletteSelectedIndex = 0;
    renderCommandPaletteResults(q, callbacks);
  }, 60);

  if (commandPaletteHiddenToggle) {
    commandPaletteHiddenToggle.addEventListener('click', () => {
      paletteRenderDebounced?.cancel();
      paletteIncludeHidden = !paletteIncludeHidden;
      updatePaletteHiddenToggleUI();
      paletteSelectedIndex = 0;
      renderCommandPaletteResults(commandPaletteInput?.value || '', callbacks);
      commandPaletteInput?.focus();
    });
  }

  if (cmdPaletteKbdLabel) {
    const isMac = typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    cmdPaletteKbdLabel.textContent = isMac ? '⌘K' : 'Ctrl+K';
  }

  if (cmdPaletteTrigger) {
    cmdPaletteTrigger.addEventListener('click', () => {
      openCommandPalette(callbacks);
    });
  }

  if (commandPaletteBackdrop) {
    commandPaletteBackdrop.addEventListener('click', e => {
      if (e.target === commandPaletteBackdrop) {
        closeCommandPalette();
      }
    });
  }

  if (commandPaletteEscBadge) {
    commandPaletteEscBadge.addEventListener('click', () => {
      closeCommandPalette();
    });
  }

  if (commandPaletteInput) {
    commandPaletteInput.addEventListener('input', () => {
      const q = commandPaletteInput.value;
      if (commandPaletteClearBtn) {
        commandPaletteClearBtn.style.display = q ? 'inline-flex' : 'none';
      }
      paletteRenderDebounced?.(q);
    });

    commandPaletteInput.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        paletteRenderDebounced?.flush();
        if (paletteFlatItems.length > 0) {
          paletteSelectedIndex = (paletteSelectedIndex + 1) % paletteFlatItems.length;
          updatePaletteSelection();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        paletteRenderDebounced?.flush();
        if (paletteFlatItems.length > 0) {
          paletteSelectedIndex = (paletteSelectedIndex - 1 + paletteFlatItems.length) % paletteFlatItems.length;
          updatePaletteSelection();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        paletteRenderDebounced?.flush();
        const selected = paletteFlatItems[paletteSelectedIndex];
        if (!selected) return;
        if (selected.id === '__show_more__') {
          appendNextPaletteBookmarkBatch();
          return;
        }
        closeCommandPalette();
        selected.run();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeCommandPalette();
      }
    });
  }

  if (commandPaletteClearBtn && commandPaletteInput) {
    commandPaletteClearBtn.addEventListener('click', () => {
      paletteRenderDebounced?.cancel();
      commandPaletteInput.value = '';
      commandPaletteClearBtn.style.display = 'none';
      paletteSelectedIndex = 0;
      renderCommandPaletteResults('', callbacks);
      commandPaletteInput.focus();
    });
  }

  window.addEventListener('keydown', (e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') && target !== commandPaletteInput) {
        return;
      }
      e.preventDefault();
      toggleCommandPalette(callbacks);
      return;
    }

    if (isCommandPaletteOpen && e.key === 'Escape') {
      e.preventDefault();
      closeCommandPalette();
      return;
    }

    if (e.key === '/' && !isCommandPaletteOpen) {
      const tag = document.activeElement ? document.activeElement.tagName : '';
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        openCommandPalette(callbacks);
        return;
      }
    }
  });
}
