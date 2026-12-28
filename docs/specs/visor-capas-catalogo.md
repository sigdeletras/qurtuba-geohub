# Feature Implementation Spec: Cargar y gestionar capas del catálogo en el visor

## Source Feature

- `id`: `visor-capas-catalogo`
- `area`: `catalogo`
- `depends_on`: `visor-unico-capacidades`, `publicar-dataset-estatico`
- `status`: `not_started`
- `source`: `feature_list.json`
- Issue: [#165](https://github.com/sigdeletras/qurtuba-geohub/issues/165)
- Nivel propuesto: L1 (MapLibre 2D, GeoJSON en WGS84, sin cambios de CRS, datos ni arquitectura). Sujeto a aprobación humana del alcance.
- Dependencias: ambas están `passing`/`in_progress`, no `accepted`. La implementación no comienza hasta la aprobación de esta especificación y la autorización expresa del solapamiento.

## Goal

Permitir cargar recursos del catálogo municipal directamente desde el visor y gestionarlos como capas, sin salir a `catalogo.html`. Dos piezas:

1. **Herramienta «Catálogo»**: panel compacto de la barra de herramientas con búsqueda por texto, filtros, listado de datasets con sus recursos y acción «Cargar capa».
2. **Panel «Capas cargadas»**: lista de las capas del catálogo cargadas, con mostrar/ocultar, cambiar orden, información, ficha completa, descarga y simbología, además de quitar la capa.

Sustituye la capa única de `?catalogo=` (PR #164) por un conjunto de capas; el parámetro sigue cargando una capa.

## Non-Goals

- Sin simbología editable (color, grosor, opacidad); solo se visualiza la actual. (Color de relleno y contorno: ver `visor-capas-catalogo-gestion`.)
- Sin nuevas fuentes ni datasets, sin descargas de datos externos, sin servidor ni base de datos.
- Sin reordenación respecto a PNOA 3D y LOD1: viven en el overlay de deck.gl y mantienen su regla actual (ADR 0002, `visor-unico-capacidades`).
- Sin capas del catálogo en vista 3D si el encaje con el overlay no es verificable en esta feature (ver Unknowns).
- Sin identificación de entidades (popup de atributos; ver `visor-capas-catalogo-gestion`), estilos por atributo ni consultas espaciales.
- Sin persistir visibilidad ni orden entre sesiones.
- No duplica el listado completo: la versión de página completa sigue siendo `catalogo.html`.

## Job Story

Cuando exploro Córdoba en el visor,
quiero buscar datasets del catálogo y cargar varias capas, y gestionarlas desde una lista,
para combinarlas, ordenarlas, consultarlas y descargarlas sin salir del mapa.

## Users And Permissions

- Persona visitante: lectura; no requiere autenticación. Carga, oculta, ordena y quita capas solo en su sesión.

## Acceptance Scenarios

### Scenario 1: Buscar y cargar
Given el visor abierto en 2D
When abro «Catálogo», busco «taxi» y pulso «Cargar capa» en «Paradas de Taxi»
Then la capa aparece en el mapa, el recurso figura en «Capas cargadas» y marcado como cargado en el catálogo.

> Nota de vigencia (2026-12-27, #209): cargar una capa desde el panel ya no encuadra el mapa; se conservan el encuadre y la vista 2D/3D. Si la capa queda fuera del encuadre actual no se muestra ningún aviso: el botón «Centrar» de «Capas cargadas» lleva a su extensión (conservando inclinación y giro). La carga por URL (`?cat=`) sí encuadra la unión de las capas.

### Scenario 2: Filtros
Given el panel «Catálogo» abierto
When combino una temática y una licencia, o un rango de fechas
Then el listado muestra solo los datasets coincidentes con el mismo comportamiento que `catalogo.html` y un recuento anunciado con `aria-live`.

### Scenario 3: Varias capas y orden
Given dos o más capas cargadas
When subo o bajo una capa con los botones de orden
Then el orden de dibujo del mapa y el de la lista cambian de forma coherente; el orden no afecta a PNOA 3D ni LOD1.

### Scenario 4: Mostrar/ocultar y quitar
Given una capa cargada
When la oculto, la muestro o la quito
Then el mapa y la lista se actualizan sin recargar datos ya descargados, el estado se anuncia y quitar libera la fuente y las capas de MapLibre.

### Scenario 5: Info, ficha, descarga y simbología
Given una capa cargada
When abro su información
Then veo dataset, productor, licencia, atribución, entidades y fecha, la simbología (color y tipo de geometría), un enlace a la ficha completa (`catalogo.html?dataset=…`) y la descarga del GeoJSON original.

### Scenario 6: URL y compatibilidad
Given la URL `visor.html?catalogo=ecoparques/ecoparques-visualizacion`
When se abre el visor
Then se carga esa capa; con `?catalogo=a/b,c/d` se cargan ambas en ese orden. Una referencia inexistente informa sin romper el visor. La URL refleja las capas cargadas.

### Scenario 7: Error y estado vacío
Given un fallo de red al cargar un GeoJSON
When pulso «Cargar capa»
Then se muestra un error accionable y la capa no queda a medias; sin capas, el panel muestra un estado vacío con acceso al catálogo.

### Scenario 8: Coordinación y accesibilidad
Given buscador, mapa base, menús, paneles LOD1 y mediciones
When abro «Catálogo» o «Capas cargadas»
Then se cierran los paneles incompatibles según el patrón vigente, sin superposiciones a 320, 375, 768 y 1280 px, con foco visible, `aria-expanded`/`aria-pressed`, Escape, objetivos táctiles adecuados y la lista como alternativa textual al mapa.

## Repository Research

### Files Inspected
- `src/viewer-catalog-layer.ts` — capa única actual (`CATALOGO_SOURCE_ID` fijo, aviso, fitBounds); se generaliza.
- `src/catalogo-data.ts`, `src/catalogo.ts` — modelo, `filtrarDatasets`, `buscarRecurso`, URLs; reutilizar sin duplicar.
- `src/viewer.ts` — `renderToolDock`, `setupToolMenus`, paneles apilados en `.viewer-tool-stack`, `sincronizarAtribucion`, normalización de URL con `?catalogo=`.
- `src/viewer-capabilities.ts` — `MENUS`, `HERRAMIENTAS`, `CapaId`, URLs canónicas.
- `src/viewer-basemaps.ts` — `applyBasemap` conserva capas superpuestas.
- `src/style.css`, `DESIGN.md` — tokens y patrones de panel.
- `docs/specs/visor-unico-capacidades.md`, `docs/specs/selector-mapas-base-visor.md` — reglas de coordinación de paneles (por revisar en implementación).

### Existing Patterns To Follow
- Herramientas de la barra con panel apilado y coordinación `onOpen`/`close` (buscador, mapa base, menús).
- Funciones puras y testeables en módulos separados; `npm run check` como gate.
- Escapado HTML de datos; GeoJSON servido desde `public/data/catalogo/` y descargable sin modificar.

### Current Gaps
- La capa del catálogo usa ids fijos; no admite varias.
- No hay gestión de orden ni visibilidad; no existe herramienta de catálogo en el visor.
- No hay harness E2E persistente; la verificación en navegador es manual con Playwright temporal.

## Technical Approach

- **Estado**: módulo `viewer-catalog-layers.ts` con una lista ordenada de capas `{datasetId, recursoId, visible}`, funciones puras (`cargar`, `quitar`, `mover`, `alternar`, serialización a/desde `?catalogo=`) y un controlador que sincroniza MapLibre.
- **MapLibre**: un source y hasta tres layers por recurso con ids derivados (`catalogo:<dataset>/<recurso>:fill|line|circle`); orden con `moveLayer`; ocultar con `visibility`. Se inserta por encima del mapa base y de forma estable respecto al resto de capas del visor. Caché de GeoJSON ya descargado.
- **UI**: botón «Catálogo» y botón «Capas cargadas» (con contador) en la barra; paneles en `.viewer-tool-stack`. El panel «Catálogo» reutiliza `filtrarDatasets` y las opciones de filtro de `catalogo-data.ts`; versión compacta de búsqueda + filtros desplegables + listado. Cada capa muestra un control de información desplegable con leyenda.
- **Compatibilidad**: `?catalogo=` admite lista separada por comas; el aviso de capa única se sustituye por el panel. Atribución: incluir la del productor mientras haya capas visibles.
- No se añaden dependencias.

## Expected File Changes

- `src/viewer-catalog-layers.ts` (+ `.test.ts`) — create; estado, orden, URL y sincronización con MapLibre.
- `src/viewer-catalog-panels.ts` (+ test) — create; render y eventos de «Catálogo» y «Capas cargadas».
- `src/viewer-catalog-layer.ts` — modify/remove; absorbido por los módulos nuevos.
- `src/viewer.ts` — modify; botones, paneles, coordinación y URL.
- `src/viewer-capabilities.ts` — modify solo si se registran las herramientas.
- `src/catalogo-data.ts` — modify mínimo (reutilización de filtros/opciones).
- `src/style.css` — modify; estilos de paneles.
- `docs/specs/visor-capas-catalogo.md`, `feature_list.json`, `PROGRESS.md` — documentación.

## Visual Design Impact

- UI involved: yes. Design source: `DESIGN.md`, tokens de `src/style.css`, paneles existentes del visor.
- Estados: panel Catálogo (vacío, resultados, sin resultados, cargando, error), lista de capas (vacía, con capas, oculta, error), responsive.
- New design artifact required: no.

## Durable Documentation Impact

- `ARCHITECTURE.md`: not needed — sin nuevas capas arquitectónicas.
- `CONSTRAINTS.md`: not needed.
- `AGENTS.md`: not needed.
- Otras: `PROGRESS.md` y `feature_list.json` (evidencia); `docs/specs/visor-unico-capacidades.md` solo si cambia la regla de coordinación de paneles.

## Implementation Plan

1. Generalizar la capa del catálogo a un gestor de varias capas con estado puro y pruebas.
2. Añadir `?catalogo=` multi-capa con serialización y compatibilidad con una capa.
3. Construir el panel «Capas cargadas» (visibilidad, orden, info, ficha, descarga, leyenda, quitar).
4. Construir el panel «Catálogo» compacto con búsqueda, filtros y «Cargar capa».
5. Integrar en la barra y coordinar con los paneles existentes; estilos responsive.
6. Verificar en navegador y actualizar documentación.

## Implementation Tasks

- [ ] Estado puro de capas: cargar, quitar, mover, alternar, límites de orden y duplicados.
- [ ] Serialización/parseo de `?catalogo=` con una o varias referencias y manejo de inválidas.
- [ ] Sincronización con MapLibre: sources/layers por recurso, `moveLayer`, `visibility`, limpieza.
- [ ] Panel «Capas cargadas» accesible con controles por capa y estado vacío.
- [ ] Panel «Catálogo» con búsqueda, filtros, listado, estado de carga/error y «Cargar capa».
- [ ] Integración en `renderToolDock` y coordinación `onOpen`/`close`.
- [ ] Atribución dinámica con capas visibles.
- [ ] Pruebas unitarias y de DOM; ajustar pruebas existentes de la barra.
- [ ] Verificación manual en Chrome a 320/375/768/1280 px y teclado.
- [ ] Actualizar `PROGRESS.md` y `feature_list.json`.

## Verification Plan

- `./init.sh`, `npm run check`, `npm run build`.
- Pruebas unitarias: orden, alternar, quitar, serialización, filtros reutilizados, render de paneles y accesibilidad básica (roles, `aria-*`).
- Navegador (Playwright temporal fuera del repo): buscar, filtrar, cargar tres capas, reordenar, ocultar, ficha, descarga, leyenda, URL compartible, recarga; consola sin errores propios; coexistencia con buscador, mapa base y mediciones. No hay E2E persistente en el repositorio: se justifica la verificación manual.

## Evidence To Capture

- Salida de `npm run check` y `npm run build`.
- Capturas del visor con varias capas y de los dos paneles a 375 y 1280 px.
- Resultado de la comprobación de consola y de las URLs `?catalogo=`.

## Validator Checklist

- [ ] Escenarios 1–8 cumplidos y trazables a pruebas o comprobación manual.
- [ ] Sin dependencias, servidor ni datos externos nuevos; ficheros del catálogo intactos.
- [ ] PNOA 3D y LOD1 sin cambios de comportamiento ni de orden.
- [ ] Accesibilidad: teclado, foco, `aria-*`, alternativa textual y responsive.
- [ ] `feature_list.json` y `PROGRESS.md` actualizados; ningún estado superior a `passing` sin validación.

## Unknowns

- (Resuelto en implementación: las capas se dibujan también en 3D; en la zona cubierta por las teselas PNOA 3D quedan bajo ellas, sin afectar a PNOA 3D ni LOD1.) Encaje de las capas del catálogo con la vista 3D y el overlay de deck.gl: probar en implementación; si no es seguro, limitarlas a 2D y documentarlo (puede elevar el nivel).
- (Resuelto: sin límite; el botón muestra «Cargando…» durante la descarga.) Número máximo de capas simultáneas y peso de `zonas-verdes` (3,4 MB).
- (Resuelto: «Capas cargadas» se abre al cargar la primera capa.)

## Model Recommendation (implementación)

- `sonnet` (`claude-sonnet-5-5`), effort `medium`: trabajo acotado con patrones existentes.
- Escalar a un modelo superior o a `high` si surge conflicto de orden con deck.gl en 3D o regresiones de paneles.
