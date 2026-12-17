import type { Dispatch, SetStateAction } from 'react';
import {
  DROP_SOURCES,
  FARM_STAGES,
  MYTHIC_RULE,
  RARITY_COLORS,
  RUN_REWARDS,
  getMap,
  type DropSource,
  type DropTier,
} from '../data/gameData';
import { Badge, PanelTitle } from '../components/ui';
import {
  clampNumber,
  cumulativeChance,
  fmtInt,
  fmtNum,
  formatChance,
  formatDuration,
  formatRate,
  runsForHalf,
} from '../lib/format';

interface FarmeoViewProps {
  runs: number;
  setRuns: Dispatch<SetStateAction<number>>;
  minutes: number;
  setMinutes: Dispatch<SetStateAction<number>>;
  stageId: string;
  setStageId: Dispatch<SetStateAction<string>>;
}

const TIERS: DropTier[] = ['Mítico', 'Legendario', 'Épico'];
const MAX_RUNS = 999_999;

function DropCard({ source, runs }: { source: DropSource; runs: number }) {
  return (
    <section className="drop-card" aria-labelledby={`drop-title-${source.id}`}>
      <header className="drop-card__head">
        <div>
          <h3 id={`drop-title-${source.id}`}>{source.label.toUpperCase()}</h3>
          <span>{source.description}</span>
        </div>
        <span className="drop-card__tag">TABLA VERIFICADA</span>
      </header>
      <div className="drop-rows">
        {TIERS.map((tier) => {
          const p = source.rates[tier];
          const chance = cumulativeChance(p, runs);
          const half = runsForHalf(p);
          const barPct = chance > 0 ? Math.max(1.2, chance * 100) : 0;
          return (
            <div
              key={tier}
              className={`drop-row${tier === 'Mítico' ? ' drop-row--highlight' : ''}`}
              style={{ ['--tier-color' as string]: RARITY_COLORS[tier] }}
            >
              <div className="drop-row__top">
                <span className="drop-tier">{tier}</span>
                <span className="drop-chance" aria-label={`Probabilidad acumulada de ${tier}: ${formatChance(chance)}`}>
                  {formatChance(chance)}
                </span>
              </div>
              <div className="drop-row__bar" aria-hidden="true">
                <span style={{ width: `${barPct}%` }} />
              </div>
              <div className="drop-row__meta">
                <span>p = {formatRate(p)} / run</span>
                <span>{half ? `50% en ~${fmtInt(half)} runs` : 'sin drop'}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function FarmeoView({ runs, setRuns, minutes, setMinutes, stageId, setStageId }: FarmeoViewProps) {
  const stage = FARM_STAGES.find((s) => s.id === stageId) ?? FARM_STAGES[1];
  const map = getMap(stage.mapId);

  const updateRuns = (next: number) => setRuns(clampNumber(Math.round(next), 0, MAX_RUNS));
  const stepRuns = (delta: number) => setRuns((prev) => clampNumber(Math.round(prev + delta), 0, MAX_RUNS));
  const updateMinutes = (next: number) => setMinutes(clampNumber(next, 0.1, 60));

  const gems = runs * RUN_REWARDS.gems;
  const ore = runs * RUN_REWARDS.ore;
  const fragmentsGain = runs * RUN_REWARDS.fragments;
  const totalMinutes = runs * minutes;
  const halfExample = cumulativeChance(0.003, runs);

  return (
    <div className="view view--farmeo">
      <div className="view-head">
        <div>
          <span className="eyebrow">03 // CALCULADORA DE FARMEO</span>
          <h1>CALCULADORA DE FARMEO</h1>
          <p className="view-lead">
            ¿Cuántas runs hacen falta para que caiga ese Mítico? Ajusta la etapa, el número de runs y el tiempo por run:
            la probabilidad acumulada se recalcula al instante.
          </p>
        </div>
        <div className="view-head__stamp" aria-hidden="true">
          <span>ETAPA</span>
          <strong>{stage.code}</strong>
          <small>{stage.difficulty.toUpperCase()}</small>
        </div>
      </div>

      <div className="farm-layout">
        <aside className="farm-config" aria-label="Configuración del farmeo">
          <div className="panel farm-panel">
            <PanelTitle index="A" aside={<Badge tone="accent">PESADILLA x-5</Badge>}>
              CONFIGURACIÓN
            </PanelTitle>

            <div className="field">
              <label className="field-label" htmlFor="farm-stage">
                MAPA / ETAPA
              </label>
              <select
                id="farm-stage"
                className="pixel-select"
                value={stage.id}
                onChange={(event) => setStageId(event.target.value)}
              >
                {FARM_STAGES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} · {s.mapName} · {s.difficulty}
                    {s.stageName ? ` · ${s.stageName}` : ''}
                  </option>
                ))}
              </select>
              <div className="stage-chips">
                <span className="mini-chip">CAP. {String(stage.chapter).padStart(2, '0')}</span>
                <span className="mini-chip">{stage.mapNameEn}</span>
                <span className="mini-chip mini-chip--accent">{stage.stageName}</span>
              </div>
              <p className="field-hint">
                Tabla verificada de Pesadilla x-5. Por defecto: 2-5 The Boss Room (Puerta de la mazmorra).
              </p>
            </div>

            <div className="field">
              <div className="counter-card">
                <div className="counter-card__head">
                  <span className="field-label">RUNS</span>
                  <span className="counter-card__sub">completadas</span>
                </div>
                <div className="counter-display" aria-live="polite" aria-atomic="true">
                  {fmtInt(runs)}
                </div>
                <div className="counter-actions" role="group" aria-label="Ajustar número de runs">
                  <button type="button" className="btn btn--step" onClick={() => stepRuns(-1)} disabled={runs <= 0}>
                    -1
                  </button>
                  <button type="button" className="btn btn--step" onClick={() => stepRuns(1)}>
                    +1
                  </button>
                  <button type="button" className="btn btn--step btn--step-accent" onClick={() => stepRuns(10)}>
                    +10
                  </button>
                  <button type="button" className="btn btn--step btn--reset" onClick={() => updateRuns(0)}>
                    RESET
                  </button>
                </div>
                <label className="inline-input">
                  <span>EDITAR RUNS</span>
                  <input
                    type="number"
                    min={0}
                    max={MAX_RUNS}
                    step={1}
                    inputMode="numeric"
                    value={runs}
                    onChange={(event) => updateRuns(Number(event.target.value))}
                  />
                </label>
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="minutes-per-run">
                MINUTOS POR RUN
              </label>
              <div className="minutes-input-row">
                <input
                  id="minutes-per-run"
                  className="pixel-input"
                  type="number"
                  min={0.1}
                  max={60}
                  step={0.5}
                  inputMode="decimal"
                  value={minutes}
                  onChange={(event) => updateMinutes(Number(event.target.value))}
                />
                <span className="minutes-unit">min / run</span>
                <div className="minutes-quick" role="group" aria-label="Ajustes rápidos de minutos por run">
                  {[0.5, 1, 2, 3].map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`quick-btn${minutes === m ? ' is-active' : ''}`}
                      onClick={() => updateMinutes(m)}
                    >
                      {fmtNum(m)}m
                    </button>
                  ))}
                </div>
              </div>
              <p className="field-hint">Editable. Por defecto 1 minuto por run.</p>
            </div>

            <div className="rewards-box">
              <span className="field-label">RECOMPENSA POR RUN · 3 ESTRELLAS</span>
              <ul>
                <li>
                  <span>+{RUN_REWARDS.fragments}</span> fragmentos de {map.material}
                </li>
                <li>
                  <span>+{RUN_REWARDS.ore}</span> mineral
                </li>
                <li>
                  <span>+{fmtInt(RUN_REWARDS.gems)}</span> gemas
                </li>
              </ul>
            </div>
          </div>
        </aside>

        <section className="farm-results" aria-label="Resultados de la calculadora">
          <div className="panel farm-panel">
            <PanelTitle
              index="B"
              aside={
                <span className="panel-title__meta">
                  {stage.code} · {stage.mapName} · {stage.difficulty}
                </span>
              }
            >
              PROBABILIDADES ACUMULADAS
            </PanelTitle>

            <div className="formula-box">
              <code className="formula">
                P = 1 − (1 − p)<sup>n</sup>
              </code>
              <div className="formula-example">
                <p>
                  Con <strong>n = {fmtInt(runs)}</strong> runs, un drop de <strong>p = 0,3%</strong> (Mítico de Boss)
                  da una probabilidad acumulada de <strong className="text-gold">{formatChance(halfExample)}</strong>.
                </p>
                <p className="formula-note">
                  Se calcula la probabilidad de obtener <em>al menos un</em> objeto de cada rareza. Cada run es
                  independiente.
                </p>
              </div>
            </div>

            <div className="drop-grid">
              {DROP_SOURCES.map((source) => (
                <DropCard key={source.id} source={source} runs={runs} />
              ))}
            </div>
          </div>

          <div className="farm-summary" aria-label="Resumen estimado">
            <div className="summary-cell">
              <span>RUNS</span>
              <strong>{fmtInt(runs)}</strong>
              <small>{stage.code} · {stage.difficulty}</small>
            </div>
            <div className="summary-cell summary-cell--gold">
              <span>GEMAS ESTIMADAS</span>
              <strong>{fmtInt(gems)}</strong>
              <small>+{fmtInt(RUN_REWARDS.gems)} por run</small>
            </div>
            <div className="summary-cell">
              <span>TIEMPO INVERTIDO</span>
              <strong>{formatDuration(totalMinutes)}</strong>
              <small>{fmtNum(minutes)} min por run</small>
            </div>
            <div className="summary-cell">
              <span>FRAGMENTOS · {map.material.toUpperCase()}</span>
              <strong>+{fmtInt(fragmentsGain)}</strong>
              <small>+{RUN_REWARDS.fragments} por run</small>
            </div>
            <div className="summary-cell">
              <span>MINERAL</span>
              <strong>+{fmtInt(ore)}</strong>
              <small>+{RUN_REWARDS.ore} por run</small>
            </div>
          </div>

          <div className="farm-rule-note">
            <Badge tone="danger">RECORDATORIO</Badge>
            <p>{MYTHIC_RULE}</p>
          </div>
        </section>
      </div>
    </div>
  );
}
