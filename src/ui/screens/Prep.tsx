import { useState } from 'react';
import { useStore, openMission } from '../store';
import { rankNext } from '../../domain/stats';
import { PrepTab } from './Mission';
import { Empty, MissionBadges } from '../components/common';

export function Prep() {
  const { cat, state } = useStore();
  const ranked = rankNext(cat, state);
  const pinned = cat.missions.filter((m) => state.missions[m.id]?.pinned && state.missions[m.id]?.status !== 'done');
  const options = [...pinned, ...ranked.map((r) => r.mission).filter((m) => !pinned.includes(m))].slice(0, 15);
  const [sel, setSel] = useState<string | undefined>(undefined);
  const m = cat.byId[sel ?? options[0]?.id ?? ''];

  if (!m) return <div className="screen"><div className="top"><h1>Préparer</h1></div><Empty title="Rien à préparer">Toutes les fiches prioritaires sont terminées.</Empty></div>;

  const all = [...(m.guide.equipmentRequired ?? []), ...(m.guide.equipmentRecommended ?? []), ...(m.guide.equipmentOptional ?? [])];
  const req = m.guide.equipmentRequired ?? [];
  const ready = req.filter((it) => state.missions[m.id]?.prep[it.id]).length;
  const prepped = all.filter((it) => state.missions[m.id]?.prep[it.id]).length;

  return (
    <div className="screen">
      <div className="top"><h1>Préparer</h1></div>
      <label className="dim" htmlFor="prep-sel">Mission à préparer (recommandée en premier, puis épinglées)</label>
      <select id="prep-sel" className="field" style={{ marginTop: 6 }} value={m.id} onChange={(e) => setSel(e.target.value)}>
        {options.map((o, k) => <option key={o.id} value={o.id}>{k === 0 && !sel ? '★ ' : ''}{o.title}</option>)}
      </select>

      <section className="card glow" style={{ marginTop: 12 }}>
        <div className="row spread"><b style={{ fontSize: 18 }}>{m.title}</b></div>
        {m.guide.englishTitle && <div className="dim">{m.guide.englishTitle}</div>}
        <div style={{ marginTop: 6 }}><MissionBadges m={m} cat={cat} state={state} compact /></div>
        <div className="grid2" style={{ marginTop: 12 }}>
          <div className="kpi"><b className="num">{req.length ? `${ready}/${req.length}` : '—'}</b><span>indispensables prêts</span></div>
          <div className="kpi"><b className="num">{all.length ? `${prepped}/${all.length}` : '—'}</b><span>objets cochés</span></div>
        </div>
        {req.length > 0 && ready === req.length && <p style={{ color: 'var(--green)', marginTop: 8 }}>Tout l’indispensable est prêt.</p>}
        <p className="dim" style={{ marginTop: 8 }}>Lieu : {m.guide.locationDescription ?? m.where}</p>
        <button className="btn primary block" style={{ marginTop: 10 }} onClick={() => openMission(m.id)}>Ouvrir le guide complet</button>
      </section>

      <h2>Matériel</h2>
      <div className="card"><PrepTab m={m} /></div>
      <p className="dim" style={{ marginTop: 10 }}>Une amélioration facultative n’est jamais présentée comme obligatoire. Les commandes et le matériel concernent uniquement le jeu sur PS5.</p>
    </div>
  );
}
