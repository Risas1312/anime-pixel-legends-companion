import { useMemo } from 'react';
import { SpriteFrame } from '../components/SpriteFrame';
import { PanelTitle } from '../components/ui';
import { RarityBadge } from '../components/dbBits';
import { CRESTS, SOURCES, formatMod, modLabel, rarityColor, rarityLabel, rarityText, type Crest } from '../data/db';
import { fmtNum } from '../lib/format';
import type { BuilderState } from '../lib/teamEngine';

/** Formatea un porcentaje que ya viene en unidades de porcentaje (0,0005 = 0,0005%). */
export function fmtCrestPct(v: number): string {
  if (v >= 1) return `${fmtNum(v, 2)}%`;
  return `${fmtNum(v, 5)}%`;
}

const RARITY_ORDER: Record<string, number> = {
  Divine: 0,
  Secret: 1,
  Limited: 2,
  Mythic: 3,
  Legendary: 4,
  Epic: 5,
  Common: 6,
};

const TOKENS_ES = [
  'Cada enemigo que derrotas tiene un 20% de soltar un Crest Token.',
  'Completar las 10 oleadas de Tailed Beast Rush (Boss Rush) da 10 Crest Tokens.',
  'Cada bolsa de botín del World Boss contiene 20 Crest Tokens.',
  'La tienda de gremio vende Crest Tokens a cambio de Guild Tokens.',
];

interface CrestsViewProps {
  state: BuilderState;
  onOpenCrest: (crestId: string) => void;
}

function CrestCard({
  crest,
  equippedCount,
  onOpenCrest,
}: {
  crest: Crest;
  equippedCount: number;
  onOpenCrest: (crestId: string) => void;
}) {
  const color = rarityColor(crest.rarity);
  return (
    <article className="crest-card" style={{ ['--rarity' as string]: color }}>
      <div className="crest-card__top">
        <SpriteFrame
          assetKey={`crest.${crest.id}`}
          src={crest.sprite}
          alt={crest.name}
          variant="crest"
          accent={color}
          className="crest-card__sprite"
        />
        <div className="crest-card__title">
          <button type="button" className="crest-card__name" onClick={() => onOpenCrest(crest.id)}>
            {crest.name}
          </button>
          <RarityBadge rarity={crest.rarity} />
          {equippedCount > 0 && <span className="chip-active">[EQUIPADA ×{equippedCount}]</span>}
        </div>
      </div>
      <ul className="effect-list">
        {crest.stats.map(([k, v]) => (
          <li key={k}>
            {modLabel(k)}: <strong style={{ color: '#f5f3fa' }}>{formatMod(k, v)}</strong>
          </li>
        ))}
      </ul>
      <p className="crest-card__stats">{crest.text}</p>
      <p className="crest-card__odds">
        Probabilidad por tirada: <strong style={{ color: '#f5f3fa' }}>{crest.rollChancePct != null ? fmtCrestPct(crest.rollChancePct) : crest.rate}</strong>
      </p>
      <div className="crest-card__actions">
        <button type="button" className="btn btn--ghost btn--small" onClick={() => onOpenCrest(crest.id)}>
          FICHA Y OBTENCIÓN
        </button>
      </div>
    </article>
  );
}

export function CrestsView({ state, onOpenCrest }: CrestsViewProps) {
  const sorted = useMemo(
    () => [...CRESTS].sort((a, b) => (RARITY_ORDER[a.rarity] ?? 9) - (RARITY_ORDER[b.rarity] ?? 9) || (b.rollChancePct ?? 0) - (a.rollChancePct ?? 0)),
    [],
  );

  const equippedCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const h of state.heroes) if (h.crestId) counts[h.crestId] = (counts[h.crestId] || 0) + 1;
    return counts;
  }, [state]);

  const totalEquipped = Object.values(equippedCounts).reduce((a, b) => a + b, 0);

  return (
    <section className="view" aria-labelledby="crests-title">
      <div className="view-head">
        <div>
          <span className="eyebrow">CATÁLOGO COMPLETO · 14 CRESTS · TIRADAS CON CREST TOKENS</span>
          <h1 id="crests-title">CRESTS (ESCUDOS)</h1>
          <p className="view-lead">
            Todas las crests del juego con su imagen original, rareza, bonus exactos y probabilidad por tirada. Cada
            ficha explica cómo se obtienen los Crest Tokens, las reglas de tirada y la lástima (pity) de 10.000 tiradas,
            y muestra qué héroes de tu equipo la llevan.
          </p>
        </div>
        <div className="view-head__stamp" aria-label="Crests equipadas en el equipo actual">
          <span>EQUIPADAS EN TU EQUIPO</span>
          <strong>{totalEquipped}</strong>
          <small>de 4 plazas</small>
        </div>
      </div>

      <div className="detail-grid detail-grid--wide-left">
        <div className="panel">
          <PanelTitle index="A" aside={<span className="panel-title__meta">1 Crest Token = 1 tirada</span>}>
            CÓMO SE OBTIENEN LAS CRESTS
          </PanelTitle>
          <h3 className="section-sub" style={{ marginTop: 0 }}>CREST TOKENS</h3>
          <ol className="plan-steps plan-steps--gear">
            {TOKENS_ES.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ol>
          <h3 className="section-sub">TIRADAS Y LÁSTIMA (PITY)</h3>
          <ul className="effect-list">
            {SOURCES.crests.rolling.map((r, i) => (
              <li key={i}>{CREST_ROLLING_ES[i] || r}</li>
            ))}
            <li>
              En cada tirada se decide primero la rareza (según la tabla de abajo) y después una crest al azar entre las
              de esa rareza. Por eso una crest concreta tiene la probabilidad de su rareza dividida entre el número de
              crests de esa rareza.
            </li>
          </ul>
          <details className="plan-original">
            <summary>TEXTO ORIGINAL DE LA WIKI (INGLÉS)</summary>
            {SOURCES.crests.tokens.map((t, i) => (
              <p key={i}>· {t}</p>
            ))}
            {SOURCES.crests.rolling.map((t, i) => (
              <p key={i}>· {t}</p>
            ))}
          </details>
        </div>

        <div className="panel">
          <PanelTitle index="B" aside={<span className="panel-title__meta">Fuente: Fandom · Crests</span>}>
            PROBABILIDADES POR TIRADA
          </PanelTitle>
          <div className="table-scroll" tabIndex={0} role="region" aria-label="Probabilidades de crests por rareza">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Rareza</th>
                  <th scope="col">Prob. de rareza</th>
                  <th scope="col">Crests</th>
                  <th scope="col">Prob. por crest</th>
                </tr>
              </thead>
              <tbody>
                {SOURCES.crests.odds.map((r) => (
                  <tr key={r[0]}>
                    <th scope="row" style={{ color: rarityText(r[0]) }}>
                      {rarityLabel(r[0])}
                    </th>
                    <td>{r[1]}</td>
                    <td>{r[2]}</td>
                    <td className="stat-strong">{r[3]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted-note" style={{ marginTop: 10 }}>
            Una crest Secret está garantizada a las 10.000 tiradas. La lástima no garantiza una crest concreta: solo una
            Secret de las dos que existen. Las probabilidades no cambian entre crests de la misma rareza.
          </p>
        </div>
      </div>

      <div className="crest-grid">
        {sorted.map((c) => (
          <CrestCard key={c.id} crest={c} equippedCount={equippedCounts[c.id] || 0} onOpenCrest={onOpenCrest} />
        ))}
      </div>
    </section>
  );
}

const CREST_ROLLING_ES = [
  'Una crest Secret está garantizada a las 10.000 tiradas (lástima añadida en la Actualización 1).',
  'Auto Crest Roll está disponible desde el 19 de noviembre de 2026; el auto-roll gratuito es 1,5 veces más rápido desde la Actualización 3.1.',
  'El game pass Instant Crest Roll hace cientos de tiradas de golpe y se queda con las mejores.',
];
