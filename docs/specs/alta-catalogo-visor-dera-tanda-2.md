# Feature Implementation Spec: Segunda tanda de capas DERA en el catálogo y el visor

## Source Feature

- `id`: `alta-catalogo-visor-dera-tanda-2`
- `area`: `datos`
- `depends_on`: `alta-catalogo-visor-dera` (`accepted`)
- `status`: `not_started`
- Issue: [#187](https://github.com/sigdeletras/qurtuba-geohub/issues/187)
- Nivel: **L1**, mismo criterio que la primera tanda (reclasificación del mantenedor del 2026-12-26: ETRS89 → WGS84 submétrica, sin mediciones ni recortes nuevos). Sin `feature-validator`.
- Estado: **aprobada por el mantenedor el 2026-12-26** (lista de capas, exclusiones, capas OSM con nota de origen y temas nuevos). Sin nueva spec de diseño: reutiliza el publicador y el contrato del catálogo de la primera tanda (`docs/specs/alta-catalogo-visor-dera.md`).

## Goal

Publicar **116 capas más** de DERA (ya recortadas al término de Córdoba) ampliando la lista curada `data-pipeline/sources/dera/catalogo.json` y ejecutando `qurtuba-extract-territory publish`. Tras esta tanda el catálogo tiene 12 conjuntos de datos DERA (uno por paquete) y 137 recursos DERA (143 con los municipales).

Alcance ampliado por el mantenedor el 2026-12-26: a las 100 capas de la aprobación inicial se suman 16 (las 14 `review_required` con entidades y 2 de las pesadas, `T06_01_UsoSuelo` y `T09_14_RedCarreteras`).

## Qué entra y qué no

Capas con salida y no publicadas aún: 124 más las 5 pesadas. Se publican **116** (9.581 entidades de salida; 9.579 publicadas tras 2 descartes documentados).

| Paquete | Capas | Nota |
|---|---|---|
| `01_relieve` | 1 | `T01_02_PuertoMontana` (OSM) |
| `02_infraestructura_geografica` | 2 | `T02_01_RedNacional`, `T02_02_GNSS` (conjunto de datos nuevo) |
| `03_hidrografia` | 10 | el resto de la hidrografía |
| `04_medio_fisico` | 12 | todo el paquete (conjunto de datos nuevo) |
| `06_usos_del_suelo` | 2 | `T06_02_Paisaje` y `T06_01_UsoSuelo` (conjunto de datos nuevo) |
| `07_sistema_urbano` | 5 | incluye `T07_06_ZonaVerde` (OSM) y `T07_01_Poblaciones` (1,2 MB) |
| `08_tejido_economico_productivo` | 10 | incluye `T08_03_CADE` (`review_required`); sin `T08_09_TerrenosCinegeticos` (conjunto de datos nuevo) |
| `09_transportes_comunicaciones` | 18 | incluye `T09_23_CarrilBici`, `T09_09_ParadaAutobus` (OSM), `T09_29` y `T09_14_RedCarreteras` |
| `10_infraestructuras_energeticas_medioambientales` | 14 | incluye `T10_27_Edar` (conjunto de datos nuevo) |
| `11_patrimonio` | 9 | el resto del patrimonio |
| `12_servicios` | 29 | incluye `T12_14_GranComercio` y `T12_22_EstablecimientoOcio` (OSM) y 9 `review_required` más |
| `13_limites_administrativos` | 4 | `T13_01_TerminoMunicipal`, `T13_27_SeccionCensal`, `T13_31_DemarcacionZBSS`, `T13_45_AreasCinegeticas` |

Desde [#255](https://github.com/sigdeletras/qurtuba-geohub/issues/255), `T07_06_ZonaVerde` se publica en el conjunto `dera-zonas-verdes` (ver [`catalogo-zonas-verdes-contenedores.md`](catalogo-zonas-verdes-contenedores.md)).

Por paquete: 01:1, 02:2, 03:10, 04:12, 06:2, 07:5, 08:10, 09:18, 10:14, 11:9, 12:29, 13:4 (total 116).

Quedan fuera, para una tercera tanda o definitivamente:

1. **3 capas pesadas** (16,3 MB sin redondear): `T02_08_Malla250m` (10 MB, 20.619 polígonos), `T01_05_IntervaloAltimetrico` (3,2 MB) y `T08_09_TerrenosCinegeticos` (3,1 MB). Requieren decidir almacenamiento o simplificación; no se simplifican en esta tanda. `T12_33_OrganizacionInstitucional` no tiene entidades.
2. **5 capas de soporte cartográfico** (cuadrículas y mallas): `T02_05_Cuadricula10`, `T02_06_Cuadricula50`, `T02_07_Cuadricula5`, `T02_09_Malla1km`, `T02_10_ContornoCartografico`. No aportan a la persona usuaria; se publican si el mantenedor las pide.

El publicador debe seguir fallando si una capa de la lista no está `included`, no tiene entidades o no es publicable.

## Decisiones (aprobadas el 2026-12-26)

1. Las 116 capas de la tabla; las exclusiones anteriores.
2. GeoJSON WGS84 en Git y un conjunto de datos por paquete DERA. Las descripciones de los 12 conjuntos de datos pasan a ser textos generales del tema que no enumeran capas.
3. **Capas OSM (6):** `T01_02_PuertoMontana`, `T07_06_ZonaVerde`, `T09_23_CarrilBici`, `T12_14_GranComercio`, `T09_09_ParadaAutobus` y `T12_22_EstablecimientoOcio`. Entran con el origen literal que dice DERA (decisión del mantenedor del 2026-12-18, riesgo ODbL asumido). Se añade un campo opcional `nota_origen` en el recurso (copia literal del `source_note` del manifiesto; el riesgo no va a la interfaz), que la ficha muestra en el recurso.
4. **14 capas `review_required` aprobadas por el mantenedor (2026-12-26):** 12 que solo citan OSM o Google Maps para validar (`T08_03_CADE`, `T09_29_CentrosConservacionCarreteras`, `T10_27_Edar`, `T12_01`, `T12_02`, `T12_03`, `T12_05`, `T12_06`, `T12_07`, `T12_11`, `T12_18`, `T12_32`) y las 2 con OSM integrado (`T09_09`, `T12_22`). El manifiesto de la unidad 1 no se modifica: la aprobación consta en `catalogo.json` (`revision_mantenedor` con `fecha` y `motivo` por capa; `con_nota_origen` para las 2 con OSM). El publicador acepta `review_required` solo con esa aprobación explícita y sigue fallando para cualquier otra capa.
5. **Pesadas incluidas:** `T06_01_UsoSuelo` y `T09_14_RedCarreteras`.
6. **Temas nuevos** (INSPIRE propuesto, a revisar en la PR): `cartografia-geodesia` (paquete 02), `medio-fisico-territorio` (04 y 06), `economia-actividad` (08) y `energia-infraestructuras` (10).

## Reparación de geometrías tras el redondeo (decisión del mantenedor, 2026-12-26)

Al reproyectar y redondear a 6 decimales, algunas geometrías válidas en origen dejan de serlo (autointersección de anillo o línea colapsada). El publicador, sin cambiar los decimales ni el redondeo:

- aplica `make_valid`, conserva solo las partes de la misma dimensión (polígonos o líneas), las une y normaliza a `Multi*`; comprueba que el resultado es válido, no vacío y sigue dentro del término;
- mide el cambio de área o longitud respecto al origen en EPSG:25830 y **falla** si una reparación cambia el área más de un 0,1 % o la longitud más de 1 m (umbrales de seguridad);
- si no quedan partes utilizables (vacía o colapsada a un punto), **descarta** la entidad;
- cuenta y lista cada reparación y descarte por `dera_fid` en la salida del subcomando y en `transformaciones` del recurso afectado; el recuento publicado es `n_salida` menos las descartadas documentadas, y `entidades` refleja lo realmente publicado.

Las capas ya publicadas en la primera tanda no necesitan reparación: sus GeoJSON y SHA-256 no cambian.

## Non-Goals

- Sin cambios en la extracción, el recorte ni las exclusiones de la unidad 1.
- Sin simplificar geometrías, sin almacenamiento externo ni formatos nuevos.
- Sin cambios de interfaz salvo `nota_origen` en la ficha y los iconos de los temas nuevos.
- Sin modificar el manifiesto de la unidad 1 ni los GeoJSON de la primera tanda.

## Acceptance Scenarios

1. **Publicación:** `publish` genera los 116 GeoJSON, fusiona en `index.json` de forma idempotente, no cambia los datos municipales ni los de la primera tanda (mismo SHA-256) y es determinista.
2. **Corrección:** cada GeoJSON tiene el mismo nº de entidades que `n_salida`, ninguna geometría vacía o inválida y todas dentro del término.
3. **Catálogo y visor:** los 12 conjuntos de datos DERA aparecen con licencia CC-BY-4.0, atribución del IECA y, en las 6 capas OSM, la nota de origen de DERA; cualquier capa se carga en el visor.
4. **Fallo:** una capa no permitida (incluida una `review_required` sin aprobación), un recuento que no cuadre o una reparación fuera de umbral detiene la publicación sin escribir nada.

## Expected File Changes

- `data-pipeline/sources/dera/catalogo.json`: añadir capas, 5 conjuntos de datos nuevos, 4 temas nuevos, aprobaciones `revision_mantenedor` y nuevas descripciones generales.
- `data-pipeline/src/qurtuba_geohub_data/territorial/publish.py`, `cli.py` y el test de publicación: `nota_origen`, aprobación explícita de `review_required`, reparación y descarte de geometrías.
- `src/catalogo-data.ts`, `src/catalogo.ts` (+ tests): campo opcional y su presentación en la ficha; iconos de temas.
- `public/data/catalogo/dera/**`, `public/data/catalogo/index.json`: generados.
- `feature_list.json`, `PROGRESS.md`: estado y evidencia.

## Verification Plan

- Gates de Python (`ruff`, `ruff format --check`, `mypy src`, `pytest`) y `npm run check` y `npm run build`; no ejecutar `./init.sh` ni `npm ci` con un servidor de desarrollo activo.
- Comprobación independiente con script propio: recuentos, validez, contención y SHA-256 frente a los GeoPackage y el informe; datasets municipales y de la primera tanda sin cambios.
- Medición del tamaño real publicado y revisión visual del mantenedor (una capa por geometría y la ficha con una capa OSM).

## Riesgos

- Licencia y OSM: como en la primera tanda; las 4 capas OSM añaden el riesgo ODbL ya asumido.
- Calidad heredada: `T12_24_InstalacionesDeportivas` ya publicada tiene discrepancias de código conocidas; las capas del paquete 04 son de cobertura total del término y su sentido cartográfico se revisa en la PR.
- Catálogo con más de 100 recursos: la lista de un conjunto de datos puede ser larga (el paquete 12 tiene 34); si molesta, es un ajuste de interfaz posterior.
- `T06_01_UsoSuelo` pesa unos 6,1 MB publicados (275.576 vértices): revisar su rendimiento en el visor.

## Modelo recomendado para la implementación

`sonnet` (`claude-sonnet-5-5`), effort `medium`. Escalar a `high` u `opus` (`claude-opus-5-5`) si aparecen desviaciones de recuentos o de CRS.
