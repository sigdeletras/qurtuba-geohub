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

Publicar **100 capas más** de DERA (ya recortadas al término de Córdoba) ampliando la lista curada `data-pipeline/sources/dera/catalogo.json` y ejecutando `qurtuba-extract-territory publish`. Tras esta tanda el catálogo tendría 12 conjuntos de datos DERA (uno por paquete) y 121 recursos DERA.

## Qué entra y qué no

Capas con salida y no publicadas aún: 124. Se publican **100**; el tamaño estimado en GeoJSON es de unos 12 MB (medición de solo lectura del 2026-12-26 sin redondeo a 6 decimales, así que el real será algo menor; 5.361 entidades).

| Paquete | Capas | Nota |
|---|---|---|
| `01_relieve` | 1 | `T01_02_PuertoMontana` (OSM) |
| `02_infraestructura_geografica` | 2 | `T02_01_RedNacional`, `T02_02_GNSS` (conjunto de datos nuevo) |
| `03_hidrografia` | 10 | el resto de la hidrografía |
| `04_medio_fisico` | 12 | todo el paquete (conjunto de datos nuevo) |
| `06_usos_del_suelo` | 1 | `T06_02_Paisaje` (conjunto de datos nuevo) |
| `07_sistema_urbano` | 5 | incluye `T07_06_ZonaVerde` (OSM) y `T07_01_Poblaciones` (1,2 MB) |
| `08_tejido_economico_productivo` | 9 | sin `T08_03_CADE` ni `T08_09_TerrenosCinegeticos` (conjunto de datos nuevo) |
| `09_transportes_comunicaciones` | 15 | incluye `T09_23_CarrilBici` (OSM); sin `T09_09`, `T09_29` ni `T09_14` |
| `10_infraestructuras_energeticas_medioambientales` | 13 | sin `T10_27_Edar` (conjunto de datos nuevo) |
| `11_patrimonio` | 9 | el resto del patrimonio |
| `12_servicios` | 19 | incluye `T12_14_GranComercio` (OSM); sin las 13 `review_required` |
| `13_limites_administrativos` | 4 | `T13_01_TerminoMunicipal`, `T13_27_SeccionCensal`, `T13_31_DemarcacionZBSS`, `T13_45_AreasCinegeticas` |

Quedan fuera, para una tercera tanda o definitivamente:

1. **14 capas `review_required`** (0,3 MB): `T08_03_CADE`, `T09_09_ParadaAutobus`, `T09_29_CentrosConservacionCarreteras`, `T10_27_Edar`, `T12_01_CentroSalud`, `T12_02_Hospital_CAE`, `T12_03_SedeDistritoSanidad`, `T12_05_CentroEducativo`, `T12_06_Universidad`, `T12_07_Facultad`, `T12_11_Ayuntamiento`, `T12_18_FPE`, `T12_22_EstablecimientoOcio`, `T12_32_CentrosJuntaAndalucia`. Pendiente la decisión del mantenedor (13 «solo validación» y 2 con OSM: `T09_09`, `T12_22`).
2. **5 capas de más de 2 MB** (30 MB): `T06_01_UsoSuelo` (11,5 MB), `T02_08_Malla250m` (10 MB, 20.619 polígonos), `T01_05_IntervaloAltimetrico` (3,2 MB), `T08_09_TerrenosCinegeticos` (3,1 MB), `T09_14_RedCarreteras` (2,3 MB). Requieren decidir almacenamiento o simplificación; no se simplifican en esta tanda.
3. **5 capas de soporte cartográfico** (cuadrículas y mallas): `T02_05_Cuadricula10`, `T02_06_Cuadricula50`, `T02_07_Cuadricula5`, `T02_09_Malla1km`, `T02_10_ContornoCartografico`. No aportan a la persona usuaria; se publican si el mantenedor las pide.

El publicador debe seguir fallando si una capa de la lista no está `included`, no tiene entidades o no es publicable.

## Decisiones (aprobadas el 2026-12-26)

1. Las 100 capas de la tabla; las exclusiones anteriores.
2. GeoJSON WGS84 en Git (≈12 MB más, ≈17 MB en total) y un conjunto de datos por paquete DERA.
3. **Capas OSM (4):** `T01_02_PuertoMontana`, `T07_06_ZonaVerde`, `T09_23_CarrilBici`, `T12_14_GranComercio`. Entran con el origen literal que dice DERA (decisión del mantenedor del 2026-12-18, riesgo ODbL asumido). Se añade un campo opcional `nota_origen` en el recurso, que la ficha muestra junto a la atribución del IECA. Si prefieres no asumir el riesgo aún, se quitan de la lista sin otro cambio.
4. **Temas nuevos** (INSPIRE propuesto, a revisar en la PR): `cartografia-geodesia` (paquete 02), `medio-fisico-territorio` (04 y 06), `economia-actividad` (08) y `energia-infraestructuras` (10).

## Non-Goals

- Sin cambios en la extracción, el recorte ni las exclusiones de la unidad 1.
- Sin simplificar geometrías, sin almacenamiento externo ni formatos nuevos.
- Sin cambios de interfaz salvo `nota_origen` en la ficha y los iconos de los temas nuevos.

## Acceptance Scenarios

1. **Publicación:** `publish` genera los 100 GeoJSON, fusiona en `index.json` de forma idempotente, no cambia los datos municipales ni los de la primera tanda (mismo SHA-256) y es determinista.
2. **Corrección:** cada GeoJSON tiene el mismo nº de entidades que `n_salida`, ninguna geometría vacía o inválida y todas dentro del término.
3. **Catálogo y visor:** los 12 conjuntos de datos DERA aparecen con licencia CC-BY-4.0, atribución del IECA y, en las 4 capas OSM, la nota de origen de DERA; cualquier capa se carga en el visor.
4. **Fallo:** una capa no permitida o un recuento distinto detiene la publicación sin escribir nada.

## Expected File Changes

- `data-pipeline/sources/dera/catalogo.json`: añadir capas, 5 conjuntos de datos nuevos y 4 temas nuevos.
- `data-pipeline/src/qurtuba_geohub_data/territorial/publish.py` y su test: campo opcional `nota_origen` desde el manifiesto (`source_note`) y comprobación de que las capas OSM lo llevan.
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
- Catálogo con más de 100 recursos: la lista de un conjunto de datos puede ser larga (el paquete 12 tendría 24); si molesta, es un ajuste de interfaz posterior.

## Modelo recomendado para la implementación

`sonnet` (`claude-sonnet-5-5`), effort `medium`. Escalar a `high` u `opus` (`claude-opus-5-5`) si aparecen desviaciones de recuentos o de CRS.
