// Command Palette (Alt+K) for App Directory Companion Extension
// Allows searching through saved websites and opening in current, new, or background tab.

import modalCss from './modal.css';
import { getEntryFolderIds } from '../utils/collections';
import { createShadowDialogController, syncComboboxAria } from './modalA11y';
import {
  isExtensionContextValid,
  escapeHtml,
  getDomain,
  normalizeUrlForExactComparison,
  detectFavicon,
  isSafeHttpUrl,
  sanitizeHexColor
} from './pageUtils';
import {
  CachedFolder,
  CachedBookmark,
  AppDirectoryState,
  OpenBookmarkMode,
  BookmarkUpdatePayload
} from './types';

let isPaletteOpening = false;
let lastPaletteToggleTimestamp = 0;
const paletteShadowRoots = new WeakMap<HTMLElement, ShadowRoot>();

export function togglePaletteModal(): void {
  if (!isExtensionContextValid()) {
    console.warn('[App Directory Companion] Extension was reloaded. Please refresh this page.');
    return;
  }

  const now = Date.now();
  if (now - lastPaletteToggleTimestamp < 350 || isPaletteOpening) {
    return;
  }
  lastPaletteToggleTimestamp = now;

  const existingHost = document.getElementById('app-directory-palette-host');
  if (existingHost) {
    const backdrop = paletteShadowRoots.get(existingHost)?.querySelector('.ad-modal-backdrop');
    if (backdrop) {
      backdrop.classList.remove('ad-visible');
      setTimeout(() => existingHost.remove(), 200);
    } else {
      existingHost.remove();
    }
    return;
  }

  // If the Add Bookmark modal is open, dismiss it
  const addModalHost = document.getElementById('app-directory-modal-host');
  if (addModalHost) {
    addModalHost.remove();
  }

  isPaletteOpening = true;

  try {
    chrome.runtime.sendMessage({ type: 'GET_APP_DIRECTORY_STATE' }, (response: AppDirectoryState) => {
      isPaletteOpening = false;
      try {
        if (!isExtensionContextValid()) return;
        if (chrome.runtime.lastError) return;

        if (document.getElementById('app-directory-palette-host')) {
          return;
        }

        const folders: CachedFolder[] = (response && response.folders) || [];
        const categories: string[] = (response && response.categories) || [];
        const entries: CachedBookmark[] = (response && response.entries) || [];
        renderPaletteModal(folders, categories, entries);
      } catch (_) {}
    });
  } catch (_) {
    isPaletteOpening = false;
  }
}

type PaletteActionId = OpenBookmarkMode | 'update-link';

interface ActionChoice {
  id: PaletteActionId;
  title: string;
  desc: string;
  icon: string;
  kbd: string;
  numberKey: string;
}

const ACTION_CHOICES: ActionChoice[] = [
  {
    id: 'current',
    title: 'Open in Current Tab',
    desc: 'Navigate active tab to this website',
    icon: '📄',
    kbd: 'Enter',
    numberKey: '1'
  },
  {
    id: 'new-tab',
    title: 'Open in New Tab',
    desc: 'Open in a foreground tab & switch to it',
    icon: '↗️',
    kbd: 'Ctrl+Enter',
    numberKey: '2'
  },
  {
    id: 'background-tab',
    title: 'Open in New Background Tab',
    desc: 'Open silently in background without leaving this page',
    icon: '⧉',
    kbd: 'Shift+Enter',
    numberKey: '3'
  },
  {
    id: 'update-link',
    title: 'Update Link to Current Page',
    desc: 'Replace saved URL with the active tab URL',
    icon: '🔄',
    kbd: '4',
    numberKey: '4'
  }
];

function buildUpdatedDescription(
  oldDesc: string,
  oldName: string,
  oldUrl: string,
  archiveOld: boolean
): string {
  const trimmedOldDesc = (oldDesc || '').trim();
  if (!archiveOld) return trimmedOldDesc;
  if (trimmedOldDesc.includes(oldUrl)) return trimmedOldDesc;
  const noteLine = `Previously: ${(oldName || 'Untitled').trim()} (${oldUrl})`;
  return trimmedOldDesc ? `${trimmedOldDesc}\n\n${noteLine}` : noteLine;
}

function renderPaletteModal(
  availableFolders: CachedFolder[],
  _availableCategories: string[],
  cachedEntries: CachedBookmark[] = []
): void {
  // Purge any stale palette hosts
  document.querySelectorAll('#app-directory-palette-host').forEach((node) => node.remove());

  const host = document.createElement('div');
  host.id = 'app-directory-palette-host';
  const shadow = host.attachShadow({ mode: 'closed' });
  paletteShadowRoots.set(host, shadow);

  const styleEl = document.createElement('style');
  styleEl.textContent = modalCss;
  shadow.appendChild(styleEl);

  const folderMap = new Map<string, CachedFolder>();
  availableFolders.forEach((f) => folderMap.set(f.id, f));

  // Sort bookmarks by frequency / favorite / recent
  const allBookmarks: CachedBookmark[] = [...cachedEntries].sort((a, b) => {
    if (a.isFavorite && !b.isFavorite) return -1;
    if (!a.isFavorite && b.isFavorite) return 1;
    const aVisits = a.visitCount || 0;
    const bVisits = b.visitCount || 0;
    if (bVisits !== aVisits) return bVisits - aVisits;
    const aTime = a.dateAdded ? new Date(a.dateAdded).getTime() : 0;
    const bTime = b.dateAdded ? new Date(b.dateAdded).getTime() : 0;
    return bTime - aTime;
  });

  const currentPageUrl = window.location.href;
  const currentPageNormalizedUrl = normalizeUrlForExactComparison(currentPageUrl);
  const currentPageTitle = document.title.trim() || window.location.hostname || currentPageUrl;
  const currentPageIcon = detectFavicon();

  let currentView: 'search' | 'actions' | 'update' = 'search';
  let includeHidden = false;
  let selectedBookmark: CachedBookmark | null = null;
  let filteredBookmarks: CachedBookmark[] = allBookmarks.filter((e) => !e.hiddenFromMain);
  let searchSelectedIndex = 0;
  let actionSelectedIndex = 0;
  let closeTimer: ReturnType<typeof setTimeout> | null = null;
  let toastTimer: ReturnType<typeof setTimeout> | null = null;
  let keyHandler: ((e: KeyboardEvent) => void) | null = null;
  let isSameAsCurrentPage = false;
  let isUpdating = false;
  let updateNameEdited = false;
  let updateDescEdited = false;

  const backdrop = document.createElement('div');
  backdrop.className = 'ad-modal-backdrop';

  backdrop.innerHTML = `
    <div class="ad-palette-card">
      <!-- Search View -->
      <div id="ad-palette-search-container" style="display:flex; flex-direction:column;">
        <div class="ad-palette-search-bar">
          <span class="ad-palette-search-icon" aria-hidden="true">🔍</span>
          <input
            type="text"
            id="ad-palette-input"
            class="ad-palette-input"
            placeholder="Search saved websites (Alt+K)..."
            aria-label="Search saved websites"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded="true"
            aria-controls="ad-palette-results"
            autocomplete="off"
            spellcheck="false"
          >
          <span id="ad-palette-counter" class="ad-palette-counter">${filteredBookmarks.length} sites</span>
          <button type="button" id="ad-palette-hidden-toggle" class="ad-palette-hidden-toggle" aria-pressed="false" title="Include hidden collection webpages in search"><span aria-hidden="true">🙈</span> Hidden</button>
          <button type="button" id="ad-palette-esc-btn" class="ad-palette-esc-badge" title="Close" aria-label="Close command palette">ESC</button>
        </div>

        <div id="ad-palette-results" class="ad-palette-results" role="listbox" aria-label="Saved website results" tabindex="0"></div>

        <div class="ad-palette-footer">
          <div class="ad-palette-footer-shortcuts">
            <span><kbd class="ad-palette-kbd">↑↓</kbd> Navigate</span>
            <span><kbd class="ad-palette-kbd">↵</kbd> Select</span>
            <span><kbd class="ad-palette-kbd">Ctrl+↵</kbd> New Tab</span>
            <span><kbd class="ad-palette-kbd">Shift+↵</kbd> Background Tab</span>
            <span><kbd class="ad-palette-kbd">Esc</kbd> Close</span>
          </div>
        </div>
      </div>

      <!-- Action Chooser View -->
      <div id="ad-palette-action-container" class="ad-palette-action-view" style="display:none;">
        <div class="ad-palette-action-header">
          <button type="button" class="ad-palette-back-btn" id="ad-palette-back-btn">
            ← Back to search
          </button>
          <button type="button" id="ad-palette-action-esc-btn" class="ad-palette-esc-badge" title="Close" aria-label="Close command palette">ESC</button>
        </div>

        <div class="ad-palette-target-info" id="ad-palette-target-info">
          <!-- Filled dynamically -->
        </div>

        <div class="ad-palette-prompt">Choose how to open this website:</div>

        <div class="ad-palette-choices-list" id="ad-palette-choices-list">
          ${ACTION_CHOICES.map(
            (choice, idx) => `
            <button type="button" class="ad-palette-choice-card ${idx === 0 ? 'is-selected' : ''}" data-choice="${choice.id}" data-index="${idx}">
              <div class="ad-palette-choice-icon" aria-hidden="true">${choice.icon}</div>
              <div class="ad-palette-choice-text">
                <div class="ad-palette-choice-title">${escapeHtml(choice.title)}</div>
                <div class="ad-palette-choice-desc">${escapeHtml(choice.desc)}</div>
              </div>
              <div class="ad-palette-choice-kbd" aria-hidden="true">
                <span class="ad-palette-kbd">${choice.kbd}</span>
              </div>
            </button>
          `
          ).join('')}
        </div>

        <div class="ad-palette-footer" style="padding: 10px 0 0 0; border-top: 1px solid rgba(255,255,255,0.08); background: transparent;">
          <div class="ad-palette-footer-shortcuts">
            <span><kbd class="ad-palette-kbd">1</kbd>–<kbd class="ad-palette-kbd">4</kbd> Quick Choice</span>
            <span><kbd class="ad-palette-kbd">↑↓</kbd> Select</span>
            <span><kbd class="ad-palette-kbd">↵</kbd> Confirm</span>
            <span><kbd class="ad-palette-kbd">Esc</kbd> Back</span>
          </div>
        </div>
      </div>

      <!-- Update Link Confirmation View -->
      <div id="ad-palette-update-container" class="ad-palette-update-view" style="display:none;">
        <div class="ad-palette-action-header">
          <button type="button" class="ad-palette-back-btn" id="ad-palette-update-back-btn">
            ← Back to actions
          </button>
          <button type="button" id="ad-palette-update-esc-btn" class="ad-palette-esc-badge" title="Close" aria-label="Close command palette">ESC</button>
        </div>

        <div class="ad-palette-update-diff" id="ad-palette-update-diff">
          <div class="ad-palette-update-diff-label">Migrating Saved Entry</div>
          <div class="ad-palette-update-diff-old" id="ad-palette-update-diff-old"></div>
        </div>

        <div class="ad-palette-dup-warning" id="ad-palette-update-dup-warning" style="display:none;"></div>

        <div class="ad-palette-update-fields">
          <div class="ad-form-group">
            <label class="ad-form-label" for="ad-palette-update-url">New URL</label>
            <input type="url" id="ad-palette-update-url" class="ad-input" spellcheck="false">
          </div>

          <div class="ad-form-group">
            <div class="ad-category-header-row">
              <label class="ad-form-label" for="ad-palette-update-name" style="margin-bottom:0;">Entry Name</label>
              <label class="ad-palette-inline-toggle">
                <input type="checkbox" id="ad-palette-keep-old-name">
                <span id="ad-palette-keep-old-name-label">Keep old name</span>
              </label>
            </div>
            <input type="text" id="ad-palette-update-name" class="ad-input" spellcheck="false">
          </div>

          <div class="ad-palette-update-toggles">
            <label class="ad-checkbox-row">
              <input type="checkbox" id="ad-palette-archive-old-check" checked>
              <span>Append previous title &amp; URL to description</span>
            </label>
            <label class="ad-checkbox-row">
              <input type="checkbox" id="ad-palette-refresh-icon-check" checked>
              <span>Refresh icon from current page</span>
            </label>
          </div>

          <div class="ad-form-group">
            <label class="ad-form-label" for="ad-palette-update-desc">Updated Description</label>
            <textarea id="ad-palette-update-desc" class="ad-textarea ad-palette-update-textarea" placeholder="Optional notes..."></textarea>
          </div>
        </div>

        <div class="ad-save-error" id="ad-palette-update-error" role="alert" style="display:none; margin:0;"></div>

        <div class="ad-palette-update-footer">
          <div class="ad-palette-footer-shortcuts">
            <span><kbd class="ad-palette-kbd">Ctrl+↵</kbd> Update</span>
            <span><kbd class="ad-palette-kbd">Esc</kbd> Back</span>
          </div>
          <div class="ad-btn-group">
            <button type="button" class="ad-btn ad-btn-secondary" id="ad-palette-update-cancel-btn">Cancel</button>
            <button type="button" class="ad-btn ad-btn-primary" id="ad-palette-update-submit">✓ Update Entry</button>
          </div>
        </div>
      </div>

      <!-- Floating Confirmation Toast -->
      <div class="ad-palette-toast" id="ad-palette-toast" role="status" aria-live="polite">
        <span aria-hidden="true">✓</span>
        <span id="ad-palette-toast-msg">Opened in background tab</span>
      </div>
    </div>
  `;

  shadow.appendChild(backdrop);
  document.body.appendChild(host);

  const paletteCardEl = shadow.querySelector<HTMLElement>('.ad-palette-card') || backdrop;
  const dialogCtrl = createShadowDialogController(shadow, paletteCardEl, {
    label: 'App Directory Command Palette'
  });

  // Trigger animation & focus
  requestAnimationFrame(() => {
    backdrop.classList.add('ad-visible');
    const input = shadow.getElementById('ad-palette-input') as HTMLInputElement | null;
    dialogCtrl.focusInitial(input);
  });

  const searchContainer = shadow.getElementById('ad-palette-search-container');
  const actionContainer = shadow.getElementById('ad-palette-action-container');
  const updateContainer = shadow.getElementById('ad-palette-update-container');
  const searchInput = shadow.getElementById('ad-palette-input') as HTMLInputElement | null;
  const resultsContainer = shadow.getElementById('ad-palette-results');
  const counterEl = shadow.getElementById('ad-palette-counter');
  const targetInfoEl = shadow.getElementById('ad-palette-target-info');
  const choicesListEl = shadow.getElementById('ad-palette-choices-list');
  const toastEl = shadow.getElementById('ad-palette-toast');
  const toastMsg = shadow.getElementById('ad-palette-toast-msg');

  const updateDiffOldEl = shadow.getElementById('ad-palette-update-diff-old');
  const updateDupWarningEl = shadow.getElementById('ad-palette-update-dup-warning');
  const updateUrlInput = shadow.getElementById('ad-palette-update-url') as HTMLInputElement | null;
  const updateNameInput = shadow.getElementById('ad-palette-update-name') as HTMLInputElement | null;
  const keepOldNameCheck = shadow.getElementById('ad-palette-keep-old-name') as HTMLInputElement | null;
  const keepOldNameLabel = shadow.getElementById('ad-palette-keep-old-name-label');
  const archiveOldCheck = shadow.getElementById('ad-palette-archive-old-check') as HTMLInputElement | null;
  const refreshIconCheck = shadow.getElementById('ad-palette-refresh-icon-check') as HTMLInputElement | null;
  const updateDescInput = shadow.getElementById('ad-palette-update-desc') as HTMLTextAreaElement | null;
  const updateErrorEl = shadow.getElementById('ad-palette-update-error');
  const updateSubmitBtn = shadow.getElementById('ad-palette-update-submit') as HTMLButtonElement | null;

  let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;

  const flushSearchDebounce = (): void => {
    if (searchDebounceTimer !== null) {
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = null;
      searchSelectedIndex = 0;
      renderResults(searchInput?.value || '');
    }
  };

  // Close logic
  const closePalette = (): void => {
    if (searchDebounceTimer !== null) {
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = null;
    }
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    if (keyHandler) {
      window.removeEventListener('keydown', keyHandler, true);
    }
    backdrop.classList.remove('ad-visible');
    dialogCtrl.restoreFocus();
    setTimeout(() => host.remove(), 200);
  };

  const escBtn = shadow.getElementById('ad-palette-esc-btn');
  const actionEscBtn = shadow.getElementById('ad-palette-action-esc-btn');
  const updateEscBtn = shadow.getElementById('ad-palette-update-esc-btn');
  const backBtn = shadow.getElementById('ad-palette-back-btn');
  const updateBackBtn = shadow.getElementById('ad-palette-update-back-btn');
  const updateCancelBtn = shadow.getElementById('ad-palette-update-cancel-btn');

  if (escBtn) escBtn.addEventListener('click', closePalette);
  if (actionEscBtn) actionEscBtn.addEventListener('click', closePalette);
  if (updateEscBtn) updateEscBtn.addEventListener('click', closePalette);

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closePalette();
  });

  // Prevent keyboard events inside palette from bubbling to host page
  const stopKeyboardPropagation = (e: KeyboardEvent): void => {
    e.stopPropagation();
  };
  backdrop.addEventListener('keydown', stopKeyboardPropagation);
  backdrop.addEventListener('keyup', stopKeyboardPropagation);
  backdrop.addEventListener('keypress', stopKeyboardPropagation);
  host.addEventListener('keydown', stopKeyboardPropagation);
  host.addEventListener('keyup', stopKeyboardPropagation);
  host.addEventListener('keypress', stopKeyboardPropagation);

  // Switch to Action Chooser View
  const selectBookmarkForAction = (bookmark: CachedBookmark): void => {
    selectedBookmark = bookmark;
    currentView = 'actions';
    actionSelectedIndex = 0;
    isSameAsCurrentPage = normalizeUrlForExactComparison(bookmark.url) === currentPageNormalizedUrl;

    if (searchContainer) searchContainer.style.display = 'none';
    if (updateContainer) updateContainer.style.display = 'none';
    if (actionContainer) actionContainer.style.display = 'flex';

    if (choicesListEl) {
      const updateCard = choicesListEl.querySelector<HTMLElement>('[data-choice="update-link"]');
      if (updateCard) {
        updateCard.classList.toggle('is-disabled', isSameAsCurrentPage);
        updateCard.setAttribute('aria-disabled', String(isSameAsCurrentPage));
        const descEl = updateCard.querySelector('.ad-palette-choice-desc');
        if (descEl) {
          descEl.textContent = isSameAsCurrentPage
            ? 'Already points to this page'
            : `Replace ${getDomain(bookmark.url)} → ${getDomain(currentPageUrl)}`;
        }
      }
      const firstChoice = choicesListEl.querySelector<HTMLElement>('.ad-palette-choice-card');
      if (firstChoice && typeof firstChoice.focus === 'function') {
        requestAnimationFrame(() => firstChoice.focus());
      }
    }

    if (targetInfoEl) {
      const entryFolders = getEntryFolderIds(bookmark)
        .map((fid) => folderMap.get(fid))
        .filter((f): f is CachedFolder => Boolean(f));
      const domain = getDomain(bookmark.url);
      const iconSrc = bookmark.iconUrl || bookmark.icon || '';
      const isImg = iconSrc.startsWith('http') || iconSrc.startsWith('data:');

      targetInfoEl.innerHTML = `
        <div class="ad-palette-target-icon">
          ${isImg ? `<img src="${escapeHtml(iconSrc)}" alt="">` : escapeHtml(iconSrc || '📁')}
        </div>
        <div class="ad-palette-target-meta">
          <div class="ad-palette-target-title">${escapeHtml(bookmark.name || 'Untitled')}</div>
          <div class="ad-palette-target-url">${escapeHtml(domain)}${bookmark.description ? ` &bull; ${escapeHtml(bookmark.description)}` : ''}</div>
        </div>
        <div class="ad-palette-item-badges">
          ${bookmark.hiddenFromMain ? `<span class="ad-palette-hidden-badge" title="Hidden from Main view">🙈 Hidden</span>` : ''}
          ${entryFolders.map((folder) => {
            const safeColor = sanitizeHexColor(folder.color, '');
            const styleAttr = safeColor ? ` style="background:${safeColor}1c; color:${safeColor}; border-color:${safeColor}40;"` : '';
            return `<span class="ad-palette-folder-badge"${styleAttr}>${escapeHtml(folder.icon || '📁')} ${escapeHtml(folder.name)}</span>`;
          }).join('')}
        </div>
      `;

      const targetIconImg = targetInfoEl.querySelector<HTMLImageElement>('.ad-palette-target-icon img');
      if (targetIconImg) {
        targetIconImg.addEventListener('error', () => {
          if (targetIconImg.parentElement) {
            targetIconImg.parentElement.textContent = '🌐';
          }
        }, { once: true });
      }
    }

    updateActionSelection();
  };

  // Switch back to Search View
  const backToSearchView = (): void => {
    currentView = 'search';
    selectedBookmark = null;
    if (actionContainer) actionContainer.style.display = 'none';
    if (updateContainer) updateContainer.style.display = 'none';
    if (searchContainer) searchContainer.style.display = 'flex';
    if (searchInput) {
      searchInput.focus();
    }
  };

  const backToActionView = (): void => {
    if (!selectedBookmark) {
      backToSearchView();
      return;
    }
    selectBookmarkForAction(selectedBookmark);
  };

  const showUpdateError = (msg: string): void => {
    if (updateErrorEl) {
      updateErrorEl.textContent = msg;
      updateErrorEl.style.display = 'block';
    }
  };

  const clearUpdateError = (): void => {
    if (updateErrorEl) {
      updateErrorEl.textContent = '';
      updateErrorEl.style.display = 'none';
    }
  };

  const openUpdateLinkView = (bookmark: CachedBookmark): void => {
    if (!bookmark || isSameAsCurrentPage) return;
    currentView = 'update';
    isUpdating = false;
    updateNameEdited = false;
    updateDescEdited = false;
    clearUpdateError();

    if (searchContainer) searchContainer.style.display = 'none';
    if (actionContainer) actionContainer.style.display = 'none';
    if (updateContainer) updateContainer.style.display = 'flex';

    if (updateDiffOldEl) {
      updateDiffOldEl.textContent = `${bookmark.name || 'Untitled'} — ${bookmark.url}`;
    }

    const duplicateOther = allBookmarks.find(
      (e) => e.id !== bookmark.id && normalizeUrlForExactComparison(e.url) === currentPageNormalizedUrl
    );
    if (updateDupWarningEl) {
      if (duplicateOther) {
        updateDupWarningEl.textContent = `⚠️ Another entry ("${duplicateOther.name || 'Untitled'}") already uses this URL. Updating will create a duplicate URL.`;
        updateDupWarningEl.style.display = 'block';
      } else {
        updateDupWarningEl.textContent = '';
        updateDupWarningEl.style.display = 'none';
      }
    }

    if (updateUrlInput) updateUrlInput.value = currentPageUrl;
    if (updateNameInput) updateNameInput.value = currentPageTitle;
    if (keepOldNameCheck) keepOldNameCheck.checked = false;
    if (keepOldNameLabel) {
      const oldLabel = bookmark.name || 'Untitled';
      keepOldNameLabel.textContent = `Keep old name ("${oldLabel.length > 26 ? oldLabel.slice(0, 26) + '…' : oldLabel}")`;
    }
    if (archiveOldCheck) archiveOldCheck.checked = true;
    if (refreshIconCheck) refreshIconCheck.checked = true;
    if (updateDescInput) {
      updateDescInput.value = buildUpdatedDescription(
        bookmark.description || '',
        bookmark.name || 'Untitled',
        bookmark.url,
        true
      );
    }
    if (updateSubmitBtn) {
      updateSubmitBtn.disabled = false;
      updateSubmitBtn.textContent = '✓ Update Entry';
    }

    requestAnimationFrame(() => {
      if (updateNameInput) {
        updateNameInput.focus();
        updateNameInput.select();
      }
    });
  };

  if (backBtn) backBtn.addEventListener('click', backToSearchView);
  if (updateBackBtn) updateBackBtn.addEventListener('click', backToActionView);
  if (updateCancelBtn) updateCancelBtn.addEventListener('click', backToActionView);

  if (keepOldNameCheck) {
    keepOldNameCheck.addEventListener('change', () => {
      if (!selectedBookmark || !updateNameInput) return;
      if (keepOldNameCheck.checked) {
        updateNameInput.value = selectedBookmark.name || currentPageTitle;
      } else if (!updateNameEdited) {
        updateNameInput.value = currentPageTitle;
      }
    });
  }

  if (updateNameInput) {
    updateNameInput.addEventListener('input', () => {
      updateNameEdited = true;
      if (keepOldNameCheck && selectedBookmark) {
        keepOldNameCheck.checked = updateNameInput.value.trim() === (selectedBookmark.name || '').trim();
      }
    });
  }

  if (archiveOldCheck) {
    archiveOldCheck.addEventListener('change', () => {
      if (!selectedBookmark || !updateDescInput || updateDescEdited) return;
      updateDescInput.value = buildUpdatedDescription(
        selectedBookmark.description || '',
        selectedBookmark.name || 'Untitled',
        selectedBookmark.url,
        archiveOldCheck.checked
      );
    });
  }

  if (updateDescInput) {
    updateDescInput.addEventListener('input', () => {
      updateDescEdited = true;
    });
  }

  const submitLinkUpdate = (): void => {
    if (isUpdating || !selectedBookmark) return;
    clearUpdateError();

    if (!isExtensionContextValid()) {
      showUpdateError('The extension was reloaded. Please refresh this page to update bookmarks.');
      return;
    }

    const nextUrl = updateUrlInput?.value.trim() || '';
    if (!nextUrl) {
      showUpdateError('Please enter a valid URL.');
      return;
    }

    const nextName = updateNameInput?.value.trim() || selectedBookmark.name || currentPageTitle;
    const nextDesc = updateDescInput?.value.trim() ?? (selectedBookmark.description || '');
    const shouldRefreshIcon = refreshIconCheck ? refreshIconCheck.checked : true;

    const updatePayload: BookmarkUpdatePayload = {
      id: selectedBookmark.id,
      url: nextUrl,
      name: nextName,
      description: nextDesc,
      dateModified: new Date().toISOString(),
      ...(shouldRefreshIcon ? { iconUrl: currentPageIcon } : {})
    };

    isUpdating = true;
    if (updateSubmitBtn) {
      updateSubmitBtn.disabled = true;
      updateSubmitBtn.textContent = 'Updating...';
    }

    try {
      chrome.runtime.sendMessage({ type: 'UPDATE_BOOKMARK', update: updatePayload }, (res) => {
        try {
          if (!isExtensionContextValid()) return;
          if (chrome.runtime.lastError || !res || res.success === false) {
            isUpdating = false;
            if (updateSubmitBtn) {
              updateSubmitBtn.disabled = false;
              updateSubmitBtn.textContent = '✓ Update Entry';
            }
            const errMsg = chrome.runtime.lastError?.message || res?.error || 'Failed to update bookmark';
            showUpdateError(`⚠️ ${errMsg}`);
            return;
          }

          // Update local in-memory entry immediately
          if (selectedBookmark) {
            selectedBookmark.url = nextUrl;
            selectedBookmark.name = nextName;
            selectedBookmark.description = nextDesc;
            if (shouldRefreshIcon) {
              selectedBookmark.iconUrl = currentPageIcon;
              selectedBookmark.icon = null;
            }
          }

          if (toastEl && toastMsg) {
            toastMsg.textContent = `Updated "${nextName}" ✓`;
            toastEl.classList.add('ad-show');
          }
          closeTimer = setTimeout(() => {
            closePalette();
          }, 850);
        } catch (_) {}
      });
    } catch (err: any) {
      isUpdating = false;
      if (updateSubmitBtn) {
        updateSubmitBtn.disabled = false;
        updateSubmitBtn.textContent = '✓ Update Entry';
      }
      showUpdateError(`⚠️ ${err?.message || 'Failed to send update request'}`);
    }
  };

  if (updateSubmitBtn) {
    updateSubmitBtn.addEventListener('click', (e: MouseEvent) => {
      if (!e.isTrusted) return;
      submitLinkUpdate();
    });
  }

  const runActionChoice = (bookmark: CachedBookmark, choiceId: PaletteActionId): void => {
    if (choiceId === 'update-link') {
      if (!isSameAsCurrentPage) {
        openUpdateLinkView(bookmark);
      }
      return;
    }
    executeAction(bookmark, choiceId);
  };

  // Execute Open Action
  const executeAction = (bookmark: CachedBookmark, mode: OpenBookmarkMode): void => {
    if (!bookmark || !bookmark.url || !isSafeHttpUrl(bookmark.url)) return;

    try {
      chrome.runtime.sendMessage(
        {
          type: 'OPEN_BOOKMARK_URL',
          url: bookmark.url,
          mode,
          id: bookmark.id
        },
        () => {
          void chrome.runtime?.lastError;
        }
      );
    } catch (_) {}

    if (mode === 'background-tab') {
      if (toastEl && toastMsg) {
        toastMsg.textContent = `Opened "${bookmark.name}" in background tab ✓`;
        toastEl.classList.add('ad-show');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
          toastEl.classList.remove('ad-show');
        }, 2200);
      }
      // If was in action chooser view, return to search view so user can keep searching/opening other links
      if (currentView === 'actions') {
        backToSearchView();
      }
    } else {
      closePalette();
    }
  };

  // Update selection highlight in Action Chooser
  const updateActionSelection = (): void => {
    if (!choicesListEl) return;
    const cards = choicesListEl.querySelectorAll('.ad-palette-choice-card');
    cards.forEach((card, idx) => {
      card.classList.toggle('is-selected', idx === actionSelectedIndex);
    });
  };

  // Setup click listeners on action cards
  if (choicesListEl) {
    const cards = choicesListEl.querySelectorAll('.ad-palette-choice-card');
    cards.forEach((card, idx) => {
      card.addEventListener('mouseenter', () => {
        actionSelectedIndex = idx;
        updateActionSelection();
      });
      card.addEventListener('click', (e: Event) => {
        if (!e.isTrusted) return;
        if (!selectedBookmark) return;
        const choice = ACTION_CHOICES[idx];
        if (choice) {
          runActionChoice(selectedBookmark, choice.id);
        }
      });
    });
  }

  const EXT_PALETTE_BATCH = 50;
  let renderedBookmarkCount = 0;
  let renderedRowEls: HTMLElement[] = [];
  let activeRowEl: HTMLElement | null = null;
  let showMoreRowEl: HTMLElement | null = null;

  const getNavigableCount = (): number =>
    renderedBookmarkCount + (renderedBookmarkCount < filteredBookmarks.length ? 1 : 0);

  const updateCounterLabel = (): void => {
    if (!counterEl) return;
    const total = filteredBookmarks.length;
    if (renderedBookmarkCount < total) {
      counterEl.textContent = `Showing ${renderedBookmarkCount} of ${total} sites`;
    } else {
      counterEl.textContent = `${total} site${total !== 1 ? 's' : ''}`;
    }
  };

  // Update selection highlight in Search Results in O(1)
  const updateSearchSelection = (): void => {
    const nextEl = renderedRowEls[searchSelectedIndex] || null;
    if (activeRowEl && activeRowEl !== nextEl) {
      activeRowEl.classList.remove('is-selected');
      activeRowEl.setAttribute('aria-selected', 'false');
    }
    if (nextEl) {
      nextEl.classList.add('is-selected');
      nextEl.setAttribute('aria-selected', 'true');
      if (typeof nextEl.scrollIntoView === 'function') {
        nextEl.scrollIntoView({ block: 'nearest' });
      }
    }
    syncComboboxAria(searchInput, resultsContainer, currentView === 'search', nextEl);
    activeRowEl = nextEl;
  };

  const buildExtRow = (entry: CachedBookmark, idx: number): HTMLElement => {
    const entryFolders = getEntryFolderIds(entry)
      .map((fid) => folderMap.get(fid))
      .filter((f): f is CachedFolder => Boolean(f));
    const domain = getDomain(entry.url);
    const iconSrc = entry.iconUrl || entry.icon || '';
    const isImg = iconSrc.startsWith('http') || iconSrc.startsWith('data:');

    const folderBadgesHtml =
      entryFolders
        .slice(0, 2)
        .map((folder) => {
          const safeColor = sanitizeHexColor(folder.color, '');
          const styleAttr = safeColor ? ` style="background:${safeColor}1c; color:${safeColor}; border-color:${safeColor}40;"` : '';
          return `<span class="ad-palette-folder-badge"${styleAttr}>${escapeHtml(folder.icon || '📁')} ${escapeHtml(folder.name)}</span>`;
        })
        .join('') +
      (entryFolders.length > 2
        ? `<span class="ad-palette-folder-badge">+${entryFolders.length - 2}</span>`
        : '');

    const row = document.createElement('div');
    row.className = `ad-palette-item${idx === searchSelectedIndex ? ' is-selected' : ''}`;
    row.setAttribute('data-index', String(idx));

    row.innerHTML = `
      <div class="ad-palette-item-icon">
        ${isImg ? `<img src="${escapeHtml(iconSrc)}" alt="">` : escapeHtml(iconSrc || '📁')}
      </div>
      <div class="ad-palette-item-info">
        <div class="ad-palette-item-title-row">
          <span class="ad-palette-item-title">${escapeHtml(entry.name || 'Untitled')}</span>
          ${entry.isFavorite ? `<span class="ad-palette-fav-star" title="Favorite">★</span>` : ''}
        </div>
        <div class="ad-palette-item-subtitle">${escapeHtml(domain)}${entry.description ? ` &bull; ${escapeHtml(entry.description)}` : ''}</div>
      </div>
      <div class="ad-palette-item-badges">
        ${entry.hiddenFromMain ? `<span class="ad-palette-hidden-badge" title="Hidden from Main view">🙈</span>` : ''}
        ${folderBadgesHtml}
        ${Array.isArray(entry.categories) && entry.categories[0] ? `<span class="ad-palette-tag">${escapeHtml(entry.categories[0])}</span>` : ''}
      </div>
      <div class="ad-palette-quick-actions">
        <button type="button" class="ad-palette-quick-btn" data-mode="current" title="Open in Current Tab (Enter)" aria-label="Open ${escapeHtml(entry.name || 'bookmark')} in current tab"><span aria-hidden="true">📄</span></button>
        <button type="button" class="ad-palette-quick-btn" data-mode="new-tab" title="Open in New Tab (Ctrl+Enter)" aria-label="Open ${escapeHtml(entry.name || 'bookmark')} in new tab"><span aria-hidden="true">↗️</span></button>
        <button type="button" class="ad-palette-quick-btn" data-mode="background-tab" title="Open in Background Tab (Shift+Enter)" aria-label="Open ${escapeHtml(entry.name || 'bookmark')} in background tab"><span aria-hidden="true">⧉</span></button>
      </div>
    `;
    return row;
  };

  const buildExtShowMoreRow = (idx: number, remaining: number): HTMLElement => {
    const nextBatch = Math.min(EXT_PALETTE_BATCH, remaining);
    const row = document.createElement('div');
    row.className = 'ad-palette-item ad-palette-show-more';
    row.setAttribute('data-index', String(idx));
    row.setAttribute('data-action', 'show-more');
    row.innerHTML = `<div class="ad-palette-item-title">Show more (${nextBatch} of ${remaining} remaining)</div>`;
    return row;
  };

  const appendNextExtBatch = (): void => {
    if (!resultsContainer) return;
    const start = renderedBookmarkCount;
    const total = filteredBookmarks.length;
    if (start >= total) return;

    if (showMoreRowEl) {
      showMoreRowEl.remove();
      showMoreRowEl = null;
      renderedRowEls.pop();
    }

    const end = Math.min(total, start + EXT_PALETTE_BATCH);
    const frag = document.createDocumentFragment();
    for (let i = start; i < end; i++) {
      const row = buildExtRow(filteredBookmarks[i], i);
      renderedRowEls.push(row);
      frag.appendChild(row);
    }
    renderedBookmarkCount = end;

    if (renderedBookmarkCount < total) {
      showMoreRowEl = buildExtShowMoreRow(renderedBookmarkCount, total - renderedBookmarkCount);
      renderedRowEls.push(showMoreRowEl);
      frag.appendChild(showMoreRowEl);
    }

    resultsContainer.appendChild(frag);
    searchSelectedIndex = start;
    updateCounterLabel();
    updateSearchSelection();
  };

  // Single delegated listeners on #ad-palette-results
  if (resultsContainer) {
    resultsContainer.addEventListener('click', (e: MouseEvent) => {
      if (!e.isTrusted) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const quickBtn = target.closest('.ad-palette-quick-btn') as HTMLElement | null;
      const row = target.closest('.ad-palette-item') as HTMLElement | null;
      if (!row) return;

      if (row.getAttribute('data-action') === 'show-more') {
        e.stopPropagation();
        appendNextExtBatch();
        return;
      }

      const idxStr = row.getAttribute('data-index');
      if (idxStr === null) return;
      const idx = Number.parseInt(idxStr, 10);
      const entry = filteredBookmarks[idx];
      if (!entry) return;

      if (quickBtn) {
        e.stopPropagation();
        const mode = quickBtn.getAttribute('data-mode') as OpenBookmarkMode;
        executeAction(entry, mode);
        return;
      }

      selectBookmarkForAction(entry);
    });

    resultsContainer.addEventListener('mouseover', (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const row = target ? (target.closest('.ad-palette-item') as HTMLElement | null) : null;
      if (!row) return;
      const idxStr = row.getAttribute('data-index');
      if (idxStr === null) return;
      const idx = Number.parseInt(idxStr, 10);
      if (!Number.isNaN(idx) && idx !== searchSelectedIndex) {
        searchSelectedIndex = idx;
        updateSearchSelection();
      }
    });

    resultsContainer.addEventListener(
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

  // Render Search Results
  const renderResults = (query: string): void => {
    if (!resultsContainer) return;

    const searchableBookmarks = includeHidden
      ? allBookmarks
      : allBookmarks.filter((e) => !e.hiddenFromMain);

    const q = query.trim().toLowerCase();
    if (!q) {
      filteredBookmarks = searchableBookmarks;
    } else {
      filteredBookmarks = searchableBookmarks.filter((entry) => {
        if (
          (entry.name || '').toLowerCase().includes(q) ||
          (entry.url || '').toLowerCase().includes(q) ||
          (entry.description || '').toLowerCase().includes(q) ||
          (entry.categories || []).some((c) => c.toLowerCase().includes(q))
        ) {
          return true;
        }
        for (const fid of getEntryFolderIds(entry)) {
          const folder = folderMap.get(fid);
          if (folder && folder.name.toLowerCase().includes(q)) {
            return true;
          }
        }
        return false;
      });
    }

    renderedBookmarkCount = 0;
    renderedRowEls = [];
    activeRowEl = null;
    showMoreRowEl = null;
    resultsContainer.innerHTML = '';

    if (filteredBookmarks.length === 0) {
      updateCounterLabel();
      resultsContainer.innerHTML = `
        <div class="ad-palette-empty">
          <div class="ad-palette-empty-icon">🔍</div>
          <div>${q ? `No matching websites found for "<strong>${escapeHtml(query)}</strong>"` : 'No visible websites found'}</div>
        </div>
      `;
      return;
    }

    const frag = document.createDocumentFragment();
    if (!q) {
      const secHeader = document.createElement('div');
      secHeader.className = 'ad-palette-section-title';
      secHeader.textContent = '★ Frequently Visited & Starred';
      frag.appendChild(secHeader);
    }

    const initialEnd = Math.min(filteredBookmarks.length, EXT_PALETTE_BATCH);
    for (let i = 0; i < initialEnd; i++) {
      const row = buildExtRow(filteredBookmarks[i], i);
      renderedRowEls.push(row);
      frag.appendChild(row);
    }
    renderedBookmarkCount = initialEnd;

    if (renderedBookmarkCount < filteredBookmarks.length) {
      showMoreRowEl = buildExtShowMoreRow(renderedBookmarkCount, filteredBookmarks.length - renderedBookmarkCount);
      renderedRowEls.push(showMoreRowEl);
      frag.appendChild(showMoreRowEl);
    }

    resultsContainer.appendChild(frag);
    updateCounterLabel();

    const navCount = getNavigableCount();
    if (searchSelectedIndex >= navCount) {
      searchSelectedIndex = 0;
    }
    updateSearchSelection();
  };

  // Initial render
  renderResults('');

  // Search input events (60ms debounce)
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      if (searchDebounceTimer !== null) {
        clearTimeout(searchDebounceTimer);
      }
      searchDebounceTimer = setTimeout(() => {
        searchDebounceTimer = null;
        searchSelectedIndex = 0;
        renderResults(searchInput.value);
      }, 60);
    });
  }

  const hiddenToggleBtn = shadow.getElementById('ad-palette-hidden-toggle');
  if (hiddenToggleBtn) {
    hiddenToggleBtn.addEventListener('click', (e: MouseEvent) => {
      if (!e.isTrusted) return;
      if (searchDebounceTimer !== null) {
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = null;
      }
      includeHidden = !includeHidden;
      hiddenToggleBtn.classList.toggle('active', includeHidden);
      hiddenToggleBtn.setAttribute('aria-pressed', String(includeHidden));
      hiddenToggleBtn.textContent = includeHidden ? '👁️ Hidden' : '🙈 Hidden';
      hiddenToggleBtn.title = includeHidden
        ? 'Including hidden webpages in search (click to exclude)'
        : 'Include hidden collection webpages in search';
      searchSelectedIndex = 0;
      renderResults(searchInput?.value || '');
      searchInput?.focus();
    });
  }

  // Keyboard navigation
  keyHandler = (e: KeyboardEvent): void => {
    if (!e.isTrusted) return;
    // If Update Link confirmation view is active
    if (currentView === 'update') {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        backToActionView();
        return;
      }

      const isCtrlEnter =
        (e.ctrlKey || e.metaKey) &&
        (e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter');

      if (isCtrlEnter) {
        e.preventDefault();
        e.stopPropagation();
        submitLinkUpdate();
        return;
      }

      if (e.key === 'Enter') {
        const activeEl = shadow.activeElement as HTMLElement | null;
        if (activeEl && (activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'BUTTON')) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        submitLinkUpdate();
        return;
      }
      return;
    }

    // If Action Chooser view is active
    if (currentView === 'actions') {
      if (e.key === 'Escape' || e.key === 'Backspace') {
        e.preventDefault();
        e.stopPropagation();
        backToSearchView();
        return;
      }

      if (e.key === '1') {
        e.preventDefault();
        e.stopPropagation();
        if (selectedBookmark) runActionChoice(selectedBookmark, 'current');
        return;
      }
      if (e.key === '2') {
        e.preventDefault();
        e.stopPropagation();
        if (selectedBookmark) runActionChoice(selectedBookmark, 'new-tab');
        return;
      }
      if (e.key === '3') {
        e.preventDefault();
        e.stopPropagation();
        if (selectedBookmark) runActionChoice(selectedBookmark, 'background-tab');
        return;
      }
      if (e.key === '4') {
        e.preventDefault();
        e.stopPropagation();
        if (selectedBookmark) runActionChoice(selectedBookmark, 'update-link');
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
        actionSelectedIndex = (actionSelectedIndex + 1) % ACTION_CHOICES.length;
        updateActionSelection();
        return;
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        actionSelectedIndex =
          (actionSelectedIndex - 1 + ACTION_CHOICES.length) % ACTION_CHOICES.length;
        updateActionSelection();
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        if (selectedBookmark) {
          const choice = ACTION_CHOICES[actionSelectedIndex];
          if (choice) {
            runActionChoice(selectedBookmark, choice.id);
          }
        }
        return;
      }
      return;
    }

    // Trap Tab inside closed ShadowRoot dialog
    if (dialogCtrl.trapTab(e)) {
      e.stopPropagation();
      return;
    }

    // If Search view is active
    if (currentView === 'search') {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closePalette();
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
        flushSearchDebounce();
        const navCount = getNavigableCount();
        if (navCount > 0) {
          searchSelectedIndex = (searchSelectedIndex + 1) % navCount;
          updateSearchSelection();
        }
        return;
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        flushSearchDebounce();
        const navCount = getNavigableCount();
        if (navCount > 0) {
          searchSelectedIndex = (searchSelectedIndex - 1 + navCount) % navCount;
          updateSearchSelection();
        }
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        flushSearchDebounce();
        if (searchSelectedIndex === renderedBookmarkCount && renderedBookmarkCount < filteredBookmarks.length) {
          appendNextExtBatch();
          return;
        }
        const selected = filteredBookmarks[searchSelectedIndex];
        if (!selected) return;

        // Power shortcut: Ctrl+Enter -> New tab
        if (e.ctrlKey || e.metaKey) {
          executeAction(selected, 'new-tab');
          return;
        }

        // Power shortcut: Shift+Enter -> Background tab
        if (e.shiftKey) {
          executeAction(selected, 'background-tab');
          return;
        }

        // Regular Enter -> Opens Action Chooser with 3 choices
        selectBookmarkForAction(selected);
        return;
      }
    }
  };

  window.addEventListener('keydown', keyHandler, true);
}
