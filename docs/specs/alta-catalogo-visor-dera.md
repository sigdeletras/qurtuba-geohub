# Feature Implementation Spec: Alta de las capas DERA recortadas en el catálogo y el visor

## Source Feature

- `id`: `alta-catalogo-visor-dera`
- `area`: `datos`
- `depends_on`: `extraccion-capas-dera-cordoba` (`accepted`), `visor-capas-catalogo-gestion` (`accepted`)
- `status`: `not_started` al aprobarse esta versión
- Issue: [#176](https://github.com/sigdeletras/qurtuba-geohub/issues/176)
- Nivel: **L1**, reclasificado por el mantenedor el 2026-12-26 desde el L2 propuesto. AGENTS.md sitúa los cambios de CRS en L2; el mantenedor asume la decisión porque ETRS89 → WGS84 es una transformación de precisión submétrica, sin mediciones ni recortes nuevos. Sin `feature-validator` independiente; la validación es por pruebas, comprobación independiente de recuentos y revisión del mantenedor en la PR.
- Estado: **aprobada por el mantenedor el 2026-12-26** con los 4 puntos de la sección «Decisiones».

## Goal

Publicar en el catálogo estático y poder cargar en el visor una **primera tanda de 21 capas DERA** ya recortadas al término de Córdoba (unidad 1), con licencia, atribución, enlace a la fuente y la transformación aplicada. El flujo debe permitir añadir más capas después con solo ampliar una lista, sin nueva spec.

## Decisiones (2026-12-26)

1. **Qué se publica:** las 21 capas de la tabla siguiente. Quedan fuera las 14 capas `review_required`, las capas pesadas (`T02_08_Malla250m`, `T09_14_RedCarreteras`) y el resto de capas con salida; se añaden en tandas posteriores.
2. **Dónde:** GeoJSON WGS84 en Git, bajo `public/data/catalogo/dera/<dataset>/<capa>.geojson`. Sin almacenamiento externo ni ADR nuevo mientras el total siga siendo de pocos MB.
3. **Estructura:** un dataset por paquete DERA y un recurso por capa; temas existentes cuando encajen y los mínimos nuevos necesarios.
4. **Nivel:** L1 (ver arriba).

### Capas de la primera tanda

| Dataset (paquete) | Capas |
|---|---|
| Relieve (`01_relieve`) | `T01_03_CurvaNivel` |
| Hidrografía (`03_hidrografia`) | `T03_01_Rio`, `T03_02_MasaAgua`, `T03_06_Embalse`, `T03_13_CanalArtificial` |
| Sistema urbano (`07_sistema_urbano`) | `T07_07_NucleosUrbanos_pol` |
| Transportes (`09_transportes_comunicaciones`) | `T09_07_Gasolinera`, `T09_10_EstacionTren`, `T09_21_Ferrocarril`, `T09_22_ViasPecuarias` |
| Patrimonio (`11_patrimonio`) | `T11_09_RedNatura_ZEC`, `T11_09_RedNatura_ZEPA`, `T11_18_BienesProtegidos_pol`, `T11_19_EntornosProteccionBIC`, `T11_21_PatrimonioMundialBienes_pol` |
| Servicios (`12_servicios`) | `T12_04_Farmacia`, `T12_09_ArchivoBiblioteca`, `T12_20_Museo`, `T12_21_Alojamiento`, `T12_24_InstalacionesDeportivas` |
| Límites (`13_limites_administrativos`) | `T13_24_BarrioUrbano` |

El publicador debe fallar si alguna capa de la lista no está `included`, no tiene entidades o no tiene licencia `verified_by_general_terms`.

## Non-Goals

- Sin cambios en la extracción, el recorte, los umbrales ni las exclusiones de la unidad 1.
- Sin servidor, base de datos ni dependencias nuevas de frontend; sin cambios en el motor del visor.
- Sin simplificar ni generalizar geometrías; sin recalcular campos de medida heredados.
- Sin GeoPackage, PMTiles ni otros formatos.
- Sin las 14 capas `review_required`, las capas pesadas ni las demás capas con salida (tandas posteriores).
- Sin cambios de interfaz salvo los imprescindibles para mostrar los datasets nuevos (iconos de tema).

## Acceptance Scenarios

### Scenario 1: Publicación reproducible
Given `data-pipeline/out/dera/` con `informe.json` en estado `correcta`
When el mantenedor ejecuta el comando de publicación
Then se genera un GeoJSON por capa de la tanda y se actualiza `index.json` con sus datasets, recursos y temas; dos ejecuciones dan los mismos SHA-256; el resto de `index.json` (datasets municipales) no cambia de contenido.

### Scenario 2: Corrección geométrica
Given un GeoPackage de salida en EPSG:25830
When se convierte
Then el GeoJSON está en EPSG:4326 (lon/lat), con 6 decimales y polígonos con la orientación de RFC 7946; tiene tantas entidades como `n_salida` del informe, ninguna vacía ni inválida y todas dentro del término transformado; conserva todos los atributos, `dera_fid` y `dera_recortada`.

### Scenario 3: Catálogo
Given las 21 capas publicadas
When se abre `catalogo.html`
Then aparecen sus datasets con licencia CC-BY-4.0, la atribución literal «Fuente: Instituto de Estadística y Cartografía de Andalucía», enlace a la fuente, descripción literal de DERA, nº de entidades, geometría, bbox, tamaño, SHA-256 y la transformación aplicada (recorte por intersección con `T13_01_TerminoMunicipal`, reproyección a EPSG:4326); la ficha mantiene su tabla como alternativa textual.

### Scenario 4: Visor
Given el visor 2D/3D
When cargo una capa DERA desde «Catálogo» o con `?catalogo=dataset/recurso`
Then se dibuja y se gestiona como cualquier capa del catálogo (visibilidad, orden, color, popup) y su atribución se añade a las del mapa.

### Scenario 5: Fallo
Given un GeoJSON truncado, un CRS distinto de EPSG:25830, un recuento distinto del informe o una capa no permitida
When se ejecuta la publicación
Then falla con un mensaje accionable, no escribe esa salida y deja intacto `index.json` y la última publicación válida.

## Repository Research

- `docs/specs/extraccion-capas-dera-cordoba.md` y ADR 0011: salida GeoPackage EPSG:25830, licencia CC-BY-4.0 y evidencia IECA.
- `data-pipeline/sources/dera/manifest.json` y `data-pipeline/out/dera/informe.json`: capas, descripciones literales, estado de licencia, `n_salida`, atribución.
- `scripts/catalogo-datos.mjs`: genera hoy `public/data/catalogo/index.json` completo, con temas y datasets municipales curados y descarga de red. Reescribe el índice entero.
- `src/catalogo-data.ts`: contrato `Tema`/`Dataset`/`Recurso` (`schema_version` 1.0); `src/catalogo.ts`: mapa de iconos de tema (`ICONOS`); `src/viewer-catalog-layers.ts`: carga `./${recurso.archivo}`.
- `docs/specs/catalogo-integracion-hibrida-municipal.md` §5, §6, §10: modalidad «derivado local», procedencia y transformaciones.

## Technical Approach

1. **Publicador en Python**: subcomando `publish` de `qurtuba-extract-territory` (`territorial/publish.py`). Lee `informe.json`, el manifiesto, los GeoPackage y la lista curada `data-pipeline/sources/dera/catalogo.json` (datasets, temas, colores, capas de la tanda). Reproyecta con pyproj (EPSG:25830 → EPSG:4326), escribe GeoJSON con 6 decimales y orientación RFC 7946 y valida recuentos, validez, CRS y contención. Escritura atómica.
2. **Índice**: el publicador fusiona de forma idempotente en `public/data/catalogo/index.json` los temas y datasets DERA (ids con prefijo `dera-`), sin tocar los municipales ni requerir red. `scripts/catalogo-datos.mjs` conserva, al regenerar, los datasets `dera-*` y los temas que ellos usan del índice anterior.
3. **Metadatos**: cada recurso lleva descripción literal de DERA, `url_origen` (fuente DERA/IECA), `bytes`, `sha256`, `entidades`, `geometria`, `bbox` y un campo opcional `transformaciones`; el contrato se amplía solo con campos opcionales.
4. **Interfaz**: solo iconos de los temas nuevos y mostrar `transformaciones` en la ficha si existen.

## Expected File Changes

- `data-pipeline/src/qurtuba_geohub_data/territorial/publish.py`, `cli.py` — crear/modificar.
- `data-pipeline/sources/dera/catalogo.json` — crear (lista curada).
- `data-pipeline/tests/test_territorial_publish.py` — crear (datos sintéticos).
- `public/data/catalogo/dera/**` y `public/data/catalogo/index.json` — generar.
- `scripts/catalogo-datos.mjs` — modificar (conservar `dera-*`).
- `src/catalogo-data.ts`, `src/catalogo.ts` (+ tests) — modificar (campo opcional, iconos, ficha).
- `feature_list.json`, `PROGRESS.md`, `docs/specs/extraccion-capas-dera-cordoba.md` §11 — actualizar.

## Verification Plan

- Python: `uv run --directory data-pipeline ruff check src tests`, `ruff format --check src tests`, `mypy src`, `pytest` (reproyección, orientación, recuentos, determinismo, fusión idempotente del índice, fallos de Scenario 5).
- Frontend: `npm run check` y `npm run build`. No ejecutar `./init.sh` ni `npm ci` si hay un servidor de desarrollo en marcha.
- Comprobación independiente con script propio: recuentos y validez de los GeoJSON frente a los GeoPackage y el informe; datasets municipales sin cambios de bytes.
- Manual (mantenedor, en la PR): una capa de puntos, una de líneas y una de polígonos en `visor.html` y la ficha en `catalogo.html`, a 375 y 1280 px.

## Evidence To Capture

Informe de publicación (recuentos, bytes y SHA-256 por capa), tamaño total publicado, resultados de los gates y revisión manual.

## Riesgos

- **Licencia:** DERA figura como excepción en el aviso legal del IECA; se aplica la licencia general por decisión del mantenedor del 2026-12-18. Las capas de esta tanda no incluyen datos de OSM.
- **CRS:** ETRS89 → WGS84 con diferencia submétrica; no usar los GeoJSON para mediciones. Los campos de medida heredados no se recalculan.
- **Calidad heredada:** `T12_24_InstalacionesDeportivas` tiene discrepancias de código de municipio conocidas (unidad 1, §16).

## Modelo recomendado para la implementación

`sonnet` (`claude-sonnet-5-5`), reasoning effort `medium`. Escalar a `high` u `opus` (`claude-opus-5-5`) si aparecen desviaciones de CRS o de recuentos, o conflictos al fusionar el índice.
