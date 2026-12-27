import test from 'node:test';
import assert from 'node:assert/strict';
import esbuild from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '..');
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'appdir-wcag-'));

function read(rel) {
  return fs.readFileSync(path.join(rootDir, rel), 'utf8');
}

function hexToRgbTuple(hex) {
  const clean = hex.trim().replace(/^#/, '');
  const normalized = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  assert.match(normalized, /^[0-9a-fA-F]{6}$/, `Expected 6-digit hex color, got "${hex}"`);
  const intVal = parseInt(normalized, 16);
  return [(intVal >> 16) & 255, (intVal >> 8) & 255, intVal & 255];
}

function relativeLuminance(hex) {
  const [r, g, b] = hexToRgbTuple(hex).map(v => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fgHex, bgHex) {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function parseCssVars(cssBlock) {
  const vars = {};
  const re = /(--[a-zA-Z0-9-]+)\s*:\s*([^;]+);/g;
  let m;
  while ((m = re.exec(cssBlock))) {
    vars[m[1]] = m[2].trim();
  }
  return vars;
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

test('base light and dark CSS tokens meet WCAG 2.2 AA contrast (>= 4.5:1 text, >= 3.0:1 borders)', () => {
  const css = read('style.css');
  for (const theme of ['light', 'dark']) {
    const match = css.match(new RegExp(`\\[data-theme="${theme}"\\]\\s*\\{([^}]+)\\}`));
    assert.ok(match, `Missing [data-theme="${theme}"] block`);
    const vars = parseCssVars(match[1]);

    assert.ok(contrastRatio(vars['--text-tertiary'], vars['--bg-primary']) >= 4.5, `${theme} --text-tertiary on --bg-primary < 4.5`);
    assert.ok(contrastRatio(vars['--text-tertiary'], vars['--bg-secondary']) >= 4.5, `${theme} --text-tertiary on --bg-secondary < 4.5`);
    assert.ok(contrastRatio(vars['--accent-fg'], vars['--accent']) >= 4.5, `${theme} --accent-fg on --accent < 4.5`);
    assert.ok(contrastRatio(vars['--on-success'], vars['--success']) >= 4.5, `${theme} --on-success on --success < 4.5`);
    assert.ok(contrastRatio(vars['--accent-text'], vars['--card-bg']) >= 4.5, `${theme} --accent-text on --card-bg < 4.5`);
    assert.ok(contrastRatio(vars['--border'], vars['--bg-secondary']) >= 3.0, `${theme} --border on --bg-secondary < 3.0`);
    assert.ok(contrastRatio(vars['--input-border'], vars['--input-bg']) >= 3.0, `${theme} --input-border on --input-bg < 3.0`);
    assert.ok(contrastRatio(vars['--focus-ring'], vars['--bg-primary']) >= 3.0, `${theme} --focus-ring on --bg-primary < 3.0`);
  }
});

test('all 7 theme presets and Responsive UI polarities pass WCAG 2.2 AA contrast', async () => {
  const mod = await bundleEntry(
    `export { THEME_PRESETS } from ${JSON.stringify(path.join(rootDir, 'src/modules/theme/presets.ts'))};
     export { getResponsiveSurfaceTokens, prefersReducedMotion } from ${JSON.stringify(path.join(rootDir, 'src/responsive-ui/atmosphereService.ts'))};`,
    'theme-a11y.mjs'
  );

  assert.equal(mod.THEME_PRESETS.length, 7);
  for (const preset of mod.THEME_PRESETS) {
    for (const polarity of ['dark', 'light']) {
      const vars = preset[polarity];
      const label = `${preset.id}.${polarity}`;
      assert.ok(contrastRatio(vars['--accent-fg'], vars['--accent']) >= 4.5, `${label} --accent-fg on --accent`);
      assert.ok(contrastRatio(vars['--accent-text'], vars['--card-bg']) >= 4.5, `${label} --accent-text on --card-bg`);
      assert.ok(contrastRatio(vars['--text-tertiary'], vars['--card-bg']) >= 4.5, `${label} --text-tertiary on --card-bg`);
      assert.ok(contrastRatio(vars['--input-border'], vars['--card-bg']) >= 3.0, `${label} --input-border on --card-bg`);
      assert.ok(contrastRatio(vars['--border'], vars['--card-bg']) >= 3.0, `${label} --border on --card-bg`);
      assert.ok(contrastRatio(vars['--focus-ring'], vars['--bg-primary']) >= 3.0, `${label} --focus-ring on --bg-primary`);
    }
  }

  for (const polarity of ['dark', 'light']) {
    const vars = mod.getResponsiveSurfaceTokens(polarity);
    const label = `responsive-ui.${polarity}`;
    assert.ok(contrastRatio(vars['--accent-fg'], vars['--accent']) >= 4.5, `${label} --accent-fg on --accent`);
    assert.ok(contrastRatio(vars['--accent-text'], vars['--card-bg']) >= 4.5, `${label} --accent-text on --card-bg`);
    assert.ok(contrastRatio(vars['--text-tertiary'], vars['--card-bg']) >= 4.5, `${label} --text-tertiary on --card-bg`);
    assert.ok(contrastRatio(vars['--input-border'], vars['--card-bg']) >= 3.0, `${label} --input-border on --card-bg`);
  }

  // SSR/Node guard check
  assert.equal(mod.prefersReducedMotion(), false);
});

test('style.css defines focus-visible, forced-colors, reduced-motion, scroll-padding, sr-only, and 24px targets', () => {
  const css = read('style.css');
  assert.ok(css.includes(':focus-visible'), 'Missing :focus-visible');
  assert.ok(css.includes('@media (forced-colors: active)'), 'Missing forced-colors rule');
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'), 'Missing prefers-reduced-motion block');
  assert.ok(css.includes('scroll-padding-top:'), 'Missing scroll-padding-top');
  assert.ok(css.includes('scroll-padding-bottom:'), 'Missing scroll-padding-bottom');
  assert.ok(css.includes('.sr-only'), 'Missing .sr-only');
  assert.ok(/\.sidebar-action-btn\s*\{[^}]*min-width:\s*24px/s.test(css), '.sidebar-action-btn must be >= 24px');
  assert.ok(/\.sidebar-header-action\s*\{[^}]*min-width:\s*24px/s.test(css), '.sidebar-header-action must be >= 24px');
  assert.ok(/\.icon-card-action-btn\s*\{[^}]*min-width:\s*24px/s.test(css), '.icon-card-action-btn must be >= 24px');
  assert.ok(/\.search-clear-btn\s*\{[^}]*min-width:\s*24px/s.test(css), '.search-clear-btn must be >= 24px');
  assert.ok(/\.tag-chip-remove\s*\{[^}]*min-width:\s*24px/s.test(css), '.tag-chip-remove must be >= 24px');
  assert.ok(/\.card:focus-within\s+\.card-actions\s+\.btn/.test(css), 'Card actions must reveal on :focus-within');
  assert.ok(/\.icon-card:focus-within\s+\.icon-card-actions/.test(css), 'Icon card actions must reveal on :focus-within');
  assert.ok(/\.table-row:focus-within\s+\.table-cell-actions/.test(css), 'Table actions must reveal on :focus-within');
  assert.ok(/\.sidebar-nav-row:focus-within\s+\.sidebar-item-actions/.test(css), 'Sidebar actions must reveal on :focus-within');

  // Verify every outline: none sits inside a :focus:not(:focus-visible) rule or delegates to stretched-link ::after
  const lines = css.split(/\r?\n/);
  lines.forEach((line, idx) => {
    if (/outline:\s*none/.test(line)) {
      const ctx = lines.slice(Math.max(0, idx - 10), idx + 1).join('\n');
      const ok = /:focus:not\(:focus-visible\)/.test(ctx) || /\.bookmark-primary-link:focus-visible/.test(ctx);
      assert.ok(ok, `Bare outline: none at style.css:${idx + 1}`);
    }
  });
});

test('index.html has skip link, live regions, single h1, landmarks, 9 ARIA dialogs, labeled controls, and hidden SVGs', () => {
  const html = read('index.html');
  assert.ok(html.includes('class="skip-link" href="#mainContent"'), 'Missing skip link');
  assert.ok(html.includes('id="a11yLivePolite"'), 'Missing polite live region');
  assert.ok(html.includes('id="a11yLiveAssertive"'), 'Missing assertive live region');
  assert.equal((html.match(/<h1\b/gi) || []).length, 1, 'Expected exactly one <h1>');
  assert.ok(html.includes('<aside class="folders-sidebar" id="foldersSidebar" aria-label="Collections">'), 'Sidebar must be labeled');
  assert.ok(html.includes('<main class="main-content-area" id="mainContent" tabindex="-1">'), 'Main landmark must wrap #grid and #emptyState');
  assert.equal((html.match(/role="dialog"/g) || []).length, 9, 'Expected all 9 modals to have role="dialog"');
  assert.equal((html.match(/aria-modal="true"/g) || []).length, 9, 'Expected all 9 modals to have aria-modal="true"');
  assert.equal((html.match(/<h4\b/gi) || []).length, 0, 'Theme Customizer should not skip from h2 to h4');
  assert.ok(html.includes('<label for="sortSelect" class="sr-only">'), '#sortSelect must have a label');
  assert.ok(html.includes('<label for="entryCategory">'), '#entryCategory must have an associated label');
  assert.ok(html.includes('id="mobileMoreActionsBtn"'), 'Missing mobile overflow menu button');
  assert.ok(html.includes('id="commandPaletteEscBadge"') && /<button[^>]*id="commandPaletteEscBadge"/.test(html), 'ESC badge must be a <button>');

  const svgs = html.match(/<svg\b[^>]*>/g) || [];
  assert.ok(svgs.length > 0, 'Expected SVG elements in index.html');
  for (const svg of svgs) {
    assert.ok(/aria-hidden="true"/.test(svg), `SVG missing aria-hidden="true": ${svg}`);
  }
});

test('extension modal.css and options.html satisfy WCAG 2.2 AA contrast and semantics', () => {
  const extCss = read('src/extension/modal.css');
  assert.equal((extCss.match(/#64748b/gi) || []).length, 0, 'Low-contrast #64748b should be replaced');
  assert.equal((extCss.match(/\.ad-settings-drawer/g) || []).length, 0, 'Unused .ad-settings-drawer CSS should be removed');
  assert.ok(contrastRatio('#94a3b8', '#161c2a') >= 4.5);
  assert.ok(contrastRatio('#ffffff', '#0066cc') >= 4.5);
  assert.ok(contrastRatio('#ffffff', '#005ec2') >= 4.5);
  assert.ok(contrastRatio('#ffffff', '#047857') >= 4.5);
  assert.ok(extCss.includes(':focus-visible'), 'Extension modal.css missing :focus-visible');
  assert.ok(/\.ad-duplicate-drawer\s*\{[^}]*visibility:\s*hidden/s.test(extCss), 'Closed duplicate drawer must set visibility: hidden');
  assert.ok(/\.ad-palette-item:focus-within\s+\.ad-palette-quick-actions/.test(extCss), 'Palette quick actions must reveal on :focus-within');

  const optionsHtml = read('extension/options.html');
  assert.ok(optionsHtml.includes('<main class="container">'), 'options.html missing <main> landmark');
  assert.ok(optionsHtml.includes('aria-hidden="true">📁</div>'), 'options.html logo emoji must be aria-hidden');
  assert.ok(contrastRatio('#ffffff', '#2563eb') >= 4.5, 'options.html primary button >= 4.5:1');
  assert.ok(contrastRatio('#ffffff', '#1d4ed8') >= 4.5, 'options.html primary button hover >= 4.5:1');
  assert.ok(optionsHtml.includes('aria-label="Show Google Gemini API key"'), 'Distinct Gemini key toggle label');
  assert.ok(optionsHtml.includes('aria-label="Show Brave Search API key"'), 'Distinct Brave key toggle label');
  assert.ok(optionsHtml.includes(':focus-visible'), 'options.html missing :focus-visible');
});

test('renderIconButtonHtml enforces non-empty ariaLabel, escapes attributes, and hides decorative icons', async () => {
  const domMod = await bundleEntry(
    `export { renderIconButtonHtml } from ${JSON.stringify(path.join(rootDir, 'src/utils/dom.ts'))};`,
    'dom-a11y.mjs'
  );
  assert.throws(() => domMod.renderIconButtonHtml({ ariaLabel: '   ', iconHtml: '✏️' }));
  const html = domMod.renderIconButtonHtml({
    ariaLabel: 'Edit "GitHub" <app>',
    className: 'btn edit-btn',
    title: 'Edit',
    ariaPressed: true,
    iconHtml: '✏️'
  });
  assert.ok(html.includes('type="button"'));
  assert.ok(html.includes('aria-label="Edit &quot;GitHub&quot; &lt;app&gt;"'));
  assert.ok(html.includes('aria-pressed="true"'));
  assert.ok(html.includes('<span aria-hidden="true">✏️</span>'));
});
