import { useStore, openMission, go } from '../store';
import { computeStats, nextStory, rankNext, MOSES_VEHICLES } from '../../domain/stats';
import { displayStatus } from '../../domain/progress';
import { Bar, MissionBadges, Ring } from '../components/common';
import { IPlay, INext } from '../icons';

export function Home() {
  const { cat, state } = useStore();
  const st = computeStats(cat, state);
  const next = rankNext(cat, state);
  const story = nextStory(cat, state);
  const top = next[0];
  const urgent = next.filter((n) => n.mission.priority === 'urgent' || n.mission.guide.missable === 'yes').slice(0, 4);
  const last = state.lastViewed && (cat.byId[state.lastViewed] || state.custom.find((c) => c.id === state.lastViewed));
  const pinned = cat.missions.filter((m) => state.missions[m.id]?.pinned);
  const medalMissions = cat.missions.filter((m) => m.medal);

  return (
    <div className="screen">
      <div className="top">
        <div style={{ flex: 1 }}>
          <div className="kicker">Carnet VI · chapitre {cat.chapter}</div>
          <h1>Ta progression</h1>
        </div>
      </div>

      <section className="card glow hero" aria-label="Résumé">
        <Ring pct={st.priorityPct} label="Objectifs prioritaires" sub="prioritaires" />
        <div className="kpis">
          <div className="kpi"><b className="num">{st.priorityDone}/{st.priority}</b><span>faits</span></div>
          <div className="kpi"><b className="num">{st.priority - st.priorityDone}</b><span>restants</span></div>
          <div className="kpi"><b className="num">{st.subsDone}/{st.subs}</b><span>sous-objectifs</span></div>
          <div className="kpi"><b className="num">{st.urgentOpen}</b><span>urgents ouverts</span></div>
        </div>
      </section>
      <p className="dim" style={{ margin: '8px 4px 0' }}>
        {state.settings.includeOptional ? 'Loisirs inclus' : 'Loisirs exclus'} · toutes fiches : {st.totalDone}/{st.total} ({st.globalPct.toLocaleString('fr-FR')} %). Ce carnet n’est pas le compteur officiel du 100 % du jeu.
      </p>

      {last && (
        <button className="btn primary block" style={{ marginTop: 14 }} onClick={() => openMission(last.id)}>
          <IPlay /> Reprendre : {last.title}
        </button>
      )}

      {top && (
        <>
          <h2>Prochaine étape recommandée</h2>
          <button className="card next" style={{ width: '100%', textAlign: 'left' }} onClick={() => openMission(top.mission.id)}>
            <div className="row spread"><b style={{ fontSize: 17 }}>{top.mission.title}</b><INext /></div>
            <p className="mute" style={{ fontSize: 14 }}>{top.reasons.join(' · ')}</p>
            <MissionBadges m={top.mission} cat={cat} state={state} compact />
          </button>
        </>
      )}

      {story && (
        <div className="card" style={{ marginTop: 10 }}>
          <div className="dim">Prochain objectif principal (histoire)</div>
          <button className="row spread" style={{ width: '100%', background: 'none', border: 0, padding: '6px 0', minHeight: 44, textAlign: 'left' }} onClick={() => openMission(story.id)}>
            <span><b>{story.title}</b>{story.guide.englishTitle && <><br /><span className="dim">{story.guide.englishTitle}</span></>}</span><INext />
          </button>
        </div>
      )}

      {urgent.length > 0 && (
        <>
          <h2>Étapes urgentes ou manquables</h2>
          {urgent.map((n) => (
            <button key={n.mission.id} className="card" style={{ width: '100%', textAlign: 'left', display: 'block' }} onClick={() => openMission(n.mission.id)}>
              <b>{n.mission.title}</b>
              <div style={{ marginTop: 4 }}><MissionBadges m={n.mission} cat={cat} state={state} compact /></div>
            </button>
          ))}
          <button className="btn small ghost" style={{ marginTop: 6 }} onClick={() => go('plans')}>Voir le récap avant le chapitre 3</button>
        </>
      )}

      <h2>Par personnage</h2>
      <div className="card stack">
        {st.byCharacter.map((c) => (
          <div key={c.name}>
            <div className="row spread"><span>{c.name}</span><span className="num mute">{c.done}/{c.total}</span></div>
            <Bar value={c.done} total={c.total} label={c.name} />
          </div>
        ))}
        <p className="dim">D’après le personnage jouable indiqué dans les guides vérifiés ; les fiches sans personnage confirmé ne sont pas comptées.</p>
      </div>

      <h2>Véhicules de Moses <span className="mute num">{st.moses.done}/6</span></h2>
      <div className="vehicles">
        {MOSES_VEHICLES.map((id) => {
          const m = cat.byId[id];
          const ds = displayStatus(cat, state, id);
          return (
            <button key={id} className={`veh${ds === 'done' ? ' on' : ds === 'wait' ? ' wait' : ''}`} onClick={() => openMission(id)} aria-label={`${m.title} : ${ds}`}>
              <b style={{ display: 'block' }}>{m.title.replace(/^(Declasse|Karin|Annis|BF|Western) /, '')}</b>
              <span className="dim">{ds === 'done' ? 'Livré' : ds === 'wait' ? 'En attente' : 'À faire'}</span>
            </button>
          );
        })}
      </div>

      <h2>Médailles d’or Rodgers Ranch <span className="mute num">{st.medals.done}/24</span></h2>
      <div className="card">
        <div className="medals">
          <span />{['Déb.', 'Inter.', 'Avancé', 'Maître'].map((l) => <span key={l} className="dim" style={{ textAlign: 'center' }}>{l}</span>)}
          {medalMissions.map((m) => (
            <MedalRow key={m.id} id={m.id} />
          ))}
        </div>
      </div>

      {pinned.length > 0 && (
        <>
          <h2>Fiches épinglées</h2>
          {pinned.map((m) => (
            <button key={m.id} className="card" style={{ width: '100%', textAlign: 'left', display: 'block' }} onClick={() => openMission(m.id)}><b>{m.title}</b></button>
          ))}
        </>
      )}
    </div>
  );
}

function MedalRow({ id }: { id: string }) {
  const { cat, state } = useStore();
  const m = cat.byId[id];
  return (
    <>
      <button style={{ background: 'none', border: 0, textAlign: 'left', padding: 0, minHeight: 32 }} onClick={() => openMission(id)}>{m.title.replace(' — 4 niveaux', '')}</button>
      {m.sub.map((s) => <span key={s.id} className={`medal${state.missions[id]?.subs[s.id] ? ' on' : ''}`} title={s.label} aria-label={`${s.label} : ${state.missions[id]?.subs[s.id] ? 'or obtenu' : 'non obtenu'}`} />)}
    </>
  );
}
