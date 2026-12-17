/* ============================================================================
 * Anime Pixel Legends — datos de la cuenta, equipo, objetivos y farmeo
 * Actualizado: 17 de diciembre de 2026
 *
 * Fuentes principales:
 *  - Datos de cuenta aportados por el usuario (estado real de su cuenta).
 *  - Anime Pixel Legends Wiki (Fandom): https://anime-pixel-legends.fandom.com
 *  - Registro de parches: https://animepixellegends-org.com/updates
 *  - Crests (imágenes y estadísticas): https://animepixellegends-org.com/crests
 *  - Roblox (página y API oficial): placeId 127888232241302 / universeId 10774764208
 * ========================================================================== */

export type Rarity = 'Mítico' | 'Legendario' | 'Épico' | 'Raro' | 'Secreto' | 'Común';
export type ItemRarity = 'Mítico' | 'Legendario';
export type ItemMethod = 'DROP' | 'CRAFT';
export type Element = 'Agua' | 'Fuego' | 'Naturaleza' | 'Luz' | 'Oscuro' | '—';

export const RARITY_COLORS: Record<Rarity, string> = {
  'Mítico': '#e03e52',
  'Legendario': '#f2b705',
  'Épico': '#9b51e0',
  'Raro': '#2d9cdb',
  'Secreto': '#57e6d9',
  'Común': '#a79ec4',
};

/* -------------------------------------------------------------------------- */
/*  Cuenta                                                                     */
/* -------------------------------------------------------------------------- */

export interface RaidProgress {
  id: string;
  name: string;
  difficulties: string[];
}

export const ACCOUNT = {
  power: 117447,
  powerLabel: '117,447',
  powerApprox: '~120k',
  story: {
    world: 'Mundo 1',
    completedDifficulties: ['Normal', 'Difícil', 'Pesadilla'],
  },
  raids: [
    { id: 'raid-1', name: 'Asalto 1', difficulties: ['Normal', 'Difícil'] },
    { id: 'raid-2', name: 'Asalto 2', difficulties: ['Normal', 'Difícil'] },
    { id: 'raid-3', name: 'Asalto 3', difficulties: ['Normal'] },
  ] satisfies RaidProgress[],
  initialGems: 408000,
  initialFragmentsOre: 0,
  playerLevelNote: 'Los códigos activos requieren nivel 25–55; el comercio se desbloquea en nivel 25.',
} as const;

/* -------------------------------------------------------------------------- */
/*  Equipo principal                                                           */
/* -------------------------------------------------------------------------- */

export const TEAM_UP = {
  id: 'two-strays',
  name: 'Two Strays',
  members: ['Sawtooth Hound', 'Crimson Hound'],
  bonuses: [
    { label: 'ATK', value: '+35%' },
    { label: 'HP máx.', value: '+20%' },
    { label: 'Daño especial', value: '+25%' },
  ],
  effect: {
    label: 'Bleed al inicio de cada oleada',
    detail: 'Todos los enemigos reciben Bleed: 8% del ATK por segundo durante 8 s.',
  },
  rule: 'Las formas [AWK] cuentan para la sinergia. El bonus solo se aplica a los héroes nombrados.',
  source: 'Anime Pixel Legends Wiki (Fandom) · Two Strays',
} as const;

export interface CatalogItem {
  id: string;
  name: string;
  altName?: string;
  rarity: ItemRarity;
  method: ItemMethod;
  chapter: string;
  location: string;
  locationEn?: string;
  auction?: { ref: string; range?: string };
  craft?: {
    station: string;
    material: string;
    cost: number;
    fragmentMapId: string;
    note?: string;
  };
  priority?: number;
  usedBy: string[];
  assetKey: string;
  asset: string;
  wikiNote?: string;
}

/** Catálogo de objetivos con fuente de obtención. Los 5 primeros son los datos de cuenta. */
export const CATALOG_ITEMS: CatalogItem[] = [
  {
    id: 'high-shaman-crown',
    name: 'High Shaman Crown',
    rarity: 'Mítico',
    method: 'DROP',
    chapter: 'Cap. 2',
    location: 'Puerta de la mazmorra',
    locationEn: 'Dungeon Gate',
    auction: { ref: '~990k', range: 'rango común 135k–400k' },
    priority: 1,
    usedBy: ['Slot 3 · Soporte', 'Slot 4 · Sanadora'],
    assetKey: 'gear.high-shaman-crown',
    asset: '/assets/gear/high-shaman-crown.png',
    wikiNote: 'Prioridad 1 para el Soporte. La wiki lo relaciona con Mana Stone; el dato de cuenta lo trata como drop directo/subasta por ser Mítico.',
  },
  {
    id: 'adolla-insect-core',
    name: 'Adolla Insect Core',
    altName: 'Cinder Insect Core',
    rarity: 'Mítico',
    method: 'DROP',
    chapter: 'Cap. 5',
    location: 'Catedral del Sol',
    locationEn: 'Sol Cathedral',
    usedBy: ['Slot 2 · DPS'],
    assetKey: 'gear.cinder-insect-core',
    asset: '/assets/gear/cinder-insect-core.png',
  },
  {
    id: 'lanza-del-relampago',
    name: 'Lanza del Relámpago',
    altName: 'Lanza del Relampago',
    rarity: 'Mítico',
    method: 'DROP',
    chapter: 'Cap. 7',
    location: 'Desierto hueco',
    locationEn: 'Hollow Desert',
    auction: { ref: '~865k' },
    usedBy: ['Slot 2 · DPS'],
    assetKey: 'gear.lanza-del-relampago',
    asset: '/assets/gear/lanza-del-relampago.png',
  },
  {
    id: 'shukaku-sand-mantle',
    name: 'Shukaku Sand Mantle',
    rarity: 'Mítico',
    method: 'DROP',
    chapter: 'Cap. 3',
    location: 'Pueblo de hojas',
    locationEn: 'Leaf Village',
    usedBy: ['Slot 1 · Tanque'],
    assetKey: 'gear.shukaku-sand-mantle',
    asset: '/assets/gear/shukaku-sand-mantle.png',
  },
  {
    id: 'nightfall-greatsword',
    name: 'Yoru',
    altName: 'Nightfall Greatsword',
    rarity: 'Legendario',
    method: 'CRAFT',
    chapter: 'Herrero',
    location: 'Fortaleza marina',
    locationEn: 'Marine Fortress',
    craft: {
      station: 'Herrero',
      material: 'Marine Steel',
      cost: 150,
      fragmentMapId: 'marine-fortress',
      note: 'Alternativa legendaria para el DPS; 359/150 disponibles permiten 2 intentos.',
    },
    usedBy: ['Slot 2 · DPS'],
    assetKey: 'gear.nightfall-greatsword',
    asset: '/assets/gear/nightfall-greatsword.png',
  },
];

export const MYTHIC_RULE =
  'Los objetos Míticos no se pueden fabricar en el Herrero. Solo se obtienen como drop directo o en la Casa de Subastas.';

/* -------------------------------------------------------------------------- */
/*  Gear                                                                       */
/* -------------------------------------------------------------------------- */

export interface GearPiece {
  id: string;
  name: string;
  altName?: string;
  rarity: Rarity;
  role: string;
  tier?: string;
  assetKey?: string;
  asset?: string;
  location?: string;
  method?: ItemMethod;
  flex?: boolean;
  note?: string;
}

export interface GearRef extends GearPiece {
  /** Grado y nivel actuales, p. ej. “A 83% +10”. */
  grade?: string;
  /** Etiqueta de objetivo: OBJETIVO, ALTERNATIVA, PRIORIDAD 1, MANTENER… */
  tag?: string;
}

const GEAR_CATALOG: Record<string, GearPiece> = {
  'palehorn-helm': {
    id: 'palehorn-helm',
    name: 'Ulquiorra Horn Helm',
    altName: 'Palehorn Helm',
    rarity: 'Legendario',
    role: 'Tanque',
    tier: 'B',
    assetKey: 'gear.palehorn-helm',
    asset: '/assets/gear/palehorn-helm.png',
    location: 'Cap. 7 · Desierto hueco',
    method: 'CRAFT',
  },
  'ribcage-plate': {
    id: 'ribcage-plate',
    name: 'Armadura de costillas',
    altName: 'Ribcage Plate',
    rarity: 'Legendario',
    role: 'Tanque',
    tier: 'C',
    assetKey: 'gear.ribcage-plate',
    asset: '/assets/gear/ribcage-plate.png',
    location: 'Raids · Arsenal Horror',
    method: 'DROP',
  },
  'dune-warden-vessel': {
    id: 'dune-warden-vessel',
    name: 'Gaara Sand Gourd',
    altName: 'Dune Warden Vessel',
    rarity: 'Legendario',
    role: 'Tanque',
    tier: 'D',
    assetKey: 'gear.dune-warden-vessel',
    asset: '/assets/gear/dune-warden-vessel.png',
    location: 'Cap. 3 · Pueblo de hojas',
    method: 'CRAFT',
  },
  'shukaku-sand-mantle': {
    id: 'shukaku-sand-mantle',
    name: 'Shukaku Sand Mantle',
    rarity: 'Mítico',
    role: 'Tanque',
    tier: 'C',
    assetKey: 'gear.shukaku-sand-mantle',
    asset: '/assets/gear/shukaku-sand-mantle.png',
    location: 'Cap. 3 · Pueblo de hojas',
    method: 'DROP',
  },
  'thousand-hands-mantle': {
    id: 'thousand-hands-mantle',
    name: 'Thousand Hands Mantle',
    rarity: 'Mítico',
    role: 'Tanque',
    tier: 'B',
    assetKey: 'gear.thousand-hands-mantle',
    asset: '/assets/gear/thousand-hands-mantle.png',
    location: 'Cap. 1 · Santuario de Wisteria',
    method: 'DROP',
  },
  'frostlord-bio-bracer': {
    id: 'frostlord-bio-bracer',
    name: 'Frieza Bio Bracer',
    altName: 'Frostlord Bio Bracer',
    rarity: 'Legendario',
    role: 'DPS',
    tier: 'C',
    assetKey: 'gear.frostlord-bio-bracer',
    asset: '/assets/gear/frostlord-bio-bracer.png',
    location: 'Cap. 9 · Planeta Verde',
    method: 'CRAFT',
  },
  'pantera-claw-gauntlet': {
    id: 'pantera-claw-gauntlet',
    name: 'Pantera Claw Gauntlet',
    rarity: 'Legendario',
    role: 'DPS',
    tier: 'D',
    assetKey: 'gear.pantera-claw-gauntlet',
    asset: '/assets/gear/pantera-claw-gauntlet.png',
    location: 'Cap. 7 · Desierto hueco',
    method: 'CRAFT',
  },
  'cinder-insect-core': {
    id: 'cinder-insect-core',
    name: 'Adolla Insect Core',
    altName: 'Cinder Insect Core',
    rarity: 'Mítico',
    role: 'DPS',
    tier: 'B',
    assetKey: 'gear.cinder-insect-core',
    asset: '/assets/gear/cinder-insect-core.png',
    location: 'Cap. 5 · Catedral del Sol',
    method: 'DROP',
  },
  'lanza-del-relampago': {
    id: 'lanza-del-relampago',
    name: 'Lanza del Relámpago',
    altName: 'Lanza del Relampago',
    rarity: 'Mítico',
    role: 'DPS',
    tier: 'B',
    assetKey: 'gear.lanza-del-relampago',
    asset: '/assets/gear/lanza-del-relampago.png',
    location: 'Cap. 7 · Desierto hueco',
    method: 'DROP',
  },
  'nightfall-greatsword': {
    id: 'nightfall-greatsword',
    name: 'Yoru',
    altName: 'Nightfall Greatsword',
    rarity: 'Legendario',
    role: 'DPS',
    tier: 'C',
    assetKey: 'gear.nightfall-greatsword',
    asset: '/assets/gear/nightfall-greatsword.png',
    location: 'Herrero · Fortaleza marina',
    method: 'CRAFT',
  },
  'control-chain': {
    id: 'control-chain',
    name: 'Control Chain',
    rarity: 'Legendario',
    role: 'Soporte',
    tier: 'C',
    assetKey: 'gear.control-chain',
    asset: '/assets/gear/control-chain.png',
    location: 'Cap. 4 · Ciudad del Diablo',
    method: 'CRAFT',
  },
  'vanguard-horn-helm': {
    id: 'vanguard-horn-helm',
    name: 'Ginyu Horn Helmet',
    altName: 'Vanguard Horn Helm',
    rarity: 'Legendario',
    role: 'Soporte',
    tier: 'C',
    assetKey: 'gear.vanguard-horn-helm',
    asset: '/assets/gear/vanguard-horn-helm.png',
    location: 'Cap. 9 · Planeta Verde',
    method: 'CRAFT',
  },
  'high-shaman-crown': {
    id: 'high-shaman-crown',
    name: 'High Shaman Crown',
    rarity: 'Mítico',
    role: 'Soporte',
    tier: 'A',
    assetKey: 'gear.high-shaman-crown',
    asset: '/assets/gear/high-shaman-crown.png',
    location: 'Cap. 2 · Puerta de la mazmorra',
    method: 'DROP',
  },
  'hexlord-staff': {
    id: 'hexlord-staff',
    name: 'Kargalgan Staff',
    altName: 'Hexlord Staff',
    rarity: 'Legendario',
    role: 'Soporte',
    tier: 'B',
    assetKey: 'gear.hexlord-staff',
    asset: '/assets/gear/hexlord-staff.png',
    location: 'Cap. 2 · Puerta de la mazmorra',
    method: 'CRAFT',
  },
  'flex-slot': {
    id: 'flex-slot',
    name: 'Ranura flexible',
    rarity: 'Común',
    role: 'Flexible',
    flex: true,
    note: 'Energía / supervivencia',
  },
};

export function gear(id: string, extra: Partial<GearRef> = {}): GearRef {
  const base = GEAR_CATALOG[id];
  if (!base) throw new Error(`Gear desconocido: ${id}`);
  return { ...base, ...extra };
}

export function getGear(id: string): GearPiece {
  const piece = GEAR_CATALOG[id];
  if (!piece) throw new Error(`Gear desconocido: ${id}`);
  return piece;
}

/* -------------------------------------------------------------------------- */
/*  Crests                                                                     */
/* -------------------------------------------------------------------------- */

export interface Crest {
  id: string;
  name: string;
  rarity: Exclude<Rarity, 'Raro'>;
  odds: string;
  stats: string[];
  assetKey: string;
  asset: string;
}

export const CRESTS: Record<string, Crest> = {
  'celestial-sovereign': {
    id: 'celestial-sovereign',
    name: 'Celestial Sovereign',
    rarity: 'Secreto',
    odds: '0.0005% por cresta',
    stats: ['+40% HP', '+20% ATK', '+20% daño especial', '+25% defensa', '+10% velocidad', '+25% energía'],
    assetKey: 'crest.celestial-sovereign',
    asset: '/assets/crests/celestial-sovereign.webp',
  },
  'void-monarch': {
    id: 'void-monarch',
    name: 'Void Monarch',
    rarity: 'Secreto',
    odds: '0.0005% por cresta',
    stats: ['+30% HP', '+25% ATK', '+25% daño especial', '+15% defensa', '+15% velocidad', '+20% energía'],
    assetKey: 'crest.void-monarch',
    asset: '/assets/crests/void-monarch.webp',
  },
  'drums-of-liberation': {
    id: 'drums-of-liberation',
    name: 'Drums of Liberation',
    rarity: 'Mítico',
    odds: '0.033% por cresta',
    stats: ['+30% ATK', '+25% velocidad', '+10% esquiva'],
    assetKey: 'crest.drums-of-liberation',
    asset: '/assets/crests/drums-of-liberation.webp',
  },
  'twin-dragon-sovereign': {
    id: 'twin-dragon-sovereign',
    name: 'Twin Dragon Sovereign',
    rarity: 'Mítico',
    odds: '0.033% por cresta',
    stats: ['+40% daño especial', '+30% ganancia de energía', '+12% crítico'],
    assetKey: 'crest.twin-dragon-sovereign',
    asset: '/assets/crests/twin-dragon-sovereign.webp',
  },
  'moonlight-miracle': {
    id: 'moonlight-miracle',
    name: 'Moonlight Miracle',
    rarity: 'Mítico',
    odds: '0.033% por cresta',
    stats: ['+45% HP', '+15% defensa', '+5% robo de vida'],
    assetKey: 'crest.moonlight-miracle',
    asset: '/assets/crests/moonlight-miracle.webp',
  },
  'perfect-susanoo': {
    id: 'perfect-susanoo',
    name: 'Perfect Susanoo',
    rarity: 'Legendario',
    odds: '0.33% por cresta',
    stats: ['+25% ATK', '+12% defensa'],
    assetKey: 'crest.perfect-susanoo',
    asset: '/assets/crests/perfect-susanoo.webp',
  },
  'phoenix-of-rebirth': {
    id: 'phoenix-of-rebirth',
    name: 'Phoenix of Rebirth',
    rarity: 'Legendario',
    odds: '0.33% por cresta',
    stats: ['+20% ATK', '+4% robo de vida'],
    assetKey: 'crest.phoenix-of-rebirth',
    asset: '/assets/crests/phoenix-of-rebirth.webp',
  },
  'eternal-dragon': {
    id: 'eternal-dragon',
    name: 'Eternal Dragon',
    rarity: 'Legendario',
    odds: '0.33% por cresta',
    stats: ['+30% HP', '+10% defensa'],
    assetKey: 'crest.eternal-dragon',
    asset: '/assets/crests/eternal-dragon.webp',
  },
  'frozen-soul': {
    id: 'frozen-soul',
    name: 'Frozen Soul',
    rarity: 'Épico',
    odds: '3.33% por cresta',
    stats: ['+20% daño especial', '+15% ganancia de energía'],
    assetKey: 'crest.frozen-soul',
    asset: '/assets/crests/frozen-soul.webp',
  },
  'water-breathing': {
    id: 'water-breathing',
    name: 'Water Breathing',
    rarity: 'Épico',
    odds: '3.33% por cresta',
    stats: ['+15% velocidad', '+10% ATK'],
    assetKey: 'crest.water-breathing',
    asset: '/assets/crests/water-breathing.webp',
  },
  'sharingan': {
    id: 'sharingan',
    name: 'Sharingan',
    rarity: 'Épico',
    odds: '3.33% por cresta',
    stats: ['+8% crítico', '+5% esquiva'],
    assetKey: 'crest.sharingan',
    asset: '/assets/crests/sharingan.webp',
  },
  'wings-of-freedom': {
    id: 'wings-of-freedom',
    name: 'Wings of Freedom',
    rarity: 'Común',
    odds: '29.63% por cresta',
    stats: ['+8% velocidad'],
    assetKey: 'crest.wings-of-freedom',
    asset: '/assets/crests/wings-of-freedom.webp',
  },
  'thunder-breathing': {
    id: 'thunder-breathing',
    name: 'Thunder Breathing',
    rarity: 'Común',
    odds: '29.63% por cresta',
    stats: ['+10% ATK'],
    assetKey: 'crest.thunder-breathing',
    asset: '/assets/crests/thunder-breathing.webp',
  },
  'will-of-fire': {
    id: 'will-of-fire',
    name: 'Will of Fire',
    rarity: 'Común',
    odds: '29.63% por cresta',
    stats: ['+15% HP'],
    assetKey: 'crest.will-of-fire',
    asset: '/assets/crests/will-of-fire.webp',
  },
};

export const CREST_PITY = {
  secretAt: 10000,
  text: 'La pity garantiza una cresta Secreta (no una concreta) en 10,000 tiradas.',
  tokenOdds: '88.9% Común · 10% Épico · 1% Legendario · 0.1% Mítico · 0.001% Secreto por tirada.',
  wikiNote: 'Dos crests Secret tienen cifras de HP/ATK que varían entre fuentes; aquí se usan las cifras de Fandom.',
};

function crestSlot(targets: string[], alts: string[], altTags: Record<string, string> = {}) {
  return { targets, alts, altTags };
}

export interface AltHeroView {
  id: string;
  label: string;
  displayName: string;
  realName: string;
  rarity: Rarity;
  role: string;
  element: Element;
  awakened: boolean;
  assetKey: string;
  asset: string;
  note: string;
}

export interface HeroSlot {
  slot: number;
  position: string;
  displayName: string;
  realName: string;
  awakenedName?: string;
  rarity: Rarity;
  role: string;
  element: Element;
  awakened: boolean;
  assetKey: string;
  asset: string;
  current: GearRef[];
  reserve?: GearRef[];
  target: GearRef[];
  crest: { targets: string[]; alts: string[]; altTags: Record<string, string> };
  altHero?: AltHeroView;
  planNote?: string;
}

export const HERO_SLOTS: HeroSlot[] = [
  {
    slot: 1,
    position: 'Frontal izquierdo',
    displayName: 'Sawtooth Hound',
    realName: 'Sawtooth Hound',
    awakenedName: 'Sawtooth Warhound',
    rarity: 'Mítico',
    role: 'Tanque',
    element: 'Agua',
    awakened: true,
    assetKey: 'hero.sawtooth-warhound',
    asset: '/assets/heroes/sawtooth-warhound.png',
    current: [
      gear('palehorn-helm', { grade: 'A 83% +10' }),
      gear('ribcage-plate', { grade: 'S 90% +10' }),
    ],
    reserve: [gear('dune-warden-vessel', { grade: 'B 67% +7' })],
    target: [
      gear('palehorn-helm', { tag: 'MANTENER' }),
      gear('shukaku-sand-mantle', { tag: 'OBJETIVO' }),
      gear('thousand-hands-mantle', { tag: 'ALTERNATIVA' }),
    ],
    crest: crestSlot(['moonlight-miracle'], ['eternal-dragon']),
    planNote: 'Protege la línea frontal y aplica Bleed con la sinergia. Prioriza HP, defensa y robo de vida.',
  },
  {
    slot: 2,
    position: 'Frontal derecho',
    displayName: 'Crimson Hound',
    realName: 'Crimson Hound',
    awakenedName: 'Crimson Warhound',
    rarity: 'Mítico',
    role: 'DPS a distancia',
    element: 'Agua',
    awakened: false,
    assetKey: 'hero.crimson-hound',
    asset: '/assets/heroes/crimson-hound.png',
    current: [
      gear('frostlord-bio-bracer', { grade: 'A 76% +6' }),
      gear('pantera-claw-gauntlet', { grade: 'C 36% +7' }),
    ],
    target: [
      gear('cinder-insect-core', { tag: 'OBJETIVO' }),
      gear('lanza-del-relampago', { tag: 'OBJETIVO' }),
      gear('nightfall-greatsword', { tag: 'ALTERNATIVA' }),
    ],
    crest: crestSlot(['drums-of-liberation'], ['void-monarch', 'twin-dragon-sovereign'], {
      'void-monarch': 'RAIDS',
    }),
    altHero: {
      id: 'crimson-lioness',
      label: 'Leona carmesí',
      displayName: 'Leona carmesí',
      realName: 'Crimson Lioness',
      rarity: 'Secreto',
      role: 'DPS cuerpo a cuerpo',
      element: 'Fuego',
      awakened: false,
      assetKey: 'hero.crimson-lioness',
      asset: '/assets/heroes/crimson-lioness.png',
      note: 'Vista alternativa con Leona carmesí (Crimson Lioness). Al no estar Crimson Hound en el equipo, Two Strays queda inactiva.',
    },
    planNote: 'DPS principal a distancia. Escala ATK y daño especial; Yoru es la alternativa legendaria si no cae un Mítico.',
  },
  {
    slot: 3,
    position: 'Trasero izquierdo',
    displayName: 'Stone World Scientist',
    realName: 'Stone World Scientist',
    awakenedName: 'Jefe del Reino de la Ciencia',
    rarity: 'Legendario',
    role: 'Soporte',
    element: 'Naturaleza',
    awakened: true,
    assetKey: 'hero.chief-kingdom-science',
    asset: '/assets/heroes/chief-kingdom-science.png',
    current: [
      gear('control-chain', { grade: 'B 57% +8' }),
      gear('vanguard-horn-helm', { grade: 'B 61% +6' }),
    ],
    target: [
      gear('high-shaman-crown', { tag: 'PRIORIDAD 1' }),
      gear('hexlord-staff', { tag: 'OBJETIVO' }),
      gear('control-chain', { tag: 'MANTENER' }),
    ],
    crest: crestSlot(['twin-dragon-sovereign'], ['moonlight-miracle']),
    planNote: 'Soporte con Armor Break. High Shaman Crown es la prioridad 1 para acelerar especiales y revivir aliados.',
  },
  {
    slot: 4,
    position: 'Trasero derecho',
    displayName: 'Diosa de la luz',
    realName: 'Silver Princess',
    awakenedName: 'Diosa de la luz',
    rarity: 'Legendario',
    role: 'Sanadora',
    element: 'Luz',
    awakened: true,
    assetKey: 'hero.goddess-of-light',
    asset: '/assets/heroes/goddess-of-light.png',
    current: [
      gear('hexlord-staff', { grade: 'A 72% +7' }),
      gear('flex-slot', { tag: 'FLEX' }),
    ],
    target: [
      gear('high-shaman-crown', { tag: 'PRIORIDAD 1' }),
      gear('hexlord-staff', { tag: 'MANTENER' }),
      gear('control-chain', { tag: 'ALTERNATIVA' }),
      gear('vanguard-horn-helm', { tag: 'ALTERNATIVA' }),
    ],
    crest: crestSlot(['twin-dragon-sovereign'], ['moonlight-miracle']),
    planNote: 'Curación, purificación y revivir. La segunda ranura es flexible: energía o supervivencia según lo que falte.',
  },
];

/* -------------------------------------------------------------------------- */
/*  Mapas, fragmentos y recursos                                              */
/* -------------------------------------------------------------------------- */

export interface GameMap {
  id: string;
  chapter: number;
  name: string;
  nameEn: string;
  material: string;
  initialFragments: number;
  stageName?: string;
}

export const MAPS: GameMap[] = [
  { id: 'wisteria-shrine', chapter: 1, name: 'Santuario de Wisteria', nameEn: 'Wisteria Shrine', material: 'Demon Horn', initialFragments: 336 },
  { id: 'dungeon-gate', chapter: 2, name: 'Puerta de la mazmorra', nameEn: 'Dungeon Gate', material: 'Mana Stone', initialFragments: 336, stageName: 'The Boss Room' },
  { id: 'leaf-village', chapter: 3, name: 'Pueblo de hojas', nameEn: 'Leaf Village', material: 'Chakra Seal', initialFragments: 345 },
  { id: 'devil-city', chapter: 4, name: 'Ciudad del Diablo', nameEn: 'Devil City', material: 'Devil Steel', initialFragments: 336 },
  { id: 'sol-cathedral', chapter: 5, name: 'Catedral del Sol', nameEn: 'Sol Cathedral', material: 'Ignition Core', initialFragments: 631 },
  { id: 'marine-fortress', chapter: 6, name: 'Fortaleza marina', nameEn: 'Marine Fortress', material: 'Marine Steel', initialFragments: 359 },
  { id: 'hollow-desert', chapter: 7, name: 'Desierto hueco', nameEn: 'Hollow Desert', material: 'Hollow Bone', initialFragments: 339 },
  { id: 'death-city', chapter: 8, name: 'Ciudad de la Muerte', nameEn: 'Death City', material: 'Madness Soul', initialFragments: 186 },
  { id: 'green-planet', chapter: 9, name: 'Planeta Verde', nameEn: 'Green Planet', material: 'Battle Armor', initialFragments: 394 },
];

export const CRAFT_COST_LEGENDARY = 150;

export const INITIAL_FRAGMENTS: Record<string, number> = Object.fromEntries(
  MAPS.map((m) => [m.id, m.initialFragments]),
);

export function getMap(id: string): GameMap {
  const map = MAPS.find((m) => m.id === id);
  if (!map) throw new Error(`Mapa desconocido: ${id}`);
  return map;
}

/* -------------------------------------------------------------------------- */
/*  Calculadora de farmeo                                                      */
/* -------------------------------------------------------------------------- */

export interface FarmStage {
  id: string;
  code: string;
  mapId: string;
  chapter: number;
  mapName: string;
  mapNameEn: string;
  difficulty: 'Pesadilla';
  stageName: string;
  label: string;
}

/** Etapas x-5 de Pesadilla (tabla verificada). La 2-5 es la predeterminada. */
export const FARM_STAGES: FarmStage[] = MAPS.map((m) => ({
  id: `${m.chapter}-5`,
  code: `${m.chapter}-5`,
  mapId: m.id,
  chapter: m.chapter,
  mapName: m.name,
  mapNameEn: m.nameEn,
  difficulty: 'Pesadilla',
  stageName: m.stageName ?? 'Etapa de jefe',
  label: `${m.chapter}-5 · ${m.name} · Pesadilla`,
}));

export const DEFAULT_STAGE_ID = '2-5';

export type DropTier = 'Mítico' | 'Legendario' | 'Épico';

export interface DropSource {
  id: 'boss' | 'elite' | 'fodder';
  label: string;
  description: string;
  rates: Record<DropTier, number>;
}

/** Probabilidades verificadas para Pesadilla x-5 (ej. 2-5 The Boss Room). */
export const DROP_SOURCES: DropSource[] = [
  {
    id: 'boss',
    label: 'Boss',
    description: 'Jefe de etapa',
    rates: { 'Mítico': 0.003, 'Legendario': 0.25, 'Épico': 0.15 },
  },
  {
    id: 'elite',
    label: 'Elite',
    description: 'Enemigo de élite',
    rates: { 'Mítico': 0.002, 'Legendario': 0.15, 'Épico': 0.15 },
  },
  {
    id: 'fodder',
    label: 'Fodder',
    description: 'Enemigos comunes',
    rates: { 'Mítico': 0.0001, 'Legendario': 0.03, 'Épico': 0.15 },
  },
];

export const RUN_REWARDS = {
  fragments: 30,
  ore: 18,
  gems: 450,
  starsNote: 'Recompensa por run de 3 estrellas (Pesadilla x-5)',
} as const;

export const FARM_DEFAULTS = {
  runs: 50,
  minutesPerRun: 1,
} as const;

/* -------------------------------------------------------------------------- */
/*  Fuentes, actualidad y verificación                                         */
/* -------------------------------------------------------------------------- */

export const OFFICIAL_SNAPSHOT = {
  checkedAt: '17 dic 2026',
  source: 'Roblox Games API + Economy API',
  universeId: 10774764208,
  placeId: 127888232241302,
  creator: 'FairsGames',
  playing: 1317687,
  visits: 209200304,
  favorites: 141492,
  upVotes: 171248,
  downVotes: 12449,
  likeRatio: 93.2,
  maxPlayers: 24,
  created: '5 nov 2026',
  updated: '17 dic 2026, 09:09 UTC',
  currentTitle: 'Anime Pixel Legends',
  descriptionStatus: 'UPDATE 3 IS LIVE!',
  robloxUrl: 'https://www.roblox.com/games/127888232241302/Anime-Pixel-Legends',
  apiUrl: 'https://games.roblox.com/v1/games?universeIds=10774764208',
} as const;

export interface SourceEntry {
  id: string;
  category: 'Oficial' | 'Wiki' | 'Guía' | 'Datos';
  title: string;
  url: string;
  checked: string;
  usedFor: string;
  type: 'official' | 'wiki' | 'guide' | 'data';
}

export const SOURCES: SourceEntry[] = [
  {
    id: 'roblox',
    category: 'Oficial',
    title: 'Roblox — Anime Pixel Legends (FairsGames)',
    url: 'https://www.roblox.com/games/127888232241302/Anime-Pixel-Legends',
    checked: '17 dic 2026',
    usedFor: 'Descripción oficial, Store, Social Links (Discord), título y estado “UPDATE 3 IS LIVE!”.',
    type: 'official',
  },
  {
    id: 'roblox-api',
    category: 'Oficial',
    title: 'Roblox Games API / Votes API / Economy API',
    url: 'https://games.roblox.com/v1/games?universeIds=10774764208',
    checked: '17 dic 2026',
    usedFor: 'Instantánea de jugadores, visitas, favoritos, valoraciones, fecha de actualización y servidor de 24 jugadores.',
    type: 'official',
  },
  {
    id: 'discord',
    category: 'Oficial',
    title: 'Discord oficial de Anime Pixel Legends (#update-log, #codes)',
    url: 'https://discord.gg/zdR76HZvra',
    checked: '17 dic 2026',
    usedFor: 'Canal citado por el juego para notas de parche, códigos y avisos. Las notas completas solo están allí.',
    type: 'official',
  },
  {
    id: 'fandom',
    category: 'Wiki',
    title: 'Anime Pixel Legends Wiki (Fandom)',
    url: 'https://anime-pixel-legends.fandom.com/wiki/Anime_Pixel_Legends_Wiki',
    checked: '17 dic 2026',
    usedFor: 'Sprites originales de héroes y gear, páginas de gear (fuente, tier, stats), Team Ups, Crests y renombres de diciembre.',
    type: 'wiki',
  },
  {
    id: 'fandom-api',
    category: 'Datos',
    title: 'Fandom MediaWiki API (allimages / imageinfo)',
    url: 'https://anime-pixel-legends.fandom.com/api.php',
    checked: '17 dic 2026',
    usedFor: 'Resolución de URLs originales de los PNG y generación de public/assets/manifest.json.',
    type: 'data',
  },
  {
    id: 'org-updates',
    category: 'Guía',
    title: 'Anime Pixel Legends Update Log (animepixellegends-org.com)',
    url: 'https://animepixellegends-org.com/updates',
    checked: '17 dic 2026',
    usedFor: 'Cronología de parches: Update 3.2 (2 dic), QOL (7 dic), Big QOL Update (12 dic).',
    type: 'guide',
  },
  {
    id: 'org-crests',
    category: 'Datos',
    title: 'Crests — animepixellegends-org.com/crests',
    url: 'https://animepixellegends-org.com/crests',
    checked: '17 dic 2026',
    usedFor: 'Imágenes WEBP de las 14 crests (public/assets/crests) y contraste de estadísticas.',
    type: 'data',
  },
  {
    id: 'cave',
    category: 'Guía',
    title: 'CaveCasualties — Wiki y códigos (actualizado 17 dic 2026)',
    url: 'https://cavecasualties.org/anime-pixel-legends/',
    checked: '17 dic 2026',
    usedFor: 'Contraste de códigos activos, estado del juego y cronología de la tienda.',
    type: 'guide',
  },
  {
    id: 'pixelindex',
    category: 'Wiki',
    title: 'Pixel Index — animepixellegendswiki.gg',
    url: 'https://animepixellegendswiki.gg/reference/fighters/',
    checked: '17 dic 2026',
    usedFor: 'Verificación cruzada de que Sawtooth Hound, Sawtooth Warhound, Crimson Hound y Crimson Warhound existen en el índice de luchadores.',
    type: 'wiki',
  },
  {
    id: 'pocketgamer',
    category: 'Guía',
    title: 'Pocket Gamer — Tier list (actualizada 16 dic 2026)',
    url: 'https://www.pocketgamer.com/roblox/anime-pixel-legends-tier-list/',
    checked: '17 dic 2026',
    usedFor: 'Confirmar la inclusión de Contract Queen, Crimson Hound y Sawtooth Hound en la tier list del 16 dic.',
    type: 'guide',
  },
  {
    id: 'eurogamer',
    category: 'Guía',
    title: 'Eurogamer — Anime Pixel Legends tier list (9 dic 2026)',
    url: 'https://www.eurogamer.net/anime-pixel-legends-tier-list',
    checked: '17 dic 2026',
    usedFor: 'Contraste de roles y tiers de los héroes del equipo (Stone World Scientist, Silver Princess, etc.).',
    type: 'guide',
  },
  {
    id: 'beebom',
    category: 'Guía',
    title: 'Beebom — All Anime Pixel Legends Crests (11 dic 2026)',
    url: 'https://beebom.com/all-anime-pixel-legends-crests/',
    checked: '17 dic 2026',
    usedFor: 'Contraste de probabilidades y estadísticas de crests; se detectaron cifras distintas en las dos Secret.',
    type: 'guide',
  },
  {
    id: 'gameguide',
    category: 'Guía',
    title: 'Game.guide — Crests, Team-Ups y wiki (10–15 dic 2026)',
    url: 'https://www.game.guide/anime-pixel-legends/crests',
    checked: '17 dic 2026',
    usedFor: 'Contraste de pity de 10,000 tiradas, probabilidades por rareza y notas de Team-Ups.',
    type: 'guide',
  },
];

export interface RecentUpdate {
  id: string;
  date: string;
  title: string;
  status: 'live' | 'upcoming';
  points: string[];
  sourceUrl: string;
}

export const RECENT_UPDATES: RecentUpdate[] = [
  {
    id: 'queens-hounds',
    date: '15–16 dic 2026',
    title: 'The Queen’s Hounds',
    status: 'live',
    points: [
      'Banner limitado con Contract Queen (Secreta, Soporte), Crimson Hound (Mítica, DPS a distancia) y Sawtooth Hound (Mítico, Tanque).',
      'Crimson Hound y Sawtooth Hound activan Two Strays y se despiertan en Crimson Warhound / Sawtooth Warhound.',
      'El banner termina alrededor del 30 de diciembre; el código CONTRACTQUEEN aparece el 16 dic.',
    ],
    sourceUrl: 'https://anime-pixel-legends.fandom.com/wiki/Crimson_Hound',
  },
  {
    id: 'big-qol',
    date: '12 dic 2026',
    title: 'Big QOL Update',
    status: 'live',
    points: [
      'Gremios: Auto-Pick Best Party, tablero de misiones rediseñado y mejora de navegación.',
      'Combate: poder recomendado de raid más realista, rendirse termina la raid al instante y menos solapamientos de banners.',
      'Infinite Mode muestra oleada máxima y gemas por hora; mejoras de UI móvil, subastas y notificaciones.',
    ],
    sourceUrl: 'https://animepixellegends-org.com/updates',
  },
  {
    id: 'qol-7dic',
    date: '7 dic 2026',
    title: 'Quality of Life Update',
    status: 'live',
    points: [
      'Bloqueo de gear y mascotas; el equipo equipado muestra el icono del luchador.',
      'Fighter Index con pestañas de elemento, DPS en vivo y desglose por luchador.',
      'El comercio pasa a nivel 25 y algunos códigos añaden requisitos de nivel.',
    ],
    sourceUrl: 'https://animepixellegends-org.com/updates',
  },
  {
    id: 'update-32',
    date: '2 dic 2026',
    title: 'Update 3.2',
    status: 'live',
    points: [
      'Limit Break amplía el gear de +5 a +10 usando copias del mismo objeto.',
      'Subastas: entrega por correo, inspección de stats y filtro Buy Now.',
      'Las mascotas pueden ocultar la apariencia de su skin manteniendo el bonus.',
    ],
    sourceUrl: 'https://animepixellegends-org.com/updates',
  },
  {
    id: 'next-update',
    date: '19 dic 2026 · 16:00 UTC',
    title: 'NEXT UPDATE!',
    status: 'upcoming',
    points: [
      'Evento listado en Roblox del 19 dic 16:00 UTC al 20 dic 17:00 UTC.',
      'El contenido aún figura como “???” en la página oficial; no hay notas públicas confirmadas.',
    ],
    sourceUrl: 'https://www.roblox.com/games/127888232241302/Anime-Pixel-Legends',
  },
];

export interface VerificationNote {
  id: string;
  level: 'info' | 'warn';
  title: string;
  body: string;
}

export const VERIFICATION_NOTES: VerificationNote[] = [
  {
    id: 'renames',
    level: 'info',
    title: 'Renombres de gear en diciembre de 2026',
    body: 'Fandom registra que varios objetos cambiaron de nombre para evitar problemas de DMCA. La app mantiene el nombre que usas a diario y muestra el nombre nuevo como alias: Ulquiorra Horn Helm → Palehorn Helm; Frieza Bio Bracer → Frostlord Bio Bracer; Adolla Insect Core → Cinder Insect Core; Kargalgan Staff → Hexlord Staff; Ginyu Horn Helmet → Vanguard Horn Helm; Gaara Sand Gourd → Dune Warden Vessel; Yoru → Nightfall Greatsword.',
  },
  {
    id: 'mythic-craft',
    level: 'warn',
    title: 'High Shaman Crown: drop de cuenta vs. craft en Fandom',
    body: 'La ficha de Fandom de High Shaman Crown lo lista como obtenido en Dungeon Gate y “crafted from Mana Stone”. Tu dato de cuenta indica que los Míticos no se fabrican en el Herrero y que High Shaman Crown es drop directo o subasta. La app prioriza tu regla de cuenta; conviene comprobar la pestaña de crafting en el juego.',
  },
  {
    id: 'crest-secret',
    level: 'warn',
    title: 'Estadísticas de las crests Secret',
    body: 'Las fuentes discrepan en una línea de cada cresta Secret: Void Monarch aparece con +30% o +50% HP, y Celestial Sovereign con +20% o +35% ATK. La app usa los valores de Fandom (+30% HP y +20% ATK). La pity de 10,000 tiradas garantiza rareza Secreta, no una cresta concreta.',
  },
  {
    id: 'queens-date',
    level: 'info',
    title: 'Fecha de The Queen’s Hounds',
    body: 'Fandom data el añadido el 15 de diciembre; varias guías y el código CONTRACTQUEEN aparecen el 16 de diciembre. Se muestra como 15–16 dic.',
  },
  {
    id: 'official-wiki',
    level: 'info',
    title: 'No existe wiki oficial mantenida por FairsGames',
    body: 'FairsGames no gestiona una wiki propia: las notas completas viven en su Discord y la referencia pública más cercana es la página de Roblox. Las wikis y guías de fans se usan como fuentes secundarias y se indican como tales.',
  },
];
