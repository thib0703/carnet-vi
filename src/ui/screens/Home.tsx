import { SAFES } from '../../domain/safes';
import type { ReactNode } from 'react';
import { useStore, openMission, go } from '../store';
import { SkylineArt, MotelArt, CityArt } from '../components/Art';
import { catImg, heroImg } from '../images';
import { computeStats, nextStory, rankNext, MOSES_VEHICLES, CHECK_IDS, CHAPTER_ENDS, STORY_GROUPS, isDone, blockers, sortChrono } from '../../domain/stats';
import { displayStatus, toggleDone } from '../../domain/progress';
import { Check } from '../components/common';
import { IPlay, INext, ICar, ITarget, ICoin, IAlert } from '../icons';

export function ChapterSwitch({ compact }: { compact?: boolean }) {
  const { full, state, setChapter } = useStore();
  const names: Record<number, string> = { 2: 'Port Gellhorn', 3: 'Vice City' };
  return (
    <div className={`chapters${compact ? ' compact' : ''}`} role="tablist" aria-label="Chapitre">
      {full.chapters.map((c) => (
        <button key={c} role="tab" aria-selected={state.settings.chapter === c} className={state.settings.chapter === c ? 'on' : ''} onClick={() => setChapter(c)}>
          Chapitre {c}<small>{names[c] ?? ''}</small>
        </button>
      ))}
    </div>
  );
}

function Tile({ icon, label, value, onClick }: { icon: ReactNode; label: string; value: string; onClick: () => void }) {
  return (
    <button className="tile" onClick={onClick}>
      <span className="ti" aria-hidden="true">{icon}</span>
      <span className="tt"><span>{label}</span><b className="num">{value}</b></span>
      <INext />
    </button>
  );
}

export function Home() {
  const { cat, full, state, update, toast } = useStore();
  const st = computeStats(cat, state);
  const story = nextStory(cat, state);
  const dontMiss = sortChrono(full, state, cat.missions.filter((m) => !isDone(state, m.id) && state.missions[m.id]?.status !== 'verify' && m.guide.missable === 'yes' && !CHECK_IDS.includes(m.id) && !CHAPTER_ENDS.includes(m.id) && m.priority !== 'optional' && m.id !== 'c3-sablier' && m.id !== '33'));
  const money = rankNext(cat, state).map((r) => r.mission).filter((m) => !STORY_GROUPS.includes(m.group) && m.guide.missable !== 'yes' && m.priority !== 'optional').slice(0, 3);
  const last = state.lastViewed && (full.byId[state.lastViewed] || state.custom.find((c) => c.id === state.lastViewed));
  const pinned = cat.missions.filter((m) => state.missions[m.id]?.pinned);
  const finish = (id: string, title: string) => { update((s, c) => toggleDone(c, s, id)); toast(`« ${title} » validée`); };
  const ya = full.byId['c3-yasmani'];
  const yaDone = ya ? ya.sub.filter((x) => state.missions['c3-yasmani']?.subs[x.id]).length : 0;
  const pct = st.priority ? Math.round((st.priorityDone / st.priority) * 100) : 0;
  const R = 50, C = 2 * Math.PI * R;

  return (
    <div className="screen">
      <section className="hero2">
        <SkylineArt />
        <img className="art photo" src={heroImg(cat.chapter)} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
        <div className="hero2-txt">
          <span className="kicker2">Chapitre {cat.chapter}</span>
          <h1>{story ? 'Prêt pour la suite ?' : 'Chapitre terminé'}</h1>
        </div>
      </section>
      <ChapterSwitch compact />

      <section className="statrow">
        <div className="bigring" role="img" aria-label={`${st.priorityDone} objectifs prioritaires sur ${st.priority}`}>
          <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r={R} stroke="#2a2638" strokeWidth="10" fill="none" />
            <circle cx="60" cy="60" r={R} stroke="#ff4d6d" strokeWidth="10" fill="none" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} transform="rotate(-90 60 60)" /></svg>
          <div><b className="num">{st.priorityDone}/{st.priority}</b><span>Objectifs prioritaires</span></div>
        </div>
        <div className="tiles">
          {cat.chapter === 2 ? (
            <>
              <Tile icon={<ICar />} label="Moses" value={`${st.moses.done}/6`} onClick={() => openMission('56')} />
              <Tile icon={<ITarget />} label="Stand de tir" value={`${st.medals.done}/24`} onClick={() => openMission('range-access')} />
            </>
          ) : (
            <>
              <Tile icon={<ICoin />} label="Bijouteries" value={`${yaDone}/4`} onClick={() => openMission('c3-yasmani')} />
              <Tile icon={<IAlert />} label="À ne pas rater" value={`${dontMiss.length}`} onClick={() => go('plans')} />
            </>
          )}
        </div>
      </section>

      {!state.settings.onboarded && (
        <section className="card onboard" aria-label="Mode d’emploi" style={{ marginTop: 12 }}>
          <b>L’app en 3 gestes</b>
          <ol>
            <li><b>Prochaine mission</b> : ce que c’est et le nom à chercher sur ta carte.</li>
            <li>Finie dans le jeu ? Appuie sur <b>« Je l’ai finie »</b>.</li>
            <li><b>À ne pas rater</b> : à faire avant d’avancer l’histoire.</li>
          </ol>
          <button className="btn small" onClick={() => update((s) => ({ ...s, settings: { ...s.settings, onboarded: true } }))}>Compris</button>
        </section>
      )}

      {story ? (
        <section className="nextcard">
          <div className="nextart">{cat.chapter === 2 ? <MotelArt /> : <CityArt />}<img className="art photo" src={catImg(story.group)} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} /></div>
          <div className="nextbody">
            <span className="kicker2">Prochaine mission</span>
            <h3>{story.title}</h3>
            {story.guide.englishTitle && story.guide.englishTitle !== story.title && <div className="en">{story.guide.englishTitle}</div>}
            {story.guide.what && <p>{story.guide.what}</p>}
            <div className="mapcue"><span>Sur ta carte, cherche</span><b>{story.guide.marker ?? story.guide.englishTitle ?? story.title}</b>{story.guide.character && <em>Joue avec : {story.guide.character}</em>}</div>
            <div className="grid2" style={{ marginTop: 10 }}>
              <button className="btn pink" onClick={() => openMission(story.id)}>Ouvrir le guide <INext /></button>
              <button className="btn" onClick={() => finish(story.id, story.title)}>Je l’ai finie</button>
            </div>
          </div>
        </section>
      ) : null}

      {dontMiss.length > 0 && (
        <section className="amber" aria-label="À ne pas rater">
          <div className="amberh"><span className="ai"><IAlert /></span><div><b>À ne pas rater</b><span>Disparaît si tu avances trop dans l’histoire.</span></div></div>
          {dontMiss.slice(0, 8).map((m) => {
            const bl = blockers(full, state, m);
            return (
              <div className="quick" key={m.id}>
                <Check on={false} partial={displayStatus(full, state, m.id) === 'progress'} label={`Fait : ${m.title}`} onClick={() => finish(m.id, m.title)} />
                <button className="name" onClick={() => openMission(m.id)}>{m.title}<small>{bl.length ? `Après : ${bl.map((b) => b.guide.englishTitle ?? b.title).join(', ')}` : m.guide.what ?? m.reward}</small></button>
                <INext />
              </div>
            );
          })}
        </section>
      )}

      {money.length > 0 && (
        <>
          <h2 className="sec">Pour gagner de l’argent</h2>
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

      <button className="btn block ghost" style={{ marginTop: 14 }} onClick={() => go('coffres')}>🔐 Coffres et codes ({SAFES.filter((x) => x.code && state.safesOpened?.[x.id]).length}/{SAFES.filter((x) => x.code).length} ouverts)</button>

      {last && <button className="btn block" style={{ marginTop: 14 }} onClick={() => openMission(last.id)}><IPlay /> Revoir : {last.title}</button>}

      {(cat.chapter === 2 || pinned.length > 0) && (
        <details className="fold" style={{ marginTop: 12 }}>
          <summary className="foldh">Détails (Moses, tir, épinglées)</summary>
          <div className="foldb">
            {cat.chapter === 2 && (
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
                <h3>Médailles d’or Rodgers Ranch <span className="mute num">{st.medals.done}/24</span></h3>
                <div className="medals">
                  <span />{['Déb.', 'Inter.', 'Avancé', 'Maître'].map((l) => <span key={l} className="dim" style={{ textAlign: 'center' }}>{l}</span>)}
                  {cat.missions.filter((m) => m.medal).map((m) => <MedalRow key={m.id} id={m.id} />)}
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
      <p className="dim" style={{ marginTop: 12 }}>{st.priorityPct.toLocaleString('fr-FR')} % des missions utiles du chapitre {cat.chapter} (loisirs non comptés). Ce n’est pas le 100 % officiel du jeu.</p>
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
