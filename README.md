# Anime Pixel Legends Companion

Aplicación web estática (Vite + React 19 + TypeScript) para gestionar el equipo, el equipamiento objetivo, el farmeo y los recursos de una cuenta de **Anime Pixel Legends** (Roblox, FairsGames). Toda la interfaz está en español y usa una estética pixel-art RPG retro con la paleta y tipografías del brief.

> Guía personal no oficial. No está afiliada a FairsGames ni a Roblox.

## Vistas

| Ruta | Vista | Contenido |
| --- | --- | --- |
| `#/equipo` | Equipo | Resumen de cuenta, sinergia **Two Strays**, 4 slots con sprite, rol, elemento, `[AWK]`, comparativa `[ACTUAL]` vs `[OBJETIVO]` y crest objetivo. El Slot 2 alterna entre **Crimson Hound** y **Leona carmesí** (Crimson Lioness); al activar Leona, Two Strays se marca inactiva. |
| `#/objetos` | Objetos y Obtención | Catálogo de objetivos con filtros por estado (Todos / Pendientes / Obtenidos), rareza (Mítico / Legendario) y método (Drop / Craft). Ubicación, subasta, coste de Herrero, toggle de obtenido y regla destacada: los Míticos no se fabrican. |
| `#/farmeo` | Calculadora de Farmeo | Selector de etapa (por defecto `2-5 · Puerta de la mazmorra · Pesadilla · The Boss Room`), contador de runs (`-1`, `+1`, `+10`, Reset y edición directa), minutos por run editables y cálculo en tiempo real de `1 − (1 − p)^n`, gemas, fragmentos, mineral y tiempo. |
| `#/recursos` | Recursos | Gemas editables, fragmentos por mapa con barra de progreso hacia 150, intentos de crafteo y resto, y panel dinámico de **Yoru** (359 fragmentos de Marine Steel → 2 intentos). |
| `#/fuentes` | Fuentes y Actualidad | Instantánea oficial de Roblox (17 dic 2026), cronología de parches, notas de verificación, estado de `manifest.json` y fuentes enlazadas. |

## Persistencia (`localStorage`)

| Clave | Contenido |
| --- | --- |
| `apl.v1.items` | `Record<id, boolean>` de objetos marcados como obtenidos. |
| `apl.v1.fragments` | Fragmentos por mapa. |
| `apl.v1.gems` | Gemas (inicial 408.000). |
| `apl.v1.runs` | Runs de la calculadora (inicial 50). |
| `apl.v1.minutes` | Minutos por run (inicial 1). |
| `apl.v1.stage` | Etapa seleccionada (inicial `2-5`). |
| `apl.v1.slot2view` | Vista del Slot 2: `crimson` o `leona`. |
| `apl.v1.sprites` | Sprites locales subidos por tarjeta como Data URL. |

El botón **REINICIAR PROGRESO** del pie restaura los valores iniciales sin borrar los sprites locales.

## Pipeline de imágenes

- `scripts/fetch-assets.mjs` descarga los sprites originales a `public/assets/heroes`, `public/assets/gear` y `public/assets/crests`, y escribe `public/assets/manifest.json` y `public/assets/CREDITS.md`.
- Héroes y gear: PNG originales de la [Anime Pixel Legends Wiki (Fandom)](https://anime-pixel-legends.fandom.com/). Las URLs se resuelven con la API MediaWiki; la descarga usa `images.weserv.nl` porque `static.wikia.nocookie.net` bloquea clientes sin navegador con Cloudflare.
- Crests: WEBP originales de [animepixellegends-org.com/crests](https://animepixellegends-org.com/crests).
- No se genera arte ni placeholders geométricos. Si un asset faltara, el manifest lo registra en `failed` y la tarjeta muestra `SPRITE NO DISP.`; cada tarjeta permite además cargar un recorte local (Data URL en `localStorage`).
- Todos los sprites llevan `image-rendering: pixelated; image-rendering: crisp-edges;`.

## Comandos

```bash
npm install
npm run dev              # servidor de desarrollo en http://localhost:5173
npm run build            # comprobación TypeScript + build de producción en dist/
npm run preview          # sirve dist/ en http://localhost:4173
npm run assets           # vuelve a descargar los sprites y regenera el manifest
npm run verify:assets    # verifica manifest + archivos en disco
npm run verify:assets -- --url=http://localhost:4173   # verifica además HTTP 200 de cada /assets/...
```

## Estructura

```
public/assets/            sprites originales + manifest.json + CREDITS.md
scripts/fetch-assets.mjs  pipeline de descarga reproducible
scripts/verify-assets.mjs verificación de integridad y rutas HTTP
src/data/gameData.ts      datos tipados: cuenta, equipo, catálogo, mapas, drop rates, fuentes
src/state/AppContext.tsx  sprites locales en localStorage + toasts
src/hooks/                usePersistentState + conversión de imagen a Data URL
src/components/           SpriteFrame, Badge, Segmented, PanelTitle, ProgressBar
src/views/                EquipoView, ObjetosView, FarmeoView, RecursosView, FuentesView
src/styles/               base.css, views.css, extra.css (importados desde styles.css)
```

## Datos y verificación

- Datos de cuenta: poder 117.447, Mundo 1 completo (Normal / Difícil / Pesadilla), Asaltos 1 y 2 en Normal/Difícil y Asalto 3 en Normal, 408.000 gemas y los fragmentos indicados por mapa.
- Probabilidades de Pesadilla x-5 usadas en la calculadora: Boss (Mítico 0,3% · Legendario 25% · Épico 15%), Elite (0,2% · 15% · 15%), Fodder (0,01% · 3% · 15%). Recompensa por run de 3 estrellas: +30 fragmentos, +18 mineral, +450 gemas.
- Los objetos Míticos se tratan según la regla de la cuenta: solo drop directo o Casa de Subastas, no fabricables en el Herrero. La vista Fuentes documenta la discrepancia con Fandom sobre High Shaman Crown.
- Nombres de gear: se muestra el nombre usado en la cuenta y el alias renombrado de Fandom (Ulquiorra Horn Helm → Palehorn Helm, Adolla Insect Core → Cinder Insect Core, Yoru → Nightfall Greatsword, etc.).
- Revisión de datos y fuentes: 17 de diciembre de 2026. El detalle está en `#/fuentes` y en `public/assets/CREDITS.md`.
