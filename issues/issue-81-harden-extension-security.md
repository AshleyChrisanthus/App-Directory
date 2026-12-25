# Security: Harden Chrome extension trust boundaries, Shadow DOM, messaging, and options page (Issue #81)

## Summary
Addresses security audit findings across the companion Chrome extension and web-app bridge:
- Enforces `e.isTrusted` on shortcut and modal handlers in `src/extension/content.ts` and `src/extension/paletteModal.ts`.
- Switches both injected modal shadow roots to `mode: 'closed'` with module-private `WeakMap<HTMLElement, ShadowRoot>` references.
- Adds a dedicated Manifest V3 `options_ui` page (`extension/options.html`, `src/extension/options.ts`) for managing Gemini/Brave API keys outside web page contexts. Replaces the inline settings drawer with `OPEN_OPTIONS_PAGE` and adds `GET_AI_STATUS` returning boolean key-configured flags only.
- Replaces raw substring checks in `isAppDirectoryTab` with strict `new URL()` protocol/hostname matching (`src/extension/background.ts`).
- Enforces `sender.id === chrome.runtime.id` and per-message origin authorization across `chrome.runtime.onMessage` and `chrome.runtime.onConnect`, plus `http:`/`https:` scheme validation on `OPEN_BOOKMARK_URL`, `SAVE_BOOKMARK`, and `UPDATE_BOOKMARK`.
- Requires `event.source === window` and exact `event.origin` validation in `src/extension/bridge.ts` and `src/modules/extension/sync.ts`, removes all wildcard `postMessage(..., '*')` calls (using a dedicated same-window `CustomEvent` channel for `file:`), and narrows `bridge.js` matches in `extension/manifest.json`.
- Escapes non-URL icons, sanitizes folder colors with `sanitizeHexColor`, and guards duplicate drawer links with `isSafeHttpUrl`.
