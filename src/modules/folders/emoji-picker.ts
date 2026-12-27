import { EMOJI_CATEGORIES } from '../../utils/emoji-library';
import { createIconButton, escapeHtml } from '../../utils/dom';
import { initTabList, syncTabListState } from '../../utils/ariaWidgets';

const EMOJI_NAME_MAP = new Map<string, string>();
for (const cat of EMOJI_CATEGORIES) {
  for (const item of cat.emojis) {
    if (!EMOJI_NAME_MAP.has(item.e)) {
      const label = item.k.split(/\s+/).slice(0, 3).join(' ');
      EMOJI_NAME_MAP.set(item.e, label || item.e);
    }
  }
}

function getEmojiLabel(emoji: string, fallbackKeywords?: string): string {
  if (fallbackKeywords) {
    return fallbackKeywords.split(/\s+/).slice(0, 3).join(' ') || emoji;
  }
  return EMOJI_NAME_MAP.get(emoji) || `Emoji ${emoji}`;
}

const DEFAULT_RECENT_EMOJIS = ['📁', '💼', '🏠', '🔬', '🛠️', '🎨', '⚡', '📚'];
export let activeEmojiCategoryId = 'all';

export function getRecentEmojis(): string[] {
  try {
    const stored = localStorage.getItem('appDirectory_recentEmojis');
    if (stored) {
      const arr = JSON.parse(stored);
      if (Array.isArray(arr) && arr.length > 0) return arr;
    }
  } catch {}
  return DEFAULT_RECENT_EMOJIS;
}

export function saveRecentEmoji(emoji: string): void {
  if (!emoji) return;
  let list = getRecentEmojis();
  list = [emoji, ...list.filter(e => e !== emoji)].slice(0, 16);
  try {
    localStorage.setItem('appDirectory_recentEmojis', JSON.stringify(list));
  } catch {}
  renderFolderEmojiQuickRow();
}

export function selectFolderEmoji(emoji: string): void {
  if (!emoji) return;
  const folderIconInput = document.getElementById('folderIconInput') as HTMLInputElement | null;
  const folderIconDisplay = document.getElementById('folderIconDisplay');
  if (folderIconInput) folderIconInput.value = emoji;
  if (folderIconDisplay) folderIconDisplay.textContent = emoji;
  saveRecentEmoji(emoji);
  closeEmojiPicker();
}

export function renderFolderEmojiQuickRow(): void {
  const folderEmojiQuickRow = document.getElementById('folderEmojiQuickRow');
  if (!folderEmojiQuickRow) return;
  folderEmojiQuickRow.innerHTML = '';
  const recents = getRecentEmojis().slice(0, 6);

  recents.forEach(em => {
    const label = `Select ${getEmojiLabel(em)}`;
    const btn = createIconButton({
      className: 'emoji-quick-chip',
      ariaLabel: label,
      title: label,
      iconHtml: escapeHtml(em)
    });
    btn.addEventListener('click', () => selectFolderEmoji(em));
    folderEmojiQuickRow.appendChild(btn);
  });

  const moreBtn = document.createElement('button');
  moreBtn.type = 'button';
  moreBtn.className = 'emoji-more-btn';
  moreBtn.innerHTML = '<span>😀 More</span>';
  moreBtn.title = 'Browse all categorized emojis';
  moreBtn.addEventListener('click', e => {
    e.stopPropagation();
    toggleEmojiPicker();
  });
  folderEmojiQuickRow.appendChild(moreBtn);
}

export function updateActiveCategoryTab(): void {
  const emojiCategoryTabs = document.getElementById('emojiCategoryTabs');
  const emojiGridContainer = document.getElementById('emojiGridContainer');
  if (!emojiCategoryTabs) return;
  const tabs = emojiCategoryTabs.querySelectorAll('.emoji-category-tab');
  tabs.forEach(t => {
    if (t.getAttribute('data-cat') === activeEmojiCategoryId) {
      t.classList.add('is-active');
    } else {
      t.classList.remove('is-active');
    }
  });
  if (emojiGridContainer) {
    syncTabListState({
      tablistEl: emojiCategoryTabs,
      tabSelector: '.emoji-category-tab',
      getPanelForTab: () => emojiGridContainer
    });
  }
}

export function renderEmojiCategoryTabs(): void {
  const emojiCategoryTabs = document.getElementById('emojiCategoryTabs');
  const emojiSearchInput = document.getElementById('emojiSearchInput') as HTMLInputElement | null;
  const emojiGridContainer = document.getElementById('emojiGridContainer');
  if (!emojiCategoryTabs) return;

  if (emojiCategoryTabs.children.length === 0) {
    const allTab = createIconButton({
      className: 'emoji-category-tab is-active',
      ariaLabel: 'All Emojis',
      title: 'All Emojis',
      iconHtml: '🌟',
      attrs: { 'data-cat': 'all', id: 'emojiTab-all' }
    });
    allTab.addEventListener('click', e => {
      e.stopPropagation();
      activeEmojiCategoryId = 'all';
      updateActiveCategoryTab();
      renderEmojiGrid('all', emojiSearchInput ? emojiSearchInput.value : '');
    });
    emojiCategoryTabs.appendChild(allTab);

    const recentTab = createIconButton({
      className: 'emoji-category-tab',
      ariaLabel: 'Recent Emojis',
      title: 'Recent Emojis',
      iconHtml: '🕒',
      attrs: { 'data-cat': 'recent', id: 'emojiTab-recent' }
    });
    recentTab.addEventListener('click', e => {
      e.stopPropagation();
      activeEmojiCategoryId = 'recent';
      updateActiveCategoryTab();
      renderEmojiGrid('recent', emojiSearchInput ? emojiSearchInput.value : '');
    });
    emojiCategoryTabs.appendChild(recentTab);

    EMOJI_CATEGORIES.forEach(cat => {
      const tab = createIconButton({
        className: 'emoji-category-tab',
        ariaLabel: cat.name,
        title: cat.name,
        iconHtml: escapeHtml(cat.icon),
        attrs: { 'data-cat': cat.id, id: `emojiTab-${cat.id}` }
      });
      tab.addEventListener('click', e => {
        e.stopPropagation();
        activeEmojiCategoryId = cat.id;
        updateActiveCategoryTab();
        renderEmojiGrid(cat.id, emojiSearchInput ? emojiSearchInput.value : '');
      });
      emojiCategoryTabs.appendChild(tab);
    });

    if (emojiGridContainer) {
      initTabList({
        tablistEl: emojiCategoryTabs,
        tabSelector: '.emoji-category-tab',
        getPanelForTab: () => emojiGridContainer
      });
    }
  }

  updateActiveCategoryTab();
}

export function renderEmojiGrid(categoryId = 'all', searchQuery = '') {
  const emojiGridContainer = document.getElementById('emojiGridContainer');
  if (!emojiGridContainer) return;
  emojiGridContainer.innerHTML = '';
  const q = searchQuery.trim().toLowerCase();

  if (q) {
    const matches: { e: string; k: string }[] = [];
    const seen = new Set<string>();

    EMOJI_CATEGORIES.forEach(cat => {
      cat.emojis.forEach(item => {
        if (!seen.has(item.e) && (item.e.includes(q) || item.k.toLowerCase().includes(q))) {
          seen.add(item.e);
          matches.push(item);
        }
      });
    });

    if (matches.length === 0) {
      emojiGridContainer.innerHTML = `<div class="emoji-no-results">No emojis found matching "<strong>${escapeHtml(
        searchQuery
      )}</strong>"</div>`;
      return;
    }

    const sec = document.createElement('div');
    sec.className = 'emoji-category-section';
    sec.innerHTML = `<div class="emoji-category-title">Search Results (${matches.length})</div>`;
    const grid = document.createElement('div');
    grid.className = 'emoji-grid';

    matches.forEach(item => {
      const label = getEmojiLabel(item.e, item.k);
      const btn = createIconButton({
        className: 'emoji-item-btn',
        ariaLabel: `Select ${label}`,
        title: item.k,
        iconHtml: escapeHtml(item.e)
      });
      btn.addEventListener('click', () => selectFolderEmoji(item.e));
      grid.appendChild(btn);
    });

    sec.appendChild(grid);
    emojiGridContainer.appendChild(sec);
    return;
  }

  if (categoryId === 'recent') {
    const recents = getRecentEmojis();
    const sec = document.createElement('div');
    sec.className = 'emoji-category-section';
    sec.innerHTML = `<div class="emoji-category-title">🕒 Recently Used</div>`;
    const grid = document.createElement('div');
    grid.className = 'emoji-grid';

    recents.forEach(em => {
      const label = getEmojiLabel(em);
      const btn = createIconButton({
        className: 'emoji-item-btn',
        ariaLabel: `Select ${label}`,
        title: label,
        iconHtml: escapeHtml(em)
      });
      btn.addEventListener('click', () => selectFolderEmoji(em));
      grid.appendChild(btn);
    });

    sec.appendChild(grid);
    emojiGridContainer.appendChild(sec);
    return;
  }

  const categoriesToRender =
    categoryId === 'all' ? EMOJI_CATEGORIES : EMOJI_CATEGORIES.filter(c => c.id === categoryId);

  if (categoryId === 'all') {
    const recents = getRecentEmojis();
    if (recents.length > 0) {
      const recSec = document.createElement('div');
      recSec.className = 'emoji-category-section';
      recSec.innerHTML = `<div class="emoji-category-title">🕒 Recent</div>`;
      const recGrid = document.createElement('div');
      recGrid.className = 'emoji-grid';
      recents.slice(0, 16).forEach(em => {
        const label = getEmojiLabel(em);
        const btn = createIconButton({
          className: 'emoji-item-btn',
          ariaLabel: `Select ${label}`,
          title: label,
          iconHtml: escapeHtml(em)
        });
        btn.addEventListener('click', () => selectFolderEmoji(em));
        recGrid.appendChild(btn);
      });
      recSec.appendChild(recGrid);
      emojiGridContainer.appendChild(recSec);
    }
  }

  categoriesToRender.forEach(cat => {
    const sec = document.createElement('div');
    sec.className = 'emoji-category-section';
    sec.innerHTML = `<div class="emoji-category-title">${cat.icon} ${cat.name}</div>`;
    const grid = document.createElement('div');
    grid.className = 'emoji-grid';

    cat.emojis.forEach(item => {
      const label = getEmojiLabel(item.e, item.k);
      const btn = createIconButton({
        className: 'emoji-item-btn',
        ariaLabel: `Select ${label}`,
        title: item.k,
        iconHtml: escapeHtml(item.e)
      });
      btn.addEventListener('click', () => selectFolderEmoji(item.e));
      grid.appendChild(btn);
    });

    sec.appendChild(grid);
    emojiGridContainer.appendChild(sec);
  });
}

export function openEmojiPicker(): void {
  const emojiPickerPopover = document.getElementById('emojiPickerPopover');
  const emojiSearchInput = document.getElementById('emojiSearchInput') as HTMLInputElement | null;
  const emojiSearchClear = document.getElementById('emojiSearchClear');
  const osShortcutKey = document.getElementById('osShortcutKey');

  if (!emojiPickerPopover) return;
  activeEmojiCategoryId = 'all';
  if (emojiSearchInput) emojiSearchInput.value = '';
  if (emojiSearchClear) emojiSearchClear.style.display = 'none';

  renderEmojiCategoryTabs();
  renderEmojiGrid('all', '');
  emojiPickerPopover.style.display = 'flex';

  if (osShortcutKey) {
    const isMac = typeof navigator !== 'undefined' && /Mac/i.test(navigator.platform || '');
    osShortcutKey.textContent = isMac ? 'Cmd + Ctrl + Space' : 'Win + .';
  }

  setTimeout(() => {
    if (emojiSearchInput) emojiSearchInput.focus();
  }, 60);
}

export function closeEmojiPicker(): void {
  const emojiPickerPopover = document.getElementById('emojiPickerPopover');
  if (emojiPickerPopover) {
    emojiPickerPopover.style.display = 'none';
  }
}

export function toggleEmojiPicker(): void {
  const emojiPickerPopover = document.getElementById('emojiPickerPopover');
  if (!emojiPickerPopover) return;
  if (emojiPickerPopover.style.display === 'none' || !emojiPickerPopover.style.display) {
    openEmojiPicker();
  } else {
    closeEmojiPicker();
  }
}
