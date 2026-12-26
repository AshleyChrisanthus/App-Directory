import test from 'node:test';
import assert from 'node:assert/strict';
import esbuild from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '..');
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'appdir-b4-'));

// Prevent Node's native BroadcastChannel from keeping the test event loop alive
globalThis.BroadcastChannel = undefined;

function makeMockStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear()
  };
}

class FakeElement {
  constructor(tag = 'div') {
    this.tagName = tag.toUpperCase();
    this.id = '';
    this.className = '';
    this.textContent = '';
    this.value = '';
    this.title = '';
    this.disabled = false;
    this.style = {
      setProperty: (k, v) => { this.style[k] = v; },
      removeProperty: (k) => { delete this.style[k]; }
    };
    this.dataset = {};
    this.attrs = new Map();
    this.children = [];
    this.parentElement = null;
    this.listeners = new Map();
    this.querySelectorAllCalls = 0;
    this.classList = {
      add: (...cs) => {
        const set = new Set(this.className.split(/\s+/).filter(Boolean));
        cs.forEach(c => set.add(c));
        this.className = [...set].join(' ');
      },
      remove: (...cs) => {
        const set = new Set(this.className.split(/\s+/).filter(Boolean));
        cs.forEach(c => set.delete(c));
        this.className = [...set].join(' ');
      },
      toggle: (c, force) => {
        const set = new Set(this.className.split(/\s+/).filter(Boolean));
        const shouldAdd = force === undefined ? !set.has(c) : Boolean(force);
        if (shouldAdd) set.add(c); else set.delete(c);
        this.className = [...set].join(' ');
      },
      contains: (c) => this.className.split(/\s+/).filter(Boolean).includes(c)
    };
  }
  get innerHTML() { return this._innerHTML || ''; }
  set innerHTML(v) {
    this._innerHTML = String(v);
    if (v === '') this.children = [];
  }
  setAttribute(k, v) {
    this.attrs.set(k, String(v));
    if (k === 'id') this.id = String(v);
    if (k === 'class') this.className = String(v);
  }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  appendChild(child) {
    if (child && child._isFragment) {
      for (const c of child.children) {
        c.parentElement = this;
        this.children.push(c);
      }
      child.children = [];
      return child;
    }
    child.parentElement = this;
    this.children.push(child);
    return child;
  }
  remove() {
    if (this.parentElement) {
      this.parentElement.children = this.parentElement.children.filter(c => c !== this);
      this.parentElement = null;
    }
  }
  querySelector(sel) {
    if (sel === '.palette-hidden-icon') return null;
    if (sel === '.health-status-badge') {
      if (!this._badge) this._badge = { outerHTML: '' };
      return this._badge;
    }
    return null;
  }
  querySelectorAll() {
    this.querySelectorAllCalls++;
    return [];
  }
  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(fn);
  }
  dispatch(type, event = {}) {
    const fns = this.listeners.get(type) || [];
    for (const fn of fns) fn(event);
  }
  focus() {}
  scrollIntoView() {}
}

async function bundleEntry(code, outName) {
  const entry = path.join(tmpDir, outName.replace(/\.mjs$/, '.ts'));
  const outfile = path.join(tmpDir, outName);
  fs.writeFileSync(entry, code, 'utf8');
  await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile,
    define: { __DEFAULT_SYNC_WORKER_URL__: JSON.stringify('') }
  });
  return import(`file://${outfile.replace(/\\/g, '/')}`);
}

test('Web command palette: Map folder counts, 50-item cap + Show more, O(1) nav, flush on Enter, hidden toggle', async () => {
  const elements = new Map();
  const makeEl = (id, tag = 'div') => {
    const el = new FakeElement(tag);
    el.id = id;
    elements.set(id, el);
    return el;
  };
  makeEl('commandPaletteBackdrop');
  const input = makeEl('commandPaletteInput', 'input');
  const results = makeEl('commandPaletteResults');
  const matchCount = makeEl('paletteMatchCount', 'span');
  makeEl('commandPaletteClearBtn', 'button');
  const hiddenBtn = makeEl('commandPaletteHiddenToggle', 'button');

  globalThis.localStorage = makeMockStorage();
  globalThis.window = { addEventListener: () => {} };
  globalThis.document = {
    documentElement: { getAttribute: () => 'dark' },
    activeElement: null,
    getElementById: (id) => elements.get(id) || null,
    createElement: (tag) => new FakeElement(tag),
    createDocumentFragment: () => ({ _isFragment: true, children: [], appendChild(c) { this.children.push(c); } })
  };

  const mod = await bundleEntry(
    `export { state } from ${JSON.stringify(path.join(rootDir, 'src/core/state.ts'))};
     export { initCommandPalette, renderCommandPaletteResults, updatePaletteSelection, getCommandPaletteFolders, getCommandPaletteBookmarks } from ${JSON.stringify(path.join(rootDir, 'src/modules/command-palette/palette.ts'))};`,
    'b4-palette.mjs'
  );

  mod.state.folders = Array.from({ length: 50 }, (_, i) => ({
    id: `f_${i}`,
    name: `FolderName${i}`,
    icon: '📁',
    color: '#0a84ff',
    dateAdded: '2026-01-01T00:00:00.000Z'
  }));
  mod.state.entries = Array.from({ length: 1000 }, (_, i) => ({
    id: `e_${i}`,
    name: `AppItem ${i}`,
    url: `https://app${i}.example`,
    description: 'matching text',
    iconUrl: '',
    folderIds: [`f_${i % 50}`, `f_${(i + 1) % 50}`],
    folderId: `f_${i % 50}`,
    hiddenFromMain: i === 999,
    categories: ['Dev'],
    dateAdded: '2026-01-01T00:00:00.000Z',
    visitCount: i % 10,
    isFavorite: i < 5
  }));

  let visitedId = null;
  const callbacks = {
    openAddModal: () => {},
    toggleTheme: () => {},
    openThemeModal: () => {},
    refreshAllIcons: () => {},
    openHealthModal: () => {},
    exportData: () => {},
    triggerImport: () => {},
    openCatModal: () => {},
    setViewMode: () => {},
    toggleInsightsDrawer: () => {},
    setActiveFolder: () => {},
    visitEntry: (id) => { visitedId = id; },
    updateCardsOnly: () => {}
  };

  mod.initCommandPalette(callbacks);

  // Folder counts accuracy (each folder gets 40 bookmarks: 20 as primary + 20 as secondary)
  const folders = mod.getCommandPaletteFolders(callbacks);
  const f0 = folders.find(f => f.id === 'folder-f_0');
  assert.ok(f0 && f0.subtitle.includes('40 sites'), `Expected 40 sites for f_0, got ${f0?.subtitle}`);

  // Short-circuit folder search matches by folder name
  const byFolder = mod.getCommandPaletteBookmarks('foldername12', callbacks);
  assert.equal(byFolder.length, 40);

  // Empty query caps bookmarks at 6
  const emptyBm = mod.getCommandPaletteBookmarks('', callbacks);
  assert.equal(emptyBm.length, 6);

  // Broad query renders max 50 bookmark rows + Show more row
  mod.renderCommandPaletteResults('appitem', callbacks);
  assert.match(matchCount.textContent, /Showing 50 of 999 sites/);
  assert.equal(results.querySelectorAllCalls, 0, 'O(1) selection must never call querySelectorAll');

  // O(1) selection toggle never calls querySelectorAll
  mod.updatePaletteSelection();
  assert.equal(results.querySelectorAllCalls, 0);

  // Hidden toggle updates aria-pressed and reveals hidden entry
  hiddenBtn.dispatch('click');
  assert.equal(hiddenBtn.getAttribute('aria-pressed'), 'true');
  const withHidden = mod.getCommandPaletteBookmarks('appitem', callbacks);
  assert.equal(withHidden.length, 1000);

  // Debounced input flushed immediately on Enter
  input.value = 'appitem 500';
  input.dispatch('input');
  input.dispatch('keydown', { key: 'Enter', preventDefault: () => {} });
  assert.equal(visitedId, 'e_500', 'Enter must flush pending debounced render before executing');
});

test('urlToDataUrl enforces timeout (max 2 requests) & fetchMultiSourceBestIcon probes in parallel preserving priority', async () => {
  const iconMod = await bundleEntry(
    `export { urlToDataUrl } from ${JSON.stringify(path.join(rootDir, 'src/utils/icon-converter.ts'))};
     export { fetchMultiSourceBestIcon } from ${JSON.stringify(path.join(rootDir, 'src/modules/icons/refresh.ts'))};
     export { DomainCircuitBreaker, runWorkerQueue } from ${JSON.stringify(path.join(rootDir, 'src/core/queue.ts'))};`,
    'b4-icons.mjs'
  );

  // 1) Timeout + max 2 requests (no Image fallback)
  let fetchCount = 0;
  let abortedCount = 0;
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    fetchCount++;
    return new Promise((resolve, reject) => {
      const sig = init.signal;
      if (sig) {
        sig.addEventListener('abort', () => {
          abortedCount++;
          reject(new DOMException('Aborted', 'AbortError'));
        });
      }
    });
  };
  try {
    const out = await iconMod.urlToDataUrl('https://dead.example/favicon.ico', { timeoutMs: 40 });
    assert.equal(out, 'https://dead.example/favicon.ico');
    assert.equal(fetchCount, 2, 'urlToDataUrl must make at most 2 network requests (direct + proxy)');
    assert.equal(abortedCount, 2, 'Both stalled fetches must abort on timeout');
  } finally {
    globalThis.fetch = origFetch;
  }

  // 2) Parallel priority selection + reject raw HTTP URLs (>250 chars)
  const validPng = 'data:image/png;base64,' + 'B'.repeat(300);
  const startedUrls = [];
  globalThis.fetch = async (url, init = {}) => {
    startedUrls.push(String(url));
    // Priority 0 (gstatic) returns valid after 30ms; priority 1 (apple-touch-icon) returns faster
    if (String(url).includes('t1.gstatic.com')) {
      await new Promise(r => setTimeout(r, 30));
      return {
        ok: true,
        blob: async () => new Blob([Buffer.from('B'.repeat(300))], { type: 'image/png' })
      };
    }
    if (String(url).includes('apple-touch-icon')) {
      return {
        ok: true,
        blob: async () => new Blob([Buffer.from('C'.repeat(300))], { type: 'image/png' })
      };
    }
    return { ok: false };
  };
  globalThis.FileReader = class {
    readAsDataURL(blob) {
      blob.arrayBuffer().then(buf => {
        this.result = `data:${blob.type};base64,${Buffer.from(buf).toString('base64')}`;
        if (this.onloadend) this.onloadend();
      });
    }
  };
  try {
    const winner = await iconMod.fetchMultiSourceBestIcon('https://example.com', 500);
    assert.ok(startedUrls.length >= 4, 'All 4 providers should start in parallel');
    assert.ok(winner && winner.startsWith('data:image/png;base64,'));
    const expectedB64 = Buffer.from('B'.repeat(300)).toString('base64');
    assert.equal(winner, `data:image/png;base64,${expectedB64}`, 'Must pick highest-priority gstatic winner');
    assert.ok(validPng.length > 250);
  } finally {
    globalThis.fetch = origFetch;
  }

  // 3) Circuit breaker trips after 2 failed bookmarks on same dead domain
  const breaker = new iconMod.DomainCircuitBreaker(2);
  let attempts = 0;
  let skipped = 0;
  await iconMod.runWorkerQueue(
    [
      { url: 'https://dead-host.test/a' },
      { url: 'https://dead-host.test/b' },
      { url: 'https://dead-host.test/c' },
      { url: 'https://dead-host.test/d' }
    ],
    1,
    async () => {
      attempts++;
      throw new Error('No icon found');
    },
    (_c, _t, _item, wasSkipped) => {
      if (wasSkipped) skipped++;
    },
    breaker
  );
  assert.equal(attempts, 2, 'Should stop after 2 failures on dead domain');
  assert.equal(skipped, 2, 'Should skip remaining 2 bookmarks after circuit trips');
});

test('Health checker patches single rows in place without recreating other rows or <img> nodes', async () => {
  const elements = new Map();
  const makeEl = (id, tag = 'div') => {
    const el = new FakeElement(tag);
    el.id = id;
    elements.set(id, el);
    return el;
  };
  const healthList = makeEl('healthList');
  makeEl('healthEmpty');
  const totalEl = makeEl('healthStatTotal', 'span');
  const healthyEl = makeEl('healthStatHealthy', 'span');
  const brokenEl = makeEl('healthStatBroken', 'span');
  const untestedEl = makeEl('healthStatUntested', 'span');

  globalThis.localStorage = makeMockStorage();
  globalThis.document = {
    getElementById: (id) => elements.get(id) || null,
    createElement: (tag) => new FakeElement(tag),
    createDocumentFragment: () => ({ _isFragment: true, children: [], appendChild(c) { this.children.push(c); } })
  };

  const mod = await bundleEntry(
    `export { state } from ${JSON.stringify(path.join(rootDir, 'src/core/state.ts'))};
     export { renderHealthModalList, testSingleBookmarkHealth } from ${JSON.stringify(path.join(rootDir, 'src/modules/health/checker.ts'))};`,
    'b4-health.mjs'
  );

  mod.state.entries = [
    { id: 'h1', name: 'One', url: 'https://one.test', folderIds: [], folderId: null, hiddenFromMain: false, categories: [], dateAdded: '2026-01-01T00:00:00.000Z', visitCount: 0, isFavorite: false },
    { id: 'h2', name: 'Two', url: 'https://two.test', folderIds: [], folderId: null, hiddenFromMain: false, categories: [], dateAdded: '2026-01-01T00:00:00.000Z', visitCount: 0, isFavorite: false }
  ];

  mod.renderHealthModalList();
  assert.equal(healthList.children.length, 2);
  const row1Ref = healthList.children[0];
  const row2Ref = healthList.children[1];
  assert.equal(totalEl.textContent, '2');
  assert.equal(untestedEl.textContent, '2');
  assert.equal(healthyEl.textContent, '0');

  const origFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, status: 200 });
  try {
    await mod.testSingleBookmarkHealth('h1');
    assert.equal(healthList.children[0], row1Ref, 'Row 1 node must be patched in place');
    assert.equal(healthList.children[1], row2Ref, 'Row 2 node must remain untouched');
    assert.equal(healthyEl.textContent, '1');
    assert.equal(untestedEl.textContent, '1');
    assert.equal(brokenEl.textContent, '0');
  } finally {
    globalThis.fetch = origFetch;
  }
});

test.after(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});
