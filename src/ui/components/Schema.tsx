import type { MapPoint } from '../../domain/types';

const COLORS: Record<MapPoint['kind'], string> = {
  start: '#2fe0ff', scout: '#ffb547', route: '#b9a6ff', objective: '#ff4fa3', exit: '#4ee6a1', item: '#ffc94d',
};
export const KIND_LABEL: Record<MapPoint['kind'], string> = {
  start: 'Départ', scout: 'Repérage / danger', route: 'Chemin', objective: 'Objectif', exit: 'Sortie / retour', item: 'Objet / bonus',
};

/**
 * Schéma tactique ORIGINAL : positions relatives (0–100) déduites des descriptions textuelles,
 * ou, sans positions, une frise numérotée. Ce n’est jamais une carte du jeu.
 */
export function Schema({ points, note, title }: { points: MapPoint[]; note?: string; title: string }) {
  const W = 340, H = 230, pad = 22;
  const positioned = points.every((p) => p.x !== undefined && p.y !== undefined);
  const pts = points.map((p, i) => {
    if (positioned) return { ...p, px: pad + (p.x! / 100) * (W - 2 * pad), py: pad + (p.y! / 100) * (H - 2 * pad) };
    // frise en zigzag
    const cols = Math.min(4, points.length);
    const row = Math.floor(i / cols), col = i % cols;
    const x = row % 2 === 0 ? col : cols - 1 - col;
    const rows = Math.ceil(points.length / cols);
    return { ...p, px: pad + 20 + (x / Math.max(1, cols - 1)) * (W - 2 * pad - 40), py: pad + 20 + (row / Math.max(1, rows - 1 || 1)) * (H - 2 * pad - 40) };
  });
  const route = pts.filter((p) => p.kind !== 'item' && p.kind !== 'scout');
  const d = route.map((p, i) => `${i ? 'L' : 'M'}${p.px.toFixed(1)},${p.py.toFixed(1)}`).join(' ');
  return (
    <figure className="schema" style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Schéma de repérage : ${title}`}>
        <defs>
          <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M20 0H0V20" fill="none" stroke="rgba(255,255,255,.05)" strokeWidth="1" />
          </pattern>
          <filter id="gl"><feGaussianBlur stdDeviation="3" /></filter>
        </defs>
        <rect width={W} height={H} fill="url(#grid)" />
        {d && <path d={d} fill="none" stroke="#ff4fa3" strokeOpacity=".35" strokeWidth="7" filter="url(#gl)" />}
        {d && <path d={d} fill="none" stroke="#ff8cc6" strokeWidth="2" strokeDasharray="6 6" />}
        {pts.map((p) => (
          <g key={p.n}>
            <circle cx={p.px} cy={p.py} r="13" fill={COLORS[p.kind]} opacity=".25" />
            <circle cx={p.px} cy={p.py} r="10" fill={COLORS[p.kind]} />
            <text x={p.px} y={p.py + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0d0a1f">{p.n}</text>
          </g>
        ))}
        <text x={W - 8} y={H - 8} textAnchor="end" fontSize="9" fill="rgba(255,255,255,.45)">schéma original · non à l’échelle</text>
      </svg>
      <figcaption className="legend">
        {points.map((p) => (
          <div key={p.n}>
            <i className={`k-${p.kind}`}>{p.n}</i>
            <span><b>{p.label}</b> <span className="dim">· {KIND_LABEL[p.kind]}</span>{p.detail && <><br /><span className="mute">{p.detail}</span></>}</span>
          </div>
        ))}
        <div className="dim">{note ?? (positioned ? 'Positions relatives déduites des descriptions des sources.' : 'Frise d’étapes : aucune position de jeu n’est représentée.')}</div>
      </figcaption>
    </figure>
  );
}
