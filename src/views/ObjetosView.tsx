import { useMemo, useState } from 'react';
import {
  CATALOG_ITEMS,
  MYTHIC_RULE,
  RARITY_COLORS,
  getMap,
  type CatalogItem,
  type ItemRarity,
} from '../data/gameData';
import { SpriteFrame } from '../components/SpriteFrame';
import { Badge, Segmented, type SegmentOption } from '../components/ui';
import { fmtInt } from '../lib/format';

type StatusFilter = 'todos' | 'pendientes' | 'obtenidos';
type RarityFilter = 'todas' | ItemRarity;
type MethodFilter = 'todos' | 'DROP' | 'CRAFT';

interface ObjetosViewProps {
  itemsObtained: Record<string, boolean>;
  onToggleItem: (id: string) => void;
  fragments: Record<string, number>;
}

function ItemCard({
  item,
  obtained,
  onToggle,
  fragments,
}: {
  item: CatalogItem;
  obtained: boolean;
  onToggle: () => void;
  fragments: Record<string, number>;
}) {
  const accent = RARITY_COLORS[item.rarity];
  const craftInfo = item.craft
    ? (() => {
        const available = fragments[item.craft.fragmentMapId] ?? 0;
        const attempts = Math.floor(available / item.craft.cost);
        const remainder = available % item.craft.cost;
        return { available, attempts, remainder };
      })()
    : null;

  return (
    <article
      className={`item-card${obtained ? ' is-obtained' : ''}`}
      style={{ ['--rarity' as string]: accent }}
      aria-labelledby={`item-title-${item.id}`}
    >
      <header className="item-card__top">
        <div className="item-card__badges">
          <Badge color={accent}>{item.rarity}</Badge>
          <span className={`method-badge method-badge--${item.method.toLowerCase()}`}>
            [{item.method}]
          </span>
          {item.priority && <span className="priority-badge">PRIORIDAD {item.priority}</span>}
        </div>
        <span className={`status-badge status-badge--${obtained ? 'done' : 'pending'}`}>
          [{obtained ? 'OBTENIDO' : 'PENDIENTE'}]
        </span>
      </header>

      <div className="item-card__body">
        <SpriteFrame
          variant="catalog"
          assetKey={item.assetKey}
          src={item.asset}
          alt={`${item.name}${item.altName ? ` (${item.altName})` : ''}`}
          accent={accent}
          className="item-card__sprite"
        />
        <div className="item-card__identity">
          <h3 id={`item-title-${item.id}`}>{item.name}</h3>
          {item.altName && <p className="item-alt">= {item.altName}</p>}
          <div className="item-usedby">
            {item.usedBy.map((slot) => (
              <span key={slot} className="mini-chip">
                {slot}
              </span>
            ))}
          </div>
        </div>
      </div>

      <dl className="item-facts">
        <div className="fact-row">
          <dt>UBICACIÓN</dt>
          <dd>
            <strong>{item.chapter}</strong> · {item.location}
            {item.locationEn && <span className="fact-dim"> ({item.locationEn})</span>}
          </dd>
        </div>

        {item.auction && (
          <div className="fact-row">
            <dt>SUBASTA</dt>
            <dd>
              Ref. <strong>{item.auction.ref}</strong>
              {item.auction.range && <span className="fact-dim"> · {item.auction.range}</span>}
            </dd>
          </div>
        )}

        {item.craft && craftInfo && (
          <div className="fact-row">
            <dt>HERRERO</dt>
            <dd>
              <strong>{item.craft.material}</strong> · {item.craft.cost} fragmentos
              <br />
              <span className="fact-dim">
                {fmtInt(craftInfo.available)} / {fmtInt(item.craft.cost)} disponibles →{' '}
              </span>
              <strong className={craftInfo.attempts > 0 ? 'text-gold' : 'text-muted'}>
                {craftInfo.attempts} intento{craftInfo.attempts === 1 ? '' : 's'}
              </strong>
              {craftInfo.attempts > 0 && <span className="fact-dim"> (resto {fmtInt(craftInfo.remainder)})</span>}
            </dd>
          </div>
        )}

        {item.method === 'DROP' && item.rarity === 'Mítico' && (
          <div className="fact-row">
            <dt>OBTENCIÓN</dt>
            <dd>
              Drop directo o Casa de Subastas. <span className="text-danger">No fabricable en el Herrero.</span>
            </dd>
          </div>
        )}

        {item.wikiNote && (
          <div className="fact-row fact-row--note">
            <dt>NOTA DE VERIFICACIÓN</dt>
            <dd>{item.wikiNote}</dd>
          </div>
        )}
      </dl>

      <footer className="item-card__footer">
        <button
          type="button"
          className={`obtain-toggle${obtained ? ' is-on' : ''}`}
          aria-pressed={obtained}
          onClick={onToggle}
        >
          <span className="pixel-check" aria-hidden="true" />
          {obtained ? 'Marcar como pendiente' : 'Marcar como obtenido'}
        </button>
      </footer>
    </article>
  );
}

export function ObjetosView({ itemsObtained, onToggleItem, fragments }: ObjetosViewProps) {
  const [status, setStatus] = useState<StatusFilter>('todos');
  const [rarity, setRarity] = useState<RarityFilter>('todas');
  const [method, setMethod] = useState<MethodFilter>('todos');

  const total = CATALOG_ITEMS.length;
  const obtainedCount = CATALOG_ITEMS.filter((i) => itemsObtained[i.id]).length;
  const pendingCount = total - obtainedCount;

  const filtered = useMemo(
    () =>
      CATALOG_ITEMS.filter((item) => {
        const obtained = Boolean(itemsObtained[item.id]);
        if (status === 'pendientes' && obtained) return false;
        if (status === 'obtenidos' && !obtained) return false;
        if (rarity !== 'todas' && item.rarity !== rarity) return false;
        if (method !== 'todos' && item.method !== method) return false;
        return true;
      }),
    [itemsObtained, method, rarity, status],
  );

  const statusOptions: SegmentOption<StatusFilter>[] = [
    { value: 'todos', label: 'Todos', count: total },
    { value: 'pendientes', label: 'Pendientes', count: pendingCount },
    { value: 'obtenidos', label: 'Obtenidos', count: obtainedCount },
  ];
  const rarityOptions: SegmentOption<RarityFilter>[] = [
    { value: 'todas', label: 'Todas' },
    { value: 'Mítico', label: 'Mítico' },
    { value: 'Legendario', label: 'Legendario' },
  ];
  const methodOptions: SegmentOption<MethodFilter>[] = [
    { value: 'todos', label: 'Todos' },
    { value: 'DROP', label: 'Drop' },
    { value: 'CRAFT', label: 'Craft' },
  ];

  const hasFilters = status !== 'todos' || rarity !== 'todas' || method !== 'todos';

  return (
    <div className="view view--objetos">
      <div className="view-head">
        <div>
          <span className="eyebrow">02 // CATÁLOGO DE OBJETIVOS</span>
          <h1>OBJETOS Y OBTENCIÓN</h1>
          <p className="view-lead">
            Cada pieza que el equipo necesita, con su mapa exacto, coste de Herrero o referencia de subasta. Marca lo
            que ya tengas para mantener el plan al día.
          </p>
        </div>
        <div className="view-head__counter" aria-label={`${obtainedCount} de ${total} objetivos obtenidos`}>
          <span>OBJETIVOS</span>
          <strong>
            {obtainedCount}
            <span> / {total}</span>
          </strong>
          <small>COMPLETADOS</small>
        </div>
      </div>

      <aside className="mythic-rule" aria-labelledby="mythic-rule-title">
        <div className="mythic-rule__mark" aria-hidden="true">
          REGLA
        </div>
        <div>
          <span className="eyebrow eyebrow--danger">REGLA DE JUEGO DESTACADA</span>
          <h2 id="mythic-rule-title">LOS OBJETOS MÍTICOS NO SE FABRICAN</h2>
          <p>{MYTHIC_RULE}</p>
        </div>
      </aside>

      <section className="filter-panel" aria-label="Filtros de objetivos">
        <div className="filter-group">
          <span className="filter-group__label">ESTADO</span>
          <Segmented label="Filtrar por estado" value={status} options={statusOptions} onChange={setStatus} />
        </div>
        <div className="filter-group">
          <span className="filter-group__label">RAREZA</span>
          <Segmented label="Filtrar por rareza" value={rarity} options={rarityOptions} onChange={setRarity} />
        </div>
        <div className="filter-group">
          <span className="filter-group__label">MÉTODO</span>
          <Segmented label="Filtrar por método" value={method} options={methodOptions} onChange={setMethod} />
        </div>
        <div className="filter-summary" aria-live="polite">
          <span>
            MOSTRANDO <strong>{filtered.length}</strong> DE {total}
          </span>
          {hasFilters && (
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                setStatus('todos');
                setRarity('todas');
                setMethod('todos');
              }}
            >
              LIMPIAR FILTROS
            </button>
          )}
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state__code">SIN RESULTADOS</span>
          <h3>Ningún objetivo coincide con estos filtros</h3>
          <p>Prueba con “Todos” o limpia los filtros para volver a ver el catálogo completo.</p>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => {
              setStatus('todos');
              setRarity('todas');
              setMethod('todos');
            }}
          >
            LIMPIAR FILTROS
          </button>
        </div>
      ) : (
        <div className="items-grid">
          {filtered.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              obtained={Boolean(itemsObtained[item.id])}
              onToggle={() => onToggleItem(item.id)}
              fragments={fragments}
            />
          ))}
        </div>
      )}

      <p className="view-footnote">
        Referencias de subasta y ubicaciones según tus datos de cuenta y la wiki de Fandom. El precio de subasta es una
        referencia orientativa, no un precio fijo. Yoru usa los fragmentos de {getMap('marine-fortress').name} en tiempo
        real desde la vista Recursos.
      </p>
    </div>
  );
}
