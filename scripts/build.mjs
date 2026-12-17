import { build } from 'esbuild';
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (!process.argv.includes('--skip-art')) {
  execFileSync('python3', ['scripts/prepare_art.py'], { cwd: root, stdio: 'inherit' });
  execFileSync('python3', ['scripts/prepare_bull.py'], { cwd: root, stdio: 'inherit' });
  execFileSync('python3', ['scripts/prepare_dog.py'], { cwd: root, stdio: 'inherit' });
  execFileSync('python3', ['-B', 'scripts/prepare_mum.py'], { cwd: root, stdio: 'inherit' });
  execFileSync('python3', ['-B', 'scripts/prepare_flipflop.py'], { cwd: root, stdio: 'inherit' });
  execFileSync('python3', ['-B', 'scripts/prepare_teacher.py'], { cwd: root, stdio: 'inherit' });
  execFileSync('python3', ['-B', 'scripts/prepare_patio.py'], { cwd: root, stdio: 'inherit' });
  execFileSync('python3', ['scripts/prepare_stork.py'], { cwd: root, stdio: 'inherit' });
  execFileSync('python3', ['scripts/prepare_countryside.py'], { cwd: root, stdio: 'inherit' });
}
const result = await build({
  absWorkingDir: root,
  entryPoints: ['src/main.js'],
  bundle: true,
  loader: { '.jpg': 'dataurl', '.png': 'dataurl' },
  minify: true,
  format: 'iife',
  target: ['es2020'],
  legalComments: 'none',
  write: false,
});
const js = result.outputFiles[0].text.replaceAll('</script', '<\\/script');
const css = await readFile(path.join(root, 'src/style.css'), 'utf8');
const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">
  <meta name="theme-color" content="#17223b">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <link rel="icon" type="image/png" href="./favicon.png">
  <link rel="manifest" href="./manifest.webmanifest">
  <link rel="apple-touch-icon" href="./favicon.png">
  <meta name="description" content="Join Claudia in an original, cheerful pixel-art arcade adventure through Ajalvir.">
  <title>Claudia's Ajalvir Adventure</title>
  <style>${css}</style>
</head>
<body>
  <main id="game-shell" aria-label="Claudia's Ajalvir Adventure">
    <div id="game-container"></div>
    <div id="loading" role="status"><div class="loading-star">★</div><strong>Planting a little adventure…</strong></div>
    <div id="touch-controls" aria-hidden="true" aria-label="Touch game controls"></div>
  </main>
  <noscript>This game needs JavaScript enabled.</noscript>
  <script src="https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js" crossorigin="anonymous"></script>
  <script>
    if (!window.Phaser) {
      document.getElementById('loading').innerHTML = '<div class="loading-error"><h1>One little cloud got in the way</h1><p>Phaser could not load from its CDN. Check your internet connection and content blocker, then reload.</p><button onclick="location.reload()">Try again</button></div>';
    }
  </script>
  <script>if (window.Phaser) { ${js} }</script>
  <script>if ('serviceWorker' in navigator) navigator.serviceWorker.register('./service-worker.js').catch(() => {});</script>
</body>
</html>
`;
await mkdir(path.join(root, 'dist'), { recursive: true });
await writeFile(path.join(root, 'index.html'), html);
await writeFile(path.join(root, 'dist/index.html'), html);
const pwaDir = path.join(root, 'src/pwa');
const distDir = path.join(root, 'dist');
const manifest = await readFile(path.join(pwaDir, 'manifest.webmanifest'));
const worker = await readFile(path.join(pwaDir, 'service-worker.js'), 'utf8');
const icons = ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
const favicon = await readFile(path.join(root, 'img/favicon.png'));
const hash = createHash('sha256').update(html).update(manifest).update(worker).update(favicon);
await mkdir(path.join(distDir, 'icons'), { recursive: true });
await copyFile(path.join(root, 'img/favicon.png'), path.join(root, 'favicon.png'));
await copyFile(path.join(root, 'img/favicon.png'), path.join(distDir, 'favicon.png'));
for (const icon of icons) {
  const source = path.join(pwaDir, 'icons', icon);
  hash.update(await readFile(source));
  await copyFile(source, path.join(distDir, 'icons', icon));
}
await writeFile(path.join(distDir, 'manifest.webmanifest'), manifest);
await writeFile(path.join(distDir, 'service-worker.js'), worker.replace('__BUILD_VERSION__', hash.digest('hex').slice(0, 16)));
console.log(`Built index.html and dist/index.html (${(Buffer.byteLength(html) / 1024).toFixed(0)} KiB; Phaser via CDN)`);
