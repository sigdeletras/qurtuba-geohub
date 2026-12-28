# Feature Implementation Spec: Panel de capas compacto, color por capa y popup de atributos

## Source Feature

- `id`: `visor-capas-catalogo-gestion`
- `area`: `catalogo`
- `depends_on`: `visor-capas-catalogo`
- `status`: `not_started`
- Issue: [#168](https://github.com/sigdeletras/qurtuba-geohub/issues/168)
- Nivel propuesto: L1 (UI del visor 2D/3D con MapLibre, GeoJSON en WGS84; sin CRS, datos, dependencias ni arquitectura nuevos). Alcance aprobado por el mantenedor el 2026-12-18 (incluida la alternativa textual: popup en DOM más la ficha con tabla de `catalogo.html`).
- Dependencia: `visor-capas-catalogo` está `passing` e integrada en `master` (PR #167, merge `00237ff`, 2026-12-18). La botonera sin solape de icono y texto se integró aparte (PR #170, Issue #169).

## Goal

Evolucionar el panel «Capas cargadas» de #165 en tres piezas:

1. **Lista compacta**: una línea por capa con casilla de visibilidad, nombre, nº de elementos, icono de información, icono de quitar y reordenación arrastrando.
2. **Color por capa**: control simple de **relleno** y de **contorno/línea**.
3. **Popup de atributos** al hacer clic en el mapa: compacto; con varias capas bajo el clic, lista apilada con los atributos de cada capa desplegables.

## Non-Goals

- Sin grosor de línea, paletas ni simbología por atributo; solo dos colores por capa. Tampoco se usa el estilo KML de los datos (`fill`, `stroke`…): se probó y se descartó el 2026-12-18. Ampliado después (etiquetas, formas y tramas) por `visor-capas-catalogo-simbologia.md`.
- Sin exportar, editar ni filtrar por columna en la tabla (solo buscador genérico y orden); sin consultas espaciales.
- Sin presentar URL como imágenes o enlaces en el popup: se muestran como texto.
- Sin persistir colores ni orden entre sesiones ni en la URL (`?catalogo=` no cambia).
  - Actualización: `docs/specs/compartir-vista.md` (#227) define el enlace compartido, que lleva el orden en `catalogo` y las capas ocultas en `ocultas`. Los colores siguen sin persistirse.
- Sin edición, filtrado ni consulta espacial de entidades; solo lectura de atributos.
- Sin identificar entidades de PNOA 3D ni LOD1 (mantienen su mecanismo propio).
- Sin nuevas dependencias, servidor, base de datos ni cambios en los GeoJSON del catálogo.
- Sin cambiar el panel «Catálogo» (búsqueda y carga).

## Job Story

Cuando he cargado varias capas del catálogo, quiero verlas en una lista compacta que pueda reordenar y colorear, y consultar los atributos de lo que toco en el mapa, para interpretar y combinar datos sin salir del visor.

## Users And Permissions

- Persona visitante: lectura, sin autenticación. Todo el estado vive en la sesión.

## Acceptance Scenarios

### Scenario 1: Línea por capa
Given tres capas cargadas
When abro «Capas cargadas»
Then cada capa ocupa una línea con casilla de visibilidad, símbolo según su geometría (círculo para puntos, línea para líneas, cuadrado con relleno y contorno para polígonos, con los colores y transparencias actuales), nombre (truncado con `title`), nº de elementos (`recurso.entidades`), icono info y icono quitar; la casilla oculta/muestra la capa y se anuncia en `aria-live`.

### Scenario 2: Reordenar arrastrando
Given dos o más capas
When arrastro una línea (por la asa o, con ratón, por cualquier parte que no sea un control) y la suelto en otra posición (ratón o táctil)
Then lista y orden de dibujo del mapa cambian de forma coherente, con indicador de destino durante el arrastre; cancelar con Escape deja el orden previo.

### Scenario 3: Reordenar con teclado
Given el foco en la asa de una capa
When pulso ↑/↓ (o Alt+↑/↓)
Then la capa sube o baja una posición, conserva el foco y se anuncia «Capa X en posición n de m».

### Scenario 4: Color
Given el icono info abierto de una capa de polígonos
When cambio «Relleno» y «Contorno» y su «Transparencia» (0–100 %, de 5 en 5)
Then el mapa y las muestras de leyenda se actualizan al instante; en líneas solo existe «Línea»; en puntos «Relleno» y «Borde»; «Restablecer» devuelve los colores del dataset. Los controles tienen etiqueta visible y valor hexadecimal accesible.

### Scenario 5: Popup de una capa
Given una capa visible
When hago clic sobre una entidad
Then aparece un popup compacto con el nombre de la capa y los atributos (nombre/valor) de la entidad; Escape o su botón de cierre lo cierran y devuelven el foco al mapa.

### Scenario 6: Popup con varias capas
Given varias capas visibles solapadas bajo el clic
When hago clic
Then el popup lista una sección por capa, en el orden de dibujo (la superior primero), con nombre y nº de entidades; cada sección es desplegable (`details`) y la primera arranca abierta. Con varias entidades de una capa se listan, con tope visible y aviso «y n más».

### Scenario 7: Sin conflicto con otras herramientas
Given mediciones, consulta de coordenadas PNOA 3D, selección LOD1 o buscador activos
When hago clic
Then el popup no se abre si otra herramienta consume el clic; no cambia la selección LOD1 ni la medición en curso. Capas ocultas o quitadas no aparecen. Clic en vacío cierra el popup.

### Scenario 8: Accesibilidad y responsive
Given 320, 375, 768 y 1280 px
Then la línea no desborda, objetivos táctiles ≥ 24 px (≥ 44 px en la asa/iconos en móvil si cabe), foco visible, `aria-*` correctos, popup con scroll interno, y los valores se muestran como texto escapado. Alternativa textual: el popup es DOM textual y la ficha de `catalogo.html` conserva la tabla del dataset.

### Scenario 9: Atributos del popup y leyenda (ajuste 2026-12-18)
Given el popup de una entidad
Then las propiedades de estilo KML (`styleUrl`, `fill`, `stroke`…) y las extensiones `gx_*` (p. ej. `gx_media_links`) no se listan; con varias capas las secciones arrancan plegadas y con una sola, desplegada; se muestran todos los atributos restantes con scroll interno (sin tope de atributos); el HTML de un valor se reduce a texto, las URL se muestran como texto y los atributos vacíos se omiten.
Given «Capas cargadas»
Then la sección se llama «Leyenda» y muestra las muestras de color con el nombre de la capa.

### Scenario 10: Tabla de atributos de una capa (ampliación 2026-12-18)
Given una capa cargada
When pulso el icono «Tabla de atributos» de su fila (junto a info y quitar)
Then se abre un panel inferior de ancho completo con una tabla (`<table>`, `<caption>`, `th scope`) con todas sus entidades y atributos, recuento `aria-live` («n de N entidades»), paginación de 50 filas y botón de cierre; Escape lo cierra y devuelve el foco al icono. Solo hay una tabla abierta (abrir otra sustituye a la anterior); se cierra si se quita la capa. Altura redimensionable por teclado y puntero; en móvil ocupa la mitad inferior con opción de ampliar a pantalla completa. Los atributos vacíos o de estilo KML (`esPropiedadEstilo`) no son columnas por defecto.

### Scenario 11: Buscador y orden
Given la tabla abierta
When escribo en el buscador genérico
Then se filtran las filas cuyo texto en cualquier atributo (incluidos los ocultos) contiene lo escrito, sin distinguir mayúsculas ni acentos, con recuento anunciado y estado «sin resultados».
When pulso la cabecera de una columna
Then se ordena ascendente/descendente/sin orden (`aria-sort`), de forma numérica si la columna es numérica.

### Scenario 12: Columnas y extensión del mapa
Given la tabla abierta
Then un selector de columnas permite mostrar u ocultar columnas (por defecto, las vacías y de estilo quedan ocultas) y la densidad es compacta.
When activo «Solo lo visible en el mapa»
Then solo se listan las entidades cuya extensión interseca la vista actual y la lista se actualiza al mover el mapa.

### Scenario 13: Zoom y resaltado
Given una fila de la tabla
When pulso su botón «Ir a la entidad» (o Enter sobre la fila)
Then el mapa se encuadra a la entidad (punto: zoom 17), se resalta en el mapa y se abre su popup de atributos; limpiar o cerrar la tabla elimina el resalte.

### Scenario 14: Ancho de columna y texto completo (ampliación 2026-12-18)
Given la tabla abierta con textos largos
When arrastro el borde derecho de una cabecera, uso ←/→ sobre su asa (Inicio restablece, Fin ajusta al contenido) o hago doble clic
Then cambia el ancho de esa columna (56–1200 px) sin repintar; «Ajustar anchos» y «Anchos iguales» del menú Columnas lo hacen para todas.
When paso el puntero sobre una celda recortada
Then aparece un popup con su texto completo (sin el recorte de 200 caracteres); al pulsar una celda el popup queda fijo con botón de cierre; con el foco en una fila, Espacio abre el registro completo (todas las columnas) y Escape cierra el popup sin cerrar la tabla. El texto se inserta como texto, nunca como HTML.

## Repository Research

### Files Inspected
- `src/viewer-catalog-panels.ts` (master, PR #167) — `renderCapas`, `setupPanelesCatalogo`; filas con cinco botones de texto y ↑/↓.
- `src/viewer-catalog-layers.ts` (master, PR #167) — estado puro (`CapaCatalogo {ref, visible}`), gestor MapLibre, ids `catalogo:<ref>:fill|line|circle`, `moveLayer`.
- `src/catalogo-data.ts` — `Recurso.entidades`, `Dataset.color`.
- `src/viewer.ts:1563` — único `map.on("click")` actual (selección LOD1 con `pickObject`); consulta PNOA 3D con `pnoaCoordinateTools.isQueryActive()`.
- `src/viewer-search.ts` — uso de `Popup` de MapLibre y `createPopupHoverControl`; patrón a reutilizar.
- `src/style.css`, `DESIGN.md`, `docs/design/geospatial-viewer-design.md`, `docs/specs/visor-capas-catalogo.md`.
- No inspeccionado todavía: sistema de mediciones 2D (`viewer-measurements-2d.ts`) para detectar herramienta activa; confirmar al implementar.

### Existing Patterns To Follow
- Lógica pura y testeable en `viewer-catalog-layers.ts`; render y eventos en `viewer-catalog-panels.ts`; escapado de HTML de todo dato.
- Anuncios con `onMensaje`/`aria-live` existentes.

### Current Gaps
- No hay estilo por capa (colores fijos en `anadirAlMapa`), ni arrastre, ni identificación de entidades. No hay E2E persistente: verificación en navegador manual.

## Technical Approach

- **Estado**: `CapaCatalogo` gana `estilo: {relleno, contorno}` (hex validado `^#[0-9a-f]{6}$`, por defecto `dataset.color` y, en puntos, borde `#ffffff`). Funciones puras: `colocarCapa(capas, ref, indiceDestino)` (reordenación genérica; `moverCapa` se mantiene sobre ella), `cambiarEstilo`, `restablecerEstilo`, `colorValido`.
- **MapLibre**: `setPaintProperty` sobre `fill-color`, `line-color`, `circle-color`, `circle-stroke-color`; sin recrear fuentes. La leyenda usa los colores actuales.
- **Arrastre**: Pointer Events sobre la asa (`touch-action: none`), sin HTML5 DnD (falla en táctil) ni librerías; un marcador de inserción; confirmar al soltar llama a `gestor.colocar`. Teclado en la asa.
- **Popup**: un único `map.on("click")` nuevo, registrado aparte del de LOD1, que (si ninguna herramienta lo consume) llama a `queryRenderedFeatures` con una caja de ±5 px sobre los ids de capas visibles, agrupa por `ref`, ordena por el estado y renderiza con `Popup` de MapLibre (`maxWidth` ~300 px, `closeOnClick` false). Función pura `agruparAtributos(features, capas, catalogo)` y render escapado; tope de entidades por capa y de caracteres por valor.
- **Compatibilidad**: el popup se cierra al quitar la capa, ocultarla o abrir otra herramienta que ocupe el clic. No hay cambios de `?catalogo=`.

## Expected File Changes

- `src/viewer-catalog-layers.ts` (+ test) — modify; estilo, `colocarCapa`, `setPaintProperty`.
- `src/viewer-catalog-panels.ts` (+ test) — modify; fila compacta, asa, controles de color.
- `src/viewer-catalog-table.ts` (+ test) — create; lógica pura (columnas, búsqueda normalizada, orden, paginación, límites de geometría, filtro por extensión) y panel inferior con su render y eventos.
- `src/viewer-catalog-popup.ts` (+ test) — create; agrupación y render de atributos, enlace al mapa.
- `src/viewer.ts` — modify; registro del clic, coordinación con herramientas, cierre del popup.
- `src/style.css` — modify; fila, asa, popup, responsive.
- `docs/specs/visor-capas-catalogo-gestion.md`, `feature_list.json`, `PROGRESS.md` — documentación.

## Visual Design Impact

- UI: sí. Fuente: `DESIGN.md`, tokens de `style.css`, guía geoespacial. Iconos SVG en línea con `aria-hidden` y nombre accesible en el botón (sin nuevas dependencias).
- Estados: capa oculta (atenuada), cargando, arrastrando, destino de arrastre, colores modificados, popup (una capa, varias, vacío no se abre, truncado).
- New design artifact required: no.

## Durable Documentation Impact

- `ARCHITECTURE.md`, `CONSTRAINTS.md`, `AGENTS.md`: not needed.
- `docs/specs/visor-capas-catalogo.md`: actualizar Non-Goals de simbología e identificación (superados por esta feature).
- `PROGRESS.md` y `feature_list.json`: sí, tras integrar la PR correspondiente según AGENTS.md.

## Implementation Plan

1. Estado puro: estilo y `colocarCapa` con tests.
2. Aplicar estilo en MapLibre y leyenda.
3. Fila compacta y controles de color.
4. Arrastre con puntero y teclado.
5. Popup: agrupación, render y enganche del clic con coordinación.
6. Estilos responsive; verificación en navegador; documentación.

## Implementation Tasks

- [ ] `estilo` por capa, validación hex, restablecer; tests.
- [ ] `colocarCapa` + coherencia lista/mapa; tests de límites.
- [ ] `setPaintProperty` por tipo de geometría.
- [ ] Fila: casilla, muestra, nombre, nº elementos, info, quitar; panel info con colores.
- [ ] Asa con arrastre (ratón/táctil), Escape y teclado; anuncios.
- [ ] `viewer-catalog-popup.ts`: agrupar, escapar, topes; tests.
- [ ] Clic: ignorar si mediciones, consulta PNOA 3D o LOD1 lo consumen; cierre en vacío/Escape.
- [ ] CSS responsive 320–1280 px; revisar pruebas de DOM existentes del panel.
- [ ] Tabla de atributos: icono en la fila, panel inferior, buscador, orden, columnas, filtro por extensión, zoom y resaltado, accesibilidad.
- [ ] Verificación manual en Chrome; actualizar `PROGRESS.md` y `feature_list.json`.

## Verification Plan

- `./init.sh`, `npm run check`, `npm run build`.
- Pruebas unitarias: reordenación, estilo, agrupación de atributos, escapado (valores con `<`, `"`), topes, roles/`aria-*` del render.
- Navegador (Playwright temporal fuera del repo): cargar 3 capas, arrastrar y teclado, cambiar colores, clic en solape de capas, clic con medición y consulta PNOA activas, LOD1 sin regresión, 2D y 3D, 320/375/768/1280 px, consola sin errores propios. Sin E2E persistente en el repo: se justifica verificación manual.

## Evidence To Capture

- Salida de `npm run check` y `npm run build`; capturas de panel y popup a 375 y 1280 px; resultado de la comprobación en 3D.

## Validator Checklist

- [ ] Escenarios 1–8 trazables a pruebas o comprobación manual.
- [ ] Sin dependencias, servidor ni cambios de datos; `?catalogo=` intacto.
- [ ] LOD1, PNOA 3D, mediciones y buscador sin regresión.
- [ ] Accesibilidad: teclado, foco, anuncios, contraste de controles, alternativa textual.
- [ ] `feature_list.json` y `PROGRESS.md` coherentes; ningún estado superior a `passing` sin criterio L1.

## Unknowns

- Popup en 3D: las capas del catálogo quedan bajo PNOA 3D donde éste cubre; comprobar si `queryRenderedFeatures` es fiable con pitch. Si no, limitar a 2D y documentarlo (puede elevar nivel).
- (Resuelto 2026-12-18) Alternativa textual: popup en DOM más tabla de `catalogo.html`; sin acción «Ver atributos» por capa.
- Colores y contraste de los controles `input type=color` entre navegadores: aceptar el control nativo.

## Model Recommendation (implementación)

- `sonnet` (`claude-sonnet-5-5`), effort `medium`: cambios acotados sobre patrones existentes, ya especificados.
- Escalar a `high` o a un modelo superior si el arrastre táctil, el reparto de clics con LOD1/PNOA o el 3D resultan problemáticos.
