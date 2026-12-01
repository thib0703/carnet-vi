// Tests de bout en bout sur gabarits iPhone (WebKit si disponible, sinon Chromium en émulation mobile).
// Usage : node e2e/e2e.mjs   (sert dist/ sur un port local)
import { chromium, webkit, devices } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const shots = join(root, 'e2e', 'screenshots');
mkdirSync(shots, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = createServer((req, res) => {
  const p = join(dist, decodeURIComponent((req.url || '/').split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(dist) || !existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' });
  res.end(readFileSync(p));
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/`;

let failures = 0, passes = 0;
const ok = (cond, msg) => { if (cond) { passes++; console.log('  ✓', msg); } else { failures++; console.log('  ✗', msg); } };

async function launch() {
  try { const b = await webkit.launch(); return { b, engine: 'webkit' }; } catch { return { b: await chromium.launch(), engine: 'chromium' }; }
}
const { b: browser, engine } = await launch();
console.log(`Moteur : ${engine}`);

const sizes = [
  { name: 'iPhone SE (320)', vp: { width: 320, height: 568 } },
  { name: 'iPhone 13 mini (375)', vp: { width: 375, height: 812 } },
  { name: 'iPhone 15 (393)', vp: { width: 393, height: 852 } },
];
const iphone = devices['iPhone 13'];

async function newCtx(vp) {
  const ctx = await browser.newContext({ ...iphone, viewport: vp, ...(engine === 'chromium' ? {} : {}) });
  if (engine === 'chromium') await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  return ctx;
}
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const smallTargets = (page) => page.evaluate(() => {
  const bad = [];
  for (const el of document.querySelectorAll('button, [role=checkbox], select, input:not([type=file])')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (el.closest('.medals')) continue; // grille décorative, chaque ligne a une zone de 32 px + fiche dédiée
    if (r.height < 32 || r.width < 32) bad.push(`${el.tagName}.${el.className} ${Math.round(r.width)}x${Math.round(r.height)} ${el.textContent?.slice(0, 20)}`);
  }
  return bad;
});

// ---------------------------------------------------------------- 1. rendu et débordement sur chaque taille
for (const s of sizes) {
  console.log(`\n[${s.name}]`);
  const ctx = await newCtx(s.vp);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base);
  await page.waitForSelector('.nextcard');
  for (const [hash, marker] of [['fiche-c3-yasmani', 'Yasmani’s Jewelry Jobs'], ['accueil', 'Prêt pour la suite'], ['checklist', 'Missions'], ['preparer', 'Préparer'], ['plans', 'Plans'], ['bilan', 'Bilan'], ['fiche-kingpin', 'Hit Kingpin Bowling'], ['fiche-28', 'Collect Chemicals for Kyle'], ['fiche-range-saloon', 'Saloon']]) {
    await page.goto(base + '#' + hash);
    await page.waitForSelector(`text=${marker}`);
    ok(await overflow(page) <= 0, `#${hash} sans débordement horizontal`);
    if (s.vp.width === 320) await page.screenshot({ path: join(shots, `${hash}-320.png`), fullPage: false });
  }
  // onglets de fiche
  await page.goto(base + '#fiche-kingpin');
  for (const t of ['Récompenses et déblocages', 'Infos détaillées', 'Sources et fiabilité', 'TAB:Plans', 'TAB:Matériel']) {
    if (t.startsWith('TAB:')) await page.click(`.tabs3 button:has-text("${t.slice(4)}")`); else await page.click(`.foldh:has-text("${t}")`);
    ok(await overflow(page) <= 0, `fiche kingpin section ${t} sans débordement`);
    if (s.vp.width === 375) await page.screenshot({ path: join(shots, `kingpin-${t.replace(/[^A-Za-zé]/g, '')}-375.png`), fullPage: true });
  }
  const small = await smallTargets(page);
  ok(small.length === 0, `zones tactiles ≥ 32 px (${small.slice(0, 3).join(' | ')})`);
  ok(errors.length === 0, `aucune erreur JS (${errors.join(' | ')})`);
  await ctx.close();
}

// ---------------------------------------------------------------- 2. parcours fonctionnel + redémarrage
console.log('\n[Parcours fonctionnel]');
{
  const ctx = await newCtx({ width: 375, height: 812 });
  const page = await ctx.newPage();
  await page.goto(base);
  await page.waitForSelector('.nextcard');
  ok(await page.locator('.nextcard .mapcue:has-text("Check on Jason")').count() === 1, 'prochaine mission : marqueur à chercher sur la carte');
  ok((await page.locator('.bigring b').innerText()) === '24/85', 'progression initiale 24/85');
  ok(await page.locator('text=28,2 %').count() > 0, 'pourcentage 28,2 %');
  ok(await page.locator('text=5/6').count() > 0, 'Moses 5/6');
  ok(await page.locator('text=0/24').count() > 0, 'médailles 0/24');
  await page.screenshot({ path: join(shots, 'accueil-375-full.png'), fullPage: true });

  // vue par personnage
  await page.click('.tabbar button:has-text("Missions")');
  await page.waitForSelector('.viewsw');
  ok(await page.locator('section[aria-label="Moses"] .ordertip').count() === 0, 'sections repliées par défaut (sauf la première)');
  await page.click('section[aria-label="Moses"] .ghead');
  ok(await page.locator('section[aria-label="Moses"] .ordertip').count() === 1, 'section Moses avec conseils d’ordre');
  ok(await page.locator('section[aria-label="Dunk"]').count() === 1 && await page.locator('section[aria-label="Kyle"]').count() === 1, 'une section par personnage');
  await page.screenshot({ path: join(shots, 'missions-contacts-375.png'), fullPage: true });
  await page.click('.viewsw button:has-text("Par catégorie")');
  ok(await page.locator('section[aria-label="Histoire"]').count() === 1, 'bascule vers la vue par catégorie');
  await page.click('.viewsw button:has-text("Par personnage")');
  // coffres : liste, code caché, coche persistante, lien depuis la fiche
  await page.goto(base + '#coffres');
  await page.waitForSelector('.safezone');
  ok(await page.locator('.card.safe').count() >= 30, 'liste des coffres affichée');
  const kp = page.locator('.card.safe', { hasText: 'Kingpin Bowling' });
  ok(await kp.locator('.secret').count() === 0, 'code caché par défaut');
  await kp.locator('button:has-text("Voir le code")').click();
  ok((await kp.locator('.secret').innerText()) === '0300', 'code Kingpin affiché à la demande');
  await kp.locator('.check').first().click();
  await page.fill('#qs', 'perle');
  ok(await page.locator('.card.safe').count() === 3, 'recherche de coffre par zone');
  await page.screenshot({ path: join(shots, 'coffres-375.png'), fullPage: true });
  await page.reload();
  await page.waitForSelector('.safezone');
  ok(await page.locator('.card.safe.done', { hasText: 'Kingpin Bowling' }).count() === 1, 'coffre coché conservé après rechargement');
  await page.goto(base + '#fiche-kingpin');
  await page.waitForSelector('.inmission');
  ok(await page.locator('.inmission .im-safe', { hasText: 'Kingpin' }).count() === 1, 'la fiche montre son coffre');
  ok(await page.locator('.inmission .im-k:has-text("Unique"), .inmission .im-k:has-text("À gagner")').count() === 1, 'la fiche montre les récompenses');
  await page.screenshot({ path: join(shots, 'fiche-kingpin-375.png'), fullPage: true });
  await page.locator('.inmission .im-link').click();
  await page.waitForSelector('.safezone');
  ok(true, 'lien « Tous les coffres » depuis la fiche');
  await page.goto(base + '#accueil');
  // checklist : recherche FR/EN
  await page.click('.tabbar button:has-text("Missions")');
  await page.fill('#q', 'Sultan');
  ok(await page.locator('.item').count() >= 1, 'recherche « Sultan » trouve la fiche');
  await page.fill('#q', 'Chemicals');
  ok(await page.locator('.item .name b:has-text("Produits dangereux")').count() === 1, 'recherche par titre anglais');
  await page.fill('#q', 'Jason');
  ok(await page.locator('.item').count() >= 3, 'recherche par personnage');
  await page.fill('#q', '');
  // filtre
  await page.click('.chip:has-text("En attente")');
  ok(await page.locator('.item').count() === 9, 'filtre En attente = 9 fiches');
  await page.click('.chip:has-text("En attente")');
  await page.click('.chip:has-text("À ne pas rater")');
  const missN = await page.locator('.item').count();
  ok(missN > 5, `filtre Missable (${missN})`);
  await page.click('.chip:has-text("À ne pas rater")');

  // toucher le nom ouvre le guide sans cocher
  await page.locator('.item .name:has-text("Course matinale")').click();
  await page.waitForSelector('text=Breakfast Run (Check on Jason)');
  ok(await page.locator('.seg button[aria-checked=true]').innerText() === 'À faire', 'ouvrir la fiche ne la coche pas');
  // navigation suivante
  await page.click('.navpn .btn:last-child');
  await page.waitForSelector('text=Coffee Break');
  ok(true, 'navigation fiche suivante');
  await page.goBack(); await page.goBack();

  // case de la checklist
  await page.waitForSelector('#q');
  await page.locator('.item:has-text("Course matinale") .check').click();
  ok(await page.locator('.item:has-text("Course matinale")').count() === 0, 'la case valide la fiche (elle passe dans les terminées)');
  await page.locator('section[aria-label="Jason & Lucia — histoire"] .doneToggle').click();
  ok(await page.locator('.item:has-text("Course matinale") .check[aria-checked=true]').count() === 1, 'terminées visibles sur demande, en fin de liste');

  // sous-objectifs dans la fiche
  await page.goto(base + '#fiche-range-market');
  await page.waitForSelector('text=Médailles d’or');
  await page.locator('.subrow .check').first().click();
  ok(await page.locator('.spill:has-text("En cours")').count() === 1, 'sous-objectif partiel ⇒ en cours');
  // préparation
  await page.click('.tabs3 button:has-text("Matériel")');
  await page.locator('.equip .check').first().click();
  ok(await page.locator('.equip .check[aria-checked=true]').count() === 1, 'case de préparation');
  // note + épingle
  await page.click('.tabs3 button:has-text("Guide")');
  await page.fill('textarea[id^=note-]', 'Rejouer le maître demain');
  await page.locator('textarea[id^=note-]').blur();
  await page.click('button[aria-label="Épingler la fiche"]');
  // spoiler
  await page.goto(base + '#fiche-55');
  ok(await page.locator('.secret').count() === 0, 'solution masquée par défaut');
  await page.click('text=Afficher la solution');
  ok(await page.locator('.secret:has-text("2727")').count() === 1, 'bouton Afficher la solution');
  // statut en attente ne retire pas les coches
  await page.goto(base + '#fiche-range-market');
  await page.click('.seg button:has-text("Plus tard")');
  ok(await page.locator('.subrow .check[aria-checked=true]').count() === 1, 'mise en attente conserve la coche partielle');
  await page.waitForTimeout(600);

  // redémarrage
  await page.close();
  const p2 = await ctx.newPage();
  await p2.goto(base + '#fiche-range-market');
  await p2.waitForSelector('text=Médailles d’or');
  ok(await p2.locator('.subrow .check[aria-checked=true]').count() === 1, 'coche conservée après redémarrage');
  ok(await p2.locator('.seg button[aria-checked=true]').innerText() === 'Plus tard', 'statut conservé après redémarrage');
  ok(await p2.inputValue('textarea[id^=note-]') === 'Rejouer le maître demain', 'note conservée après redémarrage');
  await p2.click('.tabs3 button:has-text("Matériel")');
  ok(await p2.locator('.equip .check[aria-checked=true]').count() === 1, 'préparation conservée après redémarrage');
  await p2.goto(base + '#accueil');
  await p2.waitForSelector('.nextcard');
  ok(await p2.locator('text=Revoir :').count() === 1, 'bouton Revoir la dernière fiche');
  ok(await p2.locator('details.fold h3:has-text("Épinglées")').count() === 1, 'fiche épinglée visible sur l’accueil');
  ok((await p2.locator('.bigring b').innerText()) === '25/85', 'compteur après validation de Course matinale (25/85)');

  // bilan : copie
  await p2.goto(base + '#bilan');
  await p2.click('text=Copier mon bilan');
  await p2.waitForTimeout(300);
  const copied = (await p2.locator('.toast').count()) > 0 || (await p2.locator('.dialog textarea').count()) > 0;
  ok(copied, 'Copier mon bilan (presse-papiers ou texte à copier)');
  if (await p2.locator('.dialog').count()) await p2.click('.dialog button:has-text("Fermer")');

  // import : coller un JSON qui décoche une fiche validée ⇒ demande de confirmation, fusion sans perte
  await p2.click('text=Coller un JSON');
  await p2.fill('.dialog textarea', JSON.stringify({ statuses: { '8': 'todo', '9': 'done' } }));
  await p2.click('.dialog button:has-text("Analyser")');
  await p2.waitForSelector('text=Importer cette sauvegarde ?');
  ok(await p2.locator('text=perte de validation').count() >= 1, 'import : régression signalée');
  await p2.click('text=Fusionner (ne décoche rien)');
  await p2.goto(base + '#fiche-8');
  ok(await p2.locator('.seg button[aria-checked=true]').innerText() === 'Faite', 'fusion : validation existante conservée');
  await p2.goto(base + '#fiche-9');
  ok(await p2.locator('.seg button[aria-checked=true]').innerText() === 'Faite', 'fusion : nouvelle validation importée');

  // import invalide
  await p2.goto(base + '#bilan');
  await p2.click('text=Coller un JSON');
  await p2.fill('.dialog textarea', '{pas du json');
  await p2.click('.dialog button:has-text("Analyser")');
  ok(await p2.locator('.dialog [role=alert]').count() === 1, 'import invalide refusé avec message');
  await p2.keyboard.press('Escape');

  // fiche perso
  await p2.click('text=Ajouter une mission ou une note');
  await p2.fill('#ct', 'Trouver la cabane rouge');
  await p2.click('.dialog button[type=submit]');
  ok(await p2.locator('button.card b:has-text("Trouver la cabane rouge")').count() === 1, 'fiche personnelle ajoutée');

  // plans
  await p2.goto(base + '#plans');
  ok(await p2.locator('.schema svg').count() === 1, 'schéma par mission affiché');
  await p2.click('.seg button:has-text("Zones")');
  ok(await p2.locator('.region').count() >= 3, 'carte générale par zones');
  await p2.click('.seg button:has-text("Départ")');
  ok(await p2.locator('text=Manquables encore ouverts').count() === 1, 'récap départ chapitre 3');
  await p2.screenshot({ path: join(shots, 'depart-375.png'), fullPage: true });

  // chapitre 3 : bascule, fiche, choix sans spoil
  await p2.goto(base + '#accueil');
  await p2.click('.chapters button:has-text("Chapitre 3")');
  ok(await p2.locator('.nextcard h3').count() === 1, 'chapitre 3 : carte « À faire maintenant »');
  ok(await p2.locator('text=Ordinateur de Vanessa').count() >= 1, 'chapitre 3 : manquables visibles');
  await p2.screenshot({ path: join(shots, 'accueil-ch3-375.png'), fullPage: true });
  await p2.goto(base + '#fiche-c3-s03');
  await p2.waitForSelector('text=Tes choix');
  ok(await p2.locator('text=Voir les conséquences').count() === 2, 'choix : conséquences masquées (sans spoil)');
  await p2.locator('text=Voir les conséquences').first().click();
  ok(await p2.locator('.choicecard li').count() >= 2, 'choix : conséquences révélées à la demande');
  ok(await overflow(p2) <= 0, 'fiche chapitre 3 sans débordement');
  await p2.screenshot({ path: join(shots, 'fiche-c3-375.png'), fullPage: true });
  await p2.goto(base + '#fiche-c3-laptop');
  ok(await p2.locator('.secret').count() === 0, 'code du garage masqué par défaut');
  await p2.goto(base + '#checklist');
  await p2.waitForSelector('#q');
  ok(await p2.locator('.ghead:has-text("Le casse du cartel")').count() === 1, 'checklist chapitre 3');
  await p2.click('.chapters button:has-text("Chapitre 2")');

  // réinitialisation avec confirmation
  await p2.goto(base + '#bilan');
  await p2.click('text=Réinitialiser la progression');
  await p2.click('.dialog button:has-text("Continuer")');
  await p2.click('text=Oui, tout réinitialiser');
  await p2.goto(base + '#accueil');
  ok((await p2.locator('.bigring b').innerText()) === '24/85', 'réinitialisation ⇒ état initial + confirmations');
  await ctx.close();
}

await browser.close();
server.close();
console.log(`\n${passes} réussis, ${failures} échec(s)`);
process.exit(failures ? 1 : 0);
