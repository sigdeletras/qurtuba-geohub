# Feature Implementation Spec: Mejorar la usabilidad del buscador y la presentación de resultados

## Source Feature

- `id`: `buscador-usabilidad-ui`
- `area`: `gemelo-digital`
- `depends_on`: `buscador-geolocalizador-transversal`
- `status`: `not_started`
- `source`: `feature_list.json`
- Issue: [#95](https://github.com/sigdeletras/qurtuba-geohub/issues/95)
- Nivel propuesto: L1, sujeto a aprobación humana.
- Dependencia: la feature matriz está `in_progress`. La implementación no debe comenzar hasta que esté `accepted` o el mantenedor autorice explícitamente el solapamiento.

## Goal

Convertir el buscador en una herramienta del shell que se abre bajo demanda, sin ocupar una fila permanente encima de la barra de herramientas. La persona usuaria debe poder abrir el panel, consultar una ayuda breve con ejemplos, distinguir los candidatos por tipología y contexto, consultar los datos de CartoCiudad del resultado directamente sobre la geometría representada, copiar el texto del resultado y abrir su ficha en la Sede Electrónica del Catastro cuando exista referencia catastral.

La evolución es de presentación e interacción. No cambia las reglas de `candidates`, `find`, `reverseGeocode`, la BBOX municipal, la transformación UTM ni la resolución de referencias catastrales. El enlace al Catastro se construye directamente con la referencia de parcela de 14 posiciones; no consulta servicios del Catastro ni sustituye la resolución catastral de CartoCiudad.

## Non-Goals

- No modificar la lógica de búsqueda, resolución, validación territorial, CRS o geocodificación inversa.
- No añadir proveedores, dependencias, backend, proxy ni servicios nuevos.
- No rediseñar la barra de herramientas completa ni las herramientas de medición o PNOA 3D.
- No mostrar el JSON crudo completo ni permitir editar los datos de CartoCiudad.
- No implementar geocodificación masiva por CSV.
- No crear un harness E2E nuevo; el repositorio no dispone de uno en el momento de planificar.
- No incrustar ni replicar la ficha del Catastro dentro del visor. Se evaluó esa opción y se descartó frente al enlace externo a la Sede por mantenimiento, exactitud y responsabilidad sobre los datos.
- No usar la consulta catastral para alterar la geometría, la referencia o la validación territorial del resultado.

## Job Story

Cuando consulto el visor en escritorio o móvil,
quiero abrir un buscador compacto, entender qué formatos admite y revisar los datos del resultado sobre el mapa,
para localizar y verificar lugares sin que el buscador oculte la barra de herramientas ni el mapa.

## Users And Permissions

- Persona visitante: abre y cierra el buscador, consulta la ayuda, selecciona candidatos y abre el popup. No requiere autenticación.
- Mantenedor o agente implementador: ejecuta la feature dentro del alcance aprobado. No obtiene permisos nuevos.
- El popup es información complementaria; la ficha del resultado sigue siendo la vía textual y accesible.

## Acceptance Scenarios

### Scenario 1: abrir y cerrar el buscador como herramienta

Given el visor cargado en escritorio o móvil
When la persona pulsa el botón de búsqueda de la barra de herramientas
Then se abre un panel de búsqueda, el foco pasa al campo y el botón queda con `aria-expanded="true"`
And al pulsar Escape, el botón o una zona exterior el panel se cierra y el foco vuelve al botón.

### Scenario 2: ayuda bajo demanda

Given el panel de búsqueda abierto
When la persona abre la ayuda
Then se muestran ejemplos de dirección, lugar, portal, referencia catastral y coordenadas EPSG:4326 y EPSG:25830
And se explica el orden longitud/latitud o X/Y y el ámbito municipal
And la ayuda no permanece visible de forma continua cuando está cerrada.

### Scenario 3: segunda línea de candidato

Given una consulta textual que devuelve un portal con `postalCode` y `refCatastral`
When se renderizan las sugerencias
Then el candidato muestra una segunda línea discreta con tipología legible, CP y referencia catastral
And no repite «Córdoba» ni presenta la etiqueta de dirección de un `refcatastral` como si fuera una referencia.

### Scenario 4: popup sobre la geometría

Given un resultado seleccionado con geometría válida en 2D
When la persona hace clic o tap sobre el punto, la línea o el polígono
Then se abre un popup con denominación, tipología, dirección, municipio, provincia, CP, número, referencia catastral y coordenadas disponibles
And en escritorio el punto muestra cursor y popup al pasar el puntero
And al limpiar la selección o pulsar Escape el popup se cierra.

### Scenario 5: límites y no regresión

Given una selección sin geometría válida, coordenadas 0,0 o un punto de consulta de geocodificación inversa
When se intenta abrir el popup
Then no se muestra un popup de resultado
And las búsquedas textual, catastral, por coordenadas y la geocodificación inversa conservan su comportamiento actual
And las mediciones 2D mantienen prioridad cuando hay un modo de medición activo.

### Scenario 6: responsive y accesibilidad

Given anchos de 360, 390, 480, 700 y 1024 px
When se usa el buscador solo con teclado y con lector de pantalla
Then el panel no recorta sugerencias, los objetivos táctiles son de al menos 44 px y el foco y los anuncios de estado son comprensibles.

### Scenario 7: copiar el texto del resultado

Given un resultado seleccionado
When la persona pulsa la acción de copiar en la ficha compacta o en el popup
Then se copia al portapapeles un texto plano con la denominación, la tipología y los mismos pares etiqueta/valor que muestra el popup
And la acción anuncia el éxito o el fallo de forma accesible
And el texto del popup también puede seleccionarse manualmente.

### Scenario 8: enlace a la Sede Electrónica del Catastro

Given un resultado con una referencia catastral de 14 posiciones
When se muestra su ficha compacta o su popup
Then aparece un enlace a la Sede Electrónica del Catastro que se abre en una pestaña nueva
And el enlace abre la información de la parcela y la lista de sus inmuebles (`OVCListaBienes.aspx`) con `RC1`, `RC2` y `RCCompleta` derivados de la referencia
And un resultado sin referencia catastral no muestra el enlace.

## Repository Research

### Files Inspected

- `src/viewer.ts` — layout del shell, buscador fuera de la barra, toolbar y paneles contextuales.
- `src/viewer-search.ts` — estado del buscador, render de candidatos, ficha seleccionada, capas MapLibre y handlers.
- `src/geosearch.ts` — normalización de candidatos, contrato de resultado, campos de CartoCiudad y resolución.
- `src/catastro.ts` — normalización de la referencia de parcela y construcción de `OVCListaBienes.aspx`.
- `src/style.css` — estilos del buscador, toolbar, breakpoints y tokens visuales.
- `src/viewer-measurements-2d.ts` — handler de clic del mapa que puede entrar en conflicto con el popup.
- `src/viewer.test.ts`, `src/viewer-search.test.ts`, `src/catastro.test.ts`, `src/geosearch.test.ts`, `src/geosearch-cadastral.test.ts` — cobertura existente y patrones de prueba.
- `docs/requirements/buscador-geolocalizador-transversal.md` — requisito GEO-SEARCH-001 y atributos opcionales.
- `docs/specs/buscador-geolocalizador-transversal.md` — reglas de normalización y presentación por tipología.
- `docs/design/geospatial-viewer-design.md`, `DESIGN.md` — paneles contextuales, responsive y tokens.
- `feature_list.json`, `PROGRESS.md`, `docs/development/github-issue-workflow.md` — proceso L1 y estado del backlog.

### Existing Patterns To Follow

- Vite + TypeScript sin framework; el HTML del visor se compone con plantillas en `src/viewer.ts`.
- Los menús de herramientas usan botón con `aria-expanded` y `aria-controls`, panel `hidden`, cierre por Escape y cierre al hacer clic fuera.
- Los estilos usan tokens de `src/style.css`; no se introducen colores ni tipografías fuera de la identidad.
- Los tests usan Vitest con entorno `jsdom`; se pueden probar helpers puros y fragmentos DOM.
- `./init.sh` ejecuta el gate estándar y no inicia servidores de desarrollo.
- Las pruebas de búsqueda existentes cubren normalización, BBOX, portal exacto y `refcatastral`; no deben relajarse.

### Current Gaps

- El buscador es un bloque hermano de `.viewer-tool-dock`, no una herramienta del toolbar.
- La ayuda de coordenadas está siempre presente cuando el campo está vacío y no contiene ejemplos de uso.
- `normalizeCandidate()` construye `detail` con atributos que no existen o que duplican municipio/provincia; no expone una segunda línea rica.
- `GeoSearchResult` no conserva propiedades de CartoCiudad, por lo que no hay datos para el popup.
- No hay handlers de `hover`/`click` sobre las capas `geosearch-*`.
- No hay pruebas de layout, ayuda ni popup.
- La feature matriz aún no está `accepted`; existe un bloqueo de dependencia.

## Technical Approach

### 1. Buscador como herramienta del shell

- Añadir un botón de búsqueda al inicio de `.viewer-toolbar`, presente tanto con aplicación como en «Explorar». No declararlo en `apps.ts`: es una capacidad transversal del shell.
- Mantener el panel de búsqueda en el DOM dentro de `.viewer-tool-dock`, oculto con `hidden`, posicionado de forma absoluta bajo la barra. El toolbar conserva su scroll horizontal para las herramientas.
- El botón usa `aria-expanded`, `aria-controls` y un icono de lupa; en escritorio puede mostrar la etiqueta «Buscar» y en móvil solo el icono.
- Al abrir: cerrar menús de herramientas, quitar `hidden`, enfocar el campo. Al cerrar: devolver foco al botón, cerrar sugerencias y popup.
- Coordinar la apertura con `setupToolMenus`: al abrir un menú de herramientas se cierra el buscador y viceversa, mediante callback o evento interno.
- Mover la ficha compacta del resultado fuera del panel, como barra de una línea bajo el toolbar, visible solo cuando hay selección. Debe permitir limpiar la selección y reabrir el panel.
- En móvil, el panel ocupa el ancho disponible con márgenes de seguridad, altura máxima con scroll interno y objetivos de 44 px. No debe tapar controles esenciales de MapLibre de forma permanente.

### 2. Ayuda bajo demanda

- Sustituir el bloque `#viewer-search-coordinate-help` por un botón de ayuda y un panel `role="region"` o `role="dialog"` no modal.
- Contenido mínimo: dirección o lugar, portal, referencia catastral, WGS84 (longitud, latitud), UTM 30N (X, Y), orden de ejes y ámbito Córdoba.
- Estados: abierto/cerrado con `aria-expanded`; cierre con Escape y retorno de foco; no abrir automáticamente.
- Mantener los mensajes contextuales de entrada inválida en `#viewer-search-status`; no duplicar la ayuda completa en el layout.
- En móvil, la ayuda se presenta dentro del mismo panel con scroll y sin desplazar el mapa.

### 3. Metadatos de candidato

- Ampliar `GeoCandidate` con campos opcionales: `postalCode`, `province`, `population`, `roadType`, `extension`, `address` y `properties` saneadas.
- Exportar un helper `cartoTypeLabel(type)` con etiquetas legibles para `portal`, `callejero`, `Codpost`, `toponimo`, `refcatastral`, `carreteras`, `municipio`, `provincia`, `comunidad autonoma`, `poblacion`, `expendeduria`, `punto_recarga_electrica` y `ngbe`. Mantener el `type` original para `find`.
- Añadir `meta` al candidato y al resultado. Construir la segunda línea con tipología, CP, contexto y referencia catastral, omitiendo duplicados y campos vacíos. Para `refcatastral`, etiquetar `refCatastral` como «Dirección asociada», no como referencia.
- Mantener `detail` como fallback para no romper consumidores existentes; la UI nueva usa `meta` cuando exista.
- No mostrar `state`, `stateMsg`, `noNumber` ni códigos administrativos en la línea principal.

### 4. Popup de resultado

- Añadir a `GeoSearchResult` una copia saneada de las propiedades de CartoCiudad, combinando candidato y `find`, con prioridad para la etiqueta más completa del candidato.
- Crear un helper de presentación que devuelva pares etiqueta/valor para el popup y omita nulos, vacíos, `0,0`, `geom` y la etiqueta de dirección de un `refcatastral` como referencia.
- Usar `maplibregl.Popup` con contenido DOM construido con `textContent`, no con HTML interpolado de la API.
- Registrar `click` sobre `geosearch-fill`, `geosearch-line` y `geosearch-point`; en escritorio, `mouseenter`/`mouseleave` sobre el punto para cursor y popup. En móvil, solo tap.
- No abrir popup para `role=query`, geometrías nulas o resultados sin coordenada verificable. Cerrar al limpiar la selección, al lanzar una nueva consulta y con Escape.
- Si hay un modo de medición activo, la medición tiene prioridad y el popup no se abre. En 3D se suprime el popup, se mantiene la ficha del resultado con sus acciones y el resultado se representa con capas deck.gl no seleccionables (`pickable: false`) por encima de las teselas PNOA, para que el punto, la línea o el polígono sigan siendo visibles.
- La representación 3D reutiliza el contrato `GeoSearchResult` y aplana `GeometryCollection` en puntos, líneas y polígonos simples. No modifica geometrías, coordenadas, cálculos ni el picking PNOA.
- La ficha compacta y el popup deben compartir los mismos datos para evitar divergencias.

### 5. Acciones del resultado: copiar y Catastro

- Exportar `resultCopyText(result)` para generar un texto plano con la denominación, la tipología y los mismos pares etiqueta/valor del popup. Evita divergencias entre lo que se ve y lo que se copia.
- Copiar con `navigator.clipboard.writeText` y recurrir a `document.execCommand("copy")` cuando la API no esté disponible. Anunciar el resultado en una región `role="status"` y cambiar temporalmente la etiqueta accesible del botón.
- Añadir la acción de copiar en la ficha compacta y en el popup; el popup usa `user-select: text` para permitir la selección manual.
- Crear `src/catastro.ts` con `normalizeCadastralReference`, `parcelCadastralReference` y `cadastralParcelUrl`.
- Construir `OVCListaBienes.aspx` a partir de la referencia de parcela de 14 posiciones: `RC1` con los 7 primeros caracteres, `RC2` con los 7 siguientes y `RCCompleta` con la referencia completa. Mantener el resto de parámetros que espera el formulario de la Sede.
- Enlazar directamente con la parcela y su lista de inmuebles, sin resolver ni mostrar la ficha de una unidad concreta. Una parcela puede tener varias unidades y la lista de bienes es la vista correcta.
- Aplicar el enlace de forma síncrona al seleccionar el resultado y al construir el popup; no hay petición adicional ni caché. Si la referencia no es válida, el enlace permanece oculto.

## Expected File Changes

- `src/viewer.ts` — modify; añadir botón y panel de búsqueda al toolbar, ficha compacta fuera del panel y coordinación con menús.
- `src/viewer-search.ts` — modify; apertura/cierre, ayuda, render de `meta`, popup y handlers de mapa.
- `src/geosearch.ts` — modify; campos opcionales, `meta`, etiquetas de tipo y propiedades saneadas del resultado. Sin cambiar reglas de resolución.
- `src/catastro.ts` — create; normalización de la referencia de parcela y construcción de `OVCListaBienes.aspx`.
- `src/viewer-search-3d.ts` — create; capas deck.gl del resultado para la vista 3D, por encima de las teselas PNOA y sin picking.
- `src/style.css` — modify; panel, botón, ayuda, ficha compacta, acciones de copiar y Catastro, popup y responsive.
- `src/viewer-search.ts` — modify; texto copiable, portapapeles, acciones del popup y resolución del enlace al Catastro.
- `src/viewer.ts` — modify; botones de copiar y enlace al Catastro en la ficha compacta, con iconos accesibles.
- `src/viewer-search.test.ts` — modify; helpers de tipo, `meta`, filas de popup, texto copiable, acciones del popup y resolución del enlace.
- `src/viewer-search-3d.test.ts` — create; punto, línea, polígono, `GeometryCollection`, punto de consulta, geometrías vacías y capas no seleccionables.
- `package.json` — modify; declarar `@deck.gl/layers`, subpaquete de deck.gl 9 ya presente en el árbol, para las capas del resaltado 3D.
- `src/catastro.test.ts` — create; normalización, referencia de parcela y URL de la lista de bienes.
- `src/geosearch.test.ts` — modify; normalización de campos y `meta`.
- `src/geosearch-cadastral.test.ts` — modify; conservar `meta` y referencia en el flujo catastral.
- `src/viewer.test.ts` — modify si la estructura del layout se prueba; no es obligatorio si se cubre en `viewer-search.test.ts`.
- `docs/requirements/buscador-geolocalizador-transversal.md` — update solo si la evolución cambia la descripción funcional; el requisito ya admite los atributos opcionales.
- `docs/specs/buscador-usabilidad-ui.md` — update; este documento.
- `feature_list.json` — update; unidad `buscador-usabilidad-ui`, Issue y evidencia.
- `PROGRESS.md` — update al finalizar la sesión, con evidencias y siguiente paso.

## Visual Design Impact

- UI involved: sí.
- Design source: `DESIGN.md`, tokens de `src/style.css` y guía de interfaces geoespaciales.
- Screens or states affected: toolbar con botón de búsqueda, panel cerrado/abierto, ayuda abierta, lista de candidatos, ficha compacta con acciones de copiar y Catastro, popup con acciones, estados de carga/vacío/error, móvil y escritorio.
- New design artifact required: no; se reutilizan los patrones de panel desplegable, tarjeta y botón de icono ya existentes.
- El popup y la ficha deben usar papel, tinta, señal verde, radios y elevación existentes; el enlace al Catastro usa el verde de señal y no introduce una marca ajena. El enlace se abre en pestaña nueva para no perder el estado del visor.

## Durable Documentation Impact

- `ARCHITECTURE.md`: not needed — no cambia arquitectura ni límites de módulos.
- `CONSTRAINTS.md`: not needed — no introduce una regla MUST/MUST NOT nueva.
- `AGENTS.md`: not needed — no cambia el flujo de trabajo ni el arranque.
- `docs/requirements/buscador-geolocalizador-transversal.md`: update solo si la descripción de presentación queda desactualizada.
- `docs/specs/buscador-geolocalizador-transversal.md`: not needed — la feature matriz conserva sus reglas; esta unidad no las modifica.
- `PROGRESS.md`: update al finalizar la sesión, con evidencias y siguiente paso.

## Implementation Plan

1. Crear la rama de implementación desde `master` cuando la dependencia esté resuelta o autorizada; confirmar el Issue #95 y el nivel L1.
2. Ampliar el contrato de candidato/resultado con campos opcionales, `meta` y propiedades saneadas; añadir tests unitarios de normalización y etiquetas.
3. Reestructurar el layout: botón de búsqueda en el toolbar, panel oculto bajo demanda, ficha compacta fuera del panel y coordinación con menús.
4. Implementar la ayuda bajo demanda con ejemplos y accesibilidad.
5. Implementar el popup sobre las capas del resultado, con cierre y conflictos de medición resueltos.
6. Añadir el texto copiable y las acciones de copiar en la ficha y el popup, con anuncio accesible.
7. Implementar `src/catastro.ts` y añadir a la ficha y el popup el enlace a la parcela en el Catastro.
8. Ajustar estilos, responsive y foco; ejecutar pruebas y comprobaciones manuales.
9. Actualizar documentación y evidencia; preparar PR hacia `master` sin integrarla.

## Implementation Tasks

- [ ] Añadir campos opcionales y `meta` a `GeoCandidate`/`GeoSearchResult` sin alterar las reglas de resolución.
- [ ] Exportar y probar `cartoTypeLabel` y el formateo de la segunda línea por tipología.
- [ ] Añadir el botón de búsqueda al toolbar en los dos modos del shell y el panel oculto bajo demanda.
- [ ] Implementar apertura/cierre, foco, Escape, clic exterior y coordinación con `setupToolMenus`.
- [ ] Mover la ficha compacta fuera del panel y conectarla con la reapertura y la limpieza.
- [ ] Sustituir la ayuda continua por el panel de ayuda con ejemplos y pruebas de teclado.
- [ ] Conservar propiedades saneadas de CartoCiudad en el resultado.
- [ ] Implementar el helper de filas del popup y sus tests.
- [ ] Registrar clic/tap y hover del punto, con guardas para medición, 3D y `role=query`.
- [ ] Generar el texto copiable y añadir las acciones de copiar en ficha y popup, con alternativa `execCommand` y anuncio accesible.
- [ ] Implementar la normalización de la referencia de parcela y la URL de `OVCListaBienes.aspx` en `src/catastro.ts`.
- [ ] Añadir el enlace a la parcela en ficha y popup, visible solo con referencia válida.
- [ ] Añadir estilos y breakpoints; comprobar 360/390/480/700/1024 px.
- [ ] Ejecutar `./init.sh`, `npm run check`, `npm run build` y pruebas focalizadas.
- [ ] Registrar evidencias y preparar la PR; no integrar.

## Verification Plan

- `./init.sh` — debe ejecutar el gate estándar sin iniciar servidores y terminar correctamente.
- `npm run check` — lint, Prettier, TypeScript y Vitest.
- `npm run build` — compilación estática y generación de `dist/`.
- `npm test -- src/catastro.test.ts src/geosearch.test.ts src/geosearch-cadastral.test.ts src/viewer-search.test.ts src/viewer-search-3d.test.ts` — pruebas focalizadas de normalización, etiquetas, `meta`, filas de popup, texto copiable, URL de la parcela y representación 3D.
- `npm run dev` — comprobación manual; no forma parte de `./init.sh`.
- Manual: abrir/cerrar con ratón y teclado; Escape; foco; ayuda; búsqueda textual, portal, referencia catastral y coordenadas; resultado con punto, línea y polígono; hover y clic; copiar desde ficha y popup; enlace a la parcela del Catastro y comprobación de que abre la lista de bienes; limpiar selección; error de red; sin resultados; 2D y 3D; medición activa; anchos de 360, 390, 480, 700 y 1024 px; orientación y zoom de navegador.
- No existe un comando E2E persistente en el repositorio; la cobertura se resuelve con Vitest/jsdom y comprobaciones manuales proporcionales. Si se añade un harness E2E en el futuro, esta feature deberá incorporar un flujo de apertura, búsqueda, copia, enlace al Catastro y popup.

## Evidence To Capture

- Resultado de `./init.sh`, `npm run check`, `npm run build` y pruebas focalizadas.
- Nombres de los tests nuevos de normalización, etiquetas, `meta`, popup, texto copiable y URL de la parcela.
- Captura o descripción verificable del resultado seleccionado en 3D, con la marca visible sobre las teselas PNOA y la ficha conservada.
- Capturas o descripción verificable de escritorio y móvil: panel cerrado, abierto, ayuda, candidato con segunda línea, ficha con acciones, popup y estados de copia.
- Comprobación de teclado, foco, Escape y lector de pantalla.
- Comprobación de que el enlace del Catastro abre `OVCListaBienes.aspx` con `RC1`, `RC2` y `RCCompleta` de la parcela seleccionada.
- Comprobación de no regresión de búsqueda textual, catastral, coordenadas y geocodificación inversa.
- Actualización de `feature_list.json` con evidencia y de `PROGRESS.md` al finalizar la sesión.

## Risks And Unknowns

- La dependencia `buscador-geolocalizador-transversal` sigue `in_progress`; no se debe implementar sin aceptación o autorización explícita.
- El toolbar ya es denso; el botón de búsqueda debe seguir visible aunque las herramientas hagan scroll.
- El panel y los menús pueden solaparse; la coordinación de cierre es un requisito, no un detalle.
- Los campos de CartoCiudad pueden variar entre tipologías; el popup debe tolerar ausencias sin romper.
- El hover no existe en táctil; el clic/tap es la vía principal y el popup no puede ser la única forma de leer los datos.
- En 3D el popup sobre deck.gl no está garantizado; se acepta la ficha como alternativa y el resultado se representa con capas deck.gl no seleccionables por encima de las teselas. La capa añade el subpaquete `@deck.gl/layers`, ya presente en el árbol de deck.gl 9.
- `OVCListaBienes.aspx` es una página pública de la Sede, pero puede cambiar sus parámetros o requerir sesión. El enlace se construye de forma determinista y se comprueba manualmente.
- Una parcela puede contener varias unidades. Por eso el enlace abre la información de la parcela y la lista de bienes, no la ficha de una unidad concreta.
- El portapapeles puede requerir contexto seguro, foco o permiso. La copia debe informar del fallo y ofrecer el texto seleccionable como alternativa.
- El enlace al Catastro no añade peticiones de red: se construye de forma síncrona a partir de la referencia de parcela.

## Validator Checklist

- [ ] La implementación se mantiene dentro del alcance de esta feature.
- [ ] Los escenarios de aceptación pasan.
- [ ] La evidencia de verificación está presente.
- [ ] Se actualizó `feature_list.json` y `PROGRESS.md` correctamente.
- [ ] Se ejecutaron y pasaron los comandos de calidad de `AGENTS.md`.
- [ ] No se añadieron comportamientos no relacionados ni cambios en las reglas de geocodificación.
- [ ] La interfaz es responsive, accesible y no oculta controles esenciales del mapa.
- [ ] El popup no interfiere con mediciones, capas ajenas ni el punto de consulta.
- [ ] Copiar funciona con Clipboard API y con la alternativa, y anuncia éxito o fallo sin depender solo del color.
- [ ] El enlace al Catastro solo aparece con referencia válida, se abre en pestaña nueva y degrada a la búsqueda de la Sede.
- [ ] La consulta al Catastro no altera la geometría, la referencia ni la validación territorial del resultado.
