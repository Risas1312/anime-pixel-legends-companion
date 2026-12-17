import { useMemo, useState } from 'react';
import { SpriteFrame } from '../components/SpriteFrame';
import { GearPicker, HeroPicker } from '../components/pickers';
import { Badge, PanelTitle, ProgressBar } from '../components/ui';
import {
  CRESTS,
  CREST_BY_ID,
  ELEMENT_COLORS,
  ELEMENT_ES,
  GEAR_BY_ID,
  HERO_BY_ID,
  ROLE_ES,
  formatMod,
  heroFormName,
  modLabel,
  rarityColor,
  rarityLabel,
  rarityText,
  type Hero,
  type StatModKey,
} from '../data/db';
import { fmtInt, fmtNum } from '../lib/format';
import {
  AWAKENED_MIN_LEVEL,
  MAX_LEVEL,
  MAX_PLUS,
  checkCombine,
  computeTeam,
  defaultBuilderState,
  gearStatValue,
  type BuilderState,
  type HeroBuildState,
  type HeroComputed,
} from '../lib/teamEngine';

interface CreadorViewProps {
  state: BuilderState;
  onChange: (updater: (prev: BuilderState) => BuilderState) => void;
  onOpenHero: (heroId: string) => void;
  onOpenCrest: (crestId: string) => void;
  notify: (message: string, tone?: 'info' | 'success' | 'error') => void;
}

function updateSlot(state: BuilderState, slot: number, patch: Partial<HeroBuildState>): BuilderState {
  const heroes = state.heroes.map((h, i) => (i === slot ? { ...h, ...patch } : h));
  return { ...state, heroes };
}

function StatsTable({ rows }: { rows: HeroComputed[] }) {
  const cols: { key: keyof HeroComputed; label: string; fmt: (v: HeroComputed) => string }[] = [
    { key: 'hp', label: 'HP', fmt: (r) => fmtInt(r.hp) },
    { key: 'atk', label: 'ATK', fmt: (r) => fmtInt(r.atk) },
    { key: 'speed', label: 'Vel.', fmt: (r) => `${fmtNum(r.speed, 2)}/s` },
    { key: 'crit', label: 'Crít.', fmt: (r) => `${fmtNum(r.crit, 1)}%` },
    { key: 'critDmg', label: 'D. crít.', fmt: (r) => `${fmtNum(r.critDmg, 1)}%` },
    { key: 'special', label: 'D. esp.', fmt: (r) => `${fmtNum(r.special, 1)}%` },
    { key: 'defense', label: 'Def.', fmt: (r) => `${fmtNum(r.defense, 1)}%` },
    { key: 'dps', label: 'DPS base', fmt: (r) => fmtInt(r.dps) },
    { key: 'power', label: 'Poder', fmt: (r) => fmtInt(r.power) },
  ];
  return (
    <div className="table-scroll" tabIndex={0} role="region" aria-label="Tabla de estadísticas por héroe">
      <table className="data-table builder-table">
        <thead>
          <tr>
            <th scope="col">Héroe</th>
            {cols.map((c) => (
              <th key={c.key} scope="col">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.slot}>
              <th scope="row">
                {r.hero ? (
                  <>
                    {heroFormName(r.hero)} <span className="builder-table__lv">Nv. {r.state.level}</span>
                  </>
                ) : (
                  <span className="text-muted">Slot {r.slot + 1} vacío</span>
                )}
              </th>
              {cols.map((c) => (
                <td key={c.key}>{r.hero ? c.fmt(r) : '—'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GearSlotRow({
  slot,
  index,
  hero,
  gearState,
  onChange,
  onOpenGear,
  onClear,
}: {
  slot: number;
  index: 0 | 1;
  hero: Hero | null;
  gearState: { gearId: string | null; plus: number };
  onChange: (next: { gearId: string | null; plus: number }) => void;
  onOpenGear: () => void;
  onClear: () => void;
}) {
  const gear = gearState.gearId ? GEAR_BY_ID[gearState.gearId] || null : null;
  const offRole = Boolean(gear && hero && gear.role !== hero.role);
  return (
    <div className={`gear-slot${gear ? ' is-filled' : ''}`}>
      <div className="gear-slot__sprite">
        {gear ? (
          <SpriteFrame
            assetKey={`gear.${gear.id}`}
            src={gear.sprite}
            alt={gear.name}
            variant="gear"
            accent={rarityColor(gear.rarity)}
            hideControls
            className="sprite-frame--mini"
          />
        ) : (
          <div className="gear-slot__empty" aria-hidden="true">
            {index + 1}
          </div>
        )}
      </div>
      <div className="gear-slot__body">
        {gear ? (
          <>
            <div className="gear-slot__name">
              <button type="button" className="link-btn" onClick={onOpenGear}>
                {gear.name}
              </button>
              {offRole && <span className="chip-outrole">[FUERA DE ROL]</span>}
            </div>
            <div className="gear-slot__meta">
              <span style={{ color: rarityText(gear.rarity) }}>{rarityLabel(gear.rarity)}</span>
              <span>{ROLE_ES[gear.role]}</span>
              {gear.tier && <span>Tier {gear.tier}</span>}
            </div>
            <div className="gear-slot__plus">
              <label className="gear-slot__plus-label" htmlFor={`plus-${slot}-${index}`}>
                Mejora
              </label>
              <input
                id={`plus-${slot}-${index}`}
                type="range"
                min={0}
                max={MAX_PLUS}
                step={1}
                value={gearState.plus}
                onChange={(e) => onChange({ ...gearState, plus: Number(e.target.value) })}
                aria-valuetext={`más ${gearState.plus}`}
              />
              <span className="gear-slot__plus-value">+{gearState.plus}</span>
            </div>
            {gear.stats.length > 0 && (
              <p className="gear-slot__stats">
                {gear.stats
                  .map((s) => `${s.stat} +${gearStatValue(s, gearState.plus)}${s.percent ? '%' : ''}`)
                  .join(' · ')}
              </p>
            )}
            {gear.stats.length === 0 && <p className="gear-slot__stats text-muted">Stats no publicadas en la wiki.</p>}
          </>
        ) : (
          <p className="gear-slot__placeholder">Objeto {index + 1} vacío</p>
        )}
        <div className="gear-slot__actions">
          <button type="button" className="btn btn--ghost btn--small" onClick={onOpenGear}>
            {gear ? 'CAMBIAR' : 'ELEGIR OBJETO'}
          </button>
          {gear && (
            <button type="button" className="btn btn--ghost btn--small" onClick={onClear}>
              QUITAR
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function SlotCard({
  index,
  computed,
  teamState,
  onChange,
  onOpenHero,
  onOpenCrest,
  notify,
}: {
  index: number;
  computed: HeroComputed;
  teamState: BuilderState;
  onChange: (updater: (prev: BuilderState) => BuilderState) => void;
  onOpenHero: (heroId: string) => void;
  onOpenCrest: (crestId: string) => void;
  notify: (message: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const hs = computed.state;
  const hero = computed.hero;
  const [heroPicker, setHeroPicker] = useState(false);
  const [gearPicker, setGearPicker] = useState<0 | 1 | null>(null);
  const accent = hero ? rarityColor(hero.rarity) : '#3e3166';
  const baseHero = hero ? HERO_BY_ID[hero.baseSlug] || hero : null;
  const awakenedHero = baseHero?.awakenedSlug ? HERO_BY_ID[baseHero.awakenedSlug] : null;
  const minLevel = hero?.isAwakened ? AWAKENED_MIN_LEVEL : 1;
  const crest = hs.crestId ? CREST_BY_ID[hs.crestId] : null;
  const combine = hero ? checkCombine(hero, teamState) : null;
  const activeMods = (Object.keys(computed.mods) as StatModKey[]).filter((k) => computed.mods[k] > 0);

  const setHero = (heroId: string | null) => {
    onChange((prev) => {
      if (!heroId) return updateSlot(prev, index, { heroId: null });
      const next = HERO_BY_ID[heroId];
      const cur = prev.heroes[index];
      const min = next.isAwakened ? AWAKENED_MIN_LEVEL : 1;
      const level = Math.min(MAX_LEVEL, Math.max(min, cur.level));
      return updateSlot(prev, index, { heroId, level });
    });
    setHeroPicker(false);
  };

  const toggleAwakened = () => {
    if (!hero) return;
    const targetId = hero.isAwakened ? hero.baseSlug : baseHero?.awakenedSlug;
    if (!targetId) return;
    onChange((prev) => {
      const target = HERO_BY_ID[targetId];
      const cur = prev.heroes[index];
      const min = target.isAwakened ? AWAKENED_MIN_LEVEL : 1;
      return updateSlot(prev, index, { heroId: targetId, level: Math.min(MAX_LEVEL, Math.max(min, cur.level)) });
    });
  };

  const setGear = (gi: 0 | 1, gearId: string | null) => {
    onChange((prev) => {
      const cur = prev.heroes[index];
      const gear: [HeroBuildState['gear'][0], HeroBuildState['gear'][1]] = [{ ...cur.gear[0] }, { ...cur.gear[1] }];
      gear[gi] = gearId ? { gearId, plus: cur.gear[gi].plus || 0 } : { gearId: null, plus: 0 };
      return updateSlot(prev, index, { gear });
    });
    setGearPicker(null);
    if (gearId) {
      const g = GEAR_BY_ID[gearId];
      if (g && hero && g.role !== hero.role) {
        notify(`${g.name} es de ${ROLE_ES[g.role]}; ${hero.name} es ${ROLE_ES[hero.role]}. Se aplica igual, pero no es su rol.`, 'info');
      }
    }
  };

  const resetSlot = () => {
    onChange((prev) => updateSlot(prev, index, { heroId: null, gear: [{ gearId: null, plus: 0 }, { gearId: null, plus: 0 }], crestId: null, level: MAX_LEVEL }));
  };

  return (
    <article className={`slot-card${hero ? '' : ' is-empty'}`} style={{ ['--rarity' as string]: accent }}>
      <header className="slot-card__head">
        <span className="slot-card__index">SLOT {index + 1}</span>
        <div className="slot-card__head-actions">
          <button type="button" className="btn btn--ghost btn--small" onClick={() => setHeroPicker(true)}>
            {hero ? 'CAMBIAR HÉROE' : 'ELEGIR HÉROE'}
          </button>
          {hero && (
            <>
              <button type="button" className="btn btn--ghost btn--small" onClick={() => onOpenHero(hero.id)}>
                FICHA
              </button>
              <button type="button" className="btn btn--ghost btn--small" onClick={resetSlot}>
                VACIAR
              </button>
            </>
          )}
        </div>
      </header>

      {!hero ? (
        <div className="slot-card__empty">
          <p>Plaza libre. Elige un héroe para simular su equipo.</p>
          <button type="button" className="btn btn--primary btn--small" onClick={() => setHeroPicker(true)}>
            ABRIR SELECTOR
          </button>
        </div>
      ) : (
        <>
          <div className="slot-card__identity">
            <SpriteFrame
              assetKey={`hero.${hero.id}`}
              src={hero.sprite}
              alt={heroFormName(hero)}
              variant="hero"
              accent={accent}
              className="slot-card__sprite"
            />
            <div className="slot-card__info">
              <h3 className="slot-card__name">{hero.name}</h3>
              {hero.isAwakened && <p className="slot-card__form">[AWK] Forma despierta de {hero.baseName}</p>}
              <div className="slot-card__badges">
                <Badge color={rarityColor(hero.rarity)}>{rarityLabel(hero.rarity)}</Badge>
                <span className="elem-chip" style={{ color: ELEMENT_COLORS[hero.element], borderColor: ELEMENT_COLORS[hero.element] }}>
                  {ELEMENT_ES[hero.element]}
                </span>
                <span className="role-chip">{ROLE_ES[hero.role]}</span>
                {hero.devTier && /^[SABCD]$/.test(hero.devTier) && <span className="tier-chip">Tier {hero.devTier}</span>}
                {hero.stats.estimated && <span className="chip-warn">[ESTIMADO]</span>}
              </div>
              <div className="slot-card__form-row">
                <label className="slot-card__level" htmlFor={`level-${index}`}>
                  <span>Nivel</span>
                  <input
                    id={`level-${index}`}
                    type="range"
                    min={minLevel}
                    max={MAX_LEVEL}
                    step={1}
                    value={Math.min(MAX_LEVEL, Math.max(minLevel, hs.level))}
                    onChange={(e) => onChange((prev) => updateSlot(prev, index, { level: Number(e.target.value) }))}
                    aria-valuetext={`nivel ${hs.level}`}
                  />
                  <strong>{Math.min(MAX_LEVEL, Math.max(minLevel, hs.level))}</strong>
                </label>
                {baseHero && (awakenedHero || hero.isAwakened) && (
                  <button type="button" className="btn btn--ghost btn--small" onClick={toggleAwakened}>
                    {hero.isAwakened ? 'VER FORMA BASE' : `DESPERTAR [AWK]`}
                  </button>
                )}
              </div>
              {combine && (
                <p className={`slot-card__combo slot-card__combo--${combine.status}`}>
                  {combine.status === 'en-equipo' && combine.best?.activeNow
                    ? `COMBINA: ${combine.best.teamUp.name} activo (+${combine.best.teamUp.mods.atkPct}% ATK).`
                    : combine.opportunities[0]
                      ? combine.opportunities[0].ready
                        ? `COMBINA con tu equipo: ${combine.opportunities[0].teamUp.name} (listo al añadirlo).`
                        : `No combina aún: ${combine.opportunities[0].teamUp.name} necesita a ${combine.opportunities[0].missing.join(', ')}.`
                      : 'Este héroe no tiene team-ups publicados.'}
                </p>
              )}
            </div>
          </div>

          <div className="slot-card__stats">
            <div><span>HP</span><strong>{fmtInt(computed.hp)}</strong></div>
            <div><span>ATK</span><strong>{fmtInt(computed.atk)}</strong></div>
            <div><span>Vel.</span><strong>{fmtNum(computed.speed, 2)}/s</strong></div>
            <div><span>Crítico</span><strong>{fmtNum(computed.crit, 1)}%</strong></div>
            <div><span>D. esp.</span><strong>{fmtNum(computed.special, 1)}%</strong></div>
            <div><span>DPS base</span><strong>{fmtInt(computed.dps)}</strong></div>
          </div>

          <div className="slot-card__section">
            <h4>OBJETOS</h4>
            {([0, 1] as const).map((gi) => (
              <GearSlotRow
                key={gi}
                slot={index}
                index={gi}
                hero={hero}
                gearState={hs.gear[gi]}
                onChange={(next) =>
                  onChange((prev) => {
                    const cur = prev.heroes[index];
                    const gear: [HeroBuildState['gear'][0], HeroBuildState['gear'][1]] = [{ ...cur.gear[0] }, { ...cur.gear[1] }];
                    gear[gi] = next;
                    return updateSlot(prev, index, { gear });
                  })
                }
                onOpenGear={() => setGearPicker(gi)}
                onClear={() => setGear(gi, null)}
              />
            ))}
          </div>

          <div className="slot-card__section">
            <h4>CREST</h4>
            <div className="crest-slot">
              {crest ? (
                <SpriteFrame
                  assetKey={`crest.${crest.id}`}
                  src={crest.sprite}
                  alt={crest.name}
                  variant="crest"
                  accent={rarityColor(crest.rarity)}
                  hideControls
                  className="sprite-frame--mini"
                />
              ) : (
                <div className="gear-slot__empty" aria-hidden="true">
                  ★
                </div>
              )}
              <div className="crest-slot__body">
                <label className="sr-only" htmlFor={`crest-${index}`}>
                  Crest del slot {index + 1}
                </label>
                <select
                  id={`crest-${index}`}
                  className="pixel-select"
                  value={hs.crestId || ''}
                  onChange={(e) => onChange((prev) => updateSlot(prev, index, { crestId: e.target.value || null }))}
                >
                  <option value="">Sin crest</option>
                  {CRESTS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {rarityLabel(c.rarity)}
                    </option>
                  ))}
                </select>
                {crest ? (
                  <p className="crest-slot__stats">
                    {crest.stats.map(([k, v]) => `${modLabel(k)} ${formatMod(k, v)}`).join(' · ')}{' '}
                    <button type="button" className="link-btn" onClick={() => onOpenCrest(crest.id)}>
                      ficha
                    </button>
                  </p>
                ) : (
                  <p className="crest-slot__stats text-muted">Sin crest: no se aplica ningún bonus de crest.</p>
                )}
              </div>
            </div>
          </div>

          {(activeMods.length > 0 || computed.crest || computed.teamUp) && (
            <div className="slot-card__mods">
              <h4>BONUS APLICADOS</h4>
              <ul className="mod-list">
                {computed.teamUp && (
                  <li>
                    <span className="mod-src mod-src--team">TEAM-UP</span> {computed.teamUp.name}
                  </li>
                )}
                {computed.crest && (
                  <li>
                    <span className="mod-src mod-src--crest">CREST</span> {computed.crest.name}
                  </li>
                )}
                {activeMods.map((k) => (
                  <li key={k}>
                    <span>{modLabel(k)}</span> <strong>{formatMod(k, computed.mods[k])}</strong>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {computed.warnings.length > 0 && (
            <p className="slot-card__warn" role="note">
              {computed.warnings.join(' ')}
            </p>
          )}
        </>
      )}

      <HeroPicker
        open={heroPicker}
        onClose={() => setHeroPicker(false)}
        onPick={(id) => setHero(id)}
        currentId={hs.heroId}
        title={`Elegir héroe para el slot ${index + 1}`}
      />
      <GearPicker
        open={gearPicker !== null}
        onClose={() => setGearPicker(null)}
        onPick={(id) => gearPicker !== null && setGear(gearPicker, id)}
        currentId={gearPicker !== null ? hs.gear[gearPicker].gearId : null}
        roleHint={hero?.role}
        title={`Elegir objeto ${gearPicker !== null ? gearPicker + 1 : ''} para ${hero?.name || `slot ${index + 1}`}`}
      />
    </article>
  );
}

export function CreadorView({ state, onChange, onOpenHero, onOpenCrest, notify }: CreadorViewProps) {
  const team = useMemo(() => computeTeam(state), [state]);
  const activeCount = team.active.length;

  const loadAccountTeam = () => {
    onChange(() => defaultBuilderState());
    notify('Equipo meta cargado: Sawtooth Warhound (Tanque), Leona carmesí (DPS), Diosa de la luz (Sanadora), Crimson Warhound (Ranged DPS) — todos nivel 80 con gear y crests optimizados.', 'success');
  };

  const clearTeam = () => {
    onChange(() => ({
      heroes: [0, 1, 2, 3].map(() => ({ heroId: null, level: MAX_LEVEL, gear: [{ gearId: null, plus: 0 }, { gearId: null, plus: 0 }] as HeroBuildState['gear'], crestId: null })),
    }));
    notify('Equipo vaciado. Elige héroes en cada slot.', 'info');
  };

  const roleMissing: string[] = [];
  if (!team.roleCounts.Tank) roleMissing.push('Tanque');
  if (!team.roleCounts.Support) roleMissing.push('Soporte');
  if (!team.roleCounts.DPS) roleMissing.push('DPS');

  return (
    <section className="view" aria-labelledby="creador-title">
      <div className="view-head">
        <div>
          <span className="eyebrow">SIMULADOR · 4 HÉROES · 2 OBJETOS + 1 CREST POR HÉROE</span>
          <h1 id="creador-title">CREADOR DE EQUIPO</h1>
          <p className="view-lead">
            Monta un equipo real de 4 héroes con sus objetos y crests. Las estadísticas se recalculan al instante con las
            tablas de niveles de Pixel Index/Game.Guide, las estadísticas de cada objeto y los bonus de team-up y crest.
            El equipo se guarda en este navegador y se usa para indicar qué héroes combinan contigo.
          </p>
        </div>
        <div className="view-head__stamp" aria-label="Poder estimado del equipo">
          <span>PODER ESTIMADO</span>
          <strong>{fmtInt(team.totals.power)}</strong>
          <small>{activeCount} team-up{activeCount === 1 ? '' : 's'} activo{activeCount === 1 ? '' : 's'}</small>
        </div>
      </div>

      <div className="builder-toolbar panel">
        <div className="builder-toolbar__stats">
          <div>
            <span>HP TOTAL</span>
            <strong>{fmtInt(team.totals.hp)}</strong>
          </div>
          <div>
            <span>ATK TOTAL</span>
            <strong>{fmtInt(team.totals.atk)}</strong>
          </div>
          <div>
            <span>DPS BASE TOTAL</span>
            <strong>{fmtInt(team.totals.dps)}</strong>
          </div>
          <div>
            <span>HÉROES</span>
            <strong>{team.heroes.filter((h) => h.hero).length}/4</strong>
          </div>
        </div>
        <div className="builder-toolbar__actions">
          <button type="button" className="btn btn--ghost btn--small" onClick={loadAccountTeam}>
            EQUIPO DE LA CUENTA
          </button>
          <button type="button" className="btn btn--ghost btn--small" onClick={clearTeam}>
            VACIAR EQUIPO
          </button>
        </div>
      </div>

      <div className="builder-grid">
        {team.heroes.map((computed, index) => (
          <SlotCard
            key={index}
            index={index}
            computed={computed}
            teamState={state}
            onChange={onChange}
            onOpenHero={onOpenHero}
            onOpenCrest={onOpenCrest}
            notify={notify}
          />
        ))}
      </div>

      <div className="builder-summary-grid">
        <div className="panel builder-results">
          <PanelTitle index="A" aside={<span className="panel-title__meta">Recalculado en tiempo real</span>}>
            ESTADÍSTICAS DEL EQUIPO
          </PanelTitle>
          <StatsTable rows={team.heroes} />
          <p className="builder-footnote">
            DPS base = daño por golpe × golpes × velocidad de ataque × factor crítico, sin contar habilidades ni
            resistencia enemiga. Poder = estimación propia (HP × 0,5 + ATK × 14 × (1 + velocidad) × factor crítico ×
            factor especial + defensa × 80 + esquiva × 40 + robo de vida × 60). No incluye vínculo de héroe ni bonos
            internos de pasivas.
          </p>
        </div>

        <div className="panel builder-synergy">
          <PanelTitle index="B" aside={<span className="panel-title__meta">{activeCount}/25 activos</span>}>
            COMBINACIONES
          </PanelTitle>
          {team.active.length === 0 ? (
            <p className="empty-state">Ningún team-up activo. Coloca a los dos (o tres) miembros de una combinación en el equipo.</p>
          ) : (
            <ul className="synergy-list">
              {team.active.map(({ teamUp, slots }) => (
                <li key={teamUp.id} className="synergy-item">
                  <div className="synergy-item__head">
                    <strong>{teamUp.name}</strong>
                    <span className="chip-active">[ACTIVO]</span>
                  </div>
                  <p className="synergy-item__members">
                    {teamUp.heroes.join(' + ')} · aplica a {slots.map((s) => `Slot ${s + 1}`).join(' y ')}
                  </p>
                  <p className="synergy-item__bonus">{teamUp.bonusText}</p>
                  <div className="chip-row">
                    {teamUp.heroes.map((n, i) => (
                      <span key={n} className="mini-chip" style={{ color: rarityText(teamUp.rarities[i] || 'Rare') }}>
                        {n}
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}

          {team.displaced.length > 0 && (
            <div className="synergy-note">
              <h4>COMBOS DESPLAZADOS</h4>
              <p>
                Un héroe solo puede tener un team-up activo: gana el de mayor bonus de ATK. Por eso no se aplican:{' '}
                {team.displaced.map((d) => `${d.teamUp.name} (lo desplaza ${d.blockedBy.join(', ')})`).join('; ')}.
              </p>
            </div>
          )}

          {team.potential.length > 0 && (
            <div className="synergy-note">
              <h4>CASI COMBOS</h4>
              <ul className="synergy-potential">
                {team.potential.slice(0, 6).map((p) => (
                  <li key={p.teamUp.id}>
                    <strong>{p.teamUp.name}</strong> ({p.teamUp.bonusText.split('.')[0]}): falta{' '}
                    {p.missing.map((m) => (
                      <button key={m.id} type="button" className="link-btn" onClick={() => onOpenHero(m.id)}>
                        {m.name}
                      </button>
                    ))}{' '}
                    para completarlo con {p.present.map((h) => h.name).join(' y ')}.
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="synergy-note">
            <h4>COBERTURA</h4>
            <p>
              Roles: {['DPS', 'Tank', 'Support'].map((r) => `${ROLE_ES[r]} ${team.roleCounts[r] || 0}`).join(' · ')}.
              {roleMissing.length > 0 ? ` Te falta: ${roleMissing.join(', ')}.` : ' Cobertura completa de roles.'}
            </p>
            <div className="coverage-bars">
              {Object.entries(team.elementCounts).map(([el, count]) => (
                <div key={el} className="coverage-bar">
                  <span style={{ color: ELEMENT_COLORS[el] }}>{ELEMENT_ES[el]}</span>
                  <ProgressBar value={count} max={4} color={ELEMENT_COLORS[el]} label={`${ELEMENT_ES[el]}: ${count} de 4`} />
                  <strong>{count}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <p className="view-footnote">
        Metodología: HP y ATK base salen de la tabla de niveles de Pixel Index (niveles 1/40/60/80) y se interpolan
        linealmente. Los objetos suman sus estadísticas según su rango mínimo–máximo (+0 a +10). Las crests y los
        team-ups aplican sus porcentajes; los topes son los del juego (velocidad, 60% crítico, 75% defensa, 40% esquiva,
        15% robo de vida, 40 de energía). La forma despierta cuenta como su forma base para los team-ups. Datos
        actualizados al 17 de diciembre de 2026.
      </p>
    </section>
  );
}
