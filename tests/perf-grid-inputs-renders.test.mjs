import test from 'node:test';
import assert from 'node:assert/strict';
import esbuild from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '..');
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'appdir-b3-'));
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
    this._innerHTML = '';
    this.style = {
      setProperty: (k, v) => { this.style[k] = v; },
      removeProperty: (k) => { delete this.style[k]; }
    };
    this.attrs = new Map();
    this.children = [];
    this.parentElement = null;
    this.listeners = new Map();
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
  get innerHTML() { return this._innerHTML; }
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
  insertBefore(node, ref) {
    const idx = this.children.indexOf(ref);
    const items = node && node._isFragment ? node.children.splice(0) : [node];
    for (const item of items) item.parentElement = this;
    if (idx === -1) this.children.push(...items);
    else this.children.splice(idx, 0, ...items);
    return node;
  }
  remove() {
    if (this.parentElement) {
      this.parentElement.children = this.parentElement.children.filter(c => c !== this);
      this.parentElement = null;
    }
  }
  querySelector(sel) {
    if (sel.startsWith('#')) {
      const id = sel.slice(1);
      for (const c of this.children) {
        if (c.id === id) return c;
        const found = c.querySelector?.(sel);
        if (found) return found;
      }
    }
    return null;
  }
  querySelectorAll() { return []; }
  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(fn);
  }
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

test('debounce coalesces rapid calls, cancel() drops pending, flush() executes immediately', async () => {
  const domMod = await bundleEntry(
    `export { debounce } from ${JSON.stringify(path.join(rootDir, 'src/utils/dom.ts'))};`,
    'dom.mjs'
  );
  let calls = [];
  const fn = domMod.debounce((v) => calls.push(v), 60);
  fn('a');
  fn('ap');
  fn('app');
  assert.deepEqual(calls, []);
  fn.flush();
  assert.deepEqual(calls, ['app']);

  fn('x');
  fn.cancel();
  await new Promise(r => setTimeout(r, 90));
  assert.deepEqual(calls, ['app']);

  fn('ok');
  await new Promise(r => setTimeout(r, 90));
  assert.deepEqual(calls, ['app', 'ok']);
});

test('renderCardsOnly paginates 1,000 bookmarks to 48 cards with zero per-item listeners & category cache works', async () => {
  const elements = new Map();
  const makeEl = (id, tag = 'div') => {
    const el = new FakeElement(tag);
    el.id = id;
    elements.set(id, el);
    return el;
  };
  const grid = makeEl('grid', 'main');
  makeEl('emptyState');
  const statsText = makeEl('statsText', 'span');
  const headerCountBadge = makeEl('headerCountBadge', 'span');
  makeEl('activeCatFilterBanner');
  makeEl('activeCatFilterBannerLeft');
  makeEl('searchInput', 'input').value = '';
  makeEl('sortSelect', 'select').value = 'dateAdded-desc';

  globalThis.localStorage = makeMockStorage();
  globalThis.window = {
    innerWidth: 1440,
    requestAnimationFrame: (cb) => setTimeout(cb, 0),
    cancelAnimationFrame: (id) => clearTimeout(id)
  };
  globalThis.document = {
    documentElement: { getAttribute: () => 'dark' },
    getElementById: (id) => elements.get(id) || null,
    createElement: (tag) => new FakeElement(tag),
    createDocumentFragment: () => ({ _isFragment: true, children: [], appendChild(c) { this.children.push(c); } })
  };

  const mod = await bundleEntry(
    `export { state } from ${JSON.stringify(path.join(rootDir, 'src/core/state.ts'))};
     export { renderCardsOnly, appendNextGridPage } from ${JSON.stringify(path.join(rootDir, 'src/modules/bookmarks/render.ts'))};
     export { getAllCategories, invalidateCategoryCache, getUsedCategories } from ${JSON.stringify(path.join(rootDir, 'src/modules/categories/manager.ts'))};`,
    'b3-bundle.mjs'
  );

  mod.state.entries = Array.from({ length: 1000 }, (_, i) => ({
    id: `bm_${i}`,
    name: `Bookmark ${i}`,
    url: `https://site${i}.example`,
    description: `Description ${i}`,
    iconUrl: '',
    folderIds: [],
    folderId: null,
    hiddenFromMain: false,
    categories: [i % 2 === 0 ? 'Dev' : 'CustomCat'],
    dateAdded: new Date(1700000000000 + i * 1000).toISOString(),
    visitCount: i % 5,
    isFavorite: false
  }));
  mod.state.folders = [];
  mod.state.currentViewMode = 'cards';
  mod.state.activeFolderId = 'all';

  mod.renderCardsOnly();

  const cardEls = grid.children.filter(c => c.className.startsWith('card'));
  assert.equal(cardEls.length, 48, 'Initial cards render must be capped at 48');
  assert.equal(statsText.textContent, '1000 sites', 'Stats must still report full total');
  assert.equal(headerCountBadge.textContent, '1000');
  assert.equal(grid.querySelector('#gridLoadMoreSentinel')?.id, 'gridLoadMoreSentinel');

  // Verify zero per-item listeners on rendered cards
  for (const card of cardEls) {
    assert.equal(card.listeners.size, 0, 'Individual cards must have zero attached listeners');
  }
  assert.ok(grid.listeners.has('click'), '#grid must have delegated click listener');
  assert.ok(grid.listeners.has('dragstart'), '#grid must have delegated dragstart listener');
  assert.ok(grid.listeners.has('mousemove'), '#grid must have delegated mousemove listener');

  // Appending next page grows rendered count by 48
  const added = mod.appendNextGridPage();
  assert.equal(added, 48);
  const afterAppend = grid.children.filter(c => c.className.startsWith('card'));
  assert.equal(afterAppend.length, 96);

  // Category cache returns same array reference until invalidated
  const cats1 = mod.getAllCategories();
  const cats2 = mod.getAllCategories();
  assert.equal(cats1, cats2, 'Category cache should return cached reference');
  assert.ok(cats1.includes('CustomCat'));
  mod.state.entries.push({
    ...mod.state.entries[0],
    id: 'bm_new',
    categories: ['BrandNewCat']
  });
  // Before invalidation: still cached
  assert.ok(!mod.getAllCategories().includes('BrandNewCat'));
  mod.invalidateCategoryCache();
  assert.ok(mod.getAllCategories().includes('BrandNewCat'));
});

test.after(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});
