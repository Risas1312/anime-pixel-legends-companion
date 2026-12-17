import { useMemo } from 'react';
import { PanelTitle } from '../components/ui';
import { HERO_BY_ID, HEROES, TEAM_UPS, formatMod, modLabel, rarityText, type StatModKey, type TeamUp } from '../data/db';
import type { BuilderState } from '../lib/teamEngine';

interface CombosViewProps {
  state: BuilderState;
  onOpenHero: (heroId: string) => void;
  onCompleteCombo: (teamUpId: string) => void;
}

type ComboState = 'active' | 'displaced' | 'partial' | 'none';

function memberHero(slug: string) {
  return HEROES.find((h) => h.id === slug && !h.isAwakened) || null;
}

export function CombosView({ state, onOpenHero, onCompleteCombo }: CombosViewProps) {
  const identities = useMemo(
    () => state.heroes.map((h) => (h.heroId ? HERO_BY_ID[h.heroId]?.baseSlug || null : null)),
    [state],
  );

  const sorted = useMemo(
    () =>
      [...TEAM_UPS].sort(
        (a, b) =>
          b.mods.atkPct - a.mods.atkPct ||
          b.mods.specialDmgPct - a.mods.specialDmgPct ||
          b.heroes.length - a.heroes.length ||
          a.name.localeCompare(b.name),
      ),
    [],
  );

  // Estado de cada team-up respecto al equipo guardado.
  const statusById = useMemo(() => {
    const map = new Map<string, { status: ComboState; present: string[]; missing: string[]; slots: number[]; blockedBy: string[] }>();
    // Misma regla que el motor: los activos se asignan por mayor bonus de ATK.
    const assigned = new Set<number>();
    const activeSlots = new Map<string, number[]>();
    const displacedBy = new Map<string, string[]>();
    const candidates = [...TEAM_UPS]
      .map((tu) => {
        const slots: number[] = [];
        let ok = true;
        for (const s of tu.heroSlugs) {
          const idx = identities.indexOf(s);
          if (idx === -1) {
            ok = false;
            break;
          }
          slots.push(idx);
        }
        return { tu, slots, ok };
      })
      .filter((c) => c.ok)
      .sort(
        (a, b) =>
          b.tu.mods.atkPct - a.tu.mods.atkPct ||
          b.tu.mods.specialDmgPct - a.tu.mods.specialDmgPct ||
          a.tu.name.localeCompare(b.tu.name),
      );
    const activeNameBySlot = new Map<number, string>();
    for (const c of candidates) {
      if (c.slots.some((s) => assigned.has(s))) {
        const blockers = [...new Set(c.slots.filter((s) => assigned.has(s)).map((s) => activeNameBySlot.get(s) || '').filter(Boolean))];
        displacedBy.set(c.tu.id, blockers);
        continue;
      }
      c.slots.forEach((s) => {
        assigned.add(s);
        activeNameBySlot.set(s, c.tu.name);
      });
      activeSlots.set(c.tu.id, c.slots);
    }
    for (const tu of TEAM_UPS) {
      const slots = tu.heroSlugs.map((s) => identities.indexOf(s));
      const present = tu.heroSlugs.filter((s) => identities.includes(s));
      const missing = tu.heroSlugs.filter((s) => !identities.includes(s));
      let status: ComboState = 'none';
      if (activeSlots.has(tu.id)) status = 'active';
      else if (displacedBy.has(tu.id)) status = 'displaced';
      else if (present.length > 0) status = 'partial';
      map.set(tu.id, {
        status,
        present,
        missing,
        slots: slots.filter((i) => i >= 0),
        blockedBy: displacedBy.get(tu.id) || [],
      });
    }
    return map;
  }, [identities]);

  const counts = useMemo(() => {
    const c = { active: 0, displaced: 0, partial: 0, none: 0 };
    for (const s of statusById.values()) c[s.status]++;
    return c;
  }, [statusById]);

  return (
    <section className="view" aria-labelledby="combos-title">
      <div className="view-head">
        <div>
          <span className="eyebrow">LAS 25 COMBINACIONES (TEAM-UPS) DEL JUEGO</span>
          <h1 id="combos-title">COMBINACIONES</h1>
          <p className="view-lead">
            Todos los team-ups publicados, ordenados de mayor a menor bonus de ATK, con sus miembros y el estado frente a
            tu equipo guardado: activo, desplazado por otro combo, incompleto o sin miembros dentro.
          </p>
        </div>
        <div className="view-head__stamp" aria-label="Team-ups activos en el equipo actual">
          <span>ACTIVOS EN TU EQUIPO</span>
          <strong>{counts.active}</strong>
          <small>{counts.displaced} desplazados · {counts.partial} incompletos</small>
        </div>
      </div>

      <div className="panel">
        <PanelTitle index="A" aside={<span className="panel-title__meta">Reglas oficiales de team-ups</span>}>
          CÓMO FUNCIONAN
        </PanelTitle>
        <ul className="effect-list">
          <li>Un team-up da un bonus a cada héroe que forma parte de él cuando todos sus miembros están en el mismo equipo.</li>
          <li>La mayoría son parejas; hay combinaciones de tres héroes.</li>
          <li>El bonus es el mismo tanto si los héroes están despertados como si no (Actualización 2.1).</li>
          <li>El bonus solo se aplica a los héroes del team-up, no al resto del equipo.</li>
          <li>Un héroe puede pertenecer a varios team-ups, pero en un equipo solo cuenta uno a la vez: gana el de mayor bonus de ATK.</li>
        </ul>
      </div>

      <div className="combo-list">
        {sorted.map((tu: TeamUp) => {
          const st = statusById.get(tu.id) || { status: 'none' as ComboState, present: [], missing: [], slots: [], blockedBy: [] };
          const statusLabel =
            st.status === 'active' ? '[ACTIVO]' : st.status === 'displaced' ? '[DESPLAZADO]' : st.status === 'partial' ? '[INCOMPLETO]' : '[SIN MIEMBROS]';
          const missingNames = st.missing.map((s) => memberHero(s)?.name || s);
          return (
            <article key={tu.id} className={`combo-card combo-card--${st.status}`}>
              <div className="combo-card__main">
                <div className="combo-card__head">
                  <h2 className="combo-card__name">{tu.name}</h2>
                  <span
                    className={
                      st.status === 'active'
                        ? 'chip-active'
                        : st.status === 'displaced'
                          ? 'chip-warn'
                          : st.status === 'partial'
                            ? 'chip-outrole'
                            : 'chip-muted'
                    }
                  >
                    {statusLabel}
                  </span>
                </div>
                <div className="combo-card__members">
                  {tu.heroSlugs.map((slug, i) => {
                    const m = memberHero(slug);
                    const isPresent = st.present.includes(slug);
                    const rarity = tu.rarities[i] || m?.rarity || 'Rare';
                    return (
                      <button
                        key={slug}
                        type="button"
                        className={`member-chip${isPresent ? ' member-chip--in' : ''}`}
                        style={{ cursor: 'pointer', color: isPresent ? undefined : rarityText(rarity) }}
                        onClick={() => m && onOpenHero(m.id)}
                        title={`Abrir la ficha de ${m?.name || slug}`}
                      >
                        {m?.name || slug} {isPresent ? '[EN EQUIPO]' : '[FALTA]'}
                      </button>
                    );
                  })}
                  {tu.effect && <span className="muted-note">· {tu.effect}</span>}
                </div>
                <p className="combo-card__bonus">{tu.bonusText}</p>
                {tu.effect && <p className="tu-item__effect">Efecto adicional: {tu.effect}</p>}
              </div>
              <div className="combo-card__side">
                <div className="combo-card__mods">
                  {(Object.keys(tu.mods) as StatModKey[])
                    .filter((k) => tu.mods[k] > 0)
                    .map((k) => (
                      <span key={k} className="chip-muted">
                        {modLabel(k)} {formatMod(k, tu.mods[k])}
                      </span>
                    ))}
                </div>
                <p className="combo-card__state">
                  {st.status === 'active' && <>Activo en tu equipo: ocupa {st.slots.map((s) => `slot ${s + 1}`).join(' y ')}.</>}
                  {st.status === 'displaced' && (
                    <>
                      Todos sus miembros están en tu equipo, pero no se aplica: lo desplaza {st.blockedBy.join(', ')} por
                      tener un bonus de ATK mayor.
                    </>
                  )}
                  {st.status === 'partial' && (
                    <>
                      Tienes a {st.present.map((s) => memberHero(s)?.name || s).join(' y ')} en el equipo; falta{' '}
                      {missingNames.join(' y ')}.
                    </>
                  )}
                  {st.status === 'none' && <>Ninguno de sus miembros está en tu equipo.</>}
                </p>
                {st.status !== 'active' && (
                  <div>
                    <button type="button" className="btn btn--primary btn--small" onClick={() => onCompleteCombo(tu.id)}>
                      {st.status === 'partial' ? 'AÑADIR FALTANTES AL EQUIPO' : 'MONTAR COMBO EN EL EQUIPO'}
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
