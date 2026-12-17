import { useCallback, useEffect, useMemo, useState } from 'react';
import { ACCOUNT, DEFAULT_STAGE_ID, FARM_DEFAULTS, INITIAL_FRAGMENTS } from './data/gameData';
import { CREST_BY_ID, GEAR_BY_ID, HERO_BY_ID, TEAM_UP_BY_ID, type Hero } from './data/db';
import { usePersistentState } from './hooks/usePersistentState';
import { fmtInt } from './lib/format';
import {
  addHeroToTeam,
  defaultBuilderState,
  sanitizeBuilderState,
  type BuilderState,
  type HeroBuildState,
} from './lib/teamEngine';
import { AppProvider, useApp } from './state/AppContext';
import { EquipoView, type Slot2View } from './views/EquipoView';
import { ObjetosView } from './views/ObjetosView';
import { FarmeoView } from './views/FarmeoView';
import { RecursosView } from './views/RecursosView';
import { FuentesView } from './views/FuentesView';
import { CreadorView } from './views/CreadorView';
import { HeroesView } from './views/HeroesView';
import { HeroDetailView } from './views/HeroDetailView';
import { GearView } from './views/GearView';
import { GearDetailView } from './views/GearDetailView';
import { CrestsView } from './views/CrestsView';
import { CrestDetailView } from './views/CrestDetailView';
import { CombosView } from './views/CombosView';

type NavId = 'equipo' | 'creador' | 'heroes' | 'gear' | 'crests' | 'combos' | 'objetos' | 'farmeo' | 'recursos' | 'fuentes';
type PageId = NavId | 'hero' | 'gear-detail' | 'crest-detail';

const NAV_ITEMS: Array<{ id: NavId; index: string; label: string; short: string }> = [
  { id: 'equipo', index: '01', label: 'EQUIPO', short: 'Equipo' },
  { id: 'creador', index: '02', label: 'CREADOR', short: 'Creador' },
  { id: 'heroes', index: '03', label: 'HÉROES', short: 'Héroes' },
  { id: 'gear', index: '04', label: 'GEAR', short: 'Gear' },
  { id: 'crests', index: '05', label: 'CRESTS', short: 'Crests' },
  { id: 'combos', index: '06', label: 'COMBOS', short: 'Combos' },
  { id: 'objetos', index: '07', label: 'OBJETIVOS', short: 'Objetivos' },
  { id: 'farmeo', index: '08', label: 'FARMEO', short: 'Farmeo' },
  { id: 'recursos', index: '09', label: 'RECURSOS', short: 'Recursos' },
  { id: 'fuentes', index: '10', label: 'FUENTES', short: 'Fuentes' },
];

const KEYS = {
  items: 'apl.v1.items',
  fragments: 'apl.v1.fragments',
  gems: 'apl.v1.gems',
  runs: 'apl.v1.runs',
  minutes: 'apl.v1.minutes',
  stage: 'apl.v1.stage',
  slot2View: 'apl.v1.slot2view',
  builder: 'apl.v2.builder',
} as const;

interface Route {
  page: PageId;
  slug: string | null;
  nav: NavId;
}

function parseHash(hash: string): Route {
  const clean = hash.replace(/^#\/?/, '').split('?')[0].toLowerCase();
  const parts = clean.split('/').filter(Boolean).map((p) => {
    try {
      return decodeURIComponent(p);
    } catch {
      return p;
    }
  });
  const [first, second] = parts;
  switch (first) {
    case 'creador':
      return { page: 'creador', slug: null, nav: 'creador' };
    case 'heroes':
      return second ? { page: 'hero', slug: second, nav: 'heroes' } : { page: 'heroes', slug: null, nav: 'heroes' };
    case 'gear':
      return second ? { page: 'gear-detail', slug: second, nav: 'gear' } : { page: 'gear', slug: null, nav: 'gear' };
    case 'crests':
      return second ? { page: 'crest-detail', slug: second, nav: 'crests' } : { page: 'crests', slug: null, nav: 'crests' };
    case 'combos':
      return { page: 'combos', slug: null, nav: 'combos' };
    case 'objetos':
      return { page: 'objetos', slug: null, nav: 'objetos' };
    case 'farmeo':
      return { page: 'farmeo', slug: null, nav: 'farmeo' };
    case 'recursos':
      return { page: 'recursos', slug: null, nav: 'recursos' };
    case 'fuentes':
      return { page: 'fuentes', slug: null, nav: 'fuentes' };
    case 'equipo':
      return { page: 'equipo', slug: null, nav: 'equipo' };
    default:
      return { page: 'equipo', slug: null, nav: 'equipo' };
  }
}

function useHashRoute(): [Route, (path: string) => void] {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const navigate = useCallback((path: string) => {
    const target = `#/${path.replace(/^#\/?/, '')}`;
    if (window.location.hash !== target) {
      window.location.hash = target;
    }
    setRoute(parseHash(target));
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return [route, navigate];
}

function mergeFragments(stored: Record<string, number> | null): Record<string, number> {
  const base: Record<string, number> = { ...INITIAL_FRAGMENTS };
  if (stored && typeof stored === 'object') {
    for (const [id, value] of Object.entries(stored)) {
      if (id in base && typeof value === 'number' && Number.isFinite(value)) {
        base[id] = Math.max(0, Math.round(value));
      }
    }
  }
  return base;
}

function emptySlot(): HeroBuildState {
  return { heroId: null, level: 80, gear: [{ gearId: null, plus: 0 }, { gearId: null, plus: 0 }], crestId: null };
}

function NotFound({ message, actionLabel, onAction }: { message: string; actionLabel: string; onAction: () => void }) {
  return (
    <section className="view">
      <div className="panel empty-state">
        <p className="pixel-heading" style={{ marginBottom: 0 }}>
          NO ENCONTRADO
        </p>
        <p>{message}</p>
        <button type="button" className="btn btn--primary btn--small" onClick={onAction}>
          {actionLabel}
        </button>
      </div>
    </section>
  );
}

function Shell() {
  const [route, navigate] = useHashRoute();
  const { sprites, notify } = useApp();
  const [storageOk, setStorageOk] = useState(true);

  const [itemsObtained, setItemsObtained, itemsStorageOk] = usePersistentState<Record<string, boolean>>(KEYS.items, {});
  const [fragments, setFragments, fragmentsStorageOk] = usePersistentState<Record<string, number>>(KEYS.fragments, () =>
    mergeFragments(null),
  );
  const [gems, setGems, gemsStorageOk] = usePersistentState<number>(KEYS.gems, ACCOUNT.initialGems);
  const [runs, setRuns, runsStorageOk] = usePersistentState<number>(KEYS.runs, FARM_DEFAULTS.runs);
  const [minutes, setMinutes, minutesStorageOk] = usePersistentState<number>(KEYS.minutes, FARM_DEFAULTS.minutesPerRun);
  const [stageId, setStageId, stageStorageOk] = usePersistentState<string>(KEYS.stage, DEFAULT_STAGE_ID);
  const [slot2View, setSlot2View, slotStorageOk] = usePersistentState<Slot2View>(KEYS.slot2View, 'crimson');
  const [builderRaw, setBuilderRaw, builderStorageOk] = usePersistentState<BuilderState>(
    KEYS.builder,
    defaultBuilderState,
  );

  const builder = useMemo(() => sanitizeBuilderState(builderRaw), [builderRaw]);
  const updateBuilder = useCallback(
    (updater: (prev: BuilderState) => BuilderState) => {
      setBuilderRaw((prev) => updater(sanitizeBuilderState(prev)));
    },
    [setBuilderRaw],
  );

  useEffect(() => {
    const ok =
      itemsStorageOk &&
      fragmentsStorageOk &&
      gemsStorageOk &&
      runsStorageOk &&
      minutesStorageOk &&
      stageStorageOk &&
      slotStorageOk &&
      builderStorageOk;
    setStorageOk(ok);
  }, [
    itemsStorageOk,
    fragmentsStorageOk,
    gemsStorageOk,
    runsStorageOk,
    minutesStorageOk,
    stageStorageOk,
    slotStorageOk,
    builderStorageOk,
  ]);

  useEffect(() => {
    if (!window.location.hash) {
      window.history.replaceState(null, '', '#/equipo');
    }
  }, []);

  useEffect(() => {
    const names: Record<PageId, string> = {
      equipo: 'Equipo',
      creador: 'Creador de equipo',
      heroes: 'Héroes',
      hero: 'Ficha de héroe',
      gear: 'Objetos y gear',
      'gear-detail': 'Ficha de objeto',
      crests: 'Crests',
      'crest-detail': 'Ficha de crest',
      combos: 'Combinaciones',
      objetos: 'Objetivos',
      farmeo: 'Calculadora de farmeo',
      recursos: 'Recursos',
      fuentes: 'Fuentes y actualidad',
    };
    document.title = `${names[route.page]} · Anime Pixel Legends Companion`;
  }, [route.page]);

  const toggleItem = useCallback(
    (id: string) => {
      setItemsObtained((prev) => ({ ...prev, [id]: !prev[id] }));
    },
    [setItemsObtained],
  );

  const resetProgress = () => {
    const ok = window.confirm(
      '¿Reiniciar el progreso guardado? Se restauran objetos, fragmentos, gemas, runs, minutos, etapa, vista del Slot 2 y el equipo del creador. Los sprites locales no se borran.',
    );
    if (!ok) return;
    setItemsObtained({});
    setFragments(mergeFragments(null));
    setGems(ACCOUNT.initialGems);
    setRuns(FARM_DEFAULTS.runs);
    setMinutes(FARM_DEFAULTS.minutesPerRun);
    setStageId(DEFAULT_STAGE_ID);
    setSlot2View('crimson');
    setBuilderRaw(defaultBuilderState());
  };

  /* ----------------------------- Navegación v2 ---------------------------- */

  const openHero = useCallback((heroId: string) => navigate(`heroes/${heroId}`), [navigate]);
  const openGear = useCallback((gearId: string) => navigate(`gear/${gearId}`), [navigate]);
  const openCrest = useCallback((crestId: string) => navigate(`crests/${crestId}`), [navigate]);

  const addHero = useCallback(
    (heroId: string) => {
      const hero = HERO_BY_ID[heroId];
      if (!hero) return;
      const res = addHeroToTeam(builder, heroId);
      if (res.unchanged) {
        notify(`${hero.name} ya ocupa el slot ${res.slot + 1} de tu equipo.`, 'info');
        return;
      }
      updateBuilder(() => res.state);
      const label = hero.isAwakened ? `${hero.name} [AWK]` : hero.name;
      if (res.action === 'added') {
        notify(`${label} añadido al slot ${res.slot + 1} del equipo.`, 'success');
      } else if (res.action === 'switched') {
        notify(`Slot ${res.slot + 1}: cambiado a ${label}.`, 'success');
      } else {
        const prev = res.previous ? ` (sustituye a ${res.previous.name})` : '';
        notify(`Slot ${res.slot + 1}: ${label} añadido${prev}.`, 'success');
      }
    },
    [builder, notify, updateBuilder],
  );

  const removeHero = useCallback(
    (heroId: string) => {
      const hero = HERO_BY_ID[heroId];
      if (!hero) return;
      let removed = false;
      updateBuilder((prev) => {
        const heroes = prev.heroes.map((h) => (h.heroId === heroId ? emptySlot() : h));
        removed = heroes.some((h, i) => h !== prev.heroes[i]);
        return { ...prev, heroes };
      });
      if (removed) notify(`${hero.name} quitado del equipo.`, 'info');
    },
    [notify, updateBuilder],
  );

  const completeCombo = useCallback(
    (teamUpId: string) => {
      const tu = TEAM_UP_BY_ID[teamUpId];
      if (!tu) return;
      let next = sanitizeBuilderState(builder);
      for (const slug of tu.heroSlugs) {
        const hero = HERO_BY_ID[slug];
        if (!hero) continue;
        const already = next.heroes.some((h) => h.heroId && HERO_BY_ID[h.heroId]?.baseSlug === slug);
        if (already) continue;
        next = addHeroToTeam(next, slug).state;
      }
      updateBuilder(() => next);
      notify(`Combo montado en el creador: ${tu.name} (${tu.heroes.join(' + ')}).`, 'success');
      navigate('creador');
    },
    [builder, navigate, notify, updateBuilder],
  );

  const activeNav = NAV_ITEMS.find((r) => r.id === route.nav) ?? NAV_ITEMS[0];
  const customSprites = Object.keys(sprites).length;

  const renderPage = () => {
    switch (route.page) {
      case 'equipo':
        return <EquipoView slot2View={slot2View} onSlot2ViewChange={setSlot2View} />;
      case 'creador':
        return (
          <CreadorView
            state={builder}
            onChange={updateBuilder}
            onOpenHero={openHero}
            onOpenCrest={openCrest}
            notify={notify}
          />
        );
      case 'heroes':
        return <HeroesView state={builder} onOpenHero={openHero} onAddHero={addHero} />;
      case 'hero': {
        const hero: Hero | undefined = route.slug ? HERO_BY_ID[route.slug] : undefined;
        if (!hero) {
          return (
            <NotFound
              message={`No existe ningún héroe con el identificador “${route.slug}”.`}
              actionLabel="VOLVER A HÉROES"
              onAction={() => navigate('heroes')}
            />
          );
        }
        return (
          <HeroDetailView
            key={hero.id}
            hero={hero}
            state={builder}
            onOpenHero={openHero}
            onAddHero={addHero}
            onRemoveHero={removeHero}
            onOpenGear={openGear}
            onOpenCrest={openCrest}
            onNavigate={navigate}
          />
        );
      }
      case 'gear':
        return <GearView state={builder} onOpenGear={openGear} />;
      case 'gear-detail': {
        const gear = route.slug ? GEAR_BY_ID[route.slug] : undefined;
        if (!gear) {
          return (
            <NotFound
              message={`No existe ningún objeto con el identificador “${route.slug}”.`}
              actionLabel="VOLVER A OBJETOS"
              onAction={() => navigate('gear')}
            />
          );
        }
        return <GearDetailView key={gear.id} gear={gear} state={builder} onOpenHero={openHero} onNavigate={navigate} />;
      }
      case 'crests':
        return <CrestsView state={builder} onOpenCrest={openCrest} />;
      case 'crest-detail': {
        const crest = route.slug ? CREST_BY_ID[route.slug] : undefined;
        if (!crest) {
          return (
            <NotFound
              message={`No existe ninguna crest con el identificador “${route.slug}”.`}
              actionLabel="VOLVER A CRESTS"
              onAction={() => navigate('crests')}
            />
          );
        }
        return <CrestDetailView key={crest.id} crest={crest} state={builder} onOpenHero={openHero} onNavigate={navigate} />;
      }
      case 'combos':
        return <CombosView state={builder} onOpenHero={openHero} onCompleteCombo={completeCombo} />;
      case 'objetos':
        return <ObjetosView itemsObtained={itemsObtained} onToggleItem={toggleItem} fragments={fragments} />;
      case 'farmeo':
        return (
          <FarmeoView
            runs={runs}
            setRuns={setRuns}
            minutes={minutes}
            setMinutes={setMinutes}
            stageId={stageId}
            setStageId={setStageId}
          />
        );
      case 'recursos':
        return <RecursosView gems={gems} setGems={setGems} fragments={fragments} setFragments={setFragments} />;
      case 'fuentes':
        return <FuentesView />;
      default:
        return null;
    }
  };

  return (
    <div className="app-shell">
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>

      <header className="site-header">
        <div className="site-header__inner">
          <a
            className="brand"
            href="#/equipo"
            onClick={(event) => {
              event.preventDefault();
              navigate('equipo');
            }}
          >
            <span className="brand__mark" aria-hidden="true">
              <span className="brand__px brand__px--a" />
              <span className="brand__px brand__px--b" />
              <span className="brand__px brand__px--c" />
              <span className="brand__px brand__px--d" />
            </span>
            <span className="brand__text">
              <span className="brand__title">ANIME PIXEL LEGENDS</span>
              <span className="brand__sub">COMPANION · GUÍA DE CUENTA</span>
            </span>
          </a>

          <div className="header-stats" aria-label="Resumen rápido de cuenta">
            <div className="header-stat">
              <span>PODER</span>
              <strong>{ACCOUNT.powerLabel}</strong>
            </div>
            <div className="header-stat">
              <span>GEMAS</span>
              <strong>{fmtInt(gems)}</strong>
            </div>
            <div className="header-stat header-stat--optional">
              <span>SPRITES LOCALES</span>
              <strong>{customSprites}</strong>
            </div>
          </div>
        </div>

        <nav className="main-nav" aria-label="Vistas principales">
          <div className="main-nav__inner">
            {NAV_ITEMS.map((r) => (
              <a
                key={r.id}
                href={`#/${r.id}`}
                className={`nav-tab${route.nav === r.id ? ' is-active' : ''}`}
                aria-current={route.nav === r.id ? 'page' : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  navigate(r.id);
                }}
              >
                <span className="nav-tab__index">{r.index}</span>
                {r.label}
              </a>
            ))}
          </div>
        </nav>
      </header>

      {!storageOk && (
        <div className="storage-warning" role="alert">
          <strong>ALMACENAMIENTO NO DISPONIBLE:</strong> el navegador está bloqueando localStorage. La app funciona,
          pero los cambios no se conservarán al recargar.
        </div>
      )}

      <main id="contenido" className="site-main" tabIndex={-1}>
        <div className="breadcrumb" aria-hidden="true">
          <span>ANIME PIXEL LEGENDS // COMPANION</span>
          <span className="breadcrumb__sep">/</span>
          <span className="breadcrumb__current">
            {activeNav.index} · {activeNav.label}
            {route.slug ? ` / ${route.slug}` : ''}
          </span>
        </div>

        {renderPage()}
      </main>

      <footer className="site-footer">
        <div className="site-footer__inner">
          <div>
            <span className="site-footer__brand">ANIME PIXEL LEGENDS COMPANION</span>
            <p>
              Guía personal no oficial. No está afiliada a FairsGames ni a Roblox. Datos de cuenta aportados por el
              usuario; el resto de datos, citados en la vista Fuentes. Revisión: 17 dic 2026.
            </p>
          </div>
          <div className="site-footer__actions">
            <button type="button" className="btn btn--ghost btn--small" onClick={resetProgress}>
              REINICIAR PROGRESO
            </button>
            <button type="button" className="btn btn--ghost btn--small" onClick={() => navigate('fuentes')}>
              VER FUENTES
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
