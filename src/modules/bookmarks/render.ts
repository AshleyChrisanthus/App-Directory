import type { BookmarkEntry, Folder, ViewLayoutMode } from '../../types';
import { state } from '../../core/state';
import { VIEW_LAYOUT_KEY } from '../../core/constants';
import { escapeHtml, sanitizeHexColor, timeAgo, formatDateFull, getDomain } from '../../utils/dom';
import { normalizeVisitCount } from '../../core/storage';
import { getCategoryTagStyle } from '../theme/theme';
import { renderFoldersSidebar, setActiveFolder } from '../folders/sidebar';
import { populateCategories, getAllCategories } from '../categories/manager';
import { renderInsightsDashboard } from '../insights/dashboard';
import { refreshEntryIcon, acceptPendingIcon, dismissPendingIcon } from '../icons/refresh';
import { getFilteredEntries, countHiddenSearchMatches } from './filter-sort';
import {
  openModal,
  deleteEntry,
  toggleFavorite,
  toggleHiddenFromMain,
  removeEntryFromCollection,
  visitEntry
} from './crud';
import {
  isUserCollectionId,
  getEntryFolderIds,
  entryBelongsToCollection
} from '../../utils/collections';

let pendingSpotlightRafId: number | null = null;
let pendingSpotlightTarget: HTMLElement | null = null;
let pendingSpotlightX = 0;
let pendingSpotlightY = 0;
let gridLoadMoreObserver: IntersectionObserver | null = null;
let paginatedEntries: BookmarkEntry[] = [];
let paginatedCursor = 0;
let paginatedFolderMap: Map<string, Folder> | null = null;
let paginatedMode: ViewLayoutMode = 'cards';
let paginatedIsMobile = false;
let paginatedIsDark = true;
const boundGrids = new WeakSet<HTMLElement>();

function getGridPageSize(mode: ViewLayoutMode): number {
  if (mode === 'table') return 60;
  if (mode === 'icons') return 96;
  return 48;
}

function getIsMobileViewport(): boolean {
  return typeof window !== 'undefined' && window.innerWidth <= 768;
}

function getIsDarkTheme(): boolean {
  return typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') !== 'light';
}

function disconnectGridObserver(): void {
  if (gridLoadMoreObserver) {
    gridLoadMoreObserver.disconnect();
    gridLoadMoreObserver = null;
  }
}

export function renderAfterVisit(): void {
  renderCardsOnly();
  if (state.isInsightsOpen) {
    renderInsightsDashboard(undefined, undefined, render);
  }
}

export function renderAfterFavoriteToggle(): void {
  renderFoldersSidebar(render);
  renderCardsOnly();
}

export function renderAfterVisibilityToggle(): void {
  renderFoldersSidebar(render);
  renderCardsOnly();
  if (state.isInsightsOpen) {
    renderInsightsDashboard(undefined, undefined, render);
  }
}

function bindGridDelegatedListeners(grid: HTMLElement): void {
  if (boundGrids.has(grid)) return;
  boundGrids.add(grid);

  grid.addEventListener('click', (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    if (target.closest('.grid-load-more-btn')) {
      e.stopPropagation();
      appendNextGridPage();
      return;
    }

    const itemEl = target.closest('.card, .table-row, .icon-card') as HTMLElement | null;
    if (!itemEl) return;
    const entryId = itemEl.getAttribute('data-id');
    if (!entryId) return;

    const folderTag = target.closest('.folder-tag') as HTMLElement | null;
    if (folderTag) {
      e.stopPropagation();
      const fid = folderTag.getAttribute('data-folder-id');
      if (fid) setActiveFolder(fid, render);
      return;
    }
    if (target.closest('.card-visibility-switch') || target.closest('.toggle-hidden-btn')) {
      e.stopPropagation();
      toggleHiddenFromMain(entryId, renderAfterVisibilityToggle);
      return;
    }
    if (target.closest('.card-remove-collection-btn') || target.closest('.remove-collection-btn')) {
      e.stopPropagation();
      removeEntryFromCollection(entryId, state.activeFolderId, render);
      return;
    }
    if (target.closest('.card-favorite') || target.closest('.table-fav-btn') || target.closest('.icon-card-fav')) {
      e.stopPropagation();
      toggleFavorite(entryId, renderAfterFavoriteToggle);
      return;
    }
    const refreshBtn = target.closest('.refresh-btn') as HTMLElement | null;
    if (refreshBtn) {
      e.stopPropagation();
      refreshEntryIcon(entryId, refreshBtn, renderAfterVisit);
      return;
    }
    if (target.closest('.edit-btn')) {
      e.stopPropagation();
      openModal(entryId);
      return;
    }
    if (target.closest('.delete-btn')) {
      e.stopPropagation();
      deleteEntry(entryId, render);
      return;
    }
    if (target.closest('.card-open-btn')) {
      e.stopPropagation();
      visitEntry(entryId, renderAfterVisit);
      return;
    }
    if (state.pendingIcons.has(entryId)) {
      if (target.closest('.accept-icon-btn')) {
        e.stopPropagation();
        acceptPendingIcon(entryId, renderAfterVisit);
        return;
      }
      if (target.closest('.dismiss-icon-btn')) {
        e.stopPropagation();
        dismissPendingIcon(entryId, renderAfterVisit);
        return;
      }
      if (target.closest('.card-pending-icon-box') || target.closest('.table-pending-pill')) {
        return;
      }
    }
    visitEntry(entryId, renderAfterVisit);
  });

  grid.addEventListener('dragstart', (e: DragEvent) => {
    if (getIsMobileViewport()) return;
    const target = e.target as HTMLElement | null;
    const itemEl = target ? (target.closest('.card, .table-row, .icon-card') as HTMLElement | null) : null;
    if (!itemEl) return;
    const entryId = itemEl.getAttribute('data-id');
    if (!entryId) return;
    if (e.dataTransfer) {
      e.dataTransfer.setData('text/plain', entryId);
      e.dataTransfer.effectAllowed = 'copyMove';
    }
    itemEl.classList.add('is-dragging');
  });

  grid.addEventListener('dragend', (e: DragEvent) => {
    const target = e.target as HTMLElement | null;
    const itemEl = target ? (target.closest('.card, .table-row, .icon-card') as HTMLElement | null) : null;
    if (itemEl) {
      itemEl.classList.remove('is-dragging');
    }
  });

  grid.addEventListener('mousemove', (e: MouseEvent) => {
    if (getIsMobileViewport()) return;
    const target = e.target as HTMLElement | null;
    const itemEl = target ? (target.closest('.card, .icon-card') as HTMLElement | null) : null;
    if (!itemEl) return;

    pendingSpotlightTarget = itemEl;
    pendingSpotlightX = e.clientX;
    pendingSpotlightY = e.clientY;

    if (pendingSpotlightRafId !== null) return;
    const schedule =
      typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
        ? window.requestAnimationFrame.bind(window)
        : null;
    if (!schedule) return;

    pendingSpotlightRafId = schedule(() => {
      pendingSpotlightRafId = null;
      const el = pendingSpotlightTarget;
      pendingSpotlightTarget = null;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mouse-x', `${pendingSpotlightX - rect.left}px`);
      el.style.setProperty('--mouse-y', `${pendingSpotlightY - rect.top}px`);
    });
  });

  // Delegated image fallback (avoids inline onerror handlers on appended batches)
  grid.addEventListener(
    'error',
    (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target && target.tagName === 'IMG' && target.parentElement) {
        if (target.closest('.table-icon-frame')) {
          target.parentElement.innerHTML = '<span style="font-size:12px;">🌐</span>';
        } else if (target.closest('.icon-card-frame')) {
          target.parentElement.innerHTML = '<span style="font-size:20px;">🌐</span>';
        } else {
          target.parentElement.innerHTML = '<span class="icon-fallback">🌐</span>';
        }
      }
    },
    true
  );
}

export function setViewMode(mode: ViewLayoutMode): void {
  if (!['cards', 'table', 'icons'].includes(mode)) mode = 'cards';
  if (state.currentViewMode === mode) {
    const grid = document.getElementById('grid');
    if (grid && grid.children.length > 0) return;
  }
  state.currentViewMode = mode;
  localStorage.setItem(VIEW_LAYOUT_KEY, mode);

  const viewCardsBtn = document.getElementById('viewCardsBtn');
  const viewTableBtn = document.getElementById('viewTableBtn');
  const viewIconsBtn = document.getElementById('viewIconsBtn');

  if (viewCardsBtn) viewCardsBtn.classList.toggle('is-active', mode === 'cards');
  if (viewTableBtn) viewTableBtn.classList.toggle('is-active', mode === 'table');
  if (viewIconsBtn) viewIconsBtn.classList.toggle('is-active', mode === 'icons');

  renderCardsOnly();
}

function resolveEntryFolders(entry: BookmarkEntry, folderMap?: Map<string, Folder>): Folder[] {
  const ids = getEntryFolderIds(entry);
  const resolved: Folder[] = [];
  for (const fid of ids) {
    const folder = folderMap ? folderMap.get(fid) : state.folders.find(f => f.id === fid);
    if (folder) resolved.push(folder);
  }
  return resolved;
}

function renderCollectionChipsHtml(folders: Folder[], showHiddenBadge: boolean): string {
  const folderTags = folders
    .map(
      folder =>
        `<span class="tag folder-tag" data-folder-id="${escapeHtml(folder.id)}" style="--folder-color: ${escapeHtml(folder.color || '#0a84ff')}; background: color-mix(in srgb, var(--folder-color) 14%, transparent); color: var(--folder-color); border: 1px solid color-mix(in srgb, var(--folder-color) 32%, transparent);" title="Collection: ${escapeHtml(folder.name)} (Click to view collection)"><span>${escapeHtml(folder.icon || '📁')}</span> ${escapeHtml(folder.name)}</span>`
    )
    .join('');

  const hiddenBadge = showHiddenBadge
    ? `<span class="tag hidden-main-tag" title="Hidden from Main view">🙈 Hidden</span>`
    : '';

  return `${hiddenBadge}${folderTags}`;
}

export function renderCard(
  entry: BookmarkEntry,
  folderMap?: Map<string, Folder>,
  isMobileOverride?: boolean,
  isDarkOverride?: boolean
): HTMLElement {
  const card = document.createElement('div');
  const inUserCollection = isUserCollectionId(state.activeFolderId);
  card.className = `card${entry.hiddenFromMain ? ' is-hidden-from-main' : ''}${inUserCollection ? ' in-collection-view' : ''}`;
  card.setAttribute('data-id', entry.id);

  const isMobile = typeof isMobileOverride === 'boolean' ? isMobileOverride : getIsMobileViewport();
  const isDark = typeof isDarkOverride === 'boolean' ? isDarkOverride : getIsDarkTheme();
  if (!isMobile) {
    card.setAttribute('draggable', 'true');
  }

  const pendingIcon = state.pendingIcons.get(entry.id);
  if (pendingIcon) {
    card.classList.add('has-pending-icon');
  }

  const domain = getDomain(entry.url);
  const entryFolders = resolveEntryFolders(entry, folderMap);
  const activeCollection = inUserCollection
    ? (folderMap ? folderMap.get(state.activeFolderId) : state.folders.find(f => f.id === state.activeFolderId)) || null
    : null;
  const iconSrc = entry.icon || (entry as any).iconUrl || '';

  card.innerHTML = `
    <button class="card-favorite ${entry.isFavorite ? 'active' : ''}" title="${entry.isFavorite ? 'Unpin from favorites' : 'Pin to favorites'}">
      ${entry.isFavorite ? '★' : '☆'}
    </button>
    <div class="card-top">
      <div class="card-icon" title="Current icon">
        ${iconSrc
          ? `<img src="${escapeHtml(iconSrc)}" alt="" loading="lazy" decoding="async">`
          : '<span class="icon-fallback">🌐</span>'
        }
      </div>
      <div class="card-info">
        <div class="card-name" title="${escapeHtml(entry.name)}">
          <span class="card-title-text">${escapeHtml(entry.name)}</span>
          <span class="card-status-dot ${entry.health && entry.health.status === 'broken' ? 'is-broken' : 'is-online'}" title="${entry.health && entry.health.status === 'broken' ? 'Website unreachable or broken' : 'Website online'}"></span>
        </div>
        <div class="card-url" title="${escapeHtml(entry.url)}">
          <span>${escapeHtml(domain)}</span>
          <svg class="card-url-arrow" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>
        </div>
      </div>
      ${pendingIcon ? `
        <div class="card-pending-icon-box" title="New icon proposed">
          <span class="pending-badge">New Icon</span>
          <div class="pending-preview-row">
            <div class="card-icon new-icon-preview" title="New icon preview">
              <img src="${escapeHtml(pendingIcon)}" alt="" decoding="async">
            </div>
            <button type="button" class="btn-accept accept-icon-btn" title="Accept new icon">✓ Accept</button>
            <button type="button" class="btn btn-ghost dismiss-icon-btn" title="Dismiss new icon">✕</button>
          </div>
        </div>
      ` : ''}
    </div>
    ${entry.description ? `<div class="card-description">${escapeHtml(entry.description)}</div>` : ''}
    ${entry.health && entry.health.status === 'broken' ? `
      <div class="card-health-pill broken" title="${escapeHtml(entry.health.error || 'Website unreachable or dead link')}">
        ⚠️ Offline / Dead
      </div>
    ` : ''}
    <div class="card-meta">
      <div class="card-tags-row">
        ${renderCollectionChipsHtml(entryFolders, Boolean(entry.hiddenFromMain) && !inUserCollection)}
        ${(entry.categories || []).map(cat => `<span class="tag" ${getCategoryTagStyle(cat, isDark)}>${escapeHtml(cat)}</span>`).join('')}
      </div>
      <div class="card-footer-row">
        <div class="card-footer-left">
          <span class="meta-item meta-added-date" title="Added: ${formatDateFull(entry.dateAdded)}">Added ${timeAgo(entry.dateAdded)}</span>
          ${normalizeVisitCount(entry.visitCount) > 0 ? `
            <span class="meta-dot"></span>
            <span class="meta-item">${escapeHtml(String(normalizeVisitCount(entry.visitCount)))} visit${normalizeVisitCount(entry.visitCount) !== 1 ? 's' : ''}</span>
          ` : ''}
        </div>
        <div class="card-footer-right">
          <button type="button" class="card-open-btn" title="Open ${escapeHtml(entry.name)} in new tab">
            <span>Open</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
          </button>
          <div class="card-actions">
            <button class="btn btn-ghost refresh-btn" title="Check for updated icon">🔄</button>
            <button class="btn btn-ghost edit-btn" title="Edit">✏️</button>
            <button class="btn btn-danger delete-btn" title="Delete">🗑️</button>
          </div>
        </div>
      </div>
      ${inUserCollection ? `
        <div class="card-collection-bar">
          <button type="button" class="card-visibility-switch ${entry.hiddenFromMain ? 'is-hidden' : ''}" role="switch" aria-checked="${!entry.hiddenFromMain}" title="${entry.hiddenFromMain ? 'Hidden from Main view — click to show in Main' : 'Visible in Main view — click to hide from Main'}">
            <span class="vis-switch-track"><span class="vis-switch-thumb"></span></span>
            <span class="vis-switch-label">${entry.hiddenFromMain ? 'Hidden from Main' : 'In Main'}</span>
          </button>
          <button type="button" class="card-remove-collection-btn" title="Remove from ${escapeHtml(activeCollection?.name || 'collection')} (keeps bookmark in library)">✕ Remove</button>
        </div>
      ` : ''}
    </div>
  `;

  return card;
}

export function renderTableRow(
  entry: BookmarkEntry,
  folderMap?: Map<string, Folder>,
  isMobileOverride?: boolean,
  isDarkOverride?: boolean
): HTMLElement {
  const row = document.createElement('div');
  const inUserCollection = isUserCollectionId(state.activeFolderId);
  row.className = `table-row${entry.hiddenFromMain ? ' is-hidden-from-main' : ''}${inUserCollection ? ' in-collection-view' : ''}`;
  row.setAttribute('data-id', entry.id);

  const isMobile = typeof isMobileOverride === 'boolean' ? isMobileOverride : getIsMobileViewport();
  const isDark = typeof isDarkOverride === 'boolean' ? isDarkOverride : getIsDarkTheme();
  if (!isMobile) {
    row.setAttribute('draggable', 'true');
  }

  const domain = getDomain(entry.url);
  const entryFolders = resolveEntryFolders(entry, folderMap);
  const activeCollection = inUserCollection
    ? (folderMap ? folderMap.get(state.activeFolderId) : state.folders.find(f => f.id === state.activeFolderId)) || null
    : null;
  const iconSrc = entry.icon || (entry as any).iconUrl || '';
  const pendingIcon = state.pendingIcons.get(entry.id);
  if (pendingIcon) {
    row.classList.add('has-pending-icon');
  }

  row.innerHTML = `
    <div class="table-cell-fav">
      <button class="table-fav-btn ${entry.isFavorite ? 'active' : ''}" title="${entry.isFavorite ? 'Unpin from favorites' : 'Pin to favorites'}">
        ${entry.isFavorite ? '★' : '☆'}
      </button>
    </div>
    <div class="table-cell-icon">
      <div class="table-icon-frame" title="${escapeHtml(entry.name)}">
        ${iconSrc
          ? `<img src="${escapeHtml(iconSrc)}" alt="" loading="lazy" decoding="async">`
          : '<span style="font-size:12px;">🌐</span>'
        }
      </div>
    </div>
    <div class="table-cell-main">
      <div class="table-main-content">
        <div class="table-title-row">
          <span class="table-name" title="${escapeHtml(entry.name)}">${escapeHtml(entry.name)}</span>
          ${entry.health && entry.health.status === 'broken' ? '<span class="table-broken-badge">⚠️ Offline</span>' : ''}
        </div>
        <span class="table-domain" title="${escapeHtml(entry.url)}">
          ${escapeHtml(domain)}
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>
        </span>
      </div>
      ${pendingIcon ? `
        <div class="table-pending-pill" title="New icon proposed">
          <span class="pending-badge">New Icon</span>
          <div class="table-new-icon-preview" title="New icon preview">
            <img src="${escapeHtml(pendingIcon)}" alt="" decoding="async">
          </div>
          <button type="button" class="btn-accept accept-icon-btn table-accept-btn" title="Accept new icon">✓ Accept</button>
          <button type="button" class="btn btn-ghost dismiss-icon-btn table-dismiss-btn" title="Dismiss new icon">✕</button>
        </div>
      ` : ''}
    </div>
    <div class="table-cell-tags">
      ${renderCollectionChipsHtml(entryFolders, Boolean(entry.hiddenFromMain) && !inUserCollection)}
      ${(entry.categories || []).map(cat => `<span class="tag" ${getCategoryTagStyle(cat, isDark)}>${escapeHtml(cat)}</span>`).join('')}
    </div>
    <div class="table-cell-visits">
      ${normalizeVisitCount(entry.visitCount) > 0 ? `${escapeHtml(String(normalizeVisitCount(entry.visitCount)))} visit${normalizeVisitCount(entry.visitCount) !== 1 ? 's' : ''}` : '—'}
    </div>
    <div class="table-cell-date" title="Added: ${formatDateFull(entry.dateAdded)}">
      ${timeAgo(entry.dateAdded)}
    </div>
    <div class="table-cell-actions">
      ${inUserCollection ? `
        <button class="table-action-btn toggle-hidden-btn ${entry.hiddenFromMain ? 'is-hidden' : ''}" title="${entry.hiddenFromMain ? 'Hidden from Main — click to show in Main' : 'Visible in Main — click to hide from Main'}">${entry.hiddenFromMain ? '🙈' : '👁️'}</button>
        <button class="table-action-btn remove-collection-btn" title="Remove from ${escapeHtml(activeCollection?.name || 'collection')}">✕</button>
      ` : ''}
      <button class="table-action-btn refresh-btn" title="Refresh icon">🔄</button>
      <button class="table-action-btn edit-btn" title="Edit">✏️</button>
      <button class="table-action-btn delete-btn" title="Delete">🗑️</button>
    </div>
  `;

  return row;
}

export function renderIconCard(
  entry: BookmarkEntry,
  folderMap?: Map<string, Folder>,
  isMobileOverride?: boolean
): HTMLElement {
  const card = document.createElement('div');
  const inUserCollection = isUserCollectionId(state.activeFolderId);
  card.className = `icon-card${entry.hiddenFromMain ? ' is-hidden-from-main' : ''}${inUserCollection ? ' in-collection-view' : ''}`;
  card.setAttribute('data-id', entry.id);

  const isMobile = typeof isMobileOverride === 'boolean' ? isMobileOverride : getIsMobileViewport();
  if (!isMobile) {
    card.setAttribute('draggable', 'true');
  }

  const entryFolders = resolveEntryFolders(entry, folderMap);
  const activeCollection = inUserCollection
    ? (folderMap ? folderMap.get(state.activeFolderId) : state.folders.find(f => f.id === state.activeFolderId)) || null
    : null;
  const iconSrc = entry.icon || (entry as any).iconUrl || '';
  const folderDotsHtml = entryFolders
    .slice(0, 3)
    .map(
      f =>
        `<span class="icon-card-folder-dot" style="background: ${escapeHtml(f.color || 'var(--accent)')};" title="Collection: ${escapeHtml(f.name)}"></span>`
    )
    .join('');

  card.innerHTML = `
    <div class="icon-card-header">
      <div class="icon-card-actions">
        ${inUserCollection ? `
          <button class="icon-card-action-btn toggle-hidden-btn ${entry.hiddenFromMain ? 'is-hidden' : ''}" title="${entry.hiddenFromMain ? 'Hidden from Main — click to show in Main' : 'Visible in Main — click to hide from Main'}">${entry.hiddenFromMain ? '🙈' : '👁️'}</button>
          <button class="icon-card-action-btn remove-collection-btn" title="Remove from ${escapeHtml(activeCollection?.name || 'collection')}">✕</button>
        ` : ''}
        <button class="icon-card-action-btn edit-btn" title="Edit">✏️</button>
        <button class="icon-card-action-btn delete-btn" title="Delete">🗑️</button>
      </div>
      <button class="icon-card-fav ${entry.isFavorite ? 'active' : ''}" title="${entry.isFavorite ? 'Unpin from favorites' : 'Pin to favorites'}">
        ${entry.isFavorite ? '★' : '☆'}
      </button>
    </div>
    <div class="icon-card-frame">
      ${iconSrc
        ? `<img src="${escapeHtml(iconSrc)}" alt="" loading="lazy" decoding="async">`
        : '<span style="font-size:20px;">🌐</span>'
      }
    </div>
    <div class="icon-card-name" title="${escapeHtml(entry.name)}${entry.hiddenFromMain ? ' (Hidden from Main)' : ''}">
      ${folderDotsHtml}
      <span>${escapeHtml(entry.name)}</span>
    </div>
  `;

  return card;
}

function renderGridItem(
  entry: BookmarkEntry,
  mode: ViewLayoutMode,
  folderMap: Map<string, Folder>,
  isMobile: boolean,
  isDark: boolean
): HTMLElement {
  if (mode === 'table') return renderTableRow(entry, folderMap, isMobile, isDark);
  if (mode === 'icons') return renderIconCard(entry, folderMap, isMobile);
  return renderCard(entry, folderMap, isMobile, isDark);
}

function updateGridLoadMoreSentinel(grid: HTMLElement): void {
  disconnectGridObserver();
  const existing = grid.querySelector('#gridLoadMoreSentinel');
  if (existing) existing.remove();

  const remaining = paginatedEntries.length - paginatedCursor;
  if (remaining <= 0) return;

  const sentinel = document.createElement('div');
  sentinel.id = 'gridLoadMoreSentinel';
  sentinel.className = 'grid-load-more-sentinel';
  sentinel.innerHTML = `<button type="button" class="btn btn-secondary grid-load-more-btn">Load more (showing ${paginatedCursor} of ${paginatedEntries.length})</button>`;
  grid.appendChild(sentinel);

  if (typeof IntersectionObserver !== 'undefined') {
    gridLoadMoreObserver = new IntersectionObserver(
      entries => {
        if (entries.some(e => e.isIntersecting)) {
          appendNextGridPage();
        }
      },
      { rootMargin: '300px' }
    );
    gridLoadMoreObserver.observe(sentinel);
  }
}

export function appendNextGridPage(): number {
  const grid = document.getElementById('grid');
  if (!grid || !paginatedFolderMap) return 0;
  if (paginatedCursor >= paginatedEntries.length) {
    updateGridLoadMoreSentinel(grid);
    return 0;
  }

  const pageSize = getGridPageSize(paginatedMode);
  const end = Math.min(paginatedEntries.length, paginatedCursor + pageSize);
  const frag = document.createDocumentFragment();
  for (let i = paginatedCursor; i < end; i++) {
    frag.appendChild(
      renderGridItem(paginatedEntries[i], paginatedMode, paginatedFolderMap, paginatedIsMobile, paginatedIsDark)
    );
  }

  const sentinel = grid.querySelector('#gridLoadMoreSentinel');
  if (sentinel) {
    grid.insertBefore(frag, sentinel);
  } else {
    grid.appendChild(frag);
  }

  const added = end - paginatedCursor;
  paginatedCursor = end;
  updateGridLoadMoreSentinel(grid);
  return added;
}

export function renderCardsOnly(): void {
  disconnectGridObserver();
  if (pendingSpotlightRafId !== null && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
    window.cancelAnimationFrame(pendingSpotlightRafId);
    pendingSpotlightRafId = null;
    pendingSpotlightTarget = null;
  }

  const filtered = getFilteredEntries();
  const statsText = document.getElementById('statsText');
  const activeCatFilterBanner = document.getElementById('activeCatFilterBanner');
  const activeCatFilterBannerLeft = document.getElementById('activeCatFilterBannerLeft');
  const grid = document.getElementById('grid');
  const emptyState = document.getElementById('emptyState');

  // Update stats
  const visibleMainTotal = state.entries.filter(e => !e.hiddenFromMain).length;
  let viewTotal = visibleMainTotal;
  if (state.activeFolderId === 'all') {
    viewTotal = state.includeHiddenInSearch ? state.entries.length : visibleMainTotal;
  } else if (state.activeFolderId === 'favorites') {
    viewTotal = state.entries.filter(e => e.isFavorite).length;
  } else if (state.activeFolderId === 'unorganized') {
    viewTotal = state.entries.filter(e => getEntryFolderIds(e).length === 0).length;
  } else if (state.activeFolderId === 'broken') {
    viewTotal = state.entries.filter(e => e.health && e.health.status === 'broken').length;
  } else if (isUserCollectionId(state.activeFolderId)) {
    viewTotal = state.entries.filter(e => entryBelongsToCollection(e, state.activeFolderId)).length;
  }

  const showing = filtered.length;
  const activeCats = Array.from(state.selectedFilterCategories);
  const hiddenSuffix = state.activeFolderId === 'all' && state.includeHiddenInSearch ? ' · incl. hidden' : '';

  if (statsText) {
    if (viewTotal === 0) {
      statsText.textContent = `0 sites${hiddenSuffix}`;
    } else if (showing === viewTotal) {
      statsText.textContent = `${viewTotal} site${viewTotal !== 1 ? 's' : ''}${hiddenSuffix}`;
    } else {
      statsText.textContent = `Showing ${showing} of ${viewTotal} site${viewTotal !== 1 ? 's' : ''}${hiddenSuffix}`;
    }
  }

  // Update header count badge (Stitch mobile header & desktop pill)
  const headerCountBadge = document.getElementById('headerCountBadge');
  if (headerCountBadge) {
    headerCountBadge.textContent = String(visibleMainTotal);
  }

  // Dynamic search placeholder
  const searchInput = document.getElementById('searchInput') as HTMLInputElement | null;
  if (searchInput && !searchInput.value) {
    searchInput.placeholder = `Search ${visibleMainTotal} bookmarks…`;
  }

  // Active Category Filter Banner
  if (activeCatFilterBanner) {
    if (activeCats.length > 0 && activeCats.length < getAllCategories().length) {
      activeCatFilterBanner.style.display = 'flex';
      if (activeCatFilterBannerLeft) {
        activeCatFilterBannerLeft.innerHTML = `
          <span>Filtering by category:</span>
          ${activeCats.map(cat => {
            const rawColor = state.categoryColors && state.categoryColors[cat.toLowerCase()];
            const color = sanitizeHexColor(rawColor, '') || 'var(--accent)';
            return `<span class="active-cat-filter-tag" style="background: color-mix(in srgb, ${color} 18%, transparent); color: ${color}; border: 1px solid color-mix(in srgb, ${color} 40%, transparent);">${escapeHtml(cat)}</span>`;
          }).join(' ')}
          <span style="color: var(--text-secondary); font-size: 0.78rem;">(${showing} website${showing !== 1 ? 's' : ''})</span>
        `;
      }
    } else {
      activeCatFilterBanner.style.display = 'none';
    }
  }

  if (!grid || !emptyState) return;

  // Show/hide empty state when entire vault has no bookmarks
  if (state.entries.length === 0) {
    grid.style.display = 'none';
    emptyState.style.display = 'block';
    return;
  }

  const mode = state.currentViewMode;
  grid.style.display = mode === 'table' ? 'flex' : 'grid';
  grid.className = 'grid view-' + mode;
  emptyState.style.display = 'none';

  grid.innerHTML = '';

  if (filtered.length === 0) {
    const hiddenMatches = countHiddenSearchMatches();
    const emptyMsg = document.createElement('div');
    emptyMsg.className = 'grid-empty-message';
    if (state.activeFolderId === 'all' && hiddenMatches > 0) {
      emptyMsg.innerHTML = `
        <div class="grid-empty-icon">🙈</div>
        <p>No visible bookmarks matched. <strong>${hiddenMatches}</strong> hidden bookmark${hiddenMatches !== 1 ? 's' : ''} matched your filters.</p>
        <button type="button" class="btn btn-secondary btn-sm" id="showHiddenMatchesBtn">👁️ Show ${hiddenMatches} hidden match${hiddenMatches !== 1 ? 'es' : ''}</button>
      `;
      emptyMsg.querySelector('#showHiddenMatchesBtn')?.addEventListener('click', () => {
        state.includeHiddenInSearch = true;
        const toggleBtn = document.getElementById('searchIncludeHiddenBtn');
        if (toggleBtn) {
          toggleBtn.classList.add('active');
          toggleBtn.setAttribute('aria-pressed', 'true');
          toggleBtn.title = 'Including hidden collection webpages in search (click to hide)';
          const iconSpan = toggleBtn.querySelector('.search-hidden-icon');
          if (iconSpan) iconSpan.textContent = '👁️';
        }
        renderCardsOnly();
      });
    } else if (isUserCollectionId(state.activeFolderId)) {
      emptyMsg.innerHTML = `
        <div class="grid-empty-icon">📂</div>
        <p>No websites in this collection yet (or none match your filters).</p>
      `;
    } else {
      emptyMsg.innerHTML = `
        <div class="grid-empty-icon">🔍</div>
        <p>No matching websites found.</p>
      `;
    }
    grid.appendChild(emptyMsg);
    return;
  }

  bindGridDelegatedListeners(grid);

  const folderMap = new Map<string, Folder>();
  for (const f of state.folders) {
    folderMap.set(f.id, f);
  }

  paginatedEntries = filtered;
  paginatedFolderMap = folderMap;
  paginatedMode = mode;
  paginatedIsMobile = getIsMobileViewport();
  paginatedIsDark = getIsDarkTheme();

  const firstFragment = document.createDocumentFragment();
  if (mode === 'table') {
    const headerRow = document.createElement('div');
    headerRow.className = 'table-header-row';
    headerRow.innerHTML = `
      <span class="th-fav"></span>
      <span class="th-icon"></span>
      <span class="th-name">Website</span>
      <span class="th-tags">Collections & Categories</span>
      <span class="th-visits">Visits</span>
      <span class="th-date">Added</span>
      <span class="th-actions" style="text-align: right;">Actions</span>
    `;
    firstFragment.appendChild(headerRow);
  }

  const pageSize = getGridPageSize(mode);
  const initialEnd = Math.min(filtered.length, pageSize);

  for (let i = 0; i < initialEnd; i++) {
    firstFragment.appendChild(
      renderGridItem(filtered[i], mode, folderMap, paginatedIsMobile, paginatedIsDark)
    );
  }
  grid.appendChild(firstFragment);
  paginatedCursor = initialEnd;
  updateGridLoadMoreSentinel(grid);
}

export function render(): void {
  renderFoldersSidebar(render);
  populateCategories(renderCardsOnly);
  renderCardsOnly();
  if (state.isInsightsOpen) {
    renderInsightsDashboard(undefined, undefined, render);
  }
}
