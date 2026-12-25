import type { EncryptedVaultEnvelope, SyncConfig } from './types';
import { deriveVaultAuthToken } from './crypto';

const VAULT_ID_REGEX = /^[A-Za-z0-9_-]{8,64}$/;
const SECRET_KEY_REGEX = /^[A-Za-z0-9_-]{16,128}$/;

export function validateVaultId(rawVaultId: string): string {
  const clean = (rawVaultId || '').trim();
  if (!VAULT_ID_REGEX.test(clean)) {
    throw new Error('Invalid Vault ID format. Expected 8-64 alphanumeric, underscore, or hyphen characters.');
  }
  return clean;
}

export function validateSecretKey(rawKey: string): string {
  const clean = (rawKey || '').trim();
  if (!SECRET_KEY_REGEX.test(clean)) {
    throw new Error('Invalid Secret Key format. Expected a valid Base64URL key.');
  }
  return clean;
}

export function validateSyncEndpoint(rawEndpoint: string): string {
  const clean = (rawEndpoint || '').trim().replace(/\/+$/, '');
  if (!clean) {
    throw new Error('Sync server endpoint is required.');
  }
  let parsed: URL;
  try {
    parsed = new URL(clean);
  } catch {
    throw new Error('Sync server endpoint must be a valid URL.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('Sync server endpoint must not include embedded credentials.');
  }
  const isLocalTarget = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  const isLocalRuntime =
    typeof window === 'undefined' ||
    window.location.protocol === 'file:' ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';

  if (parsed.protocol === 'https:') {
    // Allowed everywhere
  } else if (parsed.protocol === 'http:' && isLocalTarget && isLocalRuntime) {
    // Allowed only for local development loopback
  } else {
    throw new Error('Sync server endpoint must use https:// (or http://localhost during local development).');
  }

  return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
}

export interface CloudLockerAdapter {
  get(vaultId: string): Promise<EncryptedVaultEnvelope | null>;
  put(vaultId: string, envelope: EncryptedVaultEnvelope): Promise<boolean>;
}

/**
 * Default Public Zero-Knowledge REST Relay
 * Uses public REST storage endpoint for zero-configuration testing and syncing.
 * Note: Data is 100% client-side encrypted with AES-GCM (256-bit).
 */
export class RestfulApiRelayLocker implements CloudLockerAdapter {
  private endpoint = 'https://api.restful-api.dev/objects';

  async get(vaultId: string): Promise<EncryptedVaultEnvelope | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);

    try {
      const res = await fetch(`${this.endpoint}/${encodeURIComponent(vaultId)}`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        signal: controller.signal
      });

      if (res.status === 404) return null;
      if (!res.ok) {
        throw new Error(`Cloud relay returned HTTP ${res.status}`);
      }

      const json = await res.json();
      if (json && json.data) {
        return json.data as EncryptedVaultEnvelope;
      }
      return null;
    } catch (err: any) {
      if (err.name === 'AbortError') {
        throw new Error('Cloud sync request timed out (10s)');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  async put(vaultId: string, envelope: EncryptedVaultEnvelope): Promise<boolean> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);

    try {
      // First attempt update via PUT
      const putRes = await fetch(`${this.endpoint}/${encodeURIComponent(vaultId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `app_directory_vault_${vaultId.slice(0, 8)}`,
          data: envelope
        }),
        signal: controller.signal
      });

      if (putRes.ok) return true;

      // If object not found (e.g. initial setup), create it via POST
      if (putRes.status === 404) {
        const postRes = await fetch(this.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: `app_directory_vault_${vaultId.slice(0, 8)}`,
            data: envelope
          }),
          signal: controller.signal
        });
        if (postRes.ok) return true;
      }

      throw new Error(`Cloud relay write failed (HTTP ${putRes.status})`);
    } catch (err: any) {
      if (err.name === 'AbortError') {
        throw new Error('Cloud sync upload timed out (10s)');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  async createVault(envelope: EncryptedVaultEnvelope): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);

    try {
      const res = await fetch(this.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'app_directory_vault',
          data: envelope
        }),
        signal: controller.signal
      });

      if (!res.ok) {
        throw new Error(`Could not initialize cloud vault: HTTP ${res.status}`);
      }
      const json = await res.json();
      return json.id as string;
    } catch (err: any) {
      if (err.name === 'AbortError') {
        throw new Error('Cloud relay initialization timed out (10s)');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
}

/**
 * Custom Serverless / Cloudflare Worker Locker
 * Follows REST convention:
 *   GET  <endpoint>/api/vault/:vaultId
 *   PUT  <endpoint>/api/vault/:vaultId
 */
export class CustomWorkerLocker implements CloudLockerAdapter {
  private endpoint: string;
  private authHeader?: string;
  private secretKey?: string;

  constructor(endpoint: string, authHeader?: string, secretKey?: string) {
    this.endpoint = (endpoint || '').trim().replace(/\/+$/, '');
    this.authHeader = authHeader;
    this.secretKey = secretKey;
  }

  private assertEndpoint(): string {
    if (!this.endpoint) {
      throw new Error(
        'Sync server endpoint is not configured. Open Cloud Sync settings and enter your Cloudflare Worker URL.'
      );
    }
    return validateSyncEndpoint(this.endpoint);
  }

  private async getHeaders(): Promise<HeadersInit> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-App-Client': 'AppDirectory-E2EE-v1'
    };
    if (this.authHeader) {
      headers['Authorization'] = this.authHeader.startsWith('Bearer ')
        ? this.authHeader
        : `Bearer ${this.authHeader}`;
    } else if (this.secretKey) {
      const derivedToken = await deriveVaultAuthToken(this.secretKey);
      headers['Authorization'] = `Bearer ${derivedToken}`;
    }
    return headers;
  }

  async get(vaultId: string): Promise<EncryptedVaultEnvelope | null> {
    const base = this.assertEndpoint();
    const url = `${base}/api/vault/${encodeURIComponent(vaultId)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);

    try {
      const headers = await this.getHeaders();
      const res = await fetch(url, {
        method: 'GET',
        headers,
        signal: controller.signal
      });

      if (res.status === 404) {
        return null;
      }
      if (!res.ok) {
        throw new Error(`Cloud locker returned HTTP ${res.status}: ${res.statusText}`);
      }

      const data = await res.json();
      return data as EncryptedVaultEnvelope;
    } catch (err: any) {
      if (err.name === 'AbortError') {
        throw new Error('Cloud sync request timed out (10s)');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  async put(vaultId: string, envelope: EncryptedVaultEnvelope): Promise<boolean> {
    const base = this.assertEndpoint();
    const url = `${base}/api/vault/${encodeURIComponent(vaultId)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);

    try {
      const headers = await this.getHeaders();
      const res = await fetch(url, {
        method: 'PUT',
        headers,
        body: JSON.stringify(envelope),
        signal: controller.signal
      });

      if (!res.ok) {
        throw new Error(`Cloud locker update failed (HTTP ${res.status}): ${res.statusText}`);
      }
      return true;
    } catch (err: any) {
      if (err.name === 'AbortError') {
        throw new Error('Cloud sync upload timed out (10s)');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
}

/**
 * Supabase Locker Adapter
 * Uses standard PostgREST table:
 *   create table sync_vaults (
 *     vault_id text primary key,
 *     envelope jsonb not null,
 *     updated_at timestamptz default now()
 *   );
 */
export class SupabaseLocker implements CloudLockerAdapter {
  private url: string;
  private anonKey: string;

  constructor(supabaseUrl: string, anonKey: string) {
    this.url = supabaseUrl.replace(/\/+$/, '');
    this.anonKey = anonKey;
  }

  private getHeaders(): HeadersInit {
    return {
      'Content-Type': 'application/json',
      apikey: this.anonKey,
      Authorization: `Bearer ${this.anonKey}`,
      Prefer: 'return=representation'
    };
  }

  async get(vaultId: string): Promise<EncryptedVaultEnvelope | null> {
    const endpoint = `${this.url}/rest/v1/sync_vaults?vault_id=eq.${encodeURIComponent(vaultId)}&select=envelope`;
    const res = await fetch(endpoint, {
      method: 'GET',
      headers: this.getHeaders()
    });

    if (!res.ok) {
      throw new Error(`Supabase query failed: HTTP ${res.status}`);
    }

    const rows = await res.json();
    if (Array.isArray(rows) && rows.length > 0 && rows[0].envelope) {
      return rows[0].envelope as EncryptedVaultEnvelope;
    }
    return null;
  }

  async put(vaultId: string, envelope: EncryptedVaultEnvelope): Promise<boolean> {
    const endpoint = `${this.url}/rest/v1/sync_vaults`;
    const headers = {
      ...this.getHeaders(),
      Prefer: 'resolution=merge-duplicates'
    };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        vault_id: vaultId,
        envelope,
        updated_at: new Date().toISOString()
      })
    });

    if (!res.ok) {
      throw new Error(`Supabase upsert failed: HTTP ${res.status}`);
    }
    return true;
  }
}

export const DEFAULT_CLOUDFLARE_WORKER_URL: string = (
  typeof __DEFAULT_SYNC_WORKER_URL__ === 'string' ? __DEFAULT_SYNC_WORKER_URL__ : ''
)
  .trim()
  .replace(/\/+$/, '');

/**
 * Factory to instantiate the appropriate adapter based on config.
 */
export function createLockerAdapter(config: SyncConfig): CloudLockerAdapter {
  if (config.provider === 'supabase' && config.supabaseUrl && config.supabaseAnonKey) {
    return new SupabaseLocker(config.supabaseUrl, config.supabaseAnonKey);
  }

  const endpoint = (config.customEndpoint || DEFAULT_CLOUDFLARE_WORKER_URL || '').trim();
  return new CustomWorkerLocker(endpoint, config.customAuthHeader, config.secretKey);
}

