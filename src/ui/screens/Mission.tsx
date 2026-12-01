import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useStore, openMission, go } from '../store';
import type { EquipmentItem, Mission, Status } from '../../domain/types';
import {
  checkAllSubs, displayStatus, setNote, setStatus, togglePin, togglePrep, toggleSub, checkedCount, PRIORITY_LABEL, removeCustom, toggleDone,
} from '../../domain/progress';
import { blockers } from '../../domain/stats';
import { Check, DepthBadge, Dialog, MissionBadges, StatusBadge } from '../components/common';
import { Schema } from '../components/Schema';
import { IBack, IPin, INext, IEye } from '../icons';

const TABS = ['Infos', 'Préparer', 'Plans', 'Déroulé', 'Récompenses', 'Sources'] as const;
type Tab = (typeof TABS)[number];
const SEG: [Status, string][] = [['todo', 'À faire'], ['wait', 'Attente'], ['verify', 'Vérifier'], ['done', 'Terminée']];
const REL = { confirmed: 'Confirmé (sources concordantes)', 'single-source': 'Une seule source', conflict: 'Sources contradictoires', unverified: 'Non vérifié' };

export function MissionScreen({ id }: { id: string }) {
  const { cat, state, update } = useStore();
  const m = cat.byId[id];
  useEffect(() => {
    if (state.lastViewed !== id) update((s) => ({ ...s, lastViewed: id }));
    window.scrollTo(0, 0);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!m) return <CustomMissionScreen id={id} />;
  return <MissionView m={m} />;
}

function MissionView({ m }: { m: Mission }) {
  const { cat, state, update, toast } = useStore();
  const [tab, setTab] = useState<Tab>('Infos');
  const [confirm, setConfirm] = useState(false);
  const p = state.missions[m.id];
  const g = m.guide;
  const group = cat.groups.find((x) => x.id === m.group)!;
  const ds = displayStatus(cat, state, m.id);
  const n = checkedCount(cat, state, m.id);
  const order = useMemo(() => state.groupOrder.flatMap((gid) => cat.missions.filter((x) => x.group === gid)), [cat, state.groupOrder]);
  const i = order.findIndex((x) => x.id === m.id);
  const prev = order[i - 1], next = order[i + 1];
  const blocks = blockers(cat, state, m);
  useEffect(() => setTab('Infos'), [m.id]);

  const setS = (s: Status) => {
    if (s === 'done' && m.sub.length && n < m.sub.length) { setConfirm(true); return; }
    update((st, c) => setStatus(c, st, m.id, s));
  };

  return (
    <div className="screen">
      <div className="row" style={{ paddingTop: 4 }}>
        <button className="icon-btn" aria-label="Retour à la checklist" onClick={() => (history.length > 1 ? history.back() : go('checklist'))}><IBack /></button>
        <span className="badge" style={{ flex: '0 1 auto', overflow: 'hidden', textOverflow: 'ellipsis' }}>{group.icon} {group.title}</span>
        <span style={{ flex: 1 }} />
        <button className={`icon-btn${p?.pinned ? ' on' : ''}`} aria-pressed={!!p?.pinned} aria-label={p?.pinned ? 'Désépingler la fiche' : 'Épingler la fiche'} onClick={() => { update((s) => togglePin(s, m.id)); toast(p?.pinned ? 'Fiche désépinglée' : 'Fiche épinglée sur l’accueil'); }}><IPin /></button>
      </div>

      <header className="mhead">
        <h1>{m.title}</h1>
        {g.englishTitle && <div className="en">{g.englishTitle}</div>}
        <div style={{ marginTop: 8 }} className="row wrap"><MissionBadges m={m} cat={cat} state={state} /><DepthBadge depth={g.depth} /></div>
      </header>

      <div className="seg" role="radiogroup" aria-label="Statut de la fiche">
        {SEG.map(([s, l]) => (
          <button key={s} role="radio" aria-checked={p?.status === s} className={`${p?.status === s ? 'on' : ''} s-${s}`} onClick={() => setS(s)}>{l}</button>
        ))}
      </div>
      {ds === 'progress' && <p className="dim" style={{ marginTop: 6 }}>En cours : {n}/{m.sub.length} sous-objectifs cochés.</p>}

      {g.depth === 'base' && (
        <div className="warnbox" style={{ marginTop: 12 }}>Guide de base : seules les informations de ton carnet sont disponibles. Aucune source consultée ne permettait d’enrichir cette fiche sans inventer ; les éléments absents restent « à vérifier ».</div>
      )}
      {blocks.length > 0 && (
        <div className="infobox" style={{ marginTop: 12 }}>
          Dépend de : {blocks.map((b, k) => <span key={b.id}>{k > 0 && ', '}<a href={`#fiche-${b.id}`}>{b.title}</a></span>)}
        </div>
      )}

      <div className="facts">
        <Fact k="Personnage" v={g.character ?? 'À vérifier'} />
        <Fact k="Difficulté estimée" v={g.difficulty ? <>{g.difficulty.level}/5<span className="dots">{[1, 2, 3, 4, 5].map((d) => <i key={d} className={d <= g.difficulty!.level ? 'on' : ''} />)}</span></> : 'À vérifier'} />
        <Fact k="Priorité" v={PRIORITY_LABEL[m.priority]} />
        <Fact k="Manquable" v={g.missable === 'yes' ? 'Oui' : g.missable === 'no' ? 'Non' : 'Inconnu'} />
        <Fact k="Chapitre" v={`${m.chapter}`} />
        <Fact k="Durée" v={g.duration ?? 'Non publiée'} />
      </div>
      {g.difficulty && <p className="dim" style={{ marginTop: 6 }}>Difficulté : {g.difficulty.why}</p>}

      {m.sub.length > 0 && (
        <section className="card" style={{ marginTop: 14 }} aria-label="Sous-objectifs">
          <div className="row spread">
            <b>{m.medal ? 'Médailles d’or' : 'Sous-objectifs'} <span className="num mute">{n}/{m.sub.length}</span></b>
            <button className="btn small" onClick={() => update((s, c) => checkAllSubs(c, s, m.id, n < m.sub.length))}>{n < m.sub.length ? 'Tout cocher' : 'Tout décocher'}</button>
          </div>
          {m.sub.map((s) => {
            const on = !!p?.subs[s.id];
            return (
              <div className="subrow" key={s.id}>
                <Check on={on} round label={s.label} onClick={() => update((st, c) => toggleSub(c, st, m.id, s.id))} />
                <label onClick={() => update((st, c) => toggleSub(c, st, m.id, s.id))}>{s.label}{m.medal && on ? ' — or' : ''}</label>
              </div>
            );
          })}
        </section>
      )}

      <nav className="tabs" aria-label="Sections du guide">
        {TABS.map((t) => <button key={t} className={tab === t ? 'on' : ''} aria-current={tab === t} onClick={() => setTab(t)}>{t}</button>)}
      </nav>

      <div className="card">
        {tab === 'Infos' && <InfoTab m={m} />}
        {tab === 'Préparer' && <PrepTab m={m} />}
        {tab === 'Plans' && <PlansTab m={m} />}
        {tab === 'Déroulé' && <StepsTab m={m} />}
        {tab === 'Récompenses' && <RewardTab m={m} />}
        {tab === 'Sources' && <SourcesTab m={m} />}
      </div>

      <h2>Mes notes</h2>
      <NoteBox id={m.id} initial={p?.note ?? ''} />

      <div className="navpn">
        <button className="btn" disabled={!prev} onClick={() => prev && openMission(prev.id)}><IBack /><span>{prev?.title ?? '—'}</span></button>
        <button className="btn" disabled={!next} onClick={() => next && openMission(next.id)} style={{ justifyContent: 'flex-end' }}><span>{next?.title ?? '—'}</span><INext /></button>
      </div>

      <Dialog open={confirm} title={`Terminer « ${m.title} » ?`} onClose={() => setConfirm(false)}>
        <p className="mute">Cela coche les {m.sub.length} sous-objectifs ({n} déjà cochés).</p>
        <div className="grid2" style={{ marginTop: 12 }}>
          <button className="btn" onClick={() => setConfirm(false)}>Annuler</button>
          <button className="btn primary" onClick={() => { update((s, c) => checkAllSubs(c, s, m.id, true)); setConfirm(false); }}>Tout cocher</button>
        </div>
      </Dialog>
    </div>
  );
}

function Fact({ k, v }: { k: string; v: ReactNode }) {
  return <div className="fact"><span>{k}</span><b>{v}</b></div>;
}

function List({ items }: { items?: string[] }) {
  if (!items?.length) return null;
  return <ul className="clean">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>;
}

function Unknown({ what }: { what: string }) {
  return <p className="dim">{what} : à vérifier (aucune source fiable consultée).</p>;
}

function InfoTab({ m }: { m: Mission }) {
  const { cat } = useStore();
  const g = m.guide;
  return (
    <div>
      <h3 style={{ marginTop: 0 }}>Objectifs</h3>
      {g.objectives?.length ? <List items={g.objectives} /> : <Unknown what="Objectifs exacts" />}
      {(g.prerequisites?.length || g.dependsOn?.length) ? (
        <>
          <h3>Conditions d’accès et prérequis</h3>
          <List items={g.prerequisites} />
          {g.dependsOn?.length ? <p className="mute" style={{ fontSize: 14 }}>Fiches requises : {g.dependsOn.map((d, k) => <span key={d}>{k > 0 && ', '}<a href={`#fiche-${d}`}>{cat.byId[d]?.title}</a></span>)}</p> : null}
          {g.softDependsOn?.length ? <p className="dim">Conseillé avant : {g.softDependsOn.map((d, k) => <span key={d}>{k > 0 && ', '}<a href={`#fiche-${d}`}>{cat.byId[d]?.title}</a></span>)}</p> : null}
        </>
      ) : null}
      {g.conditions && <><h3>Heure / conditions particulières</h3><p>{g.conditions}</p></>}
      {g.timeWindow && <><h3>Fenêtre</h3><p>{g.timeWindow}</p></>}
      {g.pointOfNoReturn && <div className="warnbox" style={{ marginTop: 10 }}><b>Point de non-retour.</b> {g.pointOfNoReturn}</div>}
      <h3>Peut-on la manquer ?</h3>
      <p>{g.missable === 'yes' ? 'Oui.' : g.missable === 'no' ? 'Non.' : 'Inconnu.'} <span className="mute">{g.missableNote ?? (g.missable ? '' : 'Aucune source ne l’affirme : à vérifier.')}</span></p>
      <h3>Où aller</h3>
      <p>{g.locationDescription ?? m.where}</p>
      {g.locationDescription && m.where && <p className="dim">Repère du carnet : {m.where}</p>}
      {g.menuPath && <p className="dim">Menu : {g.menuPath}</p>}
      <p className="dim">Coordonnées : aucune coordonnée de jeu n’est donnée (non vérifiable).</p>
      {g.commonMistakes?.length ? <><h3>Erreurs fréquentes</h3><List items={g.commonMistakes} /></> : null}
      {m.tip && <><h3>Note du carnet</h3><p className="mute">{m.tip}</p></>}
    </div>
  );
}

function EquipList({ m, items, level }: { m: Mission; items?: EquipmentItem[]; level: 'req' | 'rec' | 'opt' }) {
  const { state, update } = useStore();
  if (!items?.length) return null;
  const title = { req: 'Indispensable', rec: 'Recommandé', opt: 'Optionnel' }[level];
  return (
    <div className={`lvl ${level}`}>
      <h3>{title}</h3>
      {items.map((it) => (
        <div className="equip" key={it.id}>
          <Check prep on={!!state.missions[m.id]?.prep[it.id]} label={`Préparé : ${it.name}`} onClick={() => update((s) => togglePrep(s, m.id, it.id))} />
          <div className="t">
            <b>{it.name}</b>{it.qty && <span className="mute"> · {it.qty}</span>}{it.cost && <span className="badge" style={{ marginLeft: 6 }}>{it.cost}</span>}
            <small>{it.why}</small>
            {it.how && <small>Obtenir : {it.how}</small>}
            {!it.verified && <small style={{ color: 'var(--amber)' }}>Suggestion non exigée par une source — à vérifier.</small>}
          </div>
        </div>
      ))}
    </div>
  );
}

export function PrepTab({ m }: { m: Mission }) {
  const g = m.guide;
  const any = g.equipmentRequired?.length || g.equipmentRecommended?.length || g.equipmentOptional?.length;
  return (
    <div>
      <p className="dim" style={{ marginTop: 0 }}>Les cases de préparation sont distinctes de la réussite de la mission. Rien n’est supposé déjà possédé.</p>
      {g.noEquipment && !g.equipmentRequired?.length && <div className="infobox">Aucun matériel indispensable n’est documenté pour cette mission.</div>}
      <EquipList m={m} items={g.equipmentRequired} level="req" />
      <EquipList m={m} items={g.equipmentRecommended} level="rec" />
      <EquipList m={m} items={g.equipmentOptional} level="opt" />
      {!any && !g.noEquipment && <div className="warnbox">Matériel : à vérifier — aucune source consultée ne le précise.</div>}
      {g.budget && <><h3>Budget</h3><p>{g.budget}</p></>}
      {g.vehicle && <><h3>Véhicule</h3><p>{g.vehicle}</p></>}
    </div>
  );
}

function PlansTab({ m }: { m: Mission }) {
  const g = m.guide;
  const [sel, setSel] = useState(0);
  const plans = g.plans ?? [];
  const pl = plans[sel];
  return (
    <div>
      {plans.length === 0 ? (
        <div className="warnbox">Aucun plan vérifié. Étapes du carnet disponibles dans « Déroulé ».</div>
      ) : (
        <>
          <div className="plans-sw" role="tablist" aria-label="Plans d’approche">
            {plans.map((x, k) => (
              <button key={x.id + k} role="tab" aria-selected={k === sel} className={k === sel ? 'on' : ''} onClick={() => setSel(k)}>
                <b>Plan {x.id}</b>{x.id === 'A' ? 'Recommandé' : x.id === 'B' ? 'Alternatif' : 'Secours'}
              </button>
            ))}
          </div>
          {pl && (
            <div style={{ marginTop: 12 }}>
              <h3 style={{ marginTop: 0 }}>{pl.title}</h3>
              {pl.conditions && <p className="mute">Conditions : {pl.conditions}</p>}
              <ol className="steps">{pl.steps.map((s, k) => <li key={k}>{s}</li>)}</ol>
              {pl.advantages?.length ? <p className="pros" style={{ fontSize: 14 }}>+ {pl.advantages.join(' · ')}</p> : null}
              {pl.risks?.length ? <p className="cons" style={{ fontSize: 14 }}>− {pl.risks.join(' · ')}</p> : null}
              {pl.fallback && <p className="mute">Repli : {pl.fallback}</p>}
            </div>
          )}
          {plans.length === 1 && <p className="dim">Une seule approche documentée : aucune alternative connue n’est inventée.</p>}
        </>
      )}
      {g.choices?.length ? (
        <>
          <h3>Choix et décisions</h3>
          {g.choices.map((c, k) => (
            <div className="choice" key={k}>
              <b>{c.moment}</b>
              <ul className="clean">{c.options.map((o, j) => <li key={j}><span className={o.best ? 'best' : ''}>{o.label}{o.best ? ' ★ optimal' : ''}</span> — <span className="mute">{o.outcome}</span></li>)}</ul>
              {c.recommendation && <p style={{ fontSize: 14 }}><b>Pour ne rien rater :</b> {c.recommendation}</p>}
            </div>
          ))}
        </>
      ) : null}
      <h3>Schéma de repérage</h3>
      {g.mapPoints?.length ? <Schema points={g.mapPoints} note={g.mapNote} title={m.title} /> : <p className="dim">Repère à confirmer : aucune position fiable. Description : {g.locationDescription ?? m.where}</p>}
    </div>
  );
}

function StepsTab({ m }: { m: Mission }) {
  const g = m.guide;
  const { state } = useStore();
  const [shown, setShown] = useState<Record<number, boolean>>({});
  return (
    <div>
      {g.phases?.length ? g.phases.map((ph, k) => (
        <div key={k}><h3 style={k === 0 ? { marginTop: 0 } : undefined}>{ph.title}</h3><ol className="steps">{ph.steps.map((s, j) => <li key={j}>{s}</li>)}</ol></div>
      )) : (
        <>
          <h3 style={{ marginTop: 0 }}>Étapes du carnet</h3>
          <ol className="steps">{m.steps.map((s, j) => <li key={j}>{s}</li>)}</ol>
          {g.depth !== 'base' && <p className="dim">Le déroulé vérifié détaillé est dans l’onglet « Plans ».</p>}
        </>
      )}
      {g.spoilerSolutions?.length ? (
        <>
          <h3>Codes et solutions</h3>
          {g.spoilerSolutions.map((sp, k) => (
            <div key={k} className="card" style={{ marginTop: 8 }}>
              <div className="spoiler">
                <b>{sp.label}</b>
                {!(shown[k] || state.settings.spoilers) && <button className="btn small" onClick={() => setShown({ ...shown, [k]: true })}><IEye className="" /> Afficher la solution</button>}
              </div>
              {(shown[k] || state.settings.spoilers) && <><div className="secret" style={{ marginTop: 6 }}>{sp.value}</div>{sp.note && <p className="dim">{sp.note}</p>}</>}
            </div>
          ))}
        </>
      ) : null}
      <h3>Critère de réussite</h3>
      {g.completionCriteria?.length ? <List items={g.completionCriteria} /> : <Unknown what="Message de fin exact" />}
    </div>
  );
}

function RewardTab({ m }: { m: Mission }) {
  const g = m.guide;
  return (
    <div>
      <h3 style={{ marginTop: 0 }}>Récompense (carnet)</h3>
      <p>{m.reward}</p>
      {g.rewardDetails?.length ? <><h3>Détail vérifié</h3><List items={g.rewardDetails} /></> : <Unknown what="Détail de la récompense" />}
      {g.uniqueReward && <p><span className="badge b-unique">Récompense unique</span></p>}
      {g.unlocks?.length ? <><h3>Débloque</h3><List items={g.unlocks} /></> : null}
    </div>
  );
}

function SourcesTab({ m }: { m: Mission }) {
  const { cat } = useStore();
  const v = m.guide.verification;
  const ids = Array.from(new Set([...(v?.sources ?? []), ...m.source]));
  return (
    <div>
      <h3 style={{ marginTop: 0 }}>Fiabilité</h3>
      {v ? (
        <>
          <p><b>{REL[v.status]}</b> · vérifié le {new Date(v.date).toLocaleDateString('fr-FR')}</p>
          {v.notes && <p className="mute">{v.notes}</p>}
        </>
      ) : <p className="mute">Pas encore vérifiée : données du carnet uniquement.</p>}
      <h3>Sources</h3>
      <ul className="clean">
        {ids.map((id) => {
          const s = cat.sources.find((x) => x.id === id);
          return s ? <li key={id}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a><br /><span className="dim" style={{ overflowWrap: 'anywhere' }}>{s.url}</span></li> : <li key={id}>{id}</li>;
        })}
      </ul>
      <p className="dim">Les sources externes s’ouvrent seulement si tu as une connexion ; le guide intégré fonctionne hors ligne. Une information inconnue reste « à vérifier ».</p>
    </div>
  );
}

function NoteBox({ id, initial }: { id: string; initial: string }) {
  const { update } = useStore();
  const [v, setV] = useState(initial);
  useEffect(() => setV(initial), [id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (v === initial) return;
    const t = window.setTimeout(() => update((s) => setNote(s, id, v)), 400);
    return () => window.clearTimeout(t);
  }, [v]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <label className="sr" htmlFor={`note-${id}`}>Notes personnelles</label>
      <textarea id={`note-${id}`} className="field" placeholder="Code relevé, remarque, emplacement trouvé…" value={v} onChange={(e) => setV(e.target.value)} onBlur={() => update((s) => setNote(s, id, v))} />
    </>
  );
}

function CustomMissionScreen({ id }: { id: string }) {
  const { cat, state, update } = useStore();
  const [del, setDel] = useState(false);
  const c = state.custom.find((x) => x.id === id);
  if (!c) return <div className="screen"><p>Fiche introuvable.</p></div>;
  const ds = displayStatus(cat, state, id);
  return (
    <div className="screen">
      <div className="row" style={{ paddingTop: 4 }}><button className="icon-btn" aria-label="Retour" onClick={() => history.back()}><IBack /></button><span className="badge">Fiche personnelle</span></div>
      <header className="mhead"><h1>{c.title}</h1><StatusBadge s={ds} /></header>
      <button className="btn primary block" onClick={() => update((s, k) => toggleDone(k, s, id))}>{ds === 'done' ? 'Remettre à faire' : 'Marquer terminée'}</button>
      {c.sub.length > 0 && (
        <section className="card" style={{ marginTop: 12 }}>
          {c.sub.map((s) => (
            <div className="subrow" key={s.id}>
              <Check round on={!!state.missions[id]?.subs[s.id]} label={s.label} onClick={() => update((st, k) => toggleSub(k, st, id, s.id))} />
              <label>{s.label}</label>
            </div>
          ))}
        </section>
      )}
      <h2>Notes</h2>
      <NoteBox id={id} initial={state.missions[id]?.note ?? ''} />
      <button className="btn danger block" style={{ marginTop: 16 }} onClick={() => setDel(true)}>Supprimer cette fiche personnelle</button>
      <Dialog open={del} title="Supprimer la fiche ?" onClose={() => setDel(false)}>
        <p className="mute">Seule ta fiche personnelle est supprimée ; le catalogue n’est pas modifié.</p>
        <div className="grid2" style={{ marginTop: 12 }}>
          <button className="btn" onClick={() => setDel(false)}>Annuler</button>
          <button className="btn danger" onClick={() => { update((s) => removeCustom(s, id)); go('checklist'); }}>Supprimer</button>
        </div>
      </Dialog>
    </div>
  );
}
