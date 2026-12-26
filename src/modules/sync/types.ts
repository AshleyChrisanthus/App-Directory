import type { BookmarkEntry, Folder } from '../../types';

export type SyncProviderType = 'relay' | 'custom' | 'supabase';

export interface SyncConfig {
  enabled: boolean;
  vaultId: string;
  secretKey: string; // Base64URL-encoded 256-bit AES key
  provider: SyncProviderType;
  customEndpoint?: string;
  customAuthHeader?: string;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  autoSync: boolean;
  lastSyncedAt?: string;
  lastEtag?: string;
  lastRevision?: number;
  deviceId: string;
}

export type CloudGetResult =
  | { status: 'ok'; envelope: EncryptedVaultEnvelope; etag?: string | null; revision?: number | null }
  | { status: 'not_modified'; etag?: string | null; revision?: number | null }
  | { status: 'not_found' };

export interface CloudPutResult {
  ok: boolean;
  etag?: string | null;
  revision?: number | null;
}

export interface EncryptedVaultEnvelope {
  v: number; // schema version (1)
  iv: string; // Base64 12-byte IV for AES-GCM
  salt?: string; // Optional salt if derived
  ciphertext: string; // Base64 encrypted payload
  updatedAt: string; // ISO 8601 string
  deviceId: string; // Device that wrote this update
  revision?: number; // Server-assigned monotonic version returned on GET
  expectedRevision?: number; // Optimistic concurrency guard sent on PUT
}

export interface SyncTombstone {
  id: string;
  type: 'entry' | 'folder';
  deletedAt: string; // ISO 8601 string
}

export interface DecryptedSyncPayload {
  version: number;
  updatedAt: string;
  deviceId: string;
  entries: BookmarkEntry[];
  folders: Folder[];
  categories?: string[];
  tombstones: SyncTombstone[];
}

export type SyncStatusState = 'disconnected' | 'syncing' | 'synced' | 'error' | 'offline';

export interface SyncStatus {
  state: SyncStatusState;
  lastSyncedAt: Date | null;
  errorMessage?: string;
  itemCount?: number;
}
