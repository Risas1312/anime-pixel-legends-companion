#!/usr/bin/env node
/**
 * Descarga los sprites originales de Anime Pixel Legends a public/assets/.
 *
 * Fuentes:
 *  - Héroes (180) y gear (167): Anime Pixel Legends Wiki (Fandom)
 *    https://anime-pixel-legends.fandom.com
 *    Los archivos originales están en static.wikia.nocookie.net, protegido por
 *    Cloudflare para clientes sin navegador; la descarga se hace a través del
 *    proxy de imágenes público images.weserv.nl manteniendo el PNG original
 *    (reescalado a 256 px de ancho para que la app sea ligera).
 *  - Crests (14): animepixellegends-org.com/crests (paneles/iconos del juego).
 *
 * La lista de piezas sale de src/data/db/{heroes,gear,crests}.json, generados
 * por scripts/build-db.mjs. El script no genera arte: si una descarga falla, lo
 * registra en manifest.json con status "failed" y el motivo, y no crea ningún
 * archivo sustituto.
 *
 * Uso: node scripts/fetch-assets.mjs [--only=hero|gear|crest] [--force]
 */
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'public', 'assets');
const DB = path.join(ROOT, 'src', 'data', 'db');
const FANDOM_API = 'https://anime-pixel-legends.fandom.com/api.php';
const FANDOM_HOST = 'https://anime-pixel-legends.fandom.com/wiki/';
const WESERV = 'https://images.weserv.nl/?output=png&w=256&url=';
const ORG_BASE = 'https://animepixellegends-org.com';

const CRESTS = [
  ['celestial-sovereign', 'Celestial Sovereign', '0aa5debf7c'],
  ['drums-of-liberation', 'Drums of Liberation', '2e011a0221'],
  ['eternal-dragon', 'Eternal Dragon', '426449e602'],
  ['frozen-soul', 'Frozen Soul', '2c260ebd1a'],
  ['moonlight-miracle', 'Moonlight Miracle', '3e7aa950ec'],
  ['perfect-susanoo', 'Perfect Susanoo', 'ae3a5fbc37'],
  ['phoenix-of-rebirth', 'Phoenix of Rebirth', '853b5fe010'],
  ['sharingan', 'Sharingan', 'ea293be251'],
  ['thunder-breathing', 'Thunder Breathing', '028d0d6bb3'],
  ['twin-dragon-sovereign', 'Twin Dragon Sovereign', '1243ae5d3d'],
  ['void-monarch', 'Void Monarch', 'f960e31688'],
  ['water-breathing', 'Water Breathing', 'db360674a0'],
  ['will-of-fire', 'Will of Fire', '22dee86f77'],
  ['wings-of-freedom', 'Wings of Freedom', 'e47e4ee0d2'],
];

const args = process.argv.slice(2);
const ONLY = (args.find((a) => a.startsWith('--only=')) || '').split('=')[1] || null;
const FORCE = args.includes('--force');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchWithRetry(url, options = {}, tries = 4) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, {
        ...options,
        signal: AbortSignal.timeout(60000),
        headers: {
          'user-agent':
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36',
          ...(options.headers || {}),
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
      return res;
    } catch (err) {
      lastErr = err;
      if (i < tries - 1) await sleep(900 * (i + 1));
    }
  }
  throw lastErr;
}

function isPng(buf) {
  return buf.length > 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
}
function isWebp(buf) {
  return (
    buf.length > 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  );
}
function imageSize(file) {
  try {
    const out = execFileSync('identify', ['-format', '%w %h', file], { encoding: 'utf8' }).trim().split(' ');
    return { width: Number(out[0]), height: Number(out[1]) };
  } catch {
    return null;
  }
}

/** Resuelve las URLs originales de una lista de archivos de Fandom por lotes. */
async function resolveFandomBatch(fileNames) {
  const out = new Map();
  const B = 40;
  for (let i = 0; i < fileNames.length; i += B) {
    const batch = fileNames.slice(i, i + B);
    const url = `${FANDOM_API}?action=query&titles=${encodeURIComponent(batch.map((f) => 'File:' + f).join('|'))}&prop=imageinfo&iiprop=url%7Csize&format=json`;
    const res = await fetchWithRetry(url);
    const json = await res.json();
    const pages = json?.query?.pages || {};
    // normalizar títulos (Fandom cambia guiones bajos por espacios)
    const byNorm = new Map();
    for (const p of Object.values(pages)) {
      if (p.missing !== undefined || !p.imageinfo?.[0]?.url) continue;
      byNorm.set(String(p.title).replace(/^File:/, '').replace(/ /g, '_'), p.imageinfo[0]);
    }
    for (const f of batch) {
      const info = byNorm.get(f);
      if (info) out.set(f, info);
    }
    await sleep(120);
  }
  return out;
}

async function downloadOne(job, info) {
  const { kind, slug, name, file, note } = job;
  const dir = kind === 'hero' ? 'heroes' : kind === 'gear' ? 'gear' : 'crests';
  const localRel = `${dir}/${file}`;
  const localAbs = path.join(OUT, localRel);
  const base = {
    key: `${kind}.${slug}`,
    name,
    kind,
    file: localRel,
    localPath: `assets/${localRel}`,
    status: 'pending',
    note: note || null,
  };

  if (kind === 'crest') {
    const [, , hash] = CRESTS.find((c) => c[0] === slug);
    const url = `${ORG_BASE}/a73/apl-crest-${slug}-dec13.${hash}.webp`;
    const record = {
      ...base,
      source: 'animepixellegends-org.com/crests (panel/icono del juego)',
      sourcePage: `${ORG_BASE}/crests`,
      originalUrl: url,
      downloadUrl: url,
    };
    try {
      if (!FORCE && existsSync(localAbs)) {
        const dims = imageSize(localAbs);
        return { ...record, status: 'downloaded', bytes: (await readFile(localAbs)).length, ...(dims || {}), cached: true };
      }
      const res = await fetchWithRetry(url);
      const type = res.headers.get('content-type') || '';
      const buf = Buffer.from(await res.arrayBuffer());
      if (!/image\/(webp|png|jpeg)/.test(type) || !isWebp(buf)) {
        throw new Error(`La respuesta no es un WEBP válido (${type}, ${buf.length} bytes)`);
      }
      await mkdir(path.dirname(localAbs), { recursive: true });
      await writeFile(localAbs, buf);
      const dims = imageSize(localAbs);
      return { ...record, status: 'downloaded', bytes: buf.length, ...(dims ? { width: dims.width, height: dims.height } : {}) };
    } catch (err) {
      return { ...record, status: 'failed', error: String(err?.message || err) };
    }
  }

  const fandomFile = `${name.replace(/ /g, '_')}.png`;
  const record = {
    ...base,
    source: 'Anime Pixel Legends Wiki (Fandom)',
    sourcePage: FANDOM_HOST + name.replace(/ /g, '_'),
    fandomFile,
  };
  try {
    if (!FORCE && existsSync(localAbs)) {
      const dims = imageSize(localAbs);
      const bytes = (await readFile(localAbs)).length;
      return { ...record, status: 'downloaded', bytes, ...(dims || {}), cached: true };
    }
    const info = job.resolved;
    if (!info) throw new Error('Archivo no encontrado en la wiki de Fandom');
    record.originalUrl = info.url;
    record.originalBytes = info.size;
    const originalNoProto = info.url.replace(/^https?:\/\//, '');
    const proxyUrl = WESERV + encodeURIComponent(originalNoProto);
    record.downloadUrl = proxyUrl;
    const res = await fetchWithRetry(proxyUrl);
    const type = res.headers.get('content-type') || '';
    const buf = Buffer.from(await res.arrayBuffer());
    if (!type.startsWith('image/') || !isPng(buf)) {
      throw new Error(`La respuesta no es un PNG válido (${type}, ${buf.length} bytes)`);
    }
    await mkdir(path.dirname(localAbs), { recursive: true });
    await writeFile(localAbs, buf);
    const dims = imageSize(localAbs);
    return {
      ...record,
      status: 'downloaded',
      bytes: buf.length,
      ...(dims ? { width: dims.width, height: dims.height } : {}),
    };
  } catch (err) {
    return { ...record, status: 'failed', error: String(err?.message || err) };
  }
}

async function runPool(items, concurrency, worker) {
  const results = new Array(items.length);
  let next = 0;
  let done = 0;
  const total = items.length;
  const run = async () => {
    for (;;) {
      const i = next++;
      if (i >= total) return;
      results[i] = await worker(items[i], i);
      done++;
      if (done % 10 === 0 || done === total) process.stdout.write(`\r  ${done}/${total}`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, total) }, run));
  process.stdout.write('\n');
  return results;
}

async function main() {
  const heroes = JSON.parse(await readFile(path.join(DB, 'heroes.json'), 'utf8'));
  const gear = JSON.parse(await readFile(path.join(DB, 'gear.json'), 'utf8'));
  const crests = JSON.parse(await readFile(path.join(DB, 'crests.json'), 'utf8'));

  for (const d of ['heroes', 'gear', 'crests']) await mkdir(path.join(OUT, d), { recursive: true });

  const jobs = [];
  if (!ONLY || ONLY === 'hero') {
    for (const h of heroes) jobs.push({ kind: 'hero', slug: h.id, name: h.name, file: `${h.id}.png` });
  }
  if (!ONLY || ONLY === 'gear') {
    for (const g of gear) jobs.push({ kind: 'gear', slug: g.id, name: g.name, file: `${g.id}.png` });
  }
  if (!ONLY || ONLY === 'crest') {
    for (const c of crests) {
      const entry = CRESTS.find((x) => x[0] === c.id);
      if (!entry) continue;
      jobs.push({ kind: 'crest', slug: c.id, name: c.name, file: `${c.id}.webp` });
    }
  }

  // Resolver URLs de Fandom (solo héroes/gear que falten por descargar).
  const needResolve = jobs.filter((j) => j.kind !== 'crest' && (FORCE || !existsSync(path.join(OUT, j.kind === 'hero' ? 'heroes' : 'gear', j.file))));
  if (needResolve.length) {
    console.log(`Resolviendo ${needResolve.length} archivos en Fandom...`);
    const resolved = await resolveFandomBatch(needResolve.map((j) => `${j.name.replace(/ /g, '_')}.png`));
    for (const j of needResolve) j.resolved = resolved.get(`${j.name.replace(/ /g, '_')}.png`) || null;
  }

  console.log(`Descargando ${jobs.length} assets (solo=${ONLY || 'todos'}, force=${FORCE})...`);
  const records = await runPool(jobs, 5, async (job) => {
    const rec = await downloadOne(job, job.resolved);
    if (rec.status === 'failed') console.error(`\n[FAIL] ${rec.key} :: ${rec.error}`);
    return rec;
  });

  // Manifest: conserva registros previos de otros tipos si se usó --only.
  let prev = { assets: {} };
  try {
    prev = JSON.parse(await readFile(path.join(OUT, 'manifest.json'), 'utf8'));
  } catch {
    /* sin manifest previo */
  }
  const assets = { ...(prev.assets || {}) };
  for (const r of records) assets[r.key] = r;

  const all = Object.values(assets);
  const failed = all.filter((a) => a.status === 'failed').map((a) => ({ key: a.key, name: a.name, error: a.error, source: a.sourcePage }));
  const downloaded = all.filter((a) => a.status === 'downloaded').length;
  const countKind = (k) => all.filter((a) => a.kind === k).length;

  const manifest = {
    game: 'Anime Pixel Legends',
    generatedAt: new Date().toISOString(),
    baseDir: 'public/assets',
    publicBase: '/assets/',
    policy:
      'Todos los sprites son archivos originales descargados de fuentes públicas. No se ha generado arte ni placeholders geométricos. Si un asset falla, figura en failed y la UI muestra un aviso explícito.',
    notes: {
      heroes: '180 formas (93 héroes base + 87 formas despiertas) desde las páginas de héroe de Fandom.',
      gear: '167 piezas de gear desde las páginas de objeto de Fandom.',
      crests: 'Las 14 crests se descargaron como WEBP desde animepixellegends-org.com/crests.',
      fandomProxy:
        'static.wikia.nocookie.net bloquea clientes sin navegador con Cloudflare; los PNG se obtuvieron a través de images.weserv.nl (reescalados a 256 px de ancho) a partir de la URL original devuelta por la API de Fandom.',
    },
    summary: {
      requested: all.length,
      heroes: countKind('hero'),
      gear: countKind('gear'),
      crests: countKind('crest'),
      downloaded,
      failed: failed.length,
    },
    assets,
    failed,
  };

  await writeFile(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');

  const credits = [
    '# Créditos de assets — Anime Pixel Legends Companion',
    '',
    'Todos los sprites pertenecen a FairsGames / Anime Pixel Legends y se usan aquí con fines de guía y organización personal.',
    '',
    '- **Héroes y gear:** [Anime Pixel Legends Wiki (Fandom)](https://anime-pixel-legends.fandom.com/). Archivos PNG originales; descarga vía images.weserv.nl por la protección Cloudflare del CDN de Fandom.',
    '- **Crests:** [animepixellegends-org.com/crests](https://animepixellegends-org.com/crests), imágenes WEBP del juego.',
    '',
    `Generado: ${manifest.generatedAt}`,
    `Descargados: ${downloaded}/${all.length} · Fallidos: ${failed.length}`,
    '',
    '| Clave | Archivo | Fuente |',
    '| --- | --- | --- |',
    ...all
      .sort((a, b) => a.key.localeCompare(b.key))
      .map((a) => `| \`${a.key}\` | \`public/${a.localPath}\` | ${a.status === 'downloaded' ? a.source : 'FALLÓ: ' + a.error} |`),
    '',
  ].join('\n');
  await writeFile(path.join(OUT, 'CREDITS.md'), credits, 'utf8');

  console.log(`\nManifest escrito: ${downloaded}/${all.length} descargados, ${failed.length} fallidos.`);
  if (failed.length > 0) {
    console.error('Fallidos:', failed.map((f) => f.key).join(', '));
    process.exitCode = 2;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
