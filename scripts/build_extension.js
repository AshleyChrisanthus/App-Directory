const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');

const rootDir = path.resolve(__dirname, '..');
const args = new Set(process.argv.slice(2));
const isWatch = args.has('--watch');
const shouldMinify = !isWatch && !args.has('--no-minify');

const minifyCssTextPlugin = {
  name: 'minify-css-text',
  setup(build) {
    build.onLoad({ filter: /\.css$/ }, async (onLoadArgs) => {
      const raw = await fs.promises.readFile(onLoadArgs.path, 'utf8');
      const result = await esbuild.transform(raw, {
        loader: 'css',
        minify: shouldMinify
      });
      return {
        contents: result.code,
        loader: 'text'
      };
    });
  }
};

async function run() {
  const buildOptions = {
    entryPoints: [
      path.join(rootDir, 'src/extension/background.ts'),
      path.join(rootDir, 'src/extension/content.ts'),
      path.join(rootDir, 'src/extension/bridge.ts'),
      path.join(rootDir, 'src/extension/options.ts')
    ],
    bundle: true,
    outdir: path.join(rootDir, 'extension/dist'),
    target: 'chrome100',
    sourcemap: true,
    minify: shouldMinify,
    plugins: [minifyCssTextPlugin]
  };

  if (isWatch) {
    const ctx = await esbuild.context(buildOptions);
    await ctx.watch();
    console.log(`[Build Extension] Watching extension scripts (minify: ${shouldMinify})`);
  } else {
    await esbuild.build(buildOptions);
    console.log(`[Build Extension] Bundled extension scripts into extension/dist (minify: ${shouldMinify})`);
  }
}

run().catch((err) => {
  console.error('[Build Extension] Failed:', err);
  process.exit(1);
});
