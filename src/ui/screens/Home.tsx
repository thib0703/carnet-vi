import { useStore, openMission, go } from '../store';
import { computeStats, nextStory, rankNext, MOSES_VEHICLES, CHECK_IDS, CHAPTER_ENDS, isDone } from '../../domain/stats';
import { displayStatus, toggleDone } from '../../domain/progress';
import { Bar, Check, MissionBadges } from '../components/common';
import { IPlay, INext } from '../icons';

export function ChapterSwitch() {
  const { full, state, setChapter } = useStore();
  const names: Record<number, string> = { 2: 'Port Gellhorn', 3: 'Vice City' };
  return (
    <div className="chapters" role="tablist" aria-label="Chapitre">
      {full.chapters.map((c) => (
        <button key={c} role="tab" aria-selected={state.settings.chapter === c} className={state.settings.chapter === c ? 'on' : ''} onClick={() => setChapter(c)}>
          Chapitre {c}<small>{names[c] ?? ''}</small>
        </button>
      ))}
    </div>
  );
}

export function Home() {
  const { cat, full, state, update } = useStore();
  const st = computeStats(cat, state);
  const ranked = rankNext(cat, state);
  const story = nextStory(cat, state);
  const top = ranked[0];
  const dontMiss = cat.missions.filter((m) => !isDone(state, m.id) && m.guide.missable === 'yes' && !CHECK_IDS.includes(m.id) && !CHAPTER_ENDS.includes(m.id) && m.priority !== 'optional');
  const last = state.lastViewed && (full.byId[state.lastViewed] || state.custom.find((c) => c.id === state.lastViewed));
  const pinned = cat.missions.filter((m) => state.missions[m.id]?.pinned);
  const medalMissions = cat.missions.filter((m) => m.medal);
  const hasMoses = cat.missions.some((m) => MOSES_VEHICLES.includes(m.id));

  return (
    <div className="screen">
      <div className="top">
        <div style={{ flex: 1 }}>
          <div className="kicker">Carnet VI</div>
          <h1>Ta progression</h1>
        </div>
      </div>
      <ChapterSwitch />

      {!state.settings.onboarded && (
        <section className="card onboard" aria-label="Mode d’emploi">
          <b>Comment ça marche</b>
          <ol>
            <li><b>La case</b> à gauche d’une mission = c’est fait.</li>
            <li><b>Le nom</b> ouvre le guide : où aller, quoi prendre, comment faire.</li>
            <li><span className="badge b-miss">Manquable</span> = à faire avant d’avancer l’histoire.</li>
            <li>Les codes et les conséquences des choix restent <b>cachés</b> tant que tu ne les ouvres pas.</li>
          </ol>
          <button className="btn small" onClick={() => update((s) => ({ ...s, settings: { ...s.settings, onboarded: true } }))}>Compris</button>
        </section>
      )}

      {top && (
        <section className="card now" style={{ marginTop: 10 }}>
          <div className="tag">À FAIRE MAINTENANT</div>
          <h3>{top.mission.title}</h3>
          <MissionBadges m={top.mission} cat={full} state={state} compact />
          <p className="mute" style={{ fontSize: 14 }}>{top.mission.guide.locationDescription ?? top.mission.where}</p>
          <button className="btn primary block" onClick={() => openMission(top.mission.id)}>Voir comment faire <INext /></button>
        </section>
      )}

      {dontMiss.length > 0 && (
        <>
          <h2>À ne pas rater <span className="mute num">{dontMiss.length}</span></h2>
          <section className="card" aria-label="À ne pas rater">
            {dontMiss.slice(0, 6).map((m) => (
              <div className="quick" key={m.id}>
                <Check on={false} partial={displayStatus(full, state, m.id) === 'progress'} label={`Valider : ${m.title}`} onClick={() => update((s, c) => toggleDone(c, s, m.id))} />
                <button className="name" onClick={() => openMission(m.id)}>{m.title}<small>{m.guide.timeWindow ?? m.guide.missableNote ?? ''}</small></button>
                <INext />
              </div>
            ))}
            {dontMiss.length > 6 && <button className="btn small ghost" onClick={() => go('plans')}>Tout voir ({dontMiss.length})</button>}
          </section>
        </>
      )}

      {story && (
        <>
          <h2>Prochaine mission d’histoire</h2>
          <button className="card" style={{ width: '100%', textAlign: 'left', display: 'block' }} onClick={() => openMission(story.id)}>
            <div className="row spread"><b style={{ fontSize: 17 }}>{story.title}</b><INext /></div>
            {story.guide.englishTitle && <div className="dim">{story.guide.englishTitle}{story.guide.character ? ` · ${story.guide.character}` : ''}</div>}
            {dontMiss.length > 0 && <p className="dim" style={{ marginTop: 6 }}>Avant de la lancer, regarde « À ne pas rater ».</p>}
          </button>
        </>
      )}

      {last && (
        <button className="btn block" style={{ marginTop: 12 }} onClick={() => openMission(last.id)}>
          <IPlay /> Reprendre : {last.title}
        </button>
      )}

      <h2>Chapitre {cat.chapter}</h2>
      <section className="card stack">
        <div className="mini-ring"><b className="num" style={{ fontSize: 26 }}>{st.priorityPct.toLocaleString('fr-FR')} %</b><Bar value={st.priorityDone} total={st.priority} label="Missions utiles faites" /></div>
        <div className="grid3">
          <div className="kpi"><b className="num">{st.priorityDone}/{st.priority}</b><span>missions utiles</span></div>
          <div className="kpi"><b className="num">{st.subsDone}/{st.subs}</b><span>étapes</span></div>
          <div className="kpi"><b className="num">{st.urgentOpen}</b><span>urgentes</span></div>
        </div>
        <p className="dim">Loisirs {state.settings.includeOptional ? 'inclus' : 'non comptés'} · toutes fiches {st.totalDone}/{st.total}. Pas le 100 % officiel du jeu.</p>
      </section>

      {hasMoses && (
        <>
          <h2>Véhicules de Moses <span className="mute num">{st.moses.done}/6</span></h2>
          <div className="vehicles">
            {MOSES_VEHICLES.map((id) => {
              const m = full.byId[id];
              const ds = displayStatus(full, state, id);
              return (
                <button key={id} className={`veh${ds === 'done' ? ' on' : ds === 'wait' ? ' wait' : ''}`} onClick={() => openMission(id)} aria-label={`${m.title} : ${ds}`}>
                  <b style={{ display: 'block' }}>{m.title.replace(/^(Declasse|Karin|Annis|BF|Western) /, '')}</b>
                  <span className="dim">{ds === 'done' ? 'Livré' : ds === 'wait' ? 'En attente' : 'À faire'}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {medalMissions.length > 0 && (
        <>
          <h2>Médailles d’or Rodgers Ranch <span className="mute num">{st.medals.done}/24</span></h2>
          <div className="card">
            <div className="medals">
              <span />{['Déb.', 'Inter.', 'Avancé', 'Maître'].map((l) => <span key={l} className="dim" style={{ textAlign: 'center' }}>{l}</span>)}
              {medalMissions.map((m) => (
                <MedalRow key={m.id} id={m.id} />
              ))}
            </div>
          </div>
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
  const { full, state } = useStore();
  const m = full.byId[id];
  return (
    <>
      <button style={{ background: 'none', border: 0, textAlign: 'left', padding: 0, minHeight: 32 }} onClick={() => openMission(id)}>{m.title.replace(' — 4 niveaux', '')}</button>
      {m.sub.map((s) => <span key={s.id} className={`medal${state.missions[id]?.subs[s.id] ? ' on' : ''}`} title={s.label} aria-label={`${s.label} : ${state.missions[id]?.subs[s.id] ? 'or obtenu' : 'non obtenu'}`} />)}
    </>
  );
}
