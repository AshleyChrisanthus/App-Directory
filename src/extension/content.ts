import modalCss from './modal.css';
import { extractPageContext } from './domExtractor';
import { togglePaletteModal } from './paletteModal';
import { getEntryFolderIds } from '../utils/collections';
import {
  ClassificationResult,
  ClassificationProgressEvent,
  ExtensionSettings,
  CachedFolder,
  CachedBookmark,
  AppDirectoryState
} from './types';

// Clean up any stale modal or listeners from previous injections
if (typeof (window as any).__APP_DIRECTORY_CLEANUP__ === 'function') {
  try {
    (window as any).__APP_DIRECTORY_CLEANUP__();
  } catch (_) {}
}

function normalizeUrlForExactComparison(rawUrl: string): string {
  try {
    const trimmed = (rawUrl || '').trim();
    if (!trimmed) return '';
    const parsed = new URL(trimmed);
    
    // Normalize host: strip leading 'www.' so 'www.site.com/page' matches 'site.com/page'
    const host = parsed.host.toLowerCase().replace(/^www\./, '');
    
    // Normalize pathname: collapse multiple slashes, strip trailing slash except for root '/'
    let pathname = parsed.pathname.replace(/\/+/g, '/');
    if (pathname.length > 1 && pathname.endsWith('/')) {
      pathname = pathname.slice(0, -1);
    }
    
    // Sort search parameters and ignore transient analytics/tracking tags (utm_*, ref, fbclid)
    const searchParams = new URLSearchParams(parsed.search);
    const trackingParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid', 'ref'];
    for (const p of trackingParams) {
      searchParams.delete(p);
    }
    searchParams.sort();
    const search = searchParams.toString();
    const queryPart = search ? `?${search}` : '';

    return `${parsed.protocol}//${host}${pathname}${queryPart}`.toLowerCase();
  } catch {
    return (rawUrl || '').trim().toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '');
  }
}

function attachFaviconFallback(img: HTMLImageElement | null, fallbackHost: string): void {
  if (!img) return;
  img.addEventListener('error', () => {
    if (!img.dataset.fallbackTried && fallbackHost) {
      img.dataset.fallbackTried = '1';
      img.src = `https://icons.duckduckgo.com/ip3/${encodeURIComponent(fallbackHost)}.ico`;
      return;
    }
    if (img.parentElement) {
      img.parentElement.textContent = '🌐';
    }
  });
}

function detectFavicon(): string {
  const links = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel*="icon"]'));
  const appleIcon = links.find((l) => l.rel.includes('apple-touch-icon'));
  if (appleIcon && appleIcon.href) return appleIcon.href;

  for (const link of links) {
    if (link.href && !link.href.startsWith('data:')) {
      return link.href;
    }
  }

  return `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(
    window.location.origin
  )}&size=128`;
}

function detectDescription(): string {
  const metaDesc =
    document.querySelector<HTMLMetaElement>('meta[name="description" i]')?.content ||
    document.querySelector<HTMLMetaElement>('meta[property="og:description" i]')?.content ||
    document.querySelector<HTMLMetaElement>('meta[name="twitter:description" i]')?.content;
  return (metaDesc || '').trim();
}

function isExtensionContextValid(): boolean {
  try {
    return (
      typeof chrome !== 'undefined' &&
      typeof chrome.runtime !== 'undefined' &&
      !!chrome.runtime.id
    );
  } catch {
    return false;
  }
}

let isModalOpening = false;
let lastToggleTimestamp = 0;

function toggleModal(): void {
  if (!isExtensionContextValid()) {
    console.warn('[App Directory Companion] Extension was reloaded. Please refresh this page.');
    return;
  }

  const now = Date.now();
  if (now - lastToggleTimestamp < 400 || isModalOpening) {
    return;
  }
  lastToggleTimestamp = now;

  const existingHost = document.getElementById('app-directory-modal-host');
  if (existingHost) {
    const backdrop = existingHost.shadowRoot?.querySelector('.ad-modal-backdrop');
    if (backdrop) {
      backdrop.classList.remove('ad-visible');
      setTimeout(() => existingHost.remove(), 200);
    } else {
      existingHost.remove();
    }
    return;
  }

  isModalOpening = true;

  // Fetch folders, categories, and cached entries from extension background
  try {
    chrome.runtime.sendMessage({ type: 'GET_APP_DIRECTORY_STATE' }, (response: AppDirectoryState) => {
      isModalOpening = false;
      try {
        if (!isExtensionContextValid()) return;
        if (chrome.runtime.lastError) return;

        // Double check host was not mounted in the meantime
        if (document.getElementById('app-directory-modal-host')) {
          return;
        }

        const folders: CachedFolder[] = (response && response.folders) || [];
        const categories: string[] = (response && response.categories) || [];
        const entries: CachedBookmark[] = (response && response.entries) || [];
        renderModal(folders, categories, entries);
      } catch (_) {}
    });
  } catch (_) {
    isModalOpening = false;
  }
}

function renderModal(
  availableFolders: CachedFolder[],
  availableCategories: string[],
  cachedEntries: CachedBookmark[] = []
): void {
  // Purge any stale or duplicate modal hosts in the DOM
  document.querySelectorAll('#app-directory-modal-host').forEach((node) => node.remove());

  const host = document.createElement('div');
  host.id = 'app-directory-modal-host';
  const shadow = host.attachShadow({ mode: 'open' });

  // Scoped CSS
  const styleEl = document.createElement('style');
  styleEl.textContent = modalCss;
  shadow.appendChild(styleEl);

  const initialTitle = document.title.trim() || window.location.hostname;
  const initialUrl = window.location.href;
  const initialIcon = detectFavicon();
  const initialDesc = detectDescription();

  // Find exact URL match in cached entries
  const currentNormalizedUrl = normalizeUrlForExactComparison(initialUrl);
  const matchedEntry: CachedBookmark | undefined = cachedEntries.find((entry) => {
    if (!entry || !entry.url) return false;
    return normalizeUrlForExactComparison(entry.url) === currentNormalizedUrl;
  });

  const selectedCategories: string[] = [];
  const selectedFolderIds: string[] = [];
  let hiddenFromMain = false;
  let isFavorite = false;
  let suggestionHighlightedIndex = -1;
  const matchedFolders = matchedEntry
    ? getEntryFolderIds(matchedEntry)
        .map((fid) => availableFolders.find((f) => f.id === fid))
        .filter((f): f is CachedFolder => Boolean(f))
    : [];

  const backdrop = document.createElement('div');
  backdrop.className = 'ad-modal-backdrop';

  backdrop.innerHTML = `
    <div class="ad-modal-card">
      <div class="ad-modal-header">
        <div class="ad-modal-title-group">
          <div class="ad-app-icon">📁</div>
          <span class="ad-modal-title">Add to App Directory</span>
          <span class="ad-badge-local">Local DB</span>
          ${matchedEntry ? `<button type="button" class="ad-duplicate-banner-trigger" id="ad-duplicate-banner-btn" title="View already saved bookmark details">⚠️ Saved in Database</button>` : ''}
        </div>
        <div class="ad-header-actions">
          <button type="button" class="ad-icon-btn" id="ad-settings-toggle-btn" title="Companion AI Settings">⚙️</button>
          <button type="button" class="ad-close-btn" id="ad-close-btn" title="Close (Esc)">✕</button>
        </div>
      </div>

      <div class="ad-modal-body">
        <div class="ad-field-row">
          <div class="ad-icon-preview-box" title="Website Icon">
            <img class="ad-icon-img" src="${escapeHtml(initialIcon)}" alt="">
          </div>
          <div class="ad-form-group">
            <label class="ad-form-label" for="ad-name-input">Website Name</label>
            <input type="text" id="ad-name-input" class="ad-input" value="${escapeHtml(initialTitle)}" spellcheck="false">
          </div>
        </div>

        <div class="ad-form-group">
          <label class="ad-form-label" for="ad-url-input">Website URL</label>
          <input type="url" id="ad-url-input" class="ad-input" value="${escapeHtml(initialUrl)}" spellcheck="false">
        </div>

        <div class="ad-form-group">
          <div class="ad-category-header-row">
            <label class="ad-form-label" style="margin-bottom:0;">Collections <span style="font-weight:400;text-transform:none;opacity:0.7;">(optional)</span></label>
            <div class="ad-fav-toggle ad-fav-toggle-compact" id="ad-fav-toggle" title="Pin to Favorites">
              <span class="ad-fav-star">☆</span>
              <span>Favorite</span>
            </div>
          </div>
          <div class="ad-collections-picker" id="ad-collections-picker">
            ${availableFolders.length > 0
              ? availableFolders.map((f) => `<button type="button" class="ad-collection-pill" data-folder-id="${escapeHtml(f.id)}" style="${f.color ? `--ad-col-color:${escapeHtml(f.color)};` : ''}"><span>${escapeHtml(f.icon || '📁')}</span><span>${escapeHtml(f.name)}</span></button>`).join('')
              : '<span class="ad-collections-empty">No collections created yet</span>'
            }
          </div>
        </div>

        <div class="ad-hidden-main-group" id="ad-hidden-from-main-group" style="display: none;">
          <label class="ad-checkbox-row">
            <input type="checkbox" id="ad-hidden-from-main-check">
            <span>🙈 Hide from Main view (visible only in selected collections)</span>
          </label>
        </div>

        <div class="ad-form-group ad-categories-field">
          <div class="ad-category-header-row">
            <label class="ad-form-label" style="margin-bottom:0;">Categories</label>
            <div class="ad-ai-status-group">
              <span class="ad-classify-badge ad-badge-setup" id="ad-classify-badge" title="AI Tagging status">⚙️ Setup AI</span>
              <button type="button" class="ad-reclassify-btn" id="ad-reclassify-btn" title="Re-classify with AI (Alt+Click to force Brave Search)" style="display:none;">↻</button>
            </div>
          </div>
          <div class="ad-tags-wrapper" id="ad-tags-wrapper">
            <input type="text" class="ad-tag-input" id="ad-tag-input" placeholder="Type category and press Enter..." autocomplete="off">
          </div>
          <div class="ad-reasoning-card" id="ad-reasoning-card"></div>
          <div class="ad-new-tags-notice" id="ad-new-tags-notice" style="display:none;"></div>
          <div class="ad-suggestions-popup" id="ad-suggestions-popup"></div>
        </div>

        <div class="ad-form-group">
          <label class="ad-form-label" for="ad-desc-input">Description / Notes <span style="font-size:10px;text-transform:none;opacity:0.7;">(Auto-detected)</span></label>
          <textarea id="ad-desc-input" class="ad-textarea" placeholder="Add optional notes...">${escapeHtml(initialDesc)}</textarea>
        </div>
      </div>

      <div class="ad-save-error" id="ad-save-error" role="alert" style="display:none;"></div>

      <div class="ad-modal-footer">
        <span class="ad-shortcut-hint"><kbd>Alt+A</kbd> / <kbd>Alt+S</kbd> to open &bull; <kbd>Ctrl+Enter</kbd> to save</span>
        <div class="ad-btn-group">
          <button type="button" class="ad-btn ad-btn-secondary" id="ad-cancel-btn">Cancel</button>
          <button type="button" class="ad-btn ad-btn-primary" id="ad-save-btn">✓ Save to App</button>
        </div>
      </div>

      <!-- Settings Drawer -->
      <div class="ad-settings-drawer" id="ad-settings-drawer">
        <div class="ad-settings-header">
          <div class="ad-settings-title">⚙️ Companion AI Settings</div>
          <button type="button" class="ad-icon-btn" id="ad-settings-close-btn" title="Back">✕</button>
        </div>
        <div class="ad-settings-body">
          <div class="ad-form-group">
            <label class="ad-form-label" for="ad-gemini-key-input">Google Gemini API Key (Free)</label>
            <input type="password" id="ad-gemini-key-input" class="ad-input" placeholder="AIzaSy..." spellcheck="false">
            <div class="ad-settings-hint">
              Get a free API key at <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener">Google AI Studio</a>. No credit card required.
            </div>
          </div>

          <div class="ad-form-group">
            <label class="ad-form-label" for="ad-gemini-model-select">Gemini Model</label>
            <select id="ad-gemini-model-select" class="ad-select">
              <option value="gemini-2.5-flash">Gemini 2.5 Flash (Default - Fast & Free)</option>
              <option value="gemini-3.8-flash">Gemini 3.8 Flash (Latest Flash)</option>
            </select>
          </div>

          <div class="ad-form-group">
            <label class="ad-form-label" for="ad-brave-key-input">Brave Search API Key (Optional Fallback)</label>
            <input type="password" id="ad-brave-key-input" class="ad-input" placeholder="BSA..." spellcheck="false">
            <div class="ad-settings-hint">
              Used only when page text is sparse/auth-walled. Free tier (2,000 queries/mo) at <a href="https://brave.com/search/api/" target="_blank" rel="noopener">Brave Search API</a>.
            </div>
          </div>

          <label class="ad-checkbox-row">
            <input type="checkbox" id="ad-autoclassify-check" checked>
            <span>Auto-classify categories on opening modal</span>
          </label>

          <label class="ad-checkbox-row">
            <input type="checkbox" id="ad-decision-fastpath-check" checked>
            <span>Use Gemini Decision 1 fast-path before Flash</span>
          </label>
        </div>
        <div class="ad-settings-footer">
          <button type="button" class="ad-btn ad-btn-secondary" id="ad-settings-cancel-btn">Cancel</button>
          <button type="button" class="ad-btn ad-btn-primary" id="ad-settings-save-btn">Save Settings</button>
        </div>
      </div>

      <!-- Duplicate Suggestion Drawer (Right Side Panel) -->
      ${matchedEntry ? `
      <div class="ad-duplicate-drawer" id="ad-duplicate-drawer">
        <div class="ad-duplicate-header">
          <div class="ad-duplicate-title">
            <span>⚠️</span> Already Saved in Database
          </div>
          <button type="button" class="ad-icon-btn" id="ad-duplicate-close-btn" title="Dismiss / Back">✕</button>
        </div>
        <div class="ad-duplicate-body">
          <div class="ad-duplicate-notice">
            This webpage is already registered in your App Directory database. You can still save it as a new entry if you wish.
          </div>
          <div class="ad-duplicate-card">
            <div class="ad-duplicate-card-header">
              <div class="ad-duplicate-card-icon">
                ${matchedEntry.iconUrl ? `<img src="${escapeHtml(matchedEntry.iconUrl)}" alt="">` : (matchedEntry.icon || '📁')}
              </div>
              <div class="ad-duplicate-card-meta">
                <div class="ad-duplicate-entry-title">${escapeHtml(matchedEntry.name || 'Untitled')}</div>
                <a class="ad-duplicate-entry-url" href="${escapeHtml(matchedEntry.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(matchedEntry.url)}</a>
              </div>
            </div>
            <div class="ad-duplicate-details">
              ${matchedFolders.length > 0 ? `
              <div class="ad-duplicate-detail-row">
                <span class="ad-duplicate-detail-label">Collections</span>
                <span class="ad-duplicate-detail-value">${matchedFolders.map((f) => escapeHtml(`${f.icon || '📁'} ${f.name}`)).join(', ')}</span>
              </div>` : ''}
              ${matchedEntry.hiddenFromMain ? `
              <div class="ad-duplicate-detail-row">
                <span class="ad-duplicate-detail-label">Visibility</span>
                <span class="ad-duplicate-detail-value">🙈 Hidden from Main</span>
              </div>` : ''}
              ${Array.isArray(matchedEntry.categories) && matchedEntry.categories.length > 0 ? `
              <div class="ad-duplicate-detail-row" style="flex-direction: column; align-items: flex-start;">
                <span class="ad-duplicate-detail-label">Categories</span>
                <div class="ad-duplicate-tags">
                  ${matchedEntry.categories.map(c => `<span class="ad-duplicate-tag">${escapeHtml(c)}</span>`).join('')}
                </div>
              </div>` : ''}
              ${matchedEntry.dateAdded ? `
              <div class="ad-duplicate-detail-row">
                <span class="ad-duplicate-detail-label">Date Saved</span>
                <span class="ad-duplicate-detail-value">${new Date(matchedEntry.dateAdded).toLocaleDateString()}</span>
              </div>` : ''}
            </div>
          </div>
        </div>
        <div class="ad-duplicate-footer">
          <span class="ad-duplicate-footer-hint">Save to add another entry anyway</span>
          <button type="button" class="ad-btn ad-btn-secondary" id="ad-duplicate-dismiss-btn">Dismiss</button>
        </div>
      </div>
      ` : ''}

      <div class="ad-success-overlay" id="ad-success-overlay">
        <div class="ad-success-icon">✓</div>
        <div class="ad-success-text">Saved to App Directory!</div>
        <div class="ad-success-sub" id="ad-success-sub">Synced to your local database</div>
      </div>
    </div>
  `;

  shadow.appendChild(backdrop);
  document.body.appendChild(host);

  attachFaviconFallback(
    shadow.querySelector<HTMLImageElement>('.ad-icon-preview-box .ad-icon-img'),
    window.location.hostname
  );
  if (matchedEntry?.iconUrl) {
    let matchedHost = window.location.hostname;
    try {
      matchedHost = new URL(matchedEntry.url).hostname || window.location.hostname;
    } catch (_) {}
    attachFaviconFallback(
      shadow.querySelector<HTMLImageElement>('.ad-duplicate-card-icon img'),
      matchedHost
    );
  }

  // Trigger animation
  requestAnimationFrame(() => {
    backdrop.classList.add('ad-visible');
    const nameInput = shadow.getElementById('ad-name-input') as HTMLInputElement | null;
    if (nameInput) {
      nameInput.focus();
      nameInput.select();
    }
  });

  let closeTimer: ReturnType<typeof setTimeout> | null = null;
  let keyHandler: ((e: KeyboardEvent) => void) | null = null;

  // Close logic
  const closeModal = (): void => {
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    if (keyHandler) {
      window.removeEventListener('keydown', keyHandler, true);
    }
    backdrop.classList.remove('ad-visible');
    setTimeout(() => host.remove(), 200);
  };

  const closeBtn = shadow.getElementById('ad-close-btn');
  const cancelBtn = shadow.getElementById('ad-cancel-btn');
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (cancelBtn) cancelBtn.addEventListener('click', closeModal);

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });

  // Prevent keyboard events inside modal from leaking to host webpage
  const stopKeyboardPropagation = (e: KeyboardEvent): void => {
    e.stopPropagation();
  };

  backdrop.addEventListener('keydown', stopKeyboardPropagation);
  backdrop.addEventListener('keyup', stopKeyboardPropagation);
  backdrop.addEventListener('keypress', stopKeyboardPropagation);

  host.addEventListener('keydown', stopKeyboardPropagation);
  host.addEventListener('keyup', stopKeyboardPropagation);
  host.addEventListener('keypress', stopKeyboardPropagation);

  // Favorite toggle
  const favToggle = shadow.getElementById('ad-fav-toggle');
  if (favToggle) {
    favToggle.addEventListener('click', () => {
      isFavorite = !isFavorite;
      favToggle.classList.toggle('active', isFavorite);
      const star = favToggle.querySelector('.ad-fav-star');
      if (star) star.textContent = isFavorite ? '★' : '☆';
    });
  }

  // Multi-collection pill picker & conditional Hide from Main checkbox
  const collectionsPicker = shadow.getElementById('ad-collections-picker');
  const hiddenGroup = shadow.getElementById('ad-hidden-from-main-group');
  const hiddenCheck = shadow.getElementById('ad-hidden-from-main-check') as HTMLInputElement | null;

  const updateExtensionHiddenVisibility = (): void => {
    const hasCollections = selectedFolderIds.length > 0;
    if (hiddenGroup) {
      hiddenGroup.style.display = hasCollections ? 'block' : 'none';
    }
    if (!hasCollections) {
      hiddenFromMain = false;
      if (hiddenCheck) hiddenCheck.checked = false;
    }
  };

  if (hiddenCheck) {
    hiddenCheck.addEventListener('change', () => {
      hiddenFromMain = hiddenCheck.checked && selectedFolderIds.length > 0;
    });
  }

  if (collectionsPicker) {
    collectionsPicker.querySelectorAll<HTMLButtonElement>('.ad-collection-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        const fid = pill.getAttribute('data-folder-id');
        if (!fid) return;
        const idx = selectedFolderIds.indexOf(fid);
        if (idx >= 0) {
          selectedFolderIds.splice(idx, 1);
          pill.classList.remove('active');
        } else {
          selectedFolderIds.push(fid);
          pill.classList.add('active');
        }
        updateExtensionHiddenVisibility();
      });
    });
  }

  // Tag manager & Suggestions
  const tagsWrapper = shadow.getElementById('ad-tags-wrapper');
  const tagInput = shadow.getElementById('ad-tag-input') as HTMLInputElement | null;
  const suggestionsPopup = shadow.getElementById('ad-suggestions-popup');
  const newTagsNotice = shadow.getElementById('ad-new-tags-notice');

  const updateNewTagsNotice = (): void => {
    if (!newTagsNotice) return;
    const newTags = selectedCategories.filter((c) => !availableCategories.includes(c));
    if (newTags.length > 0) {
      newTagsNotice.style.display = 'flex';
      newTagsNotice.textContent = `✦ ${newTags.length} new ${newTags.length === 1 ? 'category' : 'categories'} (${newTags.join(', ')}) will be added to your directory`;
    } else {
      newTagsNotice.style.display = 'none';
      newTagsNotice.textContent = '';
    }
  };

  const addCategoryChip = (catName: string, isNewTag = false): void => {
    const trimmed = catName.trim();
    if (!trimmed || selectedCategories.includes(trimmed)) return;
    selectedCategories.push(trimmed);

    const chip = document.createElement('span');
    chip.className = isNewTag ? 'ad-tag-chip ad-tag-chip-new' : 'ad-tag-chip';
    chip.setAttribute('data-tag', trimmed);

    if (isNewTag) {
      chip.setAttribute('title', 'New category (does not exist in App Directory yet)');
      chip.innerHTML = `<span style="font-weight:700;font-size:11px;opacity:0.9;">✦ NEW:</span> ${escapeHtml(trimmed)} <span class="ad-remove-tag" title="Remove">✕</span>`;
    } else {
      chip.innerHTML = `${escapeHtml(trimmed)} <span class="ad-remove-tag" title="Remove">✕</span>`;
    }

    chip.querySelector('.ad-remove-tag')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = selectedCategories.indexOf(trimmed);
      if (idx !== -1) selectedCategories.splice(idx, 1);
      chip.remove();
      updateNewTagsNotice();
      renderSuggestions();
    });

    if (tagInput && tagsWrapper) {
      tagsWrapper.insertBefore(chip, tagInput);
      tagInput.value = '';
    }

    updateNewTagsNotice();
  };

  const renderSuggestions = (): void => {
    if (!suggestionsPopup || !tagInput) return;

    const query = tagInput.value.trim().toLowerCase();
    const unselected = availableCategories.filter((cat) => !selectedCategories.includes(cat));
    const matches = query ? unselected.filter((cat) => cat.toLowerCase().includes(query)) : unselected;

    suggestionsPopup.innerHTML = '';
    suggestionHighlightedIndex = -1;

    if (matches.length === 0) {
      suggestionsPopup.classList.remove('ad-show');
      return;
    }

    matches.slice(0, 8).forEach((cat) => {
      const item = document.createElement('div');
      item.className = 'ad-suggestion-item';
      item.innerHTML = `
        <span class="ad-suggest-tag-name">${escapeHtml(cat)}</span>
        <span class="ad-suggest-tag-hint">Press Enter</span>
      `;

      item.addEventListener('mousedown', (e) => {
        e.preventDefault();
        addCategoryChip(cat, false);
        tagInput.value = '';
        renderSuggestions();
        tagInput.focus();
      });

      suggestionsPopup.appendChild(item);
    });

    suggestionsPopup.classList.add('ad-show');
  };

  const updateSuggestionHighlight = (items: HTMLElement[]): void => {
    items.forEach((el, idx) => {
      el.classList.toggle('is-focused', idx === suggestionHighlightedIndex);
    });
    if (suggestionHighlightedIndex >= 0 && items[suggestionHighlightedIndex]) {
      items[suggestionHighlightedIndex].scrollIntoView({ block: 'nearest' });
    }
  };

  if (tagInput) {
    tagInput.addEventListener('keydown', (e: KeyboardEvent) => {
      const items = suggestionsPopup
        ? (Array.from(suggestionsPopup.querySelectorAll('.ad-suggestion-item')) as HTMLElement[])
        : [];

      if (e.key === 'ArrowDown') {
        if (items.length > 0) {
          e.preventDefault();
          suggestionHighlightedIndex = (suggestionHighlightedIndex + 1) % items.length;
          updateSuggestionHighlight(items);
        }
      } else if (e.key === 'ArrowUp') {
        if (items.length > 0) {
          e.preventDefault();
          suggestionHighlightedIndex =
            (suggestionHighlightedIndex - 1 + items.length) % items.length;
          updateSuggestionHighlight(items);
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (suggestionHighlightedIndex >= 0 && items[suggestionHighlightedIndex]) {
          items[suggestionHighlightedIndex].dispatchEvent(new MouseEvent('mousedown'));
        } else if (tagInput.value.trim()) {
          const val = tagInput.value.trim();
          const isNew = !availableCategories.includes(val);
          addCategoryChip(val, isNew);
          tagInput.value = '';
          renderSuggestions();
        }
      } else if (e.key === 'Backspace' && !tagInput.value && selectedCategories.length > 0) {
        const removed = selectedCategories.pop();
        if (removed && tagsWrapper) {
          const chips = tagsWrapper.querySelectorAll('.ad-tag-chip');
          if (chips.length > 0) chips[chips.length - 1].remove();
        }
        updateNewTagsNotice();
        renderSuggestions();
      }
    });

    tagInput.addEventListener('input', () => {
      renderSuggestions();
    });

    tagInput.addEventListener('focus', () => {
      renderSuggestions();
    });

    tagInput.addEventListener('blur', () => {
      setTimeout(() => {
        if (suggestionsPopup) suggestionsPopup.classList.remove('ad-show');
      }, 150);
    });
  }

  // ── Duplicate Suggestion Drawer Logic ───────────────────────
  const duplicateDrawer = shadow.getElementById('ad-duplicate-drawer');
  const duplicateBannerBtn = shadow.getElementById('ad-duplicate-banner-btn');
  const duplicateCloseBtn = shadow.getElementById('ad-duplicate-close-btn');
  const duplicateDismissBtn = shadow.getElementById('ad-duplicate-dismiss-btn');

  const closeDuplicateDrawer = (): void => {
    if (duplicateDrawer) duplicateDrawer.classList.remove('ad-show');
  };

  const openDuplicateDrawer = (): void => {
    closeSettings();
    if (duplicateDrawer) duplicateDrawer.classList.add('ad-show');
  };

  if (duplicateBannerBtn) duplicateBannerBtn.addEventListener('click', openDuplicateDrawer);
  if (duplicateCloseBtn) duplicateCloseBtn.addEventListener('click', closeDuplicateDrawer);
  if (duplicateDismissBtn) duplicateDismissBtn.addEventListener('click', closeDuplicateDrawer);

  // If a duplicate match was found, automatically slide in the suggestion side drawer
  if (matchedEntry && duplicateDrawer) {
    // Slight delay so the user sees the main modal render smoothly first
    setTimeout(() => {
      // Don't auto-open if user already opened settings drawer
      if (!settingsDrawer?.classList.contains('ad-show')) {
        openDuplicateDrawer();
      }
    }, 280);
  }

  // ── Settings Drawer Logic ─────────────────────────────────
  const settingsDrawer = shadow.getElementById('ad-settings-drawer');
  const settingsToggleBtn = shadow.getElementById('ad-settings-toggle-btn');
  const settingsCloseBtn = shadow.getElementById('ad-settings-close-btn');
  const settingsCancelBtn = shadow.getElementById('ad-settings-cancel-btn');
  const settingsSaveBtn = shadow.getElementById('ad-settings-save-btn');

  const geminiKeyInput = shadow.getElementById('ad-gemini-key-input') as HTMLInputElement | null;
  const geminiModelSelect = shadow.getElementById('ad-gemini-model-select') as HTMLSelectElement | null;
  const braveKeyInput = shadow.getElementById('ad-brave-key-input') as HTMLInputElement | null;
  const autoclassifyCheck = shadow.getElementById('ad-autoclassify-check') as HTMLInputElement | null;
  const decisionFastPathCheck = shadow.getElementById('ad-decision-fastpath-check') as HTMLInputElement | null;

  let lastLoadedSettings: ExtensionSettings | null = null;

  const openSettings = (): void => {
    closeDuplicateDrawer();
    if (!settingsDrawer) return;
    chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, (s: ExtensionSettings) => {
      if (!isExtensionContextValid() || chrome.runtime.lastError) return;
      lastLoadedSettings = s;
      if (geminiKeyInput && s) geminiKeyInput.value = s.geminiApiKey || '';
      if (geminiModelSelect && s) {
        const models = (Array.isArray(s.discoveredModels) && s.discoveredModels.length > 0)
          ? s.discoveredModels
          : [
              { name: 'gemini-2.5-flash', displayName: 'Gemini 2.5 Flash' },
              { name: 'gemini-2.5-flash-lite', displayName: 'Gemini 2.5 Flash Lite' },
              { name: 'gemini-2.0-flash', displayName: 'Gemini 2.0 Flash' },
              { name: 'gemini-2.0-flash-lite', displayName: 'Gemini 2.0 Flash Lite' },
              { name: 'gemini-3.8-flash', displayName: 'Gemini 3.8 Flash' }
            ];
        geminiModelSelect.innerHTML = '';
        models.forEach((m: any) => {
          const opt = document.createElement('option');
          opt.value = m.name;
          opt.textContent = `${m.displayName || m.name} (${m.name})`;
          if (m.name === (s.geminiModel || 'gemini-2.5-flash')) {
            opt.selected = true;
          }
          geminiModelSelect.appendChild(opt);
        });
      }
      if (braveKeyInput && s) braveKeyInput.value = s.braveApiKey || '';
      if (autoclassifyCheck && s) autoclassifyCheck.checked = s.autoClassify !== false;
      if (decisionFastPathCheck && s) decisionFastPathCheck.checked = s.useDecisionFastPath !== false;
      settingsDrawer.classList.add('ad-show');
    });
  };

  const closeSettings = (): void => {
    if (settingsDrawer) settingsDrawer.classList.remove('ad-show');
  };

  if (settingsToggleBtn) settingsToggleBtn.addEventListener('click', openSettings);
  if (settingsCloseBtn) settingsCloseBtn.addEventListener('click', closeSettings);
  if (settingsCancelBtn) settingsCancelBtn.addEventListener('click', closeSettings);

  if (settingsSaveBtn) {
    settingsSaveBtn.addEventListener('click', () => {
      const newSettings: ExtensionSettings = {
        geminiApiKey: geminiKeyInput?.value.trim() || '',
        geminiModel: geminiModelSelect?.value || 'gemini-2.5-flash',
        geminiFallbackModels: lastLoadedSettings?.geminiFallbackModels || ['gemini-2.5-flash-lite'],
        discoveredModels: lastLoadedSettings?.discoveredModels,
        braveApiKey: braveKeyInput?.value.trim() || '',
        autoClassify: autoclassifyCheck?.checked ?? true,
        useDecisionFastPath: decisionFastPathCheck?.checked ?? true,
        decisionConfidenceThreshold: lastLoadedSettings?.decisionConfidenceThreshold ?? 0.75
      };

      chrome.runtime.sendMessage({ type: 'SAVE_SETTINGS', settings: newSettings }, () => {
        if (!isExtensionContextValid() || chrome.runtime.lastError) return;
        closeSettings();
        if (newSettings.geminiApiKey) {
          // If tags were empty, auto-run classification now
          if (selectedCategories.length === 0) {
            runClassification(false);
          }
        }
      });
    });
  }

  // ── AI Classification Logic ───────────────────────────────
  const classifyBadge = shadow.getElementById('ad-classify-badge');
  const reclassifyBtn = shadow.getElementById('ad-reclassify-btn');
  const reasoningCard = shadow.getElementById('ad-reasoning-card');

  const handleClassificationResult = (res: ClassificationResult): void => {
    if (!classifyBadge) return;
    if (!res || !res.success) {
      if (res?.error === 'NO_API_KEY') {
        classifyBadge.className = 'ad-classify-badge ad-badge-setup';
        classifyBadge.innerHTML = '⚙️ Setup AI';
        classifyBadge.title = 'Click to set up your free Gemini API key';
        if (reclassifyBtn) reclassifyBtn.style.display = 'none';
      } else if (res?.error === 'RATE_LIMIT_EXCEEDED') {
        classifyBadge.className = 'ad-classify-badge ad-badge-error';
        classifyBadge.innerHTML = '⚠️ Rate Limit (429)';
        classifyBadge.title = 'All configured models exceeded rate limits. Add fallback models in Settings.';
      } else if (res?.error === 'SERVICE_OVERLOADED_503') {
        classifyBadge.className = 'ad-classify-badge ad-badge-error';
        classifyBadge.innerHTML = '⚠️ Overloaded (503)';
        classifyBadge.title = 'Gemini service overloaded. Add a fallback model (e.g. 2.5 Flash Lite) in Settings.';
      } else if (res?.error === 'INVALID_API_KEY') {
        classifyBadge.className = 'ad-classify-badge ad-badge-error';
        classifyBadge.innerHTML = '⚠️ Invalid Key';
        classifyBadge.title = 'The Gemini API key provided is invalid or inactive.';
      } else {
        classifyBadge.className = 'ad-classify-badge ad-badge-error';
        classifyBadge.innerHTML = '⚠️ AI Failed';
        classifyBadge.title = res?.error || 'Classification failed';
      }
      return;
    }

    // Successful classification!
    if (reclassifyBtn) reclassifyBtn.style.display = 'inline-flex';

    const cleanModel = (res.modelUsed || '').replace(/^models\//, '');
    const hadFailover = res.auditChain && res.auditChain.some(a => a.status === 'FAILED');

    let tooltip = '';
    if (res.auditChain && res.auditChain.length > 0) {
      const chainLines = res.auditChain.map(a =>
        `• ${a.model.replace(/^models\//, '')}: ${a.status === 'SUCCESS' ? `✓ Success (${a.latencyMs}ms)` : `✗ ${a.error} (${a.latencyMs}ms)`}`
      ).join('\n');
      tooltip = `Execution Cascade:\n${chainLines}\n\n`;
    }
    if (res.reasoning) {
      tooltip += `Reasoning: ${res.reasoning}`;
    }

    if (hadFailover) {
      classifyBadge.className = 'ad-classify-badge ad-badge-fallback';
      classifyBadge.innerHTML = `🪶 AI: ${escapeHtml(cleanModel)} [Fallback]`;
      classifyBadge.title = tooltip || `Recovered via fallback model ${cleanModel} (Click to toggle reasoning)`;
    } else if (res.method === 'BRAVE_GROUNDED') {
      classifyBadge.className = 'ad-classify-badge ad-badge-brave';
      classifyBadge.innerHTML = `🔍 AI: Brave (${escapeHtml(cleanModel || 'Search')})`;
      classifyBadge.title = tooltip || 'Classified using Brave Search grounding (Click to toggle reasoning)';
    } else {
      classifyBadge.className = 'ad-classify-badge ad-badge-dom';
      classifyBadge.innerHTML = `✨ AI: ${escapeHtml(cleanModel || 'Direct DOM')}`;
      classifyBadge.title = tooltip || 'Classified directly from page text (Click to toggle reasoning)';
    }

    if (reasoningCard && res.reasoning) {
      reasoningCard.textContent = `💡 [${cleanModel || 'AI'}] ${res.reasoning}`;
    }

    // Populate all recommended and new tags
    const tagsToAdd: string[] = [];
    if (Array.isArray(res.recommendedTags)) {
      for (const t of res.recommendedTags) {
        const trimmed = String(t).trim();
        if (trimmed && !tagsToAdd.includes(trimmed)) tagsToAdd.push(trimmed);
      }
    }
    if (Array.isArray(res.newTags)) {
      for (const t of res.newTags) {
        const trimmed = String(t).trim();
        if (trimmed && !tagsToAdd.includes(trimmed)) tagsToAdd.push(trimmed);
      }
    }
    if (res.suggestedNewTag) {
      const trimmed = String(res.suggestedNewTag).trim();
      if (trimmed && trimmed.toLowerCase() !== 'null' && trimmed.toLowerCase() !== 'none' && !tagsToAdd.includes(trimmed)) {
        tagsToAdd.push(trimmed);
      }
    }

    if (tagsToAdd.length === 0) {
      classifyBadge.className = 'ad-classify-badge ad-badge-dom';
      classifyBadge.innerHTML = '✨ AI: No Tags Matched';
      classifyBadge.title = tooltip || res.reasoning || 'No existing or new categories matched this website.';
      if (reasoningCard && res.reasoning) {
        reasoningCard.textContent = `💡 ${res.reasoning}`;
        reasoningCard.classList.add('ad-show');
      }
    } else {
      for (const tag of tagsToAdd) {
        const isNew =
          !availableCategories.includes(tag) ||
          (res.newTags && res.newTags.includes(tag)) ||
          tag === res.suggestedNewTag;
        addCategoryChip(tag, isNew);
      }
    }
  };

  const runClassification = (forceSearch = false): void => {
    if (!classifyBadge) return;

    classifyBadge.className = 'ad-classify-badge ad-badge-loading';
    classifyBadge.innerHTML = `<span class="ad-spinner-dot"></span> AI initializing...`;
    classifyBadge.title = 'Starting classification workflow...';

    if (reclassifyBtn) {
      reclassifyBtn.classList.add('is-spinning');
      reclassifyBtn.style.display = 'inline-flex';
    }

    const pageContext = extractPageContext();

    try {
      // Connect to background worker port for progressive live state badging
      const port = chrome.runtime.connect({ name: 'ad-classify' });

      port.onMessage.addListener((msg) => {
        if (!isExtensionContextValid()) return;

        if (msg.type === 'PROGRESS' && msg.progress) {
          const prog: ClassificationProgressEvent = msg.progress;
          const isFallback = prog.stage === 'FALLBACK_SWITCH';
          classifyBadge.className = isFallback
            ? 'ad-classify-badge ad-badge-fallback ad-badge-loading'
            : 'ad-classify-badge ad-badge-loading';
          classifyBadge.innerHTML = `<span class="ad-spinner-dot"></span> ${escapeHtml(prog.message)}`;
          classifyBadge.title = prog.message;
          return;
        }

        if (msg.type === 'RESULT' && msg.result) {
          if (reclassifyBtn) reclassifyBtn.classList.remove('is-spinning');
          const res: ClassificationResult = msg.result;
          handleClassificationResult(res);
          try { port.disconnect(); } catch (_) {}
        }
      });

      port.onDisconnect.addListener(() => {
        if (reclassifyBtn) reclassifyBtn.classList.remove('is-spinning');
      });

      port.postMessage({
        type: 'START_CLASSIFY',
        pageContext,
        availableCategories,
        forceSearch
      });
    } catch (_) {
      // Fallback to one-shot sendMessage if port connection encounters an issue
      try {
        chrome.runtime.sendMessage(
          {
            type: 'CLASSIFY_WEBSITE',
            pageContext,
            availableCategories,
            forceSearch
          },
          (res: ClassificationResult) => {
            if (reclassifyBtn) reclassifyBtn.classList.remove('is-spinning');
            if (!isExtensionContextValid() || chrome.runtime.lastError) return;
            handleClassificationResult(res);
          }
        );
      } catch (err: any) {
        if (reclassifyBtn) reclassifyBtn.classList.remove('is-spinning');
        if (classifyBadge) {
          classifyBadge.className = 'ad-classify-badge ad-badge-error';
          classifyBadge.innerHTML = '⚠️ Error';
        }
      }
    }
  };

  if (classifyBadge) {
    classifyBadge.addEventListener('click', () => {
      if (classifyBadge.classList.contains('ad-badge-setup') || classifyBadge.classList.contains('ad-badge-error')) {
        openSettings();
      } else if (reasoningCard && reasoningCard.textContent) {
        reasoningCard.classList.toggle('ad-show');
      }
    });
  }

  if (reclassifyBtn) {
    reclassifyBtn.addEventListener('click', (e: MouseEvent) => {
      // If user holds Alt or Shift, force Brave search fallback
      const forceSearch = e.altKey || e.shiftKey;
      runClassification(forceSearch);
    });
  }

  // Check settings on open to determine whether to auto-run AI classification
  try {
    chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, (s: ExtensionSettings) => {
      if (!isExtensionContextValid() || chrome.runtime.lastError) return;
      if (s && s.geminiApiKey) {
        if (reclassifyBtn) reclassifyBtn.style.display = 'inline-flex';

        if (matchedEntry) {
          // If record already exists in database, DO NOT waste Gemini classification quota
          if (classifyBadge) {
            classifyBadge.className = 'ad-classify-badge ad-badge-duplicate';
            classifyBadge.innerHTML = 'ℹ️ Already Saved (Use ↻ to Classify)';
            classifyBadge.title = 'Page is already saved in App Directory. Auto AI tagging skipped to save quota. Click ↻ (reload button) to classify anyway.';
          }
          if (reasoningCard) {
            reasoningCard.textContent = 'ℹ️ Auto-classification skipped because this page is already in your database. Click the reload button (↻) to run AI classification anyway.';
            reasoningCard.classList.add('ad-show');
          }
        } else if (s.autoClassify !== false) {
          runClassification(false);
        } else if (classifyBadge) {
          classifyBadge.className = 'ad-classify-badge ad-badge-dom';
          classifyBadge.innerHTML = '✨ Run AI Tagging';
          classifyBadge.title = 'Click to classify categories using AI';
          classifyBadge.addEventListener('click', () => runClassification(false), { once: true });
        }
      } else if (classifyBadge) {
        classifyBadge.className = 'ad-classify-badge ad-badge-setup';
        classifyBadge.innerHTML = '⚙️ Setup AI';
        classifyBadge.title = 'Click to enter your free Gemini API key';
      }
    });
  } catch (_) {}

  // ── Save Handler ──────────────────────────────────────────
  const saveBtn = shadow.getElementById('ad-save-btn');
  const saveErrorEl = shadow.getElementById('ad-save-error');
  let isSaving = false;

  const showSaveError = (msg: string): void => {
    if (saveErrorEl) {
      saveErrorEl.textContent = msg;
      saveErrorEl.style.display = 'block';
    }
  };

  const clearSaveError = (): void => {
    if (saveErrorEl) {
      saveErrorEl.textContent = '';
      saveErrorEl.style.display = 'none';
    }
  };

  const doSave = (): void => {
    if (isSaving) return;

    clearSaveError();

    try {
      if (!isExtensionContextValid()) {
        showSaveError('The extension was reloaded. Please refresh this page to save bookmarks.');
        return;
      }
    } catch (_) {
      return;
    }

    const nameInput = shadow.getElementById('ad-name-input') as HTMLInputElement | null;
    const urlInput = shadow.getElementById('ad-url-input') as HTMLInputElement | null;
    const descInput = shadow.getElementById('ad-desc-input') as HTMLTextAreaElement | null;

    if (tagInput && tagInput.value.trim()) {
      const val = tagInput.value.trim();
      addCategoryChip(val, !availableCategories.includes(val));
    }

    const name = nameInput?.value.trim() || initialTitle;
    const url = urlInput?.value.trim() || initialUrl;
    const cleanFolderIds = [...selectedFolderIds];
    const description = descInput?.value.trim() || '';

    const newBookmark = {
      id: 'entry_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9),
      name,
      url,
      iconUrl: initialIcon,
      folderIds: cleanFolderIds,
      folderId: cleanFolderIds[0] || null,
      hiddenFromMain: cleanFolderIds.length > 0 && hiddenFromMain,
      categories: selectedCategories,
      description,
      isFavorite,
      dateAdded: new Date().toISOString(),
      visitCount: 0
    };

    isSaving = true;

    const successOverlay = shadow.getElementById('ad-success-overlay');
    const successSub = shadow.getElementById('ad-success-sub');
    const saveStartTime = Date.now();

    if (successSub) {
      successSub.textContent = 'Syncing to your local database...';
    }

    // Optimistic UI: Immediately show the checkmark overlay while awaiting background confirmation
    if (successOverlay) {
      successOverlay.classList.add('ad-show');
    }

    try {
      chrome.runtime.sendMessage({ type: 'SAVE_BOOKMARK', entry: newBookmark }, (res) => {
        try {
          if (!isExtensionContextValid()) return;

          if (chrome.runtime.lastError || !res || res.success === false) {
            if (closeTimer) {
              clearTimeout(closeTimer);
              closeTimer = null;
            }
            if (successOverlay) successOverlay.classList.remove('ad-show');
            isSaving = false;
            const errorMsg = chrome.runtime.lastError?.message || res?.error || 'Failed to save bookmark';
            showSaveError(`⚠️ ${errorMsg}`);
            return;
          }

          if (successSub) {
            if (res.direct) {
              successSub.textContent = 'Saved directly to your open App Directory tab!';
            } else if (res.queued) {
              successSub.textContent = `Queued (${res.pendingCount || 1} pending) — will sync when App Directory opens.`;
            }
          }

          const elapsed = Date.now() - saveStartTime;
          const remainingDelay = Math.max(0, 750 - elapsed);
          closeTimer = setTimeout(() => {
            closeModal();
          }, remainingDelay);
        } catch (_) {}
      });
    } catch (err: any) {
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
      if (successOverlay) successOverlay.classList.remove('ad-show');
      isSaving = false;
      showSaveError(`⚠️ ${err?.message || 'Failed to send save request'}`);
    }
  };

  if (saveBtn) saveBtn.addEventListener('click', doSave);

  // Global keys within modal - captured at window level for reliable Ctrl+Enter & Escape
  keyHandler = (e: KeyboardEvent): void => {
    const isCtrlEnter =
      (e.ctrlKey || e.metaKey) &&
      (e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter');

    if (isCtrlEnter) {
      e.preventDefault();
      e.stopPropagation();
      doSave();
      return;
    }

    if (e.key === 'Escape' || e.code === 'Escape') {
      const popup = shadow.getElementById('ad-suggestions-popup');
      if (popup && popup.classList.contains('ad-show')) {
        e.preventDefault();
        e.stopPropagation();
        popup.classList.remove('ad-show');
        return;
      }
      if (settingsDrawer && settingsDrawer.classList.contains('ad-show')) {
        e.preventDefault();
        e.stopPropagation();
        closeSettings();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      closeModal();
    }
  };

  window.addEventListener('keydown', keyHandler, true);
}

function escapeHtml(str: string): string {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Listen for messages from background script
const onRuntimeMessage = (
  message: any,
  _sender: chrome.runtime.MessageSender,
  sendResponse: (response?: any) => void
): boolean | void => {
  try {
    if (!isExtensionContextValid()) return;
    if (message && message.type === 'TOGGLE_INJECTED_MODAL') {
      toggleModal();
      sendResponse({ success: true });
    } else if (message && message.type === 'TOGGLE_PALETTE_MODAL') {
      togglePaletteModal();
      sendResponse({ success: true });
    }
  } catch (_) {}
};

// Register global cleanup handler
(window as any).__APP_DIRECTORY_CLEANUP__ = () => {
  try {
    window.removeEventListener('keydown', handlePageShortcut, true);
    if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
      chrome.runtime.onMessage.removeListener(onRuntimeMessage);
    }
    document.querySelectorAll('#app-directory-modal-host').forEach((node) => node.remove());
    document.querySelectorAll('#app-directory-palette-host').forEach((node) => node.remove());
  } catch (_) {}
};

// Page-level keyboard shortcut listeners for Alt+K (Palette) and Alt+A / Alt+S / Alt+B / Alt+D (Add Modal)
function handlePageShortcut(e: KeyboardEvent): void {
  if (!isExtensionContextValid()) {
    if (typeof (window as any).__APP_DIRECTORY_CLEANUP__ === 'function') {
      (window as any).__APP_DIRECTORY_CLEANUP__();
    }
    return;
  }

  // Only handle Alt combinations without Ctrl / Meta (leaves Ctrl+K / Cmd+K free for website-native search modals)
  if (!e.altKey || e.ctrlKey || e.metaKey) return;

  // Alt+K: Toggle Command Palette for Saved Website Directory
  const isK = e.code === 'KeyK' || e.key === 'k' || e.key === 'K';
  if (isK) {
    e.preventDefault();
    e.stopPropagation();
    togglePaletteModal();
    return;
  }

  const isA = e.code === 'KeyA' || e.key === 'a' || e.key === 'A';
  const isS = e.code === 'KeyS' || e.key === 's' || e.key === 'S';
  const isB = e.code === 'KeyB' || e.key === 'b' || e.key === 'B';
  const isD = e.code === 'KeyD' || e.key === 'd' || e.key === 'D';

  if (isA || isS || isB || isD) {
    e.preventDefault();
    e.stopPropagation();
    toggleModal();
  }
}

// Attach only to window (capture phase) to prevent double-firing across window and document
window.addEventListener('keydown', handlePageShortcut, true);

try {
  if (isExtensionContextValid() && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener(onRuntimeMessage);
  }
} catch (_) {}
