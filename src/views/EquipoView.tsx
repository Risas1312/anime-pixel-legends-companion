import { Fragment } from 'react';
import {
  ACCOUNT,
  CRESTS,
  HERO_SLOTS,
  RARITY_COLORS,
  TEAM_UP,
  type Crest,
  type GearRef,
  type HeroSlot,
} from '../data/gameData';
import { SpriteFrame } from '../components/SpriteFrame';
import { Badge } from '../components/ui';
import { lightenHex } from '../lib/format';

export type Slot2View = 'crimson' | 'leona';

interface EquipoViewProps {
  slot2View: Slot2View;
  onSlot2ViewChange: (view: Slot2View) => void;
}

function GearRow({ item, variant, showTag = false }: { item: GearRef; variant: 'current' | 'reserve' | 'target'; showTag?: boolean }) {
  if (item.flex) {
    return (
      <div className="gear-row gear-row--flex">
        <div className="gear-flex-box" aria-hidden="true">
          FLEX
        </div>
        <div className="gear-row__info">
          <div className="gear-row__name">{item.name}</div>
          <div className="gear-row__alt">{item.note}</div>
          <div className="gear-row__meta">
            <span>Sin objeto fijo</span>
          </div>
        </div>
      </div>
    );
  }

  const accent = RARITY_COLORS[item.rarity];
  return (
    <div className={`gear-row gear-row--${variant}`}>
      <SpriteFrame
        variant="gear"
        assetKey={item.assetKey}
        src={item.asset}
        alt={`${item.name}${item.altName ? ` (${item.altName})` : ''}`}
        accent={accent}
        className="gear-row__sprite"
      />
      <div className="gear-row__info">
        <div className="gear-row__name-line">
          <span className="gear-row__name">{item.name}</span>
          {showTag && item.tag && (
            <span className={`gear-tag gear-tag--${item.tag.toLowerCase().replace(/\s+/g, '-')}`}>{item.tag}</span>
          )}
        </div>
        {item.altName && <div className="gear-row__alt">= {item.altName}</div>}
        <div className="gear-row__meta">
          {item.grade && <span className="gear-grade">{item.grade}</span>}
          <span className="gear-rarity" style={{ color: lightenHex(accent) }}>
            {item.rarity}
          </span>
          {item.tier && <span>Tier {item.tier}</span>}
          <span>{item.role}</span>
        </div>
        {variant === 'target' && item.location && <div className="gear-row__source">{item.location}</div>}
      </div>
    </div>
  );
}

function CrestPrimary({ crest }: { crest: Crest }) {
  const accent = RARITY_COLORS[crest.rarity];
  return (
    <div className="crest-primary" style={{ ['--rarity' as string]: accent }}>
      <SpriteFrame
        variant="crest"
        assetKey={crest.assetKey}
        src={crest.asset}
        alt={`Crest ${crest.name}`}
        accent={accent}
        className="crest-primary__sprite"
      />
      <div className="crest-primary__info">
        <div className="crest-primary__title">
          <h4>{crest.name}</h4>
          <Badge color={accent}>{crest.rarity}</Badge>
        </div>
        <div className="crest-primary__odds">{crest.odds}</div>
        <ul className="crest-stats">
          {crest.stats.map((stat) => (
            <li key={stat}>{stat}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function CrestAlt({ crest, tag }: { crest: Crest; tag?: string }) {
  const accent = RARITY_COLORS[crest.rarity];
  return (
    <div className="crest-alt">
      <SpriteFrame
        variant="crest"
        assetKey={crest.assetKey}
        src={crest.asset}
        alt={`Crest alternativa ${crest.name}`}
        accent={accent}
        className="crest-alt__sprite"
        hideControls
      />
      <div className="crest-alt__info">
        <div className="crest-alt__name">
          <span>{crest.name}</span>
          {tag && <span className="gear-tag gear-tag--alt">{tag}</span>}
        </div>
        <div className="crest-alt__meta">
          <span style={{ color: lightenHex(accent) }}>{crest.rarity}</span>
          <span>{crest.stats.join(' · ')}</span>
        </div>
      </div>
    </div>
  );
}

function AccountStrip() {
  return (
    <section className="account-strip" aria-label="Resumen de cuenta">
      <div className="account-cell account-cell--power">
        <span className="account-label">PODER TOTAL</span>
        <strong className="account-value">{ACCOUNT.powerLabel}</strong>
        <span className="account-hint">{ACCOUNT.powerApprox}</span>
      </div>
      <div className="account-cell">
        <span className="account-label">HISTORIA</span>
        <div className="account-value account-value--sm">{ACCOUNT.story.world}</div>
        <div className="chip-row">
          {ACCOUNT.story.completedDifficulties.map((d) => (
            <span key={d} className="mini-chip mini-chip--done">
              {d}
            </span>
          ))}
        </div>
      </div>
      <div className="account-cell account-cell--raids">
        <span className="account-label">ASALTOS</span>
        <div className="raid-list">
          {ACCOUNT.raids.map((raid) => (
            <div key={raid.id} className="raid-row">
              <span>{raid.name}</span>
              <span className="raid-diffs">{raid.difficulties.join(' · ')}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="account-cell account-cell--gems">
        <span className="account-label">GEMAS</span>
        <strong className="account-value">{ACCOUNT.initialGems.toLocaleString('es-ES')}</strong>
        <span className="account-hint">Editable en Recursos</span>
      </div>
    </section>
  );
}

function TeamUpPanel({ altActive }: { altActive: boolean }) {
  return (
    <section className={`teamup-panel${altActive ? ' is-warning' : ''}`} aria-labelledby="teamup-title">
      <div className="teamup-panel__head">
        <div>
          <span className="eyebrow">SINERGIA DE EQUIPO</span>
          <h2 id="teamup-title">{TEAM_UP.name}</h2>
          <p className="teamup-members">
            {TEAM_UP.members[0]} <span aria-hidden="true">+</span> {TEAM_UP.members[1]}
          </p>
        </div>
        <Badge tone={altActive ? 'warn' : 'success'} className="teamup-status">
          {altActive ? 'SINERGIA INACTIVA EN VISTA ALTERNATIVA' : 'SINERGIA ACTIVA'}
        </Badge>
      </div>

      <div className="teamup-bonuses">
        {TEAM_UP.bonuses.map((b) => (
          <div key={b.label} className="teamup-bonus">
            <span className="teamup-bonus__value">{b.value}</span>
            <span className="teamup-bonus__label">{b.label}</span>
          </div>
        ))}
        <div className="teamup-effect">
          <span className="teamup-effect__label">{TEAM_UP.effect.label}</span>
          <span className="teamup-effect__detail">{TEAM_UP.effect.detail}</span>
        </div>
      </div>

      {altActive && (
        <p className="teamup-warning" role="status">
          Estás viendo el Slot 2 como Leona carmesí. Two Strays requiere a Crimson Hound en el equipo; vuelve a la vista
          Crimson Hound para considerarla activa.
        </p>
      )}

      <p className="teamup-rule">{TEAM_UP.rule}</p>
    </section>
  );
}

function HeroCard({
  slot,
  view,
  onSlot2ViewChange,
}: {
  slot: HeroSlot;
  view: Slot2View;
  onSlot2ViewChange: (view: Slot2View) => void;
}) {
  const alt = slot.slot === 2 && view === 'leona' && slot.altHero ? slot.altHero : null;

  const rarity = alt ? alt.rarity : slot.rarity;
  const rarityColor = RARITY_COLORS[rarity];
  const assetKey = alt ? alt.assetKey : slot.assetKey;
  const asset = alt ? alt.asset : slot.asset;
  const displayName = alt ? alt.realName : slot.displayName;
  const subName = alt
    ? alt.displayName
    : slot.slot === 1
      ? `${slot.realName} / ${slot.awakenedName}`
      : slot.slot === 3
        ? `${slot.awakenedName} · ${slot.realName}`
        : slot.slot === 4
          ? `${slot.realName} · ${slot.displayName}`
          : slot.realName;
  const role = alt ? alt.role : slot.role;
  const element = alt ? alt.element : slot.element;
  const awakened = alt ? alt.awakened : slot.awakened;

  const primaryCrest = CRESTS[slot.crest.targets[0]];
  const altCrests = slot.crest.alts.map((id) => CRESTS[id]).filter(Boolean);

  return (
    <article
      className={`hero-card${alt ? ' is-alt-view' : ''}`}
      style={{ ['--rarity' as string]: rarityColor }}
      aria-labelledby={`hero-title-${slot.slot}`}
    >
      <header className="hero-card__top">
        <div className="slot-id">
          <span className="slot-id__num">SLOT {String(slot.slot).padStart(2, '0')}</span>
          <span className="slot-id__pos">{slot.position}</span>
        </div>
        <span className="hero-rarity">{rarity.toUpperCase()}</span>
      </header>

      <div className="hero-card__body">
        <div className="hero-portrait">
          <SpriteFrame
            variant="hero"
            assetKey={assetKey}
            src={asset}
            alt={`${displayName}${!alt && slot.awakenedName ? ` (${slot.awakenedName})` : ''}`}
            accent={rarityColor}
            className="hero-portrait__frame"
          />
        </div>

        <div className="hero-identity">
          <div className="hero-badges">
            <Badge color={rarityColor}>{rarity}</Badge>
            <Badge tone="outline">{role}</Badge>
            <Badge tone="outline">{element}</Badge>
            {awakened && <Badge tone="accent">[AWK]</Badge>}
          </div>
          <h3 id={`hero-title-${slot.slot}`} className="hero-name">
            {displayName}
          </h3>
          <p className="hero-subname">{subName}</p>
          {!alt && slot.awakenedName && slot.slot !== 3 && slot.slot !== 4 && (
            <p className="hero-awakened">Forma despierta: {slot.awakenedName}</p>
          )}
          {alt && <p className="hero-alt-note">{alt.note}</p>}

          {slot.altHero && (
            <div className="view-toggle" role="group" aria-label="Vista del Slot 2">
              <span className="view-toggle__label">VISTA DEL SLOT</span>
              <div className="view-toggle__buttons">
                <button
                  type="button"
                  className={`view-toggle__btn${view === 'crimson' ? ' is-active' : ''}`}
                  aria-pressed={view === 'crimson'}
                  onClick={() => onSlot2ViewChange('crimson')}
                >
                  Crimson Hound
                </button>
                <button
                  type="button"
                  className={`view-toggle__btn${view === 'leona' ? ' is-active' : ''}`}
                  aria-pressed={view === 'leona'}
                  onClick={() => onSlot2ViewChange('leona')}
                >
                  Leona carmesí
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="hero-note">{slot.planNote}</p>

      <div className="gear-compare">
        <section className="gear-col gear-col--current" aria-label={`Gear actual de ${displayName}`}>
          <div className="gear-col__head">
            <span>[ACTUAL]</span>
            <Badge tone="success">EQUIPADO</Badge>
          </div>
          {slot.current.map((item, index) => (
            <GearRow key={`${item.id}-${index}`} item={item} variant="current" />
          ))}
          {slot.reserve && slot.reserve.length > 0 && (
            <div className="gear-reserve">
              <span className="gear-reserve__label">RESERVA</span>
              {slot.reserve.map((item, index) => (
                <GearRow key={`${item.id}-reserve-${index}`} item={item} variant="reserve" />
              ))}
            </div>
          )}
        </section>

        <section className="gear-col gear-col--target" aria-label={`Gear objetivo de ${displayName}`}>
          <div className="gear-col__head">
            <span>[OBJETIVO]</span>
            <Badge tone="accent">PLAN</Badge>
          </div>
          {slot.target.map((item, index) => (
            <GearRow key={`${item.id}-${index}`} item={item} variant="target" showTag />
          ))}
        </section>
      </div>

      <section className="crest-panel" aria-label={`Crest objetivo de ${displayName}`}>
        <div className="crest-panel__head">
          <span>[CREST OBJETIVO]</span>
          {alt && <span className="crest-panel__hint">Plan asociado a Crimson Hound</span>}
        </div>
        {primaryCrest && <CrestPrimary crest={primaryCrest} />}
        {altCrests.length > 0 && (
          <div className="crest-alts">
            <span className="crest-alts__label">ALTERNATIVAS</span>
            {altCrests.map((crest) => (
              <CrestAlt key={crest.id} crest={crest} tag={slot.crest.altTags[crest.id] ?? 'ALT'} />
            ))}
          </div>
        )}
      </section>
    </article>
  );
}

export function EquipoView({ slot2View, onSlot2ViewChange }: EquipoViewProps) {
  const altActive = slot2View === 'leona';

  return (
    <div className="view view--equipo">
      <div className="view-head">
        <div>
          <span className="eyebrow">01 // ESCUADRÓN</span>
          <h1>EQUIPO PRINCIPAL</h1>
          <p className="view-lead">
            Cuatro slots, dos rangos y una sinergia. Compara el gear actual con el objetivo y prepara el farmeo sin
            perder de vista qué pieza falta.
          </p>
        </div>
        <div className="view-head__stamp" aria-hidden="true">
          <span>MUNDO 1</span>
          <strong>3 / 3</strong>
          <small>DIFICULTADES</small>
        </div>
      </div>

      <AccountStrip />
      <TeamUpPanel altActive={altActive} />

      <div className="section-divider">
        <span>LINEUP ACTIVO</span>
        <span className="section-divider__rule" aria-hidden="true" />
        <span>4 HÉROES · 8 RANURAS DE GEAR · 4 CRESTS</span>
      </div>

      <div className="hero-grid">
        {HERO_SLOTS.map((slot) => (
          <Fragment key={slot.slot}>
            <HeroCard slot={slot} view={slot2View} onSlot2ViewChange={onSlot2ViewChange} />
          </Fragment>
        ))}
      </div>
    </div>
  );
}
