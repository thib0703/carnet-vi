// Illustrations originales en SVG (aucune image du jeu) : coucher de soleil tropical, ville, motel.
import type { ReactNode } from 'react';

const Palm = ({ x, y, s = 1, flip = false }: { x: number; y: number; s?: number; flip?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} fill="#0a0612">
    <path d="M0 0 C 4 -40, 10 -80, 6 -120 L 10 -120 C 15 -80, 9 -40, 6 0 Z" />
    <path d="M8 -120 C -20 -135, -45 -125, -60 -105 C -38 -118, -18 -120, 8 -116 Z" />
    <path d="M8 -120 C 30 -140, 60 -132, 75 -110 C 52 -124, 30 -124, 8 -116 Z" />
    <path d="M8 -121 C -5 -150, -30 -160, -48 -152 C -26 -148, -8 -138, 6 -118 Z" />
    <path d="M8 -121 C 22 -152, 48 -158, 62 -146 C 42 -146, 24 -136, 10 -118 Z" />
    <path d="M8 -119 C 0 -100, -15 -88, -30 -80 C -14 -96, -4 -106, 6 -116 Z" />
  </g>
);

function Sky({ id, children, h = 200 }: { id: string; children: ReactNode; h?: number }) {
  return (
    <svg viewBox={`0 0 400 ${h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="art">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b0f3a" />
          <stop offset=".45" stopColor="#5a1f5e" />
          <stop offset=".75" stopColor="#d8456b" />
          <stop offset="1" stopColor="#ff9a6b" />
        </linearGradient>
        <linearGradient id={`${id}-sea`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a1640" />
          <stop offset="1" stopColor="#0d0a1f" />
        </linearGradient>
      </defs>
      <rect width="400" height={h} fill={`url(#${id}-sky)`} />
      <circle cx="300" cy={h * 0.62} r="34" fill="#ffb27a" opacity=".55" />
      {children}
    </svg>
  );
}

/** Bandeau d’accueil : ville au bord de l’eau et palmiers. */
export function SkylineArt() {
  const towers = [[180, 70], [198, 95], [214, 60], [232, 110], [252, 80], [270, 125], [290, 90], [306, 140], [324, 100], [342, 75], [358, 115], [376, 85]];
  return (
    <Sky id="hero" h={220}>
      {towers.map(([x, h], i) => (
        <g key={i}>
          <rect x={x} y={150 - h} width="16" height={h} fill="#160b26" />
          {Array.from({ length: Math.floor(h / 14) }).map((_, j) => (
            <rect key={j} x={x + 4} y={150 - h + 6 + j * 14} width="3" height="4" fill={(i + j) % 3 ? '#ffcf8a' : '#ff6fa8'} opacity=".7" />
          ))}
        </g>
      ))}
      <rect y="150" width="400" height="70" fill="url(#hero-sea)" />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={200 + k * 30} y={158 + k * 9} width={70 - k * 10} height="2" fill="#ff8fb5" opacity=".35" />)}
      <Palm x={40} y={225} s={1.25} />
      <Palm x={110} y={232} s={0.95} flip />
      <Palm x={8} y={240} s={0.8} flip />
    </Sky>
  );
}

/** Scène motel (chapitre 2). */
export function MotelArt() {
  return (
    <Sky id="motel" h={160}>
      <rect x="150" y="70" width="240" height="70" fill="#1a0e2c" />
      <rect x="150" y="62" width="240" height="10" fill="#2a1640" />
      {Array.from({ length: 7 }).map((_, i) => (
        <g key={i}>
          <rect x={162 + i * 32} y="88" width="18" height="32" fill="#120a20" />
          <rect x={164 + i * 32} y="80" width="14" height="5" fill={i % 2 ? '#ffd38a' : '#ff6fa8'} opacity=".8" />
        </g>
      ))}
      <rect x="230" y="30" width="72" height="22" rx="3" fill="#120a20" stroke="#ff4d7e" strokeWidth="2" />
      <text x="266" y="46" textAnchor="middle" fontSize="13" fontWeight="800" fill="#ff6f9a" fontFamily="Avenir Next Condensed, Arial Narrow, sans-serif" letterSpacing="2">MOTEL</text>
      <rect y="140" width="400" height="20" fill="#0d0a1f" />
      <Palm x={60} y={170} s={1.05} />
      <Palm x={118} y={176} s={0.7} flip />
    </Sky>
  );
}

/** Scène ville (chapitre 3). */
export function CityArt() {
  return (
    <Sky id="city" h={160}>
      {[[160, 60], [185, 90], [210, 50], [232, 105], [258, 75], [284, 118], [310, 80], [336, 98], [362, 66]].map(([x, h], i) => (
        <g key={i}>
          <rect x={x} y={140 - h} width="22" height={h} fill="#150a24" />
          <rect x={x + 3} y={140 - h + 6} width="3" height={h - 12} fill={i % 2 ? '#2fe0ff' : '#ff6fa8'} opacity=".35" />
        </g>
      ))}
      <rect y="140" width="400" height="20" fill="#0d0a1f" />
      <Palm x={60} y={170} s={1.05} />
      <Palm x={118} y={176} s={0.7} flip />
    </Sky>
  );
}
