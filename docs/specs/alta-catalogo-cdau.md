# Feature Implementation Spec: Alta de las capas CDAU (portales, tramos y viales) en el catálogo y el visor

## Source Feature

- `id`: `alta-catalogo-cdau`
- `area`: `datos`
- `depends_on`: `alta-catalogo-visor-dera` (`accepted`), `visor-capas-catalogo-gestion` (`accepted`)
- `status`: `not_started` al aprobarse esta versión
- Issue: [#189](https://github.com/sigdeletras/qurtuba-geohub/issues/189)
- Nivel: **L1**, aprobado por el mantenedor el 2026-12-26, por analogía con `alta-catalogo-visor-dera` (reproyección ETRS89 geográfico → WGS84, submétrica, sin mediciones ni recortes nuevos). Sin `feature-validator` independiente.
- Estado: **aprobada por el mantenedor el 2026-12-26** con las decisiones siguientes.
- Unidad siguiente (fuera de esta spec): `enriquecimiento-lod1-portales` (L2), que une al vuelo los datos de portal con el LOD1 por referencia catastral.

## Goal

Publicar en el catálogo estático, y poder cargar en el visor, las tres capas del **Callejero Digital de Andalucía Unificado (CDAU)** del municipio de Córdoba: `portalpk` (portales y puntos kilométricos), `tramo` y `vial`, con licencia, atribución, enlace a la fuente y la transformación aplicada.

## Decisiones del mantenedor (2026-12-26)

1. `portalpk` se publica **íntegra y con todos sus atributos**, sin filtrar por tipo de portal ni recortar columnas.
2. Se documenta una **excepción de peso** al criterio de «pocos MB en Git» de `alta-catalogo-visor-dera`, con el tamaño real medido.
3. La unión con el LOD1 y la asignación de barrio y distrito quedan para la unidad 2 (L2).
4. La entidad de `vial` sin geometría se **excluye** y se informa con su identificador.
5. Un único dataset `cdau-callejero` con **3 recursos** (`portalpk`, `tramo`, `vial`).
6. Nivel L1 (ver arriba).

## Non-Goals

- Sin unión con el LOD1, sin barrio ni distrito, sin cambios en la capa 3D.
- Sin PMTiles, FlatGeobuf, GeoPackage ni otros formatos; sin servidor ni dependencias nuevas de frontend.
- Sin consumo del WFS del CDAU en vivo.
- Sin filtros, recortes, simplificación de geometrías ni renombrado de atributos.
- Sin cambios en la extracción ni en la publicación DERA, salvo reutilizar sus funciones auxiliares.

## Hechos verificados (2026-12-26, sobre los ficheros locales)

Origen: `qurtuba-data/cdau/{portalpk,tramo,vial}.shp` (fuera del repo), EPSG:4258, codificación UTF-8 declarada en `.cpg`.

| Capa | Entidades | Geometría | Atributos | GeoJSON WGS84, 6 decimales | gzip |
|---|---|---|---|---|---|
| `portalpk` | 43.894 | Point | 29 | 35,8 MB | 1,3 MB |
| `tramo` | 15.486 | LineString | 13 | 9,8 MB | 1,0 MB |
| `vial` | 3.672 | LineString / MultiLineString | 16 | 4,9 MB | 0,9 MB |

- Todas las entidades son del municipio `ine_mun = 14021`.
- `vial` tiene **1 entidad con geometría nula**; `portalpk` y `tramo` no tienen geometrías nulas, vacías ni inválidas.
- `portalpk`: 75 entidades sin `refcatparc`; 43.108 `PORTAL`, 525 `DISEMINADO`, 259 `PUNTO KILOMETRICO`, 2 `ACCESORIO`.
- Total publicado ≈ 50,5 MB sin comprimir (cada regeneración añade blobs al historial de Git). Las mediciones son de un GeoJSON de prueba fuera del repo; el tamaño definitivo depende del formato final.
- Licencia: **CC BY 4.0 (Creative Commons Reconocimiento 4.0)**, confirmada por el mantenedor el 2026-12-26 con el texto de la fuente: «La licencia de uso general a aplicar a la información del Callejero Digital de Andalucía Unificado (CDAU) es la Creative Commons Reconocimiento 4.0 (CC BY 4.0) que implica la autorización para la reutilización de la información en condiciones no restrictivas, siendo posible la copia, distribución y comunicación pública, así como la producción de obras derivadas, incluso con finalidad comercial citando la autoría de la fuente.» Fuente indicada por el mantenedor el 2026-12-26: <https://www.callejerodeandalucia.es/portal/aviso-legal> (no consultada por el agente). El publicador debe fallar si el estado de licencia de la lista curada no es `verified`.

## Acceptance Scenarios

### Scenario 1: Publicación reproducible
Given los tres shapefiles con su SHA-256 registrado
When el mantenedor ejecuta el comando de publicación
Then se genera un GeoJSON por capa y se fusionan en `index.json` el tema y el dataset CDAU; dos ejecuciones dan los mismos SHA-256; el resto de `index.json` (municipales y `dera-*`) no cambia de contenido.

### Scenario 2: Corrección y fidelidad
Given un shapefile en EPSG:4258
When se convierte
Then el GeoJSON está en EPSG:4326 (lon/lat), 6 decimales, orientación RFC 7946, con tantas entidades como el origen (menos las de geometría nula, que se excluyen y se informan con su identificador), todas válidas, y **todos los atributos del origen con sus nombres y valores**; las fechas se serializan como texto ISO y los nulos como `null`.

### Scenario 3: Catálogo
Given las 3 capas publicadas
When se abre `catalogo.html`
Then aparece el dataset con licencia verificada, atribución literal, enlace a la fuente, descripción literal de CDAU, nº de entidades, geometría, bbox, tamaño, SHA-256 y las transformaciones aplicadas (reproyección EPSG:4258 → EPSG:4326, exclusión de entidades sin geometría); la ficha mantiene su tabla como alternativa textual y el tamaño de `portalpk` se muestra de forma visible.

### Scenario 4: Visor
Given el visor 2D/3D
When cargo una capa CDAU desde «Catálogo» o con `?catalogo=dataset/recurso`
Then se dibuja y se gestiona como cualquier capa del catálogo (visibilidad, orden, color, popup, tabla) y su atribución se añade a las del mapa; `portalpk` carga y se puede pan/zoom sin bloquear la interfaz de forma perceptible en un equipo de gama media (medir y registrar).

### Scenario 5: Fallo
Given un shapefile truncado, un CRS distinto de EPSG:4258, un `ine_mun` distinto de 14021, un SHA-256 distinto del registrado o una licencia no verificada
When se ejecuta la publicación
Then falla con un mensaje accionable, no escribe esa salida y deja intacto `index.json` y la última publicación válida.

## Repository Research

Inspeccionado: `data-pipeline/src/qurtuba_geohub_data/territorial/publish.py` (`convert_layer`, `merge_index`, `run_publication`, escritura atómica), `data-pipeline/sources/dera/catalogo.json` (lista curada), `scripts/catalogo-datos.mjs` y `scripts/catalogo-dera.mjs` (conservan `dera-*` al regenerar), `src/catalogo-data.ts` (contrato `Tema`/`Dataset`/`Recurso`, `transformaciones` opcional), `src/catalogo.ts` (`ICONOS`), `docs/specs/alta-catalogo-visor-dera.md`.

No inspeccionado en detalle: `src/viewer-catalog-layers.ts` y `src/viewer-catalog-table.ts` con 43.894 entidades; el implementador debe medir y, si hace falta, proponer paginación de la tabla (cambio de alcance a aprobar).

Diferencias con DERA que impiden reutilizar `convert_layer` tal cual: CRS de origen 4258 (no 25830), sin columna `dera_fid`, sin recorte al término ni comprobación de contención, shapefiles fuera del repo en lugar de GeoPackage con informe.

## Technical Approach

1. **Publicador Python** propio de CDAU (módulo hermano de `publish.py` en `territorial/` o `cdau/`, a decidir al implementar), subcomando de la CLI existente. Reutiliza `_json_value`, `_round_geometry`, orientación RFC 7946, `_atomic_write_bytes` y la fusión de índice, extrayéndolas a un módulo común si es necesario sin cambiar el comportamiento de DERA (sus tests deben seguir en verde).
2. **Entrada declarada** en `data-pipeline/sources/cdau/` (lista curada con ids, nombres, descripciones literales, ruta relativa de origen y SHA-256 de cada shapefile; las rutas absolutas no se versionan). Sin descargas desde el publicador.
3. **Validaciones:** CRS 4258, recuentos, `ine_mun`, geometrías no vacías ni inválidas (excepto la exclusión contada de nulas), unicidad de la clave (`id_por_pk`, `id_tramo`, `id_vial`), ida y vuelta 4326 → 4258 con tolerancia documentada, JSON estricto.
4. **Salida:** `public/data/catalogo/cdau/cdau-callejero/<recurso>.geojson` y fusión idempotente en `index.json`: tema nuevo (`callejero-direcciones`, con icono) y dataset `cdau-callejero` con 3 recursos. `scripts/catalogo-datos.mjs` conserva los `cdau-*` como ya hace con `dera-*`.
5. **Metadatos:** productor IECA, `url_origen` y `fuente_url` del CDAU, licencia verificada, atribución literal y descripciones literales del CDAU (a obtener de su documentación oficial; no inventar), `actualizado` según la fecha de actualización documentada de la fuente.
6. **Interfaz:** solo el icono del tema nuevo y mostrar el peso de forma destacada en la ficha.

## Expected File Changes

- `data-pipeline/src/qurtuba_geohub_data/territorial/` (módulo CDAU y `cli.py`), `data-pipeline/sources/cdau/catalogo.json` — crear/modificar.
- `data-pipeline/tests/test_cdau_publish.py` — crear (datos sintéticos).
- `public/data/catalogo/cdau/**` y `public/data/catalogo/index.json` — generar.
- `scripts/catalogo-datos.mjs`, `scripts/catalogo-dera.mjs` (o equivalente genérico) y tests — modificar.
- `src/catalogo.ts` (+ test) — icono del tema.
- `feature_list.json`, `PROGRESS.md`, `docs/specs/alta-catalogo-cdau.md` — actualizar.
- Documentación afectada: registro de licencias/fuentes si existe uno para DERA (a localizar); `ARCHITECTURE.md` y `CONSTRAINTS.md` no existen en el repo.

## Verification Plan

- Python: `uv run --directory data-pipeline ruff check src tests`, `ruff format --check src tests`, `mypy src`, `pytest` (reproyección, orientación, recuentos, atributos intactos, exclusión de nulas, determinismo, fusión idempotente, fallos de Scenario 5; los tests de DERA siguen en verde).
- Frontend: `npm run check` y `npm run build`; no ejecutar `./init.sh` ni `npm ci` con un servidor de desarrollo en marcha.
- Comprobación independiente con script propio fuera del repo: recuentos, atributos (columna a columna), validez y ida y vuelta de CRS frente a los shapefiles; datasets municipales y `dera-*` sin cambios de bytes.
- Manual (mantenedor, en la PR): `portalpk`, `tramo` y `vial` en `visor.html` (rendimiento y tabla) y la ficha en `catalogo.html`, a 375 y 1280 px.

## Evidence To Capture

Recuentos, bytes y SHA-256 por capa; tamaño total en Git; tiempos de carga de `portalpk` en el visor; resultados de los gates; licencia CC BY 4.0 con la URL del aviso legal.

## Riesgos

- **Licencia:** CC BY 4.0 confirmada por el mantenedor; la URL del aviso legal (<https://www.callejerodeandalucia.es/portal/aviso-legal>) se registra en la lista curada como `licencia.url`. La atribución es obligatoria (citar la autoría de la fuente).
- **Peso:** ≈ 50,5 MB en Git y 36 MB de GeoJSON de `portalpk` que el navegador debe analizar (1,3 MB transferidos con gzip). Excepción aceptada por el mantenedor; si el visor no rinde, se propondrá otro formato con ADR (fuera de esta unidad).
- **CRS:** ETRS89 → WGS84 con diferencia submétrica; no usar los GeoJSON para mediciones.
- **Datos personales:** `txt_app` y otros campos de texto libre de `portalpk` pueden contener nombres de edificios o de instalaciones. El CDAU es un callejero público; el implementador muestrea esos campos y avisa al mantenedor si aparece algún dato de persona física.
- **Conflictos:** otra tarea (`alta-catalogo-visor-dera-tanda-2`) modifica `publish.py` y la lista DERA; coordinar el orden de integración.

## Metadatos de la fuente (consultados el 2026-12-26)

Fuentes: Glosario del CDAU (<https://www.callejerodeandalucia.es/portal/sites/default/files/public/Glosario.pdf>) y «Especificaciones del CDAU» v7.3, 15/09/2025 (<https://www.callejerodeandalucia.es/portal/especificaciones>). Texto extraído de los PDF por el agente; las páginas HTML por sí solas no definen las capas.

- **Atribución** (decidida por el mantenedor): «Fuente: Callejero Digital de Andalucía Unificado (CDAU)».
- **Productor:** la hoja de control de las Especificaciones v7.3 indica como organismo al Instituto de Estadística y Cartografía de Andalucía; el mantenimiento de los datos es descentralizado (Entidades Locales). El campo `productor` del dataset usa el nombre del IECA con esa referencia (confirmado por el mantenedor el 2026-12-26); la atribución no lo nombra.
- **Fecha de actualización:** la fuente no declara una fecha de los datos (15/09/2025 es la versión de las Especificaciones). El publicador calcula `actualizado` como la `fecha_real` más reciente entre las tres capas y la documenta (confirmado por el mantenedor el 2026-12-26).
- **Descripciones literales** (Glosario; `descripcion` de cada recurso):
  - `portalpk`: «Portal, número o número de policía. Entidad básica puntual de un callejero que identifica y permite el acceso a una construcción o edificación tanto en núcleos de población como en diseminados. En general, se representa geométricamente en CDAU como un punto en el centro de la línea que delimita la parcela en la que se ubica la construcción.» Más «Punto kilométrico (PK). Entidad básica puntual de un callejero que señala en determinadas vías interurbanas la distancia, medida en kilómetros, desde el origen de la vía. En CDAU, los PK se mantienen en la misma tabla que los portales y los diseminados.» y «Diseminado. Por exclusión, edificación o vivienda de una entidad de población que no pueden ser incluida en el concepto de núcleo.»
  - `tramo`: «Entidad lineal básica de un callejero en la que puede descomponerse una vía y que contiene información sobre su posición y otros atributos relacionados con utilidades como la navegación o el cálculo de rutas. Todo tramo deberá estar relacionado en CDAU como mínimo con una vía.»
  - `vial`: «Entidad lineal básica de un callejero que pone en conexión los números y portales conformando una red topológica que da soporte a los movimientos de personas y vehículos. Se representa geométricamente en CDAU por el eje de la vía. Toda vía deberá estar relacionada en CDAU como mínimo con un tramo.»
- **Derechos de las Especificaciones:** el documento prohíbe reproducirlo sin consentimiento de la Junta de Andalucía. Se usan solo datos objetivos (versión, fecha, organismo, definición del campo `refcatparc`) y no se copia su texto; las descripciones salen del Glosario, que no declara esa restricción.
- **No declarado en las fuentes consultadas:** sistema de referencia de coordenadas (se usa el del `.prj` de los shapefiles, EPSG:4258).

### Notas para la unidad 2 (`enriquecimiento-lod1-portales`)

- `refcatparc` es la **referencia catastral de la parcela** (Especificaciones v7.3), igual que el identificador del edificio del LOD1; un edificio hereda los portales de su parcela.
- El portal se representa como un punto en el centro de la línea que delimita la parcela, es decir, **sobre el lindero**: el cruce espacial con los barrios puede caer en el límite entre dos barrios. La regla de desempate de la unidad 2 debe contemplarlo.

## Preguntas abiertas

Ninguna. El mantenedor confirmó el 2026-12-26 la fecha `actualizado` y el IECA como `productor`.

## Modelo recomendado para la implementación

`sonnet` (`claude-sonnet-5-5`), reasoning effort `medium`. Escalar a `high` u `opus` (`claude-opus-5-5`) si aparecen desviaciones de recuentos o de CRS, el visor no soporta `portalpk` o hay conflictos con la tanda 2 de DERA.
