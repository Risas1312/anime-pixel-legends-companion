import { useMemo, useState } from 'react';
import { SpriteFrame } from '../components/SpriteFrame';
import { RarityBadge, RoleChip } from '../components/dbBits';
import { summarizeStats } from '../components/pickers';
import {
  GEAR,
  ROLE_ES,
  gearMatches,
  gearSourceKindLabel,
  rarityColor,
  type GearItem,
} from '../data/db';
import { computeTeam, type BuilderState } from '../lib/teamEngine';

const GEAR_RARITY_ORDER: Record<string, number> = {
  Divine: 0,
  Secret: 1,
  Limited: 2,
  Mythic: 3,
  Legendary: 4,
  Epic: 5,
  Common: 6,
};

const RARITY_LABEL: Record<string, string> = {
  Divine: 'Divino',
  Secret: 'Secreto',
  Limited: 'Limitado',
  Mythic: 'Mítico',
  Legendary: 'Legendario',
  Epic: 'Épico',
  Common: 'Común',
};

interface GearViewProps {
  state: BuilderState;
  onOpenGear: (gearId: string) => void;
}

function GearTile({
  gear,
  equippedCount,
  onOpenGear,
}: {
  gear: GearItem;
  equippedCount: number;
  onOpenGear: (gearId: string) => void;
}) {
  const color = rarityColor(gear.rarity);
  return (
    <article className="hero-tile" style={{ ['--rarity' as string]: color }}>
      <SpriteFrame
        assetKey={`gear.${gear.id}`}
        src={gear.sprite}
        alt={gear.name}
        variant="gear"
        accent={color}
        className="hero-tile__sprite"
      />
      <button type="button" className="hero-tile__name" onClick={() => onOpenGear(gear.id)}>
        {gear.name}
      </button>
      <div className="hero-tile__meta">
        <RarityBadge rarity={gear.rarity} />
        <RoleChip role={gear.role} />
        {gear.tier && <span className="tier-chip">Tier {gear.tier}</span>}
        {equippedCount > 0 && <span className="chip-active">[EQUIPADO ×{equippedCount}]</span>}
      </div>
      <p className="hero-tile__combo" style={{ ['--combo-color' as string]: gear.obtain ? '#c2a8ff' : '#a79ec4' }}>
        <strong>[{gearSourceKindLabel(gear.obtain?.kind).toUpperCase()}]</strong>
        <span>{gear.obtain?.label || 'La wiki aún no documenta su fuente de obtención.'}</span>
      </p>
      <p className="muted-note">{summarizeStats(gear)}</p>
      {gear.aliases.length > 0 && <p className="muted-note">Alias: {gear.aliases.join(' · ')}</p>}
      <div className="hero-tile__actions">
        <button type="button" className="btn btn--ghost btn--small" onClick={() => onOpenGear(gear.id)}>
          FICHA Y OBTENCIÓN
        </button>
      </div>
    </article>
  );
}

export function GearView({ state, onOpenGear }: GearViewProps) {
  const [query, setQuery] = useState('');
  const [rarity, setRarity] = useState('all');
  const [role, setRole] = useState('all');
  const [source, setSource] = useState('all');

  const team = useMemo(() => computeTeam(state), [state]);

  const equippedCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const h of state.heroes) {
      for (const gs of h.gear) {
        if (gs.gearId) counts[gs.gearId] = (counts[gs.gearId] || 0) + 1;
      }
    }
    return counts;
  }, [state]);

  const list = useMemo(() => {
    return GEAR.filter((g) => {
      if (rarity !== 'all' && g.rarity !== rarity) return false;
      if (role !== 'all' && g.role !== role) return false;
      if (source !== 'all' && (g.obtain?.kind || 'none') !== source) return false;
      return gearMatches(g, query);
    }).sort(
      (a, b) =>
        (GEAR_RARITY_ORDER[a.rarity] ?? 9) - (GEAR_RARITY_ORDER[b.rarity] ?? 9) ||
        (a.tier || 'Z').localeCompare(b.tier || 'Z') ||
        a.name.localeCompare(b.name),
    );
  }, [query, rarity, role, source]);

  const countByKind = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const g of GEAR) {
      const k = g.obtain?.kind || 'none';
      counts[k] = (counts[k] || 0) + 1;
    }
    return counts;
  }, []);

  const resetFilters = () => {
    setQuery('');
    setRarity('all');
    setRole('all');
    setSource('all');
  };

  return (
    <section className="view" aria-labelledby="gear-title">
      <div className="view-head">
        <div>
          <span className="eyebrow">CATÁLOGO COMPLETO · 167 PIEZAS · DÓNDE CAE CADA UNA</span>
          <h1 id="gear-title">OBJETOS (GEAR)</h1>
          <p className="view-lead">
            Todos los objetos del juego con su sprite original, rareza, rol, tier y una ficha propia con el plan de
            obtención paso a paso: mapa y etapas de Historia, asalto, jefe de Elemental Rush, World Boss, Guild Boss o
            jefe secreto, además de las estadísticas +0 a +10 y sus habilidades.
          </p>
        </div>
        <div className="view-head__stamp" aria-label="Objetos equipados en el equipo actual">
          <span>EQUIPADOS EN TU EQUIPO</span>
          <strong>{team.heroes.reduce((n, h) => n + h.state.gear.filter((g) => g.gearId).length, 0)}</strong>
          <small>de 8 plazas</small>
        </div>
      </div>

      <div className="panel catalog-toolbar">
        <div className="catalog-filters catalog-filters--gear">
          <label className="field">
            <span className="field-label">BUSCAR OBJETO</span>
            <input
              className="pixel-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nombre, alias, mapa, material, jefe…"
            />
          </label>
          <label className="field">
            <span className="field-label">RAREZA</span>
            <select className="pixel-select" value={rarity} onChange={(e) => setRarity(e.target.value)}>
              <option value="all">Todas</option>
              {Object.keys(GEAR_RARITY_ORDER).map((r) => (
                <option key={r} value={r}>
                  {RARITY_LABEL[r]}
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
            <span className="field-label">FUENTE</span>
            <select className="pixel-select" value={source} onChange={(e) => setSource(e.target.value)}>
              <option value="all">Todas ({GEAR.length})</option>
              <option value="story">Historia ({countByKind.story || 0})</option>
              <option value="raid">Asalto ({countByKind.raid || 0})</option>
              <option value="elemental">Elemental Rush ({countByKind.elemental || 0})</option>
              <option value="worldboss">World Boss ({countByKind.worldboss || 0})</option>
              <option value="guildboss">Guild Boss ({countByKind.guildboss || 0})</option>
              <option value="secretboss">Jefe secreto ({countByKind.secretboss || 0})</option>
              <option value="none">Sin documentar ({countByKind.none || 0})</option>
            </select>
          </label>
        </div>
        <div className="back-row">
          <p className="catalog-count" aria-live="polite">
            Mostrando <strong>{list.length}</strong> de {GEAR.length} objetos. Los objetos Míticos de la cuenta no se
            fabrican en el Herrero: solo drop directo o Casa de Subastas.
          </p>
          <button type="button" className="btn btn--ghost btn--small" onClick={resetFilters}>
            LIMPIAR FILTROS
          </button>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="panel empty-state">
          <p>Ningún objeto coincide con estos filtros.</p>
          <button type="button" className="btn btn--ghost btn--small" onClick={resetFilters}>
            LIMPIAR FILTROS
          </button>
        </div>
      ) : (
        <div className="hero-tiles">
          {list.map((g) => (
            <GearTile key={g.id} gear={g} equippedCount={equippedCounts[g.id] || 0} onOpenGear={onOpenGear} />
          ))}
        </div>
      )}

    </section>
  );
}
