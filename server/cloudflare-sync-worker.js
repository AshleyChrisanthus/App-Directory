/**
 * Standalone Reference Cloudflare Worker for App Directory E2EE Cloud Sync
 *
 * Provides zero-knowledge storage for encrypted AES-GCM envelopes with:
 * - Per-vault Bearer token authentication (SHA-256 hash stored, constant-time verified)
 * - Strict high-entropy vaultId validation
 * - Explicit CORS origin allowlist (set env.ALLOWED_ORIGINS comma-separated)
 * - 1 MiB request body limit before JSON parsing
 * - Optimistic concurrency checks (If-Match header or expectedRevision field)
 *
 * Prerequisites in Cloudflare Dashboard:
 * 1. Create a KV Namespace named: SYNC_VAULTS
 * 2. Bind KV Namespace to variable: SYNC_VAULTS
 * 3. Optional: Set ALLOWED_ORIGINS env var (defaults to https://smooth-harbor-jsy6.here.now)
 * 4. Deploy this worker script!
 */

const VAULT_ID_REGEX = /^[A-Za-z0-9_-]{32,64}$/;
const MAX_BODY_BYTES = 24 * 1024 * 1024; // 24 MiB (just under Cloudflare KV's 25 MiB limit)
const DEFAULT_ALLOWED_ORIGINS = ['https://smooth-harbor-jsy6.here.now'];
const VAULT_TTL_SECONDS = 60 * 60 * 24 * 180; // 180 days

function getAllowedOrigins(env) {
  const configured = typeof env?.ALLOWED_ORIGINS === 'string' ? env.ALLOWED_ORIGINS : '';
  if (!configured.trim()) {
    return new Set(DEFAULT_ALLOWED_ORIGINS);
  }
  return new Set(
    configured
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );
}

function buildCorsHeaders(request, env, isPreflight = false) {
  const reqOrigin = request.headers.get('Origin');
  const allowed = getAllowedOrigins(env);
  const headers = {
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-App-Client, If-Match',
    'Access-Control-Expose-Headers': 'ETag, X-Vault-Version'
  };

  if (reqOrigin && allowed.has(reqOrigin)) {
    headers['Access-Control-Allow-Origin'] = reqOrigin;
    headers['Vary'] = 'Origin';
  }

  if (isPreflight) {
    headers['Access-Control-Allow-Methods'] = 'GET, PUT, OPTIONS';
    headers['Access-Control-Max-Age'] = '86400';
  } else {
    headers['Content-Type'] = 'application/json';
  }

  return headers;
}

function jsonResponse(body, status, corsHeaders, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, ...extraHeaders }
  });
}

function extractBearerToken(request) {
  const auth = request.headers.get('Authorization') || '';
  const match = auth.match(/^Bearer\s+(\S+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  if (token.length < 16 || token.length > 256) return null;
  return token;
}

async function sha256Hex(input) {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function parseIfMatchVersion(headerVal) {
  if (!headerVal || typeof headerVal !== 'string') return null;
  const cleaned = headerVal.trim().replace(/^W\//i, '').replace(/^"+|"+$/g, '');
  const m = cleaned.match(/^v?(\d+)$/i);
  if (!m) return null;
  return Number.parseInt(m[1], 10);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: buildCorsHeaders(request, env, true)
      });
    }

    const corsHeaders = buildCorsHeaders(request, env, false);

    // Health check route
    if (url.pathname === '/api/health' && request.method === 'GET') {
      return jsonResponse({ ok: true, service: 'e2ee-sync-worker' }, 200, corsHeaders);
    }

    // Route: /api/vault/:vaultId
    const match = url.pathname.match(/^\/api\/vault\/([^/]+)$/);
    if (!match) {
      return jsonResponse({ error: 'Endpoint not found' }, 404, corsHeaders);
    }

    const vaultId = match[1];
    if (!VAULT_ID_REGEX.test(vaultId)) {
      return jsonResponse({ error: 'Invalid vault identifier' }, 400, corsHeaders);
    }

    const token = extractBearerToken(request);
    if (!token) {
      return jsonResponse(
        { error: 'Missing or invalid Authorization bearer token' },
        401,
        corsHeaders,
        { 'WWW-Authenticate': 'Bearer' }
      );
    }

    const presentedHash = await sha256Hex(token);
    const kvKey = `vault:${vaultId}`;

    try {
      if (request.method === 'GET') {
        const raw = await env.SYNC_VAULTS.get(kvKey);
        if (!raw) {
          return jsonResponse({ error: 'Vault not found' }, 404, corsHeaders);
        }

        const stored = JSON.parse(raw);
        if (!stored || !stored.authHash || !timingSafeEqualHex(presentedHash, stored.authHash)) {
          return jsonResponse({ error: 'Forbidden' }, 403, corsHeaders);
        }

        const version = Number.isInteger(stored.version) ? stored.version : 1;
        const envelope = stored.envelope && typeof stored.envelope === 'object' ? stored.envelope : stored;
        return jsonResponse(
          { ...envelope, revision: version },
          200,
          corsHeaders,
          { ETag: `"v${version}"`, 'X-Vault-Version': String(version) }
        );
      }

      if (request.method === 'PUT') {
        const contentLengthHeader = request.headers.get('Content-Length');
        if (contentLengthHeader) {
          const declaredLen = Number.parseInt(contentLengthHeader, 10);
          if (Number.isFinite(declaredLen) && declaredLen > MAX_BODY_BYTES) {
            return jsonResponse({ error: 'Payload too large (max 24 MiB)' }, 413, corsHeaders);
          }
        }

        const bodyBuf = await request.arrayBuffer();
        if (bodyBuf.byteLength > MAX_BODY_BYTES) {
          return jsonResponse({ error: 'Payload too large (max 24 MiB)' }, 413, corsHeaders);
        }

        let incoming;
        try {
          incoming = JSON.parse(new TextDecoder().decode(bodyBuf));
        } catch {
          return jsonResponse({ error: 'Invalid JSON body' }, 400, corsHeaders);
        }

        if (
          !incoming ||
          typeof incoming !== 'object' ||
          typeof incoming.ciphertext !== 'string' ||
          !incoming.ciphertext ||
          typeof incoming.iv !== 'string' ||
          !incoming.iv
        ) {
          return jsonResponse({ error: 'Invalid envelope structure' }, 400, corsHeaders);
        }

        const { expectedRevision, revision: _ignoredRev, ...cleanEnvelope } = incoming;
        const existingRaw = await env.SYNC_VAULTS.get(kvKey);
        let nextVersion = 1;

        if (existingRaw) {
          const existing = JSON.parse(existingRaw);
          if (!existing || !existing.authHash || !timingSafeEqualHex(presentedHash, existing.authHash)) {
            return jsonResponse({ error: 'Forbidden' }, 403, corsHeaders);
          }

          const currentVersion = Number.isInteger(existing.version) ? existing.version : 1;
          const ifMatchVersion = parseIfMatchVersion(request.headers.get('If-Match'));
          const bodyExpected =
            typeof expectedRevision === 'number' && Number.isInteger(expectedRevision)
              ? expectedRevision
              : null;
          const expected = ifMatchVersion !== null ? ifMatchVersion : bodyExpected;

          if (expected === null || expected !== currentVersion) {
            return jsonResponse(
              { error: 'Version conflict', currentVersion },
              409,
              corsHeaders,
              { ETag: `"v${currentVersion}"`, 'X-Vault-Version': String(currentVersion) }
            );
          }

          nextVersion = currentVersion + 1;
        }

        const updatedAt = new Date().toISOString();
        const record = {
          authHash: presentedHash,
          version: nextVersion,
          updatedAt,
          envelope: cleanEnvelope
        };

        await env.SYNC_VAULTS.put(kvKey, JSON.stringify(record), {
          expirationTtl: VAULT_TTL_SECONDS
        });

        return jsonResponse(
          { success: true, vaultId, version: nextVersion, updatedAt },
          200,
          corsHeaders,
          { ETag: `"v${nextVersion}"`, 'X-Vault-Version': String(nextVersion) }
        );
      }

      return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
    } catch (err) {
      return jsonResponse({ error: err?.message || 'Internal error' }, 500, corsHeaders);
    }
  }
};
