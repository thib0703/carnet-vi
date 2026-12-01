import { useStore, openMission, go } from '../store';
import { computeStats, nextStory, rankNext, MOSES_VEHICLES, CHECK_IDS, CHAPTER_ENDS, STORY_GROUPS, isDone, blockers } from '../../domain/stats';
import { displayStatus, toggleDone } from '../../domain/progress';
import { Bar, Check } from '../components/common';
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
  const { cat, full, state, update, toast } = useStore();
  const st = computeStats(cat, state);
  const story = nextStory(cat, state);
  const dontMiss = cat.missions.filter((m) => !isDone(state, m.id) && state.missions[m.id]?.status !== 'verify' && m.guide.missable === 'yes' && !CHECK_IDS.includes(m.id) && !CHAPTER_ENDS.includes(m.id) && m.priority !== 'optional' && m.id !== 'c3-sablier' && m.id !== '33');
  const money = rankNext(cat, state).map((r) => r.mission).filter((m) => !STORY_GROUPS.includes(m.group) && m.guide.missable !== 'yes' && m.priority !== 'optional').slice(0, 3);
  const last = state.lastViewed && (full.byId[state.lastViewed] || state.custom.find((c) => c.id === state.lastViewed));
  const pinned = cat.missions.filter((m) => state.missions[m.id]?.pinned);
  const medalMissions = cat.missions.filter((m) => m.medal);
  const hasMoses = cat.missions.some((m) => MOSES_VEHICLES.includes(m.id));
  const finish = (id: string, title: string) => { update((s, c) => toggleDone(c, s, id)); toast(`« ${title} » validée`); };

  return (
    <div className="screen">
      <div className="top"><h1>Maintenant</h1></div>
      <ChapterSwitch />

      {!state.settings.onboarded && (
        <section className="card onboard" aria-label="Mode d’emploi">
          <b>L’app en 3 gestes</b>
          <ol>
            <li>En haut : <b>ta prochaine mission d’histoire</b>, ce que c’est et le nom à chercher sur ta carte.</li>
            <li>Quand tu l’as finie dans le jeu : <b>« Je l’ai finie »</b>.</li>
            <li>Juste en dessous : ce qu’il vaut mieux faire <b>avant</b> pour ne rien rater.</li>
          </ol>
          <button className="btn small" onClick={() => update((s) => ({ ...s, settings: { ...s.settings, onboarded: true } }))}>Compris</button>
        </section>
      )}

      {story ? (
        <section className="card now" style={{ marginTop: 10 }}>
          <div className="tag">TA PROCHAINE MISSION</div>
          <h3>{story.guide.englishTitle ?? story.title}</h3>
          {story.guide.what && <p style={{ margin: '0 0 8px' }}>{story.guide.what}</p>}
          <div className="mapcue">
            <span>Sur ta carte, cherche</span>
            <b>{story.guide.marker ?? story.guide.englishTitle ?? story.title}</b>
            {story.guide.character && <em>Joue avec : {story.guide.character}</em>}
          </div>
          <div className="grid2" style={{ marginTop: 10 }}>
            <button className="btn" onClick={() => openMission(story.id)}>Comment faire</button>
            <button className="btn primary" onClick={() => finish(story.id, story.guide.englishTitle ?? story.title)}>Je l’ai finie</button>
          </div>
        </section>
      ) : (
        <section className="card now" style={{ marginTop: 10 }}><div className="tag">HISTOIRE</div><h3>Chapitre {cat.chapter} terminé</h3><p className="mute">Passe au chapitre suivant en haut.</p></section>
      )}

      {dontMiss.length > 0 && (
        <>
          <h2>Avant de continuer l’histoire</h2>
          <p className="dim" style={{ marginTop: -4 }}>Ces choses disparaissent si tu avances trop. Coche quand c’est fait.</p>
          <section className="card" aria-label="À ne pas rater">
            {dontMiss.slice(0, 8).map((m) => (
              <div className="quick" key={m.id}>
                <Check on={false} partial={displayStatus(full, state, m.id) === 'progress'} label={`Fait : ${m.title}`} onClick={() => finish(m.id, m.title)} />
                <button className="name" onClick={() => openMission(m.id)}>{m.title}<small>{blockers(full, state, m).length ? `Après : ${blockers(full, state, m).map((b) => b.guide.englishTitle ?? b.title).join(', ')}` : m.guide.what ?? m.reward}</small></button>
                <INext />
              </div>
            ))}
          </section>
        </>
      )}

      {money.length > 0 && (
        <>
          <h2>Pour gagner de l’argent</h2>
          <section className="card">
            {money.map((m) => (
              <div className="quick" key={m.id}>
                <Check on={false} partial={displayStatus(full, state, m.id) === 'progress'} label={`Fait : ${m.title}`} onClick={() => finish(m.id, m.title)} />
                <button className="name" onClick={() => openMission(m.id)}>{m.title}<small>{m.guide.rewardDetails?.[0] ?? m.reward}</small></button>
                <INext />
              </div>
            ))}
          </section>
        </>
      )}

      {last && (
        <button className="btn block" style={{ marginTop: 14 }} onClick={() => openMission(last.id)}>
          <IPlay /> Revoir : {last.title}
        </button>
      )}

      <h2>Où j’en suis</h2>
      <section className="card stack">
        <div className="mini-ring"><b className="num" style={{ fontSize: 26 }}>{st.priorityPct.toLocaleString('fr-FR')} %</b><Bar value={st.priorityDone} total={st.priority} label="Missions utiles faites" /></div>
        <p className="dim">{st.priorityDone} missions utiles faites sur {st.priority} au chapitre {cat.chapter} (loisirs non comptés). Ce n’est pas le 100 % du jeu.</p>
      </section>

      {(hasMoses || medalMissions.length > 0 || pinned.length > 0) && (
        <details className="fold" style={{ marginTop: 10 }}>
          <summary className="foldh">Mes détails (Moses, tir, épinglées)</summary>
          <div className="foldb">
            {hasMoses && (
              <>
                <h3>Véhicules de Moses <span className="mute num">{st.moses.done}/6</span></h3>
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
                <h3>Médailles d’or Rodgers Ranch <span className="mute num">{st.medals.done}/24</span></h3>
                <div className="medals">
                  <span />{['Déb.', 'Inter.', 'Avancé', 'Maître'].map((l) => <span key={l} className="dim" style={{ textAlign: 'center' }}>{l}</span>)}
                  {medalMissions.map((m) => <MedalRow key={m.id} id={m.id} />)}
                </div>
              </>
            )}
            {pinned.length > 0 && (
              <>
                <h3>Épinglées</h3>
                {pinned.map((m) => <button key={m.id} className="card" style={{ width: '100%', textAlign: 'left', display: 'block' }} onClick={() => openMission(m.id)}><b>{m.title}</b></button>)}
              </>
            )}
          </div>
        </details>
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
