# Bug: Inline `onerror` Handlers in Extension Injected UI Violate Host-Page CSP (Issue #77)

## 📌 Summary
Opening the injected `Alt+K` Command Palette or `Alt+A` / `Alt+S` Add-to-App-Directory modal on strict-CSP websites (such as `https://gemini.google.com/app`, Vercel, or Stripe-enabled pages) logs `Executing inline event handler violates the following Content Security Policy directive 'script-src ...'` errors in `chrome://extensions/?errors=...`.

---

## 🔍 Root Cause
Both injected Shadow DOM views inserted `<img ... onerror="...">` inline event handler attributes via `innerHTML`:
- `src/extension/paletteModal.ts` (`selectBookmarkForAction` and `renderResults`)
- `src/extension/content.ts` (`.ad-icon-preview-box img` and `.ad-duplicate-card-icon img`)

Even inside a Shadow DOM created by a content script, inline `on*` attributes in HTML strings are evaluated in the host document's execution context and blocked by the host page's `script-src` Content Security Policy.

---

## 🛠️ Fix
1. Remove all inline `onerror="..."` attributes from HTML template strings in `src/extension/paletteModal.ts` and `src/extension/content.ts`.
2. Attach programmatic `img.addEventListener('error', ...)` listeners on the parsed DOM elements after rendering so fallback icons run inside the extension's isolated world without triggering host-page CSP violations.
