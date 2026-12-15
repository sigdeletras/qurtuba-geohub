# Especificación: generación del LOD1 volumétrico desde las BuildingPart catastrales

Estado: propuesta; pendiente de aprobación humana, implementación y validación independiente L2.
Feature: `lod1-buildingpart`.
Nivel: L2 (CRS, datum vertical, topología, 3D y publicación de derivados).
Relacionado con: ADR 0001, ADR 0002, ADR 0003, ADR 0006; `lod1-catastral`; `lod1-interactivo`; Issue #118.

## Source Feature

- `id`: `lod1-buildingpart`
- `area`: `gemelo-digital`
- `depends_on`: `bootstrap-tecnico`, `seleccionar-fuente-dataset`
- `status`: `not_started`
- `source`: `feature_list.json`

La dependencia `seleccionar-fuente-dataset` se mantiene por coherencia con `lod1-catastral`; la fuente Catastro y su papel analítico ya están decididos en el ADR 0003. La generación es municipal y no requiere que existan áreas demostrativas. La publicación en el visor y el recorte a áreas demostrativas corresponden a `lod1-catastral`.

> **Nota de vigencia (2026-12-15):** la prohibición de esta especificación de combinar LOD1 con PNOA 3D queda sustituida por la decisión del mantenedor recogida en `visor-unico-capacidades`: PNOA 3D y LOD1 son capas independientes que pueden convivir en el visor único como contexto visual, sin afirmar co-registro vertical. La puerta de datum vertical sigue pendiente para cualquier co-registro, medición combinada o publicación que dependa de una referencia vertical verificada.

## Goal

Convertir la capa enriquecida `buildingpart_mdt02` en un LOD1 volumétrico reproducible, con un prisma por `BuildingPart` elegible, cota absoluta `base_z`–`top_z`, atributos catastrales conservados y un registro explícito de los elementos excluidos. La salida debe permitir validar los datos y la geometría antes de publicar y debe poder transformarse en malla estática (GLB/3D Tiles) sin volver a ejecutar los procesos de altura o de terreno.

El resultado no es un modelo arquitectónico ni un LOD2: es una volumetría simplificada, trazable y auditable, adecuada para una capa analítica e interactiva.

## Non-Goals

- Repetir o recalcular `MDSnE2.5`, `MDT02`, `height_m`, `base_z` o `top_z`.
- Modificar, corregir o sobrescribir la capa de entrada.
- Generar tejados, fachadas, aleros, patios interiores detallados, texturas o interiores.
- Producir LOD2/LOD3, CityGML semántico o un modelo BIM.
- Definir áreas demostrativas, recortar la publicación a una zona piloto o integrar la capa en el visor.
- Interpretar `base_z`/`top_z` como cotas certificadas o combinarlas con PNOA sin la puerta de validación vertical.
- Inventar alturas de reserva para edificios sin datos.
- Introducir un servidor, una base de datos o un servicio dinámico.

## Job Story

Cuando necesito publicar una capa 3D analítica de Córdoba,
quiero disponer de un LOD1 reproducible con cotas absolutas y atributos catastrales verificables,
para poder validar los edificios, excluir los registros sin altimetría y publicar después una malla estática sin alterar los datos de origen.

## Users And Permissions

- **Mantenedor del pipeline:** ejecuta la generación, revisa recuentos, razones de exclusión, hashes y el informe QA; aprueba el alcance y la publicación.
- **Agente implementador:** trabaja en rama, añade la tarea y las pruebas, ejecuta `./init.sh` y entrega una PR; no integra ni aprueba.
- **Validador independiente L2:** contrasta contrato, algoritmo, CRS, datum, topología, salidas y evidencias en una sesión distinta.
- **Consumidor posterior (`lod1-catastral` / `lod1-interactivo`):** usa la salida como entrada; no reinterpreta la elegibilidad ni las cotas.

## Hechos verificados del insumo

Comprobación realizada el 2026-12-12 sobre el fichero local `qurtuba-data/BuildingPart_MDT02.gpkg`, capa `buildingpart_mdt02`. Estas cifras son evidencia fechada, no constantes del contrato: si cambia el insumo, deben recalcularse y registrarse.

| Elemento | Valor observado |
|---|---|
| Elementos | 155.670 |
| CRS horizontal | EPSG:25830 (ETRS89 / UTM 30N), metros |
| Geometría | `Polygon` 2D, sin Z |
| Validez | 155.670 válidas; 0 vacías; 0 autointersecciones |
| Extensión aproximada | E 325.490–380.179; N 4.171.047–4.209.712 |
| Vértices | 1.357.265; máximo 440 por polígono |
| Anillos interiores | 4.568 polígonos con patios; máximo 33 |
| `height_m` no nulo | 137.019 (18.651 nulos); rango 0,1–50,2 m; p50 6,175 m |
| `base_z` no nulo | 151.109 (4.561 nulos); rango 79,755–649,492 m |
| `top_z` no nulo | 136.039 (19.631 nulos) |
| Altimetría completa | 136.039 (87,4 %): `height_m`, `base_z` y `top_z` no nulos |
| `top_z` frente a `base_z + height_m` | 0 diferencias > 0,01 m; máximo 0,001 m |
| Calidad de altura | `suficiente` 99.225; `baja` 37.794; `sin_datos` 18.651 |
| Calidad de base | `suficiente` 127.143; `baja` 23.966; `sin_datos` 4.561 |
| Área | mínimo 0,00039 m²; 23 < 0,01 m²; 857 ≤ 1 m²; 10.910 < 5 m²; máximo 121.399,7 m² |
| Duplicados exactos de huella | 7 grupos y 7 elementos adicionales (14 elementos en 7 pares) |
| Identificadores | 155.670 `gml_id` y `localId` únicos; 37.852 `catastro_ref` únicos |
| `conditionOfConstruction` | nulo en todos los registros |
| `referenceGeometry` | `true`; precisión horizontal declarada 0,1 m |

Consecuencias directas:

- La cobertura utilizable es alta, pero 19.631 elementos no tienen altimetría completa y no pueden extrusionarse sin inventar datos.
- Los 23 polígonos menores de 0,01 m² no tienen altimetría completa; la regla de área mínima no reduce la cobertura observada, pero debe existir para futuros insumos.
- Los 7 pares duplicados son una característica del origen; no se eliminan del intermedio.
- `conditionOfConstruction` no permite filtrar ruinas o estado de conservación.
- El datum vertical no está declarado en el GeoPackage. `base_z` y `top_z` son cotas ortométricas derivadas de MDT02, pero el fichero solo declara el CRS horizontal.

## Acceptance Scenarios

### Scenario 1: Generación completa y reproducible

Given la capa `buildingpart_mdt02` con 155.670 elementos
When se ejecuta el pipeline con la política por defecto
Then se generan 136.039 elementos elegibles y 19.631 excluidos, el histograma de exclusión es `missing_height=18.651` y `missing_base_z=980`, el insumo conserva su checksum y dos ejecuciones producen el mismo hash de atributos ordenado por `gml_id`.

### Scenario 2: Elemento sin altimetría

Given un elemento con `height_m` nulo y `base_z` y `top_z` presentes
When se evalúa su elegibilidad
Then queda en la capa de excluidos con `lod1_reason = "missing_height"`, no genera prisma y conserva todos sus atributos e identificadores.

### Scenario 3: Huella con patio

Given un polígono válido con un anillo interior y altimetría completa
When se extruye
Then la tapa superior conserva el hueco, se generan las paredes interiores del patio, la malla es cerrada y el volumen calculado coincide con `área × altura` dentro del 0,1 %.

### Scenario 4: Duplicado exacto de huella

Given dos elementos con la misma geometría normalizada
When se procesan
Then ambos permanecen en el GeoPackage con el mismo `duplicate_group_id`; en la fase de malla solo se emite un prisma si también coinciden `base_z` y `top_z`, y el lote conserva la lista de ambos `gml_id`.

### Scenario 5: Geometría degenerada

Given un polígono válido pero con área inferior a 0,01 m² y altimetría completa
When se evalúa
Then se excluye con `lod1_reason = "degenerate_area"` y se registra en el informe QA; no se repara ni se extrapola.

### Scenario 6: Puerta de datum vertical

Given que no existe una comparación empírica entre MDT02 y PNOA 3D Tiles
When se genera el manifiesto de publicación
Then `vertical_datum_status = "unverified"` y la escena combinada con PNOA queda bloqueada; el LOD1 puede validarse por separado, pero no se declara co-registrado.

### Scenario 7: Contrato de entrada incumplido

Given un fichero con otro CRS, otra capa, columnas obligatorias ausentes o geometrías no poligonales
When se inicia el pipeline
Then falla antes de escribir salida, muestra el campo o la comprobación incumplida y no deja un resultado parcial publicable.

### Scenario 8: Publicación estática

Given un conjunto de teselas generado para un área de prueba
When se carga en deck.gl mediante `Tile3DLayer` o en un visor 3D de validación
Then la geometría aparece en la posición y orientación correctas, sin errores de consola, y el picking devuelve el `gml_id` y los atributos esperados.

## Repository Research

### Files Inspected

- `AGENTS.md` — clasificación L2, gates, ramas, PR y prohibición de integración por agentes.
- `PROGRESS.md` — estado del proyecto y continuidad; no se ha modificado aún en esta sesión.
- `feature_list.json` — `lod1-catastral` y `lod1-interactivo`; estado `not_started` y dependencias.
- `docs/adr/0001-arquitectura-estatica-sin-base-de-datos.md` — sin servidor ni base de datos.
- `docs/adr/0002-maplibre-deckgl-como-motor-3d.md` — MapLibre + deck.gl para LOD1 y teselas.
- `docs/adr/0003-fuentes-3d-contexto-y-lod1.md` — PNOA como contexto y Catastro como capa analítica.
- `docs/development/change-planning.md` y `docs/development/github-issue-workflow.md` — flujo L2, Issue, especificación, aprobación y validación independiente.
- `docs/specs/licencia-ckan-municipal.md` — estructura y nivel de detalle de una especificación L2 del repositorio.
- `data-pipeline/pyproject.toml` — paquete Python sin dependencias geoespaciales declaradas todavía.
- `data-pipeline/src/qurtuba_geohub_data/` — solo registro y licencias; no existe módulo LOD1.
- `docs/technical-discovery.md` — pila 3D aprobada y carga bajo demanda.
- `qurtuba-data/BuildingPart_MDT02.gpkg` — esquema, geometrías, cobertura y calidad verificados.
- `qurtuba-data/add_z.py` y `qurtuba-data/qurtuba_buildingpart_mdt02.py` — procesos existentes; no se ejecutan ni se modifican.

### Existing Patterns To Follow

- Pipeline Python con `uv`, `ruff`, `mypy` estricto y `pytest`.
- Salidas estáticas y versionadas; nada de servidores ni bases de datos.
- Identificadores y atributos de origen se conservan; los derivados se añaden con nombres explícitos.
- Las decisiones de formato, CRS o datum se documentan y se validan con evidencia, no se asumen.
- Los cambios L2 se entregan en rama y PR, con Issue, especificación y validación independiente.

### Current Gaps

- No existe un lector/escritor geoespacial declarado en `data-pipeline`; habrá que añadir dependencias y actualizar `uv.lock`.
- No existe un generador de malla ni de 3D Tiles en el repositorio.
- No hay una validación empírica del datum vertical entre MDT02 y PNOA 3D Tiles.
- No hay áreas demostrativas definidas; la publicación municipal completa excede el ámbito de un sitio estático en GitHub Pages.
- No se ha verificado todavía el picking de atributos de teselas propias en deck.gl 9.4.

## Technical Approach

### 1. Contrato de entrada

El pipeline recibe una ruta a un GeoPackage y una capa, con valores por defecto:

```text
--input  <ruta>/BuildingPart_MDT02.gpkg
--layer  buildingpart_mdt02
--output-dir <ruta>/derived/lod1
```

Comprobaciones obligatorias antes de procesar:

- El fichero existe y es un GeoPackage legible.
- La capa existe y declara geometría `POLYGON` con SRS `EPSG:25830`.
- Están presentes, al menos, `gml_id`, `localId`, `namespace`, `catastro_ref`, `height_m`, `base_z`, `top_z`, `height_quality`, `base_z_quality` y los atributos catastrales originales.
- `gml_id` y `localId` son únicos y no nulos.
- Las geometrías son `Polygon` 2D no vacías; no se aceptan `MultiPolygon`, `GeometryCollection` ni geometrías con Z.
- El checksum SHA-256 del insumo se calcula al inicio y se vuelve a comprobar al final; debe coincidir.

Si falla una comprobación, el proceso termina con código distinto de cero y no escribe salida publicable.

### 2. Política de elegibilidad

Por defecto se aplica `quality_policy = "all_valid"`: se incluyen los registros con altimetría completa aunque `height_quality` o `base_z_quality` sean `baja`. La calidad se conserva y se contabiliza; no se aplica un umbral de calidad sin una decisión explícita.

Un elemento es elegible si cumple todo:

- geometría `Polygon` válida, no vacía y con área ≥ `MIN_AREA_M2 = 0,01`;
- `height_m` finito y > 0;
- `base_z` finito;
- `top_z` finito;
- `top_z > base_z`;
- `abs(top_z - (base_z + height_m)) <= 0,01` m.

Las razones de exclusión se asignan por precedencia y se guardan en `lod1_reason`:

| Código | Condición |
|---|---|
| `missing_height` | `height_m` nulo |
| `missing_base_z` | `base_z` nulo |
| `missing_top_z` | `top_z` nulo |
| `invalid_height` | no finito o ≤ 0 |
| `invalid_base_z` | no finito |
| `invalid_top_z` | no finito |
| `inconsistent_altimetry` | `top_z` difiere de `base_z + height_m` más de 0,01 m, o `top_z <= base_z` |
| `invalid_geometry` | geometría vacía, no poligonal, inválida o con anillo no simple |
| `degenerate_area` | área < 0,01 m² |

Con el insumo actual se espera: 136.039 elegibles; 19.631 excluidos; `missing_height = 18.651` y `missing_base_z = 980`; ninguna otra razón. Si el resultado difiere, el pipeline debe fallar o marcar la ejecución como revisable, porque indica un cambio de insumo o un error de lectura.

### 3. Extrusión

Para cada elemento elegible:

1. Leer la geometría 2D en EPSG:25830.
2. Normalizar la orientación: anillo exterior en sentido antihorario visto desde arriba; anillos interiores en sentido horario. El origen tiene la orientación contraria y debe invertirse de forma controlada.
3. Construir el prisma entre `z0 = base_z` y `z1 = top_z`.
4. Generar:
   - tapa inferior en `z0`, con normal hacia abajo;
   - tapa superior en `z1`, con normal hacia arriba;
   - paredes laterales del anillo exterior, con normal hacia fuera;
   - paredes laterales de cada anillo interior, con normal hacia el patio.
5. Triangular las tapas conservando los huecos. No se acepta una triangulación que rellene el patio ni que genere triángulos fuera del polígono.
6. Triangular cada pared como dos triángulos coplanares; no se añaden vértices intermedios.
7. Soldar vértices coincidentes, eliminar vértices consecutivos duplicados y descartar triángulos de área cero.
8. Validar la malla: cerrada, sin bordes libres, cada arista compartida por exactamente dos triángulos, sin NaN, volumen positivo y volumen ≈ `área × altura` dentro del 0,1 %.

No se repara una geometría inválida en silencio. Si aparece una geometría no válida, se excluye con `invalid_geometry` y se registra el motivo y el `gml_id`. La fuente actual es válida; la regla protege futuros insumos.

La altura usada es siempre `height_m`; no se recalcula a partir de `top_z - base_z` salvo para la comprobación de consistencia. Si `top_z` y `base_z + height_m` difieren dentro de la tolerancia, se usa `top_z` como cota superior y se conserva la diferencia máxima en QA.

### 4. Duplicados y geometrías extremas

- Se calcula `geometry_hash = SHA-256(WKB normalizado de la huella 2D)`.
- Todos los elementos con el mismo hash comparten `duplicate_group_id` y `duplicate_count`.
- El GeoPackage conserva todos los registros; no se deduplica la fuente.
- En la fase de malla, si dos o más elementos comparten huella y también `base_z` y `top_z`, se emite un único prisma y se guarda la lista de `gml_id` en los metadatos del lote. Si la altimetría difiere, se emiten todos los volúmenes y se marca el grupo como revisable.
- Área < 1 m²: se conserva y se marca `is_tiny_area = 1`.
- Área > 50.000 m²: se conserva y se marca `is_large_area = 1` para revisión visual; no se excluye por tamaño.
- Los 7 pares duplicados observados deben aparecer en el informe QA con sus identificadores y referencias catastrales.

### 5. Salidas

#### 5.1 GeoPackage intermedio de validación

`lod1_buildingpart.gpkg` con:

- `lod1_buildingpart`: elementos elegibles, geometría `Polygon` 2D en EPSG:25830 y todos los atributos originales.
- `lod1_buildingpart_excluded`: elementos excluidos, misma geometría y atributos, con `lod1_status = "excluded"` y `lod1_reason`.
- `lod1_run_metadata`: una fila con versión del pipeline, fecha UTC, ruta y checksum del insumo, recuentos, CRS, estado del datum vertical, método de extrusión, esquema de teselado y dependencias.
- `lod1_qa`: opcional, tabla clave/valor con los resultados del informe QA.

Campos derivados mínimos en ambas capas de elementos:

| Campo | Tipo | Uso |
|---|---|---|
| `lod1_status` | TEXT | `eligible` o `excluded` |
| `lod1_reason` | TEXT | código de exclusión; nulo si es elegible |
| `area_m2` | REAL | área de la huella en EPSG:25830 |
| `volume_m3` | REAL | `area_m2 × height_m` para elegibles; nulo si se excluye |
| `ring_count` | INTEGER | anillos interiores |
| `vertex_count` | INTEGER | vértices de la huella |
| `is_tiny_area` | INTEGER | 1 si área < 1 m² |
| `is_large_area` | INTEGER | 1 si área > 50.000 m² |
| `geometry_hash` | TEXT | SHA-256 de la huella normalizada |
| `duplicate_group_id` | TEXT | identificador del grupo; nulo si no hay duplicado |
| `duplicate_count` | INTEGER | elementos del grupo, incluido el propio |
| `pipeline_version` | TEXT | versión reproducible del pipeline |
| `generated_at` | TEXT | ISO 8601 UTC |
| `source_sha256` | TEXT | checksum del insumo |

El GeoPackage es un intermedio de validación de atributos, cobertura, calidad y topología 2D. No se usa como formato de publicación de la malla ni como sustituto de una validación 3D.

#### 5.2 Malla y publicación estática

- `lod1_buildingpart_sample.glb`: muestra pequeña para validación visual y de orientación.
- `lod1_3dtiles/tileset.json` + `lod1_3dtiles/tiles/<tile_id>.glb`: publicación 3D Tiles 1.1 por teselas.
- `lod1_buildingpart_manifest.json`: procedencia, licencias, atribución, versión, checksums, CRS, datum, recuentos y limitaciones.
- `lod1_buildingpart_qa.json`: informe QA legible por máquina.

Esquema de teselado propuesto: cuadrícula fija de 1.000 m en EPSG:25830; cada elemento se asigna a la tesela que contiene el centroide de su envolvente; la envolvente de la tesela se amplía para incluir la geometría completa. Solo se emiten teselas con elementos elegibles. Una sola LOD: hojas con `geometricError = 0`; si el rendimiento lo exige, una LOD gruesa se abordará en una feature posterior.

Cada tesela usa coordenadas locales ENU con una transformación `root.transform` a ECEF para evitar pérdida de precisión. La conversión de ejes Y-up de glTF a Z-up de 3D Tiles debe validarse con un cubo de dimensiones conocidas en una coordenada conocida. Los atributos por elemento se exponen con `_BATCHID` y batch table, o con `EXT_mesh_features` y `EXT_structural_metadata`; la elección se cierra con un spike de compatibilidad con deck.gl 9.4 y no se presupone.

### 6. Evaluación de formatos

| Formato | Papel | Ventajas | Límites | Decisión |
|---|---|---|---|---|
| GeoPackage | Intermedio de validación | OGC, QGIS, atributos, SQL, reproducible | No es un formato eficiente de malla 3D; los sólidos no encajan bien en `Polygon`/`MultiPolygon` | Sí, intermedio |
| GLB (glTF 2.0) | Contenido de tesela y muestra | Estándar, ligero, soporte deck.gl | Sin teselado ni LOD propio; atributos por elemento requieren extensiones | Sí, contenido |
| 3D Tiles 1.1 | Publicación municipal | Teselado, carga progresiva, `Tile3DLayer` | Herramientas y metadatos más complejos; hay que validar ejes, unidades y vertical | Sí, publicación |
| CityJSON | Intercambio semántico futuro | Compacto, orientado a CityGML | Sin soporte directo en deck.gl; no aporta al LOD1 inicial | No en esta fase |
| FlatGeobuf | Vector 2D estático | Rápido y sencillo | No representa malla 3D | No |
| IFC | BIM | Rico en semántica de edificación | No es el modelo de ciudad ni el formato del visor | No |

Cualquier formato adicional debe justificarse con un caso de uso, una especificación propia y una decisión de dependencia. No se añaden servicios ni infraestructura de teselado.

### 7. Puerta de datum vertical

Hechos:

- `base_z` y `top_z` son cotas ortométricas en metros derivadas de MDT02.
- El GeoPackage solo declara EPSG:25830 horizontal; no declara CRS vertical.
- El candidato de referencia vertical es EPSG:5782 (ETRS89 / Alicante height) o el datum ortométrico que confirme el CNIG; no se asume.
- El tileset PNOA 3D no declara CRS vertical en sus metadatos y usa contenido ECEF.
- Una comparación preliminar de orígenes de tesela con MDT02 fue inconcluyente; las diferencias observadas no permiten aplicar un desplazamiento constante.

Antes de combinar LOD1 y PNOA 3D en una misma escena:

1. Registrar la referencia vertical declarada por CNIG/IGN para MDT02 y para PNOA, con URL y fecha.
2. Seleccionar al menos 30 puntos de control sobre suelo abierto, distribuidos por la extensión y el rango de cota (aproximadamente 80–650 m).
3. Comparar la cota MDT02 con la superficie devuelta por PNOA 3D Tiles en la misma coordenada horizontal, usando la misma transformación EPSG:25830 → ECEF.
4. Reportar media, mediana, desviación, mínimo, máximo y percentiles 5/95 de las diferencias.
5. Decidir y registrar `vertical_datum_status`: `verified_compatible`, `verified_constant_offset`, `incompatible` o `unverified`.

Sin una decisión distinta de `unverified`, la escena combinada queda bloqueada. Un desplazamiento constante, si se demuestra, se aplica en la transformación de publicación o en el visor, nunca reescribiendo `base_z`/`top_z` del origen.

### 8. Licencias, atribución y publicación

Antes de publicar cualquier salida hay que registrar en el manifiesto:

- fuente Catastro y sus condiciones de reutilización, con URL y fecha de comprobación;
- fuente MDT02 (IGN/CNIG), atribución y licencia;
- fuente PNOA 3D Tiles, atribución y condiciones;
- licencia del derivado y obligación de atribución.

No se presupone que la licencia del dato de origen autorice la redistribución del derivado. Si la evidencia no está registrada, la publicación queda bloqueada; la generación local puede continuar para validación.

La salida municipal completa no se versiona en el repositorio. Se escribe en un directorio de salida configurable fuera de `public/`. Solo el subconjunto de un área demostrativa que se decida publicar se copia a `public/data/lod1/`, con comprobación de tamaño compatible con GitHub Pages. Esta separación evita convertir el repositorio en un almacén de datos masivo.

### 9. Determinismo y trazabilidad

- Ordenar elementos por `gml_id` antes de calcular hashes agregados.
- No incluir `generated_at` en el hash de contenido; sí incluirlo en el manifiesto.
- Registrar versión del pipeline, versión de dependencias, commit si está disponible y checksum del insumo.
- Dos ejecuciones con el mismo insumo, versión y parámetros deben producir el mismo hash de contenido y los mismos recuentos.
- Los mensajes de error incluyen `gml_id` y el campo o comprobación que falla.

## Expected File Changes

- `docs/specs/lod1-buildingpart.md` — crear; esta especificación.
- `feature_list.json` — modificar; alta de `lod1-buildingpart` y dependencia de `lod1-catastral`.
- `PROGRESS.md` — modificar; registro de la sesión de planificación.
- `data-pipeline/pyproject.toml` — modificar; dependencias geoespaciales y comando `qurtuba-build-lod1`.
- `data-pipeline/uv.lock` — modificar; bloqueo reproducible.
- `data-pipeline/src/qurtuba_geohub_data/lod1/` — crear; lector, elegibilidad, extrusión, QA, escritura GPKG y malla.
- `data-pipeline/src/qurtuba_geohub_data/lod1/cli.py` — crear; interfaz de línea de comandos.
- `data-pipeline/tests/test_lod1_*.py` — crear; contrato, elegibilidad, geometría, duplicados, determinismo y malla.
- `data-pipeline/tests/fixtures/` — crear; GeoPackage pequeño o geometrías sintéticas, sin copiar el insumo completo.
- `docs/technical-discovery.md` — actualizar si se confirma la dependencia de malla/3D Tiles.
- `docs/adr/0011-...` — evaluar; si la aprobación del formato y la puerta vertical se consideran decisión arquitectónica, crear un ADR propuesto antes de la fase de publicación.

Las rutas son provisionales hasta que el mantenedor apruebe la especificación y el diseño de dependencias.

## Visual Design Impact

- UI involved: no en esta feature. La visualización corresponde a `lod1-catastral` y `lod1-interactivo`.
- Design source: no aplica.
- Screens or states affected: ninguno.
- New design artifact required: no. La validación visual se limita a una escena 3D de prueba con un GLB/tileset y no introduce interfaz de producto.

## Durable Documentation Impact

- `ARCHITECTURE.md`: no existe en el repositorio; no se crea por esta feature. La arquitectura estática y el rol del LOD1 ya están en los ADR 0001–0003.
- `CONSTRAINTS.md`: no existe; no se crea. Las reglas de datum, licencia y no invención de alturas quedan en esta especificación y en el manifiesto.
- `AGENTS.md`: no se modifica; no cambia el procedimiento de agentes ni el arranque.
- `docs/technical-discovery.md`: actualizar solo si se confirma una dependencia o un enfoque de teselado que deba conocer el resto del proyecto.
- `docs/domain-model.md`: no se modifica; el LOD1 ya está contemplado como capa analítica.
- `docs/specs/lod1-catastral.md`: no existe; su contrato de publicación se definirá en su propia sesión.

## Implementation Plan

1. Aprobar el alcance y esta especificación; decidir si se requiere ADR para el formato y la puerta vertical.
2. Implementar el contrato de entrada, la lectura y las validaciones que fallan antes de escribir.
3. Implementar la elegibilidad, las razones de exclusión, los duplicados y el GeoPackage intermedio con QA.
4. Implementar la extrusión y la validación de malla sobre un conjunto sintético pequeño.
5. Generar una muestra GLB y validar posición, orientación, escala, huecos y cierre.
6. Implementar el teselado 3D Tiles, la transformación a ECEF y la metadata por elemento.
7. Ejecutar la puerta de datum vertical con puntos de control reales.
8. Registrar licencias, checksums, manifiesto y evidencias; preparar la PR.
9. Validación independiente L2 en una sesión distinta antes de `accepted`.

La implementación debe detenerse tras el paso 3 si el mantenedor quiere revisar la cobertura y las exclusiones antes de abordar la malla. La fase de publicación no debe empezar sin la puerta vertical y la evidencia de licencias.

## Implementation Tasks

- [ ] Añadir dependencias geoespaciales mínimas y actualizar `uv.lock` con aprobación.
- [ ] Crear el lector y el contrato de entrada con errores explícitos.
- [ ] Implementar la política `all_valid` y los códigos de exclusión.
- [ ] Calcular área, volumen, hashes, duplicados y marcas de tamaño.
- [ ] Escribir las capas `lod1_buildingpart`, `lod1_buildingpart_excluded` y `lod1_run_metadata`.
- [ ] Implementar la extrusión con huecos y la validación de malla.
- [ ] Generar la muestra GLB y el teselado 3D Tiles.
- [ ] Implementar la transformación EPSG:25830 → ENU → ECEF y el test de orientación.
- [ ] Implementar la metadata por elemento y verificar el picking en deck.gl.
- [ ] Ejecutar la puerta de datum vertical y registrar el resultado.
- [ ] Registrar licencias y completar el manifiesto.
- [ ] Añadir pruebas y ejecutar `./init.sh`.
- [ ] Actualizar `feature_list.json`, `PROGRESS.md` y la documentación afectada.

## Verification Plan

- `uv run --directory data-pipeline ruff check src tests`
- `uv run --directory data-pipeline ruff format --check src tests`
- `uv run --directory data-pipeline mypy src`
- `uv run --directory data-pipeline pytest`
- `./init.sh` — ejecuta los gates no bloqueantes y el build; no inicia servidores.
- Prueba de contrato: capa o CRS incorrectos fallan antes de escribir.
- Prueba de elegibilidad: 136.039 elegibles, 19.631 excluidos, `missing_height=18.651`, `missing_base_z=980` con el insumo actual.
- Prueba de consistencia: 0 diferencias > 0,01 m entre `top_z` y `base_z + height_m`.
- Prueba de geometría: 0 inválidas, 0 vacías, 0 autointersecciones; 4.568 polígonos con anillos interiores procesados.
- Prueba de duplicados: 7 grupos, 7 elementos adicionales, ambos `gml_id` conservados.
- Prueba de malla: cerrada, sin bordes libres, volumen positivo y volumen ≈ área × altura.
- Prueba de determinismo: dos ejecuciones con el mismo insumo y versión producen el mismo hash de contenido.
- Prueba de inmutabilidad: checksum del insumo antes y después coincide.
- Prueba de muestra GLB: posición, escala, orientación, huecos y carga sin errores.
- Prueba de 3D Tiles: `tileset.json` válido, contenidos existentes, bounding volumes correctos y picking de `gml_id`.
- Prueba de datum vertical: informe con 30 puntos, diferencias y decisión; sin decisión, `unverified`.
- Comprobación manual en QGIS: capas, atributos, recuentos, simbología y huecos.
- Comprobación manual en un visor 3D: muestra GLB y teselas de prueba.

No existe un comando E2E persistente en el repositorio; la verificación de esta feature es de pipeline y se cubre con `pytest`, el GeoPackage, el GLB/tileset y comprobaciones manuales reproducibles. No se añade un E2E de navegador porque no hay interfaz de producto en esta unidad.

## Evidence To Capture

- Salida de `./init.sh` y de los gates Python.
- Recuentos y histograma de exclusión del GeoPackage generado.
- Checksum del insumo antes y después.
- Hash de contenido de dos ejecuciones.
- Informe QA con áreas, alturas, duplicados, huecos y marcas de tamaño.
- Captura o descripción de la muestra GLB y de las teselas en un visor 3D.
- Informe de la puerta de datum vertical con puntos, diferencias y decisión.
- Manifiesto con licencias, atribución, versión y limitaciones.
- Enlace al Issue, a la especificación y a la PR.

## Validator Checklist

- [ ] La implementación se mantiene dentro del alcance y no recalcula alturas ni terreno.
- [ ] El contrato de entrada falla de forma explícita y no deja salidas parciales.
- [ ] La política de elegibilidad y las razones de exclusión coinciden con esta especificación.
- [ ] Todos los atributos e identificadores originales se conservan.
- [ ] Las geometrías con huecos se extruyen correctamente y la malla es cerrada.
- [ ] Los duplicados se conservan en el intermedio y se tratan de forma determinista en la malla.
- [ ] Las geometrías diminutas y extremas se marcan o excluyen según la regla.
- [ ] El GeoPackage declara o documenta su referencia vertical y no la inventa.
- [ ] La puerta de datum vertical está registrada y bloquea la escena combinada si no se ha validado.
- [ ] Las licencias y la atribución están registradas antes de publicar.
- [ ] La salida municipal no se versiona en el repositorio; solo el subconjunto publicado.
- [ ] Las pruebas, los gates y `./init.sh` pasan.
- [ ] `feature_list.json` y `PROGRESS.md` reflejan la evidencia y el estado correctos.
- [ ] No se ha añadido interfaz, servidor, base de datos ni funcionalidad de otra feature.
- [ ] La validación independiente L2 se ha ejecutado en una sesión distinta antes de `accepted`.

## Risks

- **Datum vertical:** MDT02 y PNOA 3D Tiles pueden no compartir referencia vertical. Sin la puerta de validación, la escena combinada puede mostrar edificios desplazados o flotantes. Es el riesgo principal de la feature.
- **Calidad altimétrica:** 37.794 alturas y 23.966 bases son de calidad `baja`; `height_m` deriva de un MDS y puede incluir vegetación, antenas u otros objetos. El LOD1 debe presentarse como volumetría aproximada, no como levantamiento.
- **Cota de base:** `base_z` procede de MDT02 y puede no coincidir con la rasante real de cada edificio, especialmente en calles con pendiente o voladizos.
- **Geometrías extremas:** el máximo de 121.399,7 m² con 2,3 m de altura y los 857 polígonos ≤ 1 m² requieren revisión visual; no se corrigen automáticamente.
- **Duplicados:** los 7 pares pueden producir z-fighting o duplicar volumen. Se conservan y se tratan en la malla, pero la decisión de visualización debe documentarse.
- **Dependencias nuevas:** geopandas, shapely, pyogrio, numpy, trimesh, mapbox-earcut y pyproj amplían el pipeline. Hay que justificarlas, fijarlas en `uv.lock` y comprobar que no introducen servicios ni cambios arquitectónicos.
- **3D Tiles:** la generación propia exige validar ejes, unidades, transformación ECEF y metadata por elemento. Una implementación incorrecta puede producir geometría invertida o mal posicionada.
- **Tamaño:** 155.670 elementos y 1,3 M de vértices pueden generar un volumen de teselas incompatible con GitHub Pages. La publicación municipal completa requerirá un subconjunto o un alojamiento estático adecuado.
- **Licencias:** Catastro, MDT02 y PNOA tienen condiciones propias. No se publica el derivado hasta registrar la evidencia y la atribución.
- **Determinismo:** el orden de lectura, el redondeo de comas flotantes y las versiones de las dependencias pueden alterar hashes. Hay que fijar orden, versión y formato.
- **Condición de construcción:** `conditionOfConstruction` es nulo en todo el insumo; no se puede filtrar ruinas o edificios en mal estado.

## References

- ADR 0001: arquitectura estática sin base de datos.
- ADR 0002: MapLibre GL JS + deck.gl como motor 3D.
- ADR 0003: fuentes 3D con roles distintos (contexto PNOA/LiDAR y LOD1 Catastro).
- ADR 0006: calidad desde el inicio.
- `docs/development/change-planning.md`.
- `docs/development/github-issue-workflow.md`.
- `docs/specs/licencia-ckan-municipal.md` — referencia de estructura L2.
- `qurtuba-data/BuildingPart_MDT02.gpkg` — insumo verificado.
- `qurtuba-data/add_z.py` y `qurtuba-data/qurtuba_buildingpart_mdt02.py` — procesos existentes, no modificados.
- PNOA 3D Tiles: <https://servicios3d.idee.es/pnoa-ma/json/tileset.json>.
