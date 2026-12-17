/** Formatea enteros con separadores de miles en español (117.447). */
export function fmtInt(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  return new Intl.NumberFormat('es-ES').format(safe);
}

/** Formatea con decimales españoles (coma) y sin ceros sobrantes. */
export function fmtNum(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return '0';
  return new Intl.NumberFormat('es-ES', { maximumFractionDigits: maxDecimals }).format(value);
}

/** Probabilidad base (0–1) como porcentaje legible: 0,3% · 0,01% · 25%. */
export function formatRate(rate: number): string {
  const pct = rate * 100;
  if (pct === 0) return '0%';
  if (pct >= 1) return `${trimZeros(pct.toFixed(2))}%`;
  if (pct >= 0.01) return `${trimZeros(pct.toFixed(3))}%`;
  return `${trimZeros(pct.toFixed(4))}%`;
}

function trimZeros(s: string): string {
  return s.replace(/\.?0+$/, '').replace('.', ',');
}

/** Probabilidad acumulada 1-(1-p)^n, con precisión adaptada al tamaño. */
export function formatChance(prob: number): string {
  if (!Number.isFinite(prob) || prob <= 0) return '0%';
  if (prob >= 1) return '100%';
  const pct = prob * 100;
  // Nunca redondear a 100,0% una probabilidad que aún no es del 100%.
  if (pct >= 99.995) return '99,99%';
  if (pct >= 99) return `${pct.toFixed(2).replace('.', ',')}%`;
  if (pct >= 10) return `${pct.toFixed(1).replace('.', ',')}%`;
  if (pct >= 1) return `${pct.toFixed(2).replace('.', ',')}%`;
  if (pct >= 0.01) return `${pct.toFixed(3).replace('.', ',')}%`;
  return '<0,01%';
}

/** 1 - (1 - p)^n, con clamp numérico. */
export function cumulativeChance(p: number, n: number): number {
  if (p <= 0 || n <= 0) return 0;
  if (p >= 1) return 1;
  return Math.min(1, Math.max(0, 1 - Math.pow(1 - p, n)));
}

/** Tiradas/runs necesarias para una probabilidad acumulada del 50%. */
export function runsForHalf(p: number): number | null {
  if (p <= 0) return null;
  if (p >= 1) return 1;
  return Math.ceil(Math.log(0.5) / Math.log(1 - p));
}

/** Formatea minutos totales como “1 h 40 min”. */
export function formatDuration(totalMinutes: number): string {
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return '0 min';
  const rounded = Math.round(totalMinutes);
  if (rounded < 60) return `${rounded} min`;
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/**
 * Aclara un color hexadecimal mezclándolo con blanco. Se usa para texto de
 * rareza sobre fondos oscuros: mantiene el tono del brief y garantiza contraste.
 */
export function lightenHex(hex: string, amount = 0.24): string {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) return hex;
  const n = parseInt(match[1], 16);
  const mix = (channel: number) => Math.round(channel + (255 - channel) * amount);
  return `#${[mix((n >> 16) & 255), mix((n >> 8) & 255), mix(n & 255)]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}
