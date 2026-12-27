import type { Folder, BookmarkEntry } from '../../types';
import { state } from '../../core/state';
import { getLatestStoredEntries, saveEntriesBatch, saveFolder } from '../../core/storage';
import { escapeHtml, showToast, getFaviconUrl } from '../../utils/dom';
import { modalDialogController } from '../../utils/dialog';
import { clearFormErrors, focusFirstInvalid, setFieldError } from '../../utils/formValidation';
import {
  getEntryFolderIds,
  entryBelongsToCollection,
  syncLegacyFolderFields
} from '../../utils/collections';
import { closeEmojiPicker, renderFolderEmojiQuickRow } from './emoji-picker';
import { renderFoldersSidebar, setActiveFolder } from './sidebar';

let inlineFolderCallback: ((id: string) => void) | null = null;

export function openFolderModal(folderId: string | null = null, onCreatedCallback: ((id: string) => void) | null = null): void {
  state.editingFolderId = folderId;
  inlineFolderCallback = typeof onCreatedCallback === 'function' ? onCreatedCallback : null;
  closeEmojiPicker();

  const folderModalTitle = document.getElementById('folderModalTitle');
  const folderNameInput = document.getElementById('folderNameInput') as HTMLInputElement | null;
  const folderIconInput = document.getElementById('folderIconInput') as HTMLInputElement | null;
  const folderColorInput = document.getElementById('folderColorInput') as HTMLInputElement | null;
  const folderIconDisplay = document.getElementById('folderIconDisplay');
  const folderModalBackdrop = document.getElementById('folderModalBackdrop');

  if (folderId) {
    const folder = state.folders.find(f => f.id === folderId);
    if (folder) {
      if (folderModalTitle) folderModalTitle.textContent = 'Edit Collection';
      if (folderNameInput) folderNameInput.value = folder.name || '';
      if (folderIconInput) folderIconInput.value = folder.icon || '📁';
      if (folderColorInput) folderColorInput.value = folder.color || '#0a84ff';
      if (folderIconDisplay) folderIconDisplay.textContent = folder.icon || '📁';
    }
  } else {
    if (folderModalTitle) folderModalTitle.textContent = 'New Collection';
    if (folderNameInput) folderNameInput.value = '';
    if (folderIconInput) folderIconInput.value = '📁';
    if (folderColorInput) folderColorInput.value = '#0a84ff';
    if (folderIconDisplay) folderIconDisplay.textContent = '📁';
  }

  renderFolderEmojiQuickRow();
  const folderForm = document.getElementById('folderForm');
  clearFormErrors(folderForm);
  const folderModal = document.getElementById('folderModal');
  if (folderModalBackdrop) {
    folderModalBackdrop.classList.add('active');
    if (folderModal) {
      modalDialogController.open({
        backdropEl: folderModalBackdrop,
        dialogEl: folderModal,
        initialFocus: folderNameInput || folderModal,
        onRequestClose: closeFolderModal
      });
    }
  }
}

export function closeFolderModal(): void {
  closeEmojiPicker();
  const folderModalBackdrop = document.getElementById('folderModalBackdrop');
  if (folderModalBackdrop) {
    folderModalBackdrop.classList.remove('active');
    modalDialogController.close(folderModalBackdrop);
  }
  inlineFolderCallback = null;
}

export function saveFolderForm(e: Event, onFolderUpdated?: () => void): void {
  e.preventDefault();
  const folderForm = document.getElementById('folderForm');
  const folderNameInput = document.getElementById('folderNameInput') as HTMLInputElement | null;
  const folderIconInput = document.getElementById('folderIconInput') as HTMLInputElement | null;
  const folderColorInput = document.getElementById('folderColorInput') as HTMLInputElement | null;

  if (!folderNameInput) return;
  clearFormErrors(folderForm);
  const name = folderNameInput.value.trim();
  if (!name) {
    setFieldError(folderNameInput, 'Please enter a collection name.');
    focusFirstInvalid(folderForm);
    return;
  }
  const icon = (folderIconInput && folderIconInput.value.trim()) || '📁';
  const color = (folderColorInput && folderColorInput.value) || '#0a84ff';

  let createdFolderId: string | null = null;
  let savedFolder: Folder | null = null;

  if (state.editingFolderId) {
    const folder = state.folders.find(f => f.id === state.editingFolderId);
    if (folder) {
      folder.name = name;
      folder.icon = icon;
      folder.color = color;
      (folder as any).dateModified = new Date().toISOString();
      savedFolder = folder;
      showToast(`Updated collection "${name}"`);
    }
  } else {
    const newFolder: Folder = {
      id: `f-${Date.now()}`,
      name,
      icon,
      color,
      dateAdded: new Date().toISOString()
    };
    state.folders.push(newFolder);
    createdFolderId = newFolder.id;
    savedFolder = newFolder;
    showToast(`Created collection "${name}" 📁`);
  }

  if (savedFolder) {
    saveFolder(savedFolder);
  }
  const cb = inlineFolderCallback;
  closeFolderModal();
  renderFoldersSidebar(onFolderUpdated);
  if (onFolderUpdated) onFolderUpdated();

  if (createdFolderId && typeof cb === 'function') {
    cb(createdFolderId);
  }
}

let selectedBookmarksToMove = new Set<string>();
let addBmSearchQuery = '';
let addBmSourceFilter = 'all';

export function openAddBookmarksModal(onSuccess?: () => void): void {
  let folder = state.folders.find(f => f.id === state.activeFolderId);
  if (!folder) {
    if (state.folders.length > 0) {
      setActiveFolder(state.folders[0].id, onSuccess);
      folder = state.folders.find(f => f.id === state.activeFolderId);
    } else {
      openFolderModal(null, newFolderId => {
        setActiveFolder(newFolderId, onSuccess);
        openAddBookmarksModal(onSuccess);
      });
      return;
    }
  }
  if (!folder) return;

  selectedBookmarksToMove.clear();
  addBmSearchQuery = '';
  addBmSourceFilter = 'all';

  const addBmSearchInput = document.getElementById('addBmSearchInput') as HTMLInputElement | null;
  const addBmSearchClear = document.getElementById('addBmSearchClear');
  const addBookmarksModalIcon = document.getElementById('addBookmarksModalIcon');
  const addBookmarksModalTitle = document.getElementById('addBookmarksModalTitle');
  const addBmFilterPills = document.getElementById('addBmFilterPills');
  const addBookmarksModalBackdrop = document.getElementById('addBookmarksModalBackdrop');

  if (addBmSearchInput) addBmSearchInput.value = '';
  if (addBmSearchClear) addBmSearchClear.style.display = 'none';

  if (addBookmarksModalIcon) addBookmarksModalIcon.textContent = folder.icon || '📁';
  if (addBookmarksModalTitle) addBookmarksModalTitle.textContent = `Add Bookmarks to "${folder.name}"`;

  if (addBmFilterPills) {
    addBmFilterPills.querySelectorAll('.pill-filter-btn').forEach(btn => {
      const active = btn.getAttribute('data-source') === 'all';
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  renderAddBookmarksList();

  const addBookmarksModal = document.getElementById('addBookmarksModal');
  if (addBookmarksModalBackdrop) {
    addBookmarksModalBackdrop.classList.add('active');
    if (addBookmarksModal) {
      modalDialogController.open({
        backdropEl: addBookmarksModalBackdrop,
        dialogEl: addBookmarksModal,
        initialFocus: addBmSearchInput || addBookmarksModal,
        onRequestClose: closeAddBookmarksModal
      });
    }
  }
}

export function closeAddBookmarksModal(): void {
  const addBookmarksModalBackdrop = document.getElementById('addBookmarksModalBackdrop');
  if (addBookmarksModalBackdrop) {
    addBookmarksModalBackdrop.classList.remove('active');
    modalDialogController.close(addBookmarksModalBackdrop);
  }
}

export function renderAddBookmarksList(): void {
  const addBmListContainer = document.getElementById('addBmList');
  const addBmEmpty = document.getElementById('addBmEmpty');
  if (!addBmListContainer) return;

  const candidates = getFilteredBookmarksToMove().slice().sort((a, b) => a.name.localeCompare(b.name));
  addBmListContainer.innerHTML = '';

  if (candidates.length === 0) {
    if (addBmEmpty) addBmEmpty.style.display = 'block';
    updateAddBmSubmitBtn(0);
    return;
  }

  if (addBmEmpty) addBmEmpty.style.display = 'none';

  const folderMap = new Map<string, Folder>();
  state.folders.forEach(f => folderMap.set(f.id, f));

  candidates.forEach(entry => {
    const isSelected = selectedBookmarksToMove.has(entry.id);
    const item = document.createElement('div');
    item.className = `add-bm-item-row ${isSelected ? 'is-selected' : ''}`;
    item.setAttribute('data-id', entry.id);

    const iconUrl = entry.iconUrl || entry.icon || getFaviconUrl(entry.url);
    const existingFolders = getEntryFolderIds(entry)
      .map(fid => folderMap.get(fid))
      .filter((f): f is Folder => Boolean(f));

    const folderBadgesHtml = existingFolders.length > 0
      ? existingFolders
          .slice(0, 2)
          .map(f => `<span class="add-bm-folder-badge">${escapeHtml(f.icon || '📁')} ${escapeHtml(f.name)}</span>`)
          .join('') +
        (existingFolders.length > 2
          ? `<span class="add-bm-folder-badge">+${existingFolders.length - 2}</span>`
          : '')
      : `<span class="add-bm-folder-badge unorg">Unorganized</span>`;

    const hiddenBadgeHtml = entry.hiddenFromMain
      ? `<span class="add-bm-folder-badge is-hidden-badge">🙈 Hidden</span>`
      : '';

    item.innerHTML = `
      <div class="add-bm-item-left">
        <input type="checkbox" class="add-bm-checkbox" aria-label="Select ${escapeHtml(entry.name)}" ${isSelected ? 'checked' : ''}>
        <div class="add-bm-item-icon">
          <img src="${escapeHtml(iconUrl)}" alt="">
        </div>
        <div class="add-bm-item-info">
          <div class="add-bm-item-name">${escapeHtml(entry.name)}</div>
          <div class="add-bm-item-url">${escapeHtml(entry.url)}</div>
        </div>
      </div>
      <div class="add-bm-item-badges">
        ${hiddenBadgeHtml}
        ${folderBadgesHtml}
      </div>
    `;

    const iconImg = item.querySelector('.add-bm-item-icon img') as HTMLImageElement | null;
    if (iconImg) {
      const fallbackFavicon = getFaviconUrl(entry.url);
      iconImg.addEventListener('error', () => {
        if (fallbackFavicon && iconImg.src !== fallbackFavicon && !iconImg.dataset.fallbackTried) {
          iconImg.dataset.fallbackTried = '1';
          iconImg.addEventListener('error', () => {
            if (iconImg.parentElement) iconImg.parentElement.textContent = '🌐';
          }, { once: true });
          iconImg.src = fallbackFavicon;
        } else if (iconImg.parentElement) {
          iconImg.parentElement.textContent = '🌐';
        }
      }, { once: true });
    }

    item.addEventListener('click', e => {
      const cb = item.querySelector('.add-bm-checkbox') as HTMLInputElement | null;
      if (e.target !== cb && cb) {
        cb.checked = !cb.checked;
      }
      if (cb && cb.checked) {
        selectedBookmarksToMove.add(entry.id);
        item.classList.add('is-selected');
      } else {
        selectedBookmarksToMove.delete(entry.id);
        item.classList.remove('is-selected');
      }
      updateAddBmSubmitBtn();
    });

    addBmListContainer.appendChild(item);
  });

  updateAddBmSubmitBtn(candidates.length);
}

function updateAddBmSubmitBtn(totalAvailable = -1): void {
  const addBmSubmitBtn = document.getElementById('confirmAddBmBtn') as HTMLButtonElement | null;
  const addBmSelectedCount = document.getElementById('addBmSelectedCount');
  const addBmTotalCount = document.getElementById('addBmTotalCount');
  const count = selectedBookmarksToMove.size;

  if (addBmSelectedCount) addBmSelectedCount.textContent = String(count);
  if (addBmTotalCount && totalAvailable >= 0) addBmTotalCount.textContent = String(totalAvailable);

  if (!addBmSubmitBtn) return;
  addBmSubmitBtn.disabled = count === 0;
  addBmSubmitBtn.textContent = `Add Selected (${count}) to Collection`;
}

export function commitAddBookmarksToFolder(onSuccess?: () => void): void {
  const folder = state.folders.find(f => f.id === state.activeFolderId);
  if (!folder) return;
  const count = selectedBookmarksToMove.size;
  if (count === 0) return;

  const diskList = getLatestStoredEntries();
  const modifiedEntries: BookmarkEntry[] = [];
  diskList.forEach(entry => {
    if (selectedBookmarksToMove.has(entry.id)) {
      const currentIds = getEntryFolderIds(entry);
      if (!currentIds.includes(folder.id)) {
        syncLegacyFolderFields(entry, [...currentIds, folder.id], entry.hiddenFromMain);
      }
      (entry as any).dateModified = new Date().toISOString();
      modifiedEntries.push(entry);
    }
  });

  if (modifiedEntries.length > 0) {
    saveEntriesBatch(modifiedEntries);
  }
  closeAddBookmarksModal();
  renderFoldersSidebar(onSuccess);
  if (onSuccess) onSuccess();
  showToast(`Added ${count} bookmark${count !== 1 ? 's' : ''} to "${folder.name}" 📁`);
}

export const confirmMoveBookmarksToFolder = commitAddBookmarksToFolder;

export function setAddBmSearchQuery(q: string): void {
  addBmSearchQuery = q;
}

export function setAddBmSourceFilter(source: string): void {
  addBmSourceFilter = source;
}

export function getFilteredBookmarksToMove(): BookmarkEntry[] {
  const currentFolder = state.folders.find(f => f.id === state.activeFolderId);
  if (!currentFolder) return [];

  let candidates = state.entries.filter(e => !entryBelongsToCollection(e, currentFolder.id));

  if (addBmSourceFilter === 'unorganized') {
    candidates = candidates.filter(e => getEntryFolderIds(e).length === 0);
  } else if (addBmSourceFilter === 'folders' || addBmSourceFilter === 'other') {
    candidates = candidates.filter(e => getEntryFolderIds(e).length > 0);
  }

  const q = addBmSearchQuery.trim().toLowerCase();
  if (q) {
    candidates = candidates.filter(
      e =>
        e.name.toLowerCase().includes(q) ||
        e.url.toLowerCase().includes(q) ||
        (e.description && e.description.toLowerCase().includes(q))
    );
  }

  return candidates;
}

export function selectAllBookmarksToMove(): void {
  const available = getFilteredBookmarksToMove();
  available.forEach(e => selectedBookmarksToMove.add(e.id));
  renderAddBookmarksList();
}

export function deselectAllBookmarksToMove(): void {
  selectedBookmarksToMove.clear();
  renderAddBookmarksList();
}

