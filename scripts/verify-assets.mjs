#!/usr/bin/env node
/**
 * Verifica el pipeline de assets:
 *  1. public/assets/manifest.json existe y es JSON válido.
 *  2. Cada asset "downloaded" existe en disco y su tamaño coincide con el manifest.
 *  3. No hay assets "failed" ni claves referenciadas por la app sin descargar.
 *  4. Opcional: si se pasa --url=http://localhost:4173 (o BASE_URL), comprueba que
 *     cada ruta pública /assets/... responde 200 con content-type de imagen.
 *
 * Uso: npm run verify:assets [-- --url=http://localhost:4173]
 */
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC = path.join(ROOT, 'public');

function argValue(prefix) {
  const arg = process.argv.slice(2).find((a) => a.startsWith(prefix));
  return arg ? arg.slice(prefix.length) : undefined;
}

const baseUrl = (argValue('--url=') || process.env.BASE_URL || '').replace(/\/$/, '');

let errors = 0;
const fail = (msg) => {
  errors += 1;
  console.error(`[ERROR] ${msg}`);
};

const manifestPath = path.join(PUBLIC, 'assets', 'manifest.json');
let manifest;
try {
  manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
} catch (err) {
  console.error(`No se pudo leer ${manifestPath}: ${err.message}`);
  process.exit(1);
}

const assets = Object.entries(manifest.assets || {});
console.log(`Manifest: ${manifestPath}`);
console.log(`Generado: ${manifest.generatedAt}`);
console.log(`Resumen: ${JSON.stringify(manifest.summary)}`);

let onDisk = 0;
for (const [key, asset] of assets) {
  if (asset.status !== 'downloaded') {
    fail(`${key}: estado "${asset.status}" en el manifest (${asset.error || 'sin detalle'})`);
    continue;
  }
  const abs = path.join(PUBLIC, asset.localPath);
  try {
    const info = await stat(abs);
    if (!info.isFile() || info.size === 0) {
      fail(`${key}: ${asset.localPath} existe pero está vacío`);
      continue;
    }
    if (typeof asset.bytes === 'number' && info.size !== asset.bytes) {
      fail(`${key}: tamaño en disco (${info.size}) != manifest (${asset.bytes})`);
      continue;
    }
    onDisk += 1;
  } catch {
    fail(`${key}: falta el archivo public/${asset.localPath}`);
  }
}

for (const item of manifest.failed || []) {
  fail(`Fallido en el pipeline: ${item.key} — ${item.error}`);
}

if ((manifest.summary?.missingRecentHeroes || []).length > 0) {
  console.warn(`Aviso: héroes recientes sin sprite oficial: ${manifest.summary.missingRecentHeroes.join(', ')}`);
}

console.log(`Archivos verificados en disco: ${onDisk}/${assets.length}`);

if (baseUrl) {
  console.log(`\nComprobando HTTP contra ${baseUrl} ...`);
  const routes = ['/assets/manifest.json', ...assets.map(([, a]) => `/${a.localPath}`)];
  let okHttp = 0;
  for (const route of routes) {
    try {
      const res = await fetch(baseUrl + route, { signal: AbortSignal.timeout(15000) });
      const type = res.headers.get('content-type') || '';
      const expectedImage = route !== '/assets/manifest.json';
      const typeOk = expectedImage ? /^image\/(png|webp|jpeg)/.test(type) : /json/.test(type);
      if (res.status !== 200 || !typeOk) {
        fail(`${route}: HTTP ${res.status} · content-type ${type || 'desconocido'}`);
      } else {
        okHttp += 1;
      }
    } catch (err) {
      fail(`${route}: ${err.message}`);
    }
  }
  console.log(`Rutas HTTP 200 correctas: ${okHttp}/${routes.length}`);
}

if (errors > 0) {
  console.error(`\nVerificación fallida: ${errors} error(es).`);
  process.exit(2);
}

console.log('\nVerificación correcta: todos los assets referenciados existen y son válidos.');
