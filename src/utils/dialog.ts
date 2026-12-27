/**
 * Shared LIFO Modal Dialog Controller (WCAG 2.2 SC 2.1.1, 2.1.2, 2.4.3, 4.1.2).
 * Manages background inertness, nested modal stacking, initial focus, Tab/Shift+Tab
 * trapping, centralized Escape dismissal, body scroll locking, and focus restoration.
 */

export interface OpenDialogOptions {
  backdropEl: HTMLElement;
  dialogEl: HTMLElement;
  initialFocus?: HTMLElement | null | (() => HTMLElement | null);
  onRequestClose?: () => void;
  dismissible?: boolean;
  restoreFocusTarget?: HTMLElement | null;
}

interface DialogStackEntry {
  backdropEl: HTMLElement;
  dialogEl: HTMLElement;
  triggerEl: HTMLElement | null;
  onRequestClose?: () => void;
  dismissible: boolean;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(',');

const SHELL_CONTAINER_IDS = ['topNavWrapper', 'appLayout'];

function isElementVisible(el: HTMLElement): boolean {
  if (el.hasAttribute('hidden') || el.closest('[hidden]') || el.closest('[inert]')) return false;
  if (el.style && el.style.display === 'none') return false;
  if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
    const cs = window.getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
  }
  if (typeof el.getClientRects === 'function') {
    const rects = el.getClientRects();
    // In headless/mock DOMs getClientRects may be empty even when visible; only check in real layout engines
    if (rects && typeof rects.length === 'number' && rects.length === 0 && typeof el.offsetParent !== 'undefined' && el.offsetParent === null) {
      return false;
    }
  }
  return true;
}

export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const candidates = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return candidates.filter(el => !el.hasAttribute('disabled') && el.getAttribute('tabindex') !== '-1' && isElementVisible(el));
}

function setBackgroundInert(inert: boolean): void {
  for (const id of SHELL_CONTAINER_IDS) {
    const el = typeof document !== 'undefined' ? document.getElementById(id) : null;
    if (!el) continue;
    if (inert) {
      el.setAttribute('inert', '');
      el.setAttribute('aria-hidden', 'true');
    } else {
      el.removeAttribute('inert');
      el.removeAttribute('aria-hidden');
    }
  }
}

export class ModalDialogController {
  private stack: DialogStackEntry[] = [];
  private listenersBound = false;

  private ensureListeners(): void {
    if (this.listenersBound || typeof document === 'undefined') return;
    this.listenersBound = true;
    document.addEventListener('keydown', this.handleKeyDown, true);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.stack.length === 0) return;
    const top = this.stack[this.stack.length - 1];

    if (e.key === 'Escape') {
      // Allow nested popups/dropdowns (e.g., category autocomplete) to handle Escape first via defaultPrevented
      if (e.defaultPrevented) return;
      if (!top.dismissible) {
        e.preventDefault();
        return;
      }
      if (top.onRequestClose) {
        e.preventDefault();
        e.stopPropagation();
        top.onRequestClose();
      }
      return;
    }

    if (e.key === 'Tab') {
      const focusable = getFocusableElements(top.dialogEl);
      if (focusable.length === 0) {
        e.preventDefault();
        if (!top.dialogEl.hasAttribute('tabindex')) {
          top.dialogEl.setAttribute('tabindex', '-1');
        }
        top.dialogEl.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement as HTMLElement | null;
      const isInside = active ? top.dialogEl.contains(active) : false;

      if (e.shiftKey) {
        if (!isInside || active === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (!isInside || active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
  };

  open(options: OpenDialogOptions): void {
    this.ensureListeners();
    const { backdropEl, dialogEl, initialFocus, onRequestClose, dismissible = true, restoreFocusTarget } = options;

    const existingIdx = this.stack.findIndex(item => item.backdropEl === backdropEl);
    if (existingIdx !== -1) {
      this.stack.splice(existingIdx, 1);
    }

    const activeEl =
      typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const triggerEl = restoreFocusTarget !== undefined ? restoreFocusTarget : activeEl;

    // Mark any lower stacked dialog inert
    if (this.stack.length > 0) {
      const lower = this.stack[this.stack.length - 1];
      lower.backdropEl.setAttribute('inert', '');
      lower.backdropEl.setAttribute('aria-hidden', 'true');
    } else {
      setBackgroundInert(true);
    }

    backdropEl.removeAttribute('inert');
    backdropEl.removeAttribute('aria-hidden');

    this.stack.push({
      backdropEl,
      dialogEl,
      triggerEl,
      onRequestClose,
      dismissible
    });

    if (typeof document !== 'undefined' && document.body) {
      document.body.style.overflow = 'hidden';
    }

    const resolveTarget = (): HTMLElement | null => {
      if (typeof initialFocus === 'function') return initialFocus();
      if (initialFocus) return initialFocus;
      const focusables = getFocusableElements(dialogEl);
      return focusables[0] || dialogEl;
    };

    const focusNow = () => {
      // Only focus if this entry is still on top
      if (this.stack[this.stack.length - 1]?.backdropEl !== backdropEl) return;
      const target = resolveTarget();
      if (target === dialogEl && !dialogEl.hasAttribute('tabindex')) {
        dialogEl.setAttribute('tabindex', '-1');
      }
      if (target && typeof target.focus === 'function') {
        target.focus();
      }
    };

    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(() => focusNow());
    } else {
      focusNow();
    }
  }

  close(backdropEl: HTMLElement): void {
    const idx = this.stack.findIndex(item => item.backdropEl === backdropEl);
    if (idx === -1) return;
    const wasTop = idx === this.stack.length - 1;
    const [removed] = this.stack.splice(idx, 1);

    if (this.stack.length > 0) {
      const nextTop = this.stack[this.stack.length - 1];
      nextTop.backdropEl.removeAttribute('inert');
      nextTop.backdropEl.removeAttribute('aria-hidden');
    } else {
      setBackgroundInert(false);
      if (typeof document !== 'undefined' && document.body) {
        document.body.style.overflow = '';
      }
    }

    if (wasTop && typeof document !== 'undefined') {
      const target = removed.triggerEl;
      if (target && target.isConnected && isElementVisible(target)) {
        target.focus();
      } else {
        const fallback =
          document.getElementById('mainContent') ||
          document.getElementById('headerLogo') ||
          document.getElementById('grid');
        fallback?.focus();
      }
    }
  }

  isOpen(backdropEl?: HTMLElement): boolean {
    if (!backdropEl) return this.stack.length > 0;
    return this.stack.some(item => item.backdropEl === backdropEl);
  }

  getTopDialog(): HTMLElement | null {
    return this.stack.length > 0 ? this.stack[this.stack.length - 1].dialogEl : null;
  }

  getStackDepth(): number {
    return this.stack.length;
  }
}

export const modalDialogController = new ModalDialogController();
