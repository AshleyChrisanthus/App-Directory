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

let pendingRenderRafId: number | null = null;
let currentRenderToken = 0;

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

export function renderCard(entry: BookmarkEntry, folderMap?: Map<string, Folder>): HTMLElement {
  const card = document.createElement('div');
  const inUserCollection = isUserCollectionId(state.activeFolderId);
  card.className = `card${entry.hiddenFromMain ? ' is-hidden-from-main' : ''}${inUserCollection ? ' in-collection-view' : ''}`;
  card.setAttribute('data-id', entry.id);

  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
  if (!isMobile) {
    card.setAttribute('draggable', 'true');
    card.addEventListener('dragstart', (e: DragEvent) => {
      if (e.dataTransfer) {
        e.dataTransfer.setData('text/plain', entry.id);
        e.dataTransfer.effectAllowed = 'copyMove';
      }
      card.classList.add('is-dragging');
    });
    card.addEventListener('dragend', () => {
      card.classList.remove('is-dragging');
    });
    card.addEventListener('mousemove', (e: MouseEvent) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
      card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
    });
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
          ? `<img src="${escapeHtml(iconSrc)}" alt="" loading="lazy" decoding="async" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>🌐</span>'">`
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
              <img src="${escapeHtml(pendingIcon)}" alt="" decoding="async" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>🌐</span>'">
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
        ${(entry.categories || []).map(cat => `<span class="tag" ${getCategoryTagStyle(cat)}>${escapeHtml(cat)}</span>`).join('')}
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

  // Single delegated click listener for all card actions
  card.addEventListener('click', (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    const folderTag = target.closest('.folder-tag') as HTMLElement | null;
    if (folderTag) {
      e.stopPropagation();
      const fid = folderTag.getAttribute('data-folder-id');
      if (fid) setActiveFolder(fid, render);
      return;
    }
    if (target.closest('.card-visibility-switch')) {
      e.stopPropagation();
      toggleHiddenFromMain(entry.id, render);
      return;
    }
    if (target.closest('.card-remove-collection-btn')) {
      e.stopPropagation();
      removeEntryFromCollection(entry.id, state.activeFolderId, render);
      return;
    }
    if (target.closest('.card-favorite')) {
      e.stopPropagation();
      toggleFavorite(entry.id, render);
      return;
    }
    const refreshBtn = target.closest('.refresh-btn') as HTMLElement | null;
    if (refreshBtn) {
      e.stopPropagation();
      refreshEntryIcon(entry.id, refreshBtn, render);
      return;
    }
    if (target.closest('.edit-btn')) {
      e.stopPropagation();
      openModal(entry.id);
      return;
    }
    if (target.closest('.delete-btn')) {
      e.stopPropagation();
      deleteEntry(entry.id, render);
      return;
    }
    if (target.closest('.card-open-btn')) {
      e.stopPropagation();
      visitEntry(entry.id, render);
      return;
    }
    if (pendingIcon) {
      if (target.closest('.accept-icon-btn')) {
        e.stopPropagation();
        acceptPendingIcon(entry.id, render);
        return;
      }
      if (target.closest('.dismiss-icon-btn')) {
        e.stopPropagation();
        dismissPendingIcon(entry.id, render);
        return;
      }
      if (target.closest('.card-pending-icon-box')) return;
    }
    visitEntry(entry.id, render);
  });

  return card;
}

export function renderTableRow(entry: BookmarkEntry, folderMap?: Map<string, Folder>): HTMLElement {
  const row = document.createElement('div');
  const inUserCollection = isUserCollectionId(state.activeFolderId);
  row.className = `table-row${entry.hiddenFromMain ? ' is-hidden-from-main' : ''}${inUserCollection ? ' in-collection-view' : ''}`;
  row.setAttribute('data-id', entry.id);

  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
  if (!isMobile) {
    row.setAttribute('draggable', 'true');
    row.addEventListener('dragstart', (e: DragEvent) => {
      if (e.dataTransfer) {
        e.dataTransfer.setData('text/plain', entry.id);
        e.dataTransfer.effectAllowed = 'copyMove';
      }
      row.classList.add('is-dragging');
    });
    row.addEventListener('dragend', () => {
      row.classList.remove('is-dragging');
    });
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
          ? `<img src="${escapeHtml(iconSrc)}" alt="" loading="lazy" decoding="async" onerror="this.parentElement.innerHTML='<span style=\\'font-size:12px;\\'>🌐</span>'">`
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
            <img src="${escapeHtml(pendingIcon)}" alt="" decoding="async" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>🌐</span>'">
          </div>
          <button type="button" class="btn-accept accept-icon-btn table-accept-btn" title="Accept new icon">✓ Accept</button>
          <button type="button" class="btn btn-ghost dismiss-icon-btn table-dismiss-btn" title="Dismiss new icon">✕</button>
        </div>
      ` : ''}
    </div>
    <div class="table-cell-tags">
      ${renderCollectionChipsHtml(entryFolders, Boolean(entry.hiddenFromMain) && !inUserCollection)}
      ${(entry.categories || []).map(cat => `<span class="tag" ${getCategoryTagStyle(cat)}>${escapeHtml(cat)}</span>`).join('')}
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

  row.addEventListener('click', (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    const folderTag = target.closest('.folder-tag') as HTMLElement | null;
    if (folderTag) {
      e.stopPropagation();
      const fid = folderTag.getAttribute('data-folder-id');
      if (fid) setActiveFolder(fid, render);
      return;
    }
    if (target.closest('.toggle-hidden-btn')) {
      e.stopPropagation();
      toggleHiddenFromMain(entry.id, render);
      return;
    }
    if (target.closest('.remove-collection-btn')) {
      e.stopPropagation();
      removeEntryFromCollection(entry.id, state.activeFolderId, render);
      return;
    }
    if (target.closest('.table-fav-btn')) {
      e.stopPropagation();
      toggleFavorite(entry.id, render);
      return;
    }
    const refreshBtn = target.closest('.refresh-btn') as HTMLElement | null;
    if (refreshBtn) {
      e.stopPropagation();
      refreshEntryIcon(entry.id, refreshBtn, render);
      return;
    }
    if (target.closest('.edit-btn')) {
      e.stopPropagation();
      openModal(entry.id);
      return;
    }
    if (target.closest('.delete-btn')) {
      e.stopPropagation();
      deleteEntry(entry.id, render);
      return;
    }
    if (pendingIcon) {
      if (target.closest('.accept-icon-btn')) {
        e.stopPropagation();
        acceptPendingIcon(entry.id, render);
        return;
      }
      if (target.closest('.dismiss-icon-btn')) {
        e.stopPropagation();
        dismissPendingIcon(entry.id, render);
        return;
      }
      if (target.closest('.table-pending-pill')) return;
    }
    visitEntry(entry.id, render);
  });

  return row;
}

export function renderIconCard(entry: BookmarkEntry, folderMap?: Map<string, Folder>): HTMLElement {
  const card = document.createElement('div');
  const inUserCollection = isUserCollectionId(state.activeFolderId);
  card.className = `icon-card${entry.hiddenFromMain ? ' is-hidden-from-main' : ''}${inUserCollection ? ' in-collection-view' : ''}`;
  card.setAttribute('data-id', entry.id);

  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
  if (!isMobile) {
    card.setAttribute('draggable', 'true');
    card.addEventListener('dragstart', (e: DragEvent) => {
      if (e.dataTransfer) {
        e.dataTransfer.setData('text/plain', entry.id);
        e.dataTransfer.effectAllowed = 'copyMove';
      }
      card.classList.add('is-dragging');
    });
    card.addEventListener('dragend', () => {
      card.classList.remove('is-dragging');
    });
    card.addEventListener('mousemove', (e: MouseEvent) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
      card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
    });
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
        ? `<img src="${escapeHtml(iconSrc)}" alt="" loading="lazy" decoding="async" onerror="this.parentElement.innerHTML='<span style=\\'font-size:20px;\\'>🌐</span>'">`
        : '<span style="font-size:20px;">🌐</span>'
      }
    </div>
    <div class="icon-card-name" title="${escapeHtml(entry.name)}${entry.hiddenFromMain ? ' (Hidden from Main)' : ''}">
      ${folderDotsHtml}
      <span>${escapeHtml(entry.name)}</span>
    </div>
  `;

  card.addEventListener('click', (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    if (target.closest('.toggle-hidden-btn')) {
      e.stopPropagation();
      toggleHiddenFromMain(entry.id, render);
      return;
    }
    if (target.closest('.remove-collection-btn')) {
      e.stopPropagation();
      removeEntryFromCollection(entry.id, state.activeFolderId, render);
      return;
    }
    if (target.closest('.icon-card-fav')) {
      e.stopPropagation();
      toggleFavorite(entry.id, render);
      return;
    }
    if (target.closest('.edit-btn')) {
      e.stopPropagation();
      openModal(entry.id);
      return;
    }
    if (target.closest('.delete-btn')) {
      e.stopPropagation();
      deleteEntry(entry.id, render);
      return;
    }
    visitEntry(entry.id, render);
  });

  return card;
}

export function renderCardsOnly(): void {
  if (pendingRenderRafId !== null && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
    window.cancelAnimationFrame(pendingRenderRafId);
    pendingRenderRafId = null;
  }
  const renderToken = ++currentRenderToken;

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

  const folderMap = new Map<string, Folder>();
  for (const f of state.folders) {
    folderMap.set(f.id, f);
  }

  const renderItem = (entry: BookmarkEntry): HTMLElement => {
    if (mode === 'table') return renderTableRow(entry, folderMap);
    if (mode === 'icons') return renderIconCard(entry, folderMap);
    return renderCard(entry, folderMap);
  };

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

  const INITIAL_BATCH = mode === 'icons' ? 36 : 18;
  const CHUNK_SIZE = mode === 'icons' ? 60 : 32;
  const initialEnd = Math.min(filtered.length, INITIAL_BATCH);

  for (let i = 0; i < initialEnd; i++) {
    firstFragment.appendChild(renderItem(filtered[i]));
  }
  grid.appendChild(firstFragment);

  if (initialEnd < filtered.length) {
    let cursor = initialEnd;
    const renderNextChunk = () => {
      if (renderToken !== currentRenderToken) return;
      const frag = document.createDocumentFragment();
      const end = Math.min(filtered.length, cursor + CHUNK_SIZE);
      for (let i = cursor; i < end; i++) {
        frag.appendChild(renderItem(filtered[i]));
      }
      grid.appendChild(frag);
      cursor = end;
      if (cursor < filtered.length && typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
        pendingRenderRafId = window.requestAnimationFrame(renderNextChunk);
      } else {
        pendingRenderRafId = null;
      }
    };

    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      pendingRenderRafId = window.requestAnimationFrame(renderNextChunk);
    } else {
      renderNextChunk();
    }
  }
}

export function render(): void {
  renderFoldersSidebar(render);
  populateCategories(renderCardsOnly);
  renderCardsOnly();
  if (state.isInsightsOpen) {
    renderInsightsDashboard(undefined, undefined, render);
  }
}
