# Feature Implementation Spec: Ficha simplificada del panel «Edificios»

## Source Feature

- `id`: `lod1-ficha-simplificada`
- `area`: `gemelo-digital`
- `depends_on`: `lod1-noroeste-piloto` (`accepted`), `enriquecimiento-lod1-portales` (`accepted`)
- Relacionado con (no es dependencia): `visor-unico-capacidades`, que sigue en `passing`; su texto sobre el datum vertical se conserva en la ficha de la capacidad.
- `status`: `accepted`
- Issue: [#201](https://github.com/sigdeletras/qurtuba-geohub/issues/201)
- Nivel: **L1** propuesto: solo presentación; no cambia datos, CRS ni cálculos. La advertencia del datum vertical se conserva y sigue alcanzable, por lo que no se rebaja ninguna salvaguarda del L2 del piloto. A confirmar por el mantenedor.
- Estado: **aprobada por el mantenedor (2026-12-27); implementada (sesión 101, PR #203) y aceptada por el mantenedor tras su revisión (`accepted`)**.

> **Nota de vigencia (2026-12-27):** la feature `lod1-fecha-construccion` (`docs/specs/lod1-fecha-construccion.md`, Issue #205) sustituye el segundo campo de la ficha: «Fecha de edición» (`edit_date`, procedente de `beginLifespanVersion`) pasa a ser **«Fecha de construcción»** (`construction_year`, entero procedente de `beginning` de Catastro INSPIRE), que muestra solo el año o «Sin dato». El orden y el resto de campos (11) no cambian.

> **Nota de vigencia (2027-01-01):** `docs/specs/gemelo-dashboard.md` (#268) sustituye el orden y la agrupación de la ficha, que deja el panel «Edificios» y se abre sobre el mapa. Conserva todos los campos y añade la calidad de la altura.

## Goal

Hacer más corta y legible la ficha del edificio del panel «Edificios»: ocultar las cotas, quitar el texto visible «Edificio … seleccionado.» y sustituir la nota fija del pie por una ayuda contextual en el campo «Altura», sin perder la advertencia del datum vertical ni el anuncio de la selección a los lectores de pantalla.

## Decisiones (mantenedor, 2026-12-27)

1. Se ocultan los campos «Cota base» y «Cota superior» de la ficha. `base_z` y `top_z` siguen publicados en el GeoJSON.
2. Se elimina el texto visible «Edificio … seleccionado.».
3. El anuncio de la selección se **conserva oculto** para lectores de pantalla.
4. Se elimina la nota del pie (`.lod1-note`). Su contenido pasa íntegro a una **ayuda contextual en «Altura»**.

## Non-Goals

- Sin cambios en los datos, el GeoJSON, el modelo de edificio ni los cálculos; sin tocar la ficha de dirección (#193), las estadísticas, la leyenda ni la temática.
- Sin ayudas contextuales en otros campos ni un sistema general de ayudas; sin dependencias nuevas.
- Sin cambios en la ficha de la capacidad (`ficha.html`) ni en `LOD1_DATUM_NOTE`, que se sigue mostrando allí.
- Sin modificar el mensaje inicial de orientación («Haz clic en un edificio…») salvo lo necesario para el anuncio.

## Acceptance Scenarios

### Scenario 1: Cotas fuera de la ficha
Given un edificio seleccionado
When se abre su ficha
Then no aparecen «Cota base» ni «Cota superior»; el resto de campos y su orden no cambian; `base_z` y `top_z` siguen en las propiedades del edificio.

### Scenario 2: Anuncio de la selección
Given un edificio seleccionado con el mismo flujo de hoy
When cambia la selección
Then no hay texto visible «Edificio … seleccionado.»; un lector de pantalla recibe el anuncio de la selección (región `role="status"` con `aria-live="polite"`, texto visualmente oculto) con la referencia del edificio; antes de seleccionar sigue visible el mensaje de orientación.

### Scenario 3: Ayuda en «Altura»
Given la ficha de un edificio
When el usuario pasa el ratón sobre el rótulo «Altura», lo enfoca con el teclado o lo toca/pulsa (ajuste del mantenedor del 2026-12-27 tras la revisión de la PR #203: el botón «?» se sustituye por el propio rótulo)
Then se muestra, sin salir de la ficha, el texto literal: «Un volumen por edificio: huella del Catastro y altura agregada de sus partes. Delimitación manual. Datum vertical sin verificar; la capa LOD1 no se combina con las teselas 3D PNOA: sin co-registro vertical ni mediciones combinadas.»; el rótulo es un `<button type="button">` con nombre accesible «Altura», subrayado punteado y cursor de ayuda, sin icono ni elemento adicional, y la burbuja (`role="tooltip"`, enlazada con `aria-describedby`) se abre con hover o foco de teclado y se alterna al tocar; se cierra al salir el ratón, al perder el foco, al volver a tocar y con Escape (que devuelve el foco al rótulo); foco visible y altura de línea de al menos 24 px; no depende solo del hover ni del color; la burbuja está posicionada de forma absoluta, no altera el layout ni desborda el panel a 375 y 1280 px.

### Scenario 4: Sin nota fija
Given el panel «Edificios»
When se muestra con o sin edificio seleccionado
Then no hay nota fija al pie (`.lod1-note`) y el texto de la advertencia vive solo en la ayuda de «Altura» y en la ficha de la capacidad.

### Scenario 5: Sin regresiones
Given la ficha de dirección, la temática, la leyenda y el resumen
When se usan como hasta ahora
Then se comportan igual; la ayuda se conserva al actualizar la ficha con los datos de dirección (la actualización del bloque de dirección no la reconstruye ni pierde su estado ni el foco).

## Repository Research

Inspeccionado: `src/viewer-lod1.ts` (`formatLod1Attributes` líneas ~871-915 con los campos y las cotas; `renderSelection`; el mensaje de estado en la línea ~1260), `src/viewer.ts` (plantilla del panel, `#lod1-selection-status` y `.lod1-note` en ~404-406; mensaje equivalente del estado global en ~973), `src/viewer-capabilities.ts` (`LOD1_DATUM_NOTE`), `src/ficha.ts`, `src/style.css` (`.lod1-note`, `.visually-hidden`), tests `src/viewer-lod1.test.ts` (comprueba `.lod1-note`) y `src/viewer-lod1-enrichment.test.ts` (comprueba el mensaje «Edificio A seleccionado.»). No hay un componente de ayuda contextual reutilizable en el proyecto; hay `details` nativos en varios paneles y un `tooltip` propio en la tabla del catálogo.

## Technical Approach

1. **Cotas:** retirar los dos campos de `formatLod1Attributes`; mantener `baseZ`/`topZ` en `describeLod1Building` si otros usos los necesitan.
2. **Anuncio:** el mensaje de selección pasa a una región `role="status"` visualmente oculta (`.visually-hidden`) con el texto «Edificio <referencia> seleccionado.». El mensaje de orientación inicial sigue visible. El mensaje equivalente de `src/viewer.ts` (estado global, ya oculto) se deja como está.
3. **Ayuda en «Altura»:** (revisado el 2026-12-27 por decisión del mantenedor) el propio rótulo «Altura» es un `<button type="button">` con estilo de texto (subrayado punteado, `cursor: help`) y `aria-describedby` hacia una burbuja `role="tooltip"` absoluta; hover, foco de teclado (`:focus-visible`) y toque/clic la abren, y salir, blur, nuevo toque y Escape la cierran. Sin `aria-expanded` (patrón tooltip). Se elimina además la línea de fuentes de la ficha de dirección (`setAddressSources`, `.lod1-address-source`); la atribución de CDAU y DERA permanece en el control de atribuciones del mapa. El texto procede de una constante exportada (por ejemplo `LOD1_HEIGHT_HELP`), compuesta a partir de `LOD1_DATUM_NOTE` para que haya una sola fuente del aviso. Todo texto va con `textContent`.
4. **Nota del pie:** eliminar el párrafo `.lod1-note` y sus estilos; añadir los estilos mínimos de la ayuda reutilizando variables CSS existentes.
5. **Documentación:** nota de vigencia en `docs/specs/lod1-noroeste-piloto.md` (la ficha pasa de 14 a 12 campos visibles y la nota del pie se traslada) y en `docs/specs/visor-unico-capacidades.md`.

## Expected File Changes

- Revisión 2026-12-27: tooltip en el rótulo «Altura» y retirada de la línea de fuentes de la ficha (`src/viewer-lod1.ts`, `src/viewer.ts`, `src/style.css` y tests).
- Alcance añadido el 2026-12-27 por decisión del mantenedor (tras revisar la PR #203): se retira de la ficha el desplegable «Ver los portales (N)» con su tabla (no aporta nada que no esté en las direcciones; el modelo `portales[]`, `n_portales`, etc. se conserva sin cambios en los datos del edificio y `src/lod1-enrichment.ts` no se toca) y se añade a «Dirección y ámbito» la fila «Información adicional» (`src/viewer-lod1.ts`, `src/style.css` y tests). La fila se deriva en la interfaz de `portales[].txt_app`: valores no vacíos tras `trim`, sin duplicados exactos, en el orden de `portales[]`, unidos con « · » y mostrados tal como vienen del dato (sin `formatAddressText`); si ningún portal tiene texto adicional, la fila no se muestra. Posición: justo tras la(s) dirección(es) y antes de «Barrio (DERA)», para leer el nombre del edificio junto a la dirección. Todo con `textContent`; `dd` ya usa `overflow-wrap: anywhere`.
- Alcance añadido el 2026-12-27 por decisión del mantenedor (tras revisar la PR #203, ajuste de etiquetas): en la ficha del edificio (solo `formatLod1Attributes`) «Unidades del edificio» pasa a llamarse «Inmuebles» y va antes de «Viviendas», que pasa a «Inmuebles residenciales»; «Uso» pasa a «Uso prioritario» con la misma ayuda en tooltip que «Altura» (texto literal «Uso prioritario según Catastro», constante `LOD1_USE_HELP`; el tooltip se generaliza a cualquier atributo con `help`, con ids únicos por campo); y «Calidad de altura» sale de la ficha (`height_quality` y `quality` siguen en los datos y en `describeLod1Building`). Orden resultante (11 campos): Referencia catastral, Fecha de edición, Uso prioritario, Inmuebles, Inmuebles residenciales, Plantas sobre rasante, Altura, Superficie de huella, Superficie construida, Partes agregadas, Imagen de fachada. No cambian los botones de temática («Uso», «Viviendas», «Edición»), la leyenda, el resumen, el buscador ni la ficha de la capacidad.

- Realizado: `src/viewer-lod1.ts` (campos, anuncio, botón de ayuda), `src/viewer.ts` (región `#lod1-selection-announcement`, sin `.lod1-note`; el mensaje de orientación pierde su rol live), `src/viewer-capabilities.ts` (`LOD1_HEIGHT_HELP`), `src/style.css` (ayuda; sin `.lod1-note`).
- `src/viewer-lod1.test.ts`, `src/viewer-lod1-enrichment.test.ts` — actualizar (sin `.lod1-note`, sin las cotas, anuncio oculto, ayuda accesible).
- `docs/specs/lod1-noroeste-piloto.md`, `docs/specs/visor-unico-capacidades.md`, `feature_list.json`, `PROGRESS.md`, `docs/specs/lod1-ficha-simplificada.md` — actualizar.

## Verification Plan

- `npm run check` y `npm run build`; no ejecutar `./init.sh` ni `npm ci` con un servidor en marcha.
- Tests: ausencia de las cotas y de `.lod1-note`; anuncio presente y oculto con la referencia; ayuda con nombre accesible, `aria-expanded`, apertura y cierre por teclado y con Escape, texto literal; la ayuda sobrevive a `update` de la dirección; `base_z` y `top_z` intactos en los datos.
- Manual (mantenedor, en la PR): ficha y ayuda a 375 y 1280 px; teclado y foco; lector de pantalla si es posible; comprobar que la ayuda no tapa campos.

## Evidence To Capture

Resultados de los gates, capturas antes y después de la ficha a 375 y 1280 px y la comprobación de accesibilidad realizada.

## Riesgos

- **Accesibilidad del anuncio:** eliminar el texto sin conservar la región `status` dejaría a los lectores de pantalla sin aviso de la selección.
- **Descubribilidad del aviso del datum:** la advertencia deja de ser permanente. Se mitiga con el control de ayuda visible junto a «Altura» y con la ficha de la capacidad, que no cambia. El mantenedor asume esta decisión al aprobar la spec.
- **Texto de «Delimitación manual»:** habla del ámbito del piloto, no de la altura; se mueve íntegro por decisión del mantenedor.

## Modelo recomendado para la implementación

`sonnet` (`claude-sonnet-5-5`), reasoning effort `medium`: cambio acotado de presentación con tests. Escalar a `high` si el patrón de ayuda accesible exige más de un componente simple o si hay regresiones en la ficha de dirección.

## Ampliación 2026-12-27 (terminología unificada)

Por decisión del mantenedor, los nombres de la ficha se aplican también a los botones de temática («Uso prioritario», «Inmuebles residenciales», «Edición»), los títulos y clases de la leyenda («N inmuebles residenciales») y el panel de resumen (tarjeta, gráficos y tablas). Los identificadores de datos y de modo (`dwellings`, `use`) no cambian.

Nota de vigencia (2026-12-27, #209): los botones de temática se rotulan hoy «Uso», «Residenciales» y «Construcción» (el nombre completo se conserva en `aria-label` y `title`), los títulos de la leyenda no incluyen el número de clases ni el método, y la ficha se agrupa en cinco secciones (Identificación, Localización, Uso y construcción, Volumen, Fuente y comprobación).
