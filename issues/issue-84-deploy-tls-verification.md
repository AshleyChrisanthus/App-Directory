# Security: Remove global TLS bypass in deploy script and use system CA verification (Issue #84)

## Summary
- Removed `process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'` from `scripts/deploy_herenow.js` so all deployment requests enforce standard TLS certificate and hostname verification.
- Updated `package.json` `deploy` script to invoke `node --use-system-ca scripts/deploy_herenow.js` so trusted OS/system CA certificates work cleanly without disabling verification.
- Added diagnostic guidance pointing to `--use-system-ca` and `NODE_EXTRA_CA_CERTS` if a certificate validation error occurs behind a TLS-inspecting proxy.
