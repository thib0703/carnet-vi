import raw from '../../data/missions.json';
import raw3 from '../../data/missions-ch3.json';
import type { Catalog, RawCatalog } from './types';
import { buildCatalog } from './catalog';
import { GUIDES, EXTRA_SOURCES } from './guides';

/** Version du catalogue : à incrémenter quand le contenu des guides change. */
export const CATALOG_VERSION = 'ch2-ch3-guides-2026-12-01';

export function loadCatalog(): Catalog {
  const cat = buildCatalog([raw as unknown as RawCatalog, raw3 as unknown as RawCatalog], GUIDES, CATALOG_VERSION);
  const ids = new Set(cat.sources.map((s) => s.id));
  for (const s of EXTRA_SOURCES) if (!ids.has(s.id)) cat.sources.push(s);
  return cat;
}

export const CATALOG = loadCatalog();
