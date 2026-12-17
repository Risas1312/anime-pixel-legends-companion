import { useMemo } from 'react';
import { SpriteFrame } from '../components/SpriteFrame';
import { PanelTitle } from '../components/ui';
import { RarityBadge } from '../components/dbBits';
import { HERO_BY_ID, SOURCES, formatMod, modLabel, rarityColor, rarityLabel, type Crest } from '../data/db';
import { fmtInt } from '../lib/format';
import type { BuilderState } from '../lib/teamEngine';
import { fmtCrestPct } from './CrestsView';

const CREST_TOKENS_ES = [
  'Cada enemigo que derrotas tiene un 20% de soltar un Crest Token.',
  'Completar las 10 oleadas de Tailed Beast Rush (Boss Rush) da 10 Crest Tokens.',
  'Cada bolsa de botín del World Boss contiene 20 Crest Tokens.',
  'La tienda de gremio vende Crest Tokens a cambio de Guild Tokens.',
];

interface CrestDetailViewProps {
  crest: Crest;
  state: BuilderState;
  onOpenHero: (heroId: string) => void;
  onNavigate: (path: string) => void;
}

export function CrestDetailView({ crest, state, onOpenHero, onNavigate }: CrestDetailViewProps) {
  const color = rarityColor(crest.rarity);
  const pct = crest.rollChancePct;

  const odds = useMemo(() => {
    const value = pct ?? Number.parseFloat(String(crest.rate).replace('%', '').replace(',', '.'));
    if (!Number.isFinite(value) || value <= 0) return null;
    const p = value / 100;
    const expected = Math.round(1 / p);
    const rollsForHalf = Math.ceil(Math.log(0.5) / Math.log(1 - p));
    return { value, expected, rollsForHalf };
  }, [crest.rate, pct]);

  const ration = CREST_RATION[crest.rarity] || 'Cualquier rareza puede salir en cada tirada.';

  const usedBy = useMemo(() => {
    const out: { slot: number; heroId: string | null }[] = [];
    state.heroes.forEach((h, slot) => {
      if (h.crestId === crest.id) out.push({ slot, heroId: h.heroId });
    });
    return out;
  }, [state, crest.id]);

  const sameRarity = SOURCES.crests.odds.find((r) => r[0] === crest.rarity);

  return (
    <section className="view" aria-labelledby="crest-detail-title">
      <div className="back-row">
        <button
          type="button"
          className="back-link"
          onClick={() => onNavigate('crests')}
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
        >
          ← VOLVER A CRESTS
        </button>
        <button type="button" className="btn btn--ghost btn--small" onClick={() => onNavigate('creador')}>
          ABRIR CREADOR
        </button>
      </div>

      <header className="detail-head detail-head--gear">
        <SpriteFrame
          assetKey={`crest.${crest.id}`}
          src={crest.sprite}
          alt={crest.name}
          variant="crest"
          accent={color}
          className="detail-sprite"
        />
        <div className="detail-info">
          <span className="eyebrow">CREST · {rarityLabel(crest.rarity).toUpperCase()}</span>
          <h1 id="crest-detail-title" className="detail-title">
            {crest.name}
          </h1>
          {crest.aliases.length > 0 && <p className="detail-alias">También conocida como: {crest.aliases.join(' · ')}</p>}
          <div className="badge-row">
            <RarityBadge rarity={crest.rarity} />
            {odds && (
              <span className="chip-muted">
                {fmtCrestPct(odds.value)} por tirada
              </span>
            )}
            {usedBy.length > 0 && <span className="chip-active">[EQUIPADA EN TU EQUIPO]</span>}
          </div>
          <p className="detail-lead">{crest.text}.</p>
          <ul className="effect-list">
            {crest.stats.map(([k, v]) => (
              <li key={k}>
                {modLabel(k)}: <strong style={{ color: '#f5f3fa' }}>{formatMod(k, v)}</strong>
              </li>
            ))}
          </ul>
          <div className="detail-actions">
            <a
              className="btn btn--ghost btn--small"
              href="https://anime-pixel-legends.fandom.com/wiki/Crests"
              target="_blank"
              rel="noopener noreferrer"
            >
              PÁGINA DE CRESTS EN FANDOM
            </a>
            <a className="btn btn--ghost btn--small" href="https://animepixellegends-org.com/crests" target="_blank" rel="noopener noreferrer">
              IMAGEN ORIGINAL (ANIMEPIXEL LEGENDS-ORG)
            </a>
          </div>
        </div>
      </header>

      <div className="detail-grid">
        <div className="panel detail-panel">
          <PanelTitle index="A" aside={<span className="panel-title__meta">1 Crest Token = 1 tirada</span>}>
            CÓMO CONSEGUIRLA
          </PanelTitle>
          <ol className="plan-steps">
            <li>Reúne Crest Tokens: son la moneda de las tiradas de crests.</li>
            <li>Gasta 1 Crest Token por tirada en la pantalla de Crests (o usa Auto Crest Roll / Instant Crest Roll).</li>
            <li>
              La tirada decide primero la rareza y después una crest al azar entre las de esa rareza
              {sameRarity ? ` (${sameRarity[1]} de rareza, ${sameRarity[3]} por cada crest ${rarityLabel(crest.rarity).toLowerCase()}).` : '.'}
            </li>
            <li>
              Esta crest concreta tiene un <strong>{odds ? fmtCrestPct(odds.value) : crest.rate}</strong> por tirada.
              {crest.rarity === 'Secret' && ' Al ser Secret, también entra en la lástima de 10.000 tiradas.'}
            </li>
            <li>{ration}</li>
          </ol>

          <h3 className="section-sub">FUENTES DE CREST TOKENS</h3>
          <ul className="effect-list">
            {CREST_TOKENS_ES.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>

          <h3 className="section-sub">TIRADAS Y LÁSTIMA</h3>
          <ul className="effect-list">
            {SOURCES.crests.rolling.map((r, i) => (
              <li key={i}>{CREST_ROLLING_ES[i] || r}</li>
            ))}
          </ul>

          <details className="plan-original">
            <summary>TEXTO ORIGINAL DE LA WIKI (INGLÉS)</summary>
            <p>· Every enemy you defeat has a 20% chance to drop a Crest Token.</p>
            <p>· A full clear of the Tailed Beast Rush (Boss Rush) pays 10; each World Boss loot bag holds 20; the guild shop sells them for Guild Tokens.</p>
            {SOURCES.crests.rolling.map((t, i) => (
              <p key={i}>· {t}</p>
            ))}
            <p>· {crest.text}</p>
          </details>
        </div>

        <div className="detail-panel" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="panel">
            <PanelTitle index="B" aside={<span className="panel-title__meta">Sin pity propia salvo Secret</span>}>
              PROBABILIDADES
            </PanelTitle>
            {odds ? (
              <div className="table-scroll" tabIndex={0} role="region" aria-label="Probabilidades de la crest">
                <table className="data-table">
                  <tbody>
                    <tr>
                      <th scope="row" style={{ color: '#f5f3fa' }}>Probabilidad por tirada</th>
                      <td className="stat-strong">{fmtCrestPct(odds.value)}</td>
                    </tr>
                    <tr>
                      <th scope="row" style={{ color: '#f5f3fa' }}>Una media de 1 entre</th>
                      <td className="stat-strong">{fmtInt(odds.expected)} tiradas</td>
                    </tr>
                    <tr>
                      <th scope="row" style={{ color: '#f5f3fa' }}>50% de probabilidad acumulada</th>
                      <td className="stat-strong">{fmtInt(odds.rollsForHalf)} tiradas</td>
                    </tr>
                    <tr>
                      <th scope="row" style={{ color: '#f5f3fa' }}>Pity Secret</th>
                      <td>{crest.rarity === 'Secret' ? 'Sí: garantizada a las 10.000 tiradas sin Secret' : 'No aplica a esta rareza'}</td>
                    </tr>
                    <tr>
                      <th scope="row" style={{ color: '#f5f3fa' }}>Coste por tirada</th>
                      <td>1 Crest Token</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted-note">La wiki no publica la probabilidad de esta crest.</p>
            )}
            {sameRarity && (
              <p className="muted-note" style={{ marginTop: 10 }}>
                Tabla de su rareza ({rarityLabel(crest.rarity)}): {sameRarity[1]} de rareza, {sameRarity[2]} crests y{' '}
                {sameRarity[3]} para cada una. La suma de todas las rarezas debe dar 100%; las cifras se muestran con los
                decimales publicados.
              </p>
            )}
          </div>

          <div className="panel">
            <PanelTitle index="C">¿QUIÉN LA LLEVA EN TU EQUIPO?</PanelTitle>
            {usedBy.length === 0 ? (
              <p className="muted-note">
                Ningún héroe de tu equipo lleva esta crest. Equípala en el creador para ver cómo cambian sus
                estadísticas.
              </p>
            ) : (
              <ul className="effect-list">
                {usedBy.map((u) => (
                  <li key={u.slot}>
                    Slot {u.slot + 1} ·{' '}
                    {u.heroId ? (
                      <button type="button" className="link-btn" onClick={() => onOpenHero(u.heroId!)}>
                        {HERO_BY_ID[u.heroId]?.isAwakened ? `${HERO_BY_ID[u.heroId].name} [AWK]` : HERO_BY_ID[u.heroId]?.name || u.heroId}
                      </button>
                    ) : (
                      'vacío'
                    )}
                  </li>
                ))}
              </ul>
            )}
            <p className="muted-note" style={{ marginTop: 8 }}>
              Cada héroe solo puede llevar una crest. El creador aplica sus porcentajes y respeta los topes del juego
              (crítico 60%, defensa 75%, esquiva 40%, robo de vida 15%, energía 40).
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

const CREST_RATION: Record<string, string> = {
  Secret: 'Cada tirada decide primero la rareza: esta crest solo sale cuando la tirada cae en Secreto (0,001%), y aun así compite con la otra crest Secret.',
  Mythic: 'Cada tirada decide primero la rareza: esta crest solo sale cuando la tirada cae en Mítico (0,1%), y aun así compite con las otras dos crests Míticas.',
  Legendary: 'Cada tirada decide primero la rareza: esta crest solo sale cuando la tirada cae en Legendario (1%), y aun así compite con las otras dos crests Legendarias.',
  Epic: 'Cada tirada decide primero la rareza: esta crest solo sale cuando la tirada cae en Épico (10%), y aun así compite con las otras dos crests Épicas.',
  Common: 'Cada tirada decide primero la rareza: esta crest solo sale cuando la tirada cae en Común (88,9%), y aun así compite con las otras dos crests Comunes.',
};

const CREST_ROLLING_ES = [
  'Una crest Secret está garantizada a las 10.000 tiradas (lástima añadida en la Actualización 1).',
  'Auto Crest Roll está disponible desde el 19 de noviembre de 2026; el auto-roll gratuito es 1,5 veces más rápido desde la Actualización 3.1.',
  'El game pass Instant Crest Roll hace cientos de tiradas de golpe y se queda con las mejores.',
];

