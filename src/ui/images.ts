// Illustrations générées pour Carnet VI (originales, sans logo ni personnage du jeu), servies depuis img/.
const CAT: Record<string, string> = {
  urgent: 'urgent', story: 'story', motel: 'motel', gang: 'gang', moses: 'moses', dunk: 'dunk', kyle: 'kyle',
  friends: 'friends', alvan: 'alvan', secrets: 'secrets', range: 'range', optional: 'leisure', final: 'final',
  'c3-urgent': 'urgent', 'c3-story': 'story', 'c3-heist': 'heist', 'c3-money': 'money', 'c3-yago': 'yago', 'c3-optional': 'leisure', 'c3-final': 'final',
};
export const catImg = (group: string) => `img/cat-${CAT[group] ?? 'story'}.webp`;
export const heroImg = (chapter: number) => `img/hero-ch${chapter === 3 ? 3 : 2}.webp`;
export const ALL_IMAGES = [...new Set(Object.values(CAT))].map((c) => `img/cat-${c}.webp`).concat(['img/hero-ch2.webp', 'img/hero-ch3.webp']);
