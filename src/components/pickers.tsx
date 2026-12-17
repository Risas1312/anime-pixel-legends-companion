import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ELEMENT_COLORS,
  ELEMENT_ES,
  GEAR,
  HEROES,
  ROLE_ES,
  gearMatches,
  gearSourceKindLabel,
  heroMatches,
  rarityColor,
  rarityLabel,
  rarityText,
  type GearItem,
  type Hero,
  type Role,
} from '../data/db';

const HERO_RARITY_ORDER: Record<string, number> = {
  Divine: 0,
  Secret: 1,
  Mythic: 2,
  Legendary: 3,
  Epic: 4,
  Rare: 5,
};
const GEAR_RARITY_ORDER: Record<string, number> = {
  Divine: 0,
  Secret: 1,
  Limited: 2,
  Mythic: 3,
  Legendary: 4,
  Epic: 5,
  Common: 6,
};

function useDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const first = ref.current?.querySelector<HTMLElement>('input, select, button');
    first?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);
  return ref;
}

/* -------------------------------------------------------------------------- */
/*  Selector de héroe                                                         */
/* -------------------------------------------------------------------------- */

export function HeroPicker({
  open,
  onClose,
  onPick,
  currentId,
  title = 'Elegir héroe',
}: {
  open: boolean;
  onClose: () => void;
  onPick: (heroId: string) => void;
  currentId?: string | null;
  title?: string;
}) {
  const ref = useDialog(open, onClose);
  const [query, setQuery] = useState('');
  const [rarity, setRarity] = useState('all');
  const [role, setRole] = useState('all');
  const [element, setElement] = useState('all');
  const [form, setForm] = useState('all');

  useEffect(() => {
    if (open) {
      setQuery('');
      setRarity('all');
      setRole('all');
      setElement('all');
      setForm('all');
    }
  }, [open]);

  const list = useMemo(() => {
    return HEROES.filter((h) => {
      if (rarity !== 'all' && h.rarity !== rarity) return false;
      if (role !== 'all' && h.role !== role) return false;
      if (element !== 'all' && h.element !== element) return false;
      if (form === 'base' && h.isAwakened) return false;
      if (form === 'awakened' && !h.isAwakened) return false;
      return heroMatches(h, query);
    }).sort(
      (a, b) =>
        (HERO_RARITY_ORDER[a.rarity] ?? 9) - (HERO_RARITY_ORDER[b.rarity] ?? 9) ||
        Number(a.isAwakened) - Number(b.isAwakened) ||
        a.name.localeCompare(b.name),
    );
  }, [query, rarity, role, element, form]);

  if (!open) return null;

  return (
    <div className="picker-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="picker" role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <div className="picker__head">
          <h2>{title}</h2>
          <button type="button" className="btn btn--ghost btn--small" onClick={onClose}>
            CERRAR
          </button>
        </div>
        <div className="picker__filters">
          <label className="field picker__search">
            <span className="field-label">BUSCAR</span>
            <input
              className="pixel-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nombre, alias, rareza…"
            />
          </label>
          <label className="field">
            <span className="field-label">RAREZA</span>
            <select className="pixel-select" value={rarity} onChange={(e) => setRarity(e.target.value)}>
              <option value="all">Todas</option>
              {Object.keys(HERO_RARITY_ORDER).map((r) => (
                <option key={r} value={r}>
                  {rarityLabel(r)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">ROL</span>
            <select className="pixel-select" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="all">Todos</option>
              <option value="DPS">DPS</option>
              <option value="Tank">Tanque</option>
              <option value="Support">Soporte</option>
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
        </div>
        <p className="picker__count" aria-live="polite">
          {list.length} de {HEROES.length} héroes
        </p>
        <ul className="picker__grid picker__grid--heroes">
          {list.map((h) => (
            <li key={h.id}>
              <button
                type="button"
                className={`pick-card pick-card--hero${currentId === h.id ? ' is-current' : ''}`}
                onClick={() => onPick(h.id)}
                style={{ ['--rarity' as string]: rarityColor(h.rarity) }}
              >
                <img src={h.sprite} alt="" loading="lazy" className="pick-card__img" />
                <span className="pick-card__name">{h.name}</span>
                <span className="pick-card__meta">
                  <span style={{ color: rarityText(h.rarity) }}>{rarityLabel(h.rarity)}</span>
                  <span style={{ color: ELEMENT_COLORS[h.element] }}>{ELEMENT_ES[h.element]}</span>
                  <span>{ROLE_ES[h.role]}</span>
                </span>
                {h.isAwakened && <span className="pick-card__flag">[AWK]</span>}
              </button>
            </li>
          ))}
        </ul>
        {list.length === 0 && <p className="empty-state">Sin resultados con estos filtros.</p>}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Selector de gear                                                          */
/* -------------------------------------------------------------------------- */

export function GearPicker({
  open,
  onClose,
  onPick,
  currentId,
  roleHint,
  title = 'Elegir objeto',
}: {
  open: boolean;
  onClose: () => void;
  onPick: (gearId: string) => void;
  currentId?: string | null;
  roleHint?: Role;
  title?: string;
}) {
  const ref = useDialog(open, onClose);
  const [query, setQuery] = useState('');
  const [rarity, setRarity] = useState('all');
  const [role, setRole] = useState<string>(roleHint || 'all');
  const [source, setSource] = useState('all');

  useEffect(() => {
    if (open) {
      setQuery('');
      setRarity('all');
      setRole(roleHint || 'all');
      setSource('all');
    }
  }, [open, roleHint]);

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

  if (!open) return null;

  return (
    <div className="picker-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="picker" role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <div className="picker__head">
          <h2>{title}</h2>
          <button type="button" className="btn btn--ghost btn--small" onClick={onClose}>
            CERRAR
          </button>
        </div>
        <div className="picker__filters">
          <label className="field picker__search">
            <span className="field-label">BUSCAR</span>
            <input
              className="pixel-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nombre, alias, mapa, material…"
            />
          </label>
          <label className="field">
            <span className="field-label">RAREZA</span>
            <select className="pixel-select" value={rarity} onChange={(e) => setRarity(e.target.value)}>
              <option value="all">Todas</option>
              {Object.keys(GEAR_RARITY_ORDER).map((r) => (
                <option key={r} value={r}>
                  {rarityLabel(r)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">ROL</span>
            <select className="pixel-select" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="all">Todos</option>
              <option value="DPS">DPS</option>
              <option value="Tank">Tanque</option>
              <option value="Support">Soporte</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label">FUENTE</span>
            <select className="pixel-select" value={source} onChange={(e) => setSource(e.target.value)}>
              <option value="all">Todas</option>
              <option value="story">Historia</option>
              <option value="raid">Asalto</option>
              <option value="elemental">Elemental Rush</option>
              <option value="worldboss">World Boss</option>
              <option value="guildboss">Guild Boss</option>
              <option value="secretboss">Jefe secreto</option>
              <option value="none">Sin documentar</option>
            </select>
          </label>
        </div>
        <p className="picker__count" aria-live="polite">
          {list.length} de {GEAR.length} objetos
        </p>
        <ul className="picker__list">
          {list.map((g) => (
            <li key={g.id}>
              <button
                type="button"
                className={`pick-row${currentId === g.id ? ' is-current' : ''}`}
                onClick={() => onPick(g.id)}
                style={{ ['--rarity' as string]: rarityColor(g.rarity) }}
              >
                <img src={g.sprite} alt="" loading="lazy" className="pick-row__img" />
                <span className="pick-row__main">
                  <span className="pick-row__name">{g.name}</span>
                  <span className="pick-row__meta">
                    <span style={{ color: rarityText(g.rarity) }}>{rarityLabel(g.rarity)}</span>
                    <span>{ROLE_ES[g.role]}</span>
                    {g.tier && <span>Tier {g.tier}</span>}
                    <span>{gearSourceKindLabel(g.obtain?.kind)}</span>
                  </span>
                </span>
                <span className="pick-row__stats">{summarizeStats(g)}</span>
              </button>
            </li>
          ))}
        </ul>
        {list.length === 0 && <p className="empty-state">Sin resultados con estos filtros.</p>}
      </div>
    </div>
  );
}

export function summarizeStats(g: GearItem): string {
  if (!g.stats.length) return 'Stats no publicadas';
  return g.stats.map((s) => `${s.stat} ${s.min}–${s.max}${s.percent ? '%' : ''}`).join(' · ');
}

export function heroOptionLabel(h: Hero): string {
  return h.isAwakened ? `${h.name} [AWK]` : h.name;
}
