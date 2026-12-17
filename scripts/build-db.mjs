#!/usr/bin/env node
/**
 * Genera la base de datos completa de la app a partir del volcado de fuentes
 * guardado en scripts/sources/ (sin acceso a red):
 *   - fandom-pages-content.json : wikitext de 391 páginas de la wiki de Fandom
 *                                 (180 héroes, 167 piezas de gear, guías).
 *   - pixidx-*.json             : datos de Pixel Index / Game.Guide
 *                                 (stats base, niveles, combate, gear, crests).
 *
 * Salida: src/data/db/*.json (héroes, gear, crests, team-ups, historia, fuentes).
 * Uso: node scripts/build-db.mjs
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(__dirname, 'sources');
const OUT = path.resolve(__dirname, '..', 'src', 'data', 'db');

const readJson = async (f) => JSON.parse(await readFile(path.join(SRC, f), 'utf8'));
const PAGES = await readJson('fandom-pages-content.json');
const PI_F = await readJson('pixidx-fighters.json');
const PI_G = await readJson('pixidx-gear.json');
const PI_C = await readJson('pixidx-crests.json');
const PI_E = await readJson('pixidx-extra.json');

/* -------------------------------------------------------------------------- */
/*  Utilidades                                                                */
/* -------------------------------------------------------------------------- */

const slugify = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const norm = (s) => slugify(s).replace(/-/g, '');
const num = (s) => Number(String(s).replace(/,/g, ''));

function stripRefs(s) {
  return s.replace(/<ref[^>]*\/>/g, '').replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '');
}

function plain(s) {
  let t = stripRefs(s);
  t = t.replace(/<!--[\s\S]*?-->/g, '');
  t = t.replace(/\{\{Rarity\|([^}|]+)[^}]*\}\}/g, '$1');
  t = t.replace(/\{\{Note\|[^}]*\}\}/g, '');
  t = t.replace(/\{\{([^{}]*)\}\}/g, (_, inner) => {
    const parts = inner.split('|');
    return parts.length > 1 ? parts[parts.length - 1] : parts[0];
  });
  t = t.replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2');
  t = t.replace(/\[\[([^\]]+)\]\]/g, '$1');
  t = t.replace(/'''?/g, '');
  t = t.replace(/&nbsp;/g, ' ');
  return t.replace(/[ \t]+/g, ' ').trim();
}

function section(text, name) {
  const re = new RegExp(`^==+\\s*${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*==+\\s*$`, 'm');
  const m = re.exec(text);
  if (!m) return '';
  const rest = text.slice(m.index + m[0].length);
  const next = /^==+\s*[^=\n]+?\s*==+\s*$/m.exec(rest);
  return (next ? rest.slice(0, next.index) : rest).trim();
}

function bullets(text) {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('*'))
    .map((l) => plain(l.replace(/^\*+\s*/, '')))
    .filter(Boolean);
}

function parseInfobox(text) {
  const end = text.indexOf('}}');
  const head = end >= 0 ? text.slice(0, end) : text;
  const out = {};
  for (const line of head.split('\n')) {
    const m = /^\|\s*([a-z_]+)\s*=\s*(.*)$/i.exec(line.trim());
    if (m) out[m[1].toLowerCase()] = m[2].trim();
  }
  return out;
}

/** Convierte una tabla wiki `{| ... |}` en filas de celdas. */
function parseTable(wikitext) {
  const rows = [];
  let cur = null;
  for (const rawLine of wikitext.split('\n')) {
    const line = rawLine.trim();
    if (line.startsWith('|-')) {
      if (cur) rows.push(cur);
      cur = [];
    } else if (line.startsWith('|') && cur !== null) {
      const cells = line
        .replace(/^\|+/, '')
        .split('||')
        .map((c) => c.replace(/^data-sort-value="[^"]*"\s*\|/, '').trim())
        .filter((c) => c !== '}');
      cur.push(...cells);
    } else if (line.startsWith('!')) {
      // cabecera
    }
  }
  if (cur && cur.length) rows.push(cur);
  return rows.filter((r) => r.length && r.some((c) => c !== ''));
}

/* -------------------------------------------------------------------------- */
/*  Historia (mapas y etapas)                                                 */
/* -------------------------------------------------------------------------- */

const storyText = PAGES['Story'] || '';
const mapsText = section(storyText, 'Maps');
const maps = parseTable(mapsText)
  .filter((r) => r.length >= 6)
  .map((r) => ({
    id: Number(r[0]),
    name: plain(r[1]),
    world: Number(r[2]),
    enemies: plain(r[3]),
    weakTo: plain(r[4]),
    bosses: plain(r[5]).split(/,\s*/),
  }));

const stages = parseTable(section(storyText, 'Stages'))
  .filter((r) => r.length >= 6)
  .map((r) => ({
    id: plain(r[0]),
    name: plain(r[1]),
    map: plain(r[2]),
    enemyLevel: num(plain(r[3])),
    teamPower: num(plain(r[4])),
    firstClearGems: num(plain(r[5])),
    boss: /\(boss\)/i.test(r[1]),
  }));

/* -------------------------------------------------------------------------- */
/*  Team-ups                                                                  */
/* -------------------------------------------------------------------------- */

const teamUpsRaw = parseTable(section(PAGES['Team Ups'] || '', 'All team ups')).filter((r) => r.length >= 4);
const teamUps = teamUpsRaw.map((r) => {
  const name = plain(r[0]);
  const heroes = [...r[1].matchAll(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g)].map((m) => m[1].trim());
  const rarities = [...r[2].matchAll(/\{\{Rarity\|([^}]+)\}\}/g)].map((m) => m[1].trim());
  const bonusText = plain(r[3]);

  // Modificadores estructurados del bonus (solo la parte antes del punto).
  const [modsPart, effectPart] = bonusText.split(/\.\s+/);
  const mods = { atkPct: 0, hpPct: 0, atkSpeedPct: 0, critPct: 0, critDmgPct: 0, specialDmgPct: 0, energyGainPct: 0, lifestealPct: 0, dodgePct: 0, damageReductionPct: 0, defensePct: 0 };
  const add = (key, v) => { mods[key] += v; };
  for (const part of modsPart.split(/,| and /).map((s) => s.trim()).filter(Boolean)) {
    const m = /^\+?([\d.]+)%\s+(.*)$/.exec(part);
    const dodges = /dodges\s+([\d.]+)%/.exec(part);
    const takes = /takes\s+([\d.]+)%\s+less damage/.exec(part);
    if (dodges) add('dodgePct', Number(dodges[1]));
    else if (takes) add('damageReductionPct', Number(takes[1]));
    else if (m) {
      const v = Number(m[1]);
      const k = m[2].toLowerCase();
      if (k.startsWith('atk') && !k.includes('speed')) add('atkPct', v);
      else if (k.includes('max hp')) add('hpPct', v);
      else if (k.includes('attack speed')) add('atkSpeedPct', v);
      else if (k.includes('crit chance')) add('critPct', v);
      else if (k.includes('crit damage')) add('critDmgPct', v);
      else if (k.includes('special damage')) add('specialDmgPct', v);
      else if (k.includes('energy gain')) add('energyGainPct', v);
      else if (k.includes('lifesteal')) add('lifestealPct', v);
      else if (k.includes('defense')) add('defensePct', v);
    }
  }
  return {
    id: slugify(name),
    name,
    heroes,
    heroSlugs: heroes.map(slugify),
    rarities,
    bonusText,
    mods,
    effect: effectPart ? effectPart.trim() : null,
    trio: heroes.length >= 3,
  };
});

/* -------------------------------------------------------------------------- */
/*  Héroes                                                                    */
/* -------------------------------------------------------------------------- */

const heroPages = Object.entries(PAGES).filter(([, text]) => /^\{\{\s*Hero\b/.test(text));
const gearPages = Object.entries(PAGES).filter(([, text]) => /^\{\{\s*Gear\b/.test(text));

// Nombres de cuenta / alias en español usados por la app v1.
const HERO_ALIASES = {
  'Crimson Lioness': ['Leona carmesí'],
  'Goddess of Light': ['Diosa de la luz'],
  'Sawtooth Warhound': ['Sawtooth Hound [AWK]'],
  'Chief of the Kingdom of Science': ['Stone World Scientist [AWK]'],
  'Silver Princess': ['Silver Princess'],
};

/** Tabla de la página Heroes: Hero | Rarity | Role | Element | Developer tier. */
const heroTableByTitle = new Map();
for (const r of parseTable(PAGES['Heroes'] || '')) {
  const m = /\[\[([^\]|]+)/.exec(r[0] || '');
  if (!m || r.length < 5) continue;
  heroTableByTitle.set(norm(m[1]), { name: m[1].trim(), rarity: plain(r[1]), role: plain(r[2]), element: plain(r[3]), tier: plain(r[4]) });
}

/** Tabla de la página Gear: Gear | Rarity | Role | Developer tier. */
const gearTableByTitle = new Map();
for (const r of parseTable(PAGES['Gear'] || '')) {
  const m = /\[\[([^\]|]+)/.exec(r[0] || '');
  if (!m || r.length < 4) continue;
  gearTableByTitle.set(norm(m[1]), { name: m[1].trim(), rarity: plain(r[1]), role: plain(r[2]), tier: plain(r[3]) });
}

const awakenCostByHero = new Map();
for (const r of parseTable(section(PAGES['Awakening'] || '', 'All awakenings'))) {
  const m = /\[\[([^\]|]+)/.exec(r[0] || '');
  const t = /\[\[([^\]|]+)/.exec(r[2] || '');
  if (m && t) awakenCostByHero.set(m[1].trim(), { into: t[1].trim(), cost: plain(r[3] || '') });
}

// Índice de Pixel Index por nombre normalizado.
const piByName = new Map(PI_F.map((f) => [norm(f.name), f]));
const piAwakenedByBase = new Map(PI_F.filter((f) => f.awakening).map((f) => [norm(f.awakening.name), f]));

const warnings = [];

const STAT_DEFAULTS = {
  speedCap: 1.15,
  crit: 5,
  critCap: 60,
  energy: 25,
  energyCap: 40,
  specialMultiplier: 1,
  lifesteal: 0,
  lifestealCap: 15,
  defense: 0,
  defenseCap: 75,
  dodge: 0,
  dodgeCap: 40,
};

function piStats(f) {
  const s = f.combat?.stats || {};
  return {
    speedCap: s.speedCap ?? STAT_DEFAULTS.speedCap,
    crit: s.crit ?? STAT_DEFAULTS.crit,
    critCap: s.critCap ?? STAT_DEFAULTS.critCap,
    energy: s.energy ?? STAT_DEFAULTS.energy,
    energyCap: s.energyCap ?? STAT_DEFAULTS.energyCap,
    specialMultiplier: s.specialMultiplier ?? STAT_DEFAULTS.specialMultiplier,
    lifesteal: s.lifesteal ?? STAT_DEFAULTS.lifesteal,
    lifestealCap: s.lifestealCap ?? STAT_DEFAULTS.lifestealCap,
    defense: s.defense ?? STAT_DEFAULTS.defense,
    defenseCap: s.defenseCap ?? STAT_DEFAULTS.defenseCap,
    dodge: s.dodge ?? STAT_DEFAULTS.dodge,
    dodgeCap: s.dodgeCap ?? STAT_DEFAULTS.dodgeCap,
  };
}

function combatOf(c, special, passive) {
  if (!c) return null;
  const clean = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : v);
  return {
    role: c.role || null,
    attack: clean(c.attack || ''),
    attackRatio: typeof c.ratio === 'number' ? c.ratio : null,
    interval: c.interval != null ? Number(c.interval) : null,
    hits: typeof c.hits === 'number' ? c.hits : null,
    specialPower: typeof c.power === 'number' ? c.power : null,
    specialDamage: typeof c.specialDamage === 'number' ? c.specialDamage : null,
    target: clean(c.target || ''),
    bonus: clean(c.bonus || ''),
    onHit: clean(c.onHit || ''),
    effects: (c.effects || []).map(clean),
    note: clean(c.note || ''),
    special: clean(special || ''),
    passive: clean(passive || ''),
  };
}

const heroes = [];
const heroPagesByTitle = new Map(heroPages.map(([t, x]) => [t, x]));

for (const [title, text] of heroPages) {
  const info = parseInfobox(text);
  const slug = slugify(title);
  const isAwakened = Boolean(info.awakened_from);
  const baseName = isAwakened ? info.awakened_from.replace(/\[\[|\]\]/g, '').trim() : title;

  let piBase = piByName.get(norm(baseName)) || null;
  let piAwk = piBase?.awakening || null;
  let piNameWarning = null;

  if (!piBase) {
    const byAwk = piAwakenedByBase.get(norm(baseName));
    if (byAwk) piBase = byAwk;
  }
  if (piBase && piBase.name.toLowerCase() !== baseName.toLowerCase() && !isAwakened) {
    // la página es una forma despierta cuyo nombre no coincide con el de Pixel Index
    const owner = piAwakenedByBase.get(norm(title));
    if (owner) { piBase = owner; piAwk = owner.awakening; }
  }
  if (piBase && piBase.awakening && !piAwk) piAwk = piBase.awakening;

  let levels = null;
  let formCombat = null;
  let hp = null;
  let atk = null;
  let speed = null;
  let estimated = false;
  let starCount = piBase?.stars ?? null;

  if (isAwakened) {
    if (piAwk) {
      if (norm(piAwk.name) !== norm(title)) {
        warnings.push(`Héroe despierto con nombre distinto: Fandom "${title}" vs Pixel Index "${piAwk.name}" (base ${baseName})`);
      }
      formCombat = piAwk.combat;
      levels = Array.isArray(formCombat?.levels) ? formCombat.levels : null;
      speed = formCombat?.interval ? Number((1 / Number(formCombat.interval)).toFixed(2)) : piBase.speed;
      starCount = piAwk.stars ?? (piBase.stars != null ? piBase.stars + 1 : null);
      if (levels && levels.length) {
        // Nivel 60 (o el primero disponible): % de la columna ATK del array de niveles.
        const first = levels[0];
        hp = first[1];
        atk = first[2];
      } else if (piBase) {
        // Sin tabla de niveles: se estima a partir de la forma base.
        estimated = true;
        const baseLast = piBase.combat?.levels?.[piBase.combat.levels.length - 1];
        const baseLv1 = piBase.combat?.levels?.[0];
        if (baseLast && baseLv1) {
          const ratioHp = baseLast[1] / baseLv1[1];
          const ratioAtk = baseLast[2] / baseLv1[2];
          hp = Math.round(baseLv1[1] * ratioHp * 1.22);
          atk = Math.round(baseLv1[2] * ratioAtk * 1.22);
        } else {
          hp = Math.round((piBase.hp || 500) * 7.5);
          atk = Math.round((piBase.atk || 50) * 7.5);
        }
        // Tabla estimada 60 → 80 con +25% por forma despierta.
        const hp80 = Math.round(hp * 1.54);
        const atk80 = Math.round(atk * 1.54);
        const spd = (formCombat?.interval ? 1 / Number(formCombat.interval) : speed) || 0.76;
        levels = [
          [60, hp, atk, Math.round((atk * spd * (formCombat?.ratio || 100)) / 100)],
          [80, hp80, atk80, Math.round((atk80 * spd * (formCombat?.ratio || 100)) / 100)],
        ];
      }
    } else if (piBase) {
      estimated = true;
      hp = Math.round(piBase.hp * 8);
      atk = Math.round(piBase.atk * 8);
      speed = piBase.speed;
      warnings.push(`Sin datos de Pixel Index para la forma despierta "${title}" (base ${baseName}); stats estimadas.`);
    }
  } else if (piBase) {
    formCombat = piBase.combat;
    levels = Array.isArray(formCombat?.levels) ? formCombat.levels : null;
    hp = piBase.hp;
    atk = piBase.atk;
    speed = piBase.speed;
    if (levels && levels.length) {
      hp = levels[0][1];
      atk = levels[0][2];
    }
  } else {
    warnings.push(`Héroe sin datos de Pixel Index: "${title}"`);
  }

  // La forma despierta usa la velocidad de ataque derivada del intervalo de combate.
  if (isAwakened && formCombat?.interval) speed = Number((1 / Number(formCombat.interval)).toFixed(2));

  const statsSource = piStats(piBase);
  const awakenName = info.awakens || null;

  // Team-ups en los que participa (por nombre base; las formas despiertas cuentan igual).
  const myTeamUps = teamUps
    .filter((tu) => tu.heroSlugs.includes(slugify(baseName)) || tu.heroSlugs.includes(slug))
    .map((tu) => tu.id);

  // Guía de obtención.
  const howToGet = plain(section(text, 'How to get')).replace(/\s+/g, ' ').trim();
  const intro = plain(text.split('\n').find((l) => l.trim() && !l.trim().startsWith('{{') && !l.trim().startsWith('|') && !l.trim().startsWith('}') && !l.trim().startsWith('[')) || '').replace(/\s*<ref.*$/, '');
  const statsSkills = bullets(section(text, 'Stats and skills'));

  const obtainRaw = (info.obtain || '').trim();
  let obtainType = 'Summon';
  if (/^Awakening/i.test(obtainRaw)) obtainType = 'Awakening';
  else if (/Guild boss/i.test(obtainRaw)) obtainType = 'Guild boss';
  else if (/Limited banner/i.test(obtainRaw)) obtainType = 'Limited banner';
  else if (/banner/i.test(obtainRaw)) obtainType = 'Limited banner';

  const aliases = new Set(HERO_ALIASES[title] || []);
  if (isAwakened) aliases.add(`${baseName} [AWK]`);

  heroes.push({
    id: slug,
    name: title,
    baseName,
    baseSlug: slugify(baseName),
    isAwakened,
    rarity: info.rarity || null,
    role: info.role || null,
    element: info.element || null,
    stars: starCount,
    devTier: heroTableByTitle.get(norm(title))?.tier || null,
    obtainType,
    obtainRaw,
    howToGet: howToGet || intro,
    intro,
    added: info.added ? plain(info.added) : null,
    awakening: awakenName
      ? {
          into: awakenName.replace(/\[\[|\]\]/g, '').trim(),
          cost: piAwk?.cost || awakenCostByHero.get(title)?.cost || null,
        }
      : null,
    awakenedFrom: isAwakened ? baseName : null,
    stats: {
      hp,
      atk,
      speed,
      levels: levels ? levels.map((r) => [r[0], r[1], r[2], r[3] ?? null]) : null,
      caps: statsSource,
      estimated,
    },
    combat: combatOf(formCombat, piBase?.special, piBase?.passive),
    traits: piBase?.traits || [],
    special: piBase?.special || null,
    passive: piBase?.passive || null,
    banner: piBase?.banner || null,
    statsSkills,
    teamUps: myTeamUps,
    aliases: [...aliases],
    sprite: `/assets/heroes/${slug}.png`,
    sourcePage: `https://anime-pixel-legends.fandom.com/wiki/${title.replace(/ /g, '_')}`,
  });
}

const heroByBase = new Map();
for (const h of heroes) if (!h.isAwakened) heroByBase.set(norm(h.name), h);

// Enlazar formas base ↔ despiertas.
for (const h of heroes) {
  if (h.isAwakened) {
    const base = heroByBase.get(norm(h.baseName));
    if (base) {
      base.awakenedSlug = h.id;
      h.baseSlug = base.id;
    } else {
      warnings.push(`No se encontró la forma base "${h.baseName}" de "${h.name}"`);
    }
  }
}

/* -------------------------------------------------------------------------- */
/*  Gear                                                                      */
/* -------------------------------------------------------------------------- */

const GEAR_RENAME_PI = {
  "Arsenal Horror's Maw": "Gun Devil's Maw",
  'Arsenal Horror Rifle': 'Gun Devil Rifle',
  'Arsenal Horror Heart': 'Gun Devil Heart',
  'Cinder Insect Core': 'Adolla Insect Core',
  'Razorwing Charm': 'Cirucci Wing Charm',
  'Thread Regent Shades': 'Doflamingo Glasses',
  'Cyclone Boots': 'Dordoni Wind Boots',
  'Crimson Rangefinder': 'Jeice Scouter',
  'Frostlord Bio Bracer': 'Frieza Bio Bracer',
  'Dune Warden Vessel': 'Gaara Sand Gourd',
  'Dreadsong Flute': 'Tayuya Flute',
  'Emerald Court Earrings': 'Zarbon Earrings',
  'Vanguard Horn Helm': 'Ginyu Horn Helmet',
  'Millfang Chainblade': 'Giriko Chainblade',
  'Hexlord Staff': 'Kargalgan Staff',
  'Silkshot Bow': 'Kidomaru Bow',
  'Nightfall Greatsword': 'Yoru',
  'Palehorn Helm': 'Ulquiorra Horn Helm',
};
const piGearByName = new Map(PI_G.map((g) => [norm(g.name), g]));

const STAT_KEYS = [
  ['HP', 'hpFlat'],
  ['ATK', 'atkFlat'],
  ['Defense', 'defensePct'],
  ['Crit', 'critPct'],
  ['Crit damage', 'critDmgPct'],
  ['Special damage', 'specialDmgPct'],
  ['ATK Speed', 'atkSpeedPct'],
  ['Healing', 'healingPct'],
  ['Dodge', 'dodgePct'],
  ['Energy', 'energyPct'],
  ['Lifesteal', 'lifestealPct'],
];
const STAT_LABEL = Object.fromEntries(STAT_KEYS);

function parseStatLine(part) {
  // ej. "ATK 48 to 76", "Crit 19.7% to 34.5%", "HP 1,092 to 1,729"
  const m = /^(.+?)\s+([\d,.]+)\s*(%?)\s+to\s+([\d,.]+)\s*(%?)$/i.exec(part.trim());
  if (!m) return null;
  const label = m[1].trim();
  const key = STAT_LABEL[label] || STAT_LABEL[label.replace(/damage/i, 'damage')] || null;
  const canonical = STAT_KEYS.find(([l]) => l.toLowerCase() === label.toLowerCase());
  return {
    stat: canonical ? canonical[0] : label,
    key: canonical ? canonical[1] : key,
    min: num(m[2]),
    max: num(m[4]),
    percent: (m[3] || m[5]) === '%',
  };
}

const STORY_ALIASES = {
  'Monster Village, World 2': 'Monster Village',
  'Sky Dungeon, World 2': 'Sky Dungeon',
  'Cursed Station, World 2': 'Cursed Station',
  'Ant Nest, World 2': 'Ant Nest',
};

const RAID_META = {
  'Arsenal Horror': { id: 'arsenal-horror', nameEs: 'Arsenal Horror', element: 'Fire' },
  'Siege Golem': { id: 'siege-golem', nameEs: 'Siege Golem', element: 'Nature' },
  'Twin Devils': { id: 'twin-devils', nameEs: 'Twin Devils', element: 'Dark' },
};
const ELEMENTAL_BOSSES = [
  { name: 'Puck', element: 'Water', bring: 'Nature' },
  { name: 'Ifrit', element: 'Fire', bring: 'Water' },
  { name: 'Adam', element: 'Light', bring: 'Dark' },
  { name: 'Guanyin', element: 'Nature', bring: 'Fire' },
  { name: 'Statue of God', element: 'Dark', bring: 'Light' },
];

function parseObtain(raw, name) {
  const o = raw ? plain(raw).trim() : '';
  if (!o) return null;
  const res = { raw: o, method: 'unknown', kind: 'unknown', mapId: null, mapName: null, material: null, boss: null, raidId: null, label: o };

  let m = /^(.+?)\s*\(Story\)(?:,\s*crafted from\s+(.+))?$/i.exec(o);
  if (m) {
    const mapName = STORY_ALIASES[m[1].trim()] || m[1].trim();
    const map = maps.find((mm) => norm(mm.name) === norm(mapName));
    res.kind = 'story';
    res.method = m[2] ? 'craft' : 'drop';
    res.mapId = map?.id ?? null;
    res.mapName = map?.name ?? mapName;
    res.material = m[2] ? m[2].trim() : null;
    res.label = map ? `Historia · ${map.name} (Mundo ${map.world})` : `Historia · ${mapName}`;
    return res;
  }
  m = /^(.+?)\s*\(([^)]+)\)$/.exec(o);
  if (m) {
    const place = m[1].trim();
    const where = m[2].trim().toLowerCase();
    if (where.includes('elemental rush')) {
      res.kind = 'elemental';
      res.method = 'boss';
      res.boss = place;
      res.label = `Elemental Rush · ${place}`;
      return res;
    }
    if (where.includes('world boss')) {
      res.kind = 'worldboss';
      res.method = 'boss';
      res.boss = place;
      res.label = `World Boss · ${place}`;
      return res;
    }
    if (where.includes('guild boss')) {
      res.kind = 'guildboss';
      res.method = 'boss';
      res.boss = place;
      res.label = `Guild Boss · ${place}`;
      return res;
    }
    if (where.includes('secret boss')) {
      res.kind = 'secretboss';
      res.method = 'boss';
      res.boss = place;
      res.label = `Jefe secreto · ${place}`;
      return res;
    }
  }
  m = /^(.+?)\s+raid$/i.exec(o);
  if (m) {
    const raidName = Object.keys(RAID_META).find((r) => norm(r) === norm(m[1])) || m[1].trim();
    res.kind = 'raid';
    res.method = 'boss';
    res.raidId = RAID_META[raidName]?.id || slugify(raidName);
    res.boss = raidName;
    res.label = `Asalto · ${raidName}`;
    return res;
  }
  return res;
}

const gear = [];
const SHOP_FALLBACK = 'La wiki de Fandom aún no documenta una fuente de obtención para esta pieza.';

for (const [title, text] of gearPages) {
  const info = parseInfobox(text);
  const slug = slugify(title);
  const tableRow = gearTableByTitle.get(norm(title));
  const piG = piGearByName.get(norm(GEAR_RENAME_PI[title] || title)) || piGearByName.get(norm(title));

  let statLines = [];
  if (info.stats) {
    statLines = info.stats.split(',').map((p) => parseStatLine(p)).filter(Boolean);
  } else if (piG && Array.isArray(piG.rolls) && piG.rolls.length) {
    statLines = piG.stats
      .map((label, i) => {
        const canonical = STAT_KEYS.find(([l]) => l.toLowerCase() === String(label).toLowerCase());
        const r = String(piG.rolls[i] || '');
        const m = /^([\d,.]+)\s*[–-]\s*([\d,.]+)\s*(%?)$/.exec(r.trim());
        if (!m) return null;
        return { stat: canonical ? canonical[0] : label, key: canonical ? canonical[1] : null, min: num(m[1]), max: num(m[2]), percent: m[3] === '%' };
      })
      .filter(Boolean);
  }

  const abilityText = section(text, 'Ability');
  const abilities = bullets(abilityText)
    .map((b) => {
      const m = /^([^:]+):\s*(.+)$/.exec(b);
      return m ? { name: m[1].trim(), text: m[2].trim() } : { name: '', text: b };
    })
    .filter((a) => a.text);

  const obtain = parseObtain(info.obtain, title);
  const rarity = info.rarity || tableRow?.rarity || piG?.rarity || null;
  const role = info.role || piG?.use || tableRow?.role || null;
  const tier = info.tier || tableRow?.tier || null;

  const oldNameMatch = /called\s+'''([^']+)'''/.exec(text) || /\(called\s+([^)]+?)\)/i.exec(text);
  const aliases = [];
  if (oldNameMatch) {
    const cleanAlias = oldNameMatch[1]
      .replace(/'''/g, '')
      .replace(/\s+until\s+\w+\s+\d{4}$/i, '')
      .trim();
    aliases.push(`Antes: ${cleanAlias}`);
  }
  if (piG && norm(piG.name) !== norm(title)) aliases.push(piG.name);

  const trading = /Auction House/.test(text);
  const limited = rarity === 'Limited';
  const howToGet = planHowToGet({ title, info, obtain, limited, trading });

  gear.push({
    id: slug,
    name: title,
    aliases: [...new Set(aliases)],
    rarity,
    role,
    tier,
    stats: statLines,
    statsRaw: info.stats ? plain(info.stats) : '',
    statsEstimatedFromPI: !info.stats && statLines.length > 0,
    obtain,
    howToGet,
    abilities,
    trading,
    set: piG?.set || null,
    sprite: `/assets/gear/${slug}.png`,
    sourcePage: `https://anime-pixel-legends.fandom.com/wiki/${title.replace(/ /g, '_')}`,
  });
}

/**
 * Plan de obtención en pasos para cada pieza de gear. Se basa solo en lo que
 * dice la wiki (infobox + página), sin inventar ubicaciones.
 */
function planHowToGet({ title, info, obtain, limited, trading }) {
  const steps = [];
  if (!obtain) {
    if (limited) {
      steps.push('Gear de rareza Limited: no aparece en Historia, asaltos ni jefes normales.');
      steps.push('La wiki de Fandom todavía no documenta la fuente exacta de esta pieza (posible evento o banner limitado). Comprueba la Casa de Subastas o el registro de parches.');
    } else if (/^Secret$/i.test(info.rarity || '')) {
      steps.push('Botín Secreto de asalto (notas de las actualizaciones 2 y 2.1). La wiki todavía no indica el asalto exacto de esta pieza.');
    } else {
      steps.push('La wiki de Fandom todavía no documenta cómo se obtiene esta pieza.');
    }
  } else if (obtain.kind === 'story') {
    const map = maps.find((m) => m.id === obtain.mapId);
    const mapStages = stages.filter((s) => s.map === obtain.mapName);
    steps.push(`Cae en el mapa ${obtain.mapName} (Mundo ${map?.world ?? '?'}) de Historia.`);
    if (mapStages.length) {
      const boss = mapStages.find((s) => s.boss);
      steps.push(`Etapas del mapa: ${mapStages[0].id} a ${mapStages[mapStages.length - 1].id}${boss ? `; jefe final en ${boss.id} (${boss.name}).` : '.'}`);
    }
    if (map) steps.push(`El mapa es de elemento ${map.enemies.toLowerCase()} y es débil a ${map.weakTo.toLowerCase()}; los jefes del mapa son ${map.bosses.join(' y ')}.`);
    if (obtain.material) steps.push(`También se fabrica en el Herrero con ${obtain.material} (material de este mapa).`);
    steps.push('Se puede comprar o vender en la Casa de Subastas.');
  } else if (obtain.kind === 'raid') {
    steps.push(`Botín del asalto ${obtain.boss} (${RAID_META[obtain.boss]?.element || '?'}).`);
    steps.push('Cae en Normal, Pesadilla y Abismo con las tasas de botín de asalto (más dificultad, más probabilidad de Legendary+).');
    steps.push('Se puede comprar o vender en la Casa de Subastas.');
  } else if (obtain.kind === 'elemental') {
    steps.push(`Botín del jefe ${obtain.boss} en Elemental Rush (hasta 3 veces al día; nivel 121, ~350.000 de poder).`);
    const b = ELEMENTAL_BOSSES.find((x) => norm(x.name) === norm(obtain.boss));
    if (b) steps.push(`Solo pueden entrar héroes del elemento ${b.bring} (el jefe es ${b.element}).`);
    steps.push('Tasas del conjunto: Mythic 0,5% y Secret 0,01% por pieza. Las Llaves Elementales permiten repetir el jefe.');
    steps.push('Se puede comprar o vender en la Casa de Subastas.');
  } else if (obtain.kind === 'worldboss') {
    steps.push('Botín de las bolsas del World Boss (Abyssal Devil).');
    steps.push('Cada bolsa tiene 0,01% Secret, 0,2% Mythic y el resto Legendary para el conjunto Abyssal Devil.');
    steps.push('El World Boss aparece 4 veces al día (00:00, 06:00, 12:00 y 18:00 UTC) durante 60 minutos.');
    steps.push('Se puede comprar o vender en la Casa de Subastas.');
  } else if (obtain.kind === 'guildboss') {
    steps.push('Botín de las Guild Loot Bags del Guild Boss (Spiral Nemesis), hasta 3 bolsas al día.');
    steps.push('Se puede comprar o vender en la Casa de Subastas.');
  } else if (obtain.kind === 'secretboss') {
    steps.push('Botín del jefe secreto Golden Sky Emperor, que aparece con un 0,5% al inicio de cualquier oleada de Historia.');
    steps.push('Se puede comprar o vender en la Casa de Subastas.');
  } else {
    steps.push(obtain.label);
  }
  return steps;
}

/* -------------------------------------------------------------------------- */
/*  Crests                                                                    */
/* -------------------------------------------------------------------------- */

const CREST_EFFECTS = {
  'Void Monarch': ['hpPct', 30], 'Celestial Sovereign': ['hpPct', 40],
  'Drums of Liberation': ['atkPct', 30], 'Twin Dragon Sovereign': ['specialDmgPct', 40],
  'Moonlight Miracle': ['hpPct', 45],
};
// Estadísticas oficiales de la tabla de Crests (Fandom) + odds de la misma página.
const CREST_STATS = {
  'Void Monarch': { rarity: 'Secret', rolls: 0.0005, stats: [['hpPct', 30], ['atkPct', 25], ['specialDmgPct', 25], ['defensePct', 15], ['atkSpeedPct', 15], ['energyGainPct', 20]], text: '+30% HP, +25% ATK, +25% special, +15% defense, +15% speed, +20% energy gain' },
  'Celestial Sovereign': { rarity: 'Secret', rolls: 0.0005, stats: [['hpPct', 40], ['atkPct', 20], ['specialDmgPct', 20], ['defensePct', 25], ['atkSpeedPct', 10], ['energyGainPct', 25]], text: '+40% HP, +20% ATK, +20% special, +25% defense, +10% speed, +25% energy gain' },
  'Drums of Liberation': { rarity: 'Mythic', rolls: 0.033, stats: [['atkPct', 30], ['atkSpeedPct', 25], ['dodgePct', 10]], text: '+30% ATK, +25% speed, +10% dodge chance' },
  'Twin Dragon Sovereign': { rarity: 'Mythic', rolls: 0.033, stats: [['specialDmgPct', 40], ['energyGainPct', 30], ['critPct', 12]], text: '+40% special, +30% energy gain, +12% crit chance' },
  'Moonlight Miracle': { rarity: 'Mythic', rolls: 0.033, stats: [['hpPct', 45], ['defensePct', 15], ['lifestealPct', 5]], text: '+45% HP, +15% defense, +5% lifesteal' },
  'Eternal Dragon': { rarity: 'Legendary', rolls: 0.33, stats: [['hpPct', 30], ['defensePct', 10]], text: '+30% HP, +10% defense' },
  'Phoenix of Rebirth': { rarity: 'Legendary', rolls: 0.33, stats: [['atkPct', 20], ['lifestealPct', 4]], text: '+20% ATK, +4% lifesteal' },
  'Perfect Susanoo': { rarity: 'Legendary', rolls: 0.33, stats: [['atkPct', 25], ['defensePct', 12]], text: '+25% ATK, +12% defense' },
  'Sharingan': { rarity: 'Epic', rolls: 3.33, stats: [['critPct', 8], ['dodgePct', 5]], text: '+8% crit chance, +5% dodge chance' },
  'Frozen Soul': { rarity: 'Epic', rolls: 3.33, stats: [['specialDmgPct', 20], ['energyGainPct', 15]], text: '+20% special, +15% energy gain' },
  'Water Breathing': { rarity: 'Epic', rolls: 3.33, stats: [['atkSpeedPct', 15], ['atkPct', 10]], text: '+15% speed, +10% ATK' },
  'Wings of Freedom': { rarity: 'Common', rolls: 29.63, stats: [['atkSpeedPct', 8]], text: '+8% speed' },
  'Thunder Breathing': { rarity: 'Common', rolls: 29.63, stats: [['atkPct', 10]], text: '+10% ATK' },
  'Will of Fire': { rarity: 'Common', rolls: 29.63, stats: [['hpPct', 15]], text: '+15% HP' },
};
const CORE_CREST_IDS = new Set(['moonlight-miracle', 'eternal-dragon', 'drums-of-liberation', 'void-monarch', 'twin-dragon-sovereign']);

const crests = PI_C.map((c) => {
  const meta = CREST_STATS[c.name];
  if (!meta) warnings.push(`Crest sin datos: ${c.name}`);
  return {
    id: slugify(c.name),
    name: c.name,
    rarity: meta?.rarity || c.rarity,
    rollChancePct: meta?.rolls ?? null,
    rate: c.rate,
    stats: meta?.stats || [],
    text: meta?.text || c.stats,
    sprite: `/assets/crests/${slugify(c.name)}.webp`,
    core: CORE_CREST_IDS.has(slugify(c.name)),
    aliases: c.name === 'Sharingan' ? ['Crimson Insight'] : [],
    obtain: 'Crest Tokens (1 por tirada). Cualquier rareza puede salir en cada tirada; la probabilidad de una crest concreta es la de su rareza dividida entre las crests de esa rareza.',
  };
});

/* -------------------------------------------------------------------------- */
/*  Fuentes y guías                                                           */
/* -------------------------------------------------------------------------- */

function oddsRows(pageName, sectionName) {
  return parseTable(section(PAGES[pageName] || '', sectionName)).map((r) => r.map((c) => plain(c)));
}

const sources = {
  updated: '17 dic 2026',
  maps,
  stages,
  summoning: {
    costs: oddsRows('Summoning', 'Costs'),
    odds: oddsRows('Summoning', 'Odds'),
    standardMythics: bullets(section(PAGES['Summoning'] || '', 'Standard banner')),
    limitedBanners: oddsRows('Summoning', 'Limited banners'),
    rules: [
      'Cada tirada decide primero la rareza; dentro de una rareza, todos los héroes son igual de probables.',
      'La lástima (pity) Mítica es compartida entre banners: 5.000 tiradas aseguran un Mítico. No cuenta para Secret ni Divine.',
      'Los héroes Secret y Divine van en una tirada aparte en cada banner.',
      'El banner estándar rota su Mítico destacado cada 20 minutos; los banners limitados duran unos días.',
    ],
  },
  raids: {
    list: oddsRows('Raids', 'All raids'),
    difficulties: oddsRows('Raids', 'Difficulties'),
    dropRates: oddsRows('Raids', 'Drop rates'),
    sets: bullets(section(PAGES['Raids'] || '', 'Gear sets')),
  },
  awakening: {
    rows: oddsRows('Awakening', 'All awakenings'),
    rules: [
      'Despertar requiere nivel 60 y materiales: la mayoría cuesta gemas; los Míticos suelen pedir su propia medalla (650 de mineral) y algunos una medalla de asalto.',
      'La forma despierta conserva el mismo bonus de team-up que la forma base.',
    ],
  },
  crests: {
    odds: oddsRows('Crests', 'Odds'),
    tokens: bullets(section(PAGES['Crests'] || '', 'Crest Tokens')),
    rolling: bullets(section(PAGES['Crests'] || '', 'Rolling')),
  },
  elementalRush: {
    bosses: [
      { name: 'Puck', element: 'Water', bring: 'Nature', set: "Beast's End Scythe, Mane of the Beast, Spirit Globe, Frost Ribbon, Frozen Hour" },
      { name: 'Ifrit', element: 'Fire', bring: 'Water', set: "Hellfire Fang, Flame Lord's Helm, Beast's Brand, Cinder Crane, Molten Heart" },
      { name: 'Adam', element: 'Light', bring: 'Dark', set: 'Lance of the First, Core Plate, Primordial Elixir, First Seed, Impact Shard' },
      { name: 'Guanyin', element: 'Nature', bring: 'Fire', set: 'Thousand-Hand Fan, Hundred-Hand Gauntlet, Iron Fist Bonsai, Jade Lotus, Praying Hands' },
      { name: 'Statue of God', element: 'Dark', bring: 'Light', set: "Judgment Flail, Idol's Crown, Idol's Eye, Smiling Mask, Offering Hands" },
    ],
    rules: [
      '5 jefes; cada uno se puede derrotar 3 veces al día.',
      'Nivel 121 y unos 350.000 de poder de equipo recomendado.',
      'Solo se puede llevar héroes del elemento al que el jefe es débil.',
      'El conjunto del jefe suelta Mythic al 0,5% y Secret al 0,01%.',
      'Las Llaves Elementales permiten repetir en cualquier momento (0,1% por oleada infinita; también en la tienda de gremio).',
    ],
  },
  worldBoss: {
    rules: [
      'El World Boss es Abyssal Devil (Oscuro), 35 mil millones de HP compartidos por servidor.',
      'Aparece 4 veces al día (00:00, 06:00, 12:00 y 18:00 UTC) durante 60 minutos.',
      'Cada bolsa de botín da 5.000 gemas, 500 de mineral y 20 Crest Tokens, además de una pieza del conjunto Abyssal Devil: 0,01% Secret, 0,2% Mythic, el resto Legendary.',
      'Umbrales de daño: 500K (1 bolsa), 5M (2), 25M (3), 100M (4), 250M (5). Si el jefe escapa se conserva el 50% de las bolsas.',
    ],
  },
  bossRush: {
    rules: [
      '10 jefes seguidos (Tailed Beast Rush); se puede jugar una vez cada 60 minutos.',
      'Cada jefe entra en Beast Mode al 50% de HP (+30% daño) y en Fury a los 75 s.',
      'Cada enemigo derrotado tiene un 20% de soltar un Crest Token.',
      'Completar los 10 jefes da 7.650 gemas, 10 Crest Tokens, 200 de mineral y un Beast Egg.',
    ],
    stages: oddsRows('Boss Rush', 'Stages'),
  },
  guildBoss: {
    rules: [
      'Spiral Nemesis, 30 millones de HP, con tres niveles: Normal, Difícil y Pesadilla.',
      'Hasta 3 Guild Loot Bags al día; todos los miembros reciben botín aunque no luchen.',
      'La tienda de gremio vende Crest Tokens y Llaves Elementales por Guild Tokens.',
    ],
  },
  secretBoss: {
    rules: [
      'El jefe secreto es el Golden Sky Emperor: 0,5% de probabilidad de aparecer al inicio de cualquier oleada de Historia.',
      'Al vencerlo da 500 gemas y puede soltar su conjunto, que incluye el cañón divino Golden Dragon Cannon.',
    ],
  },
  gearRules: [
    'El gear se puede intercambiar y vender en la Casa de Subastas; una pieza bloqueada no se puede vender, intercambiar, reciclar ni usar en Limit Break.',
    'Cada héroe lleva 2 piezas de gear.',
    'Los objetos Míticos de la cuenta del usuario no se fabrican en el Herrero: solo drop directo o Casa de Subastas.',
    'El gear Legendary/Mythic/Epic de Historia se consigue en el mapa indicado y se fabrica en el Herrero con el material de ese mapa.',
    'Los objetos Secret de asalto y los Mythic de asalto solo caen en su asalto (o subasta).',
  ],
  tierNotes: [
    'Los tiers son los del desarrollador (2 dic 2026) y comparan objetos dentro del mismo rol.',
  ],
  elements: PI_E,
};

/* -------------------------------------------------------------------------- */
/*  Escritura                                                                 */
/* -------------------------------------------------------------------------- */

await mkdir(OUT, { recursive: true });
const write = (f, data) => writeFile(path.join(OUT, f), JSON.stringify(data, null, 1) + '\n', 'utf8');

await write('heroes.json', heroes);
await write('gear.json', gear);
await write('crests.json', crests);
await write('teamups.json', teamUps);
await write('sources.json', sources);

const stats = {
  heroes: heroes.length,
  baseHeroes: heroes.filter((h) => !h.isAwakened).length,
  awakened: heroes.filter((h) => h.isAwakened).length,
  heroesWithLevels: heroes.filter((h) => h.stats.levels).length,
  heroesEstimated: heroes.filter((h) => h.stats.estimated).map((h) => h.name),
  heroesWithoutPI: heroes.filter((h) => h.stats.hp == null).map((h) => h.name),
  gear: gear.length,
  gearByMethod: gear.reduce((a, g) => { const k = g.obtain?.kind || 'none'; a[k] = (a[k] || 0) + 1; return a; }, {}),
  gearNoObtain: gear.filter((g) => !g.obtain).map((g) => g.name),
  gearNoStats: gear.filter((g) => !g.stats.length).map((g) => g.name),
  crests: crests.length,
  teamUps: teamUps.length,
  maps: maps.length,
  stages: stages.length,
};
console.log(JSON.stringify(stats, null, 2));
if (warnings.length) console.log('\nAvisos:\n' + warnings.join('\n'));
