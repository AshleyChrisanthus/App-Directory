import type { BookmarkEntry } from '../../types';
import { state } from '../../core/state';
import { STORAGE_KEY } from '../../core/constants';
import { getLatestStoredEntries, saveEntry, deleteStoredEntry, notifyOtherTabs, normalizeVisitCount } from '../../core/storage';
import {
  escapeHtml,
  showToast,
  generateId,
  sanitizeHttpUrl,
  getFaviconUrl
} from '../../utils/dom';
import { announceAssertive, announcePolite } from '../../utils/announcer';
import { modalDialogController } from '../../utils/dialog';
import { clearFormErrors } from '../../utils/formValidation';
import { urlToDataUrl } from '../../utils/icon-converter';
import { fetchWebsiteMetadata } from '../../utils/auto-fill';
import { renderIconCandidates, getCandidateSources } from '../icons/picker';
import { updatePendingIconsUI } from '../icons/refresh';
import { renderCategoryChips, hideCategorySuggestions, getAllCategories } from '../categories/manager';
import {
  renderModalCollectionPicker,
  updateHiddenFromMainVisibility
} from '../folders/sidebar';
import {
  isUserCollectionId,
  getEntryFolderIds,
  syncLegacyFolderFields
} from '../../utils/collections';
import { getSettings } from '../settings/manager';
import { classifyBookmarkWithAI } from '../settings/classifier';

let lastAutoDetectedUrl = '';
let isAutoDetecting = false;

export async function autoFillUrlMetadata(force: boolean = false, overwriteTitle: boolean = false): Promise<void> {
  const entryUrl = document.getElementById('entryUrl') as HTMLInputElement | null;
  const entryName = document.getElementById('entryName') as HTMLInputElement | null;
  const entryIcon = document.getElementById('entryIcon') as HTMLInputElement | null;
  const entryDescription = document.getElementById('entryDescription') as HTMLTextAreaElement | null;
  const entryIconPreview = document.getElementById('entryIconPreview');
  const iconCandidatesWrapper = document.getElementById('iconCandidatesWrapper');
  const urlAutofillStatus = document.getElementById('urlAutofillStatus');
  const autoDetectBtn = document.getElementById('autoDetectBtn') as HTMLButtonElement | null;

  if (!entryUrl) return;
  const rawUrl = entryUrl.value.trim();
  if (!rawUrl || (!rawUrl.includes('.') && !rawUrl.startsWith('localhost'))) {
    if (iconCandidatesWrapper) iconCandidatesWrapper.style.display = 'none';
    return;
  }

  // Immediately render candidate options with Google HD selected by default in position 1
  renderIconCandidates(rawUrl, '', 'google');

  if (!force && rawUrl === lastAutoDetectedUrl) {
    return;
  }

  if (isAutoDetecting) return;
  isAutoDetecting = true;
  lastAutoDetectedUrl = rawUrl;

  if (urlAutofillStatus) {
    urlAutofillStatus.className = 'url-autofill-status loading';
    urlAutofillStatus.textContent = '🪄 Detecting info…';
    urlAutofillStatus.style.display = 'inline-flex';
    announcePolite('Detecting website metadata');
  }

  if (autoDetectBtn) autoDetectBtn.disabled = true;

  try {
    const meta = await fetchWebsiteMetadata(rawUrl);
    if (meta) {
      const currentName = entryName ? entryName.value.trim() : '';
      if (meta.title && (overwriteTitle || !currentName)) {
        if (entryName) entryName.value = meta.title;
      }

      const currentDesc = entryDescription ? entryDescription.value.trim() : '';
      if (meta.description && !currentDesc) {
        if (entryDescription) entryDescription.value = meta.description;
      }

      // Re-render candidates with any scraped high-res icon
      renderIconCandidates(rawUrl, meta.iconUrl, 'google');

      const currentIcon = entryIcon ? entryIcon.value.trim() : '';
      if (force || !currentIcon) {
        const googleCand = getCandidateSources(rawUrl, meta.iconUrl).find(c => c.id === 'google');
        const defaultSrc = googleCand ? googleCand.iconSrc : meta.iconUrl;
        if (entryIcon) entryIcon.value = defaultSrc;
        if (entryIconPreview) {
          entryIconPreview.innerHTML = `<img src="${escapeHtml(defaultSrc)}" alt="" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>🌐</span>'">`;
        }
      }

      // Auto-classify with AI ONLY for new bookmarks if enabled, API key is present, and categories aren't already set
      const settings = getSettings();
      if (!state.editingId && settings.autoClassify && settings.geminiApiKey && state.selectedCategories.length === 0) {
        suggestCategoriesWithAI();
      }

      if (urlAutofillStatus) {
        urlAutofillStatus.className = 'url-autofill-status success';
        const statusMsg = `✓ ${meta.title ? meta.title.slice(0, 24) + (meta.title.length > 24 ? '…' : '') : 'Detected'}`;
        urlAutofillStatus.textContent = statusMsg;
        announcePolite(`Metadata detected: ${meta.title || 'complete'}`);
        setTimeout(() => {
          if (urlAutofillStatus.className.includes('success')) {
            urlAutofillStatus.style.display = 'none';
          }
        }, 3500);
      }
    }
  } catch {
    if (urlAutofillStatus) {
      urlAutofillStatus.style.display = 'none';
    }
  } finally {
    isAutoDetecting = false;
    if (autoDetectBtn) autoDetectBtn.disabled = false;
  }
}

export async function suggestCategoriesWithAI(forceSearch: boolean = false): Promise<void> {
  const entryUrl = document.getElementById('entryUrl') as HTMLInputElement | null;
  const entryName = document.getElementById('entryName') as HTMLInputElement | null;
  const entryDescription = document.getElementById('entryDescription') as HTMLTextAreaElement | null;
  const categoryAiStatus = document.getElementById('categoryAiStatus');
  const aiSuggestCategoriesBtn = document.getElementById('aiSuggestCategoriesBtn') as HTMLButtonElement | null;

  const url = entryUrl?.value.trim() || '';
  if (!url || (!url.includes('.') && !url.startsWith('localhost'))) {
    if (categoryAiStatus) {
      categoryAiStatus.className = 'url-autofill-status error';
      categoryAiStatus.textContent = 'Enter URL first';
      categoryAiStatus.style.display = 'inline-flex';
      announceAssertive('Enter a URL before requesting AI category suggestions.');
      setTimeout(() => { categoryAiStatus.style.display = 'none'; }, 3000);
    }
    return;
  }

  const settings = getSettings();
  if (!settings.geminiApiKey) {
    if (categoryAiStatus) {
      categoryAiStatus.className = 'url-autofill-status error';
      categoryAiStatus.textContent = 'Set Gemini key in ⚙️ Settings';
      categoryAiStatus.style.display = 'inline-flex';
      announceAssertive('Set your Gemini API key in Settings first.');
      setTimeout(() => { categoryAiStatus.style.display = 'none'; }, 4000);
    }
    return;
  }

  if (categoryAiStatus) {
    categoryAiStatus.className = 'url-autofill-status loading';
    categoryAiStatus.textContent = '✨ Classifying…';
    categoryAiStatus.style.display = 'inline-flex';
  }
  if (aiSuggestCategoriesBtn) aiSuggestCategoriesBtn.disabled = true;

  try {
    const title = entryName?.value.trim() || '';
    const desc = entryDescription?.value.trim() || '';
    const availableCategories = getAllCategories();

    const result = await classifyBookmarkWithAI(
      url,
      title,
      desc,
      availableCategories,
      forceSearch,
      (event) => {
        if (categoryAiStatus) {
          categoryAiStatus.className = 'url-autofill-status loading';
          categoryAiStatus.textContent = event.message;
        }
      }
    );

    const modalBackdrop = document.getElementById('modalBackdrop');
    const isModalStillOpen = modalBackdrop && modalBackdrop.classList.contains('active');

    // If modal was closed while AI request was in flight, abort cleanly to avoid orphaned toasts or state mutations
    if (!isModalStillOpen) {
      return;
    }

    if (result.success && result.recommendedTags.length > 0) {
      let addedAny = false;
      for (const tag of result.recommendedTags) {
        if (!state.selectedCategories.includes(tag)) {
          state.selectedCategories.push(tag);
          addedAny = true;
        }
      }
      renderCategoryChips();

      if (categoryAiStatus) {
        categoryAiStatus.className = 'url-autofill-status success';
        const cleanModel = (result.modelUsed || '').replace(/^models\//, '');
        const methodTag = result.method === 'BRAVE_GROUNDED' ? ' [Brave]' : '';
        const fallbackNotice = result.auditChain && result.auditChain.some(a => a.status === 'FAILED')
          ? ` [${cleanModel} (Fallback)]`
          : cleanModel ? ` [${cleanModel}]` : '';
        const newTagNotice = result.newTags && result.newTags.length > 0 ? ` (+${result.newTags.length} new)` : '';
        categoryAiStatus.textContent = `✓ ${result.recommendedTags.length} tags${methodTag}${fallbackNotice}${newTagNotice}`;
        announcePolite(`Suggested ${result.recommendedTags.length} categories`);
        if (result.reasoning) {
          categoryAiStatus.title = `Reasoning: ${result.reasoning}`;
        }
        setTimeout(() => {
          if (categoryAiStatus.className.includes('success')) {
            categoryAiStatus.style.display = 'none';
          }
        }, 5000);
      }

      if (result.newTags && result.newTags.length > 0) {
        showToast(`✦ AI suggested new category: "${result.newTags.join(', ')}"`);
      }
    } else if (!result.success) {
      if (categoryAiStatus) {
        categoryAiStatus.className = 'url-autofill-status error';
        if (result.error === 'SERVICE_OVERLOADED_503') {
          categoryAiStatus.textContent = 'Gemini 503 overloaded';
        } else if (result.error === 'RATE_LIMIT_EXCEEDED') {
          categoryAiStatus.textContent = 'Rate limit reached';
        } else if (result.error === 'INVALID_API_KEY') {
          categoryAiStatus.textContent = 'Invalid API key';
        } else {
          categoryAiStatus.textContent = 'Classification failed';
        }
        announceAssertive(categoryAiStatus.textContent);
        setTimeout(() => { categoryAiStatus.style.display = 'none'; }, 3500);
      }
    }
  } catch (err: any) {
    if (categoryAiStatus) {
      categoryAiStatus.className = 'url-autofill-status error';
      categoryAiStatus.textContent = 'AI error';
      setTimeout(() => { categoryAiStatus.style.display = 'none'; }, 3000);
    }
  } finally {
    if (aiSuggestCategoriesBtn) aiSuggestCategoriesBtn.disabled = false;
  }
}

export function updateModalIconPreview(): void {
  const entryIconPreview = document.getElementById('entryIconPreview');
  const entryIcon = document.getElementById('entryIcon') as HTMLInputElement | null;
  const entryUrl = document.getElementById('entryUrl') as HTMLInputElement | null;
  if (!entryIconPreview) return;

  const custom = entryIcon?.value.trim() || '';
  const url = entryUrl?.value.trim() || '';
  const resolved = custom || (url ? getFaviconUrl(url) : '');

  if (resolved) {
    entryIconPreview.innerHTML = `<img src="${escapeHtml(resolved)}" alt="" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>🌐</span>'">`;
  } else {
    entryIconPreview.innerHTML = '<span class="icon-fallback">🌐</span>';
  }
}

export interface InitialModalData {
  name?: string;
  url?: string;
  description?: string;
  folderId?: string;
  folderIds?: string[];
  hiddenFromMain?: boolean;
  categories?: string[];
}

export function openModal(id: string | null = null, initialData?: InitialModalData): void {
  state.editingId = id;
  lastAutoDetectedUrl = '';
  const urlAutofillStatus = document.getElementById('urlAutofillStatus');
  const modalTitle = document.getElementById('modalTitle');
  const saveBtn = document.getElementById('saveBtn');
  const entryName = document.getElementById('entryName') as HTMLInputElement | null;
  const entryUrl = document.getElementById('entryUrl') as HTMLInputElement | null;
  const entryIcon = document.getElementById('entryIcon') as HTMLInputElement | null;
  const entryDescription = document.getElementById('entryDescription') as HTMLTextAreaElement | null;
  const entryFavorite = document.getElementById('entryFavorite') as HTMLInputElement | null;
  const entryHiddenFromMain = document.getElementById('entryHiddenFromMain') as HTMLInputElement | null;
  const entryForm = document.getElementById('entryForm') as HTMLFormElement | null;
  const iconCandidatesWrapper = document.getElementById('iconCandidatesWrapper');
  const entryCategory = document.getElementById('entryCategory') as HTMLInputElement | null;
  const modalBackdrop = document.getElementById('modalBackdrop');

  const categoryAiStatus = document.getElementById('categoryAiStatus');
  if (urlAutofillStatus) urlAutofillStatus.style.display = 'none';
  if (categoryAiStatus) categoryAiStatus.style.display = 'none';

  if (id) {
    const entry = state.entries.find(e => e.id === id);
    if (!entry) return;
    if (modalTitle) modalTitle.textContent = 'Edit Website';
    if (saveBtn) saveBtn.textContent = 'Update';
    if (entryName) entryName.value = entry.name || '';
    if (entryUrl) entryUrl.value = entry.url || '';
    state.selectedModalFolderIds = [...getEntryFolderIds(entry)];
    renderModalCollectionPicker();
    state.selectedCategories = [...(entry.categories || [])];
    const icon = entry.icon || (entry as any).iconUrl || '';
    if (entryIcon) entryIcon.value = icon;
    if (entryDescription) entryDescription.value = entry.description || '';
    if (entryFavorite) entryFavorite.checked = entry.isFavorite || false;
    if (entryHiddenFromMain) {
      entryHiddenFromMain.checked = Boolean(entry.hiddenFromMain) && state.selectedModalFolderIds.length > 0;
    }
    updateHiddenFromMainVisibility();
    renderIconCandidates(entry.url, icon, 'google');
  } else {
    if (modalTitle) modalTitle.textContent = 'Add Website';
    if (saveBtn) saveBtn.textContent = 'Save';
    if (entryForm) entryForm.reset();
    state.selectedModalFolderIds = initialData?.folderIds?.length
      ? [...initialData.folderIds]
      : initialData?.folderId
        ? [initialData.folderId]
        : isUserCollectionId(state.activeFolderId)
          ? [state.activeFolderId]
          : [];
    renderModalCollectionPicker();
    if (entryHiddenFromMain) {
      entryHiddenFromMain.checked = Boolean(initialData?.hiddenFromMain) && state.selectedModalFolderIds.length > 0;
    }
    updateHiddenFromMainVisibility();
    state.selectedCategories = initialData?.categories ? [...initialData.categories] : [];
    if (iconCandidatesWrapper) iconCandidatesWrapper.style.display = 'none';

    if (initialData) {
      if (entryName && initialData.name) entryName.value = initialData.name;
      if (entryDescription && initialData.description) entryDescription.value = initialData.description;
      if (entryUrl && initialData.url) {
        entryUrl.value = initialData.url;
        autoFillUrlMetadata(true, false);
      }
    }
  }

  if (entryCategory) entryCategory.value = '';
  hideCategorySuggestions();
  renderCategoryChips();
  updateModalIconPreview();

  // Clear validation
  clearFormErrors(entryForm);

  const modalEl = document.getElementById('modal');
  if (modalBackdrop) {
    modalBackdrop.classList.add('active');
    if (modalEl) {
      modalDialogController.open({
        backdropEl: modalBackdrop,
        dialogEl: modalEl,
        initialFocus: () => {
          if (entryUrl && typeof entryUrl.select === 'function') entryUrl.select();
          return entryUrl || modalEl;
        },
        onRequestClose: closeModal
      });
    }
  }
}

export function closeModal(): void {
  hideCategorySuggestions();
  const modalBackdrop = document.getElementById('modalBackdrop');
  if (modalBackdrop) {
    modalBackdrop.classList.remove('active');
    modalDialogController.close(modalBackdrop);
  }
  state.editingId = null;
}

export async function addEntry(data: {
  name: string;
  url: string;
  description?: string;
  icon?: string;
  iconUrl?: string;
  folderId?: string | null;
  folderIds?: string[];
  hiddenFromMain?: boolean;
  categories?: string[];
  isFavorite?: boolean;
}, onUpdate?: () => void): Promise<void> {
  const safeUrl = sanitizeHttpUrl(data.url);
  if (!safeUrl) {
    showToast('Only http:// and https:// URLs are supported.');
    return;
  }
  const now = new Date().toISOString();
  const rawIcon = data.icon || data.iconUrl || getFaviconUrl(safeUrl);
  const initialFolderIds = data.folderIds !== undefined
    ? data.folderIds
    : data.folderId
      ? [data.folderId]
      : [];

  const entry: BookmarkEntry = syncLegacyFolderFields(
    {
      id: generateId(),
      name: data.name,
      url: safeUrl,
      description: data.description || '',
      iconUrl: rawIcon,
      folderIds: [],
      folderId: null,
      hiddenFromMain: false,
      categories: data.categories || [],
      dateAdded: now,
      dateModified: now,
      visitCount: 0,
      lastVisited: null,
      isFavorite: data.isFavorite || false
    },
    initialFolderIds,
    Boolean(data.hiddenFromMain)
  );

  const diskList = getLatestStoredEntries();
  diskList.push(entry);
  state.entries = diskList;
  saveEntry(entry);
  if (onUpdate) onUpdate();
  showToast(`"${entry.name}" added!`);

  // Asynchronously convert and cache icon offline as Data URL
  const targetIcon = entry.iconUrl || entry.icon;
  if (targetIcon && !targetIcon.startsWith('data:')) {
    const permanentDataUrl = await urlToDataUrl(targetIcon);
    if (permanentDataUrl && permanentDataUrl.startsWith('data:')) {
      const latest = getLatestStoredEntries();
      const target = latest.find(e => e.id === entry.id);
      if (target) {
        target.iconUrl = permanentDataUrl;
        delete target.icon;
        saveEntry(target);
        // In-place DOM update (avoids full grid destroy & flash)
        const grid = document.getElementById('grid');
        const card = grid ? grid.querySelector(`.card[data-id="${entry.id}"]`) : null;
        if (card) {
          const iconDiv = card.querySelector('.card-icon:not(.new-icon-preview)');
          if (iconDiv) {
            iconDiv.innerHTML = `<img src="${escapeHtml(permanentDataUrl)}" alt="" loading="lazy" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>🌐</span>'">`;
          }
        }
      }
    }
  }
}

export async function updateEntry(id: string, data: {
  name: string;
  url: string;
  description?: string;
  icon?: string;
  iconUrl?: string;
  folderId?: string | null;
  folderIds?: string[];
  hiddenFromMain?: boolean;
  categories?: string[];
  isFavorite?: boolean;
}, onUpdate?: () => void): Promise<void> {
  const safeUrl = sanitizeHttpUrl(data.url);
  if (!safeUrl) {
    showToast('Only http:// and https:// URLs are supported.');
    return;
  }
  const diskList = getLatestStoredEntries();
  const rawIcon = data.icon || data.iconUrl || getFaviconUrl(safeUrl);
  let target = diskList.find(e => e.id === id);

  if (!target) {
    const nextFolderIds = data.folderIds !== undefined
      ? data.folderIds
      : data.folderId
        ? [data.folderId]
        : [];
    target = syncLegacyFolderFields(
      {
        id,
        name: data.name,
        url: safeUrl,
        description: data.description || '',
        iconUrl: rawIcon,
        folderIds: [],
        folderId: null,
        hiddenFromMain: false,
        categories: data.categories || [],
        dateAdded: new Date().toISOString(),
        dateModified: new Date().toISOString(),
        visitCount: 0,
        lastVisited: null,
        isFavorite: data.isFavorite || false
      },
      nextFolderIds,
      Boolean(data.hiddenFromMain)
    );
    diskList.push(target);
  } else {
    target.name = data.name;
    target.url = safeUrl;
    target.description = data.description || '';
    target.iconUrl = rawIcon;
    delete target.icon;
    const nextFolderIds = data.folderIds !== undefined
      ? data.folderIds
      : data.folderId !== undefined
        ? (data.folderId ? [data.folderId] : [])
        : getEntryFolderIds(target);
    const nextHidden = data.hiddenFromMain !== undefined ? data.hiddenFromMain : target.hiddenFromMain;
    syncLegacyFolderFields(target, nextFolderIds, Boolean(nextHidden));
    target.categories = data.categories || [];
    target.isFavorite = data.isFavorite || false;
    target.dateModified = new Date().toISOString();
  }

  const finalTarget: BookmarkEntry = target;
  state.entries = diskList;
  saveEntry(finalTarget);
  if (onUpdate) onUpdate();
  showToast(`"${finalTarget.name}" updated!`);

  if (state.pendingIcons.has(id)) {
    state.pendingIcons.delete(id);
    updatePendingIconsUI();
  }

  // Asynchronously convert and cache icon offline as Data URL
  const targetIcon = finalTarget.iconUrl || finalTarget.icon;
  if (targetIcon && !targetIcon.startsWith('data:')) {
    const permanentDataUrl = await urlToDataUrl(targetIcon);
    if (permanentDataUrl && permanentDataUrl.startsWith('data:')) {
      const latest = getLatestStoredEntries();
      const item = latest.find(e => e.id === id);
      if (item) {
        item.iconUrl = permanentDataUrl;
        delete item.icon;
        saveEntry(item);
        const grid = document.getElementById('grid');
        const card = grid ? grid.querySelector(`.card[data-id="${id}"]`) : null;
        if (card) {
          const iconDiv = card.querySelector('.card-icon:not(.new-icon-preview)');
          if (iconDiv) {
            iconDiv.innerHTML = `<img src="${escapeHtml(permanentDataUrl)}" alt="" loading="lazy" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>🌐</span>'">`;
          }
        }
      }
    }
  }
}

export function deleteEntry(id: string, onUpdate?: () => void): void {
  const entry = state.entries.find(e => e.id === id);
  if (!entry) return;
  if (!confirm(`Delete "${entry.name}"?`)) return;

  if (state.pendingIcons.has(id)) {
    state.pendingIcons.delete(id);
    updatePendingIconsUI();
  }

  deleteStoredEntry(id);

  try {
    if (typeof (window as any).__APP_SYNC_MANAGER__ !== 'undefined') {
      (window as any).__APP_SYNC_MANAGER__.recordDeletion(id, 'entry');
    }
  } catch (_) {}

  showToast(`"${entry.name}" deleted.`);
  if (onUpdate) onUpdate();
}

export function toggleFavorite(id: string, onUpdate?: () => void): void {
  const diskList = getLatestStoredEntries();
  const entry = diskList.find(e => e.id === id);
  if (!entry) return;
  entry.isFavorite = !entry.isFavorite;
  (entry as any).dateModified = new Date().toISOString();
  saveEntry(entry);
  if (onUpdate) onUpdate();
}

/** Toggles whether a collection member is hidden from the Main ("All") view. */
export function toggleHiddenFromMain(id: string, onUpdate?: () => void): void {
  const diskList = getLatestStoredEntries();
  const entry = diskList.find(e => e.id === id);
  if (!entry) return;

  const folderIds = getEntryFolderIds(entry);
  if (!entry.hiddenFromMain && folderIds.length === 0) {
    entry.hiddenFromMain = false;
    showToast(`Add "${entry.name}" to a collection first to hide it from Main`);
    return;
  }

  const nextHidden = !entry.hiddenFromMain;
  syncLegacyFolderFields(entry, folderIds, nextHidden);
  entry.dateModified = new Date().toISOString();
  saveEntry(entry);
  if (onUpdate) onUpdate();
  showToast(
    nextHidden
      ? `Hidden "${entry.name}" from Main view`
      : `Shown "${entry.name}" in Main view`
  );
}

/** Removes a bookmark from a specific collection without deleting it from the library. */
export function removeEntryFromCollection(
  entryId: string,
  folderId: string,
  onUpdate?: () => void
): void {
  const diskList = getLatestStoredEntries();
  const entry = diskList.find(e => e.id === entryId);
  if (!entry) return;

  const currentIds = getEntryFolderIds(entry);
  if (!currentIds.includes(folderId)) return;

  const remainingIds = currentIds.filter(id => id !== folderId);
  const wasHidden = Boolean(entry.hiddenFromMain);
  syncLegacyFolderFields(entry, remainingIds, wasHidden);
  entry.dateModified = new Date().toISOString();
  saveEntry(entry);
  if (onUpdate) onUpdate();

  const folder = state.folders.find(f => f.id === folderId);
  const folderName = folder ? folder.name : 'collection';
  if (wasHidden && remainingIds.length === 0) {
    showToast(`Removed "${entry.name}" from ${folderName} — now visible in Main view`);
  } else {
    showToast(`Removed "${entry.name}" from ${folderName}`);
  }
}

export function recordBookmarkVisit(id: string, onUpdate?: () => void): string | null {
  const diskList = getLatestStoredEntries();
  const entry = diskList.find(e => e.id === id);
  if (!entry) return null;
  const safeUrl = sanitizeHttpUrl(entry.url);
  if (!safeUrl) {
    showToast('Blocked unsafe URL scheme (only http:// and https:// are allowed).');
    return null;
  }
  entry.visitCount = normalizeVisitCount(entry.visitCount) + 1;
  entry.lastVisited = new Date().toISOString();
  (entry as any).dateModified = new Date().toISOString();
  saveEntry(entry);
  if (onUpdate) onUpdate();
  return safeUrl;
}

export function visitEntry(id: string, onUpdate?: () => void): void {
  const safeUrl = recordBookmarkVisit(id);
  if (!safeUrl) return;
  window.open(safeUrl, '_blank', 'noopener,noreferrer');
  if (onUpdate) onUpdate();
}
