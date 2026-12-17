import { useMemo, useState } from 'react';
import { SpriteFrame } from '../components/SpriteFrame';
import { combineColor, combineSummary, ElemChip, RarityBadge, RoleChip } from '../components/dbBits';
import {
  ELEMENT_ES,
  HEROES,
  ROLE_ES,
  heroMatches,
  rarityColor,
  type Hero,
} from '../data/db';
import { checkCombine, type BuilderState, type CombineStatus } from '../lib/teamEngine';

const HERO_RARITY_ORDER: Record<string, number> = {
  Divine: 0,
  Secret: 1,
  Mythic: 2,
  Legendary: 3,
  Epic: 4,
  Rare: 5,
};

const COMBO_FILTERS: { value: 'all' | CombineStatus; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'combina', label: 'Combina con mi equipo' },
  { value: 'en-equipo', label: 'En mi equipo' },
  { value: 'parcial', label: 'Incompleto' },
  { value: 'no', label: 'No combina' },
];

interface HeroesViewProps {
  state: BuilderState;
  onOpenHero: (heroId: string) => void;
  onAddHero: (heroId: string) => void;
}

function HeroTile({
  hero,
  state,
  onOpenHero,
  onAddHero,
}: {
  hero: Hero;
  state: BuilderState;
  onOpenHero: (heroId: string) => void;
  onAddHero: (heroId: string) => void;
}) {
  const check = checkCombine(hero, state);
  const color = rarityColor(hero.rarity);
  const activeCombo = check.opportunities.find((o) => o.activeNow);
  return (
    <article className="hero-tile" style={{ ['--rarity' as string]: color }}>
      <SpriteFrame
        assetKey={`hero.${hero.id}`}
        src={hero.sprite}
        alt={hero.isAwakened ? `${hero.name} [AWK]` : hero.name}
        variant="hero"
        accent={color}
        className="hero-tile__sprite"
      />
      <button type="button" className="hero-tile__name" onClick={() => onOpenHero(hero.id)}>
        {hero.name}
      </button>
      <div className="hero-tile__meta">
        <RarityBadge rarity={hero.rarity} />
        <ElemChip element={hero.element} />
        <RoleChip role={hero.role} />
        {hero.isAwakened && <span className="chip-active">[AWK]</span>}
        {hero.devTier && /^[SABCD]$/.test(hero.devTier) && <span className="tier-chip">Tier {hero.devTier}</span>}
        {hero.stats.estimated && <span className="chip-warn">[ESTIMADO]</span>}
      </div>
      {hero.isAwakened && <p className="muted-note">Forma despierta de {hero.baseName}.</p>}
      <div className="hero-tile__combo" style={{ ['--combo-color' as string]: combineColor(check.status) }}>
        <strong>
          {activeCombo ? 'EN EQUIPO + TEAM-UP' : ComboVerdictText(check.status)}
          {hero.teamUps.length > 0 ? ` · ${hero.teamUps.length} team-up${hero.teamUps.length === 1 ? '' : 's'}` : ' · sin team-ups'}
        </strong>
        <span>{combineSummary(check)}</span>
      </div>
      <div className="hero-tile__actions">
        <button type="button" className="btn btn--ghost btn--small" onClick={() => onOpenHero(hero.id)}>
          FICHA
        </button>
        {check.inTeam ? (
          <button type="button" className="btn btn--small" disabled title="Este héroe ya ocupa una plaza de tu equipo">
            [EN EQUIPO]
          </button>
        ) : (
          <button type="button" className="btn btn--primary btn--small" onClick={() => onAddHero(hero.id)}>
            AÑADIR AL EQUIPO
          </button>
        )}
      </div>
    </article>
  );
}

function ComboVerdictText(status: CombineStatus): string {
  switch (status) {
    case 'en-equipo':
      return 'EN EQUIPO';
    case 'combina':
      return 'COMBINA';
    case 'parcial':
      return 'INCOMPLETO';
    default:
      return 'SIN COMBO';
  }
}

export function HeroesView({ state, onOpenHero, onAddHero }: HeroesViewProps) {
  const [query, setQuery] = useState('');
  const [rarity, setRarity] = useState('all');
  const [role, setRole] = useState('all');
  const [element, setElement] = useState('all');
  const [form, setForm] = useState('all');
  const [combo, setCombo] = useState<'all' | CombineStatus>('all');

  const checked = useMemo(() => {
    const map = new Map<string, ReturnType<typeof checkCombine>>();
    for (const h of HEROES) map.set(h.id, checkCombine(h, state));
    return map;
  }, [state]);

  const list = useMemo(() => {
    return HEROES.filter((h) => {
      if (rarity !== 'all' && h.rarity !== rarity) return false;
      if (role !== 'all' && h.role !== role) return false;
      if (element !== 'all' && h.element !== element) return false;
      if (form === 'base' && h.isAwakened) return false;
      if (form === 'awakened' && !h.isAwakened) return false;
      if (combo !== 'all' && checked.get(h.id)?.status !== combo) return false;
      return heroMatches(h, query);
    }).sort(
      (a, b) =>
        (HERO_RARITY_ORDER[a.rarity] ?? 9) - (HERO_RARITY_ORDER[b.rarity] ?? 9) ||
        a.baseName.localeCompare(b.baseName) ||
        Number(a.isAwakened) - Number(b.isAwakened) ||
        a.name.localeCompare(b.name),
    );
  }, [query, rarity, role, element, form, combo, checked]);

  const totalActive = useMemo(
    () =>
      HEROES.filter((h) => {
        const c = checked.get(h.id);
        return c?.status === 'combina' || (c?.status === 'en-equipo' && c.opportunities.some((o) => o.activeNow));
      }).length,
    [checked],
  );
  const inTeam = useMemo(() => HEROES.filter((h) => checked.get(h.id)?.inTeam).length, [checked]);

  const resetFilters = () => {
    setQuery('');
    setRarity('all');
    setRole('all');
    setElement('all');
    setForm('all');
    setCombo('all');
  };

  return (
    <section className="view" aria-labelledby="heroes-title">
      <div className="view-head">
        <div>
          <span className="eyebrow">CATÁLOGO COMPLETO · 93 HÉROES BASE + 87 FORMAS DESPIERTAS</span>
          <h1 id="heroes-title">HÉROES</h1>
          <p className="view-lead">
            Todos los héroes del juego con su sprite original, rareza, elemento, rol y tier del desarrollador. Cada
            tarjeta indica si el héroe combina o no con el equipo guardado en el creador y enlaza a su ficha con la
            obtención paso a paso, estadísticas por nivel, habilidades y team-ups.
          </p>
        </div>
        <div className="view-head__stamp" aria-label="Héroes que combinan con el equipo actual">
          <span>COMBINAN CONTIGO</span>
          <strong>{totalActive}</strong>
          <small>{inTeam} formas en tu equipo</small>
        </div>
      </div>

      <div className="panel catalog-toolbar">
        <div className="catalog-filters">
          <label className="field">
            <span className="field-label">BUSCAR HÉROE</span>
            <input
              className="pixel-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nombre, alias (Leona carmesí, Diosa de la luz…), rareza…"
            />
          </label>
          <label className="field">
            <span className="field-label">RAREZA</span>
            <select className="pixel-select" value={rarity} onChange={(e) => setRarity(e.target.value)}>
              <option value="all">Todas</option>
              {Object.keys(HERO_RARITY_ORDER).map((r) => (
                <option key={r} value={r}>
                  {r === 'Rare' ? 'Raro' : r === 'Epic' ? 'Épico' : r === 'Legendary' ? 'Legendario' : r === 'Mythic' ? 'Mítico' : r === 'Secret' ? 'Secreto' : 'Divino'}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">ROL</span>
            <select className="pixel-select" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="all">Todos</option>
              {Object.keys(ROLE_ES).map((r) => (
                <option key={r} value={r}>
                  {ROLE_ES[r]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">ELEMENTO</span>
            <select className="pixel-select" value={element} onChange={(e) => setElement(e.target.value)}>
              <option value="all">Todos</option>
              {Object.keys(ELEMENT_ES).map((el) => (
                <option key={el} value={el}>
                  {ELEMENT_ES[el]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">FORMA</span>
            <select className="pixel-select" value={form} onChange={(e) => setForm(e.target.value)}>
              <option value="all">Todas</option>
              <option value="base">Base</option>
              <option value="awakened">Despierta [AWK]</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label">COMBO CON TU EQUIPO</span>
            <select className="pixel-select" value={combo} onChange={(e) => setCombo(e.target.value as 'all' | CombineStatus)}>
              {COMBO_FILTERS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="back-row">
          <p className="catalog-count" aria-live="polite">
            Mostrando <strong>{list.length}</strong> de {HEROES.length} héroes. El veredicto de combo se calcula con el
            equipo guardado en el creador (las formas despiertas cuentan como su forma base).
          </p>
          <button type="button" className="btn btn--ghost btn--small" onClick={resetFilters}>
            LIMPIAR FILTROS
          </button>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="panel empty-state">
          <p>Ningún héroe coincide con estos filtros.</p>
          <button type="button" className="btn btn--ghost btn--small" onClick={resetFilters}>
            LIMPIAR FILTROS
          </button>
        </div>
      ) : (
        <div className="hero-tiles">
          {list.map((h) => (
            <HeroTile key={h.id} hero={h} state={state} onOpenHero={onOpenHero} onAddHero={onAddHero} />
          ))}
        </div>
      )}
    </section>
  );
}

