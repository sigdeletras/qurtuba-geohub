# Feature Implementation Spec: Ampliación del LOD1 a un núcleo secundario y un polígono industrial (fase 1)

## Source Feature

- `id`: `lod1-ambitos-fase1`
- `area`: `gemelo-digital`
- `depends_on`: `lod1-noroeste-piloto` (`accepted`), `enriquecimiento-lod1-portales` (`accepted`), `alta-catalogo-visor-dera` (`accepted`), `lod1-ficha-simplificada` (`accepted`)
- `status`: `accepted` (2026-12-31, validación independiente `accept`; sesiones 126 y 127 de `PROGRESS.md`)
- Issue: [#209](https://github.com/sigdeletras/qurtuba-geohub/issues/209)
- Nivel: **L2** (derivado 3D con recorte espacial, CRS, modelo de datos de la capa y cambio de la arquitectura de carga del visor). Requiere aprobación del mantenedor y validación independiente con `feature-validator` en otra sesión.
- Contexto: análisis del 2026-12-27 sobre el enriquecimiento por ámbito (núcleos urbanos DERA y polígonos industriales) y la capa completa de edificios. Esta unidad es la **fase 1**; la capa completa del municipio (fase 2) queda fuera.

## Goal

Ampliar la capa LOD1 del visor, hoy solo el Distrito Noroeste, con dos ámbitos nuevos y de naturaleza distinta, para validar el modelo de **ámbito** antes de escalar al municipio:

- **Santa Cruz** (núcleo secundario, DERA `T07_07_NucleosUrbanos_pol`).
- **Pol. Ind. Las Quemadas** (polígono industrial, DERA `T07_01_Poblaciones`, `nombre = «Pol. Ind. Las Quemadas»`).

El visor carga los tres ámbitos como una sola capa LOD1, muestra el **ámbito** de cada edificio en su ficha y ofrece centrar la vista en cada ámbito.

## Decisiones (aprobadas por el mantenedor el 2026-12-27)

1. **Un fichero GeoJSON por ámbito** (`santa-cruz`, `las-quemadas`) con su manifiesto, generados con el mismo pipeline que el piloto. `noroeste.geojson` no se regenera ni cambia.
2. **Recorte con el polígono DERA del ámbito**, regla `building_centroid_within_boundary` (la misma del piloto). Se guarda un GeoJSON de frontera por ámbito en `data-pipeline/sources/lod1/` con su procedencia (fuente, fecha de consulta, `cod_sipob`, `dera_fid`).
3. **Ámbito declarado por dataset, no calculado por edificio.** Un registro estático `public/data/lod1/ambitos.json` lista los datasets con `id`, `nombre`, `tipo` (`cabecera-distrito` | `nucleo-secundario` | `poligono-industrial`), rutas del GeoJSON y del manifiesto, y encuadre. El visor asigna ese ámbito a los edificios de cada fichero. El cruce espacial por edificio queda para la fase 2, donde los ámbitos ya no coincidirán con los ficheros.
4. **Un solo identificador de capa en el visor.** `lod1-noroeste` se mantiene como id interno por compatibilidad con alias y URLs; el nombre visible pasa a «Edificios LOD1» (nombre exacto a decidir).
5. **Sin enriquecimiento por portal nuevo:** la unión con `portalpk` y barrios de #193 se aplica a la colección combinada tal como está; no se modifica su contrato.
6. **Licencias de Catastro y MDT02: aceptadas por el mantenedor (2026-12-27) y evidencia registrada (2026-12-27).** La reutilización de ambas fuentes queda aceptada para el LOD1 y la evidencia de las condiciones oficiales consta en el bloque `license` de los manifiestos (ver «Evidencia de licencias»). PNOA queda fuera de esta aceptación y no interviene en la unidad.

## Non-Goals

- Sin capa completa del municipio, sin teselado ni PMTiles (fase 2, con ADR y licencia registrada).
- Sin regenerar ni modificar `public/data/lod1/noroeste.geojson`.
- Sin localizador por ámbito, sin filtros ni estadísticas por ámbito, sin coloreado por ámbito.
- Sin cálculo espacial del ámbito por edificio, sin capa derivada «Polígonos industriales» y sin cambios en las capas del catálogo.
- Sin servidor, base de datos ni dependencias nuevas de frontend; sin cambios de CRS ni de datum vertical.
- Sin presentar el resultado como publicación municipal mientras el mantenedor no confirme la condición de transformación del Catastro (decisión 6 y «Evidencia de licencias»).

## Hechos verificados (2026-12-27, insumos locales de `qurtuba-data`)

| Hecho | Valor |
|---|---|
| `Building_INSPIRE.gpkg` (capa `building`) | 37.850 edificios, EPSG:25830 |
| `BuildingPart_MDT02.gpkg` (capa `buildingpart_mdt02`) | 155.670 partes con `height_m`, `base_z`, `top_z` |
| Santa Cruz | polígono único DERA (`cod_sipob 140210029010001`, `dera_recortada = false`, 87 vértices, 0,25 km²); **387** edificios por centroide (misma cifra por punto sobre la superficie); 377 con huella íntegra dentro y 10 que no lo están (11 si se cuentan las que solo tocan el borde) |
| Partes de Santa Cruz | 1.053; 52 sin `height_m` y 13 sin `base_z` |
| Usos de Santa Cruz | 335 residencial, 36 industrial, 6 comercio, 6 servicios públicos, 2 oficinas, **1 agrícola** |
| Pol. Ind. Las Quemadas | polígono único DERA (`cod_sipob 140210022990020`, 102 vértices, 2,32 km²); **446** edificios; ninguno o uno cruza el borde según cómo se cuente el contacto |
| Partes de Las Quemadas | 1.520; 39 sin `height_m` y 11 sin `base_z` |
| Usos de Las Quemadas | 362 industrial, 47 oficinas, 22 comercio, 9 residencial, 4 servicios públicos |
| Total fase 1 | 833 edificios nuevos (+ 1.370 del piloto = 2.203) |
| Colindancias | Las Quemadas toca a Pol. Ind. Tecnocórdoba y a Las Quemadillas sin solape (<1 m²); sus edificios no se incluyen |

Las cifras son evidencia fechada: se recalculan en la implementación. Las partes sin altura son edificios sin volumen fiable y siguen la regla de exclusión del piloto.

## Acceptance Scenarios

### Scenario 1: Generación de los dos ámbitos
Given los insumos `Building_INSPIRE.gpkg` y `BuildingPart_MDT02.gpkg` y las fronteras DERA versionadas
When se ejecuta el pipeline para Santa Cruz y para Las Quemadas
Then se publican `santa-cruz.geojson` y `las-quemadas.geojson` con sus manifiestos (conteos, exclusiones, sha256 de los insumos, regla de recorte, procedencia de la frontera, `license_status = accepted_by_maintainer` según la decisión 6, `vertical_datum_status = unverified`); los edificios con volumen coinciden con el cálculo independiente (Scenario 6) y el uso «agrícola» aparece con etiqueta.

### Scenario 2: Carga combinada
Given el registro `ambitos.json` y los tres ficheros
When el usuario activa la capa LOD1
Then se dibujan los edificios de los tres ámbitos como una sola capa; la selección, las temáticas, el resumen de la zona visible y el enriquecimiento de #193 funcionan sobre la colección combinada; el enriquecimiento de portales sigue sin bloquear el dibujado.

### Scenario 3: Ficha con ámbito
Given un edificio seleccionado de cualquiera de los tres ámbitos
When se abre su ficha
Then incluye una fila «Ámbito» con el nombre y el tipo (por ejemplo «Santa Cruz · núcleo secundario») y su fuente («DERA»); la ficha de 11 campos de `lod1-ficha-simplificada` no pierde ninguno; es legible a 375 y 1280 px y accesible por teclado.

### Scenario 4: Centrado por ámbito
Given la capa LOD1 activa
When el usuario elige un ámbito en el control de centrado
Then el mapa se encuadra en su caja; si el encuadre actual no contiene edificios se ofrece el mismo atajo que hoy («Centrar en el piloto»), ahora por ámbito. El control es operable por teclado y tiene nombre accesible.

### Scenario 5: Degradación
Given que falla la descarga de uno de los ficheros de ámbito o el registro es inválido
When se carga la capa
Then se dibujan los ámbitos disponibles, se avisa de forma discreta de cuáles no están disponibles y no hay errores no capturados en consola; si falla `ambitos.json`, se cae al comportamiento actual (solo Noroeste).

### Scenario 6: Validación independiente
Given un script de referencia en Python (geopandas, fuera del código de producción) que recorta y agrega por su cuenta
When se compara con los GeoJSON publicados
Then coinciden, edificio a edificio, `building_id`, `use`, `floors`, `height_m`, `base_z` y `top_z` con 0 diferencias, y los recuentos de los manifiestos; el fixture y el resultado esperado se versionan.

> Desviación aceptada: la comparación con los `.gpkg` completos solo es reproducible en local (`qurtuba-data` es externo al repositorio). En el repositorio se versiona un fixture sintético (`test_independent_reference_matches_published_geojson` y `test_independent_reference_detects_a_tampered_geojson` en `data-pipeline/tests/test_lod1_pilot.py`) que ejecuta `ambitos_reference.py` contra la salida de `build_pilot`.

## Repository Research

Inspeccionado: `data-pipeline/src/qurtuba_geohub_data/lod1/cli.py` y `pilot.py` (`load_boundary` exige **exactamente una** feature; `build_pilot` recorta por centroide; opción `--dataset-name`, `--boundary`, `--public-dir`), `data-pipeline/sources/lod1/noroeste-boundary.geojson`, `public/data/lod1/noroeste.manifest.json`, `src/viewer-sources.ts` (`LOD1_NOROESTE_URL` fijo), `src/viewer-capabilities.ts` (capa `lod1-noroeste`, texto «Distrito Noroeste», 1.370 edificios, «Centrar en el piloto»), `src/viewer.ts` (varios usos de `capaActiva["lod1-noroeste"]`), `src/viewer-lod1.ts` (usa `use_label` del GeoJSON o `lod1UseLabel`), `docs/specs/lod1-noroeste-piloto.md`, `enriquecimiento-lod1-portales.md` y `lod1-ficha-simplificada.md`, y los GeoJSON DERA del catálogo.

No inspeccionado en detalle: `src/viewer-lod1-stats.ts` (comprobar etiquetas de uso y el caso «agrícola»), el control de encuadre del piloto y los alias de URL de la capacidad `edificios-noroeste`. El implementador debe revisarlos y registrarlo.

Los ficheros DERA en el catálogo están en EPSG:4326; el insumo de Catastro en EPSG:25830. El recorte se hace en EPSG:25830 con la frontera reproyectada, como en el piloto.

ADR relevantes: 0001 (arquitectura estática, respetada), 0002 (MapLibre + deck.gl), 0003 (LOD1 interactivo y analítico). Ningún ADR cambia en esta fase.

## Technical Approach

1. **Fronteras.** Extraer de los GeoJSON DERA del catálogo el polígono de cada ámbito (Santa Cruz: `T07_07_NucleosUrbanos_pol`, `nombre = Santa Cruz` y `cod_mun = 14021`; Las Quemadas: `T07_01_Poblaciones`, `nombre = Pol. Ind. Las Quemadas`) y guardarlos como `data-pipeline/sources/lod1/santa-cruz-boundary.geojson` y `las-quemadas-boundary.geojson`, con las propiedades de procedencia que ya usa `load_boundary` (`kind = dera-polygon`, no `manual-working-boundary`).
2. **Pipeline.** Reutilizar `build_pilot` con `--boundary` y `--dataset-name` por ámbito. Cambios mínimos: aceptar fronteras DERA en `load_boundary` y declarar el tipo de frontera en el manifiesto. No cambiar la lógica de agregación ni las reglas de exclusión.
3. **Registro de ámbitos.** `public/data/lod1/ambitos.json` (curado) con `id`, `nombre`, `tipo`, `fuente_ambito`, rutas, `bbox` y recuentos; una prueba comprueba que cada entrada existe y que sus recuentos y sha256 coinciden con el manifiesto.
4. **Visor.** Sustituir la URL fija por la lista del registro; descargar en paralelo, añadir el ámbito a las propiedades de cada edificio al parsear y concatenar en una única colección; reutilizar `parseLod1Collection`. Mantener `lod1-noroeste` como id interno.
5. **Ficha y capacidades.** Fila «Ámbito» en la ficha; actualizar los textos y el recuento de «Edificios» en `viewer-capabilities.ts`; añadir el control de encuadre por ámbito.
6. **Referencia independiente.** Script Python de verificación en `data-pipeline/` (no de producción) que genera el resultado esperado del fixture.

## Expected File Changes

- `data-pipeline/sources/lod1/santa-cruz-boundary.geojson`, `las-quemadas-boundary.geojson` — crear.
- `data-pipeline/src/qurtuba_geohub_data/lod1/pilot.py`, `cli.py` — modificar lo mínimo; pruebas en `data-pipeline/tests/`.
- `public/data/lod1/santa-cruz.geojson`, `santa-cruz.manifest.json`, `las-quemadas.geojson`, `las-quemadas.manifest.json`, `ambitos.json` — crear (generados salvo el registro).
- `src/viewer-sources.ts`, `src/viewer-lod1.ts`, `src/viewer.ts`, `src/viewer-capabilities.ts`, `src/style.css` — modificar; pruebas asociadas (`viewer-lod1.test.ts`, `viewer.test.ts`, `viewer-capabilities.test.ts`, `ficha.test.ts`).
- `feature_list.json`, `PROGRESS.md`, esta spec, `docs/specs/lod1-noroeste-piloto.md` (nota de vigencia) — actualizar.

## Visual Design Impact

Sin identidad visual nueva. Solo una fila en la ficha, un control de selección de ámbito con los tokens existentes y la etiqueta del uso «Agrícola» en la leyenda y el resumen. Revisar contraste de la nueva categoría de uso.

## Durable Documentation Impact

- `AGENTS.md`, `CONSTRAINTS.md`, `ARCHITECTURE.md`: no necesarios (no cambia el proceso ni la arquitectura).
- `CONTEXT.md`: actualizar si se fija el término «ámbito» (distinto de «área demostrativa» del modelo de dominio).
- `docs/domain-model.md`: valorar una línea que relacione ámbito LOD1 y área demostrativa.
- ADR: no necesario en la fase 1; sí en la fase 2.

## Implementation Plan

Tareas ordenadas: (1) fronteras y script de referencia; (2) pipeline y generación; (3) comparación con la referencia; (4) registro de ámbitos y su prueba; (5) carga combinada en el visor; (6) ficha, capacidades y encuadre; (7) degradación y accesibilidad; (8) documentación y evidencias.

## Verification Plan

- Python: `uv run --directory data-pipeline ruff check src tests`, `ruff format --check`, `mypy src`, `pytest`.
- Frontend: `npm run check` y `npm run build`; pruebas de registro inválido, un fichero que falla, uso agrícola, ficha con ámbito y orden de carga.
- Pre-commit y `./init.sh`.
- Manual (mantenedor): los tres ámbitos en `visor.html` en 3D y 2D, a 375 y 1280 px, con teclado; fallo de red simulado; tiempo de carga y memoria anotados (esperable: +~1 MB de GeoJSON).
- Validación independiente L2 con `feature-validator`: recuentos, CRS, regla de recorte, bordes (unos 10 edificios de Santa Cruz y 0 o 1 de Las Quemadas con la huella parcialmente fuera), atribución y que Noroeste no cambia (sha256 del GeoJSON idéntico).

## Evidence To Capture

Recuentos por manifiesto, comparación con la referencia, sha256 de `noroeste.geojson` antes y después, tamaños y tiempos de carga, capturas de la ficha y del control de ámbito, y resultados de los gates.

## Riesgos y preguntas abiertas

- **Licencias:** aceptadas por el mantenedor el 2026-12-27 (decisión 6) y evidencia oficial registrada en los manifiestos. Queda pendiente confirmar la condición de transformación del Catastro (ver «Evidencia de licencias»). La licencia de los derivados y el enlace externo de fachada siguen por revisar.
- **Datum vertical** sin verificar: sin cambios respecto al piloto.
- **Frontera DERA frente a Catastro:** unos 10 edificios de Santa Cruz y 0 o 1 de Las Quemadas tienen la huella parcialmente fuera del polígono; se incluyen por centroide. El manifiesto declara la regla, no el número.
- **Ámbito por dataset:** no sirve cuando los ámbitos solapen o cuando haya un único fichero municipal (fase 2).
- **Preguntas:** nombre visible de la capa y de la capacidad «Edificios»; si el control de ámbito es lista o conmutador; si Noroeste se presenta como «Distrito Noroeste» (distrito, no núcleo) en el campo «Ámbito».

## Modelo recomendado para la implementación

`sonnet` (`claude-sonnet-5-5`), effort `high`: reutiliza el pipeline y el cargador existentes, pero hay corrección espacial, un contrato de datos nuevo y refactor del cargador del visor. Escalar a `opus` (`claude-opus-5-5`) si la carga combinada exige rediseñar el cargador o el estado de la capa, o si la validación independiente devuelve `revise` por la corrección del recorte.

## Decisiones de implementación (2026-12-27)

- **Spec aprobada** por el mantenedor, con las decisiones 1 a 6 y los valores por defecto siguientes para las preguntas abiertas: nombre visible de la capa «Edificios LOD1» (el id interno sigue siendo `lod1-noroeste`); control de ámbito como lista desplegable con etiqueta «Ámbito» y botón «Centrar en el ámbito»; Noroeste aparece como «Distrito Noroeste · distrito de la cabecera».
- **Recuentos medidos:** Santa Cruz 387 candidatos y 386 con volumen (1 sin parte con altura); Las Quemadas 446 y 442 (4 sin altura); la capa suma 2.198 edificios publicados.
- **Pipeline:** `build_pilot` y la CLI aceptan `--feature`, `--issue` y `--license-status` (`pending` por defecto, `accepted_by_maintainer`); con una frontera que no es `manual-working-boundary` la limitación del manifiesto describe el recorte DERA por centroide. La salida de Noroeste no cambia.
- **Licencia:** los tres manifiestos (Noroeste, Santa Cruz y Las Quemadas) llevan `license_status = accepted_by_maintainer` y un bloque `license` con la evidencia oficial; ver «Evidencia de licencias».
- **Referencia independiente:** `data-pipeline/src/qurtuba_geohub_data/lod1/ambitos_reference.py` (verificación, no producción).
- **Visor:** `src/lod1-ambitos.ts` (registro y tipos), `loadLod1Ambitos` en `src/viewer-lod1.ts` (unión, deduplicación por `building_id` y degradación), selector y aviso en `src/viewer.ts`; `ambito` se asigna al cargar y no viene del GeoJSON.
- **Revisión del validador (2026-12-27, `revise`) y correcciones:** textos con cifras de Noroeste o «piloto» corregidos en el Resumen, la capacidad, la ficha, la portada y las estadísticas; `bearing: 0` en el centrado de ámbitos nuevos; atribución de los manifiestos de ámbito sin PNOA; test del script de referencia con fixture sintético; test de que `ambito` sobrevive al enriquecimiento. Deuda anotada: reintentar un ámbito que falló sin recargar la página, anuncio del aviso de ámbitos no disponibles en lectores de pantalla y definición de «ámbito» en `CONTEXT.md`.
- **Fuente del ámbito (2026-12-31, hallazgo A1 de la validación):** la fila «Ámbito» muestra debajo del nombre y el tipo la línea «Fuente: …» con el campo `fuente` del registro. Santa Cruz y Las Quemadas indican la capa DERA; Noroeste, su delimitación manual, porque no procede de DERA.
- **No inspeccionado:** los alias de URL de la capacidad `edificios-noroeste` no se han modificado; `src/viewer-lod1-stats.ts` etiqueta el uso agrícola con `use_label` del GeoJSON y las pruebas existentes pasan.

## Evidencia de licencias (comprobada el 2026-12-27)

Textos oficiales leídos íntegros; se registran en el bloque `license` de cada manifiesto.

**Catastro (INSPIRE, Edificios).** «Licencia de acceso y uso de los servicios y conjuntos de datos INSPIRE de la Dirección General del Catastro», versión 1.0, julio 2016: <https://www.catastro.hacienda.gob.es/webinspire/documentos/Licencia.pdf>.

- Es una licencia de cesión de derechos propia del Catastro; **no es CC BY**. El documento **no fija una fórmula de atribución**: se cita a la Dirección General del Catastro como origen.
- «Se autoriza el uso público, incluido el comercial, de la información catastral que haya sido sometida a cualquier proceso previo de transformación»; «no se autoriza la difusión, distribución o comercialización de la información original suministrada, que no puede ser difundida por Internet […] sin su previa transformación».
- «La transformación […] no podrá suponer alteración del contenido de la información catastral ni desnaturalización de su sentido». Los nuevos productos no suplantarán a los del Catastro: se entiende que suplantan si se identifican como «cartografía catastral», «información catastral» o términos equivalentes. Por ello la ficha de capacidades dice «ficha del edificio» y no «ficha catastral».
- La información distribuida «carecerá de fehaciencia» respecto de las circunstancias físicas, jurídicas o económicas de los inmuebles, y la DG del Catastro no responde de los productos generados.

**MDT02 (IGN/CNIG).** Política de datos del Centro de Descargas <https://centrodedescargas.cnig.es/CentroDescargas/politica-datos> y licencia <https://www.ign.es/resources/licencia/Condiciones_licenciaUso_IGN.pdf> (Orden FOM/2807/2015): uso libre y gratuito con licencia CC-BY 4.0 y mención del origen y propiedad. La cadena del producto procede de la tabla <https://www.scne.es/productos.html>: producto `MDT02-cob2`, fecha `2015-2021` (los ficheros usados son COB2). Para una obra derivada: **«Obra derivada de MDT02-cob2 2015-2021 CC-BY 4.0 scne.es»**, visible junto a los datos (a pie de mapa) y repetida en los metadatos (resumen, linaje y restricciones de acceso o equivalentes).

**Dónde se aplica.** Atribución del mapa (`src/viewer.ts`), `attribution` y `license` de los tres manifiestos, y limitaciones de la capacidad y de la ficha de la aplicación.

**Pendiente (no resuelto por esta evidencia).** Que el mantenedor confirme que el GeoJSON publicado (huella y atributos del Catastro transformados en volúmenes con altura agregada) cumple la condición de transformación: el texto prohíbe difundir la información original sin transformar. No es asesoramiento jurídico.
