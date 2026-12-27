/**
 * Shared WAI-ARIA widget behavior helpers (WCAG 2.2 SC 2.1.1, SC 4.1.2).
 * Provides consistent tablist, combobox/listbox, and disclosure menu wiring.
 */

export interface InitTabListOptions {
  tablistEl: HTMLElement;
  tabSelector: string;
  getPanelForTab: (tab: HTMLElement) => HTMLElement | null;
  onSelect?: (tab: HTMLElement) => void;
}

const boundTabLists = new WeakSet<HTMLElement>();

export function syncTabListState(options: InitTabListOptions): void {
  const { tablistEl, tabSelector, getPanelForTab } = options;
  const tabs = Array.from(tablistEl.querySelectorAll<HTMLElement>(tabSelector));
  if (tabs.length === 0) return;

  let activeTab = tabs.find(t => t.classList.contains('active') || t.classList.contains('is-active'));
  if (!activeTab) activeTab = tabs[0];

  for (const tab of tabs) {
    const isSelected = tab === activeTab;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', String(isSelected));
    tab.setAttribute('tabindex', isSelected ? '0' : '-1');

    const panel = getPanelForTab(tab);
    if (panel) {
      if (panel.id) tab.setAttribute('aria-controls', panel.id);
      panel.setAttribute('role', 'tabpanel');
      if (tab.id) panel.setAttribute('aria-labelledby', tab.id);
      if (isSelected) {
        panel.removeAttribute('hidden');
      } else {
        panel.setAttribute('hidden', '');
      }
    }
  }
}

export function initTabList(options: InitTabListOptions): void {
  const { tablistEl, tabSelector, onSelect } = options;
  tablistEl.setAttribute('role', 'tablist');
  syncTabListState(options);

  if (boundTabLists.has(tablistEl)) return;
  boundTabLists.add(tablistEl);

  tablistEl.addEventListener('keydown', (e: KeyboardEvent) => {
    const tabs = Array.from(tablistEl.querySelectorAll<HTMLElement>(tabSelector));
    if (tabs.length === 0) return;
    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(tabSelector);
    if (!target) return;
    const idx = tabs.indexOf(target);
    if (idx === -1) return;

    let nextIdx = -1;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = tabs.length - 1;
    else return;

    e.preventDefault();
    const nextTab = tabs[nextIdx];
    nextTab.focus();
    if (onSelect) {
      onSelect(nextTab);
    } else {
      nextTab.click();
    }
    syncTabListState(options);
  });
}

export interface ComboboxListboxController {
  setExpanded: (expanded: boolean) => void;
  setActiveOption: (optionEl: HTMLElement | null, allOptions?: HTMLElement[]) => void;
}

export function initComboboxListbox(
  inputEl: HTMLElement,
  listboxEl: HTMLElement
): ComboboxListboxController {
  inputEl.setAttribute('role', 'combobox');
  inputEl.setAttribute('aria-autocomplete', 'list');
  inputEl.setAttribute('aria-expanded', 'false');
  if (listboxEl.id) {
    inputEl.setAttribute('aria-controls', listboxEl.id);
  }
  listboxEl.setAttribute('role', 'listbox');

  return {
    setExpanded(expanded: boolean) {
      inputEl.setAttribute('aria-expanded', String(expanded));
      if (!expanded && typeof inputEl.removeAttribute === 'function') {
        inputEl.removeAttribute('aria-activedescendant');
      }
    },
    setActiveOption(optionEl: HTMLElement | null, allOptions?: HTMLElement[]) {
      if (allOptions) {
        for (const opt of allOptions) {
          opt.setAttribute('aria-selected', opt === optionEl ? 'true' : 'false');
        }
      }
      if (optionEl && optionEl.id) {
        optionEl.setAttribute('aria-selected', 'true');
        inputEl.setAttribute('aria-activedescendant', optionEl.id);
      } else if (typeof inputEl.removeAttribute === 'function') {
        inputEl.removeAttribute('aria-activedescendant');
      }
    }
  };
}

export interface DisclosureMenuOptions {
  triggerEl: HTMLElement;
  menuEl: HTMLElement;
  isOpen: () => boolean;
  setOpen: (open: boolean) => void;
}

const boundDisclosures = new WeakSet<HTMLElement>();

export function initDisclosureMenu(options: DisclosureMenuOptions): { sync: () => void } {
  const { triggerEl, menuEl, isOpen, setOpen } = options;

  if (menuEl.id) {
    triggerEl.setAttribute('aria-controls', menuEl.id);
  }
  triggerEl.setAttribute('aria-expanded', String(isOpen()));

  const sync = () => {
    triggerEl.setAttribute('aria-expanded', String(isOpen()));
  };

  if (!boundDisclosures.has(triggerEl)) {
    boundDisclosures.add(triggerEl);
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen()) {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        sync();
        triggerEl.focus();
      }
    };
    menuEl.addEventListener('keydown', onEscape);
    triggerEl.addEventListener('keydown', onEscape);
  }

  return { sync };
}
