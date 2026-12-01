import { describe, expect, test } from 'bun:test';
import raw from '../data/missions.json';
import { CATALOG as full } from '../src/domain/data';
import { chapterView } from '../src/domain/catalog';
const cat = chapterView(full, 2);
import { GUIDES } from '../src/domain/guides';
import {
  addCustom, checkAllSubs, displayStatus, initialProgress, reconcile, removeCustom, setStatus,
  toggleDone, togglePrep, toggleSub, setNote, togglePin,
} from '../src/domain/progress';
import { computeStats, nextStory, rankNext, departureReport, blockers } from '../src/domain/stats';
import { applyImport, bilanText, exportJson, migrate, parseImport } from '../src/domain/importExport';
import { MemoryKV, loadProgress, saveProgress, KEY, BACKUP_KEY, clearProgress } from '../src/storage/storage';
import type { Catalog, RawCatalog } from '../src/domain/types';
import { buildCatalog, subIds } from '../src/domain/catalog';

describe('catalogue', () => {
  test('103 fiches importées exactement une fois, 89 sous-objectifs', () => {
    expect(cat.missions.length).toBe(103);
    expect(new Set(cat.missions.map((m) => m.id)).size).toBe(103);
    expect(cat.missions.reduce((n, m) => n + m.sub.length, 0)).toBe(89);
  });
  test('IDs de sous-objectifs stables et uniques', () => {
    const all = cat.missions.flatMap((m) => m.sub.map((s) => s.id));
    expect(new Set(all).size).toBe(89);
    expect(cat.byId['range-market'].sub.map((s) => s.id)).toEqual([
      'range-market:debutant', 'range-market:intermediaire', 'range-market:avance', 'range-market:maitre',
    ]);
    // réordonner les libellés ne change pas les IDs
    const a = subIds('x', ['Alpha', 'Beta']); const b = subIds('x', ['Beta', 'Alpha']);
    expect(a[0].id).toBe(b[1].id);
  });
  test('identifiants et statuts d’origine conservés', () => {
    const r = raw as unknown as RawCatalog;
    for (const m of r.missions) {
      expect(cat.byId[m.id].status).toBe(m.status);
      expect(cat.byId[m.id].title).toBe(m.title);
      expect(cat.byId[m.id].steps).toEqual(m.steps);
    }
    expect(cat.historicalCompletedIds.length).toBe(30);
  });
  test('ancien numéro conservé comme historique uniquement pour les IDs numériques', () => {
    expect(cat.byId['56'].legacyNumber).toBe(56);
    expect(cat.byId['necklace'].legacyNumber).toBeUndefined();
  });
  test('toutes les catégories sont utilisées', () => {
    for (const g of cat.groups) expect(cat.missions.some((m) => m.group === g.id)).toBe(true);
  });
  test('chaque guide porte sur une fiche existante, ses dépendances et sources existent', () => {
    const srcIds = new Set(cat.sources.map((s) => s.id));
    for (const [id, g] of Object.entries(GUIDES)) {
      expect(cat.byId[id]).toBeDefined();
      for (const d of [...(g.dependsOn ?? []), ...(g.softDependsOn ?? [])]) expect(cat.byId[d]).toBeDefined();
      for (const s of g.verification?.sources ?? []) expect(srcIds.has(s)).toBe(true);
    }
  });
  test('aucune fiche non enrichie n’est présentée comme complète', () => {
    for (const m of cat.missions) {
      if (m.guide.depth === 'full') {
        expect(m.guide.verification).toBeDefined();
        expect((m.guide.plans ?? []).length).toBeGreaterThan(0);
        expect((m.guide.completionCriteria ?? []).length).toBeGreaterThan(0);
      }
    }
  });
  test('aucun schéma ne contient de position hors du repère relatif 0–100', () => {
    for (const m of cat.missions) for (const p of m.guide.mapPoints ?? []) {
      if (p.x !== undefined) expect(p.x >= 0 && p.x <= 100 && p.y! >= 0 && p.y! <= 100).toBe(true);
    }
  });
  test('les dépendances ne forment pas de cycle', () => {
    const seen = new Map<string, number>();
    const visit = (id: string): void => {
      if (seen.get(id) === 2) return;
      if (seen.get(id) === 1) throw new Error('cycle ' + id);
      seen.set(id, 1);
      for (const d of cat.byId[id].guide.dependsOn ?? []) visit(d);
      seen.set(id, 2);
    };
    for (const m of cat.missions) visit(m.id);
  });
  test('catalogue invalide refusé', () => {
    expect(() => buildCatalog({ missions: null } as unknown as RawCatalog, {}, 'x')).toThrow();
  });
});

describe('compteurs', () => {
  test('état initial : 23 terminées dont 21 sur 85 priorités', () => {
    const s = initialProgress(cat);
    const st = computeStats(cat, s);
    expect(st.totalDone).toBe(23);
    expect(st.priority).toBe(85);
    expect(st.priorityDone).toBe(21);
    expect(st.subs).toBe(89);
    expect(st.subsDone).toBe(0);
    expect(st.moses).toEqual({ done: 5, total: 6 });
    expect(st.medals).toEqual({ done: 0, total: 24 });
    expect(st.verify).toBe(18);
    expect(st.wait).toBe(9);
  });
  test('les loisirs peuvent être inclus dans le pourcentage prioritaire', () => {
    let s = initialProgress(cat);
    s = { ...s, settings: { ...s.settings, includeOptional: true } };
    const st = computeStats(cat, s);
    expect(st.priority).toBe(103);
    expect(st.priorityDone).toBe(23);
  });
  test('pas de double comptage fiche / sous-objectif', () => {
    let s = initialProgress(cat);
    s = checkAllSubs(cat, s, 'range-market', true);
    const st = computeStats(cat, s);
    expect(st.priorityDone).toBe(22);
    expect(st.subsDone).toBe(4);
    expect(st.medals.done).toBe(4);
  });
});

describe('sous-objectifs', () => {
  test('tous cochés ⇒ terminée ; décocher ⇒ en cours', () => {
    let s = initialProgress(cat);
    for (const sub of cat.byId['range-zombie'].sub) s = toggleSub(cat, s, 'range-zombie', sub.id);
    expect(s.missions['range-zombie'].status).toBe('done');
    s = toggleSub(cat, s, 'range-zombie', 'range-zombie:avance');
    expect(s.missions['range-zombie'].status).toBe('todo');
    expect(displayStatus(cat, s, 'range-zombie')).toBe('progress');
  });
  test('la mise en attente n’efface pas les coches partielles', () => {
    let s = initialProgress(cat);
    s = toggleSub(cat, s, 'meditation', cat.byId.meditation.sub[0].id);
    s = setStatus(cat, s, 'meditation', 'wait');
    expect(s.missions.meditation.subs[cat.byId.meditation.sub[0].id]).toBe(true);
    expect(s.missions.meditation.status).toBe('wait');
    s = setStatus(cat, s, 'meditation', 'todo');
    expect(displayStatus(cat, s, 'meditation')).toBe('progress');
  });
  test('valider une fiche à sous-objectifs coche tout (action explicite)', () => {
    let s = initialProgress(cat);
    s = toggleDone(cat, s, 'fishing');
    expect(Object.keys(s.missions.fishing.subs).length).toBe(6);
    s = toggleDone(cat, s, 'fishing');
    expect(Object.keys(s.missions.fishing.subs).length).toBe(0);
    expect(s.missions.fishing.status).toBe('todo');
  });
  test('une coche n’affecte aucune autre fiche', () => {
    const a = initialProgress(cat);
    const b = toggleDone(cat, a, '8');
    for (const m of cat.missions) if (m.id !== '8') expect(b.missions[m.id]).toEqual(a.missions[m.id]);
  });
  test('sous-objectif inconnu ignoré', () => {
    const s = initialProgress(cat);
    expect(toggleSub(cat, s, 'fishing', 'fishing:inexistant')).toBe(s);
  });
});

describe('préparation, notes, favoris, fiches perso', () => {
  test('préparation distincte de la réussite', () => {
    let s = initialProgress(cat);
    s = togglePrep(s, 'kingpin', 'sticky');
    expect(s.missions.kingpin.prep.sticky).toBe(true);
    expect(s.missions.kingpin.status).toBe('todo');
  });
  test('notes et épingles', () => {
    let s = initialProgress(cat);
    s = setNote(s, '8', 'code 1234'); s = togglePin(s, '8');
    expect(s.missions['8'].note).toBe('code 1234');
    expect(s.missions['8'].pinned).toBe(true);
  });
  test('fiche personnelle sans modifier le catalogue', () => {
    let s = initialProgress(cat);
    s = addCustom(s, 'Trouver le bateau rouge', 'optional', ['Étape 1', 'Étape 2']);
    const c = s.custom[0];
    expect(cat.missions.length).toBe(103);
    s = toggleSub(cat, s, c.id, c.sub[0].id);
    s = toggleSub(cat, s, c.id, c.sub[1].id);
    expect(s.missions[c.id].status).toBe('done');
    expect(computeStats(cat, s).totalDone).toBe(23);
    s = removeCustom(s, c.id);
    expect(s.missions[c.id]).toBeUndefined();
    expect(removeCustom(s, '8')).toBe(s);
  });
});

describe('prochaine étape', () => {
  test('respecte les dépendances confirmées', () => {
    const s = initialProgress(cat);
    const ranked = rankNext(cat, s).map((n) => n.mission.id);
    expect(ranked).not.toContain('9'); // Coffee Break bloquée par Breakfast Run
    expect(ranked).not.toContain('57'); // Sultan bloquée par Nightblade
    expect(blockers(cat, s, cat.byId['9']).map((m) => m.id)).toEqual(['8']);
    expect(nextStory(cat, s)?.id).toBe('8');
    expect(ranked).not.toContain('138'); // bloquée par 15 000 $ + Afternoon Delight
  });
  test('le départ n’est jamais recommandé avant les manquables', () => {
    let s = initialProgress(cat);
    for (const id of ['8', '9', 'savings', 'vicki-story']) s = setStatus(cat, s, id, 'done');
    const ranked = rankNext(cat, s);
    const top = ranked[0].mission.id;
    expect(top).not.toBe('138');
    expect(departureReport(cat, s).missableOpen.length).toBeGreaterThan(0);
  });
});

describe('persistance', () => {
  test('les coches restent après « redémarrage »', () => {
    const kv = new MemoryKV();
    let { state } = loadProgress(kv, cat);
    state = toggleSub(cat, state, 'range-market', 'range-market:debutant');
    state = setNote(state, '8', 'ok');
    expect(saveProgress(kv, state)).toBeNull();
    const reloaded = loadProgress(kv, cat);
    expect(reloaded.origin).toBe('stored');
    expect(reloaded.state.missions['range-market'].subs['range-market:debutant']).toBe(true);
    expect(reloaded.state.missions['8'].note).toBe('ok');
  });
  test('statut du JSON utilisé seulement au premier lancement', () => {
    const kv = new MemoryKV();
    let { state } = loadProgress(kv, cat);
    state = setStatus(cat, state, '51', 'todo');
    saveProgress(kv, state);
    expect(loadProgress(kv, cat).state.missions['51'].status).toBe('todo');
  });
  test('sauvegarde corrompue ⇒ copie de secours', () => {
    const kv = new MemoryKV();
    let { state } = loadProgress(kv, cat);
    state = setStatus(cat, state, '8', 'done'); saveProgress(kv, state);
    state = setStatus(cat, state, '9', 'done'); saveProgress(kv, state);
    kv.data.set(KEY, '{corrompu');
    const r = loadProgress(kv, cat);
    expect(r.origin).toBe('backup');
    expect(r.state.missions['8'].status).toBe('done');
  });
  test('erreur d’écriture signalée', () => {
    const kv = new MemoryKV(); kv.failWrites = true;
    expect(saveProgress(kv, initialProgress(cat))).toContain('Sauvegarde impossible');
  });
  test('stockage absent ⇒ avertissement', () => {
    expect(loadProgress(null, cat).warning).toBeDefined();
  });
  test('réinitialisation garde une copie de secours', () => {
    const kv = new MemoryKV();
    const s = setStatus(cat, initialProgress(cat), '8', 'done');
    saveProgress(kv, s); clearProgress(kv);
    expect(kv.get(KEY)).toBeNull();
    expect(kv.get(BACKUP_KEY)).not.toBeNull();
  });
  test('mise à jour du catalogue : nouvelles fiches ajoutées sans toucher aux validations', () => {
    const s = setStatus(cat, initialProgress(cat), '51', 'todo');
    const r = raw as unknown as RawCatalog;
    const bigger: Catalog = buildCatalog({ ...r, missions: [...r.missions, { g: 'optional', id: 'new-one', title: 'Nouvelle', status: 'done', priority: 'optional', where: '', steps: [], tip: '', reward: '', source: [] }] }, {}, 'v2');
    const rec = reconcile(s, bigger);
    expect(rec.missions['51'].status).toBe('todo');
    expect(rec.missions['new-one'].status).toBe('done');
    expect(rec.catalogVersion).toBe('v2');
  });
});

describe('import / export / migration', () => {
  test('aller-retour export → import identique', () => {
    let s = initialProgress(cat);
    s = toggleSub(cat, s, 'range-alien', 'range-alien:maitre');
    s = setNote(s, 'kingpin', 'sticky ok');
    const imp = parseImport(exportJson(s), cat);
    const res = applyImport(cat, initialProgress(cat), imp, 'replace');
    expect(res.state.missions['range-alien'].subs['range-alien:maitre']).toBe(true);
    expect(res.state.missions.kingpin.note).toBe('sticky ok');
  });
  test('fusion : ne décoche jamais silencieusement', () => {
    const cur = setStatus(cat, initialProgress(cat), '8', 'done');
    const imp = parseImport(JSON.stringify({ statuses: { '8': 'todo', '9': 'done' } }), cat);
    const merged = applyImport(cat, cur, imp, 'merge');
    expect(merged.state.missions['8'].status).toBe('done');
    expect(merged.state.missions['9'].status).toBe('done');
    const replaced = applyImport(cat, cur, imp, 'replace');
    expect(replaced.regressions.map((r) => r.id)).toEqual(['8']);
  });
  test('missions.json / ancien carnet reconnu, sous-objectifs par index', () => {
    const legacy = { missions: [{ id: 'range-hunt', status: 'todo', subDone: [true, false, true] }, { id: 'inconnu', status: 'done' }] };
    const imp = parseImport(JSON.stringify(legacy), cat);
    expect(imp.source).toBe('legacy-catalog');
    expect(imp.unknownIds).toEqual(['inconnu']);
    expect(Object.keys(imp.subs['range-hunt'])).toEqual(['range-hunt:debutant', 'range-hunt:avance']);
  });
  test('liste « done » reconnue', () => {
    expect(parseImport(JSON.stringify({ done: ['8', 'zzz'] }), cat).statuses['8']).toBe('done');
  });
  test('JSON invalide ou format inconnu refusés', () => {
    expect(() => parseImport('pas du json', cat)).toThrow();
    expect(() => parseImport(JSON.stringify({ foo: 1 }), cat)).toThrow();
  });
  test('valeurs dangereuses nettoyées', () => {
    const bad = { app: 'carnet-vi', schema: 2, missions: { '8': { status: 'hacked', subs: { 'autre:x': true } }, zzz: { status: 'done' } }, custom: [{ id: 'evil' }] };
    const st = migrate(bad, cat);
    expect(st.missions['8'].status).toBe('todo');
    expect(st.missions['8'].subs).toEqual({});
    expect(st.missions.zzz).toBeUndefined();
    expect(st.custom.length).toBe(0);
    expect(Object.keys(st.missions).length).toBe(103);
  });
  test('migration d’un ancien format { statuses }', () => {
    const st = migrate({ statuses: { '56': 'done' } }, cat);
    expect(st.missions['56'].status).toBe('done');
    expect(st.missions['51'].status).toBe('done');
  });
  test('bilan texte lisible', () => {
    const txt = bilanText(cat, initialProgress(cat));
    expect(txt).toContain('21/85');
    expect(txt).toContain('Véhicules Moses : 5/6');
    expect(txt).toContain('n’est pas le compteur officiel');
  });
});

import { applyConfirmations } from '../src/domain/confirmations';
describe('confirmations du joueur', () => {
  test('Linda : collier et frais de nuitée passent en terminé, une seule fois', () => {
    const s = applyConfirmations(initialProgress(cat), cat);
    expect(s.missions.necklace.status).toBe('done');
    expect(s.missions.rent.status).toBe('done');
    expect(s.missions['check-wyman'].status).toBe('done');
    expect(s.missions['54'].status).toBe('done');
    expect(s.missions['54'].note).toContain('à confirmer');
    for (const id of ['43b', '57', '28', '29', 'range-access']) expect(s.missions[id].status).toBe('todo');
    expect(s.missions['56'].status).toBe('wait');
    expect(s.missions['43d'].status).toBe('wait');
    const st = computeStats(cat, s);
    expect(st.totalDone).toBe(26);
    expect(st.priorityDone).toBe(24);
    expect(st.verify).toBe(15);
    expect(nextStory(cat, s)?.id).toBe('8');
    // l'utilisateur décoche ensuite : la confirmation n'est pas réappliquée
    const undone = setStatus(cat, s, 'rent', 'todo');
    expect(applyConfirmations(undone, cat).missions.rent.status).toBe('todo');
  });
  test('appliquée aussi à une sauvegarde existante au chargement', () => {
    const kv = new MemoryKV();
    saveProgress(kv, setNote(initialProgress(cat), '8', 'x'));
    const r = loadProgress(kv, cat);
    expect(r.state.missions.necklace.status).toBe('done');
    expect(r.state.missions['8'].note).toBe('x');
  });
});

describe('chapitre 3', () => {
  const c3 = chapterView(full, 3);
  test('catalogue complet = 2 chapitres sans doublon, vue filtrée', () => {
    expect(full.chapters).toEqual([2, 3]);
    expect(new Set(full.missions.map((m) => m.id)).size).toBe(full.missions.length);
    expect(c3.missions.length).toBe(47);
    expect(c3.missions.every((m) => m.chapter === 3)).toBe(true);
    expect(c3.groups.every((g) => g.chapter === 3)).toBe(true);
    expect(cat.missions.length).toBe(103);
  });
  test('chaque fiche du chapitre 3 a un guide et aucune n’est cochée d’office', () => {
    const s = initialProgress(full);
    for (const m of c3.missions) {
      expect(m.guide.verification).toBeDefined();
      expect(s.missions[m.id].status).toBe('todo');
    }
    expect(computeStats(c3, s).totalDone).toBe(0);
  });
  test('prochaine étape : histoire et manquables, jamais le casse final d’abord', () => {
    const s = initialProgress(full);
    expect(nextStory(c3, s)?.id).toBe('c3-s01');
    const ranked = rankNext(c3, s).map((n) => n.mission.id);
    expect(ranked).not.toContain('c3-h08');
    expect(ranked).not.toContain('c3-yago3');
  });
  test('ajout du chapitre 3 à une sauvegarde existante sans toucher au chapitre 2', () => {
    const kv = new MemoryKV();
    saveProgress(kv, setStatus(cat, initialProgress(cat), '8', 'done'));
    const r = loadProgress(kv, full);
    expect(r.state.missions['8'].status).toBe('done');
    expect(r.state.missions['c3-s01'].status).toBe('todo');
    expect(r.state.groupOrder).toContain('c3-story');
    expect(r.state.settings.noSpoil).toBe(true);
  });
});

import { defaultGroupOrder, sortChrono } from '../src/domain/stats';
describe('ordre d’importance et chronologique', () => {
  test('catégories : à ne pas rater, histoire… contrôle final en dernier', () => {
    const o = defaultGroupOrder(full);
    expect(o.slice(0, 2)).toEqual(['urgent', 'story']);
    expect(o.indexOf('final')).toBe(o.indexOf('c3-urgent') - 1);
    expect(o.at(-1)).toBe('c3-final');
  });
  test('dans un groupe : prérequis avant la suite, terminées à la fin', () => {
    const s = initialProgress(full);
    const moses = sortChrono(full, s, full.missions.filter((m) => m.group === 'moses')).map((m) => m.id);
    expect(moses.indexOf('56')).toBeLessThan(moses.indexOf('57'));
    expect(moses.slice(-5).sort()).toEqual(['51', '52', '53', '54', '55']);
    const story = sortChrono(full, s, full.missions.filter((m) => m.group === 'story')).map((m) => m.id);
    expect(story[0]).toBe('8');
    expect(story.indexOf('9')).toBeLessThan(story.indexOf('vicki-story'));
    const c3 = sortChrono(full, s, full.missions.filter((m) => m.group === 'c3-yago')).map((m) => m.id);
    expect(c3).toEqual(['c3-yago1', 'c3-yago2', 'c3-yago3', 'c3-yago4']);
  });
  test('nouvel ordre appliqué une seule fois aux sauvegardes existantes', () => {
    const kv = new MemoryKV();
    saveProgress(kv, { ...initialProgress(full), groupOrder: full.groups.map((g) => g.id) });
    const r = loadProgress(kv, full).state;
    expect(r.groupOrder.slice(0, 2)).toEqual(['urgent', 'story']);
    const custom = { ...r, groupOrder: ['moses', ...r.groupOrder.filter((g) => g !== 'moses')] };
    saveProgress(kv, custom);
    expect(loadProgress(kv, full).state.groupOrder[0]).toBe('moses');
  });
});

import { CONTACTS } from '../src/domain/contacts';
describe('vue par personnage', () => {
  test('chaque fiche apparaît exactement une fois dans une section de son chapitre', () => {
    for (const ch of full.chapters) {
      const ids = CONTACTS.filter((c) => c.chapter === ch).flatMap((c) => c.missions);
      const expected = full.missions.filter((m) => m.chapter === ch).map((m) => m.id).sort();
      expect([...ids].sort()).toEqual(expected);
    }
  });
});

import { SAFES, SAFE_SOURCES, SAFE_ZONES } from '../src/domain/safes';
import { toggleSafe, initialProgress as initP } from '../src/domain/progress';
describe('coffres', () => {
  test('ids uniques, zones et sources connues, fiches liées existantes', () => {
    expect(new Set(SAFES.map((s) => s.id)).size).toBe(SAFES.length);
    for (const s of SAFES) {
      expect((SAFE_ZONES as readonly string[]).includes(s.zone)).toBe(true);
      expect(s.sources.length).toBeGreaterThan(0);
      for (const src of s.sources) expect(SAFE_SOURCES[src]).toBeDefined();
      if (s.missionId) expect(full.byId[s.missionId]).toBeDefined();
      if (s.reliability === 'two') expect(s.sources.length).toBeGreaterThanOrEqual(2);
      if (s.reliability === 'variable') expect(s.code).toBeUndefined();
      else expect(s.code).toBeTruthy();
    }
  });
  test('les codes du coffre restent cohérents avec les fiches', () => {
    for (const s of SAFES) {
      if (!s.missionId || !s.code) continue;
      const sols = (full.byId[s.missionId].guide.spoilerSolutions ?? []).map((x) => x.value);
      expect(sols.some((v) => v.includes(s.code!))).toBe(true);
    }
  });
  test('cocher un coffre ne touche aucune mission et survit à l’export / import', () => {
    const s0 = initP(full);
    const s1 = toggleSafe(s0, 'kingpin');
    expect(s1.safesOpened).toEqual({ kingpin: true });
    expect(s1.missions).toBe(s0.missions);
    const back = migrate(JSON.parse(exportJson(s1)).progress, full);
    expect(back.safesOpened).toEqual({ kingpin: true });
    expect(toggleSafe(s1, 'kingpin').safesOpened).toEqual({});
    // fusion : n'efface jamais un coffre déjà coché, ignore les ids inconnus
    const imp = parseImport(JSON.stringify({ ...toggleSafe(s0, 'brooks'), safesOpened: { brooks: true, inconnu: true } }), full);
    const merged = applyImport(full, s1, imp, 'merge').state;
    expect(merged.safesOpened).toEqual({ kingpin: true, brooks: true });
  });
});
