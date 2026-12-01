import { useState } from 'react';
import { useStore, openMission } from '../store';
import { departureReport, isDone } from '../../domain/stats';
import { Schema } from '../components/Schema';
import { MissionBadges, StatusBadge } from '../components/common';
import { displayStatus } from '../../domain/progress';
import type { Mission } from '../../domain/types';
import { ChapterSwitch } from './Home';
import { Safes } from './Safes';

type View = 'missions' | 'zones' | 'depart' | 'coffres';

export function Plans() {
  const [view, setView] = useState<View>(() => (location.hash === '#coffres' ? 'coffres' : 'missions'));
  return (
    <div className="screen">
      <div className="top"><h1>Plans</h1></div>
      <div className="seg" style={{ gridTemplateColumns: 'repeat(4, minmax(0,1fr))' }} role="tablist">
        {([['missions', 'Missions'], ['zones', 'Zones'], ['coffres', 'Coffres'], ['depart', 'Départ']] as [View, string][]).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={view === k} className={view === k ? 'on' : ''} onClick={() => setView(k)}>{l}</button>
        ))}
      </div>
      {view !== 'coffres' && <div style={{ marginTop: 10 }}><ChapterSwitch /></div>}
      {view === 'missions' && <ByMission />}
      {view === 'zones' && <Zones />}
      {view === 'depart' && <Departure />}
      {view === 'coffres' && <Safes />}
    </div>
  );
}

function ByMission() {
  const { cat, state } = useStore();
  const withMap = cat.missions.filter((m) => m.guide.mapPoints?.length);
  const firstOpen = withMap.find((m) => !isDone(state, m.id)) ?? withMap[0];
  const [sel, setSel] = useState(firstOpen?.id);
  const m = cat.byId[sel ?? ''];
  return (
    <div style={{ marginTop: 12 }}>
      <p className="dim">Schémas tactiques originaux : points numérotés (départ, repérage, chemin, objectif, sortie) placés d’après les descriptions des sources. Ce ne sont pas des cartes du jeu.</p>
      <label className="sr" htmlFor="schema-sel">Mission</label>
      <select id="schema-sel" className="field" value={sel} onChange={(e) => setSel(e.target.value)}>
        {withMap.map((x) => <option key={x.id} value={x.id}>{isDone(state, x.id) ? '✓ ' : ''}{x.title}</option>)}
      </select>
      {m && (
        <div style={{ marginTop: 12 }}>
          <Schema points={m.guide.mapPoints!} note={m.guide.mapNote} title={m.title} />
          <p className="mute" style={{ marginTop: 8 }}>{m.guide.locationDescription}</p>
          <button className="btn block" onClick={() => openMission(m.id)}>Ouvrir la fiche</button>
        </div>
      )}
    </div>
  );
}

function Zones() {
  const { cat, state } = useStore();
  const zones = new Map<string, Mission[]>();
  for (const m of cat.missions) {
    if (m.priority === 'optional' && !state.settings.includeOptional) continue;
    const z = m.guide.region ?? 'Repère à confirmer';
    zones.set(z, [...(zones.get(z) ?? []), m]);
  }
  const keys = [...zones.keys()].sort((a, b) => (a === 'Repère à confirmer' ? 1 : b === 'Repère à confirmer' ? -1 : a.localeCompare(b, 'fr')));
  return (
    <div style={{ marginTop: 12 }}>
      <p className="dim">Carte générale par zone, sans coordonnées : chaque lieu est décrit en texte d’après les sources. Les fiches sans zone confirmée sont regroupées sous « Repère à confirmer ».</p>
      {keys.map((z) => {
        const list = zones.get(z)!;
        const open = list.filter((m) => !isDone(state, m.id)).length;
        return (
          <section key={z} className="card region">
            <h3 style={{ margin: 0 }}><span>{z}</span><span className="num mute">{open} ouverte(s)</span></h3>
            {list.map((m) => (
              <div key={m.id} className="pin">
                <StatusBadge s={displayStatus(cat, state, m.id)} />
                <button onClick={() => openMission(m.id)}><b>{m.title}</b><br /><span className="dim">{m.guide.locationDescription ?? m.where}</span></button>
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}

function Departure() {
  const { cat, state } = useStore();
  const r = departureReport(cat, state);
  const Block = ({ title, list, hint }: { title: string; list: Mission[]; hint: string }) => (
    <section className="card" style={{ marginTop: 10 }}>
      <b>{title} <span className="num mute">({list.length})</span></b>
      <p className="dim">{hint}</p>
      {list.length === 0 ? <p style={{ color: 'var(--green)' }}>Rien en attente.</p> : list.map((m) => (
        <button key={m.id} className="item" style={{ width: '100%', padding: '6px 10px', textAlign: 'left' }} onClick={() => openMission(m.id)}>
          <span className="name" style={{ padding: 4 }}><b>{m.title}</b><MissionBadges m={m} cat={cat} state={state} compact /></span>
        </button>
      ))}
    </section>
  );
  return (
    <div style={{ marginTop: 12 }}>
      <div className="warnbox"><b>Avertissement non bloquant.</b> {cat.chapter === 2 ? '« Checking Out » termine le chapitre 2 : le Starlet Motel cesse d’être ton repaire (GTA Base, GTADb).' : '« Ocean Beach », au début du chapitre 4, te fait quitter l’appartement de Bayside pour de bon (The Games Wiki).'} Fais une sauvegarde manuelle séparée avant.</div>
      <Block title="Manquables encore ouverts" list={r.missableOpen} hint="Signalés comme manquables par au moins une source." />
      <Block title="Récompenses uniques non obtenues" list={r.uniqueOpen} hint="Armes, véhicules ou bonus permanents." />
      <Block title="États à vérifier" list={r.verify} hint="Coche-les seulement si tu les reconnais dans ta partie." />
      <Block title="Caractère manquable inconnu" list={r.unknownOpen} hint="Aucune source ne confirme qu’elles disparaissent : ne pas les considérer comme perdues." />
    </div>
  );
}
