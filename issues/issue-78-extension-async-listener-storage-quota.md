# Bug: Async Message Channel Closed Error & `chrome.storage.local` 10 MB Quota Exhaustion (Issue #78)

## 📌 Summary
Saving bookmarks or triggering extension background messaging could fail with a browser `alert()` displaying:
`App Directory: A listener indicated an asynchronous response by returning true, but the message channel closed before a response was received`.

---

## 🔍 Root Cause
1. **`chrome.storage.local` 10 MB `QUOTA_BYTES` Exhaustion:**
   - The App Directory database (~704 entries, ~10.12 MB) contains ~9.72 MB of base64 `data:` favicon URIs (individual icons up to ~961 KB), while the entry metadata without large `data:` URIs is ~290 KB.
   - `src/modules/extension/sync.ts` broadcast full `data:` `iconUrl` strings into `chrome.storage.local['ad_cached_entries']`, and `extension/manifest.json` lacked `"unlimitedStorage"`, causing `chrome.storage.local.set(...)` calls to fail once cached state + pending queue exceeded Chrome's 10 MB limit.
2. **Unguarded Async `onMessage` Listener in `src/extension/background.ts`:**
   - `case 'SAVE_BOOKMARK'` ran an `(async () => { ... })()` IIFE without `try/catch`. When `await chrome.storage.local.set(...)` rejected on quota, `sendResponse` was never invoked while the listener returned `true`, causing Chrome to close the message channel with the async-listener error.
   - Other async `onMessage` cases and fire-and-forget `chrome.storage.local.set(...)` calls also lacked guarded `sendResponse` error handling.
3. **Premature Modal Close, Host `alert()`, & Missing Listener/LastError Hygiene:**
   - `src/extension/content.ts` closed the modal on a fixed 750 ms timer before `SAVE_BOOKMARK` resolved and surfaced errors via host-page `window.alert()`, did not remove `chrome.runtime.onMessage` in `__APP_DIRECTORY_CLEANUP__`, and left some `sendMessage` callbacks without `chrome.runtime.lastError` checks.

---

## 🛠️ Fix
1. **Storage Quota & Cache Trimming:**
   - Add `"unlimitedStorage"` permission to `extension/manifest.json`.
   - In `src/modules/extension/sync.ts` and `src/extension/background.ts`, replace oversized `data:` `iconUrl` strings (`> 8192` chars) in the extension cache with lightweight favicon URLs (without mutating the App Directory's own `state.entries`).
2. **Bulletproof Async `onMessage` Handling & Persist-First Save (`src/extension/background.ts`):**
   - Wrap all async `onMessage` handlers in `try/catch` using `async/await` and a single-shot `createSafeSendResponse` helper so `sendResponse` is always called on both success and error paths.
   - Persist `SAVE_BOOKMARK` directly to `PENDING_BOOKMARKS` first and acknowledge immediately instead of blocking on a 2,000 ms per-tab `SAVE_BOOKMARK_DIRECT` broadcast timeout; awake App Directory tabs auto-ingest immediately via `chrome.storage.onChanged` in `src/extension/bridge.ts`.
3. **In-Modal Error UX & Listener Hygiene (`src/extension/content.ts`, `modal.css`, `bridge.ts`, `paletteModal.ts`):**
   - Wait for `SAVE_BOOKMARK` acknowledgement before closing the modal, render errors inline in `#ad-save-error` instead of host-page `alert()`, remove the runtime listener on cleanup, and safely consume `chrome.runtime.lastError` in callbacks.
