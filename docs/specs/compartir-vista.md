# Feature Implementation Spec: Compartir vista mediante enlace permanente

## Source Feature

- `id`: compartir-vista
- `area`: gemelo-digital
- `depends_on`: separacion-tres-aplicaciones
- `status`: accepted al integrar la PR (nivel L1; alcance y ciclo completo autorizados por el mantenedor el 2026-12-28, Issue #227)
- `source`: `feature_list.json`

## Goal

Desde cualquiera de las tres aplicaciones del visor, obtener un enlace que reproduzca la vista actual: posición de la cámara (coordenadas, zoom, giro, inclinación) y capas y parámetros activos. Sirve para guardarlo como marcador o compartirlo.

Todo el estado viaja en la URL, sin servidor ni servicios externos (ADR 0001).

## Non-Goals

- Acortar la URL, sea con servicio externo o propio.
- Simbología de capa (colores, transparencia, forma y tamaño de punto, tramas y etiquetas), edificio seleccionado, popups, mediciones dibujadas, filtros del catálogo, tabla abierta y resultado de búsqueda (no se comparte texto buscado: puede ser una dirección personal).
- Actualizar la barra de direcciones al mover el mapa.
- Imagen de previsualización, código QR, vistas guardadas o alias cortos.

## Job Story

Cuando encuentro una vista del territorio que me interesa, quiero copiar un enlace que la reproduzca, para volver a ella o enviársela a otra persona.

## Users And Permissions

- Visitante anónimo: genera y abre enlaces. No hay cuentas ni almacenamiento.

## Contrato de la URL

| Parámetro | Valor | Se omite | Aplicaciones |
|---|---|---|---|
| `cam` | `lon,lat,zoom,bearing,pitch` en EPSG:4326 | nunca en un enlace compartido | las tres |
| `view` | `2d`, `3d` (ya existe) | vista por defecto | Gemelo |
| `base` | `osm`, `ign-base` | `pnoa` | Explorador, Gemelo |
| `catalogo` | `dataset/recurso,…` en orden (ya existe) | sin capas | Explorador, Gemelo |
| `ocultas` | subconjunto de `catalogo` | ninguna oculta | Explorador, Gemelo |
| `tematica` | id de temática del catálogo | nunca en un enlace compartido | Explorador (solo de entrada) |
| `tema` | `dwellings`, `construction` | `use` | Gemelo |
| `ambito` | id de ámbito LOD1 | sin selección distinta del primero | Gemelo |
| `uso` | claves de uso separadas por comas (`industrial,retail`) | sin filtro de uso | Gemelo |
| `inmuebles` | tramos del gráfico separados por comas (`8-20,21-319`) | sin filtro de inmuebles | Gemelo |
| `construccion` | primer y último año de un rango de décadas completas (`1990-2009`) | sin filtro de construcción | Gemelo |
| `zona` | longitud y latitud alternas con 6 decimales, sin repetir el primer vértice; de 3 a 20 vértices (`-4.722072,37.905805,…`) | sin zona dibujada | Gemelo |
| `cap` | `mediciones` (ya existe) | menú cerrado | Explorador, Gemelo |

- Desde `gemelo-ambito-analisis` ([#263](https://github.com/sigdeletras/qurtuba-geohub/issues/263)), `ambito` fija el ámbito de análisis: sin `cam` el mapa se centra en él; con `cam` manda la cámara del enlace. Se omite si es el primero del registro; si ese falla al cargar, se escribe siempre. Un `ambito` desconocido o no disponible abre el primero disponible y lo avisa. Detalle en [gemelo-ambito-analisis.md](gemelo-ambito-analisis.md).
- Desde `gemelo-filtros` ([#269](https://github.com/sigdeletras/qurtuba-geohub/issues/269)), `uso`, `inmuebles`, `construccion` y `zona` reproducen los filtros del Gemelo urbano. Si una parte del valor no es válida, se ignora el parámetro entero y se avisa. Si el ámbito del enlace no está disponible, se ignoran todos. Los tramos de `inmuebles` dependen de los datos publicados: si cambian, un enlace antiguo pierde ese filtro con aviso. La barra de direcciones no cambia al filtrar. Detalle en [gemelo-filtros.md](gemelo-filtros.md).
- La zona dibujada no se envía a ningún servicio: solo va en el enlace, y el panel Compartir lo avisa.
- Se retiró el parámetro `edificios` previsto inicialmente: no hay control en la UI que oculte la capa LOD1.
- `cam`: longitud y latitud con 6 decimales, zoom con 2, giro e inclinación con 1. En 2D la inclinación es 0.
- Cada parámetro se valida por separado. Un valor no válido se ignora, se aplica el valor por defecto y se anuncia en la región de estado. `cam` exige cinco números finitos, lon y lat dentro de rango; zoom e inclinación se ajustan a los límites de la vista, y el centro a la cobertura en la Vista aérea 3D.
- Los enlaces actuales sin parámetros nuevos se comportan como hoy.
- Las referencias `movilidad-cartografia/*`, del conjunto retirado en [#250](https://github.com/sigdeletras/qurtuba-geohub/issues/250), se resuelven al leer `catalogo` y `ocultas` a su conjunto actual (`catalogo-conjuntos-tematicos`). No se escriben en ningún enlace.
- Del mismo modo, `dera-sistema-urbano/t07-06-zonaverde` se resuelve a `dera-zonas-verdes/t07-06-zonaverde` (`catalogo-zonas-verdes-contenedores`, [#255](https://github.com/sigdeletras/qurtuba-geohub/issues/255)).

### Temática y capas sin descargar (`explorar-tema-visor`, [#293](https://github.com/sigdeletras/qurtuba-geohub/issues/293))

- `?tematica=<id>` abre todas las capas del tema: las principales visibles y el resto apagadas. La barra conserva `tematica` hasta que se añade, quita, reordena o cambia la visibilidad de una capa; entonces se sustituye por `catalogo` y `ocultas`. «Compartir» escribe siempre `catalogo` y `ocultas`.
- Con `catalogo` no vacío se ignora `tematica`. Una temática inexistente se anuncia y abre sin capas. El Gemelo urbano y la Vista aérea 3D ignoran el parámetro.
- Las capas de `ocultas` no se descargan hasta que se activan o se abre su tabla de atributos; el encuadre usa solo las visibles.
- El contrato completo está en [explorar-tema-visor.md](explorar-tema-visor.md).

## Alcance de «reproducible»

Se reproducen centro, zoom, giro, inclinación y el estado de la tabla anterior. **No** se garantiza un resultado idéntico píxel a píxel:

- el área visible depende del tamaño y proporción de la pantalla;
- las capas, teselas y ortofotos pueden actualizarse o dejar de existir;
- lo listado en Non-Goals no viaja en el enlace.

La interfaz y las fichas no deben prometer más que esto.

## Acceptance Scenarios

### 1. Copiar y abrir (Explorador)

Given dos capas del catálogo, una oculta, mapa base OpenStreetMap y el mapa desplazado y ampliado
When pulso «Compartir», copio el enlace y lo abro en una pestaña nueva
Then veo el mismo centro, zoom y giro, el mismo mapa base, las capas en el mismo orden y la misma oculta, sin reencuadre posterior al cargar las capas.

### 2. Gemelo urbano en 3D

Given vista 3D girada e inclinada, temática Construcción y un ámbito elegido
When abro el enlace
Then se reproducen cámara, temática y ámbito, también después de terminar de cargar el LOD1.

### 3. Vista aérea 3D

Given una cámara inclinada sobre la malla
When abro el enlace
Then se reproduce la cámara. Un `cam` fuera de la cobertura se ajusta a ella y se anuncia.

### 4. Enlace dañado

Given `?cam=abc&base=x&catalogo=no/existe`
When lo abro
Then el visor carga con los valores por defecto y avisa en la región de estado, sin errores en consola propios.

### 5. Cambio 2D/3D conserva las capas (corrección)

Given el Gemelo con capas del catálogo
When cambio de vista
Then la URL conserva `catalogo` y el resto de parámetros, y solo cambia `view`.

### 6. Compartir sin portapapeles

Given un navegador sin `navigator.clipboard` o que lo rechaza
When pulso «Copiar enlace»
Then el enlace queda visible y seleccionado en un campo de solo lectura, con un aviso.

## Repository Research

### Files Inspected

- `src/viewer.ts` — creación del mapa, normalización de URL, `setView`, sincronización de `catalogo`, temática y ámbito.
- `src/viewer-apps.ts`, `src/viewer-main.ts` — composición de las aplicaciones, cobertura, redirecciones antiguas.
- `src/viewer-camera.ts`, `src/viewer-basemaps.ts`, `src/viewer-catalog-layers.ts` — cámara, mapa base, gestor de capas.
- `src/viewer-capabilities.ts` — `resolverEstadoVisor`.
- `src/viewer-lod1.ts`, `src/viewer-lod1-chrome.ts` — temática y selector de ámbito (parcial).

Investigado sobre `feat/vista-aerea-3d` (`def7652`). Los números de línea pueden cambiar.

### Existing Patterns To Follow

- Lógica pura de URL con `URLSearchParams` y tests Vitest (`parsearReferencias`, `resolverEstadoAplicacion`).
- Paneles de la barra con `renderPanelHead` y cierre mutuo, como `setupBasemapSelector`.
- Mensajes en `#viewer-status`; copia con comprobación de `navigator.clipboard?.writeText`.
- Composición por aplicación con `tieneModulo`.

### Current Gaps

- No se serializan cámara, mapa base, visibilidad de capas, temática ni ámbito.
- El clic de 2D/3D en `renderViewer` reconstruye la URL con `construirUrlAplicacion` y pierde `catalogo` (visto en código, sin reproducir en navegador).
- La normalización inicial de URL solo conserva `view`, `cap` y `catalogo`.
- `cargarVarias` encuadra la unión de las capas y pisaría `cam`.
- `setView` inicial en 3D llama a `aplicarConfiguracion` sin conservar cámara y pisaría `cam`.
- No hay E2E persistente.

## Technical Approach

Módulo nuevo y puro `src/viewer-share.ts`: `serializarVista(estado)` y `leerVista(search, app)`. `renderViewer` lo usa en dos puntos:

1. **Al abrir:** `cam` sustituye a la cámara por defecto (constructor del mapa y `setView` inicial); `base` sustituye a `DEFAULT_BASEMAP_ID`; `tema` y `ambito` inicializan el estado LOD1; las capas se cargan y después se ocultan las de `ocultas`, sin encuadrar si hay `cam`.
2. **Al compartir:** el enlace se genera bajo demanda desde el estado real (`map.getCenter/getZoom/getBearing/getPitch`, gestor de capas, selector de base, estado LOD1), no desde la barra de direcciones.

La normalización inicial y el cambio de vista modifican solo sus parámetros y conservan el resto.

El botón «Compartir» abre un panel con el enlace en un campo de solo lectura, «Copiar enlace» y, si existe `navigator.share`, «Enviar».

`cam` solo fija el encuadre: no interviene en cálculos métricos, CRS ni datum. Si implementarlo exigiera tocar mediciones o alturas, reclasificar a L2 y detenerse.

## Expected File Changes

- `src/viewer-share.ts` y `src/viewer-share.test.ts` — crear.
- `src/viewer.ts`, `src/viewer.test.ts` — modificar: lectura inicial, panel, corrección 2D/3D.
- `src/viewer-catalog-layers.ts` — modificar: `cargarVarias` sin encuadre opcional.
- `src/viewer-lod1.ts` — modificar: fijar y leer ámbito y temática.
- `src/viewer-apps.ts` — modificar: fichas (hoy dicen que mapa base y capas no se guardan).
- `src/style.css` — modificar: panel de compartir.

## Visual Design Impact

- UI involved: yes
- Design source: `DESIGN.md` y paneles existentes del visor
- Screens or states affected: barra de las tres aplicaciones, panel «Compartir», estados copiado y error
- New design artifact required: no — reutiliza el patrón de panel

Accesibilidad y responsive: botón con nombre accesible y objetivo ≥44×44, panel operable con teclado y Escape con retorno de foco, confirmación en región `aria-live`, sin desbordamiento horizontal a 320 px. La alternativa textual al mapa es el propio enlace con sus parámetros; la descripción de capas sigue en «Capas cargadas».

## Durable Documentation Impact

- `ARCHITECTURE.md`: not needed — no cambia capas ni fronteras.
- `CONSTRAINTS.md`: not needed.
- `AGENTS.md`: not needed.
- Other docs: nota en `docs/specs/visor-capas-catalogo-gestion.md`, que excluye persistir orden en la URL; el contrato de la URL queda en esta spec.

## Implementation Plan

1. Serialización y validación puras con tests.
2. Conservación de parámetros en normalización y cambio de vista.
3. Restauración al abrir, por este orden: mapa base y cámara, capas, LOD1.
4. Panel «Compartir», estilos y fichas.

## Implementation Tasks

- [x] Crear `viewer-share.ts` con tests de ida y vuelta y de valores no válidos.
- [x] Corregir la pérdida de `catalogo` al cambiar 2D/3D, con test que falle antes.
- [x] Aplicar `cam` sin que lo pisen `setView` ni `cargarVarias`.
- [x] Restaurar `base`, `ocultas`, `tema`, `ambito`.
- [x] Añadir el panel y sus estados.
- [x] Actualizar fichas y notas de documentación.

## Verification Plan

- `npm run check`, `npm run build`, `./init.sh`.
- Navegador, en las tres aplicaciones: escenarios 1 a 6 a 1280 y 375 px, comparando los valores de cámara antes y después; panel a 320 px y con teclado.
- Comprobar que un enlace actual `?catalogo=a/b` sigue encuadrando la capa.
- Sin E2E persistente en el repositorio: tests unitarios más verificación manual.

## Evidence To Capture

- Salida de los gates, enlaces de prueba usados y resultado por escenario en `feature_list.json`.

## Validator Checklist

- [ ] Se mantiene dentro del alcance y sin dependencias ni servicios nuevos.
- [ ] Escenarios de aceptación superados.
- [ ] Enlaces anteriores siguen funcionando.
- [ ] Ningún texto promete reproducción idéntica.
- [ ] Gates de calidad en verde y evidencia registrada.

## Decisiones pendientes del mantenedor

1. **Simbología de capa:** fuera en esta entrega. Si la has personalizado, el enlace abre con la simbología por defecto.
2. **Dependencia:** `separacion-tres-aplicaciones` sigue `in_progress`; implementar antes de su aceptación requiere autorización expresa.
