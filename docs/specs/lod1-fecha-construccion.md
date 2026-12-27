# Feature Implementation Spec: Fecha de construcción en el panel «Edificios»

## Source Feature

- `id`: `lod1-fecha-construccion`
- `area`: `gemelo-digital`
- `depends_on`: `lod1-noroeste-piloto` (`accepted`), `lod1-ficha-simplificada` (`accepted`)
- `status`: `accepted`
- Issue: [#205](https://github.com/sigdeletras/qurtuba-geohub/issues/205)
- Nivel: **L2 provisional** (a confirmar por el mantenedor). Motivo: cambia el contrato de datos publicado y el pipeline, y trata calidad de datos (valores malformados, precisión de año). Aplica `docs/development/change-planning.md` §3. Requiere validación independiente con `feature-validator` en una sesión distinta.
- Estado: **aprobada por el mantenedor (2026-12-27) como L2; implementada y validada (PR #206, merge `0ffd840`) y aceptada por el mantenedor tras la validación independiente (`accept`) y su revisión (`accepted`)**.

## Goal

Que la ficha, la temática, la leyenda, el resumen estadístico y la ficha de la capacidad del panel «Edificios» muestren la **fecha de construcción** del edificio (campo `beginning` de Catastro INSPIRE) en lugar de la fecha de edición (`beginLifespanVersion`, fecha de alta administrativa del registro).

## Decisiones (mantenedor, 2026-12-27)

1. **Fuente:** el pipeline lee `beginning` del GML oficial `A.ES.SDGC.BU.14900.building.gml` y lo une a la capa base `Building_INSPIRE.gpkg` por `localId`. No se regenera el GeoPackage.
2. **Valores malformados:** pasan a nulo («Sin dato») y se cuentan en el manifiesto. Solo se acepta un año de 4 dígitos entre 1000 y el año actual de la ejecución. No se corrige ningún año truncado.
3. **Contrato:** `edit_date` se **sustituye** por `construction_year` (entero o `null`). La ficha muestra solo el año.

## Hallazgos que fundamentan la spec (verificados el 2026-12-27)

- **Por qué falta en el GeoPackage:** GDAL (pyogrio 0.13, GDAL 3.12.4) lee `beginning` del GML con el `.gfs` actual (ruta `dateOfConstruction|DateOfEvent|beginning`). El GeoPackage se generó por un proceso externo al repo y no documentado que seleccionó otros campos (descarta también `end`, `endLifespanVersion`, `documentLink`, `numberOfFloorsAboveGround`; añade `sedecatastro_url` y `facade_image_url`). La causa exacta de la omisión **no está verificada**.
- **Cobertura:** 37.850 edificios; exactamente un `dateOfConstruction` y un `beginning` por edificio; 0 ausentes.
- **Agregación de partes: no aplica.** `beginning` solo existe a nivel `Building`; el GML de `BuildingPart` no lo contiene (0 de 155.670 partes). El modelo «un volumen por edificio» no necesita regla de agregación.
- **Precisión:** todos los valores bien formados son `AAAA-01-01T00:00:00`; solo se conoce el año.
- **Malformados (municipio):** 156: 144 con `--01-01T00:00:00` (año desconocido) y 12 con año de 3 dígitos truncado (`200-`, `950-`, `190-`, `255-`, `184-`…). Años anteriores a 1800: 3 (1199, 1328, 1500) y se conservan por ser de 4 dígitos.
- **`end`:** difiere de `beginning` en 7.108 edificios (≈19 %), con diferencias de 2 a 35 años. Su semántica no está verificada y **no se usa**.
- **Piloto Noroeste (1.370 edificios):** 1.368 años válidos (1900–2026) y 2 nulos (`--01-01…`). Cuantiles en 7 clases (cortes superiores): 1957, 1969, 1973, 1994, 2001, 2005; por décadas la mayoría está en 2000 (343), 1970 (229), 1960 (171), 1990 (170).

## Non-Goals

- Sin uso de `end` ni de `beginLifespanVersion` en el visor (`edit_date` desaparece del GeoJSON; el dato sigue disponible en la capa base).
- Sin regenerar ni modificar `Building_INSPIRE.gpkg`, ni cambios en alturas, datum vertical, geometría, recorte o criterios de exclusión.
- Sin ampliar el piloto ni consumir el GML fuera del conjunto de edificios ya seleccionados.
- Sin corrección ni imputación de años truncados o desconocidos.
- Sin dependencias nuevas ni servidor.

## Acceptance Scenarios

### Scenario 1: Lectura y unión de `beginning`
Given la capa base y el GML municipal
When se ejecuta el pipeline del piloto
Then cada edificio recibe `construction_year` desde `beginning` unido por `localId`; un edificio sin correspondencia en el GML, con varios `beginning` o con valor malformado recibe `null` y se cuenta; el pipeline falla con error claro si el GML no existe, no es legible, no declara `beginning` o no tiene CRS/estructura esperada, o si algún `localId` de la capa base queda sin correspondencia por encima de un umbral explícito definido en la implementación (el valor del umbral se documenta en el manifiesto y los tests).

### Scenario 2: Validación del año
Given valores `1949-01-01T00:00:00`, `--01-01T00:00:00`, `200-01-01T00:00:00`, vacío y un año futuro
When se normalizan
Then solo el primero da `1949`; los demás dan `null`; el rango aceptado es entero de 4 dígitos entre 1000 y el año de la ejecución; sin zona horaria ni conversión de fecha.

### Scenario 3: Contrato publicado y manifiesto
Given el GeoJSON regenerado
When se inspecciona
Then las propiedades ya no incluyen `edit_date` y sí `construction_year` (`int | null`); el manifiesto declara el GML de entrada (nombre, `sha256`), el número de años válidos y nulos por motivo (sin correspondencia, malformado, fuera de rango) y la nota de precisión de año; el resto de propiedades y recuentos no cambian (1.370 edificios, 1.286 residenciales, etc.); el tamaño sigue por debajo de 10 MB; la regeneración es determinista.

### Scenario 4: Ficha
Given un edificio seleccionado con `construction_year` 1969
When se abre la ficha
Then el segundo campo se llama «Fecha de construcción» y muestra «1969» (solo año); con `null` muestra «Sin dato»; el orden y el resto de campos no cambian (11 campos); `textContent` en todo.

### Scenario 5: Temática y leyenda
Given el botón de temática (hoy «Edición»)
When se activa
Then el botón pasa a «Construcción» (identificador de modo `construction`, que sustituye a `edition`); el mapa se colorea en 7 clases por cuantiles sobre los años válidos del piloto con la rampa fría BuPu existente; la leyenda muestra título «Fecha de construcción» (desde 2026-12-27 sin el número de clases ni el método entre paréntesis), los tramos de años contiguos sin solapes con los cortes derivados de los datos (no fijados a mano) y una clase «Sin dato» diferenciada; los edificios con `null` no se colorean como un año.

### Scenario 6: Resumen estadístico
Given el panel Resumen
When se abre con edificios visibles
Then la sección «Fecha de construcción» sustituye a «Fecha de edición»: el histograma pasa a **décadas** (el rango anual 2001–2026 ya no es válido: hay años desde 1900) con colores de la misma rampa; su metadato indica el rango real («Fecha de construcción entre X y Y»); la nota «Fecha administrativa del Catastro, no de construcción» desaparece y se sustituye por una nota de que Catastro informa solo el año y de cuántos edificios visibles no tienen dato; la tabla accesible lista década y edificios; estado vacío y sin datos funcionan como hoy.

### Scenario 7: Ficha de la capacidad y textos
Given la ficha de la capacidad `edificios-noroeste` y los textos de ayuda
When se consultan
Then todas las menciones a «fecha de edición» pasan a «fecha de construcción» (`src/viewer-capabilities.ts`, vía de la ficha y `ficha.html`), la descripción de fuentes indica que el año procede de `beginning` de Catastro INSPIRE, y se conserva la advertencia del datum vertical.

### Scenario 8: Sin regresiones
Given uso, viviendas/inmuebles residenciales, altura, dirección, buscador y exclusivo PNOA 3D
When se usan como hasta ahora
Then se comportan igual; `npm run check`, `npm run build` y los gates Python pasan.

## Repository Research

Inspeccionado: `data-pipeline/src/qurtuba_geohub_data/lod1/pilot.py` (`BUILDING_REQUIRED_COLUMNS`, `_iso_date`, `_building_properties`, `build_features`, manifiesto), `cli.py` (argumentos `--buildings`, `--buildings-layer`; se añade el GML), `src/viewer-lod1.ts` (modo `edition`, campo `edit_date`, ficha), `src/viewer-lod1-scale.ts` (`lod1EditionYear`, escala por cuantiles), `src/viewer-lod1-legend.ts`, `src/viewer-lod1-stats.ts` (histograma 2001–2026, nota de fecha administrativa), `src/viewer-capabilities.ts` (textos de la capacidad), tests asociados, `public/data/lod1/noroeste.{geojson,manifest.json}` y `docs/specs/lod1-noroeste-piloto.md`.

## Technical Approach

1. **Pipeline:** nueva función de lectura del GML (`read_construction_years`) con GDAL vía pyogrio sobre la capa `Building`, sin geometría y solo `localId` y `beginning`; normalización pura `_construction_year(value) -> int | None` (regex `^\d{4}-\d{2}-\d{2}` + rango). Unión por `localId` antes de calcular propiedades. El GML es una entrada nueva con `--buildings-gml` (valor por defecto junto a los demás datos del mantenedor); su `sha256` y recuentos van al manifiesto. `edit_date` y `beginLifespanVersion` salen de las columnas obligatorias y de `property_names`.
2. **Frontend:** `Lod1BuildingProperties.construction_year: number | null` con validación de tipo y rango en la carga (`isoDateOrNull` deja de usarse para esto); `lod1EditionYear` se sustituye por acceso directo al año; modo `edition` → `construction`; la escala por cuantiles y la leyenda reutilizan el mecanismo actual con los años como entrada; el histograma del resumen se agrupa por década.
3. **Datos publicados:** regenerar `noroeste.geojson` y el manifiesto con el pipeline (no editar a mano) y registrar `sha256`, recuentos y tamaño.
4. **Documentación:** nota de vigencia en `docs/specs/lod1-noroeste-piloto.md` y en `docs/specs/lod1-ficha-simplificada.md` (el campo «Fecha de edición» pasa a «Fecha de construcción»), entrada de `feature_list.json` y `PROGRESS.md` tras integrar la PR.

## Expected File Changes

- `data-pipeline/src/qurtuba_geohub_data/lod1/pilot.py`, `cli.py`, `data-pipeline/tests/test_lod1_pilot.py` (y fixtures GML mínimos).
- `src/viewer-lod1.ts`, `src/viewer-lod1-scale.ts`, `src/viewer-lod1-legend.ts`, `src/viewer-lod1-stats.ts`, `src/viewer-capabilities.ts` y sus tests (`*.test.ts`).
- `public/data/lod1/noroeste.geojson`, `public/data/lod1/noroeste.manifest.json` (regenerados).
- `docs/specs/lod1-noroeste-piloto.md`, `docs/specs/lod1-ficha-simplificada.md`, `feature_list.json`, `PROGRESS.md`.

## Verification Plan

- Python: `ruff check`, `ruff format --check`, `mypy src`, `pytest` (tests de normalización con los 5 casos del Scenario 2, unión, GML ausente o sin `beginning`, determinismo, contrato y manifiesto).
- Frontend: `npm run check` y `npm run build`; tests de ficha, escala (cortes 1957/1969/1973/1994/2001/2005 en el piloto salvo cambio de datos), leyenda con «Sin dato», histograma por décadas, ausencia de `edit_date` y de los textos «fecha de edición».
- Empírica con datos reales: ejecutar el pipeline sobre el GML y la capa base; contrastar 20 edificios al azar contra la Sede Electrónica del Catastro (campo «Año construcción»); comprobar 1.368 válidos y 2 nulos en el piloto.
- `./init.sh` antes de implementar; no ejecutar `npm ci` con un servidor en marcha.
- Manual (mantenedor, en la PR): ficha, temática, leyenda y resumen a 375 y 1280 px; teclado y lector de pantalla.
- Validación independiente con `feature-validator` en sesión distinta.

## Evidence To Capture

Salida de los gates, diff del manifiesto (recuentos de años válidos/nulos y `sha256` del GML), tabla del contraste de 20 edificios con Catastro, capturas de ficha, leyenda y resumen a 375 y 1280 px.

## Riesgos

- **Contrato incompatible:** quien consuma `edit_date` del GeoJSON dejará de recibirlo; en el repositorio solo lo usa el visor, pero se comprobará por búsqueda antes de eliminar.
- **Procedencia del GML:** el GML es una entrada externa al repo (como las demás en `qurtuba-data`); su identidad queda registrada por `sha256` y debe corresponder a la misma descarga que la capa base.
- **Precisión aparente:** el dato es de año; mostrarlo como fecha completa sería engañoso. Se muestra solo el año.
- **Semántica de `end`:** no verificada; no se usa para evitar interpretar un rango de obra que Catastro no documenta aquí.
- **Cuantiles muy sesgados:** muchos edificios comparten año; los cortes se deben calcular con empates y garantizar clases no vacías y sin solapes.
- **Años antiguos poco fiables (1199, 1328, 1500):** se mantienen por pasar la validación; si el mantenedor prefiere un umbral histórico (p. ej. 1800), es una decisión posterior.

## Modelo recomendado para la implementación

`sonnet` (`claude-sonnet-5-5`), reasoning effort `high`: cambio de contrato en pipeline y frontend con tests y datos reales, pero con decisiones ya cerradas. Escalar a `max` o a un modelo más potente si la unión revela inconsistencias de `localId` entre GML y capa base, o si aparecen dudas de semántica de `beginning`/`end` frente a Catastro. La validación independiente con `feature-validator` la realiza otra sesión.
