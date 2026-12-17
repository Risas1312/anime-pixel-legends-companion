import { Badge } from './ui';
import { ELEMENT_COLORS, ELEMENT_ES, ROLE_ES, rarityColor, rarityLabel, rarityText } from '../data/db';
import type { CombineCheck, CombineStatus } from '../lib/teamEngine';

export const COMBINE_COLOR: Record<CombineStatus, string> = {
  'en-equipo': '#57e6d9',
  combina: '#4fd18b',
  parcial: '#f2b705',
  no: '#a79ec4',
};

export const COMBINE_TAG: Record<CombineStatus, string> = {
  'en-equipo': 'EN EQUIPO',
  combina: 'COMBINA',
  parcial: 'INCOMPLETO',
  no: 'SIN COMBO',
};

export function ElemChip({ element }: { element: string }) {
  return (
    <span className="elem-chip" style={{ color: ELEMENT_COLORS[element] || '#d6cfee', borderColor: ELEMENT_COLORS[element] || '#3e3166' }}>
      {ELEMENT_ES[element] || element}
    </span>
  );
}

export function RoleChip({ role }: { role: string }) {
  return <span className="role-chip">{ROLE_ES[role] || role}</span>;
}

export function RarityBadge({ rarity }: { rarity: string }) {
  return (
    <Badge color={rarityColor(rarity)} title={rarityLabel(rarity)}>
      {rarityLabel(rarity)}
    </Badge>
  );
}

/** Etiqueta tipográfica del veredicto de combinación con el equipo guardado. */
export function ComboVerdict({ check, withBrackets = true }: { check: CombineCheck; withBrackets?: boolean }) {
  const label = COMBINE_TAG[check.status];
  const active = check.status === 'en-equipo' && check.opportunities.some((o) => o.activeNow);
  const text = check.status === 'en-equipo' ? (active ? 'EN EQUIPO + COMBO' : 'EN EQUIPO') : `[${label}]`;
  return (
    <span className={`combo-verdict combo-verdict--${check.status}`}>
      {check.status === 'en-equipo' ? (withBrackets ? `[${text}]` : text) : text}
    </span>
  );
}

/** Frase en español que explica si el héroe combina con el equipo actual. */
export function combineSummary(check: CombineCheck): string {
  const active = check.opportunities.find((o) => o.activeNow);
  if (check.status === 'en-equipo') {
    if (active) return `Team-up activo con tu equipo: ${active.teamUp.name}.`;
    if (check.opportunities.some((o) => o.ready)) {
      const best = check.opportunities.find((o) => o.ready);
      return `Ya está en tu equipo; su team-up ${best?.teamUp.name} está listo, pero otro héroe del equipo tiene un combo con mayor bonus de ATK.`;
    }
    return 'Ya está en tu equipo, pero ahora mismo no tiene ningún team-up activo.';
  }
  if (check.status === 'combina') {
    const best = check.opportunities.find((o) => o.ready);
    return best
      ? `Combina con tu equipo: al añadirlo se activa ${best.teamUp.name} (+${best.teamUp.mods.atkPct}% ATK).`
      : 'Combina con tu equipo.';
  }
  if (check.status === 'parcial') {
    const part = check.opportunities.find((o) => o.present.length > 0);
    return part
      ? `No combina todavía: ${part.teamUp.name} necesita a ${part.missing.join(' y ')}.`
      : 'No combina todavía con tu equipo.';
  }
  if (check.opportunities.length === 0) return 'Este héroe no tiene team-ups publicados.';
  return check.hasEmptySlot
    ? 'No combina con tu equipo actual y no tiene compañeros de team-up dentro. Prueba a montar su combinación en el creador.'
    : 'No combina con tu equipo actual: ninguno de sus compañeros de team-up está en el equipo.';
}

/** Color CSS del estado de combinación. */
export function combineColor(status: CombineStatus): string {
  return COMBINE_COLOR[status];
}

export function rarityTextColor(rarity: string): string {
  return rarityText(rarity);
}
