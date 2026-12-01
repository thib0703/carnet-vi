// Construit dist/ : une page autonome (JS + CSS inline), manifeste PWA, service worker hors ligne et icônes.
// Usage : node scripts/build.mjs
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist');
mkdirSync(out, { recursive: true });

const res = await build({
  entryPoints: [join(root, 'src/main.tsx')],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: ['safari15', 'es2020'],
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  legalComments: 'none',
  logLevel: 'warning',
});
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = readFileSync(join(root, 'src/ui/styles.css'), 'utf8');
const version = createHash('sha256').update(js + css + (existsSync(join(root, 'public/img')) ? readdirSync(join(root, 'public/img')).join() : '')).digest('hex').slice(0, 10);

const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0d0a1f">
<meta name="color-scheme" content="dark">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Carnet VI">
<meta name="description" content="Compagnon de progression hors ligne pour le chapitre 2 de GTA VI.">
<title>Carnet VI</title>
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="icon" href="icon-192.png">
<style>${css}</style>
</head>
<body>
<div id="root"><div style="padding:40px 20px;color:#b8b1d9;font:16px -apple-system,sans-serif">Chargement du carnet…</div></div>
<noscript><p style="color:#fff;padding:20px">Active JavaScript pour utiliser Carnet VI.</p></noscript>
<script>${js}</script>
</body>
</html>
`;
writeFileSync(join(out, 'index.html'), html);

writeFileSync(join(out, 'manifest.webmanifest'), JSON.stringify({
  name: 'Carnet VI — compagnon chapitre 2',
  short_name: 'Carnet VI',
  lang: 'fr',
  start_url: './',
  scope: './',
  display: 'standalone',
  orientation: 'portrait',
  background_color: '#0d0a1f',
  theme_color: '#0d0a1f',
  icons: [
    { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
  ],
}, null, 2));

mkdirSync(join(out, 'img'), { recursive: true });
const imgs = existsSync(join(root, 'public/img')) ? readdirSync(join(root, 'public/img')).filter((f) => f.endsWith('.webp')) : [];
for (const f of imgs) copyFileSync(join(root, 'public/img', f), join(out, 'img', f));
const imgList = imgs.map((f) => `'./img/${f}'`).join(', ');
writeFileSync(join(out, 'sw.js'), `// Carnet VI ${version} — cache hors ligne (aucune donnée envoyée).
const CACHE = 'carnet-vi-${version}';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', ${imgList}];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match('./index.html'))));
});
`);

for (const f of ['icon-192.png', 'icon-512.png', 'apple-touch-icon.png']) {
  const src = join(root, 'public', f);
  if (existsSync(src)) copyFileSync(src, join(out, f));
  else console.warn(`Icône manquante : public/${f} (lance npm run icons)`);
}
console.log(`dist/ prêt — version ${version}, index.html ${(html.length / 1024).toFixed(0)} Ko`);
