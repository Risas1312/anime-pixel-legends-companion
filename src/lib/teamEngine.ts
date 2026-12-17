import {
  CREST_BY_ID,
  GEAR_BY_ID,
  HERO_BY_ID,
  HEROES,
  TEAM_UP_BY_ID,
  TEAM_UPS,
  type Crest,
  type GearItem,
  type Hero,
  type StatModKey,
  type TeamUp,
} from '../data/db';

/* -------------------------------------------------------------------------- */
/*  Estado del creador de equipo                                              */
/* -------------------------------------------------------------------------- */

export interface GearSlotState {
  gearId: string | null;
  plus: number; // 0..10
}

export interface HeroBuildState {
  heroId: string | null;
  level: number;
  gear: [GearSlotState, GearSlotState];
  crestId: string | null;
}

export interface BuilderState {
  heroes: HeroBuildState[];
}

export const EMPTY_GEAR_SLOT: GearSlotState = { gearId: null, plus: 0 };
export const MAX_LEVEL = 80;
export const AWAKENED_MIN_LEVEL = 60;
export const MAX_PLUS = 10;

function emptyHero(heroId: string | null, level = MAX_LEVEL): HeroBuildState {
  return {
    heroId,
    level,
    gear: [{ ...EMPTY_GEAR_SLOT }, { ...EMPTY_GEAR_SLOT }],
    crestId: null,
  };
}

export function defaultBuilderState(): BuilderState {
  return {
    heroes: [
      // Slot 1: Sawtooth Warhound (Frente L · Tanque)
      {
        heroId: 'sawtooth-warhound',
        level: 80,
        gear: [
          { gearId: 'palehorn-helm', plus: 10 },      // Ulquiorra Horn Helm (A 83% +10)
          { gearId: 'ribcage-plate', plus: 10 },      // Armadura de costillas (S 90% +10)
        ],
        crestId: 'moonlight-miracle',                 // Moonlight Miracle (Mítica)
      },
      // Slot 2: Leona carmesí / Crimson Lioness (Frente R · Fighter/DPS principal)
      {
        heroId: 'crimson-lioness',
        level: 80,
        gear: [
          { gearId: 'mifune-sword-bundle', plus: 8 }, // Mifune Sword Bundle (S 95% +8)
          { gearId: 'frostlord-bio-bracer', plus: 6 }, // Frieza Bio Bracer (A 76% +6)
        ],
        crestId: 'drums-of-liberation',               // Drums of Liberation (Mítica)
      },
      // Slot 3: Diosa de la luz / Goddess of Light (Atrás L · Sanadora)
      {
        heroId: 'goddess-of-light',
        level: 80,
        gear: [
          { gearId: 'hexlord-staff', plus: 7 },       // Kargalgan Staff / Hexlord Staff (A 72% +7)
          { gearId: 'control-chain', plus: 8 },       // Control Chain (B 57% +8)
        ],
        crestId: 'twin-dragon-sovereign',             // Twin Dragon Sovereign (Mítica)
      },
      // Slot 4: Crimson Warhound (Atrás R · Ranged DPS)
      {
        heroId: 'crimson-warhound',
        level: 80,
        gear: [
          { gearId: 'nightfall-greatsword', plus: 0 }, // Yoru / Nightfall Greatsword (por fabricar)
          { gearId: 'pantera-claw-gauntlet', plus: 7 }, // Pantera Claw Gauntlet (ya la tienes)
        ],
        crestId: 'drums-of-liberation',               // Drums of Liberation (Mítica) o twin-dragon-sovereign
      },
    ],
  };
}

/** Valida y repara un estado guardado en localStorage. */
export function sanitizeBuilderState(raw: unknown): BuilderState {
  const fallback = defaultBuilderState();
  if (!raw || typeof raw !== 'object') return fallback;
  const heroes = (raw as { heroes?: unknown }).heroes;
  if (!Array.isArray(heroes)) return fallback;
  const out: HeroBuildState[] = [];
  for (let i = 0; i < 4; i++) {
    const h = heroes[i] as Partial<HeroBuildState> | undefined;
    if (!h || typeof h !== 'object') {
      out.push(emptyHero(null));
      continue;
    }
    const heroId = typeof h.heroId === 'string' && HERO_BY_ID[h.heroId] ? h.heroId : null;
    const hero = heroId ? HERO_BY_ID[heroId] : null;
    const minLevel = hero?.isAwakened ? AWAKENED_MIN_LEVEL : 1;
    const level = clamp(Math.round(Number(h.level) || MAX_LEVEL), minLevel, MAX_LEVEL);
    const gear: [GearSlotState, GearSlotState] = [{ ...EMPTY_GEAR_SLOT }, { ...EMPTY_GEAR_SLOT }];
    if (Array.isArray(h.gear)) {
      for (let g = 0; g < 2; g++) {
        const slot = h.gear[g] as Partial<GearSlotState> | undefined;
        const gearId = slot && typeof slot.gearId === 'string' && GEAR_BY_ID[slot.gearId] ? slot.gearId : null;
        const plus = clamp(Math.round(Number(slot?.plus) || 0), 0, MAX_PLUS);
        gear[g] = { gearId, plus };
      }
    }
    const crestId = typeof h.crestId === 'string' && CREST_BY_ID[h.crestId] ? h.crestId : null;
    out.push({ heroId, level, gear, crestId });
  }
  return { heroes: out };
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

/* -------------------------------------------------------------------------- */
/*  Niveles base                                                              */
/* -------------------------------------------------------------------------- */

export interface BaseAtLevel {
  hp: number;
  atk: number;
  speed: number;
  /** Nivel mínimo permitido para esta forma. */
  minLevel: number;
}

/** Interpola HP y ATK de la tabla de niveles de Pixel Index (niveles 1/40/60/80). */
export function baseAtLevel(hero: Hero, level: number): BaseAtLevel {
  const minLevel = hero.isAwakened ? AWAKENED_MIN_LEVEL : 1;
  const L = clamp(level, minLevel, MAX_LEVEL);
  const table = (hero.stats.levels || []).filter((r) => typeof r[0] === 'number' && typeof r[1] === 'number' && typeof r[2] === 'number');
  const speed = hero.stats.speed ?? 0.7;
  if (!table.length) {
    return { hp: hero.stats.hp ?? 0, atk: hero.stats.atk ?? 0, speed, minLevel };
  }
  const rows = [...table].sort((a, b) => a[0] - b[0]);
  if (L <= rows[0][0]) return { hp: rows[0][1], atk: rows[0][2], speed, minLevel };
  const last = rows[rows.length - 1];
  if (L >= last[0]) return { hp: last[1], atk: last[2], speed, minLevel };
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i];
    const b = rows[i + 1];
    if (L >= a[0] && L <= b[0]) {
      const t = (L - a[0]) / (b[0] - a[0]);
      return {
        hp: Math.round(a[1] + (b[1] - a[1]) * t),
        atk: Math.round(a[2] + (b[2] - a[2]) * t),
        speed,
        minLevel,
      };
    }
  }
  return { hp: last[1], atk: last[2], speed, minLevel };
}

/** Valor de una estadística de gear para un nivel de mejora +0..+10. */
export function gearStatValue(line: { min: number; max: number; percent: boolean }, plus: number): number {
  const t = clamp(plus, 0, MAX_PLUS) / MAX_PLUS;
  const raw = line.min + (line.max - line.min) * t;
  return line.percent ? round1(raw) : Math.round(raw);
}

export interface GearMods {
  hpFlat: number;
  atkFlat: number;
  defensePct: number;
  critPct: number;
  critDmgPct: number;
  specialDmgPct: number;
  atkSpeedPct: number;
  healingPct: number;
  dodgePct: number;
  energyPct: number;
  lifestealPct: number;
}

function emptyGearMods(): GearMods {
  return {
    hpFlat: 0,
    atkFlat: 0,
    defensePct: 0,
    critPct: 0,
    critDmgPct: 0,
    specialDmgPct: 0,
    atkSpeedPct: 0,
    healingPct: 0,
    dodgePct: 0,
    energyPct: 0,
    lifestealPct: 0,
  };
}

const GEAR_KEY_MAP: Record<string, keyof GearMods> = {
  HP: 'hpFlat',
  ATK: 'atkFlat',
  Defense: 'defensePct',
  Crit: 'critPct',
  'Crit damage': 'critDmgPct',
  'Special damage': 'specialDmgPct',
  'ATK Speed': 'atkSpeedPct',
  Healing: 'healingPct',
  Dodge: 'dodgePct',
  Energy: 'energyPct',
  Lifesteal: 'lifestealPct',
};

export function gearModsFor(gear: GearItem | null, plus: number): GearMods {
  const mods = emptyGearMods();
  if (!gear) return mods;
  for (const line of gear.stats) {
    const key = GEAR_KEY_MAP[line.stat] || (line.key as keyof GearMods | null);
    if (!key || !(key in mods)) continue;
    (mods[key] as number) += gearStatValue(line, plus);
  }
  return mods;
}

const EMPTY_TEAM_MODS: Record<StatModKey, number> = {
  atkPct: 0,
  hpPct: 0,
  atkSpeedPct: 0,
  critPct: 0,
  critDmgPct: 0,
  specialDmgPct: 0,
  energyGainPct: 0,
  lifestealPct: 0,
  dodgePct: 0,
  damageReductionPct: 0,
  defensePct: 0,
};

/* -------------------------------------------------------------------------- */
/*  Resultado del cálculo                                                     */
/* -------------------------------------------------------------------------- */

export interface HeroComputed {
  slot: number;
  state: HeroBuildState;
  hero: Hero | null;
  base: BaseAtLevel | null;
  gearMods: GearMods;
  crest: Crest | null;
  teamUp: TeamUp | null;
  mods: Record<StatModKey, number>;
  // stats finales
  hp: number;
  atk: number;
  speed: number;
  crit: number;
  critDmg: number;
  special: number;
  energy: number;
  energyGain: number;
  defense: number;
  lifesteal: number;
  dodge: number;
  damageReduction: number;
  healing: number;
  attackDamage: number;
  specialDamage: number;
  dps: number;
  power: number;
  warnings: string[];
}

export interface TeamComputation {
  heroes: HeroComputed[];
  active: { teamUp: TeamUp; slots: number[] }[];
  displaced: { teamUp: TeamUp; blockedBy: string[] }[];
  potential: { teamUp: TeamUp; missing: Hero[]; present: Hero[] }[];
  totals: { hp: number; atk: number; dps: number; power: number };
  roleCounts: Record<string, number>;
  elementCounts: Record<string, number>;
}

const CREST_KEYS: Record<string, StatModKey> = {
  atkPct: 'atkPct',
  hpPct: 'hpPct',
  specialDmgPct: 'specialDmgPct',
  defensePct: 'defensePct',
  atkSpeedPct: 'atkSpeedPct',
  energyGainPct: 'energyGainPct',
  critPct: 'critPct',
  dodgePct: 'dodgePct',
  lifestealPct: 'lifestealPct',
  damageReductionPct: 'damageReductionPct',
  critDmgPct: 'critDmgPct',
};

/** Identidad del héroe para team-ups (la forma despierta cuenta como su base). */
export function baseIdentity(hero: Hero | null): string | null {
  return hero ? hero.baseSlug : null;
}

export function computeTeam(state: BuilderState): TeamComputation {
  const heroes = state.heroes.slice(0, 4);
  const identities = heroes.map((h) => (h.heroId ? baseIdentity(HERO_BY_ID[h.heroId] || null) : null));

  // 1) Team-ups candidatos: todos sus miembros están en el equipo (por identidad base).
  const candidates: { teamUp: TeamUp; slots: number[] }[] = [];
  for (const tu of TEAM_UPS) {
    const slots: number[] = [];
    let ok = true;
    for (const slug of tu.heroSlugs) {
      const idx = identities.indexOf(slug);
      if (idx === -1) {
        ok = false;
        break;
      }
      slots.push(idx);
    }
    if (ok) candidates.push({ teamUp: tu, slots });
  }
  // 2) Un héroe solo puede tener un team-up activo: gana el de mayor bonus de ATK.
  candidates.sort((a, b) => b.teamUp.mods.atkPct - a.teamUp.mods.atkPct || b.teamUp.mods.specialDmgPct - a.teamUp.mods.specialDmgPct || a.teamUp.name.localeCompare(b.teamUp.name));
  const assigned = new Set<number>();
  const active: { teamUp: TeamUp; slots: number[] }[] = [];
  const displaced: { teamUp: TeamUp; blockedBy: string[] }[] = [];
  for (const c of candidates) {
    if (c.slots.some((s) => assigned.has(s))) {
      const blockerIds = c.slots
        .filter((s) => assigned.has(s))
        .map((s) => active.find((a) => a.slots.includes(s))?.teamUp.name)
        .filter((x): x is string => Boolean(x));
      displaced.push({ teamUp: c.teamUp, blockedBy: [...new Set(blockerIds)] });
      continue;
    }
    c.slots.forEach((s) => assigned.add(s));
    active.push(c);
  }

  // Equipo sin huecos: team-ups casi completos (para sugerencias).
  const potential: TeamComputation['potential'] = [];
  const filled = identities.filter((x): x is string => Boolean(x));
  if (filled.length >= 2) {
    for (const tu of TEAM_UPS) {
      const present = tu.heroSlugs.filter((s) => filled.includes(s));
      const missing = tu.heroSlugs.filter((s) => !filled.includes(s));
      if (missing.length > 0 && missing.length <= 1 && present.length >= 1) {
        const missingHeroes = missing
          .map((slug) => HEROES.find((h) => h.id === slug && !h.isAwakened))
          .filter((h): h is Hero => Boolean(h));
        const presentHeroes = present
          .map((slug) => HEROES.find((h) => h.id === slug && !h.isAwakened))
          .filter((h): h is Hero => Boolean(h));
        if (missingHeroes.length) potential.push({ teamUp: tu, missing: missingHeroes, present: presentHeroes });
      }
    }
  }

  const results: HeroComputed[] = heroes.map((hs, slot) => {
    const hero = hs.heroId ? HERO_BY_ID[hs.heroId] || null : null;
    const warnings: string[] = [];
    if (!hero) {
      return {
        slot,
        state: hs,
        hero: null,
        base: null,
        gearMods: emptyGearMods(),
        crest: null,
        teamUp: null,
        mods: { ...EMPTY_TEAM_MODS },
        hp: 0,
        atk: 0,
        speed: 0,
        crit: 0,
        critDmg: 0,
        special: 0,
        energy: 0,
        energyGain: 0,
        defense: 0,
        lifesteal: 0,
        dodge: 0,
        damageReduction: 0,
        healing: 0,
        attackDamage: 0,
        specialDamage: 0,
        dps: 0,
        power: 0,
        warnings,
      };
    }

    const level = clamp(hs.level, hero.isAwakened ? AWAKENED_MIN_LEVEL : 1, MAX_LEVEL);
    const base = baseAtLevel(hero, level);
    const caps = hero.stats.caps;

    // Gear
    const gearMods = emptyGearMods();
    for (const gs of hs.gear) {
      if (!gs.gearId) continue;
      const g = GEAR_BY_ID[gs.gearId];
      if (!g) continue;
      const gm = gearModsFor(g, gs.plus);
      for (const k of Object.keys(gearMods) as (keyof GearMods)[]) gearMods[k] += gm[k];
    }

    // Crest activa
    const crest = hs.crestId ? CREST_BY_ID[hs.crestId] || null : null;

    // Team-up activo de este héroe
    const act = active.find((a) => a.slots.includes(slot));
    const teamUp = act ? act.teamUp : null;

    // Modificadores porcentuales
    const mods: Record<StatModKey, number> = { ...EMPTY_TEAM_MODS };
    if (crest) {
      for (const [k, v] of crest.stats) {
        const key = CREST_KEYS[k] || k;
        mods[key] = (mods[key] || 0) + v;
      }
    }
    if (teamUp) {
      for (const k of Object.keys(mods) as StatModKey[]) mods[k] += teamUp.mods[k] || 0;
    }
    // La velocidad de ataque del gear se suma a la de team-up/crest.
    const atkSpeedPct = gearMods.atkSpeedPct + mods.atkSpeedPct;
    mods.atkSpeedPct = atkSpeedPct;

    const hp = Math.round((base.hp + gearMods.hpFlat) * (1 + mods.hpPct / 100));
    const atk = Math.round((base.atk + gearMods.atkFlat) * (1 + mods.atkPct / 100));
    const speed = Math.min(round1(base.speed * (1 + atkSpeedPct / 100)), caps.speedCap);
    const crit = Math.min(round1(caps.crit + gearMods.critPct + mods.critPct), caps.critCap);
    const critDmg = round1(150 + gearMods.critDmgPct + mods.critDmgPct);
    const special = round1(caps.specialMultiplier * 100 + gearMods.specialDmgPct + mods.specialDmgPct);
    const energy = Math.min(round1(caps.energy + gearMods.energyPct), caps.energyCap);
    const energyGain = round1(mods.energyGainPct);
    const defense = Math.min(round1(caps.defense + gearMods.defensePct + mods.defensePct), caps.defenseCap);
    const lifesteal = Math.min(round1(caps.lifesteal + gearMods.lifestealPct + mods.lifestealPct), caps.lifestealCap);
    const dodge = Math.min(round1(caps.dodge + gearMods.dodgePct + mods.dodgePct), caps.dodgeCap);
    const damageReduction = round1(mods.damageReductionPct);
    const healing = round1(gearMods.healingPct);

    const ratio = hero.combat?.attackRatio ?? 100;
    const hits = Math.max(1, hero.combat?.hits ?? 1);
    const attackDamage = Math.round((atk * ratio) / 100);
    const critFactor = 1 + (crit / 100) * (critDmg / 100 - 1);
    const specialFactor = 1 + (special - 100) / 250;
    const dps = Math.round(attackDamage * hits * speed * critFactor);
    const specialDamage = Math.round((atk * (hero.combat?.specialPower ?? 100) * special) / 100);
    const power = Math.round(
      hp * 0.5 + atk * 14 * (1 + speed) * critFactor * specialFactor + defense * 80 + dodge * 40 + lifesteal * 60,
    );

    if (hero.stats.estimated) warnings.push('Stats base estimadas: Pixel Index no publica la tabla de niveles de esta forma.');
    if (!hero.stats.levels) warnings.push('Sin tabla de niveles: se muestran los valores base publicados.');
    if (hero.isAwakened && level < AWAKENED_MIN_LEVEL) warnings.push('Las formas despiertas parten del nivel 60.');

    return {
      slot,
      state: hs,
      hero,
      base,
      gearMods,
      crest,
      teamUp,
      mods,
      hp,
      atk,
      speed,
      crit,
      critDmg,
      special,
      energy,
      energyGain,
      defense,
      lifesteal,
      dodge,
      damageReduction,
      healing,
      attackDamage,
      specialDamage,
      dps,
      power,
      warnings,
    };
  });

  const totals = results.reduce(
    (acc, r) => ({ hp: acc.hp + r.hp, atk: acc.atk + r.atk, dps: acc.dps + r.dps, power: acc.power + r.power }),
    { hp: 0, atk: 0, dps: 0, power: 0 },
  );
  const roleCounts: Record<string, number> = {};
  const elementCounts: Record<string, number> = {};
  for (const r of results) {
    if (!r.hero) continue;
    roleCounts[r.hero.role] = (roleCounts[r.hero.role] || 0) + 1;
    elementCounts[r.hero.element] = (elementCounts[r.hero.element] || 0) + 1;
  }

  return { heroes: results, active, displaced, potential, totals, roleCounts, elementCounts };
}

/* -------------------------------------------------------------------------- */
/*  ¿Combina este héroe con el equipo actual?                                 */
/* -------------------------------------------------------------------------- */

export type CombineStatus = 'en-equipo' | 'combina' | 'parcial' | 'no';

export interface CombineOpportunity {
  teamUp: TeamUp;
  /** Nombres base de los compañeros que ya están en el equipo. */
  present: string[];
  /** Nombres base de los compañeros que faltan. */
  missing: string[];
  /** true si el equipo ya tiene a todos los compañeros (se activa al añadirlo). */
  ready: boolean;
  /** true si el team-up ya está activo con este héroe dentro. */
  activeNow: boolean;
}

export interface CombineCheck {
  status: CombineStatus;
  opportunities: CombineOpportunity[];
  best: CombineOpportunity | null;
  /** true si el héroe ya ocupa una plaza del equipo. */
  inTeam: boolean;
  /** true si el equipo tiene una plaza libre. */
  hasEmptySlot: boolean;
}

/**
 * Comprueba si un héroe (en cualquiera de sus formas) combina con el equipo
 * guardado en el creador. Un team-up se activa si todos sus miembros están en
 * el equipo (la forma despierta cuenta como su forma base).
 */
export function checkCombine(hero: Hero, state: BuilderState): CombineCheck {
  const teamHeroes = state.heroes.map((h) => (h.heroId ? HERO_BY_ID[h.heroId] || null : null));
  const identities = teamHeroes.map((h) => baseIdentity(h));
  const target = baseIdentity(hero);
  const inTeam = identities.includes(target);
  const hasEmptySlot = state.heroes.some((h) => !h.heroId);

  const opportunities: CombineOpportunity[] = [];
  for (const tu of TEAM_UPS) {
    if (!target || !tu.heroSlugs.includes(target)) continue;
    const others = tu.heroSlugs.filter((s) => s !== target);
    const present = others.filter((s) => identities.includes(s));
    const missing = others.filter((s) => !identities.includes(s));
    const ready = missing.length === 0;
    // ¿Está activo ahora mismo con este héroe dentro?
    const inTeamCount = tu.heroSlugs.filter((s) => identities.includes(s)).length;
    const activeNow = inTeam && inTeamCount === tu.heroSlugs.length;
    // Referencia a los nombres base
    const nameOf = (slug: string) => HEROES.find((h) => h.id === slug && !h.isAwakened)?.name || slug;
    opportunities.push({
      teamUp: tu,
      present: present.map(nameOf),
      missing: missing.map(nameOf),
      ready,
      activeNow,
    });
  }
  opportunities.sort((a, b) => Number(b.activeNow) - Number(a.activeNow) || Number(b.ready) - Number(a.ready) || b.teamUp.mods.atkPct - a.teamUp.mods.atkPct);

  const bestReady = opportunities.find((o) => o.ready) || null;
  let status: CombineStatus;
  if (inTeam && bestReady?.activeNow) status = 'en-equipo';
  else if (inTeam) status = 'en-equipo';
  else if (bestReady) status = 'combina';
  else if (opportunities.some((o) => o.present.length > 0)) status = 'parcial';
  else status = 'no';

  return { status, opportunities, best: bestReady || opportunities[0] || null, inTeam, hasEmptySlot };
}

export const COMBINE_LABEL: Record<CombineStatus, string> = {
  'en-equipo': 'EN EQUIPO',
  combina: 'COMBINA',
  parcial: 'INCOMPLETO',
  no: 'SIN COMBO',
};

/** Nombres de los team-ups activos (para resúmenes). */
export function teamUpNames(ids: string[]): string[] {
  return ids.map((id) => TEAM_UP_BY_ID[id]?.name || id);
}

/* -------------------------------------------------------------------------- */
/*  Añadir un héroe al equipo del creador                                     */
/* -------------------------------------------------------------------------- */

export interface AddHeroResult {
  state: BuilderState;
  /** Slot donde ha quedado el héroe (0..3). */
  slot: number;
  /** Acción realizada. */
  action: 'added' | 'switched' | 'replaced' | 'same';
  /** Héroe que ocupaba el slot antes (si se reemplazó o cambió de forma). */
  previous: Hero | null;
  /** true si el héroe ya estaba en el equipo y no se ha tocado nada. */
  unchanged: boolean;
}

/**
 * Coloca un héroe en el equipo: si su forma (base o despierta) ya está en el
 * equipo, cambia esa plaza a la forma elegida; si hay un hueco libre, lo usa;
 * si el equipo está completo, reemplaza el slot 4.
 */
export function addHeroToTeam(state: BuilderState, heroId: string): AddHeroResult {
  const target = HERO_BY_ID[heroId];
  if (!target) return { state, slot: 3, action: 'same', previous: null, unchanged: true };
  const heroes = state.heroes.map((h) => ({
    ...h,
    gear: [{ ...h.gear[0] }, { ...h.gear[1] }] as [GearSlotState, GearSlotState],
  }));
  const identity = target.baseSlug;
  const existing = heroes.findIndex((h) => h.heroId && HERO_BY_ID[h.heroId]?.baseSlug === identity);
  const minLevel = target.isAwakened ? AWAKENED_MIN_LEVEL : 1;

  if (existing !== -1) {
    const cur = heroes[existing];
    const prev = cur.heroId ? HERO_BY_ID[cur.heroId] || null : null;
    if (cur.heroId === heroId) {
      return { state, slot: existing, action: 'same', previous: prev, unchanged: true };
    }
    cur.heroId = heroId;
    cur.level = Math.min(MAX_LEVEL, Math.max(minLevel, cur.level));
    return { state: { ...state, heroes }, slot: existing, action: 'switched', previous: prev, unchanged: false };
  }

  let slot = heroes.findIndex((h) => !h.heroId);
  if (slot === -1) slot = 3;
  const replacedId = heroes[slot].heroId;
  const prev = replacedId ? HERO_BY_ID[replacedId] || null : null;
  if (!prev) {
    heroes[slot].heroId = heroId;
    heroes[slot].level = MAX_LEVEL;
    return { state: { ...state, heroes }, slot, action: 'added', previous: null, unchanged: false };
  }
  heroes[slot] = {
    heroId,
    level: MAX_LEVEL,
    gear: [{ ...EMPTY_GEAR_SLOT }, { ...EMPTY_GEAR_SLOT }],
    crestId: null,
  };
  return { state: { ...state, heroes }, slot, action: 'replaced', previous: prev, unchanged: false };
}

/** Slot (0..3) en el que está un héroe (por identidad base), o -1. */
export function findHeroSlot(state: BuilderState, hero: Hero): number {
  return state.heroes.findIndex((h) => {
    if (!h.heroId) return false;
    const cur = HERO_BY_ID[h.heroId];
    return Boolean(cur && cur.baseSlug === hero.baseSlug);
  });
}
