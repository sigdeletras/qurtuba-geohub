# Especificación: piloto LOD1 del Distrito Noroeste en el visor

Estado: propuesta; pendiente de revisión humana y validación independiente L2.
Feature: `lod1-noroeste-piloto`.
Nivel: L2 (3D, CRS, cotas, topología y publicación de derivados).
Issue: #126.
Relacionado con: ADR 0001, ADR 0002, ADR 0003, ADR 0006; `lod1-buildingpart`; `lod1-catastral`; `lod1-interactivo`.

## Source Feature

- `id`: `lod1-noroeste-piloto`
- `area`: `gemelo-digital`
- `depends_on`: `bootstrap-tecnico`, `visor-navegacion-3d`, `lod1-buildingpart`
- `status`: `not_started`
- `source`: `feature_list.json`

Rebanada vertical autorizada por el mantenedor para validar el flujo completo con un ámbito concreto. No cierra `lod1-buildingpart`, `lod1-catastral` ni `lod1-interactivo`: su contrato municipal, la definición de áreas demostrativas y la validación empírica del datum vertical siguen pendientes.

## Goal

Generar y publicar un LOD1 de prueba del **05 Distrito NOROESTE** a partir de `BuildingPart_MDT02.gpkg`, con volúmenes extruidos sobre la ortofotografía PNOA 2D, selección de edificio y ficha de atributos catastrales básicos en el visor estático.

El resultado demuestra el flujo `GeoPackage → derivado validado → GeoJSON estático → capa deck.gl → interacción`, sin 3D Tiles y sin combinar la escena con PNOA 3D.

## Non-Goals

- Sustituir la especificación municipal `lod1-buildingpart` ni cerrar sus dependencias.
- Calcular alturas, recotas o un modelo de terreno nuevos.
- Generar mallas GLB, 3D Tiles, LOD2, texturas o semántica CityGML.
- Combinar el LOD1 con PNOA 3D Tiles o afirmar una referencia vertical certificada.
- Publicar el ámbito municipal completo o versionar el GeoPackage derivado.
- Definir el límite administrativo oficial del distrito.
- Introducir servidores, bases de datos o servicios dinámicos.

## Job Story

Cuando necesito comprobar que la plataforma puede publicar un gemelo digital de un ámbito concreto,
quiero generar un LOD1 reproducible, publicarlo como fichero estático y consultar sus edificios en el visor,
para validar el flujo de extremo a extremo antes de generalizar la publicación municipal.

## Users And Permissions

- **Mantenedor:** autoriza el piloto, revisa recuentos, exclusiones, licencias y resultado visual; no se apoya en esta unidad para declarar la publicación municipal.
- **Agente implementador:** trabaja en rama, añade pipeline, capa y pruebas, ejecuta `./init.sh` y entrega una PR; no integra ni aprueba.
- **Visitante:** navega en 3D por el distrito, selecciona un edificio y lee sus atributos.
- **Validador independiente L2:** contrasta contrato, recorte, CRS, cotas, atributos, licencias y comportamiento del visor en una sesión distinta.

## Ámbito del piloto

- Ámbito: **05 Distrito NOROESTE**.
- Delimitación: polígono manual de trabajo en `data-pipeline/sources/lod1/noroeste-boundary.geojson`, EPSG:4326, 10 vértices.
- El polígono se simplificó con tolerancia aproximada de 100 m a partir del contorno consultado del distrito el 2026-12-14. Se documenta como **ámbito de trabajo, no límite administrativo oficial**; el recurso consultado no declaraba licencia y no se redistribuye.
- Área aproximada del polígono: 2,09 km².
- Regla de recorte: un elemento entra en el piloto si el **centroide de su huella** en EPSG:25830 cae dentro del polígono. La regla es determinista y evita cortar geometrías; los edificios de borde se asignan por centroide, no por intersección.

## Hechos verificados del insumo y del recorte

Comprobación realizada el 2026-12-14 con el polígono anterior. Son evidencia fechada, no constantes del contrato.

| Elemento | Valor observado |
|---|---|
| Insumo | `qurtuba-data/BuildingPart_MDT02.gpkg`, capa `buildingpart_mdt02` |
| CRS | EPSG:25830 (ETRS89 / UTM 30N) |
| Elementos totales | 155.670 |
| Elementos con centroide en el polígono | 6.715 |
| Elegibles | 5.684 |
| Excluidos | 1.031 |
| Motivo de exclusión | `missing_height = 943`; `missing_base_z = 88` |
| Alturas elegibles | 1,313–33,775 m |
| Áreas elegibles | 0,604–17.938,1 m² |
| Polígonos con patios | 356 |
| Calidad de altura | `suficiente` 3.856; `baja` 1.828 |
| Extensión del piloto | E 341.088,9–343.178,6; N 4.194.298,4–4.196.041,9 |
| Centro aproximado | EPSG:25830 342.148,5 / 4.195.296,2; WGS84 −4,79519 / 37,89150 |

## Acceptance Scenarios

### Scenario 1: Generación reproducible

Given el insumo y el polígono manual
When se ejecuta `qurtuba-build-lod1-pilot`
Then genera 6.715 candidatos, 5.684 elegibles y 1.031 excluidos con el histograma esperado, y dos ejecuciones producen el mismo GeoJSON de contenido (sin `generated_at`).

### Scenario 2: Contrato incumplido

Given un fichero, capa, CRS, columna obligatoria o geometría no poligonal incorrectos
When se inicia el pipeline
Then falla antes de escribir salidas y muestra la comprobación incumplida.

### Scenario 3: Elemento sin altimetría

Given un candidato sin `height_m`
When se evalúa
Then queda en la capa de excluidos con `lod1_reason = "missing_height"` y no genera volumen.

### Scenario 4: Atributos y patios

Given un edificio elegible con patio
When se publica
Then el GeoJSON conserva el anillo interior, `gml_id`, referencia catastral, altura, cotas, calidad y número de plantas.

### Scenario 5: Publicación en el visor

Given la aplicación «Edificios 3D · Noroeste»
When se abre en vista 3D
Then los volúmenes aparecen sobre la ortofoto, sin teselas PNOA 3D, y el clic selecciona un edificio y muestra sus atributos.

### Scenario 6: Puerta de datum y licencia

Given que el datum vertical y las licencias no están verificados
When se genera el manifiesto
Then `vertical_datum_status = "unverified"` y `license_status = "pending"`; la escena combinada con PNOA 3D no se ofrece y la publicación se presenta como piloto de validación.

### Scenario 7: Vista 2D y cambio de aplicación

Given la aplicación LOD1 abierta en 3D
When se cambia a 2D o a otra aplicación
Then la capa LOD1 y su panel desaparecen, la ortofoto sigue disponible y no queda ningún control huérfano.

## Technical Approach

### 1. Dependencias y comando

Añadir al pipeline `geopandas`, `pyogrio`, `shapely` y `pyproj`, con `uv.lock` actualizado. Comando:

```text
uv run --directory data-pipeline qurtuba-build-lod1-pilot \
  --input ../qurtuba-data/BuildingPart_MDT02.gpkg \
  --layer buildingpart_mdt02 \
  --boundary data-pipeline/sources/lod1/noroeste-boundary.geojson \
  --output-dir data-pipeline/out/lod1 \
  --public-dir public/data/lod1
```

Valores por defecto equivalentes para ejecución desde la raíz del repositorio.

### 2. Contrato de entrada

- El fichero existe y la capa es legible.
- CRS de la capa: EPSG:25830.
- Geometrías `Polygon` no vacías; no se aceptan `MultiPolygon`, `GeometryCollection` ni Z.
- Columnas obligatorias: `gml_id`, `localId`, `namespace`, `catastro_ref`, `height_m`, `base_z`, `top_z`, `height_quality`, `base_z_quality`, `numberOfFloorsAboveGround`.
- `gml_id` y `localId` únicos y no nulos.
- Checksum SHA-256 del insumo antes y después; debe coincidir.
- El polígono debe ser un `Polygon` válido en EPSG:4326 y cubrir un área positiva.

### 3. Elegibilidad

Se reutiliza la política de `lod1-buildingpart`. Un elemento es elegible si la geometría es un `Polygon` válido con área ≥ 0,01 m², `height_m` finito y > 0, `base_z` y `top_z` finitos, `top_z > base_z` y `abs(top_z − (base_z + height_m)) ≤ 0,01` m.

Precedencia de exclusión: `missing_height`, `missing_base_z`, `missing_top_z`, `invalid_height`, `invalid_base_z`, `invalid_top_z`, `inconsistent_altimetry`, `invalid_geometry`, `degenerate_area`.

No se inventan alturas, no se reparan geometrías y no se aplica un umbral de calidad: la calidad se conserva y se muestra en la ficha.

### 4. Salidas

#### 4.1 GeoPackage derivado (validación, fuera de `public/`)

`<output-dir>/lod1_noroeste_piloto.gpkg` con:

- `lod1_pilot`: elegibles, geometría `Polygon` en EPSG:25830 y atributos originales.
- `lod1_pilot_excluded`: excluidos, misma geometría y atributos, con `lod1_reason`.
- Campos derivados en ambas capas: `lod1_status`, `lod1_reason`, `area_m2`, `volume_m3`, `ring_count`, `vertex_count`, `is_tiny_area`, `is_large_area`, `geometry_hash`, `duplicate_count`, `pipeline_version`, `generated_at`, `source_sha256`.

El GeoPackage se escribe en `data-pipeline/out/lod1/`, ignorado por Git, y no forma parte del sitio publicado.

#### 4.2 GeoJSON estático

`public/data/lod1/noroeste.geojson`:

- `FeatureCollection` en EPSG:4326, coordenadas redondeadas a 6 decimales.
- Solo edificios elegibles, ordenados por `gml_id`.
- Propiedades: `gml_id`, `catastro_ref`, `height_m`, `base_z`, `top_z`, `height_quality`, `floors`, `area_m2`, `volume_m3`.
- Sin `crs` explícito: GeoJSON usa WGS84 por defecto.
- Tamaño objetivo inferior a 10 MB.

#### 4.3 Manifiesto

`public/data/lod1/noroeste.manifest.json` con: fecha UTC, versión del pipeline, fichero y checksum del insumo, ámbito y tipo de delimitación, recuentos, histograma de exclusión, CRS, `vertical_datum_status: "unverified"`, `license_status: "pending"`, atribución provisional, ficheros publicados y limitaciones. Incluye `content_sha256` del GeoJSON para trazabilidad.

### 5. Visor

- Nueva aplicación `edificios-noroeste` («Edificios 3D · Noroeste») con vistas 2D y 3D, vista inicial 3D.
- Menú «Edificios» con la herramienta «Seleccionar».
- La vista 3D de esta aplicación **no carga** `Tile3DLayer` PNOA 3D: mantiene la ortofoto 2D y añade una `PolygonLayer` de deck.gl.
- Extrusión relativa desde el plano del mapa con `height_m`; `base_z` y `top_z` se muestran como atributos, no como geometría. Esta decisión evita una escena de edificios flotantes sin modelo de terreno y no reclama corrección vertical.
- Relleno por calidad (`suficiente` / `baja`) y color de selección diferenciado.
- Clic sobre un volumen: selección, resaltado y panel con `gml_id`, referencia catastral, plantas, altura, cota base, cota superior, calidad y superficie.
- Botón para quitar la selección; mensaje de estado accesible.
- Si el GeoJSON no carga, se informa en el estado y la vista 2D sigue disponible.
- La búsqueda geográfica existente se mantiene y sus resaltados se combinan con la capa LOD1.

### 6. Puertas de datum y licencia

- `vertical_datum_status = "unverified"`: no se combina LOD1 con PNOA 3D ni se declara co-registro vertical.
- `license_status = "pending"`: el piloto se entrega para validación. Antes de presentarlo como publicación municipal hay que registrar la reutilización de Catastro, MDT02 y PNOA, la atribución y la licencia del derivado.
- La delimitación no se presenta como límite oficial.

### 7. Determinismo

Orden por `gml_id`; sin `generated_at` en el hash; redondeo fijo de coordenadas y atributos; misma versión e insumo deben producir el mismo contenido.

Los GeoJSON se publican con saltos de línea LF y `.gitattributes` lo impone en el árbol de trabajo (`*.geojson text eol=lf`), de modo que el `content_sha256` del manifiesto se puede comprobar sobre el fichero clonado en cualquier sistema.

## Expected File Changes

- `data-pipeline/sources/lod1/noroeste-boundary.geojson` — polígono manual de trabajo.
- `data-pipeline/pyproject.toml` y `data-pipeline/uv.lock` — dependencias y comando.
- `data-pipeline/src/qurtuba_geohub_data/lod1/` — módulo del piloto y CLI.
- `data-pipeline/tests/test_lod1_pilot.py` — contrato, recorte, elegibilidad, determinismo y salidas.
- `public/data/lod1/noroeste.geojson` y `noroeste.manifest.json` — publicación estática.
- `src/apps.ts`, `src/viewer.ts`, `src/viewer-lod1.ts`, `src/viewer-sources.ts`, `src/style.css` — aplicación, capa y panel.
- `src/apps.test.ts`, `src/app.test.ts`, `src/viewer-lod1.test.ts` — pruebas.
- `feature_list.json`, `PROGRESS.md`, esta especificación.

## Visual Design Impact

- UI involved: sí, visor y ficha de la nueva aplicación.
- Perfil: visitante general; interacción principal clic sobre volumen.
- Se reutilizan la cabecera, la botonera y los paneles contextuales existentes.
- Requisitos: foco visible, panel operable con teclado, texto alternativo en el estado, contraste suficiente y diseño responsive del panel en móvil.
- El cambio no altera la dirección visual global ni introduce componentes de diseño nuevos fuera del panel de atributos.

## Durable Documentation Impact

- `docs/specs/lod1-noroeste-piloto.md`: esta especificación.
- `feature_list.json`: alta de la unidad y evidencias.
- `PROGRESS.md`: sesión, verificación y riesgos.
- `docs/technical-discovery.md`: no se modifica; la ruta deck.gl ya está decidida en el ADR 0002.
- ADR: no se modifica ninguna decisión aceptada; el piloto aplica las existentes.
- `CONTEXT.md` y `docs/domain-model.md`: no se modifican.

## Verification Plan

- `uv run --directory data-pipeline ruff check src tests`
- `uv run --directory data-pipeline ruff format --check src tests`
- `uv run --directory data-pipeline mypy src`
- `uv run --directory data-pipeline pytest`
- `npm run check`, `npm run build` y `./init.sh`.
- Pipeline real sobre el insumo: 6.715 candidatos, 5.684 elegibles, 1.031 excluidos (`missing_height = 943`, `missing_base_z = 88`), checksum del insumo sin cambios.
- Prueba de determinismo sobre el GeoJSON de contenido.
- Prueba del contrato con un GeoPackage sintético inválido.
- Prueba de recorte por centroide y de conservación de patios.
- Prueba de la capa deck.gl: extrusión, colores por calidad, selección y callback.
- Prueba del panel: atributos, limpieza, estado y ausencia de controles cuando no aplica.
- Comprobación manual en navegador: carga del GeoJSON, volumen visible, selección, cambio a 2D y a otra aplicación, consola sin errores.
- Validación independiente L2 en sesión distinta antes de `accepted`.

## Evidence To Capture

- Salida de los gates y de `./init.sh`.
- Recuentos, histograma, checksum y `content_sha256` del manifiesto.
- Tamaño del GeoJSON y del GeoPackage derivado.
- Captura o descripción de la vista 3D con un edificio seleccionado.
- Confirmación de que la aplicación no solicita el tileset PNOA 3D.
- Enlaces a Issue #126, especificación y PR.

## Validator Checklist

- [ ] La unidad se mantiene como piloto y no cierra las features municipales pendientes.
- [ ] El polígono se documenta como manual y no como límite oficial.
- [ ] El contrato falla antes de escribir y el insumo no se modifica.
- [ ] La elegibilidad y las exclusiones coinciden con la especificación.
- [ ] Se conservan identificadores, atributos y patios.
- [ ] El GeoJSON está ordenado, redondeado y por debajo de 10 MB.
- [ ] La vista 3D no combina LOD1 con PNOA 3D.
- [ ] El panel es accesible y el cambio de vista no deja controles huérfanos.
- [ ] Licencias y datum quedan registrados como pendientes.
- [ ] Pasan tests, gates, build y `./init.sh`.
- [ ] Validación independiente L2 realizada antes de `accepted`.

## Risks

- **Datum vertical:** las cotas son atributos y la extrusión es relativa; no se declara corrección vertical ni co-registro con PNOA 3D.
- **Delimitación:** el polígono simplificado no coincide con el límite oficial y los edificios de borde dependen del centroide.
- **Licencias:** Catastro, MDT02 y PNOA no tienen evidencia de reutilización registrada; la publicación queda condicionada.
- **Calidad altimétrica:** 1.828 de los 5.684 edificios tienen altura de calidad `baja`; el LOD1 es volumetría aproximada.
- **Rendimiento:** 5.684 volúmenes con 356 patios deben mantener una navegación fluida; se carga bajo demanda y solo en la aplicación del piloto.
- **Precisión visual:** la extrusión desde el plano del mapa no representa la pendiente del terreno.
- **Dependencias:** geopandas, pyogrio y pyproj amplían el pipeline; se fijan en `uv.lock`.

## References

- ADR 0001: arquitectura estática sin base de datos.
- ADR 0002: MapLibre GL JS + deck.gl como motor 3D.
- ADR 0003: PNOA como contexto y Catastro como capa analítica.
- `docs/specs/lod1-buildingpart.md`.
- `docs/development/change-planning.md` y `docs/development/github-issue-workflow.md`.
- Insumo verificado: `qurtuba-data/BuildingPart_MDT02.gpkg`.
