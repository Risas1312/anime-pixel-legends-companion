import { HERO_BY_ID, type Hero } from './index';

export interface ObtainPlan {
  /** Resumen en una línea. */
  summary: string;
  /** Pasos en español, en orden. */
  steps: string[];
  /** Probabilidad por tirada si la wiki la publica. */
  chancePerPull: string | null;
  /** Texto original de la wiki (inglés) para verificación. */
  original: string;
}

function baseOf(hero: Hero): Hero | null {
  return HERO_BY_ID[hero.baseSlug] || null;
}

/** Plan de obtención en español a partir del texto de la wiki (Fandom). */
export function heroObtainPlan(hero: Hero): ObtainPlan {
  const text = `${hero.howToGet} ${hero.intro}`.replace(/\s+/g, ' ').trim();
  const original = hero.howToGet || hero.intro;
  const steps: string[] = [];
  let summary = '';
  let chancePerPull: string | null = null;

  const chanceMatch = /([\d.]+)%\s+(?:a|per)\s+pull/i.exec(text);
  if (chanceMatch) chancePerPull = `${chanceMatch[1].replace('.', ',')}%`;

  if (hero.obtainType === 'Awakening' || hero.isAwakened) {
    const base = baseOf(hero);
    const baseName = base?.name || hero.awakenedFrom || hero.baseName;
    const cost = base?.awakening?.cost || null;
    summary = `Forma despierta de ${baseName}`;
    steps.push(`No se puede invocar: se obtiene despertando a ${baseName} al nivel 60.`);
    if (cost) steps.push(`Coste de despertar: ${translateAwakenCost(cost)}.`);
    steps.push(`Primero consigue a ${baseName}; su método de obtención está en su propia página.`);
    steps.push('La forma despierta conserva el mismo team-up y rol que la forma base.');
  } else if (hero.obtainType === 'Guild boss') {
    summary = 'Guild Boss · Spiral Nemesis';
    steps.push('No está en ningún banner: solo cae del jefe semanal de gremio Spiral Nemesis.');
    steps.push('Probabilidad publicada: 0,001% por intento (una vez por jefe semanal).');
    steps.push('Hace falta pertenecer a un gremio para luchar contra él.');
  } else if (hero.obtainType === 'Limited banner') {
    const banner = hero.obtainRaw.replace(/^Summon \(/, '').replace(/ banner\)$/, '').replace(/^Limited banner$/i, '');
    const bannerName = /limited banner/i.test(banner) ? banner : hero.banner || banner;
    const ended = /can't get it right now|ended on|was due to end/i.test(text) && !/runs for|until about/i.test(text);
    summary = `Banner limitado${bannerName && !/^Limited banner$/i.test(bannerName) ? ` · ${bannerName}` : ''}`;
    if (bannerName && !/^Limited banner$/i.test(bannerName)) steps.push(`Sale en el banner limitado ${bannerName}.`);
    const window = /(runs for [^.]+|runs from [^.]+|until about [^.]+|ended on [^.]+|due to end around [^.]+)/i.exec(text);
    if (window) steps.push(`Ventana del banner: ${translateDates(window[1])}.`);
    if (chancePerPull) steps.push(`Probabilidad en el banner: ${chancePerPull} por tirada.`);
    if (/5,000 pity|5\.000 pity/i.test(text)) steps.push('La lástima (pity) Mítica de 5.000 tiradas también lo entrega.');
    steps.push('No está en el pool estándar.');
    if (ended) {
      steps.push('El banner ya terminó: ahora mismo no se puede conseguir por esta vía.');
      if (!/Mythic Tokens/i.test(text)) steps.push('Tampoco se fabrica con Mythic Tokens.');
      else steps.push('Se puede fabricar con 10 Mythic Tokens en el Herrero.');
    } else {
      steps.push('Aprovecha mientras el banner esté activo: cuando termine, puede no volver.');
    }
    if (/craft it with 10 Mythic Tokens/i.test(text)) steps.push('También se puede fabricar en el Herrero con 10 Mythic Tokens.');
  } else if (/standard summon pool/i.test(text)) {
    summary = `Invocación estándar${chancePerPull ? ` · ${chancePerPull} por tirada` : ''}`;
    steps.push('Está en el pool estándar: cualquier tirada de cualquier banner puede darlo.');
    if (chancePerPull) steps.push(`Probabilidad publicada: ${chancePerPull} por tirada.`);
    steps.push('La lástima Mítica solo afecta a los héroes Míticos; para esta rareza no hay lástima propia.');
    steps.push('Las tiradas Gold (1.500 gemas) y Diamond (7.500 gemas) mejoran las probabilidades de las rarezas altas.');
  } else if (/11 Mythic heroes/i.test(text)) {
    summary = 'Banner estándar (rotación de Míticos) · 0,02% por tirada';
    chancePerPull = chancePerPull || '0,02%';
    steps.push('Es uno de los 11 héroes Míticos que rotan en el banner estándar; el Mítico destacado cambia cada 20 minutos.');
    steps.push('Mientras está destacado, cualquier Mítico que salga del banner estándar es este héroe: 0,02% por tirada.');
    steps.push('También se obtiene al llegar a la lástima (pity) de 5.000 tiradas, que es compartida entre banners.');
    steps.push('Se puede fabricar en el Herrero con 10 Mythic Tokens.');
  } else if (/Secret heroes/i.test(text)) {
    summary = 'Invocación Secret · 0,00067% por tirada';
    steps.push('Es uno de los 3 héroes Secret que comparten una tirada aparte del 0,002% en cualquier banner: 0,00067% cada uno por tirada.');
    steps.push('La lástima (pity) no cuenta para héroes Secret.');
    steps.push('Solo se consigue invocando en banners (o por el mercado si otro jugador lo pone a la venta).');
  } else if (/Divine pull/i.test(text)) {
    summary = 'Invocación Divine · 0,0001%–0,0005% por tirada';
    steps.push('Es el héroe Divine: 0,0001% por tirada normal en cualquier banner.');
    steps.push('Gold Summon: 0,0002% por tirada. Diamond Summon: 0,0005% por tirada.');
    steps.push('La lástima (pity) no cuenta para héroes Divine. Es el único héroe Divine del juego.');
  } else {
    summary = hero.obtainRaw || 'Invocación';
    steps.push('Se obtiene invocando en los banners del juego.');
    if (chancePerPull) steps.push(`Probabilidad publicada: ${chancePerPull} por tirada.`);
  }

  return { summary, steps, chancePerPull, original };
}

function translateDates(s: string): string {
  return s
    .replace(/^runs for /i, 'dura ')
    .replace(/^runs from /i, 'empieza el ')
    .replace(/^until about /i, 'hasta aproximadamente el ')
    .replace(/^ended on /i, 'terminó el ')
    .replace(/^due to end around /i, 'debía terminar alrededor del ')
    .replace(/\bDecember\b/g, 'de diciembre')
    .replace(/\bNovember\b/g, 'de noviembre')
    .replace(/(\d{4})/g, 'de $1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function translateAwakenCost(cost: string): string {
  let s = cost
    .replace(/^1 Medal \(650 Ore or boss drop\)$/i, '1 medalla (650 de mineral o botín de jefe)')
    .replace(/^1 Medal \((.+?) raid\)$/i, '1 medalla del asalto $1')
    .replace(/^1 Medal \(650 ore\)$/i, '1 medalla (650 de mineral)')
    .replace(/^([\d,]+) gems$/i, '$1 gemas');
  if (/\d/.test(s) && !/gema|medalla|mineral/i.test(s)) s = `${s} gemas`;
  return s;
}
