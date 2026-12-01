import { useMemo, useState } from 'react';
import { useStore, openMission } from '../store';
import type { Mission } from '../../domain/types';
import { fold, searchText } from '../../domain/catalog';
import { displayStatus, toggleDone, toggleSub, checkedCount, STATUS_LABEL } from '../../domain/progress';
import { sortChrono } from '../../domain/stats';
import { Check, Empty, Dialog } from '../components/common';
import { IChev, IUp, IDown, ISearch } from '../icons';
import { ChapterSwitch } from './Home';
import { catImg } from '../images';
import { CONTACTS } from '../../domain/contacts';

type StatusF = 'todo' | 'done' | 'wait' | 'verify';
type AttrF = 'prio' | 'urgent' | 'missable' | 'unique' | 'optional';
const STATUS_F: [StatusF, string][] = [['todo', 'À faire'], ['done', 'Terminées'], ['wait', 'En attente'], ['verify', 'À vérifier']];
const ATTR_F: [AttrF, string][] = [['prio', 'Prioritaires'], ['missable', 'À ne pas rater'], ['unique', 'Récompenses uniques'], ['urgent', 'Urgent'], ['optional', 'Facultatif']];

export function Checklist() {
  const { cat, full, state, update } = useStore();
  const [showDoneG, setShowDoneG] = useState<Record<string, boolean>>({});
  const [q, setQ] = useState('');
  const [sf, setSf] = useState<StatusF[]>([]);
  const [af, setAf] = useState<AttrF[]>([]);
  const [reorder, setReorder] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [confirmAll, setConfirmAll] = useState<Mission | null>(null);

  const index = useMemo(() => {
    const g = Object.fromEntries(cat.groups.map((x) => [x.id, x.title]));
    return Object.fromEntries(cat.missions.map((m) => [m.id, searchText(m, g[m.group])]));
  }, [cat]);

  const qf = fold(q.trim());
  const match = (m: Mission) => {
    if (qf && !qf.split(/\s+/).every((w) => index[m.id].includes(w))) return false;
    const ds = displayStatus(cat, state, m.id);
    if (sf.length && !sf.some((f) => (f === 'todo' ? ds === 'todo' || ds === 'progress' : ds === f))) return false;
    for (const a of af) {
      if (a === 'prio' && m.priority === 'optional') return false;
      if (a === 'urgent' && m.priority !== 'urgent') return false;
      if (a === 'missable' && m.guide.missable !== 'yes') return false;
      if (a === 'unique' && !m.guide.uniqueReward) return false;
      if (a === 'optional' && m.priority !== 'optional') return false;
    }
    return true;
  };
  const filtering = !!qf || sf.length > 0 || af.length > 0;
  const view = state.settings.missionsView ?? 'contact';
  const byCat = view === 'category';
  type Sec = { id: string; title: string; description: string; img: string; tips: string[]; ms: Mission[] };
  const groups: Sec[] = byCat
    ? state.groupOrder.map((id) => cat.groups.find((g) => g.id === id)).filter((g): g is NonNullable<typeof g> => !!g)
        .map((g) => ({ id: g.id, title: g.title, description: g.description, img: catImg(g.id), tips: [], ms: cat.missions.filter((m) => m.group === g.id) }))
    : CONTACTS.filter((c) => c.chapter === cat.chapter)
        .map((c) => ({ id: c.id, title: c.name, description: c.role, img: `img/cat-${c.img}.webp`, tips: c.tips, ms: c.missions.map((id) => full.byId[id]).filter(Boolean) }));
  const results = cat.missions.filter(match);
  const toggleArr = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const move = (gid: string, dir: -1 | 1) => update((s) => {
    const o = [...s.groupOrder]; const i = o.indexOf(gid); const j = i + dir;
    if (j < 0 || j >= o.length) return s;
    [o[i], o[j]] = [o[j], o[i]];
    return { ...s, groupOrder: o };
  });

  const onMain = (m: Mission) => {
    const p = state.missions[m.id];
    if (m.sub.length && p.status !== 'done' && checkedCount(cat, state, m.id) < m.sub.length) { setConfirmAll(m); return; }
    if (m.sub.length && p.status === 'done') { setConfirmAll(m); return; }
    update((s, c) => toggleDone(c, s, m.id));
  };

  return (
    <div className="screen">
      <div className="top"><h1 className="ptitle">Missions</h1></div>
      <ChapterSwitch compact />
      <div className="viewsw" role="tablist" aria-label="Classement">
        <button role="tab" aria-selected={!byCat} className={!byCat ? 'on' : ''} onClick={() => update((s) => ({ ...s, settings: { ...s.settings, missionsView: 'contact' } }))}>Par personnage</button>
        <button role="tab" aria-selected={byCat} className={byCat ? 'on' : ''} onClick={() => update((s) => ({ ...s, settings: { ...s.settings, missionsView: 'category' } }))}>Par catégorie</button>
      </div>
      <div className="search">
        <label className="sr" htmlFor="q">Rechercher</label>
        <div style={{ position: 'relative' }}>
          <input id="q" className="field" type="search" placeholder="Rechercher…" value={q} onChange={(e) => setQ(e.target.value)} style={{ paddingLeft: 40 }} autoComplete="off" />
          <span style={{ position: 'absolute', left: 12, top: 12, width: 20, height: 20, color: 'var(--dim)' }}><ISearch /></span>
        </div>
        <div className="chips" role="group" aria-label="Filtres de statut">
          {STATUS_F.slice(0, 2).map(([k, l]) => <button key={k} className={`chip${sf.includes(k) ? ' on' : ''}`} aria-pressed={sf.includes(k)} onClick={() => setSf(toggleArr(sf, k))}>{l}</button>)}
          {ATTR_F.slice(0, 2).map(([k, l]) => <button key={k} className={`chip${af.includes(k) ? ' on' : ''}`} aria-pressed={af.includes(k)} onClick={() => setAf(toggleArr(af, k))}>{l}</button>)}
          {STATUS_F.slice(2).map(([k, l]) => <button key={k} className={`chip${sf.includes(k) ? ' on' : ''}`} aria-pressed={sf.includes(k)} onClick={() => setSf(toggleArr(sf, k))}>{l}</button>)}
          {ATTR_F.slice(2).map(([k, l]) => <button key={k} className={`chip${af.includes(k) ? ' on' : ''}`} aria-pressed={af.includes(k)} onClick={() => setAf(toggleArr(af, k))}>{l}</button>)}
        </div>
        <div className="row spread" style={{ marginTop: 6 }}>
          <span className="dim" aria-live="polite">{filtering ? `${results.length} résultat(s)` : `${cat.missions.length} fiches · ${groups.length} sections`}</span>
          <div className="row">
            {filtering && <button className="btn small ghost" onClick={() => { setQ(''); setSf([]); setAf([]); }}>Effacer</button>}
            {!filtering && byCat && <button className="btn small ghost" aria-pressed={reorder} onClick={() => setReorder(!reorder)}>{reorder ? 'Terminer' : 'Réorganiser'}</button>}
          </div>
        </div>
      </div>

      {filtering && results.length === 0 && <Empty title="Aucune fiche ne correspond">Essaie un autre mot (ex. « Sultan », « Lucia », « fusil ») ou retire un filtre.</Empty>}

      {groups.map((g, gi) => {
        const sorted = sortChrono(full, state, g.ms.filter(match));
        const doneN = sorted.filter((m) => state.missions[m.id]?.status === 'done').length;
        const showDone = filtering || !!showDoneG[g.id];
        const list = showDone ? sorted : sorted.filter((m) => state.missions[m.id]?.status !== 'done');
        if (filtering && list.length === 0) return null;
        const closed = !filtering && (state.collapsed[g.id] ?? (!byCat && gi > 0));
        const gs = { done: g.ms.filter((m) => state.missions[m.id]?.status === 'done').length, total: g.ms.length };
        return (
          <section key={g.id} className="group gcard" aria-label={g.title}>
            <img className="gban" src={g.img} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
            <div className="row">
              <button className={`ghead${closed ? ' closed' : ''}`} aria-expanded={!closed} onClick={() => update((s) => ({ ...s, collapsed: { ...s.collapsed, [g.id]: !closed } }))}>
                <span style={{ flex: 1 }}><b className="gt">{g.title}</b><span className="dim">{g.description}</span></span>
                <span className="gprog"><span className="num">{gs.done}/{gs.total}</span><span className="gbar"><i style={{ width: `${gs.total ? (gs.done / gs.total) * 100 : 0}%` }} /></span></span>
                <span className="chev" style={{ width: 20, height: 20 }}><IChev /></span>
              </button>
              {reorder && (
                <div className="reorder">
                  <button className="icon-btn" aria-label={`Monter ${g.title}`} disabled={gi === 0} onClick={() => move(g.id, -1)}><IUp /></button>
                  <button className="icon-btn" aria-label={`Descendre ${g.title}`} disabled={gi === groups.length - 1} onClick={() => move(g.id, 1)}><IDown /></button>
                </div>
              )}
            </div>
            {!closed && !reorder && !filtering && g.tips.length > 0 && (
              <div className="ordertip"><b>Dans quel ordre</b><ol>{g.tips.map((t, k) => <li key={k}>{t}</li>)}</ol></div>
            )}
            {!closed && !reorder && list.map((m) => {
              const ds = displayStatus(cat, state, m.id);
              const n = checkedCount(cat, state, m.id);
              return (
                <div key={m.id}>
                  <div className={`item${ds === 'done' ? ' done' : ''}`}>
                    <Check round on={ds === 'done'} partial={n > 0} label={`Valider : ${m.title}`} onClick={() => onMain(m)} />
                    <button className="name" onClick={() => openMission(m.id)} aria-label={`Ouvrir le guide : ${m.title}`}>
                      <b>{m.title}</b>
                      <span className={`stxt s-${ds}`}>{STATUS_LABEL[ds]}{m.sub.length ? ` · ${n}/${m.sub.length}` : ''}</span>
                      {m.guide.what && <span className="what">{m.guide.what}</span>}
                      {!m.guide.what && m.guide.englishTitle && !m.title.startsWith(m.guide.englishTitle.split(' (')[0]) && <span className="what">En jeu : {m.guide.englishTitle}</span>}
                      <span className="meta">{m.guide.missable === 'yes' && <span className="badge b-miss">À ne pas rater</span>}{m.guide.uniqueReward && <span className="badge b-unique">Unique</span>}</span>
                    </button>
                    {m.sub.length > 0 && (
                      <button className="icon-btn" style={{ border: 0, background: 'none' }} aria-expanded={!!open[m.id]} aria-label={`Sous-objectifs de ${m.title}`} onClick={() => setOpen({ ...open, [m.id]: !open[m.id] })}>
                        <span style={{ width: 20, height: 20, transform: open[m.id] ? 'none' : 'rotate(-90deg)', transition: 'transform .2s' }}><IChev /></span>
                      </button>
                    )}
                  </div>
                  {open[m.id] && (
                    <div className="subs">
                      {m.sub.map((s) => {
                        const on = !!state.missions[m.id]?.subs[s.id];
                        return (
                          <div className="subrow" key={s.id}>
                            <Check on={on} round label={s.label} onClick={() => update((st2, c) => toggleSub(c, st2, m.id, s.id))} />
                            <label onClick={() => update((st2, c) => toggleSub(c, st2, m.id, s.id))}>{s.label}</label>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
            {!closed && !reorder && !filtering && doneN > 0 && (
              <button className="btn small ghost doneToggle" onClick={() => setShowDoneG({ ...showDoneG, [g.id]: !showDoneG[g.id] })}>
                {showDoneG[g.id] ? 'Masquer les terminées' : `Voir les ${doneN} terminée${doneN > 1 ? 's' : ''}`}
              </button>
            )}
            {!closed && !reorder && list.length === 0 && doneN > 0 && !showDone && <p className="dim" style={{ margin: '6px 4px' }}>Tout est fait ici.</p>}
          </section>
        );
      })}

      <CustomList filtering={filtering} />

      <Dialog open={!!confirmAll} title={confirmAll ? (state.missions[confirmAll.id]?.status === 'done' ? 'Décocher tous les sous-objectifs ?' : `Cocher les ${confirmAll.sub.length} sous-objectifs ?`) : ''} onClose={() => setConfirmAll(null)}>
        {confirmAll && (
          <>
            <p className="mute">« {confirmAll.title} » contient {confirmAll.sub.length} sous-objectifs. {state.missions[confirmAll.id]?.status === 'done' ? 'La fiche repassera « À faire ».' : 'La fiche sera terminée quand tous sont cochés.'}</p>
            <div className="grid2" style={{ marginTop: 12 }}>
              <button className="btn" onClick={() => setConfirmAll(null)}>Annuler</button>
              <button className="btn primary" onClick={() => { const id = confirmAll.id; update((s, c) => toggleDone(c, s, id)); setConfirmAll(null); }}>Confirmer</button>
            </div>
            <button className="btn ghost block" style={{ marginTop: 8 }} onClick={() => { const id = confirmAll.id; setConfirmAll(null); setOpen({ ...open, [id]: true }); }}>Cocher un par un</button>
          </>
        )}
      </Dialog>
    </div>
  );
}

function CustomList({ filtering }: { filtering: boolean }) {
  const { cat, state, update } = useStore();
  if (filtering || state.custom.length === 0) return null;
  return (
    <section className="group" aria-label="Fiches personnelles">
      <div className="ghead"><span className="ic">+</span><b>Mes fiches personnelles</b></div>
      {state.custom.map((c) => {
        const ds = displayStatus(cat, state, c.id);
        return (
          <div key={c.id} className={`item${ds === 'done' ? ' done' : ''}`}>
            <Check on={ds === 'done'} label={`Valider : ${c.title}`} onClick={() => update((s, k) => toggleDone(k, s, c.id))} />
            <button className="name" onClick={() => openMission(c.id)}><b>{c.title}</b><span className="dim">Ajoutée par toi</span></button>
          </div>
        );
      })}
    </section>
  );
}
