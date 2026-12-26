import test from 'node:test';
import assert from 'node:assert/strict';
import esbuild from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import 'fake-indexeddb/auto';

const rootDir = path.resolve(import.meta.dirname, '..');
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'appdir-b2-'));
globalThis.BroadcastChannel = undefined;

async function bundleModule(entryRel, outName) {
  const outfile = path.join(tmpDir, outName);
  await esbuild.build({
    entryPoints: [path.join(rootDir, entryRel)],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile,
    define: { __DEFAULT_SYNC_WORKER_URL__: JSON.stringify('') }
  });
  return import(`file://${outfile.replace(/\\/g, '/')}`);
}

function makeMockStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear()
  };
}

globalThis.localStorage = makeMockStorage();

test('IDB single-record & batch writes avoid store.clear() and are fast on 1,000 entries', async () => {
  const idbMod = await bundleModule('src/core/idb.ts', 'idb.mjs');
  const iconData = 'data:image/png;base64,' + 'A'.repeat(4096);
  const entries = Array.from({ length: 1000 }, (_, i) => ({
    id: `entry_${i}`,
    name: `Site ${i}`,
    url: `https://example${i}.com`,
    iconUrl: iconData,
    folderIds: [],
    folderId: null,
    hiddenFromMain: false,
    categories: ['Tools'],
    dateAdded: '2026-01-01T00:00:00.000Z',
    visitCount: 0,
    isFavorite: false
  }));

  await idbMod.idbSetAllEntries(entries);

  // Spy on IDBObjectStore.prototype.clear
  const origClear = IDBObjectStore.prototype.clear;
  let clearCount = 0;
  IDBObjectStore.prototype.clear = function (...args) {
    clearCount++;
    return origClear.apply(this, args);
  };

  try {
    const t0 = performance.now();
    await idbMod.idbPutEntry({ ...entries[42], visitCount: 99 });
    const singleMs = performance.now() - t0;
    assert.equal(clearCount, 0, 'idbPutEntry must never call store.clear()');

    const t1 = performance.now();
    await idbMod.idbPutEntriesBatch([
      { ...entries[0], isFavorite: true },
      { ...entries[1], isFavorite: true },
      { ...entries[2], isFavorite: true }
    ]);
    assert.equal(clearCount, 0, 'idbPutEntriesBatch must never call store.clear()');

    const all = await idbMod.idbGetAllEntries();
    assert.equal(all.length, 1000);
    assert.equal(all.find((e) => e.id === 'entry_42').visitCount, 99);
    assert.equal(all.find((e) => e.id === 'entry_2').isFavorite, true);

    console.log(`  [bench] idbPutEntry(1 of 1000): ${singleMs.toFixed(2)} ms (batch: ${(performance.now() - t1).toFixed(2)} ms)`);
  } finally {
    IDBObjectStore.prototype.clear = origClear;
  }
});

test('bytesToBase64 chunked encoding matches reference output on 4 MiB buffer', async () => {
  const cryptoMod = await bundleModule('src/modules/sync/crypto.ts', 'crypto.mjs');
  const size = 4 * 1024 * 1024;
  const buf = new Uint8Array(size);
  for (let i = 0; i < size; i++) buf[i] = i & 0xff;

  const t0 = performance.now();
  const actual = cryptoMod.bytesToBase64(buf);
  const elapsed = performance.now() - t0;
  const expected = Buffer.from(buf).toString('base64');
  assert.equal(actual, expected);
  console.log(`  [bench] bytesToBase64(4 MiB): ${elapsed.toFixed(2)} ms`);
});

test('mergeSyncPayload is order-independent and accurately flags localChanged / remoteChanged', async () => {
  const mergerMod = await bundleModule('src/modules/sync/merger.ts', 'merger.mjs');
  const e1 = {
    id: 'e1', name: 'Alpha', url: 'https://alpha.example', description: '', iconUrl: '',
    folderIds: [], folderId: null, hiddenFromMain: false, categories: ['Dev'],
    dateAdded: '2026-01-01T00:00:00.000Z', dateModified: '2026-01-02T00:00:00.000Z',
    visitCount: 2, isFavorite: false
  };
  const e2 = {
    id: 'e2', name: 'Beta', url: 'https://beta.example', description: '', iconUrl: '',
    folderIds: [], folderId: null, hiddenFromMain: false, categories: ['Docs'],
    dateAdded: '2026-01-01T00:00:00.000Z', dateModified: '2026-01-02T00:00:00.000Z',
    visitCount: 1, isFavorite: true
  };
  const resSame = mergerMod.mergeSyncPayload(
    [e1, e2],
    [{ id: 'f1', name: 'Work', icon: '💼', color: '#fff', dateAdded: '2026-01-01T00:00:00.000Z' }],
    [],
    {
      version: 1, updatedAt: '2026-01-02T00:00:00.000Z', deviceId: 'dev_2',
      entries: [e2, e1],
      folders: [{ id: 'f1', name: 'Work', icon: '💼', color: '#fff', dateAdded: '2026-01-01T00:00:00.000Z' }],
      tombstones: []
    }
  );
  assert.equal(resSame.localChanged, false);
  assert.equal(resSame.remoteChanged, false);
  assert.equal(resSame.hasChanges, false);

  const resLocalNewer = mergerMod.mergeSyncPayload(
    [{ ...e1, name: 'Alpha Edited', dateModified: '2026-01-03T00:00:00.000Z' }, e2],
    [],
    [],
    { version: 1, updatedAt: '2026-01-02T00:00:00.000Z', deviceId: 'dev_2', entries: [e1, e2], folders: [], tombstones: [] }
  );
  assert.equal(resLocalNewer.localChanged, false);
  assert.equal(resLocalNewer.remoteChanged, true);
});

test('SyncManager skips PUT on 304 Not Modified when clean and suppresses double-sync on remote pull', async () => {
  globalThis.localStorage = makeMockStorage();
  globalThis.document = {
    visibilityState: 'visible',
    addEventListener: () => {}
  };
  Object.defineProperty(globalThis, 'navigator', {
    value: { onLine: true },
    configurable: true
  });
  let schedulePushCalls = 0;
  globalThis.window = {
    location: { protocol: 'https:', hostname: 'smooth-harbor-jsy6.here.now', origin: 'https://smooth-harbor-jsy6.here.now', pathname: '/', search: '', hash: '' },
    addEventListener: () => {},
    __APP_SYNC_MANAGER__: {
      markDirty: () => {},
      schedulePush: () => { schedulePushCalls++; }
    }
  };

  const cryptoMod = await bundleModule('src/modules/sync/crypto.ts', 'crypto2.mjs');
  const syncMod = await bundleModule('src/modules/sync/sync-manager.ts', 'sync2.mjs');
  const stateMod = await bundleModule('src/core/state.ts', 'state2.mjs');

  const secretKey = await cryptoMod.generateSecretKey();
  const vaultId = cryptoMod.generateVaultId();

  // Mock fetch to simulate live Cloudflare Worker returning ETag + 304
  let getCount = 0;
  let putCount = 0;
  let lastIfNoneMatch = null;
  let serverBody = null;
  let serverEtag = '"etag-v1"';
  let serverVersion = 1;

  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const method = (init.method || 'GET').toUpperCase();
    const hdrs = init.headers || {};
    if (method === 'GET') {
      getCount++;
      lastIfNoneMatch = hdrs['If-None-Match'] || null;
      if (lastIfNoneMatch && lastIfNoneMatch === serverEtag && serverBody) {
        return new Response(null, {
          status: 304,
          headers: { ETag: serverEtag, 'X-Vault-Version': String(serverVersion) }
        });
      }
      if (!serverBody) {
        return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
      }
      return new Response(JSON.stringify({ ...serverBody, revision: serverVersion }), {
        status: 200,
        headers: { ETag: serverEtag, 'X-Vault-Version': String(serverVersion), 'Content-Type': 'application/json' }
      });
    }
    if (method === 'PUT') {
      putCount++;
      serverBody = JSON.parse(init.body);
      serverVersion++;
      serverEtag = `"etag-v${serverVersion}"`;
      return new Response(JSON.stringify({ success: true, version: serverVersion, etag: serverEtag }), {
        status: 200,
        headers: { ETag: serverEtag, 'X-Vault-Version': String(serverVersion), 'Content-Type': 'application/json' }
      });
    }
    throw new Error(`Unexpected fetch: ${method} ${url}`);
  };

  try {
    const remotePayload = {
      version: 1,
      updatedAt: '2026-01-05T00:00:00.000Z',
      deviceId: 'other_dev',
      entries: [{
        id: 'rem_1', name: 'Remote Site', url: 'https://remote.example', description: '', iconUrl: '',
        folderIds: [], folderId: null, hiddenFromMain: false, categories: ['News'],
        dateAdded: '2026-01-05T00:00:00.000Z', dateModified: '2026-01-05T00:00:00.000Z',
        visitCount: 0, isFavorite: false
      }],
      folders: [...(stateMod.state.folders || [])],
      tombstones: []
    };
    serverBody = await cryptoMod.encryptPayload(remotePayload, secretKey, 'other_dev');

    syncMod.syncManager.saveConfig({
      enabled: true,
      vaultId,
      secretKey,
      provider: 'custom',
      customEndpoint: 'https://sync.example.workers.dev',
      autoSync: true,
      deviceId: 'dev_test'
    });

    // Sync #1: pulls remote, saves with skipPush (0 schedulePush calls), skips redundant PUT
    await syncMod.syncManager.syncNow();
    assert.equal(getCount, 1);
    assert.equal(putCount, 0, 'Sync #1 must not PUT unchanged remote state');
    assert.equal(schedulePushCalls, 0, 'Remote pull must suppress schedulePush');
    assert.equal(syncMod.syncManager.getConfig().lastEtag, '"etag-v1"');

    // Sync #2: sends If-None-Match, gets 304, performs 0 PUTs
    await syncMod.syncManager.syncNow();
    assert.equal(getCount, 2);
    assert.equal(lastIfNoneMatch, '"etag-v1"');
    assert.equal(putCount, 0, 'Sync #2 on 304 must not PUT');

    // Local dirty edit triggers PUT on next sync
    syncMod.syncManager.markDirty();
    await syncMod.syncManager.syncNow();
    assert.equal(putCount, 1, 'Dirty local state must PUT');
  } finally {
    globalThis.fetch = origFetch;
  }
});

test.after(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});
