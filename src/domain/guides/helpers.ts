import type { EquipmentItem, RawSource, Verification } from '../types';

export const VERIFIED_ON = '2026-12-01';

export function item(id: string, name: string, why: string, extra: Partial<EquipmentItem> = {}): EquipmentItem {
  return { id, name, why, verified: true, ...extra };
}
/** Objet suggéré par l'app mais non exigé par une source : marqué « à vérifier ». */
export function tip(id: string, name: string, why: string, extra: Partial<EquipmentItem> = {}): EquipmentItem {
  return { id, name, why, verified: false, ...extra };
}

export const MANUAL_SAVE = item(
  'save',
  'Sauvegarde manuelle dédiée',
  'Permet de recommencer avant un choix, un combat ou un point de non-retour.',
  { how: 'Menu pause → Sauvegarder, ou dormir dans un repaire.' },
);

export function ver(status: Verification['status'], sources: string[], notes?: string): Verification {
  return { status, date: VERIFIED_ON, sources, notes };
}

/** Sources complémentaires consultées pendant l'enrichissement (en plus de celles du carnet). */
export const EXTRA_SOURCES: RawSource[] = [
  { id: 'pp-afternoon', label: 'PowerPyx · Afternoon Delight', url: 'https://www.powerpyx.com/?p=369780' },
  { id: 'pp-prepare', label: 'PowerPyx · Prepare for Vice City', url: 'https://www.powerpyx.com/?p=369778' },
  { id: 'gb-checkingout', label: 'GTA Base · Checking Out', url: 'https://www.gtabase.com/gta-6/missions/checking-out' },
  { id: 'gb-savings', label: 'GTA Base · Save for the Future (BuckMe)', url: 'https://www.gtabase.com/gta-6/missions/save-for-the-future' },
  { id: 'gb-kingpin', label: 'GTA Base · Hit Kingpin Bowling', url: 'https://www.gtabase.com/gta-6/missions/hit-kingpin-bowling' },
  { id: 'gb-avery', label: 'GTA Base · Hit Avery Pawn', url: 'https://www.gtabase.com/gta-6/missions/hit-avery-pawn' },
  { id: 'tc-avery', label: 'TheClick · Code du coffre Avery Pawn', url: 'https://www.theclick.gg/?p=118897' },
  { id: 'pp-billy1', label: 'PowerPyx · Thrillbillies', url: 'https://www.powerpyx.com/?p=369773' },
  { id: 'gb-thrill', label: 'GTA Base · Thrillbillies', url: 'https://www.gtabase.com/gta-6/strangers/thrillbillies' },
  { id: 'tc-thrill', label: 'TheClick · Thrillbillies', url: 'https://www.theclick.gg/?p=119746' },
  { id: 'pp-billy2', label: 'PowerPyx · Twist Wrist, Smash, Grab', url: 'https://www.powerpyx.com/?p=369774' },
  { id: 'tc-billy2', label: 'TheClick · Twist Wrist, Smash, Grab', url: 'https://www.theclick.gg/?p=119749' },
  { id: 'pp-bret', label: 'PowerPyx · Veteran Hunted', url: 'https://www.powerpyx.com/?p=369779' },
  { id: 'gb-bret', label: 'GTA Base · Veteran Hunted', url: 'https://www.gtabase.com/gta-6/strangers/veteran-hunted' },
  { id: 'gb-impound', label: 'GTA Base · Impounded Vehicle', url: 'https://www.gtabase.com/gta-6/strangers/impounded-vehicle' },
  { id: 'pp-impound', label: 'PowerPyx · Impounded Vehicle', url: 'https://www.powerpyx.com/?p=369777' },
  { id: 'pp-meditation', label: 'PowerPyx · Lieux de méditation', url: 'https://www.powerpyx.com/?p=370569' },
  { id: 'gb-wyman', label: 'GTA Base · Wyman’s Classic Car Collection', url: 'https://www.gtabase.com/side-missions/gta-6/wyman-s-classic-car-collection' },
  { id: 'vgc-girls', label: 'VGC · Girl’s Trip', url: 'https://www.videogameschronicle.com/guide/gta-6-girls-trip-mission-walkthrough/' },
];
