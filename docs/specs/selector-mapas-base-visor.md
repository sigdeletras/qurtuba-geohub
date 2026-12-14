# Especificación: selector de mapas base en el visor

Estado: `accepted`; validación independiente L2 aceptada por el mantenedor el 2026-12-14. Integrada en `master` mediante PR #129 (merge `887f554`, 2026-12-14).
Feature: `selector-mapas-base-visor`.
Nivel: L2 (integra nuevos servicios externos y requiere documentar sus licencias y atribuciones).
Issue: #128.
Relacionado con: ADR 0001, ADR 0002, ADR 0006, ADR 0007; `aplicaciones-visor`; `visor-toolbar`; `lod1-noroeste-piloto`; `buscador-geolocalizador-transversal`.

## Source Feature

- `id`: `selector-mapas-base-visor`
- `area`: `gemelo-digital`
- `depends_on`: `bootstrap-tecnico`, `aplicaciones-visor`
- `status`: `accepted`
- `source`: `feature_list.json`

## Goal

El visor de Qurtuba GeoHub permite cambiar el mapa base desde la barra de herramientas en todas las aplicaciones y en el estado Explorar, tanto en vista 2D como en 3D. El visitante puede alternar entre la ortofotografía PNOA actual, OpenStreetMap y el Mapa Base oficial del IGN/CNIG sin perder la cámara, las capas superpuestas, la selección ni las mediciones en curso.

El cambio sustituye una única capa ráster base identificada de forma estable y actualiza la atribución visible a la fuente activa. El panel del selector se apila en el flujo normal de la barra y los paneles, sin superponerse al buscador, a los menús de herramientas ni a los paneles contextuales o independientes.

## Non-Goals

- Añadir estilos vectoriales, capas temáticas adicionales o mapas base personalizados.
- Cambiar el CRS, el datum, las teselas 3D PNOA o el pipeline de datos.
- Modificar funcionalmente el piloto LOD1 del Noroeste o las mediciones 2D/3D.
- Guardar la preferencia entre sesiones o sincronizarla con la URL.
- Añadir dependencias, servidores, bases de datos o servicios dinámicos propios.
- Registrar nuevas fuentes de datos del Catastro, MDT02 o el pipeline.

## Job Story

Cuando estoy explorando o midiendo sobre el mapa,
quiero cambiar entre la ortofoto, un mapa de calles y un mapa base oficial desde la barra de herramientas,
para orientarme o leer mejor las capas superpuestas sin perder mi encuadre ni el trabajo en curso.

## Users And Permissions

- **Visitante:** abre y cierra el selector, elige un mapa base y sigue navegando sin registro ni permisos.
- **Persona que mide o consulta el LOD1:** cambia el fondo sin perder selección, mediciones ni temática.
- **Mantenedor:** aprueba las fuentes, licencias y atribuciones y valida el resultado visual y responsive.
- **Validador independiente L2:** contrasta servicios, licencias, atribuciones, apilado y pruebas en una sesión distinta.

## Acceptance Scenarios

### Scenario 1: selector disponible en todos los mapas

Given cualquier aplicación del visor (Mediciones, Edificios 3D) o el estado Explorar
When se carga el visor en vista 2D o 3D
Then la barra de herramientas muestra el botón «Mapa base» y el panel ofrece PNOA, OpenStreetMap y Mapa Base IGN/CNIG, con PNOA seleccionado por defecto.

### Scenario 2: cambio de mapa base conserva el estado

Given un mapa con cámara, resultado de búsqueda, medición en curso o edificio LOD1 seleccionado
When el visitante elige otro mapa base en el panel
Then se sustituye la capa ráster base, la nueva fuente carga sus teselas, la capa base queda por debajo de las capas superpuestas y se conservan cámara, overlays, selección, mediciones y temática.

### Scenario 3: atribución fiel a la fuente activa

Given el mapa con PNOA activo
When el visitante cambia a OpenStreetMap o al Mapa Base IGN/CNIG
Then la atribución visible muestra la fuente activa y su licencia, y deja de mostrar atribuciones de la fuente base inactiva; la atribución de herramientas (LOD1 o teselas 3D) se mantiene solo cuando corresponde.

### Scenario 4: sin superposiciones en la barra

Given el panel del selector abierto
When el visitante abre el buscador, un menú de herramientas, el panel de edificios, el panel de mediciones, la consulta 3D o el resumen LOD1
Then cada panel se apila o se coordina según su naturaleza sin tapar al otro; el selector se cierra al abrir paneles transitorios y los paneles contextuales permanecen en el flujo bajo la barra.

### Scenario 5: teclado, foco y móvil

Given el selector cerrado o abierto con teclado o dispositivo táctil
When se activa con Enter/Espacio, se elige una opción, se pulsa Escape o se hace clic fuera
Then el foco es visible, Escape cierra el panel y devuelve el foco al botón, cada opción comunica `aria-pressed`, los objetivos táctiles tienen al menos 44 px y el panel cabe en 320 px sin desbordar.

## Fuentes de mapa base y licencias

| Id | Nombre visible | Servicio | URL | Atribución | Licencia / condiciones |
|---|---|---|---|---|---|
| `pnoa` | Ortofoto PNOA | WMS del IGN, capa `OI.OrthoimageCoverage` | `https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&FORMAT=image/jpeg&TRANSPARENT=false&SRS=EPSG%3A3857&WIDTH=256&HEIGHT=256&BBOX={bbox-epsg-3857}` | PNOA · IGN · CC BY 4.0 · SCNE | CC BY 4.0; atribución al IGN y al SCNE |
| `osm` | OpenStreetMap | Tesela estándar OSM | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | © OpenStreetMap contributors · ODbL 1.0 | Datos ODbL 1.0; sujeta a la política de uso de teselas de OSM; atribución con enlace a copyright |
| `ign-base` | Mapa Base IGN/CNIG | WMTS `ign-base`, capa `IGNBaseTodo`, `GoogleMapsCompatible` | `https://www.ign.es/wmts/ign-base?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=IGNBaseTodo&STYLE=default&TILEMATRIXSET=GoogleMapsCompatible&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image%2Fjpeg` | Mapa Base · IGN/CNIG · CC BY 4.0 | CC BY 4.0; servicio oficial del IGN/CNIG |

Verificación empírica de servicios (2026-12-14): tesela OSM `12/2011/1540.png` devolvió HTTP 200 `image/png`; tesela WMTS `IGNBaseTodo` z=14, x=7974, y=6326 devolvió HTTP 200 `image/jpeg`; las capacidades WMS de PNOA y WMTS `ign-base` están accesibles. El servicio WMS `mtn-series` devolvió 404 y quedó descartado.

Las URLs se centralizan en `src/viewer-sources.ts`; las definiciones y su atribución viven en `src/viewer-basemaps.ts`. Las licencias pendientes de registro (`Catastro`, `MDT02`, `PNOA` como fuente de datos) no se modifican en esta feature, que solo documenta las condiciones de uso de los mapas base.

## Repository Research

### Files Inspected

- `src/viewer.ts`: fuente raster PNOA inicial, `AttributionControl`, barra y `.viewer-tool-stack`, coordinación de buscador, menús, LOD1 y resumen.
- `src/viewer-sources.ts`: URLs de PNOA y LOD1.
- `src/style.css`: estilos de `.viewer-toolbar`, `.viewer-tool-stack`, paneles en flujo, botones y responsive 480/700 px.
- `src/viewer-search.ts`, `src/viewer-lod1.ts`, `src/viewer-lod1-stats.ts`: apertura, cierre, Escape y foco de paneles.
- `src/viewer.test.ts`, `src/viewer-lod1.test.ts`: pruebas de estructura del shell y apilado.
- `src/apps.ts`: textos de ficha y resumen de Mediciones y Edificios 3D.
- `docs/specs/lod1-noroeste-piloto.md`: patrón de spec L2 y escenario de apilado sin superposiciones.

### Existing Patterns To Follow

- Los paneles transitorios (buscador y menús) se apilan dentro de `.viewer-tool-stack`, bajo `.viewer-toolbar`, sin posicionamiento absoluto.
- Cada control transitorio cierra los demás al abrirse mediante `onOpen` y devuelve el foco al botón con Escape.
- Los botones de barra son `<button type="button">` con `aria-expanded`/`aria-controls` o `aria-pressed`, foco visible y objetivos de 44 px.
- Las URLs de servicios externos se declaran como constantes en `src/viewer-sources.ts`.
- Las pruebas de UI usan jsdom con mapas simulados y comprueban estructura, atributos ARIA y eventos.

### Current Gaps

- La fuente base y la atribución PNOA están acopladas al inicio de `MapLibre` en `src/viewer.ts`.
- La atribución `customAttribution` del LOD1 incluye PNOA aunque el mapa base pueda cambiar.
- No existe módulo de definiciones de mapas base ni panel de selección.

## Technical Plan

- `src/viewer-sources.ts`: añadir `OSM_TILES_URL` y `IGN_BASE_WMTS_URL` junto a `PNOA_WMS_URL`.
- `src/viewer-basemaps.ts`: definir `BasemapId`, `BASEMAP_IDS`, `BASEMAPS` (id, etiqueta, descripción, fuente ráster y atribución), `DEFAULT_BASEMAP_ID`, `BASEMAP_LAYER_ID`, `BASEMAP_SOURCE_ID`, `getBasemap`, `getBasemapSource`, `applyBasemap`, `renderBasemapToggle`, `renderBasemapPanel` y `setupBasemapSelector`.
- `applyBasemap`: elimina la capa base si existe, elimina su fuente, añade la nueva fuente y la nueva capa insertándola antes de la primera capa no base para conservar el orden bajo búsqueda, mediciones y otros overlays; conserva cámara y resto del estilo.
- `src/viewer.ts`: crear el estilo inicial con la fuente y capa base del mapa por defecto; insertar el botón y el panel en barra y pila; coordinar su apertura/cierre con `setupToolMenus`, `setupViewerSearch` y `lod1StatsUi`; retirar la atribución PNOA duplicada del `customAttribution` LOD1; actualizar los mensajes de estado y error para no referirse solo a PNOA; si el mapa aún no ha terminado de cargar el estilo, diferir la aplicación de la fuente seleccionada a `style.load`/`load` (evitando «Style is not done loading») y aplicar la última selección pendiente.
- `src/style.css`: estilos del panel `.basemap-panel` en flujo con ancho máximo `min(280px, calc(100vw - 4.5rem))`, opciones con `aria-pressed`, foco visible y ajuste a 480 px.
- `src/apps.ts`: actualizar los textos de ficha que mencionan únicamente la ortofotografía PNOA para indicar que el mapa base es seleccionable (sin alterar el alcance del LOD1).
- Accesibilidad: panel con `role="group"` y `aria-label="Mapa base"`; botón con `aria-expanded` y `aria-controls="basemap-panel"`; opciones con `aria-pressed`; cierre con Escape devolviendo foco; clic exterior cierra; sin trampas de foco.
- Sin cambios en `package.json`, pipeline, CRS/datum ni teselas 3D.

## Tests And Verification

- [x] Pruebas unitarias de definiciones, URLs y atribuciones en `src/viewer-basemaps.test.ts`.
- [x] Pruebas de `applyBasemap` con mapa simulado: elimina capa/fuente anteriores, conserva el orden sobre capas superpuestas y no toca cámara ni otros estilos.
- [x] Pruebas de `setupBasemapSelector`: apertura/cierre, selección, `aria-pressed`, Escape con foco, clic exterior y coordinación `onOpen`.
- [x] Pruebas de layout en `src/viewer.test.ts` y `src/viewer-lod1.test.ts`: botón global en Explorar, Mediciones y Edificios 3D en 2D y 3D; panel dentro de `.viewer-tool-stack`; sin superposición con buscador, menús y paneles contextuales.
- [x] `npm run check`: 166 tests en verde en 18 ficheros (antes 156 en 17); `npm run build` correcto.
- [x] Gates Python: `ruff check`, `ruff format --check`, `mypy src` y `pytest` (56 tests) en verde; `./init.sh` completo correcto.
- [x] Verificación en navegador (preview local, 2026-12-14): Explorar 2D con PNOA por defecto y atribución PNOA; Mediciones 2D con herramienta de distancia activa conserva herramienta, contexto y vértice al cambiar a Mapa Base IGN; OSM carga teselas de `tile.openstreetmap.org`; en 3D se carga el WMTS `ign-base` y Teselas 3D PNOA solo aparece en 3D; en Edificios 3D (LOD1) se conservan edificios, paneles y temática y la atribución muestra LOD1 + fuente activa sin PNOA residual.
- [x] Apilado sin superposiciones verificado en navegador: barra 68–120, panel de mapa base 127–319 y panel Edificios desde 327; en Mediciones el contexto de medición empieza en 334; coordinación con buscador, menús y Resumen LOD1.
- [x] Teclado y accesibilidad: Enter y Espacio abren el panel, Escape lo cierra y devuelve el foco al botón, foco visible de 2 px, clic exterior cierra, opciones con `aria-pressed` y 49 px de alto (≥ 44 px).
- [x] Responsive comprobado a 320, 375, 700 y 1280 px sin desbordamiento horizontal ni recorte del panel.
- [x] Selección temprana antes de cargar el estilo: se difiere a `style.load`/`load`; verificado que elegir IGN durante «Cargando mapa base…» carga sus teselas sin errores de consola.

## Documentation And Evidence

- [x] Actualizar `feature_list.json` (estado `passing` tras verificaciones del implementador; `accepted` solo tras validación independiente L2), `PROGRESS.md` (sesión 074 y evidencias) y la ficha de las aplicaciones.
- [x] La validación independiente L2 se realizó en sesión distinta y fue aceptada por el mantenedor el 2026-12-14; la aprobación e integración de la PR corresponden al mantenedor.
- [x] Validación independiente L2 y paso a `accepted`.

## Checklist

- [x] Feature registrada en `feature_list.json` y especificación versionada.
- [x] Selector visible en Explorar, Mediciones y Edificios 3D, en 2D y 3D.
- [x] Tres fuentes disponibles: PNOA, OpenStreetMap y Mapa Base IGN/CNIG.
- [x] Sustitución de fuente sin perder cámara, overlays, selección ni mediciones.
- [x] Atribución dinámica por fuente activa y sin atribuciones falsas de fuentes inactivas.
- [x] Panel apilado sin superposiciones y coordinado con buscador, menús y paneles.
- [x] Accesibilidad, teclado, foco visible y responsive comprobados.
- [x] Pruebas frontend nuevas y `npm run check` en verde.
- [x] `npm run build`, gates Python y `./init.sh` correctos.
- [x] `PROGRESS.md` actualizado con evidencias y riesgos/pendientes.
- [x] Validación independiente L2 completada y aceptada para `accepted`.
