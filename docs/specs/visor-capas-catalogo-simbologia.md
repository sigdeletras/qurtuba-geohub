# Feature Implementation Spec: Etiquetas, formas de punto y tramas en las capas del catálogo

## Source Feature

- `id`: `visor-capas-catalogo-simbologia`
- `area`: `catalogo`
- `depends_on`: `visor-capas-catalogo-gestion`
- `status`: `not_started` (al planificar)
- `source`: `feature_list.json`
- Issue: [#228](https://github.com/sigdeletras/qurtuba-geohub/issues/228).
- Nivel: L1 (interfaz del visor con MapLibre sobre GeoJSON WGS84; sin cambios de CRS, datos, dependencias ni arquitectura). El punto de etiqueta es solo presentación: no se usa para medir ni se guarda en los datos.
- Aprobación: el mantenedor aprobó el alcance el 2026-12-28. El mantenedor pidió implementar este documento el 2026-12-28.

## Goal

Que la persona visitante pueda distinguir y leer mejor las capas cargadas del catálogo: etiquetarlas con un atributo, cambiar la forma y el tamaño de los puntos y rellenar polígonos con tramas.

Amplía `visor-capas-catalogo-gestion`, que dejó fuera la simbología más allá de color y transparencia.

## Non-Goals

- Sin simbología por atributo (categorías, rangos) ni paletas.
- Sin cambiar el grosor de líneas o contornos.
- Sin configurar color, fuente, halo ni posición de la etiqueta.
- Sin etiquetas compuestas por varios campos ni expresiones.
- Sin persistir la simbología entre sesiones ni en la URL (`?catalogo=` no cambia).
- Sin servidor de glifos, sprites externos, dependencias nuevas ni cambios en los GeoJSON.
- Sin etiquetas ni simbología sobre LOD1, teselas PNOA 3D, mediciones o resultados del buscador.

## Job Story

Cuando cargo varias capas del catálogo, quiero etiquetarlas y darles formas o tramas distintas, para identificar sus elementos sin abrirlos uno a uno.

## Users And Permissions

- Persona visitante: sin autenticación. Todo el estado vive en la sesión.

## Acceptance Scenarios

### Scenario 1: Etiquetar por un campo
Given una capa cargada y su panel de información abierto
When elijo un campo en «Etiqueta»
Then cada entidad con valor muestra su texto en el mapa, con halo legible sobre mapa y ortofoto; las entidades sin valor no muestran etiqueta. «Sin etiqueta» (por defecto) las quita.

### Scenario 2: Tamaño de etiqueta
Given una capa etiquetada
When cambio «Tamaño de etiqueta» (10–24 px, por defecto 12)
Then el texto cambia al instante. El control está deshabilitado si no hay campo elegido.

### Scenario 3: Etiquetas en líneas
Given una capa lineal etiquetada
Then el texto sigue el trazado de la línea. Puede repetirse a lo largo de líneas largas o por tramo.

### Scenario 4: Etiquetas en polígonos
Given una capa poligonal etiquetada
Then hay una sola etiqueta por entidad, dentro del polígono y en su zona central (también si es cóncavo o tiene huecos); en multipolígonos, en la parte de mayor superficie.

### Scenario 5: Solapes
Given etiquetas que chocarían
Then se ocultan las que no caben y aparecen al acercar el mapa. Las de la capa superior tienen prioridad. Las etiquetas se dibujan por encima de todas las geometrías del catálogo y por debajo del resalte.

### Scenario 6: Forma y tamaño de punto
Given una capa de puntos
When elijo forma (círculo, cuadrado, triángulo, rombo) o tamaño (radio 3–16 px, por defecto 5)
Then todos sus puntos se redibujan con esa forma y tamaño, con relleno, borde y transparencias actuales, y ninguno se oculta por solape.

En capas de puntos con más de 30 000 entidades (MapLibre no admite más de 32 768 símbolos por tesela), las formas distintas del círculo se ven desde el zoom 13 (por debajo, círculo) y las etiquetas desde el 14; el panel lo indica.

### Scenario 7: Tramas de polígono
Given una capa de polígonos
When elijo «Trama» (sólido, diagonal derecha, diagonal izquierda, horizontal, vertical, cruzada, puntos)
Then el relleno muestra la trama con el color y la transparencia de relleno (con trama, la transparencia por defecto es 0 %, porque el mosaico ya deja huecos); cambiar el color actualiza la trama; «Sólido» (por defecto) restaura el relleno liso.

### Scenario 8: Leyenda, visibilidad y restablecer
Then la muestra de la fila y la leyenda reflejan forma y trama; ocultar o quitar la capa afecta también a etiquetas e iconos; reordenar mantiene el orden. El botón pasa a llamarse «Restablecer simbología» y devuelve color, transparencia, etiqueta, forma, tamaño y trama.

### Scenario 9: Sin regresión en la consulta
Given una capa etiquetada o con formas
When hago clic sobre una entidad o abro la tabla de atributos
Then el popup y el resalte funcionan como antes, sin entidades duplicadas por la etiqueta. Un clic sobre el icono de un punto lo identifica.

### Scenario 10: Accesibilidad y responsive
Then los controles son nativos (`select`, `input type=range`) con etiqueta visible, valor en texto y uso completo por teclado; el foco no se pierde al cambiar un control; sin desbordes a 320, 375, 768 y 1280 px. La alternativa textual al mapa sigue siendo la tabla de atributos.

## Repository Research

### Files Inspected

- `src/viewer-catalog-layers.ts`: `EstiloCapa`, `cambiarEstilo`, gestor MapLibre, ids `catalogo:<ref>:fill|line|circle`, `refDeIdCapa`, `ordenarEnMapa`, `idsCapasMapa`.
- `src/viewer-catalog-panels.ts`: `renderControlesColor`, `renderSimbolos`, evento `input` con `editandoColor`, acción `restablecer`.
- `src/viewer-catalog-popup.ts`: `textoAtributo`, consulta por `idsCapasMapa`; importa de `viewer-catalog-layers.ts`.
- `src/viewer-catalog-table.ts` (firmas): `puntoRepresentativo`, `prepararDatosTabla`.
- `src/viewer-basemaps.ts`: `applyBasemap` sustituye solo la capa base (no usa `setStyle`), así que las imágenes añadidas se conservan.
- `src/viewer.ts`: estilo sin `glyphs`; montaje del gestor.
- `node_modules/maplibre-gl` 5.24.1: `glyph_manager.ts` dibuja el texto en local si el estilo no define `glyphs`; `symbol_layout.ts` admite colocación a lo largo de líneas.
- `docs/specs/visor-capas-catalogo-gestion.md`, `docs/specs/separacion-tres-aplicaciones.md` (parcial).

### Existing Patterns To Follow

- Estado puro y testeable separado del render y los eventos; todo dato escapado antes de ir a HTML.
- Cambios de estilo sin recrear la fuente de datos.
- Anuncios con `onMensaje`.

### Current Gaps

- No hay capas `symbol` ni imágenes registradas en el mapa.
- Las etiquetas en navegador sin `glyphs` están comprobadas solo por lectura de código. Verificarlo al empezar.
- No hay E2E persistente en el repositorio.

## Technical Approach

- **Estado**: `EstiloCapa` gana campos opcionales `etiquetaCampo`, `etiquetaTamano`, `forma`, `puntoTamano`, `trama`. `cambiarEstilo` valida listas cerradas y limita rangos. Sin valor explícito, el comportamiento actual no cambia.
- **Campos disponibles**: propiedades presentes con algún valor en los datos de la capa, excluyendo las de `esPropiedadEstilo`.
- **Texto**: mover `textoAtributo` y sus auxiliares a un módulo neutro (evita un ciclo entre capas y popup). Etiqueta recortada a 60 caracteres.
- **Fuente de etiquetas** (simplificada con `tolerance: 4` y `text-max-angle: 60`, porque en líneas muy sinuosas no cabía ninguna): `catalogo:<ref>:etiquetas`, GeoJSON derivado en memoria solo cuando hay campo elegido, con `_etiqueta` por entidad. Líneas conservan su geometría; puntos, la suya; polígonos se reducen a un punto interior (polo de inaccesibilidad de la parte mayor, función propia y pequeña). No usar la colocación nativa sobre polígonos: repite etiquetas por teselas. No usar el centro de la caja envolvente: puede caer fuera.
- **Capas de etiqueta**: `symbol`; `symbol-placement: "line"` para líneas y `"point"` para el resto; halo blanco; desplazamiento sobre el punto en capas puntuales.
- **Imágenes**: generar tramas y formas como `{width, height, data}` con funciones puras (`pixelRatio` 2), sin canvas, para probarlas en jsdom. `addImage`; `updateImage` si no cambia el tamaño, `removeImage` + `addImage` si cambia. Eliminar imágenes al quitar la capa.
- **Puntos**: el círculo sigue usando la capa `circle`. Otras formas usan una capa `symbol` `catalogo:<ref>:icono` con `icon-allow-overlap` e `icon-ignore-placement`.
- **Tramas**: `fill-pattern` en la capa de relleno; quitarla al volver a «Sólido».
- **Gestor**: visibilidad, orden y borrado cubren los ids nuevos. `refDeIdCapa` reconoce `icono`; `idsCapasMapa` incluye iconos y excluye etiquetas. Las etiquetas se ordenan después de todas las geometrías.
- **Interfaz**: en el panel de información, «Color» pasa a «Simbología»; los controles aparecen según la geometría del recurso (mixtas: varios grupos). Extender el guardado de foco que evita repintar la lista durante la edición.

## Expected File Changes

- `src/viewer-catalog-layers.ts` (+ test): modificar estado y gestor.
- `src/viewer-catalog-symbols.ts` (+ test): crear; imágenes de formas y tramas, punto interior y datos de etiquetas.
- `src/viewer-catalog-text.ts`: crear; texto de atributos movido desde el popup.
- `src/viewer-catalog-popup.ts` (+ test): modificar importaciones.
- `src/viewer-catalog-panels.ts` (+ test): modificar controles, muestras y leyenda.
- `src/style.css`: modificar controles y muestras.
- `docs/specs/visor-capas-catalogo-gestion.md`, `feature_list.json`, `PROGRESS.md`: actualizar.

`src/viewer.ts` no debería cambiar. La rama `feat/vista-aerea-3d` (Issue #214) lo reescribe en parte y modifica `src/style.css`: rebasar sobre `master` cuando se integre.

## Visual Design Impact

- UI: sí. Fuente: `DESIGN.md`, tokens de `style.css` y guía de diseño geoespacial.
- Estados: sin etiqueta, etiquetada, control deshabilitado, capa oculta, muestra con forma y con trama.
- Nuevo artefacto de diseño: no; se reutiliza el bloque de controles actual.

## Durable Documentation Impact

- `ARCHITECTURE.md`, `CONSTRAINTS.md`, `AGENTS.md`: no necesario.
- `docs/specs/visor-capas-catalogo-gestion.md`: anotar que su Non-Goal de simbología queda ampliado por este documento.
- `PROGRESS.md` y `feature_list.json`: según AGENTS.md.

## Implementation Plan

1. Prueba mínima en navegador de texto sin `glyphs`. Si falla, detener y consultar.
2. Tramas y formas (estado, imágenes, gestor, controles, leyenda).
3. Etiquetas (módulo de texto, punto interior, fuente derivada, controles).
4. Responsive, verificación y documentación.

## Implementation Tasks

- [ ] Comprobar etiquetas sin `glyphs` en navegador.
- [ ] Ampliar `EstiloCapa` y validación, con tests.
- [ ] Imágenes de trama y forma, con tests.
- [ ] Gestor: `fill-pattern`, capa de iconos, limpieza, orden e ids.
- [ ] Controles y muestras de leyenda; «Restablecer simbología».
- [ ] Mover `textoAtributo`; punto interior y datos de etiquetas, con tests (cóncavo, hueco, multiparte).
- [ ] Capas de etiqueta y selector de campo y tamaño.
- [ ] CSS responsive; verificación manual; actualizar documentación.

## Verification Plan

- `./init.sh`, `npm run check`, `npm run build`, pre-commit.
- Tests unitarios: validación de estado, imágenes, punto interior, datos de etiquetas, ids y orden, render y accesibilidad de controles.
- Navegador, con consola sin errores propios, a 320, 375, 768 y 1280 px:
  - líneas: ríos y viario urbano; polígonos: distritos y zonas verdes; puntos: farmacias;
  - clic, tabla, resalte, ocultar, quitar, reordenar, cambio de mapa base, 2D y 3D, teclado.
- Rendimiento: cargar `cdau/portalpk` (43.894 puntos) y `cdau/tramo` (15.486 líneas), comparar círculo frente a otra forma y activar etiquetas. Anotar tiempos y fluidez.
- Sin E2E persistente en el repositorio: basta verificación unitaria y manual.

## Evidence To Capture

- Salida de los gates, capturas de etiquetas, formas y tramas, medidas de rendimiento y lo que quede sin verificar.

## Validator Checklist

- [ ] Escenarios 1–10 trazables a test o comprobación manual.
- [ ] Sin dependencias, servidor, cambios de datos ni de URL.
- [ ] Popup, tabla, resalte y reordenación sin regresión.
- [ ] Imágenes, fuentes y capas eliminadas al quitar la capa.
- [ ] Gates en verde y estado documentado.

## Unknowns

- Fluidez de iconos y etiquetas con decenas de miles de entidades; si no es aceptable, valorar un zoom mínimo para etiquetas y consultar.
- Aspecto de las tramas entre niveles de zoom (MapLibre las escala ligeramente).
- Con PNOA 3D, las capas del catálogo quedan tapadas en la zona cubierta, etiquetas incluidas; no se cambia aquí.

## Model Recommendation (implementación)

- `sonnet` (`claude-sonnet-5-6`), effort `medium`.
- Escalar a `high` o a un modelo superior si el texto sin `glyphs` falla, el rendimiento no es aceptable o la integración con la separación en aplicaciones resulta compleja.
