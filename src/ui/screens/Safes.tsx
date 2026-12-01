import { useMemo, useState } from 'react';
import { useStore, openMission } from '../store';
import { SAFES, SAFE_SOURCES, SAFE_ZONES, SAFE_RELIABILITY_LABEL } from '../../domain/safes';
import type { SafeEntry } from '../../domain/safes';
import { toggleSafe } from '../../domain/progress';
import { fold } from '../../domain/catalog';
import { Check } from '../components/common';
import { IEye, ISearch } from '../icons';

/** Liste de tous les coffres connus : emplacement, indice en jeu, code masqué par défaut. */
export function Safes() {
  const { state, update, full } = useStore();
  const [q, setQ] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const opened = state.safesOpened ?? {};
  const fixed = SAFES.filter((s) => s.code);
  const nOpen = fixed.filter((s) => opened[s.id]).length;
  const list = useMemo(() => {
    const f = fold(q.trim());
    return f ? SAFES.filter((s) => fold(`${s.name} ${s.zone} ${s.where ?? ''} ${s.clue ?? ''}`).includes(f)) : SAFES;
  }, [q]);

  return (
    <div style={{ marginTop: 12 }}>
      <p className="dim">Tous les coffres et claviers à code relevés par les guides, rangés par zone. Le code reste caché : lis d’abord l’indice dans le jeu, et touche « Voir le code » seulement si tu bloques.</p>
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <span><b className="num">{nOpen}/{fixed.length}</b> coffres ouverts</span>
        <button className="btn small" aria-pressed={showAll} onClick={() => setShowAll(!showAll)}><IEye /> {showAll ? 'Cacher les codes' : 'Tout afficher'}</button>
      </div>
      <div className="search" style={{ marginTop: 6 }}>
        <label className="sr" htmlFor="qs">Chercher un coffre</label>
        <div style={{ position: 'relative' }}>
          <input id="qs" className="field" type="search" placeholder="Chercher un lieu (Kingpin, La Perle…)" value={q} onChange={(e) => setQ(e.target.value)} style={{ paddingLeft: 40 }} autoComplete="off" />
          <span style={{ position: 'absolute', left: 12, top: 12, width: 20, height: 20, color: 'var(--dim)' }}><ISearch /></span>
        </div>
      </div>
      {list.length === 0 && <p className="dim" style={{ marginTop: 10 }}>Aucun coffre trouvé.</p>}
      {SAFE_ZONES.map((z) => {
        const items = list.filter((s) => s.zone === z);
        if (!items.length) return null;
        return (
          <section key={z} className="safezone" aria-label={z}>
            <h3>{z}</h3>
            {items.map((s) => (
              <SafeCard key={s.id} s={s} open={!!opened[s.id]} reveal={showAll || !!shown[s.id]}
                onReveal={() => setShown({ ...shown, [s.id]: true })}
                onToggle={() => update((st) => toggleSafe(st, s.id))}
                missionTitle={s.missionId ? full.byId[s.missionId]?.title : undefined} />
            ))}
          </section>
        );
      })}
      <section className="card" style={{ marginTop: 14 }}>
        <b>Si le code ne marche pas</b>
        <ul className="dim">
          <li>Tape les 0 du début (0300, 0420, 0072…).</li>
          <li>Les magasins, banques et Avery Pawn changent de code à chaque fois : demande « Safe Code? » à un employé proche.</li>
          <li>Un code de porte n’est pas forcément celui du coffre (Black Eagle).</li>
          <li>Dernier recours : bombe collante, avec police et réputation en baisse.</li>
        </ul>
        <b>Sources</b>
        <ul className="dim">
          {Object.values(SAFE_SOURCES).map((x) => <li key={x.url}><a href={x.url} target="_blank" rel="noreferrer">{x.label}</a></li>)}
        </ul>
        <p className="dim">Vérifié le 01/12/2026. Les sources ne disent pas toutes avoir testé chaque code : « 1 source » veut dire à confirmer dans ta partie.</p>
      </section>
    </div>
  );
}

function SafeCard({ s, open, reveal, onReveal, onToggle, missionTitle }: {
  s: SafeEntry; open: boolean; reveal: boolean; onReveal: () => void; onToggle: () => void; missionTitle?: string;
}) {
  return (
    <article className={`card safe${open ? ' done' : ''}`}>
      <div className="safe-head">
        {s.code && <Check on={open} onClick={onToggle} label={`${s.name} : coffre ouvert`} round />}
        <div style={{ minWidth: 0, flex: 1 }}>
          <b>{s.name}</b>
          <div className={`rel rel-${s.reliability}`}>{SAFE_RELIABILITY_LABEL[s.reliability]}</div>
        </div>
      </div>
      <dl className="safe-dl">
        <dt>Coffre</dt><dd>{s.where ?? 'Emplacement exact non précisé par les sources.'}</dd>
        {s.clue && <><dt>Indice</dt><dd>{s.clue}</dd></>}
        {s.extra && <><dt>À savoir</dt><dd>{s.extra}</dd></>}
      </dl>
      {s.code && (reveal
        ? <div className="secret" aria-label={`Code ${s.code}`}>{s.code}</div>
        : <button className="btn small" onClick={onReveal}><IEye /> Voir le code</button>)}
      {missionTitle && <button className="btn small ghost" style={{ marginLeft: 6 }} onClick={() => openMission(s.missionId!)}>Fiche : {missionTitle}</button>}
    </article>
  );
}
