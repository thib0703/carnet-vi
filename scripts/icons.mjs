// Génère les icônes PNG à partir d’un dessin SVG original (anneau néon + coche + étoile).
// Aucun logo ni asset du jeu. Usage : node scripts/icons.mjs (Chrome via Playwright).
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
mkdirSync(join(root, 'public'), { recursive: true });
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs>
 <radialGradient id="bg" cx=".75" cy=".15" r="1"><stop offset="0" stop-color="#3a1557"/><stop offset=".55" stop-color="#160f35"/><stop offset="1" stop-color="#0b0820"/></radialGradient>
 <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2fe0ff"/><stop offset=".5" stop-color="#9d6bff"/><stop offset="1" stop-color="#ff4fa3"/></linearGradient>
 <filter id="g"><feGaussianBlur stdDeviation="10"/></filter>
</defs>
<rect width="512" height="512" fill="url(#bg)"/>
<circle cx="256" cy="268" r="150" fill="none" stroke="url(#ring)" stroke-width="40" stroke-linecap="round" stroke-dasharray="760 1000" transform="rotate(-120 256 268)" filter="url(#g)" opacity=".8"/>
<circle cx="256" cy="268" r="150" fill="none" stroke="url(#ring)" stroke-width="30" stroke-linecap="round" stroke-dasharray="760 1000" transform="rotate(-120 256 268)"/>
<path d="M188 272l48 46 96-104" fill="none" stroke="#fff" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M392 96l10 26 26 10-26 10-10 26-10-26-26-10 26-10z" fill="#ffc94d"/>
</svg>`;
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size] of [['icon-512.png', 512], ['icon-192.png', 192], ['apple-touch-icon.png', 180]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
  await page.screenshot({ path: join(root, 'public', name), omitBackground: false });
}
await browser.close();
console.log('Icônes générées dans public/');
