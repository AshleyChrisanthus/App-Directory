/**
 * Shared accessible form validation helper (WCAG 2.2 SC 3.3.1, 3.3.3 / ARIA1, ARIA19, ARIA21).
 * Manages persistent inline .form-error-text messages, aria-invalid, non-destructive
 * aria-describedby merging, automatic clearing on input, and first-invalid focus.
 */

const boundClearListeners = new WeakSet<HTMLElement>();

function getErrorElementId(field: HTMLElement): string {
  return field.id ? `${field.id}-error` : 'form-field-error';
}

function addDescribedById(field: HTMLElement, errorId: string): void {
  const existing = (field.getAttribute('aria-describedby') || '')
    .split(/\s+/)
    .map(s => s.trim())
    .filter(Boolean);
  if (!existing.includes(errorId)) {
    existing.push(errorId);
    field.setAttribute('aria-describedby', existing.join(' '));
  }
}

function removeDescribedById(field: HTMLElement, errorId: string): void {
  const existing = (field.getAttribute('aria-describedby') || '')
    .split(/\s+/)
    .map(s => s.trim())
    .filter(Boolean);
  const next = existing.filter(id => id !== errorId);
  if (next.length > 0) {
    field.setAttribute('aria-describedby', next.join(' '));
  } else {
    field.removeAttribute('aria-describedby');
  }
}

function findErrorContainer(field: HTMLElement): HTMLElement | null {
  const parent = field.parentElement;
  if (!parent) return null;
  // Place inline error directly under the input group wrapper when inside .url-input-group or flex input row
  if (parent.classList && (parent.classList.contains('url-input-group') || parent.classList.contains('sync-input-row'))) {
    return parent.parentElement || parent;
  }
  return parent;
}

export function setFieldError(field: HTMLElement | null, message: string): void {
  if (!field || typeof document === 'undefined') return;
  const errorId = getErrorElementId(field);

  field.classList.add('error');
  field.setAttribute('aria-invalid', 'true');
  addDescribedById(field, errorId);

  const container = findErrorContainer(field);
  let errorEl = document.getElementById(errorId);
  if (!errorEl) {
    errorEl = document.createElement('p');
    errorEl.id = errorId;
    errorEl.className = 'form-error-text';
    if (container) {
      container.appendChild(errorEl);
    } else if (field.parentNode) {
      field.parentNode.insertBefore(errorEl, field.nextSibling);
    }
  }
  errorEl.textContent = message;
  errorEl.style.display = 'block';

  if (!boundClearListeners.has(field)) {
    boundClearListeners.add(field);
    field.addEventListener('input', () => {
      if (field.getAttribute('aria-invalid') === 'true') {
        clearFieldError(field);
      }
    });
  }
}

export function clearFieldError(field: HTMLElement | null): void {
  if (!field || typeof document === 'undefined') return;
  const errorId = getErrorElementId(field);

  field.classList.remove('error');
  field.removeAttribute('aria-invalid');
  removeDescribedById(field, errorId);

  const errorEl = document.getElementById(errorId);
  if (errorEl) {
    errorEl.textContent = '';
    errorEl.style.display = 'none';
  }
}

export function clearFormErrors(container: HTMLElement | null): void {
  if (!container) return;
  container.querySelectorAll<HTMLElement>('.error, [aria-invalid="true"]').forEach(el => {
    clearFieldError(el);
  });
  container.querySelectorAll<HTMLElement>('.form-error-text').forEach(el => {
    el.textContent = '';
    el.style.display = 'none';
  });
}

export function focusFirstInvalid(container: HTMLElement | null): HTMLElement | null {
  if (!container) return null;
  const first = container.querySelector<HTMLElement>('[aria-invalid="true"], .error');
  if (first && typeof first.focus === 'function') {
    first.focus();
  }
  return first;
}
