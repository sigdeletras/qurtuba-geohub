# Feature Implementation Spec: Alta de parcelas y establecimientos de ESPAND en el catálogo y el visor

## Source Feature

- `id`: `alta-catalogo-espand`
- `area`: `datos`
- `depends_on`: `alta-catalogo-cdau` (`accepted`), `visor-capas-catalogo-gestion` (`accepted`)
- `status`: `not_started`
- Issue: [#218](https://github.com/sigdeletras/qurtuba-geohub/issues/218)
- Nivel: **L1**, aprobado por el mantenedor el 2026-12-28, por analogía con `alta-catalogo-cdau` (reproyección sin mediciones ni cruces espaciales).
- Estado: **aprobada por el mantenedor el 2026-12-28**. Implementación autorizada el 2026-12-28.

## Goal

Publicar en el catálogo estático, y poder cargar en el visor, dos capas de **Espacios Productivos de Andalucía (ESPAND, IECA)** del municipio de Córdoba: `parcelas_catastrales` y `directorio_establecimientos`, con licencia, atribución, enlace a la fuente, transformaciones aplicadas y limitaciones visibles.

## Job story

Cuando analizo el suelo industrial de Córdoba, quiero ver qué parcelas de los espacios productivos están ocupadas o en solar y qué establecimientos hay en ellas, para conocer la actividad económica y el suelo disponible.

## Decisiones del mantenedor (2026-12-28)

1. Solo se publican `parcelas_catastrales` y `directorio_establecimientos`.

## Decisiones aprobadas (2026-12-28)

1. Un dataset `espand-cordoba` con 2 recursos: `parcelas-catastrales` y `directorio-establecimientos`, en el tema existente `economia-actividad` (sin modificarlo).
2. Todos los atributos del origen, con sus nombres y valores, incluidos `razon_soci` y `direccion`.
3. La parcela que queda inválida tras redondear a 6 decimales se repara con `make_valid` y se informa con su `refcat`; si cambia de tipo geométrico o su área varía más de un 0,1 %, la publicación falla.
4. Atribución: «Fuente: Espacios Productivos de Andalucía (ESPAND). Instituto de Estadística y Cartografía de Andalucía (IECA)».
5. `actualizado`: `2026-12-18`, fecha de los datos confirmada por el mantenedor (coincide con la última actualización de la página de producto). La lista curada la declara; no se deriva de los ficheros.

## Decisiones del mantenedor durante la implementación (2026-12-28)

Sustituyen lo que las contradiga más abajo.

1. **7 decimales** en las dos capas, en lugar de 6: con 6, la parcela `8271601UG4987S` se dividía en 2 partes (resto de 0,017 m²). Con 7 no hay geometrías inválidas ni reparaciones.
2. **Razones sociales y direcciones se publican tal cual**, también las que identifican a personas físicas, como las publica la fuente con CC BY 4.0. Decisión tomada tras avisar de que no se ha verificado la base legal de la republicación; la revisión solo cubrió los nombres sin forma jurídica reconocible.

## Non-Goals

- Sin `espacios_productivos` (su geometría ya está en `dera-tejido-economico-productivo`) ni `ciudades_industriales`.
- Sin unión con el LOD1, con CDAU ni entre las dos capas; sin indicadores derivados.
- Sin filtros temáticos, simplificación ni renombrado de atributos.
- Sin consumo de WMS/WFS en vivo, sin PMTiles u otros formatos, sin servidor ni dependencias nuevas.
- Sin clustering, simbología por atributo ni cambios en la tabla del visor.

## Hechos verificados (2026-12-28, sobre los ficheros locales)

Origen (fuera del repo): `qurtuba-data/IECA/Espacios Productivos de Andalucía_ESPAND/<capa>/<capa>.shp`. EPSG:25830; codificación declarada en `.cst` (no hay `.cpg`): ISO-8859-1.

| Capa | Entidades Andalucía / Córdoba | Geometría | Filtro | Clave | GeoJSON aprox. (gzip) |
|---|---|---|---|---|---|
| `parcelas_catastrales` | 116.906 / 2.269 | Polygon, MultiPolygon | `cod_ep` empieza por `EP14021` | `gid` | 1,9 MB (0,25 MB) |
| `directorio_establecimientos` | 48.411 / 2.363 | Point | `codmun = 14021` | `gid` | 1,0 MB (0,11 MB) |

SHA-256 de origen:

| Fichero | SHA-256 |
|---|---|
| `parcelas_catastrales.shp` | `9ff4a34a6510337e66a3fc4fc1dd8f576a83f50db78b38544405692efc660c01` |
| `parcelas_catastrales.dbf` | `72070a6c2f534a0b8e73ab200ff6a9d13e6ca09322b14044a21e5a5a08232a84` |
| `directorio_establecimientos.shp` | `bd13db3ee62300c3aa8e52677147294a9f145de049b7ae32b6ca7179d028f3bf` |
| `directorio_establecimientos.dbf` | `24c8782dd17a5abea807402c0ae575e4000a9d3fb95b4739d87e698cc7c52684` |

- Atributos de parcelas (19): `refcat`, `nombre`, `cod_ep`, `municipio`, `provincia`, `industrial`, `solares`, `otros`, `almacen_es`, `comercial`, `oficina`, `indust_agr`, `sup_total`, `uso`, `rango`, `ciudad_ind`, `dl_peak_sp`, `dl_peak_s0`, `gid`.
- Atributos del directorio (11): `gid`, `codmun`, `municipio`, `cod_ep`, `nombre`, `id_directo`, `refcat2`, `razon_soci`, `actividad`, `estrato`, `direccion`.
- En Córdoba: `refcat` con 14 caracteres en las 2.269 parcelas; sin Z; `gid` único en ambas capas.
- **1 parcela queda inválida** al reproyectar a WGS84 y redondear a 6 decimales.
- 428 establecimientos tienen `refcat2 = "Parcela sin determinar"`; los 1.935 restantes coinciden todos con un `refcat` de la capa de parcelas.
- 1.748 establecimientos comparten posición exacta con otro punto.
- En torno al 1 % de las parcelas de Córdoba no cumple que la suma de usos sea `sup_total`. No se corrige.
- Algunos puntos (37) quedan fuera de los polígonos de `espacios_productivos`. No se corrige.

## Fuentes consultadas

- Ficha de metadatos IDEAndalucía `e4f21bbc-b8a0-4ca5-b022-ca8eb7a35281` (PDF junto a los datos): CC BY 4.0, escala 1:5.000, mantenimiento anual, revisión 2024-12-20, aviso legal <https://www.juntadeandalucia.es/institutodeestadisticaycartografia/ieagen/avisoLegal/index.htm> (no consultado).
- Memoria Técnica: <https://www.juntadeandalucia.es/institutodeestadisticaycartografia/dega/sites/default/files/docs/071-espacios-productivos-MT070106.pdf>. «ESPAND no utiliza para su generación datos de carácter personal». Las parcelas salen del cruce de la cartografía de Catastro con los registros tipo 14 y 15 del fichero CAT. Los establecimientos se geocodifican a portal exacto, portal cercano (hasta 5 portales), centro o inicio de vía.
- Página de producto: <https://www.juntadeandalucia.es/institutodeestadisticaycartografia/dega/espacios-productivos-de-andalucia-espand>. Rotula la descarga como «Empresas y establecimientos (excepto autónomos)» y declara última actualización 18/12/2026 (leído por un subagente).
- **No definidos** en lo consultado: `rango`, `dl_peak_sp`, `dl_peak_s0`. No se inventa su significado.

## Acceptance Scenarios

### Scenario 1: Publicación reproducible
Given los dos shapefiles con su SHA-256 registrado
When el mantenedor ejecuta el comando de publicación
Then se generan 2 GeoJSON y se fusiona el dataset `espand-cordoba` en `index.json`; dos ejecuciones dan los mismos SHA-256; el resto del índice no cambia.

### Scenario 2: Corrección y fidelidad
Given los shapefiles en EPSG:25830
When se convierten
Then la salida está en EPSG:4326 (lon/lat), 6 decimales, orientación RFC 7946, con 2.269 y 2.363 entidades, todas válidas, todos los atributos iguales al origen (tildes correctas, nulos como `null`) y la reparación informada con su `refcat`.

### Scenario 3: Catálogo
When se abre `catalogo.html`
Then aparece el dataset con licencia, atribución, fuente, fecha, entidades, tamaño, transformaciones y estas limitaciones: posiciones de establecimientos aproximadas por geocodificación, puntos superpuestos, directorio sin autónomos según la fuente y campos sin definición publicada.

### Scenario 4: Visor
When cargo una de las capas desde «Catálogo» o con `?catalogo=espand-cordoba/<recurso>`
Then se gestiona como cualquier capa del catálogo (visibilidad, orden, color, popup, tabla) con su atribución, y el rendimiento queda medido.

### Scenario 5: Fallo
Given fichero truncado, CRS distinto de EPSG:25830, `.cst` distinto de ISO-8859-1, SHA-256 distinto, recuento filtrado distinto del declarado, clave duplicada o licencia no verificada
When se ejecuta la publicación
Then falla con mensaje accionable y no escribe salida ni toca `index.json`.

## Repository Research

Inspeccionado: `data-pipeline/src/qurtuba_geohub_data/territorial/cdau.py` y `cli.py`, `scripts/catalogo-dera.mjs`, final de `scripts/catalogo-datos.mjs`, `data-pipeline/sources/cdau/catalogo.json`, temas y datasets de `public/data/catalogo/index.json`.

No inspeccionado: `publish.py` en detalle, `src/catalogo.ts` (ficha), `src/viewer-catalog-layers.ts`, `src/viewer-catalog-table.ts`.

`cdau.py` no sirve tal cual: exige CRS 4258, `.cpg` UTF-8, columna `ine_mun`, geometrías no poligonales y columna `fecha_real`, y no filtra por municipio.

## Technical Approach

1. Módulo `territorial/espand.py` y subcomando `publish-espand --source <dir>`, reutilizando los auxiliares de `publish.py`. Mover a un módulo común solo si es necesario, sin cambiar el comportamiento de DERA y CDAU.
2. Lista curada `data-pipeline/sources/espand/catalogo.json`: metadatos, filtro, clave, recuento filtrado esperado y SHA-256. Sin rutas absolutas.
3. Lectura con `encoding="ISO-8859-1"` explícita; filtrar y después validar, reproyectar, redondear y, si procede, reparar. Comprobar ida y vuelta de CRS con tolerancia en metros documentada.
4. Salida `public/data/catalogo/espand/espand-cordoba/<recurso>.geojson` y fusión idempotente en el índice; escritura atómica solo tras validar todo.
5. `scripts/catalogo-dera.mjs`: añadir el prefijo `espand-` a los conservados.
6. Limitaciones: en `transformaciones` y en las descripciones de los recursos, sin cambiar el contrato del índice.

## Expected File Changes

- `data-pipeline/src/qurtuba_geohub_data/territorial/espand.py` (crear), `cli.py` (modificar).
- `data-pipeline/sources/espand/catalogo.json`, `data-pipeline/tests/test_espand_publish.py` (crear).
- `scripts/catalogo-dera.mjs` y sus tests (modificar).
- `public/data/catalogo/espand/**` e `index.json` (generar).
- `feature_list.json`, `PROGRESS.md`, esta spec (actualizar).

## Visual Design Impact

Ninguno: se reutilizan ficha, tema, popup y tabla existentes. La tabla del catálogo y del visor es la alternativa textual al mapa.

## Durable Documentation Impact

- `resources.md`: registrar ESPAND como integrado (**update**).
- `AGENTS.md`, `CONTEXT.md`, ADR: **not needed**, sin cambio de arquitectura, vocabulario ni reglas.
- `ARCHITECTURE.md`, `CONSTRAINTS.md`: no existen.

## Implementation Plan y Tasks

1. [x] Crear Issue (#218).
2. [x] Revisar `razon_soci` sin forma jurídica reconocible (ver Riesgos) antes de generar salida versionada.
3. [x] Lista curada y tests con datos sintéticos (filtro, codificación, reparación, fallos).
4. [x] `espand.py` y subcomando.
5. [x] Prefijo `espand-` en la conservación del índice, con test.
6. [x] Publicar, comprobar contra el origen y registrar evidencias.
7. [ ] Comprobar catálogo y visor; actualizar documentación.

## Verification Plan

- `uv run --directory data-pipeline ruff check src tests`, `ruff format --check src tests`, `mypy src`, `pytest`.
- `npm run check`, `npm run build`, `./init.sh` (sin servidor de desarrollo en marcha).
- Script independiente fuera del repo: recuentos, atributos columna a columna, validez, CRS; resto del índice sin cambios.
- Sin E2E nuevo: no cambia ningún flujo de interfaz; cubren los tests de Python y Vitest.
- Manual (mantenedor, en la PR): ficha y ambas capas en el visor a 375 y 1280 px.

## Evidence To Capture

Recuentos origen/filtrado/salida, bytes y SHA-256 por capa, `refcat` reparado y variación de área, resultado de la revisión de nombres, resultados de gates y tiempos de carga.

## Validator Checklist

L1: sin `feature-validator` independiente. El revisor comprueba los escenarios 1–5, que no se ha ampliado el alcance y que la evidencia está registrada.

## Riesgos

- **Datos personales:** la fuente declara que no los usa y rotula el directorio sin autónomos, pero 189 de 2.363 registros de Córdoba tienen una razón social sin forma jurídica reconocible por un patrón simple (no revisados uno a uno). Si alguno identifica a una persona física, se detiene la publicación y el mantenedor decide; puede elevar el nivel a L2.
- **Precisión:** los puntos no llevan campo de calidad de geocodificación; no sirven para medir ni para asignar parcela por posición.
- **Vigencia:** sin histórico en la fuente; cada actualización cambia SHA-256 y recuentos y exige actualizar la lista curada.
- **Trabajo concurrente:** hay cambios sin commit en otra rama del directorio principal (separación de aplicaciones); revisar conflictos en catálogo y visor antes de integrar.

## Preguntas abiertas

Ninguna.

## Modelo recomendado para la implementación

`sonnet` (`claude-sonnet-5-6`), reasoning effort `medium`. Escalar a `high` u `opus` (`claude-opus-5-6`) ante desviaciones de recuentos o CRS, datos personales o problemas de rendimiento.
