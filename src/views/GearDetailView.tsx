import { useMemo } from 'react';
import { SpriteFrame } from '../components/SpriteFrame';
import { PanelTitle } from '../components/ui';
import { RarityBadge, RoleChip } from '../components/dbBits';
import {
  ELEMENT_ES,
  GEAR,
  HERO_BY_ID,
  HEROES,
  ROLE_ES,
  SOURCES,
  gearSourceKindLabel,
  rarityColor,
  rarityLabel,
  type GearItem,
} from '../data/db';
import { fmtInt, fmtNum } from '../lib/format';
import { gearStatValue, type BuilderState } from '../lib/teamEngine';

interface GearDetailViewProps {
  gear: GearItem;
  state: BuilderState;
  onOpenHero: (heroId: string) => void;
  onNavigate: (path: string) => void;
}

function heroNameOf(id: string): string {
  return HERO_BY_ID[id]?.name || id;
}

export function GearDetailView({ gear, state, onOpenHero, onNavigate }: GearDetailViewProps) {
  const color = rarityColor(gear.rarity);
  const obtain = gear.obtain;

  const storyMap = useMemo(() => {
    if (!obtain || obtain.kind !== 'story') return null;
    return SOURCES.maps.find((m) => m.id === obtain.mapId) || null;
  }, [obtain]);

  const mapStages = useMemo(() => {
    if (!obtain || obtain.kind !== 'story') return [];
    return SOURCES.stages.filter((s) => s.map === obtain.mapName);
  }, [obtain]);

  const raidSet = useMemo(() => {
    if (!obtain || obtain.kind !== 'raid' || !obtain.boss) return null;
    return SOURCES.raids.sets.find((s) => s.startsWith(`${obtain.boss}:`)) || null;
  }, [obtain]);

  const elementalBoss = useMemo(() => {
    if (!obtain || obtain.kind !== 'elemental' || !obtain.boss) return null;
    return SOURCES.elementalRush.bosses.find((b) => b.name.toLowerCase() === obtain.boss!.toLowerCase()) || null;
  }, [obtain]);

  const usedBy = useMemo(() => {
    const out: { slot: number; heroId: string | null; gearSlot: number; plus: number }[] = [];
    state.heroes.forEach((h, slot) => {
      h.gear.forEach((gs, gi) => {
        if (gs.gearId === gear.id) out.push({ slot, heroId: h.heroId, gearSlot: gi, plus: gs.plus });
      });
    });
    return out;
  }, [state, gear.id]);

  const compatibleHeroes = useMemo(
    () => HEROES.filter((h) => !h.isAwakened && h.role === gear.role && h.teamUps.length >= 0).length,
    [gear.role],
  );

  const otherGear = GEAR.filter((g) => g.id !== gear.id && g.obtain?.kind === 'story' && obtain?.kind === 'story' && g.obtain.mapId === obtain.mapId).length;

  return (
    <section className="view" aria-labelledby="gear-detail-title">
      <div className="back-row">
        <button
          type="button"
          className="back-link"
          onClick={() => onNavigate('gear')}
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
        >
          ← VOLVER A OBJETOS
        </button>
        <button type="button" className="btn btn--ghost btn--small" onClick={() => onNavigate('creador')}>
          ABRIR CREADOR
        </button>
      </div>

      <header className="detail-head detail-head--gear">
        <SpriteFrame
          assetKey={`gear.${gear.id}`}
          src={gear.sprite}
          alt={gear.name}
          variant="gear"
          accent={color}
          className="detail-sprite"
        />
        <div className="detail-info">
          <span className="eyebrow">
            OBJETO · {rarityLabel(gear.rarity).toUpperCase()} · {ROLE_ES[gear.role]?.toUpperCase()}
            {gear.tier ? ` · TIER ${gear.tier}` : ''}
          </span>
          <h1 id="gear-detail-title" className="detail-title">
            {gear.name}
          </h1>
          {gear.aliases.length > 0 && <p className="detail-alias">También conocido como: {gear.aliases.join(' · ')}</p>}
          <div className="badge-row">
            <RarityBadge rarity={gear.rarity} />
            <RoleChip role={gear.role} />
            {gear.tier && <span className="tier-chip">Tier {gear.tier}</span>}
            <span className="chip-muted">[{gearSourceKindLabel(obtain?.kind).toUpperCase()}]</span>
            {gear.set && <span className="chip-muted">Conjunto: {gear.set}</span>}
            {gear.trading && <span className="chip-muted">Intercambiable en la Casa de Subastas</span>}
            {usedBy.length > 0 && <span className="chip-active">[EQUIPADO EN TU EQUIPO]</span>}
          </div>
          <p className="detail-lead">
            {gear.stats.length > 0
              ? `Estadísticas publicadas: ${gear.stats
                  .map((s) => `${s.stat} ${fmtNum(s.min, 1)}${s.percent ? '%' : ''} a ${fmtNum(s.max, 1)}${s.percent ? '%' : ''}`)
                  .join(' · ')}.`
              : 'La wiki todavía no publica las estadísticas de esta pieza.'}
          </p>
          <div className="detail-actions">
            <a className="btn btn--ghost btn--small" href={gear.sourcePage} target="_blank" rel="noopener noreferrer">
              PÁGINA EN FANDOM
            </a>
            {obtain?.kind === 'none' || !obtain ? (
              <a
                className="btn btn--ghost btn--small"
                href="https://anime-pixel-legends.fandom.com/wiki/Auction_House"
                target="_blank"
                rel="noopener noreferrer"
              >
                CASA DE SUBASTAS (WIKI)
              </a>
            ) : null}
          </div>
        </div>
      </header>

      {gear.rarity === 'Mythic' && (
        <div className="callout callout--mythic">
          <strong>REGLA DE CUENTA · OBJETO MÍTICO</strong>
          <span>
            Los objetos Míticos de la cuenta no se fabrican en el Herrero: solo se consiguen por drop directo en su
            fuente o comprándolos en la Casa de Subastas.
          </span>
        </div>
      )}

      <div className="detail-grid detail-grid--wide-left">
        {/* Obtención */}
        <div className="panel detail-panel">
          <PanelTitle
            index="A"
            aside={<span className="panel-title__meta">{obtain?.label || 'Sin documentar en la wiki'}</span>}
          >
            CÓMO CONSEGUIRLO
          </PanelTitle>
          {gear.howToGet.length > 0 ? (
            <ol className="plan-steps plan-steps--gear">
              {gear.howToGet.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          ) : (
            <p className="muted-note">La wiki no documenta cómo se obtiene esta pieza.</p>
          )}

          {storyMap && (
            <div className="callout" style={{ marginTop: 12 }}>
              <strong>
                MAPA {storyMap.id} · {storyMap.name.toUpperCase()} (MUNDO {storyMap.world})
              </strong>
              <span>
                Enemigos del mapa: {ELEMENT_ES[storyMap.enemies] || storyMap.enemies} · Débil a:{' '}
                {ELEMENT_ES[storyMap.weakTo] || storyMap.weakTo} · Jefes: {storyMap.bosses.join(' y ')}.
              </span>
              {obtain?.material && <span>Material de fabricación en el Herrero: {obtain.material}.</span>}
              {otherGear > 0 && <span>Este mapa también suelta {otherGear} piezas de gear más.</span>}
            </div>
          )}

          {storyMap && mapStages.length > 0 && (
            <>
              <h3 className="section-sub">ETAPAS DEL MAPA ({mapStages.length})</h3>
              <div className="stage-list">
                {mapStages.map((s) => (
                  <div key={s.id} className={`stage-row${s.boss ? ' stage-row--boss' : ''}`}>
                    <span className="stage-row__id">{s.id}</span>
                    <span className="stage-row__name">{s.name}</span>
                    <span className="stage-row__meta">
                      Nv. {s.enemyLevel} · {fmtInt(s.teamPower)} poder · {fmtInt(s.firstClearGems)} gemas
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          {obtain?.kind === 'raid' && (
            <>
              {raidSet && (
                <div className="callout" style={{ marginTop: 12 }}>
                  <strong>CONJUNTO DEL ASALTO</strong>
                  <span>{raidSet}</span>
                </div>
              )}
              <h3 className="section-sub">TASAS DE BOTÍN DE ASALTO</h3>
              <div className="table-scroll" tabIndex={0} role="region" aria-label="Tasas de botín de asalto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Botín</th>
                      <th scope="col">Normal</th>
                      <th scope="col">Pesadilla</th>
                      <th scope="col">Abismo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SOURCES.raids.dropRates.map((r) => (
                      <tr key={r[0]}>
                        <th scope="row" style={{ color: '#f5f3fa' }}>
                          {r[0]}
                        </th>
                        <td>{r[1]}</td>
                        <td>{r[2]}</td>
                        <td>{r[3]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <h3 className="section-sub">DIFICULTADES Y RECOMPENSAS</h3>
              <div className="table-scroll" tabIndex={0} role="region" aria-label="Dificultades de asalto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Concepto</th>
                      <th scope="col">Normal</th>
                      <th scope="col">Pesadilla</th>
                      <th scope="col">Abismo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SOURCES.raids.difficulties.map((r) => (
                      <tr key={r[0]}>
                        <th scope="row" style={{ color: '#f5f3fa' }}>
                          {r[0]}
                        </th>
                        <td>{r[1]}</td>
                        <td>{r[2]}</td>
                        <td>{r[3]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {obtain?.kind === 'elemental' && elementalBoss && (
            <div className="callout" style={{ marginTop: 12 }}>
              <strong>
                ELEMENTAL RUSH · {elementalBoss.name.toUpperCase()} ({ELEMENT_ES[elementalBoss.element]})
              </strong>
              <span>Hay que llevar héroes del elemento {ELEMENT_ES[elementalBoss.bring]}. Nivel 121, ~350.000 de poder.</span>
              <span>Conjunto del jefe: {elementalBoss.set}.</span>
            </div>
          )}

          {obtain?.kind === 'elemental' && (
            <>
              <h3 className="section-sub">REGLAS DE ELEMENTAL RUSH</h3>
              <ul className="effect-list">
                {SOURCES.elementalRush.rules.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </>
          )}

          {obtain?.kind === 'worldboss' && (
            <>
              <h3 className="section-sub">REGLAS DEL WORLD BOSS</h3>
              <ul className="effect-list">
                {SOURCES.worldBoss.rules.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </>
          )}

          {obtain?.kind === 'guildboss' && (
            <>
              <h3 className="section-sub">REGLAS DEL GUILD BOSS</h3>
              <ul className="effect-list">
                {SOURCES.guildBoss.rules.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </>
          )}

          {obtain?.kind === 'secretboss' && (
            <>
              <h3 className="section-sub">REGLAS DEL JEFE SECRETO</h3>
              <ul className="effect-list">
                {SOURCES.secretBoss.rules.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </>
          )}

          {(!obtain || obtain.kind === 'none') && (
            <div className="callout callout--warn" style={{ marginTop: 12 }}>
              <strong>FUENTE NO DOCUMENTADA EN LA WIKI</strong>
              <span>
                Esta pieza no tiene infobox de obtención en Fandom. Según las notas de las actualizaciones 2 y 2.1, las
                piezas Limited proceden de banners o eventos limitados y las Secret de botín Secreto de asalto, pero la
                wiki aún no indica la fuente exacta. No se inventa ninguna ubicación: consulta la Casa de Subastas o el
                registro de parches.
              </span>
            </div>
          )}

          {obtain?.raw && (
            <details className="plan-original">
              <summary>TEXTO ORIGINAL DE LA WIKI (INGLÉS)</summary>
              <p>{obtain.raw}</p>
            </details>
          )}
          <p className="muted-note" style={{ marginTop: 10 }}>
            Fuentes: <a href={gear.sourcePage} target="_blank" rel="noopener noreferrer">página del objeto en Fandom</a> y
            guías de <a href="https://anime-pixel-legends.fandom.com/wiki/Story" target="_blank" rel="noopener noreferrer">Historia</a>,{' '}
            <a href="https://anime-pixel-legends.fandom.com/wiki/Raids" target="_blank" rel="noopener noreferrer">Asaltos</a> y{' '}
            <a href="https://anime-pixel-legends.fandom.com/wiki/Elemental_Rush" target="_blank" rel="noopener noreferrer">Elemental Rush</a>.
          </p>
        </div>

        {/* Estadísticas + habilidades + quién lo lleva */}
        <div className="detail-panel" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="panel">
            <PanelTitle index="B" aside={<span className="panel-title__meta">Rango de tirada +0 a +10</span>}>
              ESTADÍSTICAS
            </PanelTitle>
            {gear.stats.length === 0 ? (
              <p className="muted-note">La wiki no publica estadísticas de esta pieza.</p>
            ) : (
              <>
                <div className="table-scroll" tabIndex={0} role="region" aria-label="Estadísticas del objeto por mejora">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th scope="col">Estadística</th>
                        <th scope="col">+0</th>
                        <th scope="col">+5</th>
                        <th scope="col">+10</th>
                      </tr>
                    </thead>
                    <tbody>
                      {gear.stats.map((s, i) => (
                        <tr key={i}>
                          <th scope="row" style={{ color: '#f5f3fa' }}>
                            {s.stat}
                          </th>
                          <td>{fmtNum(gearStatValue(s, 0), 1)}{s.percent ? '%' : ''}</td>
                          <td>{fmtNum(gearStatValue(s, 5), 1)}{s.percent ? '%' : ''}</td>
                          <td className="stat-strong">{fmtNum(gearStatValue(s, 10), 1)}{s.percent ? '%' : ''}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="muted-note" style={{ marginTop: 10 }}>
                  La wiki publica el rango mínimo–máximo de cada estadística; el creador interpola linealmente entre +0 y
                  +10. {gear.statsEstimatedFromPI && 'Estos valores proceden de Pixel Index, no del infobox de Fandom. '}
                  {gear.statsRaw && (
                    <>
                      Texto original: <em>{gear.statsRaw}</em>.
                    </>
                  )}
                </p>
              </>
            )}
            {gear.set && (
              <p className="muted-note" style={{ marginTop: 8 }}>
                Conjunto: <strong style={{ color: '#e6e1f5' }}>{gear.set}</strong>.
              </p>
            )}
          </div>

          <div className="panel">
            <PanelTitle index="C" aside={<span className="panel-title__meta">Texto original (inglés)</span>}>
              HABILIDADES
            </PanelTitle>
            {gear.abilities.length === 0 ? (
              <p className="muted-note">La wiki no documenta habilidades para esta pieza.</p>
            ) : (
              <div className="ability-list">
                {gear.abilities.map((ab, i) => (
                  <div key={i} className="ability-item">
                    <h4>
                      <span>{i === 0 ? 'PASIVA' : 'ESPECIAL'}</span>
                      {ab.name || 'Habilidad'}
                    </h4>
                    <p>{ab.text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="panel">
            <PanelTitle index="D">¿QUIÉN LO LLEVA EN TU EQUIPO?</PanelTitle>
            {usedBy.length === 0 ? (
              <p className="muted-note">
                Ningún héroe de tu equipo lleva este objeto. {HEROES.length} héroes del catálogo y {compatibleHeroes}{' '}
                héroes base son de rol {ROLE_ES[gear.role]}, el rol natural de este objeto.
              </p>
            ) : (
              <ul className="effect-list">
                {usedBy.map((u) => (
                  <li key={`${u.slot}-${u.gearSlot}`}>
                    Slot {u.slot + 1} ·{' '}
                    {u.heroId ? (
                      <button type="button" className="link-btn" onClick={() => onOpenHero(u.heroId!)}>
                        {heroNameOf(u.heroId)}
                      </button>
                    ) : (
                      'vacío'
                    )}{' '}
                    · objeto {u.gearSlot + 1} · mejora +{u.plus}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
