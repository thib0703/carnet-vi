import type { MapPoint } from '../../domain/types';

export const KIND_LABEL: Record<MapPoint['kind'], string> = {
  start: 'Départ', scout: 'Repérage / danger', route: 'Passage', objective: 'Objectif', exit: 'Sortie / retour', item: 'Objet à prendre',
};
const COLOR: Record<MapPoint['kind'], string> = {
  start: '#2ee6d6', scout: '#ffb547', route: '#b9a6ff', objective: '#ff4d6d', exit: '#2ee6d6', item: '#ffc94d',
};

/** Générateur déterministe pour le décor (blocs d’immeubles), à partir du titre. */
function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1000) / 1000; };
}

/**
 * Schéma ILLUSTRATIF original : décor de blocs généré, points placés aux positions relatives
 * déduites des descriptions des sources. Ce n’est pas la carte du jeu.
 */
export function Schema({ points, note, title }: { points: MapPoint[]; note?: string; title: string }) {
  const W = 340, H = 220, pad = 24;
  const positioned = points.every((p) => p.x !== undefined && p.y !== undefined);
  const pts = points.map((p, i) => {
    if (positioned) return { ...p, px: pad + (p.x! / 100) * (W - 2 * pad), py: pad + (p.y! / 100) * (H - 2 * pad) };
    const cols = Math.min(4, points.length);
    const row = Math.floor(i / cols), col = i % cols;
    const x = row % 2 === 0 ? col : cols - 1 - col;
    const rows = Math.ceil(points.length / cols);
    return { ...p, px: pad + 20 + (x / Math.max(1, cols - 1)) * (W - 2 * pad - 40), py: pad + 20 + (row / Math.max(1, rows - 1 || 1)) * (H - 2 * pad - 40) };
  });
  const r = rng(title);
  const blocks = Array.from({ length: 14 }).map(() => ({ x: r() * (W - 50), y: r() * (H - 40), w: 22 + r() * 40, h: 18 + r() * 34 }))
    .filter((b) => pts.every((p) => Math.abs(p.px - (b.x + b.w / 2)) > b.w / 2 + 14 || Math.abs(p.py - (b.y + b.h / 2)) > b.h / 2 + 14));
  const route = pts.filter((p) => p.kind !== 'item' && p.kind !== 'scout');
  const d = route.map((p, i) => {
    if (!i) return `M${p.px.toFixed(1)},${p.py.toFixed(1)}`;
    const q = route[i - 1];
    return `Q${((q.px + p.px) / 2 + (i % 2 ? 18 : -18)).toFixed(1)},${((q.py + p.py) / 2).toFixed(1)} ${p.px.toFixed(1)},${p.py.toFixed(1)}`;
  }).join(' ');
  return (
    <figure className="schema" style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Schéma illustratif : ${title}`}>
        <rect width={W} height={H} fill="#1a1726" />
        <path d={`M0 ${H * 0.8} C ${W * 0.3} ${H * 0.7}, ${W * 0.6} ${H * 0.95}, ${W} ${H * 0.75}`} stroke="#2a2638" strokeWidth="16" fill="none" />
        <path d={`M${W * 0.72} 0 C ${W * 0.7} ${H * 0.4}, ${W * 0.85} ${H * 0.6}, ${W * 0.8} ${H}`} stroke="#2a2638" strokeWidth="12" fill="none" />
        {blocks.map((b, i) => <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx="2" fill="#3a3348" stroke="#5b5170" strokeWidth="1" />)}
        {d && <path d={d} fill="none" stroke="#2ee6d6" strokeWidth="2.5" strokeDasharray="6 5" strokeLinecap="round" />}
        {pts.map((p) => (
          <g key={p.n}>
            {p.kind === 'start' ? (
              <path d={`M${p.px - 9},${p.py + 8} L${p.px + 10},${p.py} L${p.px - 9},${p.py - 8} Z`} fill={COLOR.start} />
            ) : p.kind === 'exit' ? (
              <rect x={p.px - 11} y={p.py - 11} width="22" height="22" rx="4" fill="#1a1726" stroke={COLOR.exit} strokeWidth="2.2" />
            ) : (
              <circle cx={p.px} cy={p.py} r="11" fill={COLOR[p.kind]} stroke="#1a1726" strokeWidth="2" />
            )}
            <text x={p.px + (p.kind === 'start' ? -1 : 0)} y={p.py + 4} textAnchor="middle" fontSize="11" fontWeight="800" fill={p.kind === 'exit' ? COLOR.exit : '#1a1726'}>{p.kind === 'start' ? '' : p.n}</text>
            {p.kind === 'start' && <text x={p.px} y={p.py - 13} textAnchor="middle" fontSize="10" fontWeight="800" fill={COLOR.start}>{p.n}</text>}
          </g>
        ))}
      </svg>
      <div className="schema-legend"><span><i style={{ background: COLOR.start }} />Départ</span><span><i style={{ background: COLOR.objective }} />Objectif</span><span><i style={{ background: COLOR.item }} />Objet</span><span><i className="sq" />Sortie</span><em>Schéma illustratif</em></div>
      <figcaption className="legend">
        {points.map((p) => (
          <div key={p.n}>
            <i style={{ background: COLOR[p.kind] }}>{p.n}</i>
            <span><b>{p.label}</b> <span className="dim">· {KIND_LABEL[p.kind]}</span>{p.detail && <><br /><span className="mute">{p.detail}</span></>}</span>
          </div>
        ))}
        <div className="dim">{note ?? 'Positions relatives d’après les descriptions des sources, décor inventé : ce n’est pas la carte du jeu.'}</div>
      </figcaption>
    </figure>
  );
}
