const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');

const rootDir = path.resolve(__dirname, '..');
const args = new Set(process.argv.slice(2));
const isWatch = args.has('--watch');
const noEnv = args.has('--no-env') || args.has('--clean');
const shouldMinify = !isWatch && !args.has('--no-minify');

function readSyncWorkerUrlFromEnvFiles() {
  for (const filename of ['.env.local', '.env']) {
    const filePath = path.join(rootDir, filename);
    if (!fs.existsSync(filePath)) continue;
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const match = line.match(/^SYNC_WORKER_URL\s*=\s*(.*)$/);
      if (match) {
        let val = match[1].trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        return val.trim();
      }
    }
  }
  return '';
}

function resolveSyncWorkerUrl() {
  if (noEnv) return '';
  if (typeof process.env.SYNC_WORKER_URL === 'string' && process.env.SYNC_WORKER_URL.trim()) {
    return process.env.SYNC_WORKER_URL.trim();
  }
  return readSyncWorkerUrlFromEnvFiles();
}

async function run() {
  const syncWorkerUrl = resolveSyncWorkerUrl();
  const buildOptions = {
    entryPoints: [path.join(rootDir, 'src/main.ts')],
    bundle: true,
    outfile: path.join(rootDir, 'app.js'),
    format: 'iife',
    target: 'es2020',
    sourcemap: true,
    minify: shouldMinify,
    define: {
      __DEFAULT_SYNC_WORKER_URL__: JSON.stringify(syncWorkerUrl)
    }
  };

  const cssBuildOptions = {
    entryPoints: [path.join(rootDir, 'style.css')],
    bundle: false,
    outfile: path.join(rootDir, 'style.min.css'),
    loader: { '.css': 'css' },
    sourcemap: true,
    minify: shouldMinify
  };

  if (isWatch) {
    const [jsCtx, cssCtx] = await Promise.all([
      esbuild.context(buildOptions),
      esbuild.context(cssBuildOptions)
    ]);
    await Promise.all([jsCtx.watch(), cssCtx.watch()]);
    console.log(
      `[Build] Watching src/main.ts -> app.js & style.css -> style.min.css (minify: ${shouldMinify}, default sync worker: ${syncWorkerUrl ? 'configured' : 'none'})`
    );
  } else {
    await Promise.all([
      esbuild.build(buildOptions),
      esbuild.build(cssBuildOptions)
    ]);
    console.log(
      `[Build] app.js & style.min.css built (minify: ${shouldMinify}, default sync worker: ${syncWorkerUrl ? 'configured' : 'none'})`
    );
  }
}

run().catch((err) => {
  console.error('[Build] Failed:', err);
  process.exit(1);
});
