import type { BookmarkEntry, Folder } from '../../types';
import { state } from '../../core/state';
import { loadEntries, loadFolders, saveEntries, saveFolders } from '../../core/storage';
import { showToast, getFaviconUrl } from '../../utils/dom';
import type {
  SyncConfig,
  SyncStatus,
  SyncStatusState,
  SyncTombstone,
  DecryptedSyncPayload
} from './types';
import {
  generateSecretKey,
  generateVaultId,
  encryptPayload,
  decryptPayload,
  bytesToBase64Url,
  base64UrlToBytes
} from './crypto';
import { mergeSyncPayload, pruneTombstones } from './merger';
import {
  createLockerAdapter,
  DEFAULT_CLOUDFLARE_WORKER_URL,
  validateSecretKey,
  validateSyncEndpoint,
  validateVaultId
} from './backend';

export interface PendingPairingRequest {
  vaultId: string;
  secretKey: string;
  provider: 'relay' | 'custom' | 'supabase';
  customEndpoint?: string;
  endpointOrigin: string;
}

const CONFIG_STORAGE_KEY = 'appDirectory_sync_config_v1';

const TOMBSTONES_STORAGE_KEY = 'appDirectory_sync_tombstones_v1';
const DIRTY_STORAGE_KEY = 'appDirectory_sync_dirty_v1';
const DEVICE_ID_KEY = 'appDirectory_device_id';
const VISIBILITY_SYNC_COOLDOWN_MS = 60_000;
const MAX_SYNC_ICON_DATA_URI_LENGTH = 32768; // 32 KB cap for non-custom inline icons during sync

function prepareEntriesForSync(entries: BookmarkEntry[]): BookmarkEntry[] {
  return entries.map((entry) => {
    if (!entry || entry.customIcon) return entry;

    let changed = false;
    let nextIconUrl = entry.iconUrl;
    let nextIcon = entry.icon;

    if (
      typeof entry.iconUrl === 'string' &&
      entry.iconUrl.startsWith('data:') &&
      entry.iconUrl.length > MAX_SYNC_ICON_DATA_URI_LENGTH
    ) {
      nextIconUrl = getFaviconUrl(entry.url);
      changed = true;
    }

    if (
      typeof entry.icon === 'string' &&
      entry.icon.startsWith('data:') &&
      entry.icon.length > MAX_SYNC_ICON_DATA_URI_LENGTH
    ) {
      nextIcon = undefined;
      changed = true;
    }

    if (!changed) return entry;

    const copy: BookmarkEntry = { ...entry, iconUrl: nextIconUrl };
    if (nextIcon === undefined) {
      delete copy.icon;
    } else {
      copy.icon = nextIcon;
    }
    return copy;
  });
}

class SyncManager {
  private config: SyncConfig | null = null;
  private status: SyncStatus = {
    state: 'disconnected',
    lastSyncedAt: null
  };
  private statusListeners: Array<(status: SyncStatus) => void> = [];
  private debounceTimer: any = null;
  private isSyncing = false;
  private isDirty = false;
  private dirtySeq = 0;
  private lastSyncAttemptAt = 0;
  private pendingPairing: PendingPairingRequest | null = null;

  constructor() {
    try {
      this.isDirty = localStorage.getItem(DIRTY_STORAGE_KEY) === 'true';
    } catch (_) {}
    this.loadConfig();
    this.setupLifecycleListeners();
  }

  markDirty(): void {
    this.isDirty = true;
    this.dirtySeq++;
    try {
      localStorage.setItem(DIRTY_STORAGE_KEY, 'true');
    } catch (_) {}
  }

  private clearDirtyIfUnchanged(startDirtySeq: number): void {
    if (this.dirtySeq === startDirtySeq) {
      this.isDirty = false;
      try {
        localStorage.removeItem(DIRTY_STORAGE_KEY);
      } catch (_) {}
    }
  }

  // ── Device ID ──────────────────────────────────────────────
  getDeviceId(): string {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id = 'dev_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  }

  // ── Config Persistence ─────────────────────────────────────
  loadConfig(): SyncConfig | null {
    try {
      const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
      if (raw) {
        this.config = JSON.parse(raw);
        if (this.config) {
          // Upgrade legacy relay or missing endpoint when a build-time default URL exists
          if (this.config.provider === 'relay' || (!this.config.customEndpoint && DEFAULT_CLOUDFLARE_WORKER_URL)) {
            this.config.provider = 'custom';
            if (!this.config.customEndpoint && DEFAULT_CLOUDFLARE_WORKER_URL) {
              this.config.customEndpoint = DEFAULT_CLOUDFLARE_WORKER_URL;
            }
            this.saveConfig(this.config);
          }
          if (this.config.enabled) {
            this.setStatus('synced', this.config.lastSyncedAt ? new Date(this.config.lastSyncedAt) : null);
          } else {
            this.setStatus('disconnected', null);
          }
          return this.config;
        }
      }
    } catch (_) {}
    this.config = null;
    this.setStatus('disconnected', null);
    return null;
  }

  saveConfig(newConfig: SyncConfig | null): void {
    this.config = newConfig;
    if (newConfig) {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(newConfig));
      this.setStatus('synced', newConfig.lastSyncedAt ? new Date(newConfig.lastSyncedAt) : null);
    } else {
      localStorage.removeItem(CONFIG_STORAGE_KEY);
      this.setStatus('disconnected', null);
    }
  }

  getConfig(): SyncConfig | null {
    return this.config;
  }

  isConfigured(): boolean {
    return !!(this.config && this.config.enabled && this.config.vaultId && this.config.secretKey);
  }

  // ── Status Management ──────────────────────────────────────
  getStatus(): SyncStatus {
    return { ...this.status };
  }

  onStatusChange(fn: (status: SyncStatus) => void): () => void {
    this.statusListeners.push(fn);
    fn(this.getStatus());
    return () => {
      this.statusListeners = this.statusListeners.filter((l) => l !== fn);
    };
  }

  private setStatus(state: SyncStatusState, lastSyncedAt: Date | null, errorMessage?: string): void {
    this.status = {
      state,
      lastSyncedAt,
      errorMessage,
      itemCount: state === 'synced' ? (this.config ? this.getLocalEntries().length : undefined) : undefined
    };
    for (const listener of this.statusListeners) {
      try {
        listener(this.getStatus());
      } catch (_) {}
    }
  }

  // ── Tombstone Management ───────────────────────────────────
  getLocalTombstones(): SyncTombstone[] {
    try {
      const raw = localStorage.getItem(TOMBSTONES_STORAGE_KEY);
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list)) {
          return pruneTombstones(list);
        }
      }
    } catch (_) {}
    return [];
  }

  saveLocalTombstones(tombstones: SyncTombstone[]): void {
    try {
      localStorage.setItem(TOMBSTONES_STORAGE_KEY, JSON.stringify(pruneTombstones(tombstones)));
    } catch (_) {}
  }

  recordDeletion(id: string, type: 'entry' | 'folder'): void {
    const tombstones = this.getLocalTombstones();
    tombstones.push({
      id,
      type,
      deletedAt: new Date().toISOString()
    });
    this.saveLocalTombstones(tombstones);

    if (this.isConfigured()) {
      this.markDirty();
      this.schedulePush();
    }
  }

  // ── Helpers for Local State ────────────────────────────────
  private getLocalEntries(): BookmarkEntry[] {
    return state.entries || loadEntries() || [];
  }

  private getLocalFolders(): Folder[] {
    return state.folders || loadFolders() || [];
  }

  getEffectiveEndpoint(): string {
    return (this.config?.customEndpoint || DEFAULT_CLOUDFLARE_WORKER_URL || '').trim().replace(/\/+$/, '');
  }

  updateEndpoint(endpoint: string): void {
    const clean = endpoint ? validateSyncEndpoint(endpoint) : '';
    if (this.config) {
      this.config.provider = 'custom';
      this.config.customEndpoint = clean || undefined;
      this.saveConfig(this.config);
    }
  }

  // ── Vault Setup & Pairing ──────────────────────────────────
  async createNewVault(customEndpoint?: string): Promise<SyncConfig> {
    const rawEndpoint = (customEndpoint ?? DEFAULT_CLOUDFLARE_WORKER_URL).trim();
    if (!rawEndpoint) {
      throw new Error('Please enter your Sync Server Worker URL before creating a vault.');
    }
    const endpoint = validateSyncEndpoint(rawEndpoint);

    const secretKey = await generateSecretKey();
    const deviceId = this.getDeviceId();
    let vaultId = generateVaultId();

    const localEntries = this.getLocalEntries();
    const localFolders = this.getLocalFolders();
    const localTombstones = this.getLocalTombstones();

    const initialPayload: DecryptedSyncPayload = {
      version: 1,
      updatedAt: new Date().toISOString(),
      deviceId,
      entries: prepareEntriesForSync(localEntries),
      folders: localFolders,
      tombstones: localTombstones
    };

    const initialEnvelope = await encryptPayload(initialPayload, secretKey, deviceId);

    const newConfig: SyncConfig = {
      enabled: true,
      vaultId,
      secretKey,
      provider: 'custom',
      customEndpoint: endpoint,
      autoSync: true,
      deviceId,
      lastSyncedAt: new Date().toISOString()
    };

    this.saveConfig(newConfig);

    // Immediately push initial vault state to Cloudflare KV
    try {
      const adapter = createLockerAdapter(newConfig);
      if (typeof adapter.putWithMeta === 'function') {
        const putRes = await adapter.putWithMeta(vaultId, initialEnvelope);
        if (putRes.etag) newConfig.lastEtag = putRes.etag;
        if (putRes.revision !== null && putRes.revision !== undefined) {
          newConfig.lastRevision = putRes.revision;
        }
        this.saveConfig(newConfig);
      } else {
        await adapter.put(vaultId, initialEnvelope);
      }
      this.clearDirtyIfUnchanged(this.dirtySeq);
    } catch (err: any) {
      console.warn('[Sync] Initial vault push to Cloudflare KV failed:', err);
      this.markDirty();
    }

    this.setStatus('synced', new Date());

    return newConfig;
  }

  joinVault(
    vaultId: string,
    secretKey: string,
    provider: 'relay' | 'custom' | 'supabase' = 'custom',
    customEndpoint: string = DEFAULT_CLOUDFLARE_WORKER_URL
  ): SyncConfig {
    const cleanVaultId = validateVaultId(vaultId);
    const cleanSecretKey = validateSecretKey(secretKey);
    const rawEndpoint = (customEndpoint || DEFAULT_CLOUDFLARE_WORKER_URL || '').trim();

    if (provider === 'custom' && !rawEndpoint) {
      throw new Error('Sync server endpoint is required. Paste a full pairing link or enter your Worker URL.');
    }

    const cleanEndpoint = provider === 'custom' ? validateSyncEndpoint(rawEndpoint) : undefined;

    const newConfig: SyncConfig = {
      enabled: true,
      vaultId: cleanVaultId,
      secretKey: cleanSecretKey,
      provider,
      customEndpoint: cleanEndpoint,
      autoSync: true,
      deviceId: this.getDeviceId()
    };

    this.saveConfig(newConfig);
    return newConfig;
  }

  getPendingPairing(): PendingPairingRequest | null {
    return this.pendingPairing ? { ...this.pendingPairing } : null;
  }

  clearPendingPairing(): void {
    this.pendingPairing = null;
  }

  async confirmPendingPairing(): Promise<void> {
    const pending = this.pendingPairing;
    if (!pending) return;
    this.pendingPairing = null;
    this.joinVault(pending.vaultId, pending.secretKey, pending.provider, pending.customEndpoint);
    await this.syncNow();
  }

  disconnectVault(): void {
    this.saveConfig(null);
    localStorage.removeItem(TOMBSTONES_STORAGE_KEY);
    showToast('Cloud Sync disconnected');
  }

  getPairingUrl(): string {
    if (!this.config) return '';
    // If running on local file: or localhost, mobile camera cannot load local computer paths.
    // Use canonical live web app URL so scanning immediately opens the app on the phone!
    const isLocal =
      typeof window !== 'undefined' &&
      (window.location.protocol === 'file:' ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1');

    const base = isLocal
      ? 'https://smooth-harbor-jsy6.here.now/'
      : window.location.origin + window.location.pathname;

    const endpoint = this.getEffectiveEndpoint();
    const isDefaultWorker =
      Boolean(DEFAULT_CLOUDFLARE_WORKER_URL) && (!endpoint || endpoint === DEFAULT_CLOUDFLARE_WORKER_URL);

    // Compact hash: omit redundant endpoint when using a configured build-time default Worker
    const hash = isDefaultWorker
      ? `sync=v1:${this.config.vaultId}:${this.config.secretKey}`
      : `sync=v1:${this.config.vaultId}:${this.config.secretKey}:${this.config.provider}:${encodeURIComponent(endpoint)}`;

    return `${base}#${hash}`;
  }

  /**
   * Checks if current page was opened with pairing hash `#sync=v1:vaultId:secretKey:...`
   * Cleans URL hash immediately and holds the validated request in memory until
   * the user explicitly confirms pairing in the Sync modal.
   */
  checkUrlHashForPairing(): boolean {
    try {
      const hash = window.location.hash;
      if (!hash || !hash.includes('sync=v1:')) return false;

      const match = hash.match(/sync=v1:([^:]+):([^:]+)(?::([^:]+))?(?::(.+))?/);

      // Always scrub hash from URL address bar immediately for privacy
      history.replaceState(null, '', window.location.pathname + window.location.search);

      if (!match) {
        showToast('Invalid sync pairing link format.', 4000);
        return false;
      }

      const rawVaultId = match[1];
      const rawSecretKey = match[2];
      const provider = (match[3] as 'relay' | 'custom' | 'supabase') || 'custom';
      const rawEndpoint = match[4] ? decodeURIComponent(match[4]) : DEFAULT_CLOUDFLARE_WORKER_URL;

      const vaultId = validateVaultId(rawVaultId);
      const secretKey = validateSecretKey(rawSecretKey);
      const customEndpoint = provider === 'custom' ? validateSyncEndpoint(rawEndpoint) : undefined;
      const endpointOrigin = customEndpoint ? new URL(customEndpoint).origin : 'Configured provider';

      this.pendingPairing = {
        vaultId,
        secretKey,
        provider,
        customEndpoint,
        endpointOrigin
      };
      return true;
    } catch (err: any) {
      showToast(`Invalid pairing link: ${err?.message || 'Verification failed'}`, 4000);
      return false;
    }
  }

  // ── Sync Engine (Bi-Directional E2EE) ───────────────────────
  async syncNow(options?: { force?: boolean }): Promise<void> {
    if (!this.isConfigured() || !this.config) return;
    if (this.isSyncing) return;

    if (!navigator.onLine) {
      this.setStatus('offline', this.config.lastSyncedAt ? new Date(this.config.lastSyncedAt) : null);
      return;
    }

    this.isSyncing = true;
    this.lastSyncAttemptAt = Date.now();
    const startDirtySeq = this.dirtySeq;
    this.setStatus('syncing', this.config.lastSyncedAt ? new Date(this.config.lastSyncedAt) : null);

    try {
      const adapter = createLockerAdapter(this.config);
      const sendIfNoneMatch =
        this.isDirty && this.config.lastRevision === undefined
          ? null
          : this.config.lastEtag || null;

      let getStatus: 'ok' | 'not_modified' | 'not_found' = 'not_found';
      let remoteEnvelope: any = null;
      let remoteEtag: string | null = this.config.lastEtag || null;
      let remoteRevision: number | undefined =
        typeof this.config.lastRevision === 'number' ? this.config.lastRevision : undefined;

      if (typeof adapter.getConditional === 'function') {
        const res = await adapter.getConditional(this.config.vaultId, {
          ifNoneMatch: sendIfNoneMatch
        });
        getStatus = res.status;
        if (res.status === 'ok') {
          remoteEnvelope = res.envelope;
          remoteEtag = res.etag ?? remoteEtag;
          if (typeof res.revision === 'number' && Number.isInteger(res.revision)) {
            remoteRevision = res.revision;
          } else if (
            remoteEnvelope &&
            typeof remoteEnvelope.revision === 'number' &&
            Number.isInteger(remoteEnvelope.revision)
          ) {
            remoteRevision = remoteEnvelope.revision;
          }
        } else if (res.status === 'not_modified') {
          remoteEtag = res.etag ?? remoteEtag;
          if (typeof res.revision === 'number' && Number.isInteger(res.revision)) {
            remoteRevision = res.revision;
          }
        }
      } else {
        remoteEnvelope = await adapter.get(this.config.vaultId);
        getStatus = remoteEnvelope ? 'ok' : 'not_found';
        if (
          remoteEnvelope &&
          typeof remoteEnvelope.revision === 'number' &&
          Number.isInteger(remoteEnvelope.revision)
        ) {
          remoteRevision = remoteEnvelope.revision;
        }
      }

      if (getStatus === 'not_modified') {
        if (remoteEtag) this.config.lastEtag = remoteEtag;
        if (remoteRevision !== undefined) this.config.lastRevision = remoteRevision;

        if (!this.isDirty && !options?.force) {
          const now = new Date();
          this.config.lastSyncedAt = now.toISOString();
          this.saveConfig(this.config);
          this.setStatus('synced', now);
          return;
        }
      }

      let remotePayload: DecryptedSyncPayload | null = null;
      if (getStatus === 'ok' && remoteEnvelope) {
        try {
          remotePayload = await decryptPayload(remoteEnvelope, this.config.secretKey);
        } catch (decryptErr: any) {
          throw new Error(`Decryption failed: Incorrect secret key or corrupted data. (${decryptErr.message})`);
        }
      }

      const localEntries = this.getLocalEntries();
      const localFolders = this.getLocalFolders();
      const localTombstones = this.getLocalTombstones();

      let mergedEntries = localEntries;
      let mergedFolders = localFolders;
      let mergedTombstones = localTombstones;
      let needsPush = Boolean(options?.force || this.isDirty || getStatus === 'not_found');

      if (remotePayload) {
        const mergeResult = mergeSyncPayload(
          localEntries,
          localFolders,
          localTombstones,
          remotePayload,
          prepareEntriesForSync
        );
        mergedEntries = mergeResult.mergedEntries;
        mergedFolders = mergeResult.mergedFolders;
        mergedTombstones = mergeResult.mergedTombstones;

        if (mergeResult.localChanged) {
          // Persist remote updates without re-scheduling a follow-up push
          await saveEntries(mergedEntries, { skipPush: true });
          await saveFolders(mergedFolders, { skipPush: true });
          this.saveLocalTombstones(mergedTombstones);

          if (typeof (window as any).refreshAppDirectoryViews === 'function') {
            (window as any).refreshAppDirectoryViews();
          }
        }

        needsPush = Boolean(options?.force || mergeResult.remoteChanged);
      }

      if (!needsPush) {
        const now = new Date();
        if (remoteEtag) this.config.lastEtag = remoteEtag;
        if (remoteRevision !== undefined) this.config.lastRevision = remoteRevision;
        this.config.lastSyncedAt = now.toISOString();
        this.saveConfig(this.config);
        this.clearDirtyIfUnchanged(startDirtySeq);
        this.setStatus('synced', now);
        return;
      }

      // Encrypt and push merged state back to cloud
      const newPayload: DecryptedSyncPayload = {
        version: 1,
        updatedAt: new Date().toISOString(),
        deviceId: this.config.deviceId,
        entries: prepareEntriesForSync(mergedEntries),
        folders: mergedFolders,
        tombstones: mergedTombstones
      };

      const encryptedEnvelope = await encryptPayload(
        newPayload,
        this.config.secretKey,
        this.config.deviceId
      );
      if (remoteRevision !== undefined) {
        encryptedEnvelope.expectedRevision = remoteRevision;
      }

      if (typeof adapter.putWithMeta === 'function') {
        const putRes = await adapter.putWithMeta(this.config.vaultId, encryptedEnvelope);
        if (putRes.etag) this.config.lastEtag = putRes.etag;
        if (typeof putRes.revision === 'number' && Number.isInteger(putRes.revision)) {
          this.config.lastRevision = putRes.revision;
        }
      } else {
        await adapter.put(this.config.vaultId, encryptedEnvelope);
      }

      const now = new Date();
      this.config.lastSyncedAt = now.toISOString();
      this.saveConfig(this.config);
      this.clearDirtyIfUnchanged(startDirtySeq);
      this.setStatus('synced', now);
    } catch (err: any) {
      console.warn('[Sync] Sync failed:', err);
      this.setStatus(
        'error',
        this.config.lastSyncedAt ? new Date(this.config.lastSyncedAt) : null,
        err.message || 'Sync error'
      );
      throw err;
    } finally {
      this.isSyncing = false;
    }
  }

  schedulePush(): void {
    if (!this.isConfigured()) return;
    if (this.debounceTimer) clearTimeout(this.debounceTimer);

    this.debounceTimer = setTimeout(() => {
      this.syncNow().catch((err) => {
        console.warn('[Sync] Scheduled push failed:', err);
      });
    }, 1500);
  }

  private setupLifecycleListeners(): void {
    window.addEventListener('online', () => {
      if (this.isConfigured()) {
        this.syncNow().catch(() => {});
      }
    });

    window.addEventListener('offline', () => {
      if (this.isConfigured()) {
        this.setStatus('offline', this.config?.lastSyncedAt ? new Date(this.config.lastSyncedAt) : null);
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.isConfigured()) {
        if (!this.isDirty && Date.now() - this.lastSyncAttemptAt < VISIBILITY_SYNC_COOLDOWN_MS) {
          return;
        }
        this.syncNow().catch(() => {});
      }
    });
  }
}

export const syncManager = new SyncManager();
