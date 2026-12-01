import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useStore, openMission, go } from '../store';
import type { EquipmentItem, Mission, Status } from '../../domain/types';
import {
  checkAllSubs, displayStatus, setNote, setStatus, togglePin, togglePrep, toggleSub, checkedCount, removeCustom, toggleDone,
} from '../../domain/progress';
import { blockers } from '../../domain/stats';
import { Check, DepthBadge, Dialog, StatusBadge } from '../components/common';
import { Schema } from '../components/Schema';
import { catImg } from '../images';
import { SAFES, SAFE_RELIABILITY_LABEL } from '../../domain/safes';
import { toggleSafe } from '../../domain/progress';
import { IBack, IPin, INext, IEye, IMapPin, IUser, IBag, ICoin, IAlert, IFlag, IChev, ICheck } from '../icons';

const SEG: [Status, string][] = [['todo', 'À faire'], ['wait', 'Plus tard'], ['verify', 'À vérifier'], ['done', 'Faite']];
const REL = { confirmed: 'Confirmé par plusieurs sources', 'single-source': 'Une seule source', conflict: 'Sources en désaccord', unverified: 'Non vérifié' };

export function MissionScreen({ id }: { id: string }) {
  const { full, state, update, setChapter } = useStore();
  const m = full.byId[id];
  useEffect(() => {
    if (state.lastViewed !== id) update((s) => ({ ...s, lastViewed: id }));
    if (m && m.chapter !== state.settings.chapter) setChapter(m.chapter);
    window.scrollTo(0, 0);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!m) return <CustomMissionScreen id={id} />;
  return <MissionView m={m} />;
}

function Brief({ icon, label, children, tone }: { icon: ReactNode; label: string; children: ReactNode; tone?: 'warn' }) {
  return (
    <div className={`brief${tone ? ' warn' : ''}`}>
      <span className="bi" aria-hidden="true">{icon}</span>
      <div><span className="bl">{label}</span><div className="bv">{children}</div></div>
    </div>
  );
}

function Fold({ title, children, count }: { title: string; children: ReactNode; count?: number }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="fold">
      <button className={`foldh${open ? ' open' : ''}`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{title}{count ? <span className="num mute"> · {count}</span> : null}</span><span className="chev"><IChev /></span>
      </button>
      {open && <div className="foldb">{children}</div>}
    </section>
  );
}

function MissionView({ m }: { m: Mission }) {
  const { cat, full, state, update, toast } = useStore();
  const [confirm, setConfirm] = useState(false);
  const [plan, setPlan] = useState(0);
  const [shownChoice, setShownChoice] = useState<Record<number, boolean>>({});
  const [shownCode, setShownCode] = useState<Record<number, boolean>>({});
  const p = state.missions[m.id];
  const g = m.guide;
  const group = full.groups.find((x) => x.id === m.group)!;
  const ds = displayStatus(full, state, m.id);
  const n = checkedCount(full, state, m.id);
  const order = useMemo(() => state.groupOrder.flatMap((gid) => cat.missions.filter((x) => x.group === gid)), [cat, state.groupOrder]);
  const i = order.findIndex((x) => x.id === m.id);
  const prev = order[i - 1], next = order[i + 1];
  const blocks = blockers(full, state, m);
  const noSpoil = state.settings.noSpoil;
  useEffect(() => { setPlan(0); setShownChoice({}); setShownCode({}); }, [m.id]);

  const setS = (s: Status) => {
    if (s === 'done' && m.sub.length && n < m.sub.length) { setConfirm(true); return; }
    update((st, c) => setStatus(c, st, m.id, s));
    if (s === 'done') toast('Mission validée');
  };
  const req = g.equipmentRequired ?? [];
  const plans = g.plans ?? [];
  const pl = plans[plan];
  const warn = g.pointOfNoReturn ?? (g.missable === 'yes' ? g.missableNote ?? 'Peut être manquée.' : undefined);

  const [tab, setTab] = useState<'guide' | 'plans' | 'kit'>('guide');
  useEffect(() => setTab('guide'), [m.id]);
  const done = p?.status === 'done';
  const statusTxt = { todo: 'À faire', progress: 'En cours', done: 'Terminée', wait: 'Plus tard', verify: 'À vérifier' }[ds];

  return (
    <div className="screen mission">
      <div className="row" style={{ paddingTop: 2 }}>
        <button className="icon-btn ghostbtn" aria-label="Retour" onClick={() => (history.length > 1 ? history.back() : go('checklist'))}><IBack /></button>
        <span style={{ flex: 1 }} />
        <button className={`icon-btn ghostbtn${p?.pinned ? ' on' : ''}`} aria-pressed={!!p?.pinned} aria-label={p?.pinned ? 'Désépingler la fiche' : 'Épingler la fiche'} onClick={() => { update((s) => togglePin(s, m.id)); toast(p?.pinned ? 'Retirée de l’accueil' : 'Épinglée sur l’accueil'); }}><IPin /></button>
      </div>

      <div className="mban"><img src={catImg(m.group)} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} /></div>
      <header className="mhead2">
        <span className="kicker2">{group.title}</span>
        <div className="titlerow">
          <h1>{m.title}</h1>
          <span className={`spill s-${ds}`}>{statusTxt}</span>
        </div>
        {g.englishTitle && !m.title.startsWith(g.englishTitle.split(' (')[0]) && <div className="en">Nom en jeu : {g.englishTitle}</div>}
      </header>

      <div className="tabs3" role="tablist" aria-label="Sections">
        {([['guide', 'Guide'], ['plans', 'Plans'], ['kit', 'Matériel']] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {blocks.length > 0 && (
        <div className="infobox" style={{ marginTop: 12 }}>
          <b>Pas encore disponible.</b> Termine d’abord : {blocks.map((b, k) => <span key={b.id}>{k > 0 && ', '}<a href={`#fiche-${b.id}`}>{b.title}</a></span>)}
        </div>
      )}

      {tab === 'guide' && (
        <>
          {(g.what || g.marker) && (
            <section className="card whatis" style={{ marginTop: 12 }}>
              {g.what && <><span className="bl">C’est quoi ?</span><p>{g.what}</p></>}
              {g.marker && <div className="mapcue"><span>Sur ta carte, cherche</span><b>{g.marker}</b></div>}
            </section>
          )}
          <section className="card brieflist" aria-label="En bref" style={{ marginTop: 12 }}>
            <Brief icon={<IMapPin />} label="Où aller">{g.locationDescription ?? m.where}</Brief>
            <Brief icon={<IUser />} label="Avec qui">{g.character ?? 'À vérifier'}{g.difficulty && <span className="mute"> · difficulté {g.difficulty.level}/5</span>}</Brief>
            <Brief icon={<IBag />} label="Il te faut">{req.length ? req.map((r) => r.name + (r.cost ? ` (${r.cost})` : '')).join(' · ') : g.noEquipment ? 'Rien de spécial' : 'À vérifier'}</Brief>
            <Brief icon={<ICoin />} label="Tu gagnes">{g.rewardDetails?.[0] ?? m.reward}</Brief>
            {warn && <Brief icon={<IAlert />} label="Ne rate pas" tone="warn">{warn}</Brief>}
            {g.conditions && <Brief icon={<IFlag />} label="Condition">{g.conditions}</Brief>}
          </section>
          <InThisMission m={m} />
          {g.depth === 'base' && <div className="warnbox" style={{ marginTop: 10 }}>Pas encore de guide vérifié : seules les infos de ton carnet sont affichées.</div>}

          {m.sub.length > 0 && (
            <section className="card" style={{ marginTop: 12 }} aria-label="Étapes à cocher">
              <div className="row spread">
                <b>{m.medal ? 'Médailles d’or' : 'À cocher'} <span className="num mute">{n}/{m.sub.length}</span></b>
                <button className="btn small" onClick={() => update((s, c) => checkAllSubs(c, s, m.id, n < m.sub.length))}>{n < m.sub.length ? 'Tout cocher' : 'Tout décocher'}</button>
              </div>
              {m.sub.map((s) => {
                const on = !!p?.subs[s.id];
                return (
                  <div className="subrow" key={s.id}>
                    <Check on={on} round label={s.label} onClick={() => update((st, c) => toggleSub(c, st, m.id, s.id))} />
                    <label onClick={() => update((st, c) => toggleSub(c, st, m.id, s.id))}>{s.label}</label>
                  </div>
                );
              })}
            </section>
          )}

          {plans[0] && (
            <>
              <h2 className="sec">En résumé</h2>
              <div className="card"><ol className="steps">{plans[0].steps.slice(0, 6).map((x, k) => <li key={k}>{x}</li>)}</ol>
                {plans.length > 1 && <button className="btn small ghost" onClick={() => setTab('plans')}>Voir les autres plans et le schéma</button>}</div>
            </>
          )}
          {!plans.length && <><h2 className="sec">Étapes</h2><div className="card"><ol className="steps">{m.steps.map((x, j) => <li key={j}>{x}</li>)}</ol></div></>}

          {g.choices?.length ? (
            <>
              <h2 className="sec">Tes choix</h2>
              {g.choices.map((c, k) => {
                const reveal = !noSpoil || shownChoice[k];
                return (
                  <div className="card choicecard" key={k}>
                    <b>{c.moment}</b>
                    {c.recommendation && <p className="reco"><span>Pour ne rien rater</span>{c.recommendation}</p>}
                    {reveal ? (
                      <ul className="clean">{c.options.map((o, j) => <li key={j}><span className={o.best ? 'best' : ''}>{o.label}{o.best ? ' ★' : ''}</span> — <span className="mute">{o.outcome}</span></li>)}</ul>
                    ) : (
                      <button className="btn small" onClick={() => setShownChoice({ ...shownChoice, [k]: true })}><IEye /> Voir les conséquences</button>
                    )}
                  </div>
                );
              })}
            </>
          ) : null}

          {g.spoilerSolutions?.length ? (
            <>
              <h2 className="sec">Codes et solutions</h2>
              {g.spoilerSolutions.map((sp, k) => {
                const reveal = state.settings.spoilers || shownCode[k];
                return (
                  <div key={k} className="card spoiler">
                    <b>{sp.label}</b>
                    {reveal ? <><div className="secret">{sp.value}</div>{sp.note && <p className="dim" style={{ width: '100%' }}>{sp.note}</p>}</> : <button className="btn small" onClick={() => setShownCode({ ...shownCode, [k]: true })}><IEye /> Afficher la solution</button>}
                  </div>
                );
              })}
            </>
          ) : null}

          {g.commonMistakes?.length ? <><h2 className="sec">Pièges à éviter</h2><div className="card"><ul className="clean">{g.commonMistakes.map((x, k) => <li key={k}>{x}</li>)}</ul></div></> : null}

          <h2 className="sec">C’est fini quand…</h2>
          <div className="card">{g.completionCriteria?.length ? <ul className="clean">{g.completionCriteria.map((x, k) => <li key={k}>{x}</li>)}</ul> : <p className="dim">Message de fin non publié : à vérifier en jeu.</p>}</div>

          <div style={{ marginTop: 16 }}>
            <Fold title="Récompenses et déblocages"><RewardTab m={m} /></Fold>
            <Fold title="Infos détaillées"><InfoTab m={m} /></Fold>
            <Fold title="Sources et fiabilité"><SourcesTab m={m} /></Fold>
          </div>

          <h2 className="sec">Mes notes</h2>
          <NoteBox id={m.id} initial={p?.note ?? ''} />
          <div className="seg" role="radiogroup" aria-label="Autre statut" style={{ marginTop: 14 }}>
            {SEG.map(([st2, l]) => (
              <button key={st2} role="radio" aria-checked={p?.status === st2} className={`${p?.status === st2 ? 'on' : ''} s-${st2}`} onClick={() => setS(st2)}>{l}</button>
            ))}
          </div>
        </>
      )}

      {tab === 'plans' && (
        <div style={{ marginTop: 12 }}>
          {plans.length > 0 && (
            <div className="planpills" role="tablist" aria-label="Approches">
              {plans.map((x, k) => (
                <button key={x.id + k} role="tab" aria-selected={k === plan} className={k === plan ? 'on' : ''} onClick={() => setPlan(k)}>
                  {x.id} · {x.id === 'A' ? 'Recommandé' : x.id === 'B' ? 'Alternative' : 'Secours'}
                </button>
              ))}
            </div>
          )}
          {g.mapPoints?.length ? <div style={{ marginTop: 10 }}><Schema points={g.mapPoints} note={g.mapNote} title={m.title} /></div> : <p className="dim" style={{ marginTop: 10 }}>Pas de schéma fiable pour cette mission : repère à confirmer. {g.locationDescription ?? m.where}</p>}
          {pl ? (
            <div className="card" style={{ marginTop: 12 }}>
              <h3 style={{ marginTop: 0 }}>{pl.title}</h3>
              {pl.conditions && <p className="mute">Quand : {pl.conditions}</p>}
              <ol className="steps">{pl.steps.map((x, k) => <li key={k}>{x}</li>)}</ol>
              {pl.advantages?.length ? <p className="pros" style={{ fontSize: 14 }}>+ {pl.advantages.join(' · ')}</p> : null}
              {pl.risks?.length ? <p className="cons" style={{ fontSize: 14 }}>− {pl.risks.join(' · ')}</p> : null}
            </div>
          ) : <div className="card" style={{ marginTop: 12 }}><ol className="steps">{m.steps.map((x, j) => <li key={j}>{x}</li>)}</ol></div>}
          {plans.length === 1 && <p className="dim">Une seule approche connue : aucune alternative inventée.</p>}
        </div>
      )}

      {tab === 'kit' && <div className="card" style={{ marginTop: 12 }}><PrepTab m={m} /></div>}

      <div className="navpn">
        <button className="btn" disabled={!prev} onClick={() => prev && openMission(prev.id)}><IBack /><span>{prev?.title ?? '—'}</span></button>
        <button className="btn" disabled={!next} onClick={() => next && openMission(next.id)} style={{ justifyContent: 'flex-end' }}><span>{next?.title ?? '—'}</span><INext /></button>
      </div>

      <div className="donebar">
        <button className={`btn block ${done ? '' : 'pink'}`} onClick={() => setS(done ? 'todo' : 'done')}>
          {done ? 'Terminée — annuler' : <><ICheck /> Marquer terminée</>}
        </button>
      </div>

      <Dialog open={confirm} title={`Valider « ${m.title} » ?`} onClose={() => setConfirm(false)}>
        <p className="mute">Ça coche les {m.sub.length} étapes ({n} déjà cochées).</p>
        <div className="grid2" style={{ marginTop: 12 }}>
          <button className="btn" onClick={() => setConfirm(false)}>Annuler</button>
          <button className="btn primary" onClick={() => { update((s, c) => checkAllSubs(c, s, m.id, true)); setConfirm(false); }}>Tout cocher</button>
        </div>
      </Dialog>
    </div>
  );
}

function List({ items }: { items?: string[] }) {
  if (!items?.length) return null;
  return <ul className="clean">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>;
}

function InfoTab({ m }: { m: Mission }) {
  const { full } = useStore();
  const g = m.guide;
  return (
    <div>
      <div className="row wrap" style={{ marginBottom: 8 }}><DepthBadge depth={g.depth} /></div>
      {g.objectives?.length ? <><h3 style={{ marginTop: 0 }}>Objectifs</h3><List items={g.objectives} /></> : null}
      {g.prerequisites?.length ? <><h3>Prérequis</h3><List items={g.prerequisites} /></> : null}
      {g.softDependsOn?.length ? <p className="dim">Conseillé avant : {g.softDependsOn.map((d, k) => <span key={d}>{k > 0 && ', '}<a href={`#fiche-${d}`}>{full.byId[d]?.title}</a></span>)}</p> : null}
      {g.timeWindow && <><h3>Fenêtre</h3><p>{g.timeWindow}</p></>}
      <h3>Peut-on la manquer ?</h3>
      <p>{g.missable === 'yes' ? 'Oui.' : g.missable === 'no' ? 'Non.' : 'Inconnu.'} <span className="mute">{g.missableNote ?? (g.missable ? '' : 'Aucune source ne l’affirme.')}</span></p>
      {g.menuPath && <p className="dim">Menu : {g.menuPath}</p>}
      {g.locationDescription && m.where && <p className="dim">Repère du carnet : {m.where}</p>}
      {g.difficulty && <p className="dim">Difficulté {g.difficulty.level}/5 : {g.difficulty.why}</p>}
      {m.tip && <p className="dim">Note du carnet : {m.tip}</p>}
      {g.phases?.length ? g.phases.map((ph, k) => <div key={k}><h3>{ph.title}</h3><List items={ph.steps} /></div>) : null}
      <h3>Étapes du carnet</h3>
      <List items={m.steps} />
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
          <Check prep on={!!state.missions[m.id]?.prep[it.id]} label={`Prêt : ${it.name}`} onClick={() => update((s) => togglePrep(s, m.id, it.id))} />
          <div className="t">
            <b>{it.name}</b>{it.qty && <span className="mute"> · {it.qty}</span>}{it.cost && <span className="badge" style={{ marginLeft: 6 }}>{it.cost}</span>}
            <small>{it.why}</small>
            {it.how && <small>Obtenir : {it.how}</small>}
            {!it.verified && <small style={{ color: 'var(--amber)' }}>Suggestion du carnet, pas exigée par une source.</small>}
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
      <p className="dim" style={{ marginTop: 0 }}>Coche ce que tu as sur toi. Ces cases ne valident pas la mission.</p>
      {g.noEquipment && !g.equipmentRequired?.length && <div className="infobox">Aucun matériel indispensable connu.</div>}
      <EquipList m={m} items={g.equipmentRequired} level="req" />
      <EquipList m={m} items={g.equipmentRecommended} level="rec" />
      <EquipList m={m} items={g.equipmentOptional} level="opt" />
      {!any && !g.noEquipment && <div className="warnbox">Matériel à vérifier : aucune source ne le précise.</div>}
      {g.budget && <><h3>Budget</h3><p>{g.budget}</p></>}
      {g.vehicle && <><h3>Véhicule</h3><p>{g.vehicle}</p></>}
    </div>
  );
}

function RewardTab({ m }: { m: Mission }) {
  const g = m.guide;
  return (
    <div>
      <p style={{ marginTop: 0 }}>{m.reward}</p>
      <List items={g.rewardDetails} />
      {g.uniqueReward && <p><span className="badge b-unique">Récompense unique</span></p>}
      {g.unlocks?.length ? <><h3>Débloque</h3><List items={g.unlocks} /></> : null}
    </div>
  );
}

function SourcesTab({ m }: { m: Mission }) {
  const { full } = useStore();
  const v = m.guide.verification;
  const ids = Array.from(new Set([...(v?.sources ?? []), ...m.source]));
  return (
    <div>
      {v ? <><p style={{ marginTop: 0 }}><b>{REL[v.status]}</b> · vérifié le {new Date(v.date).toLocaleDateString('fr-FR')}</p>{v.notes && <p className="mute">{v.notes}</p>}</> : <p className="mute">Données du carnet uniquement.</p>}
      <ul className="clean">
        {ids.map((id) => {
          const s = full.sources.find((x) => x.id === id);
          return s ? <li key={id}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a></li> : <li key={id}>{id}</li>;
        })}
      </ul>
      <p className="dim">Le guide marche hors ligne ; les liens demandent une connexion.</p>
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
      <textarea id={`note-${id}`} className="field" placeholder="Code relevé, endroit trouvé, rappel…" value={v} onChange={(e) => setV(e.target.value)} onBlur={() => update((s) => setNote(s, id, v))} />
    </>
  );
}

function CustomMissionScreen({ id }: { id: string }) {
  const { full, state, update } = useStore();
  const [del, setDel] = useState(false);
  const c = state.custom.find((x) => x.id === id);
  if (!c) return <div className="screen"><p>Fiche introuvable.</p></div>;
  const ds = displayStatus(full, state, id);
  return (
    <div className="screen">
      <div className="row" style={{ paddingTop: 4 }}><button className="icon-btn" aria-label="Retour" onClick={() => history.back()}><IBack /></button><span className="badge">Fiche perso</span></div>
      <header className="mhead"><h1>{c.title}</h1><StatusBadge s={ds} /></header>
      <button className="btn primary block" onClick={() => update((s, k) => toggleDone(k, s, id))}>{ds === 'done' ? 'Remettre à faire' : 'Marquer faite'}</button>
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
      <button className="btn danger block" style={{ marginTop: 16 }} onClick={() => setDel(true)}>Supprimer cette fiche perso</button>
      <Dialog open={del} title="Supprimer la fiche ?" onClose={() => setDel(false)}>
        <p className="mute">Seule ta fiche perso est supprimée.</p>
        <div className="grid2" style={{ marginTop: 12 }}>
          <button className="btn" onClick={() => setDel(false)}>Annuler</button>
          <button className="btn danger" onClick={() => { update((s) => removeCustom(s, id)); go('checklist'); }}>Supprimer</button>
        </div>
      </Dialog>
    </div>
  );
}

/** « Dans cette mission » : tout ce qu'il y a à récupérer ou à savoir, en un coup d'œil. */
function InThisMission({ m }: { m: Mission }) {
  const { state, update } = useStore();
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const g = m.guide;
  const safes = SAFES.filter((x) => x.missionId === m.id);
  const rewards = g.rewardDetails?.length ? g.rewardDetails : m.reward ? [m.reward] : [];
  const tips = [...(g.commonMistakes ?? []).slice(0, 3), ...(m.tip && !(g.commonMistakes ?? []).includes(m.tip) ? [m.tip] : [])];
  const choices = g.choices?.length ?? 0;
  const missTxt = g.missable === 'yes' ? (g.missableNote ?? 'Oui, peut être manquée.') : g.missable === 'no' ? (g.missableNote ?? 'Non, reste disponible.') : 'Pas confirmé par les sources.';
  return (
    <section className="card inmission" aria-label="Dans cette mission" style={{ marginTop: 12 }}>
      <h2 className="sec" style={{ marginTop: 0 }}>Dans cette mission</h2>

      <div className="im-row">
        <span className="im-k">Coffre</span>
        <div className="im-v">
          {safes.length === 0 && <span className="dim">Aucun coffre connu des sources pour cette fiche.</span>}
          {safes.map((x) => {
            const open = !!state.safesOpened?.[x.id];
            const reveal = state.settings.spoilers || shown[x.id];
            return (
              <div key={x.id} className="im-safe">
                <div className="row" style={{ gap: 8, alignItems: 'flex-start' }}>
                  {x.code && <Check on={open} round label={`${x.name} : coffre ouvert`} onClick={() => update((st) => toggleSafe(st, x.id))} />}
                  <div style={{ minWidth: 0 }}>
                    <b>{x.name}</b>
                    <div className="dim">{x.where ?? 'Emplacement exact non précisé.'}{x.clue ? ` Indice : ${x.clue}` : ''}</div>
                    {x.extra && <div className="dim">{x.extra}</div>}
                    <div className={`rel rel-${x.reliability}`}>{SAFE_RELIABILITY_LABEL[x.reliability]}</div>
                    {x.code && (reveal ? <div className="secret">{x.code}</div> : <button className="btn small" onClick={() => setShown({ ...shown, [x.id]: true })}><IEye /> Voir le code</button>)}
                  </div>
                </div>
              </div>
            );
          })}
          <a className="im-link" href="#coffres">Tous les coffres du jeu →</a>
        </div>
      </div>

      <div className="im-row">
        <span className="im-k">{g.uniqueReward ? 'Unique' : 'À gagner'}</span>
        <div className="im-v">
          {rewards.length ? <ul className="clean">{rewards.map((r, k) => <li key={k}>{r}</li>)}</ul> : <span className="dim">Récompense non publiée : à vérifier en jeu.</span>}
          {g.uniqueReward && <div className="rel rel-variable">Arme, véhicule ou bonus qu’on ne retrouve pas ailleurs.</div>}
        </div>
      </div>

      <div className="im-row">
        <span className="im-k">Manquable ?</span>
        <div className={`im-v${g.missable === 'yes' ? ' warn' : ''}`}>{missTxt}</div>
      </div>

      {choices > 0 && (
        <div className="im-row">
          <span className="im-k">Choix</span>
          <div className="im-v">{choices} choix à faire pendant la mission : voir « Tes choix » plus bas.</div>
        </div>
      )}

      {tips.length > 0 && (
        <div className="im-row">
          <span className="im-k">Conseils</span>
          <div className="im-v"><ul className="clean">{tips.map((t, k) => <li key={k}>{t}</li>)}</ul></div>
        </div>
      )}
    </section>
  );
}
