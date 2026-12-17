import heroesJson from './heroes.json';
import gearJson from './gear.json';
import crestsJson from './crests.json';
import teamUpsJson from './teamups.json';
import sourcesJson from './sources.json';
import { lightenHex } from '../../lib/format';

/* -------------------------------------------------------------------------- */
/*  Tipos                                                                     */
/* -------------------------------------------------------------------------- */

export type HeroRarity = 'Rare' | 'Epic' | 'Legendary' | 'Mythic' | 'Secret' | 'Divine';
export type GearRarity = 'Common' | 'Epic' | 'Legendary' | 'Mythic' | 'Limited' | 'Secret' | 'Divine';
export type Role = 'DPS' | 'Tank' | 'Support';
export type ElementName = 'Fire' | 'Water' | 'Nature' | 'Light' | 'Dark';

export interface LevelRow {
  0: number; // nivel
  1: number; // HP
  2: number; // ATK
  3: number | null; // DPS
}

export interface HeroCaps {
  speedCap: number;
  crit: number;
  critCap: number;
  energy: number;
  energyCap: number;
  specialMultiplier: number;
  lifesteal: number;
  lifestealCap: number;
  defense: number;
  defenseCap: number;
  dodge: number;
  dodgeCap: number;
}

export interface HeroCombat {
  role: string | null;
  attack: string;
  attackRatio: number | null;
  interval: number | null;
  hits: number | null;
  specialPower: number | null;
  specialDamage: number | null;
  target: string;
  bonus: string;
  onHit: string;
  effects: string[];
  note: string;
  special: string;
  passive: string;
}

export interface Hero {
  id: string;
  name: string;
  baseName: string;
  baseSlug: string;
  isAwakened: boolean;
  rarity: HeroRarity;
  role: Role;
  element: ElementName;
  stars: number | null;
  devTier: string | null;
  obtainType: string;
  obtainRaw: string;
  howToGet: string;
  intro: string;
  added: string | null;
  awakening: { into: string; cost: string | null } | null;
  awakenedFrom: string | null;
  awakenedSlug?: string;
  stats: {
    hp: number | null;
    atk: number | null;
    speed: number | null;
    levels: number[][] | null;
    caps: HeroCaps;
    estimated: boolean;
  };
  combat: HeroCombat | null;
  traits: string[];
  special: string | null;
  passive: string | null;
  banner: string | null;
  statsSkills: string[];
  teamUps: string[];
  aliases: string[];
  sprite: string;
  sourcePage: string;
}

export interface GearStatLine {
  stat: string;
  key: string | null;
  min: number;
  max: number;
  percent: boolean;
}

export interface GearObtain {
  raw: string;
  method: string;
  kind: string;
  mapId: number | null;
  mapName: string | null;
  material: string | null;
  boss: string | null;
  raidId: string | null;
  label: string;
}

export interface GearItem {
  id: string;
  name: string;
  aliases: string[];
  rarity: GearRarity;
  role: Role;
  tier: string | null;
  stats: GearStatLine[];
  statsRaw: string;
  statsEstimatedFromPI: boolean;
  obtain: GearObtain | null;
  howToGet: string[];
  abilities: { name: string; text: string }[];
  trading: boolean;
  set: string | null;
  sprite: string;
  sourcePage: string;
}

export type StatModKey =
  | 'atkPct'
  | 'hpPct'
  | 'atkSpeedPct'
  | 'critPct'
  | 'critDmgPct'
  | 'specialDmgPct'
  | 'energyGainPct'
  | 'lifestealPct'
  | 'dodgePct'
  | 'damageReductionPct'
  | 'defensePct';

export interface Crest {
  id: string;
  name: string;
  rarity: GearRarity;
  rollChancePct: number | null;
  rate: string;
  stats: [StatModKey, number][];
  text: string;
  sprite: string;
  core: boolean;
  aliases: string[];
  obtain: string;
}

export interface TeamUp {
  id: string;
  name: string;
  heroes: string[];
  heroSlugs: string[];
  rarities: string[];
  bonusText: string;
  mods: Record<StatModKey, number>;
  effect: string | null;
  trio: boolean;
}

export interface StoryMap {
  id: number;
  name: string;
  world: number;
  enemies: string;
  weakTo: string;
  bosses: string[];
}

export interface Stage {
  id: string;
  name: string;
  map: string;
  enemyLevel: number;
  teamPower: number;
  firstClearGems: number;
  boss: boolean;
}

export interface Sources {
  updated: string;
  maps: StoryMap[];
  stages: Stage[];
  summoning: {
    costs: string[][];
    odds: string[][];
    standardMythics: string[];
    limitedBanners: string[][];
    rules: string[];
  };
  raids: { list: string[][]; difficulties: string[][]; dropRates: string[][]; sets: string[] };
  awakening: { rows: string[][]; rules: string[] };
  crests: { odds: string[][]; tokens: string[]; rolling: string[] };
  elementalRush: { bosses: { name: string; element: string; bring: string; set: string }[]; rules: string[] };
  worldBoss: { rules: string[] };
  bossRush: { rules: string[]; stages: string[][] };
  guildBoss: { rules: string[] };
  secretBoss: { rules: string[] };
  gearRules: string[];
  tierNotes: string[];
  elements: { order: string[]; chart: Record<string, Record<string, string>>; rules: string[] };
}

/* -------------------------------------------------------------------------- */
/*  Datos                                                                     */
/* -------------------------------------------------------------------------- */

export const HEROES = heroesJson as unknown as Hero[];
export const GEAR = gearJson as unknown as GearItem[];
export const CRESTS = crestsJson as unknown as Crest[];
export const TEAM_UPS = teamUpsJson as unknown as TeamUp[];
export const SOURCES = sourcesJson as unknown as Sources;

export const HERO_BY_ID: Record<string, Hero> = Object.fromEntries(HEROES.map((h) => [h.id, h]));
export const GEAR_BY_ID: Record<string, GearItem> = Object.fromEntries(GEAR.map((g) => [g.id, g]));
export const CREST_BY_ID: Record<string, Crest> = Object.fromEntries(CRESTS.map((c) => [c.id, c]));
export const TEAM_UP_BY_ID: Record<string, TeamUp> = Object.fromEntries(TEAM_UPS.map((t) => [t.id, t]));

export const HEROES_BASE = HEROES.filter((h) => !h.isAwakened);
export const HEROES_AWAKENED = HEROES.filter((h) => h.isAwakened);

/* -------------------------------------------------------------------------- */
/*  Etiquetas y colores                                                       */
/* -------------------------------------------------------------------------- */

export const HERO_RARITY_ES: Record<HeroRarity, string> = {
  Rare: 'Raro',
  Epic: 'Épico',
  Legendary: 'Legendario',
  Mythic: 'Mítico',
  Secret: 'Secreto',
  Divine: 'Divino',
};

export const GEAR_RARITY_ES: Record<GearRarity, string> = {
  Common: 'Común',
  Epic: 'Épico',
  Legendary: 'Legendario',
  Mythic: 'Mítico',
  Limited: 'Limitado',
  Secret: 'Secreto',
  Divine: 'Divino',
};

const DB_RARITY_COLORS: Record<string, string> = {
  Common: '#a79ec4',
  Rare: '#2d9cdb',
  Epic: '#9b51e0',
  Legendary: '#f2b705',
  Mythic: '#e03e52',
  Limited: '#a79ec4',
  Secret: '#57e6d9',
  Divine: '#f5f3fa',
};

export function rarityColor(rarity: string): string {
  return DB_RARITY_COLORS[rarity] || '#a79ec4';
}

export function rarityText(rarity: string): string {
  return lightenHex(rarityColor(rarity), rarity === 'Mythic' ? 0.3 : 0.22);
}

export function rarityLabel(rarity: string): string {
  return GEAR_RARITY_ES[rarity as GearRarity] || HERO_RARITY_ES[rarity as HeroRarity] || rarity;
}

export const ELEMENT_ES: Record<string, string> = {
  Fire: 'Fuego',
  Water: 'Agua',
  Nature: 'Naturaleza',
  Light: 'Luz',
  Dark: 'Oscuro',
};

export const ELEMENT_COLORS: Record<string, string> = {
  Fire: '#ff7a59',
  Water: '#4aa8ff',
  Nature: '#6fcf6a',
  Light: '#ffe07a',
  Dark: '#b58cff',
};

export const ROLE_ES: Record<string, string> = {
  DPS: 'DPS',
  Tank: 'Tanque',
  Support: 'Soporte',
};

export const STAT_LABELS: Record<string, string> = {
  hpFlat: 'HP',
  atkFlat: 'ATK',
  defensePct: 'Defensa',
  critPct: 'Prob. crítico',
  critDmgPct: 'Daño crítico',
  specialDmgPct: 'Daño especial',
  atkSpeedPct: 'Vel. de ataque',
  healingPct: 'Curación',
  dodgePct: 'Esquiva',
  energyPct: 'Energía',
  lifestealPct: 'Robo de vida',
  atkPct: 'ATK',
  hpPct: 'HP máx.',
  energyGainPct: 'Ganancia de energía',
  damageReductionPct: 'Daño recibido',
};

export const STAT_ORDER: StatModKey[] = [
  'atkPct',
  'hpPct',
  'specialDmgPct',
  'critPct',
  'critDmgPct',
  'atkSpeedPct',
  'energyGainPct',
  'lifestealPct',
  'dodgePct',
  'damageReductionPct',
  'defensePct',
];

export function modLabel(key: StatModKey): string {
  if (key === 'damageReductionPct') return 'Menos daño recibido';
  return STAT_LABELS[key] || key;
}

export function formatMod(key: StatModKey, value: number): string {
  if (key === 'damageReductionPct') return `-${value}%`;
  return `+${value}%`;
}

/* -------------------------------------------------------------------------- */
/*  Búsquedas                                                                 */
/* -------------------------------------------------------------------------- */

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ');

export function heroMatches(hero: Hero, query: string): boolean {
  const q = normalize(query);
  if (!q) return true;
  const hay = normalize([hero.name, hero.baseName, ...hero.aliases, hero.rarity, hero.element, hero.role].join(' '));
  return q.split(' ').every((part) => hay.includes(part));
}

export function gearMatches(gear: GearItem, query: string): boolean {
  const q = normalize(query);
  if (!q) return true;
  const hay = normalize([gear.name, ...gear.aliases, gear.rarity, gear.role, gear.obtain?.label || '', gear.obtain?.material || ''].join(' '));
  return q.split(' ').every((part) => hay.includes(part));
}

/** Etiqueta legible de la fuente de un gear. */
export function gearSourceKindLabel(kind: string | undefined | null): string {
  switch (kind) {
    case 'story':
      return 'Historia';
    case 'raid':
      return 'Asalto';
    case 'elemental':
      return 'Elemental Rush';
    case 'worldboss':
      return 'World Boss';
    case 'guildboss':
      return 'Guild Boss';
    case 'secretboss':
      return 'Jefe secreto';
    default:
      return 'Sin documentar';
  }
}

export function heroFormName(hero: Hero): string {
  return hero.isAwakened ? `${hero.name} [AWK]` : hero.name;
}
