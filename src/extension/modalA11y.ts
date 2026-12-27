/**
 * Shared accessibility controller for closed-Shadow-DOM extension modals
 * (WCAG 2.2 SC 2.1.1, 2.4.3, 4.1.2).
 */

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(',');

export function getShadowFocusableElements(root: ShadowRoot | HTMLElement): HTMLElement[] {
  const candidates = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return candidates.filter((el) => {
    if (el.hasAttribute('disabled')) return false;
    if (el.getAttribute('tabindex') === '-1') return false;
    if (el.hasAttribute('hidden') || el.closest('[hidden]') || el.closest('[inert]')) return false;
    if (el.style && el.style.display === 'none') return false;
    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      const cs = window.getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    }
    return true;
  });
}

export interface ShadowDialogController {
  trapTab: (e: KeyboardEvent) => boolean;
  restoreFocus: () => void;
  focusInitial: (preferred?: HTMLElement | null) => void;
}

export function createShadowDialogController(
  shadow: ShadowRoot,
  dialogEl: HTMLElement,
  labelOptions: { labelledBy?: string; label?: string }
): ShadowDialogController {
  const previousFocus =
    typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;

  dialogEl.setAttribute('role', 'dialog');
  dialogEl.setAttribute('aria-modal', 'true');
  if (labelOptions.labelledBy) {
    dialogEl.setAttribute('aria-labelledby', labelOptions.labelledBy);
  } else if (labelOptions.label) {
    dialogEl.setAttribute('aria-label', labelOptions.label);
  }

  return {
    trapTab(e: KeyboardEvent): boolean {
      if (e.key !== 'Tab') return false;
      const focusable = getShadowFocusableElements(dialogEl);
      if (focusable.length === 0) {
        e.preventDefault();
        if (!dialogEl.hasAttribute('tabindex')) {
          dialogEl.setAttribute('tabindex', '-1');
        }
        dialogEl.focus();
        return true;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = shadow.activeElement as HTMLElement | null;
      const isInside = active ? dialogEl.contains(active) : false;

      if (e.shiftKey) {
        if (!isInside || active === first) {
          e.preventDefault();
          last.focus();
          return true;
        }
      } else {
        if (!isInside || active === last) {
          e.preventDefault();
          first.focus();
          return true;
        }
      }
      return false;
    },
    focusInitial(preferred?: HTMLElement | null): void {
      const target = preferred || getShadowFocusableElements(dialogEl)[0] || dialogEl;
      if (target === dialogEl && !dialogEl.hasAttribute('tabindex')) {
        dialogEl.setAttribute('tabindex', '-1');
      }
      if (target && typeof target.focus === 'function') {
        target.focus();
      }
    },
    restoreFocus(): void {
      try {
        if (previousFocus && previousFocus.isConnected && typeof previousFocus.focus === 'function') {
          previousFocus.focus();
        }
      } catch {
        // Host page may have detached or hidden the previous element
      }
    }
  };
}

export function setDrawerOpen(
  drawerEl: HTMLElement | null,
  isOpen: boolean,
  focusTarget?: HTMLElement | null
): void {
  if (!drawerEl) return;
  if (isOpen) {
    drawerEl.classList.add('ad-show');
    drawerEl.removeAttribute('inert');
    drawerEl.removeAttribute('aria-hidden');
    if (focusTarget && typeof focusTarget.focus === 'function') {
      focusTarget.focus();
    }
  } else {
    drawerEl.classList.remove('ad-show');
    drawerEl.setAttribute('inert', '');
    drawerEl.setAttribute('aria-hidden', 'true');
  }
}

export function syncComboboxAria(
  inputEl: HTMLElement | null,
  listboxEl: HTMLElement | null,
  isExpanded: boolean,
  activeOptionEl: HTMLElement | null = null
): void {
  if (!inputEl || !listboxEl) return;
  inputEl.setAttribute('role', 'combobox');
  inputEl.setAttribute('aria-autocomplete', 'list');
  inputEl.setAttribute('aria-expanded', String(isExpanded));
  if (listboxEl.id) {
    inputEl.setAttribute('aria-controls', listboxEl.id);
  }
  listboxEl.setAttribute('role', 'listbox');

  if (isExpanded && activeOptionEl && activeOptionEl.id) {
    inputEl.setAttribute('aria-activedescendant', activeOptionEl.id);
  } else {
    inputEl.removeAttribute('aria-activedescendant');
  }
}
