import type { Dispatch, SetStateAction } from 'react';
import {
  ACCOUNT,
  CRAFT_COST_LEGENDARY,
  MAPS,
  RUN_REWARDS,
  RARITY_COLORS,
  getMap,
} from '../data/gameData';
import { Badge, PanelTitle, ProgressBar } from '../components/ui';
import { clampNumber, fmtInt } from '../lib/format';

interface RecursosViewProps {
  gems: number;
  setGems: Dispatch<SetStateAction<number>>;
  fragments: Record<string, number>;
  setFragments: Dispatch<SetStateAction<Record<string, number>>>;
}

const MAX_GEMS = 99_999_999;
const MAX_FRAGMENTS = 9_999_999;

function MapRow({
  map,
  value,
  highlight,
  onChange,
  onAddRun,
}: {
  map: (typeof MAPS)[number];
  value: number;
  highlight: boolean;
  onChange: (next: number) => void;
  onAddRun: () => void;
}) {
  const attempts = Math.floor(value / CRAFT_COST_LEGENDARY);
  const remainder = value % CRAFT_COST_LEGENDARY;
  const color = highlight ? RARITY_COLORS.Legendario : '#9b51e0';
  const runsToNext = attempts === 0 ? Math.ceil((CRAFT_COST_LEGENDARY - value) / RUN_REWARDS.fragments) : null;

  return (
    <article className={`resource-row${highlight ? ' is-highlight' : ''}`} aria-labelledby={`map-title-${map.id}`}>
      <div className="resource-row__map">
        <span className="resource-row__chapter">CAP. {String(map.chapter).padStart(2, '0')}</span>
        <h3 id={`map-title-${map.id}`}>{map.name}</h3>
        <span className="resource-row__material">{map.material}</span>
      </div>

      <div className="resource-row__progress">
        <div className="progress-head">
          <span className="progress-head__label">
            {fmtInt(value)} <span>/ {fmtInt(CRAFT_COST_LEGENDARY)}</span>
          </span>
          <span className="progress-head__pct">{value === 0 ? '0%' : `${Math.min(100, Math.round((value / CRAFT_COST_LEGENDARY) * 100))}%`}</span>
        </div>
        <ProgressBar
          value={value}
          max={CRAFT_COST_LEGENDARY}
          color={color}
          label={`Progreso de fragmentos de ${map.name} para un crafteo legendario`}
        />
        <div className="progress-foot">
          <span>
            {attempts === 0 ? 'Sin crafteo disponible' : `${fmtInt(attempts)} crafteo${attempts === 1 ? '' : 's'} · resto ${fmtInt(remainder)}`}
          </span>
          {runsToNext !== null && remainder > 0 && (
            <span className="progress-foot__hint">~{fmtInt(runsToNext)} runs para el primer crafteo</span>
          )}
        </div>
      </div>

      <div className="resource-row__controls">
        <div className="stepper" role="group" aria-label={`Editar fragmentos de ${map.name}`}>
          <button type="button" className="btn btn--icon" onClick={() => onChange(value - RUN_REWARDS.fragments)} aria-label={`Restar ${RUN_REWARDS.fragments} fragmentos a ${map.name}`}>
            −
          </button>
          <input
            className="pixel-input pixel-input--num"
            type="number"
            min={0}
            max={MAX_FRAGMENTS}
            step={1}
            inputMode="numeric"
            value={value}
            aria-label={`Fragmentos de ${map.name}`}
            onChange={(event) => onChange(Number(event.target.value))}
          />
          <button type="button" className="btn btn--icon" onClick={() => onChange(value + RUN_REWARDS.fragments)} aria-label={`Sumar ${RUN_REWARDS.fragments} fragmentos a ${map.name}`}>
            +
          </button>
        </div>
        <button
          type="button"
          className="btn btn--ghost btn--small"
          onClick={onAddRun}
          title={`Suma +${RUN_REWARDS.fragments} fragmentos (una run de ${map.name})`}
        >
          +{RUN_REWARDS.fragments} RUN
        </button>
      </div>
    </article>
  );
}

export function RecursosView({ gems, setGems, fragments, setFragments }: RecursosViewProps) {
  const totalFragments = MAPS.reduce((sum, m) => sum + (fragments[m.id] ?? 0), 0);
  const totalCrafts = MAPS.reduce((sum, m) => sum + Math.floor((fragments[m.id] ?? 0) / CRAFT_COST_LEGENDARY), 0);

  const marine = getMap('marine-fortress');
  const marineFragments = fragments[marine.id] ?? 0;
  const yoruAttempts = Math.floor(marineFragments / CRAFT_COST_LEGENDARY);
  const yoruRemainder = marineFragments % CRAFT_COST_LEGENDARY;
  const yoruMissing = Math.max(0, CRAFT_COST_LEGENDARY - marineFragments);

  const updateGems = (next: number) => setGems(clampNumber(Math.round(next), 0, MAX_GEMS));

  const updateFragment = (mapId: string, next: number) => {
    setFragments((prev) => ({
      ...prev,
      [mapId]: clampNumber(Math.round(Number.isFinite(next) ? next : 0), 0, MAX_FRAGMENTS),
    }));
  };

  const addRun = (mapId: string) => {
    setFragments((prev) => ({
      ...prev,
      [mapId]: clampNumber((prev[mapId] ?? 0) + RUN_REWARDS.fragments, 0, MAX_FRAGMENTS),
    }));
  };

  const sortedMaps = [...MAPS].sort((a, b) => a.chapter - b.chapter);

  return (
    <div className="view view--recursos">
      <div className="view-head">
        <div>
          <span className="eyebrow">04 // RECURSOS DE LA CUENTA</span>
          <h1>RECURSOS Y FRAGMENTOS</h1>
          <p className="view-lead">
            Contabilidad de gemas y fragmentos de Herrero. Cada mapa muestra su progreso hacia los 150 fragmentos de un
            crafteo legendario y cuántos intentos tienes disponibles ahora mismo.
          </p>
        </div>
        <div className="view-head__counter" aria-label={`${totalCrafts} crafteos legendarios disponibles en total`}>
          <span>CRAFTEOS DISPONIBLES</span>
          <strong>{fmtInt(totalCrafts)}</strong>
          <small>EN 9 MAPAS</small>
        </div>
      </div>

      <div className="resources-top">
        <section className="panel gems-panel" aria-labelledby="gems-title">
          <PanelTitle index="A" aside={<Badge tone="accent">EDITABLE</Badge>}>
            <span id="gems-title">GEMAS</span>
          </PanelTitle>
          <div className="gems-display" aria-live="polite" aria-atomic="true">
            <span className="gems-icon" aria-hidden="true" />
            <strong>{fmtInt(gems)}</strong>
            <small>GEMAS</small>
          </div>
          <div className="gems-controls" role="group" aria-label="Ajustar gemas">
            <button type="button" className="btn btn--step" onClick={() => updateGems(gems - RUN_REWARDS.gems)}>
              -{RUN_REWARDS.gems}
            </button>
            <button type="button" className="btn btn--step" onClick={() => updateGems(gems + RUN_REWARDS.gems)}>
              +{RUN_REWARDS.gems}
            </button>
            <button type="button" className="btn btn--step" onClick={() => updateGems(gems + 10 * RUN_REWARDS.gems)}>
              +{fmtInt(10 * RUN_REWARDS.gems)}
            </button>
            <button type="button" className="btn btn--step btn--reset" onClick={() => updateGems(ACCOUNT.initialGems)}>
              RESTAURAR
            </button>
          </div>
          <label className="inline-input inline-input--wide">
            <span>EDITAR GEMAS</span>
            <input
              type="number"
              min={0}
              max={MAX_GEMS}
              step={1}
              inputMode="numeric"
              value={gems}
              onChange={(event) => updateGems(Number(event.target.value))}
            />
          </label>
          <p className="field-hint">
            Valor inicial de tu cuenta: {fmtInt(ACCOUNT.initialGems)} gemas. Una run de Pesadilla x-5 a 3 estrellas
            aporta +{fmtInt(RUN_REWARDS.gems)}.
          </p>
        </section>

        <section className="panel yoru-panel" aria-labelledby="yoru-title">
          <PanelTitle index="B" aside={<Badge color={RARITY_COLORS.Legendario}>LEGENDARIO</Badge>}>
            <span id="yoru-title">YORU · NIGHTFALL GREATSWORD</span>
          </PanelTitle>
          <p className="yoru-lead">
            Alternativa legendaria para el DPS (Slot 2). Se fabrica en el <strong>Herrero</strong> con{' '}
            <strong>{CRAFT_COST_LEGENDARY} fragmentos de {marine.material}</strong> de {marine.name}.
          </p>

          <div className={`yoru-result${yoruAttempts === 0 ? ' is-empty' : ''}`} aria-live="polite">
            <div className="yoru-result__big">
              <strong>{yoruAttempts}</strong>
              <span>intento{yoruAttempts === 1 ? '' : 's'} disponible{yoruAttempts === 1 ? '' : 's'}</span>
            </div>
            <div className="yoru-result__detail">
              <span>
                {fmtInt(marineFragments)} / {fmtInt(CRAFT_COST_LEGENDARY)} fragmentos
              </span>
              {yoruAttempts > 0 ? (
                <span className="fact-dim">resto: {fmtInt(yoruRemainder)} fragmentos</span>
              ) : (
                <span className="fact-dim">faltan {fmtInt(yoruMissing)} fragmentos para el primer intento</span>
              )}
            </div>
          </div>

          <ProgressBar
            value={marineFragments}
            max={CRAFT_COST_LEGENDARY}
            color={RARITY_COLORS.Legendario}
            label={`Fragmentos de ${marine.material} para Yoru`}
          />

          <div className={`yoru-callout${yoruAttempts === 0 ? ' is-empty' : ''}`}>
            <span className="yoru-callout__mark" aria-hidden="true" />
            <p>
              {yoruAttempts === 0
                ? `Sin intentos todavía: farmea ${fmtInt(yoruMissing)} fragmentos más en ${marine.name} (${fmtInt(Math.ceil(yoruMissing / RUN_REWARDS.fragments))} runs de Pesadilla x-5).`
                : yoruAttempts >= 2
                  ? `Con ${fmtInt(marineFragments)} fragmentos puedes intentar el crafteo ${yoruAttempts} veces. Aun así, los Míticos (Adolla Insect Core / Lanza del Relámpago) siguen siendo la prioridad del Slot 2.`
                  : `Con ${fmtInt(marineFragments)} fragmentos te llega para 1 intento. Cada intento consume ${CRAFT_COST_LEGENDARY} fragmentos de ${marine.material}.`}
            </p>
          </div>
        </section>
      </div>

      <section className="panel fragments-panel" aria-labelledby="fragments-title">
        <PanelTitle
          index="C"
          aside={
            <span className="panel-title__meta">
              TOTAL: {fmtInt(totalFragments)} FRAGMENTOS · {fmtInt(totalCrafts)} CRAFTEOS
            </span>
          }
        >
          <span id="fragments-title">FRAGMENTOS EN HERRERO POR MAPA</span>
        </PanelTitle>

        <div className="resource-legend">
          <span><i className="legend-dot legend-dot--purple" aria-hidden="true" /> Progreso hacia 150</span>
          <span><i className="legend-dot legend-dot--gold" aria-hidden="true" /> Mapa de Yoru (Fortaleza marina)</span>
          <span>Botones − / + ajustan de {RUN_REWARDS.fragments} en {RUN_REWARDS.fragments} fragmentos (una run).</span>
        </div>

        <div className="resource-list">
          {sortedMaps.map((map) => (
            <MapRow
              key={map.id}
              map={map}
              value={fragments[map.id] ?? 0}
              highlight={map.id === marine.id}
              onChange={(next) => updateFragment(map.id, next)}
              onAddRun={() => addRun(map.id)}
            />
          ))}
        </div>
      </section>

      <p className="view-footnote">
        Los fragmentos se guardan en tu navegador. Los valores iniciales son los de tu cuenta: Santuario de Wisteria 336,
        Puerta de la mazmorra 336, Pueblo de hojas 345, Ciudad del Diablo 336, Catedral del Sol 631, Fortaleza marina
        359, Desierto hueco 339, Ciudad de la Muerte 186 y Planeta Verde 394. Cada run de Pesadilla x-5 a 3 estrellas
        aporta +{RUN_REWARDS.fragments} fragmentos al mapa correspondiente.
      </p>
    </div>
  );
}
