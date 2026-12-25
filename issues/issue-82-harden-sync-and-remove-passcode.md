# Security: Require confirmation for URL sync pairing, harden Cloudflare sync worker, and remove passcode lock (Issue #82)

## Summary
- Removed the unused Master Passcode lock screen (`src/modules/security/passcode.ts`, `security-config.json`, HTML/CSS/command palette entries, and deploy entry) and cleared legacy passcode keys on startup.
- Added strict endpoint, vault ID, and secret key validation (`validateSyncEndpoint`, `validateVaultId`, `validateSecretKey`) across `createNewVault`, `joinVault`, `updateEndpoint`, and `CustomWorkerLocker`.
- Changed `checkUrlHashForPairing()` to scrub `#sync=v1:...` immediately and hold the parsed request in memory until the user explicitly clicks **Confirm & Pair** in the Cloud Sync modal (warning clearly if replacing an existing vault).
- Escaped `status.errorMessage`, `pairingUrl`, and `vaultId` in `src/modules/sync/modal.ts`.
- Added HKDF-derived per-vault bearer token authentication (`deriveVaultAuthToken`) in `src/modules/sync/crypto.ts` and `CustomWorkerLocker`.
- Hardened `server/cloudflare-sync-worker.js` with strict 32-64 char `vaultId` validation, SHA-256 bearer token binding with constant-time comparison, 1 MiB body size limit, optimistic concurrency (`If-Match` / `expectedRevision`), and explicit `ALLOWED_ORIGINS` CORS allowlist.
