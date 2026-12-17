import { useEffect, useState } from 'react';
import {
  OFFICIAL_SNAPSHOT,
  RECENT_UPDATES,
  SOURCES,
  VERIFICATION_NOTES,
  type SourceEntry,
} from '../data/gameData';
import { Badge, PanelTitle } from '../components/ui';
import { fmtInt, fmtNum } from '../lib/format';

interface ManifestAsset {
  key: string;
  name: string;
  kind: string;
  localPath: string;
  status: string;
  source: string;
  note?: string | null;
}

interface Manifest {
  generatedAt: string;
  summary: {
    requested: number;
    heroes: number;
    gear: number;
    crests: number;
    downloaded: number;
    failed: number;
    missingRecentHeroes: string[];
  };
  notes: Record<string, string>;
  assets: Record<string, ManifestAsset>;
  failed: Array<{ key: string; name: string; error: string }>;
}

type ManifestState =
  | { status: 'loading' }
  | { status: 'ready'; data: Manifest }
  | { status: 'error'; message: string };

const SOURCE_CATEGORIES: SourceEntry['category'][] = ['Oficial', 'Wiki', 'Guía', 'Datos'];

function officialSnapshotLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  }).format(date);
}

export function FuentesView() {
  const [manifest, setManifest] = useState<ManifestState>({ status: 'loading' });
  const [openKind, setOpenKind] = useState<string>('hero');

  useEffect(() => {
    let cancelled = false;
    fetch('/assets/manifest.json')
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as Manifest;
      })
      .then((data) => {
        if (!cancelled) setManifest({ status: 'ready', data });
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setManifest({
            status: 'error',
            message: err instanceof Error ? err.message : 'No se pudo leer manifest.json',
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const totalSources = SOURCES.length;

  return (
    <div className="view view--fuentes">
      <div className="view-head">
        <div>
          <span className="eyebrow">05 // FUENTES Y VERIFICACIÓN</span>
          <h1>FUENTES Y ACTUALIDAD</h1>
          <p className="view-lead">
            De dónde sale cada dato de esta guía: instantánea oficial de Roblox, cronología de parches recientes,
            discrepancias detectadas entre fuentes y el estado del pipeline de sprites.
          </p>
        </div>
        <div className="view-head__stamp" aria-hidden="true">
          <span>REVISADO</span>
          <strong>17 DIC</strong>
          <small>2026 · UTC</small>
        </div>
      </div>

      <section className="panel snapshot-panel" aria-labelledby="snapshot-title">
        <PanelTitle
          index="A"
          aside={
            <a className="btn btn--ghost btn--small" href={OFFICIAL_SNAPSHOT.robloxUrl} target="_blank" rel="noreferrer noopener">
              ABRIR EN ROBLOX
            </a>
          }
        >
          <span id="snapshot-title">INSTANTÁNEA OFICIAL DE ROBLOX</span>
        </PanelTitle>

        <div className="snapshot-grid">
          <div className="snapshot-cell snapshot-cell--wide">
            <span>JUGANDO AHORA</span>
            <strong>{fmtInt(OFFICIAL_SNAPSHOT.playing)}</strong>
            <small>jugadores simultáneos</small>
          </div>
          <div className="snapshot-cell">
            <span>VISITAS</span>
            <strong>{fmtInt(OFFICIAL_SNAPSHOT.visits)}</strong>
            <small>histórico acumulado</small>
          </div>
          <div className="snapshot-cell">
            <span>FAVORITOS</span>
            <strong>{fmtInt(OFFICIAL_SNAPSHOT.favorites)}</strong>
            <small>favoritedCount</small>
          </div>
          <div className="snapshot-cell">
            <span>VALORACIÓN</span>
            <strong>{fmtNum(OFFICIAL_SNAPSHOT.likeRatio, 1)}%</strong>
            <small>
              {fmtInt(OFFICIAL_SNAPSHOT.upVotes)} ↑ · {fmtInt(OFFICIAL_SNAPSHOT.downVotes)} ↓
            </small>
          </div>
          <div className="snapshot-cell">
            <span>ACTUALIZADO</span>
            <strong className="snapshot-date">{officialSnapshotLabel(OFFICIAL_SNAPSHOT.updated)}</strong>
            <small>UTC · “{OFFICIAL_SNAPSHOT.descriptionStatus}”</small>
          </div>
          <div className="snapshot-cell">
            <span>FICHA DEL JUEGO</span>
            <strong className="snapshot-date">{OFFICIAL_SNAPSHOT.creator}</strong>
            <small>
              Creado el {OFFICIAL_SNAPSHOT.created} · {OFFICIAL_SNAPSHOT.maxPlayers} jugadores/servidor
            </small>
          </div>
        </div>

        <p className="snapshot-foot">
          Fuente: {OFFICIAL_SNAPSHOT.source} (universeId {OFFICIAL_SNAPSHOT.universeId}, placeId {OFFICIAL_SNAPSHOT.placeId}
          ), consultada el {OFFICIAL_SNAPSHOT.checkedAt}. Los contadores cambian cada minuto; se muestran como referencia
          con fecha.
        </p>
      </section>

      <section className="panel timeline-panel" aria-labelledby="timeline-title">
        <PanelTitle
          index="B"
          aside={<span className="panel-title__meta">THE QUEEN’S HOUNDS · UPDATE 3.2 · QOL</span>}
        >
          <span id="timeline-title">CRONOLOGÍA DE ACTUALIZACIONES</span>
        </PanelTitle>

        <ol className="timeline">
          {RECENT_UPDATES.map((update) => (
            <li key={update.id} className={`timeline-item timeline-item--${update.status}`}>
              <div className="timeline-item__marker" aria-hidden="true" />
              <div className="timeline-item__head">
                <span className="timeline-item__date">{update.date}</span>
                <Badge tone={update.status === 'upcoming' ? 'warn' : 'success'}>
                  {update.status === 'upcoming' ? 'PRÓXIMO' : 'EN VIVO'}
                </Badge>
              </div>
              <h3>{update.title}</h3>
              <ul>
                {update.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
              <a className="timeline-item__source" href={update.sourceUrl} target="_blank" rel="noreferrer noopener">
                VER FUENTE
              </a>
            </li>
          ))}
        </ol>
      </section>

      <section className="panel notes-panel" aria-labelledby="notes-title">
        <PanelTitle index="C" aside={<span className="panel-title__meta">DISCREPANCIAS Y NOTAS</span>}>
          <span id="notes-title">NOTAS DE VERIFICACIÓN</span>
        </PanelTitle>

        <div className="notes-list">
          {VERIFICATION_NOTES.map((note) => (
            <article key={note.id} className={`note-card note-card--${note.level}`}>
              <header>
                <Badge tone={note.level === 'warn' ? 'warn' : 'outline'}>
                  {note.level === 'warn' ? 'COMPROBAR' : 'INFO'}
                </Badge>
                <h3>{note.title}</h3>
              </header>
              <p>{note.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="panel manifest-panel" aria-labelledby="manifest-title">
        <PanelTitle
          index="D"
          aside={
            manifest.status === 'ready' ? (
              <Badge tone={manifest.data.summary.failed === 0 ? 'success' : 'danger'}>
                {manifest.data.summary.failed === 0 ? 'PIPELINE COMPLETO' : `${manifest.data.summary.failed} FALLIDOS`}
              </Badge>
            ) : manifest.status === 'error' ? (
              <Badge tone="danger">ERROR DE LECTURA</Badge>
            ) : (
              <Badge tone="outline">CARGANDO</Badge>
            )
          }
        >
          <span id="manifest-title">ESTADO DE LOS SPRITES · MANIFEST.JSON</span>
        </PanelTitle>

        {manifest.status === 'loading' && <p className="manifest-message">Leyendo /assets/manifest.json…</p>}

        {manifest.status === 'error' && (
          <p className="manifest-message manifest-message--error">
            No se pudo cargar el manifest ({manifest.message}). Ejecuta <code>npm run assets</code> para regenerarlo.
          </p>
        )}

        {manifest.status === 'ready' && (
          <>
            <div className="manifest-summary">
              <div className="summary-cell summary-cell--gold">
                <span>DESCARGADOS</span>
                <strong>
                  {manifest.data.summary.downloaded}
                  <small> / {manifest.data.summary.requested}</small>
                </strong>
                <small>archivos originales en public/assets/</small>
              </div>
              <div className="summary-cell">
                <span>HÉROES</span>
                <strong>{manifest.data.summary.heroes}</strong>
                <small>PNG desde Fandom</small>
              </div>
              <div className="summary-cell">
                <span>GEAR</span>
                <strong>{manifest.data.summary.gear}</strong>
                <small>PNG desde Fandom</small>
              </div>
              <div className="summary-cell">
                <span>CRESTS</span>
                <strong>{manifest.data.summary.crests}</strong>
                <small>WEBP desde animepixellegends-org.com</small>
              </div>
              <div className={`summary-cell ${manifest.data.summary.failed > 0 ? 'summary-cell--danger' : ''}`}>
                <span>FALLIDOS</span>
                <strong>{manifest.data.summary.failed}</strong>
                <small>
                  {manifest.data.summary.failed === 0
                    ? 'ningún asset ausente'
                    : 'ver lista de fallidos abajo'}
                </small>
              </div>
            </div>

            <div className="manifest-notes">
              {Object.entries(manifest.data.notes).map(([key, text]) => (
                <p key={key}>
                  <strong>{key}:</strong> {text}
                </p>
              ))}
              <p>
                <strong>generado:</strong> {officialSnapshotLabel(manifest.data.generatedAt)} UTC
              </p>
            </div>

            {(manifest.data.summary.missingRecentHeroes ?? []).length > 0 && (
              <div className="manifest-failed">
                <h3>HÉROES RECIENTES SIN SPRITE OFICIAL</h3>
                <ul>
                  {(manifest.data.summary.missingRecentHeroes ?? []).map((name) => (
                    <li key={name}>{name} — se marca como no disponible; no se ha inventado arte.</li>
                  ))}
                </ul>
              </div>
            )}

            {manifest.data.failed.length > 0 && (
              <div className="manifest-failed">
                <h3>DESCARGAS FALLIDAS</h3>
                <ul>
                  {manifest.data.failed.map((f) => (
                    <li key={f.key}>
                      <code>{f.key}</code> — {f.name}: {f.error}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="manifest-tabs">
              {(
                [
                  ['hero', `Héroes (${manifest.data.summary.heroes})`],
                  ['gear', `Gear (${manifest.data.summary.gear})`],
                  ['crest', `Crests (${manifest.data.summary.crests})`],
                ] as const
              ).map(([kind, label]) => (
                <button
                  key={kind}
                  type="button"
                  className={`tab-btn${openKind === kind ? ' is-active' : ''}`}
                  aria-pressed={openKind === kind}
                  onClick={() => setOpenKind(kind)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="manifest-table-wrap">
              <table className="data-table manifest-table">
                <thead>
                  <tr>
                    <th>Sprite</th>
                    <th>Clave</th>
                    <th>Archivo local</th>
                    <th>Origen</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.values(manifest.data.assets)
                    .filter((asset) => asset.kind === openKind)
                    .map((asset) => (
                      <tr key={asset.key}>
                        <td>
                          <div className="manifest-thumb">
                            <img
                              src={`/${asset.localPath}`}
                              alt={asset.name}
                              loading="lazy"
                              onError={(event) => {
                                event.currentTarget.style.visibility = 'hidden';
                              }}
                            />
                          </div>
                          <span className="manifest-name">{asset.name}</span>
                        </td>
                        <td>
                          <code>{asset.key}</code>
                        </td>
                        <td>
                          <code>public/{asset.localPath}</code>
                        </td>
                        <td>{asset.source}</td>
                        <td>
                          <Badge tone={asset.status === 'downloaded' ? 'success' : 'danger'}>
                            {asset.status === 'downloaded' ? 'DESCARGADO' : 'FALLIDO'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <p className="snapshot-foot">
              Todos los sprites son archivos originales descargados a <code>public/assets/</code>. Si un asset falla o
              falta, la tarjeta muestra “SPRITE NO DISP.” y puedes cargar un recorte local desde la propia tarjeta.
            </p>
          </>
        )}
      </section>

      <section className="panel sources-panel" aria-labelledby="sources-title">
        <PanelTitle index="E" aside={<span className="panel-title__meta">{totalSources} FUENTES CONSULTADAS</span>}>
          <span id="sources-title">FUENTES ENLAZADAS</span>
        </PanelTitle>

        <div className="sources-groups">
          {SOURCE_CATEGORIES.map((category) => {
            const list = SOURCES.filter((source) => source.category === category);
            if (list.length === 0) return null;
            return (
              <div key={category} className="source-group">
                <h3 className="source-group__title">{category.toUpperCase()}</h3>
                <ul className="source-list">
                  {list.map((source) => (
                    <li key={source.id} className={`source-item source-item--${source.type}`}>
                      <div className="source-item__head">
                        <a href={source.url} target="_blank" rel="noreferrer noopener">
                          {source.title}
                        </a>
                        <span className="source-item__checked">consultado {source.checked}</span>
                      </div>
                      <p>{source.usedFor}</p>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <p className="view-footnote">
          Nota: las páginas de Roblox y las APIs oficiales son la única fuente primaria del juego. Fandom, Pixel Index,
          animepixellegends-org.com y las guías son fuentes de fans o de terceros y se citan como secundarias.
        </p>
      </section>
    </div>
  );
}
