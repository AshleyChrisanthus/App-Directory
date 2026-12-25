# Security: Fix stored XSS sinks and enforce HTTP(S) URL scheme allowlist (Issue #83)

## Summary
- Added shared `sanitizeHexColor`, `isSafeHttpUrl`, and `sanitizeHttpUrl` helpers in `src/utils/dom.ts` and updated `ensureProtocol` to reject non-HTTP(S) schemes instead of prefixing `https://`.
- Added shared `normalizeVisitCount` in `src/core/storage.ts` and enforced it across `migrateEntry`, `import.ts`, `sync/merger.ts`, `extension/sync.ts`, `bookmarks/crud.ts`, `bookmarks/render.ts`, and `insights/dashboard.ts`.
- Removed the inline `onerror` attribute interpolating `encodeURIComponent(entry.url)` in `src/modules/folders/modal.ts` and replaced it with a one-time programmatic DOM error listener.
- Sanitized category colors with `sanitizeHexColor` in `src/modules/theme/theme.ts` and `src/modules/bookmarks/render.ts`.
- Enforced `sanitizeHttpUrl` across ingestion boundaries (`migrateEntry`, `import.ts`, `browser-importer.ts`, `sync/merger.ts`, `main.ts`, `bookmarks/crud.ts`) and navigation sinks (`visitEntry`, `health/checker.ts`).
