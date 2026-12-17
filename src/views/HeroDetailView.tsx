import { useMemo } from 'react';
import { SpriteFrame } from '../components/SpriteFrame';
import { PanelTitle } from '../components/ui';
import { ElemChip, RarityBadge, RoleChip, COMBINE_TAG, COMBINE_COLOR, combineSummary } from '../components/dbBits';
import {
  CREST_BY_ID,
  ELEMENT_COLORS,
  GEAR_BY_ID,
  HERO_BY_ID,
  HEROES,
  ROLE_ES,
  TEAM_UPS,
  formatMod,
  heroFormName,
  modLabel,
  rarityColor,
  rarityLabel,
  rarityText,
  type Hero,
  type StatModKey,
} from '../data/db';
import { heroObtainPlan } from '../data/db/obtain';
import { fmtInt, fmtNum } from '../lib/format';
import {
  AWAKENED_MIN_LEVEL,
  MAX_LEVEL,
  baseAtLevel,
  checkCombine,
  findHeroSlot,
  type BuilderState,
} from '../lib/teamEngine';

interface HeroDetailViewProps {
  hero: Hero;
  state: BuilderState;
  onOpenHero: (heroId: string) => void;
  onAddHero: (heroId: string) => void;
  onRemoveHero: (heroId: string) => void;
  onOpenGear: (gearId: string) => void;
  onOpenCrest: (crestId: string) => void;
  onNavigate: (path: string) => void;
}

function memberName(slug: string): string {
  return HEROES.find((h) => h.id === slug && !h.isAwakened)?.name || slug;
}

export function HeroDetailView({
  hero,
  state,
  onOpenHero,
  onAddHero,
  onRemoveHero,
  onOpenGear,
  onOpenCrest,
  onNavigate,
}: HeroDetailViewProps) {
  const check = useMemo(() => checkCombine(hero, state), [hero, state]);
  const slot = findHeroSlot(state, hero);
  const exactInSlot = slot !== -1 && state.heroes[slot].heroId === hero.id;
  const plan = useMemo(() => heroObtainPlan(hero), [hero]);
  const color = rarityColor(hero.rarity);

  const baseForm = hero.isAwakened ? HERO_BY_ID[hero.baseSlug] || null : hero;
  const awakenedForm = hero.isAwakened ? null : hero.awakenedSlug ? HERO_BY_ID[hero.awakenedSlug] || null : null;

  const heroTeamUps = useMemo(() => TEAM_UPS.filter((tu) => hero.teamUps.includes(tu.id)), [hero]);

  // Niveles a mostrar: 1/20/40/60/80 en formas base; 60/70/80 en despiertas.
  const levelRows = useMemo(() => {
    const minLevel = hero.isAwakened ? AWAKENED_MIN_LEVEL : 1;
    const wanted = hero.isAwakened ? [60, 70, 80] : [1, 20, 40, 60, 80];
    const table = hero.stats.levels || [];
    const dpsAt = (lv: number) => {
      const row = table.find((r) => r[0] === lv);
      return row && typeof row[3] === 'number' ? fmtInt(row[3]) : '—';
    };
    return wanted
      .filter((lv) => lv >= minLevel)
      .map((lv) => {
        const base = baseAtLevel(hero, lv);
        const exact = table.some((r) => r[0] === lv);
        return {
          level: lv,
          hp: base.hp,
          atk: base.atk,
          speed: base.speed,
          dps: dpsAt(lv),
          exact,
        };
      });
  }, [hero]);

  const originalRows = hero.stats.levels || [];
  const caps = hero.stats.caps;

  // Equipo actual que lleva la forma base del héroe (para sugerencias de gear/crest)
  const slotBuild = slot !== -1 ? state.heroes[slot] : null;

  const combat = hero.combat;

  return (
    <section className="view" aria-labelledby="hero-detail-title">
      <div className="back-row">
        <button type="button" className="back-link" onClick={() => onNavigate('heroes')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
          ← VOLVER A HÉROES
        </button>
        <button type="button" className="btn btn--ghost btn--small" onClick={() => onNavigate('creador')}>
          ABRIR CREADOR
        </button>
      </div>

      <header className="detail-head">
        <SpriteFrame
          assetKey={`hero.${hero.id}`}
          src={hero.sprite}
          alt={heroFormName(hero)}
          variant="hero"
          accent={color}
          className="detail-sprite"
        />
        <div className="detail-info">
          <span className="eyebrow">
            HÉROE · {rarityLabel(hero.rarity).toUpperCase()} · {ROLE_ES[hero.role]?.toUpperCase()}
            {hero.isAwakened ? ' · FORMA DESPIERTA' : ''}
          </span>
          <h1 id="hero-detail-title" className="detail-title">
            {hero.name}
          </h1>
          {hero.aliases.length > 0 && (
            <p className="detail-alias">También conocido como: {hero.aliases.join(' · ')}</p>
          )}
          {hero.intro && <p className="detail-lead">{hero.intro}</p>}

          <div className="badge-row">
            <RarityBadge rarity={hero.rarity} />
            <ElemChip element={hero.element} />
            <RoleChip role={hero.role} />
            {hero.isAwakened && <span className="chip-active">[AWK]</span>}
            {hero.devTier && /^[SABCD]$/.test(hero.devTier) && <span className="tier-chip">Tier del desarrollador: {hero.devTier}</span>}
            {hero.stats.estimated && <span className="chip-warn">[ESTIMADO]</span>}
            {hero.stars != null && <span className="chip-muted">{hero.stars} estrellas</span>}
          </div>

          <div className="detail-actions">
            {exactInSlot ? (
              <button type="button" className="btn btn--ghost btn--small" onClick={() => onRemoveHero(hero.id)}>
                QUITAR DEL EQUIPO
              </button>
            ) : (
              <button type="button" className="btn btn--primary btn--small" onClick={() => onAddHero(hero.id)}>
                {check.inTeam ? 'CAMBIAR A ESTA FORMA EN EL EQUIPO' : check.hasEmptySlot ? 'AÑADIR AL EQUIPO' : 'REEMPLAZAR SLOT 4'}
              </button>
            )}
            {slot !== -1 && (
              <span className="chip-muted">Ocupa el slot {slot + 1} como {slotBuild?.heroId ? heroFormName(HERO_BY_ID[slotBuild.heroId]) : ''}</span>
            )}
            {awakenedForm && (
              <button type="button" className="btn btn--ghost btn--small" onClick={() => onOpenHero(awakenedForm.id)}>
                VER FORMA DESPIERTA [AWK]
              </button>
            )}
            {hero.isAwakened && baseForm && (
              <button type="button" className="btn btn--ghost btn--small" onClick={() => onOpenHero(baseForm.id)}>
                VER FORMA BASE: {baseForm.name.toUpperCase()}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Combinación con el equipo guardado */}
      <div className="panel" style={{ borderLeft: `4px solid ${COMBINE_COLOR[check.status]}` }}>
        <PanelTitle
          index="A"
          aside={
            <span className="combo-verdict" style={{ color: COMBINE_COLOR[check.status], borderColor: COMBINE_COLOR[check.status] }}>
              [{COMBINE_TAG[check.status]}]
            </span>
          }
        >
          ¿COMBINA CON TU EQUIPO?
        </PanelTitle>
        <p className="combo-text" style={{ color: COMBINE_COLOR[check.status], marginBottom: 10 }}>
          {combineSummary(check)}
        </p>
        {heroTeamUps.length === 0 ? (
          <p className="muted-note">
            {hero.baseName} no participa en ningún team-up publicado: no recibe bonus de combinación con nadie.
          </p>
        ) : (
          <div className="tu-list">
            {check.opportunities.map((op) => {
              const tu = op.teamUp;
              const stateClass = op.activeNow ? 'tu-item--active' : op.ready ? 'tu-item--ready' : op.present.length > 0 ? 'tu-item--partial' : '';
              return (
                <article key={tu.id} className={`tu-item ${stateClass}`.trim()}>
                  <div className="tu-item__head">
                    <strong>{tu.name}</strong>
                    {op.activeNow ? (
                      <span className="chip-active">[ACTIVO EN TU EQUIPO]</span>
                    ) : op.ready ? (
                      <span className="chip-done">[LISTO AL AÑADIRLO]</span>
                    ) : op.present.length > 0 ? (
                      <span className="chip-warn">[FALTA {op.missing.join(' + ').toUpperCase()}]</span>
                    ) : (
                      <span className="chip-muted">[SIN COMPAÑEROS EN TU EQUIPO]</span>
                    )}
                  </div>
                  <div className="tu-item__members">
                    <span className="member-chip member-chip--self">{hero.baseName} (tú)</span>
                    {tu.heroSlugs
                      .filter((s) => s !== hero.baseSlug)
                      .map((s) => {
                        const slugName = memberName(s);
                        const isPresent = op.present.includes(slugName);
                        return (
                          <button
                            key={s}
                            type="button"
                            className={`member-chip${isPresent ? ' member-chip--in' : ''}`}
                            onClick={() => {
                              const target = HEROES.find((h) => h.id === s);
                              if (target) onOpenHero(target.id);
                            }}
                            style={{ cursor: 'pointer' }}
                            title={`Abrir ficha de ${slugName}`}
                          >
                            {slugName} {isPresent ? '[EN TU EQUIPO]' : '[FALTA]'}
                          </button>
                        );
                      })}
                  </div>
                  <p className="tu-item__bonus">{tu.bonusText}</p>
                  {tu.effect && <p className="tu-item__effect">Efecto: {tu.effect}</p>}
                  <div className="badge-row">
                    {(Object.keys(tu.mods) as StatModKey[])
                      .filter((k) => tu.mods[k] > 0)
                      .map((k) => (
                        <span key={k} className="chip-muted">
                          {modLabel(k)} {formatMod(k, tu.mods[k])}
                        </span>
                      ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}
        <p className="muted-note" style={{ marginTop: 10 }}>
          Regla: el equipo tiene 4 plazas. Un team-up se activa cuando todos sus miembros están en el equipo, y cada
          héroe solo puede tener un team-up activo a la vez: gana el de mayor bonus de ATK. La forma despierta cuenta
          igual que la forma base.
        </p>
      </div>

      <div className="detail-grid detail-grid--wide-left">
        {/* Obtención */}
        <div className="panel detail-panel">
          <PanelTitle index="B" aside={<span className="panel-title__meta">{plan.summary}</span>}>
            CÓMO CONSEGUIRLO
          </PanelTitle>
          <ol className="plan-steps">
            {plan.steps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
          {hero.obtainType === 'Limited banner' && (
            <div className="callout callout--warn" style={{ marginTop: 10 }}>
              <strong>BANNER LIMITADO</strong>
              <span>{hero.obtainRaw}</span>
            </div>
          )}
          {plan.chancePerPull && (
            <p className="muted-note" style={{ marginTop: 10 }}>
              Probabilidad publicada por tirada: <strong>{plan.chancePerPull}</strong>.
            </p>
          )}
          <details className="plan-original">
            <summary>TEXTO ORIGINAL DE LA WIKI (INGLÉS)</summary>
            <p>{plan.original || 'La wiki no incluye texto de obtención.'}</p>
          </details>
          <p className="muted-note" style={{ marginTop: 10 }}>
            Fuente: <a href={hero.sourcePage} target="_blank" rel="noopener noreferrer">página del héroe en Fandom</a>.
            Datos de niveles y habilidades: Pixel Index / Game.Guide.
          </p>
        </div>

        {/* Datos clave */}
        <div className="panel detail-panel">
          <PanelTitle index="C">DATOS CLAVE</PanelTitle>
          <dl className="kv-list">
            <div className="kv">
              <dt>Rareza</dt>
              <dd style={{ color: rarityText(hero.rarity) }}>{rarityLabel(hero.rarity)}</dd>
            </div>
            <div className="kv">
              <dt>Rol</dt>
              <dd>{ROLE_ES[hero.role]}</dd>
            </div>
            <div className="kv">
              <dt>Elemento</dt>
              <dd style={{ color: ELEMENT_COLORS[hero.element] }}>{hero.element}</dd>
            </div>
            <div className="kv">
              <dt>Tier del desarrollador</dt>
              <dd>{hero.devTier && /^[SABCD]$/.test(hero.devTier) ? `Tier ${hero.devTier}` : 'No publicado para esta forma'}</dd>
            </div>
            <div className="kv">
              <dt>Obtención</dt>
              <dd>{hero.obtainRaw || '—'}</dd>
            </div>
            {hero.banner && (
              <div className="kv">
                <dt>Banner</dt>
                <dd>{hero.banner}</dd>
              </div>
            )}
            {hero.added && (
              <div className="kv">
                <dt>Añadido</dt>
                <dd>{hero.added}</dd>
              </div>
            )}
            <div className="kv">
              <dt>Forma base</dt>
              <dd>
                {hero.isAwakened && baseForm ? (
                  <button type="button" className="link-btn" onClick={() => onOpenHero(baseForm.id)}>
                    {baseForm.name}
                  </button>
                ) : (
                  hero.name
                )}
              </dd>
            </div>
            {!hero.isAwakened && (
              <div className="kv">
                <dt>Forma despierta</dt>
                <dd>
                  {awakenedForm ? (
                    <button type="button" className="link-btn" onClick={() => onOpenHero(awakenedForm.id)}>
                      {awakenedForm.name} [AWK]
                    </button>
                  ) : (
                    'Sin forma despierta publicada'
                  )}
                  {hero.awakening?.cost && (
                    <>
                      {' '}
                      <span className="muted-note">· coste: {hero.awakening.cost}</span>
                    </>
                  )}
                </dd>
              </div>
            )}
            <div className="kv">
              <dt>Team-ups</dt>
              <dd>{hero.teamUps.length === 0 ? 'Ninguno' : hero.teamUps.map((id) => TEAM_UPS.find((t) => t.id === id)?.name || id).join(' · ')}</dd>
            </div>
            {hero.traits.length > 0 && (
              <div className="kv">
                <dt>Rasgos</dt>
                <dd>{hero.traits.join(' · ')}</dd>
              </div>
            )}
          </dl>
          {slotBuild && slotBuild.heroId && HERO_BY_ID[slotBuild.heroId]?.baseSlug === hero.baseSlug && (
            <>
              <h3 className="section-sub">EQUIPADO EN TU SLOT {slot + 1}</h3>
              <dl className="kv-list">
                {[0, 1].map((gi) => {
                  const gs = slotBuild.gear[gi];
                  const g = gs.gearId ? GEAR_BY_ID[gs.gearId] : null;
                  return (
                    <div className="kv" key={gi}>
                      <dt>Objeto {gi + 1}</dt>
                      <dd>
                        {g ? (
                          <>
                            <button type="button" className="link-btn" onClick={() => onOpenGear(g.id)}>
                              {g.name}
                            </button>{' '}
                            +{gs.plus}
                          </>
                        ) : (
                          'Vacío'
                        )}
                      </dd>
                    </div>
                  );
                })}
                <div className="kv">
                  <dt>Crest</dt>
                  <dd>
                    {slotBuild.crestId && CREST_BY_ID[slotBuild.crestId] ? (
                      <button type="button" className="link-btn" onClick={() => onOpenCrest(slotBuild.crestId!)}>
                        {CREST_BY_ID[slotBuild.crestId].name}
                      </button>
                    ) : (
                      'Sin crest'
                    )}
                  </dd>
                </div>
              </dl>
            </>
          )}
        </div>
      </div>

      {/* Estadísticas */}
      <div className="detail-grid">
        <div className="panel detail-panel">
          <PanelTitle index="D" aside={<span className="panel-title__meta">Sin gear ni crest</span>}>
            ESTADÍSTICAS POR NIVEL
          </PanelTitle>
          <div className="table-scroll" tabIndex={0} role="region" aria-label="Estadísticas por nivel">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Nivel</th>
                  <th scope="col">HP</th>
                  <th scope="col">ATK</th>
                  <th scope="col">Vel. ataque</th>
                  <th scope="col">DPS</th>
                </tr>
              </thead>
              <tbody>
                {levelRows.map((r) => (
                  <tr key={r.level}>
                    <th scope="row" style={{ color: '#f5f3fa' }}>
                      Nv. {r.level}
                    </th>
                    <td>{fmtInt(r.hp)}</td>
                    <td>{fmtInt(r.atk)}</td>
                    <td>{fmtNum(r.speed, 2)}/s</td>
                    <td>{r.dps}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted-note" style={{ marginTop: 10 }}>
            HP y ATK se interpolan linealmente entre los puntos publicados en Pixel Index (niveles 1, 40, 60 y 80); los
            niveles intermedios son una estimación. El DPS solo se muestra en los niveles con dato original. Las formas
            despiertas parten del nivel {AWAKENED_MIN_LEVEL} y el máximo es {MAX_LEVEL}.
            {hero.stats.estimated && ' Esta forma usa estadísticas estimadas porque Pixel Index no publica su tabla de niveles.'}
          </p>
          {originalRows.length > 0 && (
            <details className="plan-original">
              <summary>TABLA ORIGINAL DE PIXEL INDEX</summary>
              <div className="table-scroll" style={{ marginTop: 8 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Nivel</th>
                      <th scope="col">HP</th>
                      <th scope="col">ATK</th>
                      <th scope="col">DPS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {originalRows.map((r) => (
                      <tr key={r[0]}>
                        <td>{r[0]}</td>
                        <td>{fmtInt(r[1])}</td>
                        <td>{fmtInt(r[2])}</td>
                        <td>{typeof r[3] === 'number' ? fmtInt(r[3]) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
        </div>

        <div className="panel detail-panel">
          <PanelTitle index="E" aside={<span className="panel-title__meta">Base del héroe</span>}>
            TOPES Y ESTADÍSTICAS INNATAS
          </PanelTitle>
          <div className="table-scroll" tabIndex={0} role="region" aria-label="Topes y estadísticas innatas">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Estadística</th>
                  <th scope="col">Innata</th>
                  <th scope="col">Tope</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row" style={{ color: '#f5f3fa' }}>Prob. crítico</th>
                  <td>{fmtNum(caps.crit, 1)}%</td>
                  <td>{fmtNum(caps.critCap, 1)}%</td>
                </tr>
                <tr>
                  <th scope="row" style={{ color: '#f5f3fa' }}>Energía</th>
                  <td>{fmtNum(caps.energy, 1)}</td>
                  <td>{fmtNum(caps.energyCap, 1)}</td>
                </tr>
                <tr>
                  <th scope="row" style={{ color: '#f5f3fa' }}>Vel. de ataque</th>
                  <td>{fmtNum(hero.stats.speed ?? 0, 2)}/s</td>
                  <td>{fmtNum(caps.speedCap, 2)}/s</td>
                </tr>
                <tr>
                  <th scope="row" style={{ color: '#f5f3fa' }}>Robo de vida</th>
                  <td>{fmtNum(caps.lifesteal, 1)}%</td>
                  <td>{fmtNum(caps.lifestealCap, 1)}%</td>
                </tr>
                <tr>
                  <th scope="row" style={{ color: '#f5f3fa' }}>Defensa</th>
                  <td>{fmtNum(caps.defense, 1)}%</td>
                  <td>{fmtNum(caps.defenseCap, 1)}%</td>
                </tr>
                <tr>
                  <th scope="row" style={{ color: '#f5f3fa' }}>Esquiva</th>
                  <td>{fmtNum(caps.dodge, 1)}%</td>
                  <td>{fmtNum(caps.dodgeCap, 1)}%</td>
                </tr>
                <tr>
                  <th scope="row" style={{ color: '#f5f3fa' }}>Multiplicador especial</th>
                  <td>{fmtNum(caps.specialMultiplier * 100, 0)}%</td>
                  <td>—</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="muted-note" style={{ marginTop: 10 }}>
            Estadísticas de combate por defecto de la forma en Pixel Index. Las crests, los team-ups, algunos objetos y
            ciertas pasivas pueden añadir porcentajes por encima de la base; el creador aplica los topes del juego.
          </p>
        </div>
      </div>

      {/* Habilidades y combate */}
      <div className="panel detail-panel">
        <PanelTitle
          index="F"
          aside={<span className="panel-title__meta">Texto original (inglés) de Pixel Index</span>}
        >
          HABILIDADES Y COMBATE
        </PanelTitle>
        {!combat ? (
          <p className="muted-note">Pixel Index no publica el bloque de combate de esta forma.</p>
        ) : (
          <>
            <div className="ability-list">
              {combat.attack && (
                <div className="ability-item">
                  <h4>
                    <span>ATAQUE BÁSICO</span>
                    {combat.attack}
                  </h4>
                  <p>
                    {combat.attackRatio != null ? `${combat.attackRatio}% ATK` : 'Daño según ATK'}
                    {combat.interval != null ? ` cada ${fmtNum(combat.interval, 2)} s` : ''}
                    {combat.hits != null && combat.hits > 1 ? ` · ${combat.hits} golpes` : ''}
                    {combat.target ? ` · objetivo: ${combat.target}` : ''}.
                    {combat.onHit ? ` ${combat.onHit}` : ''}
                  </p>
                </div>
              )}
              {(combat.special || combat.specialPower != null) && (
                <div className="ability-item">
                  <h4>
                    <span>ESPECIAL</span>
                    {combat.special || 'Especial'}
                    {combat.specialPower != null ? ` · ${combat.specialPower}% ATK` : ''}
                  </h4>
                  {combat.target && <p>Objetivo: {combat.target}.</p>}
                  {combat.bonus && <p>{combat.bonus}</p>}
                </div>
              )}
              {(combat.passive || combat.effects.length > 0) && (
                <div className="ability-item">
                  <h4>
                    <span>PASIVA / EFECTOS</span>
                    {combat.passive || 'Pasiva'}
                  </h4>
                  {combat.effects.length > 0 && (
                    <ul className="effect-list">
                      {combat.effects.map((eff, i) => (
                        <li key={i}>{eff}</li>
                      ))}
                    </ul>
                  )}
                  {combat.note && <p style={{ marginTop: 6 }}>{combat.note}</p>}
                </div>
              )}
            </div>
            {hero.statsSkills.length > 0 && (
              <>
                <h3 className="section-sub">RESUMEN ORIGINAL DE LA WIKI (INGLÉS)</h3>
                <div className="ability-list">
                  {hero.statsSkills.map((line, i) => (
                    <div key={i} className="ability-item ability-item--en">
                      <p>{line}</p>
                    </div>
                  ))}
                </div>
              </>
            )}
            <p className="muted-note" style={{ marginTop: 10 }}>
              Los nombres de ataques, pasivas y efectos se muestran en su idioma original porque el juego no ofrece
              traducción oficial al español; así puedes localizarlos en la interfaz del juego.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
