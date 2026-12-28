# Especificación: piloto LOD1 del Distrito Noroeste en el visor

Estado: aceptado; validación independiente L2 aceptada por el mantenedor el 2026-12-14.
Feature: `lod1-noroeste-piloto`.
Nivel: L2 (3D, CRS, cotas, topología y publicación de derivados).
Issue: #126.
Relacionado con: ADR 0001, ADR 0002, ADR 0003, ADR 0006; `lod1-buildingpart`; `lod1-catastral`; `lod1-interactivo`.

## Source Feature

- `id`: `lod1-noroeste-piloto`
- `area`: `gemelo-digital`
- `depends_on`: `bootstrap-tecnico`, `visor-navegacion-3d`, `lod1-buildingpart`
- `status`: `passing`
- `source`: `feature_list.json`

Rebanada vertical autorizada por el mantenedor para validar el flujo completo con un ámbito concreto. No cierra `lod1-buildingpart`, `lod1-catastral` ni `lod1-interactivo`: su contrato municipal, la definición de áreas demostrativas y la validación empírica del datum vertical siguen pendientes.

> **Nota de vigencia (2026-12-15):** la feature `visor-unico-capacidades` sustituye la restricción de esta especificación que impedía mostrar PNOA 3D junto al LOD1. Por decisión del mantenedor, las teselas 3D PNOA y la capa LOD1 del piloto son ahora capas independientes en el visor único y pueden activarse a la vez como visualización de contexto, con LOD1 por encima para visibilidad y picking. La puerta de datum vertical sigue pendiente para un futuro co-registro: `vertical_datum_status` permanece `unverified`, no se declara co-registro vertical ni se habilitan mediciones combinadas, y la Z de PNOA 3D sigue siendo un valor bruto.

> **Nota de vigencia (2026-12-27):** la feature `lod1-ficha-simplificada` (`docs/specs/lod1-ficha-simplificada.md`) reduce la ficha de 14 a 12 campos visibles (se ocultan «Cota base» y «Cota superior»; `base_z` y `top_z` siguen publicados en el GeoJSON), elimina el texto visible «Edificio … seleccionado.» (se conserva como anuncio oculto para lectores de pantalla) y traslada la nota del pie (`.lod1-note`) a una ayuda contextual en el campo «Altura». El aviso del datum vertical se conserva íntegro.

> **Nota de vigencia (2026-12-27, etiquetas):** la ficha del edificio muestra 11 campos visibles con estos nombres y orden: Referencia catastral, Fecha de edición, Uso prioritario (con ayuda «Uso prioritario según Catastro»), Inmuebles, Inmuebles residenciales, Plantas sobre rasante, Altura (con ayuda), Superficie de huella, Superficie construida, Partes agregadas e Imagen de fachada. «Calidad de altura» ya no se muestra en la ficha, pero `height_quality` sigue publicado y la calidad agregada se conserva en los datos. Ver `docs/specs/lod1-ficha-simplificada.md`.

> **Nota de vigencia (2026-12-26):** la feature `enriquecimiento-lod1-portales` (`docs/specs/enriquecimiento-lod1-portales.md`) enriquece el LOD1 **en el navegador** al cargarlo: une cada edificio con los portales CDAU de su parcela (`portalpk.refcatparc` = `building_id`) y con el barrio y el distrito DERA del portal, y los muestra en la ficha. El fichero publicado `public/data/lod1/noroeste.geojson` no cambia (los 14 campos de la ficha y las propiedades de cada edificio siguen siendo los de esta especificación; el enriquecimiento no se escribe en el GeoJSON ni en el pipeline). El «distrito DERA» de la ficha no es el distrito municipal «05 Noroeste» que delimita el piloto.

> **Nota de vigencia (2026-12-27, fecha de construcción):** la feature `lod1-fecha-construccion` (`docs/specs/lod1-fecha-construccion.md`, Issue #205) sustituye en todo el piloto la fecha de edición administrativa (`edit_date`, `beginLifespanVersion`) por el **año de construcción** (`construction_year`, entero o `null`), procedente de `beginning` (`dateOfConstruction/DateOfEvent`) del GML oficial `A.ES.SDGC.BU.14900.building.gml`, unido a la capa base por `localId` (nuevo argumento `--buildings-gml`). El GeoJSON ya no publica `edit_date`; el manifiesto declara el GML (nombre y `sha256`), los años válidos y nulos por motivo y la precisión de año. Donde esta especificación dice «Fecha de edición», «Edición», `edit_date` o «años 2001–2026», rige ahora: campo de la ficha «Fecha de construcción» (solo año o «Sin dato»), temática «Construcción» con 7 clases por cuantiles y clase «Sin dato», y resumen con histograma por décadas. En el piloto hay 1.368 años válidos (1900–2026) y 2 nulos; el resto de propiedades y recuentos no cambia.

> **Nota de vigencia (2026-12-27, ámbitos):** la feature `lod1-ambitos-fase1` (`docs/specs/lod1-ambitos-fase1.md`) amplía la capa LOD1 con Santa Cruz y Pol. Ind. Las Quemadas mediante un registro `public/data/lod1/ambitos.json`. El visor carga los tres ficheros como una sola capa, la ficha incluye el «Ámbito» y el control «Centrar en el piloto» pasa a «Centrar en el ámbito». El contrato y el GeoJSON de este piloto no cambian.

## Goal

Generar y publicar un LOD1 de prueba del **05 Distrito NOROESTE** con **un volumen por edificio**, usando la huella y los atributos de `Building` del Catastro y la altimetría agregada de sus `BuildingPart` enriquecidas con MDT02. Los volúmenes se extruyen sobre la ortofotografía PNOA en 3D y se muestran planos en vista cenital 2D, se colorean por uso del edificio o por las temáticas de viviendas y fecha de edición, permiten seleccionar y consultar la ficha catastral del edificio y ofrecen un resumen estadístico de los edificios visibles en el encuadre del mapa. Los paneles «Edificios» y «Resumen» se pliegan y despliegan de forma independiente desde la barra de herramientas.

El resultado demuestra el flujo `GeoPackage → derivado validado → GeoJSON estático → capa deck.gl → interacción`, sin 3D Tiles y sin combinar la escena con PNOA 3D.

## Non-Goals

- Sustituir la especificación municipal `lod1-buildingpart` ni cerrar sus dependencias.
- Calcular alturas, recotas o un modelo de terreno nuevos.
- Generar mallas GLB, 3D Tiles, LOD2, texturas o semántica CityGML.
- Combinar el LOD1 con PNOA 3D Tiles o afirmar una referencia vertical certificada.
- Modelar cubiertas, cuerpos interiores o patios con detalle geométrico.
- Publicar el ámbito municipal completo o versionar el GeoPackage derivado.
- Definir el límite administrativo oficial del distrito.
- Introducir servidores, bases de datos o servicios dinámicos.

## Job Story

Cuando necesito comprobar que la plataforma puede publicar un gemelo digital de un ámbito concreto,
quiero generar un LOD1 reproducible con la unidad de edificio, publicarlo como fichero estático y consultar sus edificios y usos en el visor,
para validar el flujo de extremo a extremo antes de generalizar la publicación municipal.

## Users And Permissions

- **Mantenedor:** autoriza el piloto, revisa recuentos, exclusiones, licencias y resultado visual; no se apoya en esta unidad para declarar la publicación municipal.
- **Agente implementador:** trabaja en rama, añade pipeline, capa y pruebas, ejecuta `./init.sh` y entrega una PR; no integra ni aprueba.
- **Visitante:** navega en 3D por el distrito, distingue usos y temáticas por color, selecciona un edificio, lee su ficha catastral y consulta el resumen estadístico de la zona visible sin salir del visor.
- **Validador independiente L2:** contrasta contrato, recorte, CRS, cotas, atributos, licencias y comportamiento del visor en una sesión distinta.

## Ámbito del piloto

- Ámbito: **05 Distrito NOROESTE**.
- Delimitación: polígono manual de trabajo en `data-pipeline/sources/lod1/noroeste-boundary.geojson`, EPSG:4326, 10 vértices.
- El polígono se simplificó con tolerancia aproximada de 100 m a partir del contorno consultado del distrito el 2026-12-14. Se documenta como **ámbito de trabajo, no límite administrativo oficial**; el recurso consultado no declaraba licencia y no se redistribuye.
- Área aproximada del polígono: 2,09 km².
- Regla de recorte: un edificio entra en el piloto si el **centroide de su huella** en EPSG:25830 cae dentro del polígono. La regla es determinista y evita cortar geometrías; los edificios de borde se asignan por centroide, no por intersección.

## Hechos verificados del insumo y del recorte

Comprobación realizada el 2026-12-14 con el polígono anterior. Son evidencia fechada, no constantes del contrato.

| Elemento | Valor observado |
|---|---|
| Insumo de edificios | `qurtuba-data/Building_INSPIRE.gpkg`, capa `building`; sha256 `4d36738293d15dd4defe8a15989153e4f3c83bea8219af4c5a55c581d8bc13e7` |
| Insumo de partes | `qurtuba-data/BuildingPart_MDT02.gpkg`, capa `buildingpart_mdt02` |
| CRS | EPSG:25830 (ETRS89 / UTM 30N) |
| Edificios totales del municipio | 37.850 |
| Edificios con centroide en el polígono | 1.377 |
| Edificios con volumen | 1.370 |
| Edificios excluidos | 7 (`no_eligible_part`) |
| Partes enlazadas a los candidatos | 6.722 |
| Partes elegibles | 5.689 |
| Partes excluidas | 1.033 (`missing_height = 945`; `missing_base_z = 88`) |
| Alturas de edificio | 1,45–33,98 m; mediana 9,93 m |
| Calidad de altura | 825 edificios con alguna parte `baja`; 545 solo `suficiente` |
| Usos de los edificios publicados | residencial 1.286; servicios públicos 39; industrial 19; comercio 16; oficinas 5; sin uso 5 |
| Partes por edificio | 1–70; mediana 3 |
| Superficie de huella publicada | 605.961 m² |
| Geometrías de Building | todas llegan como `MultiPolygon`; los de un solo polígono se normalizan a `Polygon` en el GeoJSON |
| Extensión del piloto | E 341.088,9–343.178,6; N 4.194.298,4–4.196.041,9 |
| Centro aproximado | EPSG:25830 342.148,5 / 4.195.296,2; WGS84 −4,79519 / 37,89150 |
| Fecha de edición (`beginLifespanVersion` del GML) | 1.370 edificios con fecha válida y 0 nulos; 397 fechas distintas; años 2001–2026 |
| Cuantiles de año de edición (7 clases) | cortes brutos `2001, 2001, 2003, 2007, 2012, 2015`; elevados a `2001, 2002, 2003, 2007, 2012, 2015`; tramos `2001` (558), `2002` (9), `2003` (43), `2004–2007` (213), `2008–2012` (176), `2013–2015` (178), `2016–2026` (193) |
| Enlaces de edificios del piloto | 1.370 con URL de Sede Electrónica del Catastro (`externalReference`) y 1.370 con URL de imagen de fachada (`documentLink`, normalizada a `https`) en el Building GML |
| Publicación estática | `public/data/lod1/noroeste.geojson`, 1.370 features, 1.614.445 bytes, `content_sha256` `f32862264f769a9e7c0c919c512572a8c92bb37006febbe73ceb81e370f7abe7`; manifiesto con `pipeline_version = "0.3.0"` |

## Acceptance Scenarios

### Scenario 1: Generación reproducible

Given los dos insumos y el polígono manual
When se ejecuta `qurtuba-build-lod1-pilot`
Then genera 1.377 edificios candidatos, 1.370 con volumen y 7 excluidos con el histograma esperado, y dos ejecuciones producen el mismo GeoJSON de contenido (sin `generated_at`).

### Scenario 2: Contrato incumplido

Given un fichero, capa, CRS, columna obligatoria o geometría no poligonal incorrectos
When se inicia el pipeline
Then falla antes de escribir salidas y muestra la comprobación incumplida.

### Scenario 3: Edificio sin altimetría agregable

Given un edificio candidato sin ninguna parte elegible
When se evalúa
Then queda en la capa de edificios excluidos con `lod1_reason = "no_eligible_part"` o `"no_parts"` y no genera volumen.

### Scenario 4: Atributos, multipolígonos y patios

Given un edificio elegible con huella simple, multipolígono o patio
When se publica
Then el GeoJSON conserva los anillos interiores y publica la referencia catastral, uso, estado, viviendas, unidades, plantas, altura, cotas, superficies, número de partes, calidad, fecha de edición y enlaces de Sede y fachada.

### Scenario 5: Publicación en el visor

Given la aplicación «Edificios 3D · Noroeste»
When se abre en vista 3D o se cambia a 2D
Then los edificios aparecen sobre la ortofoto, sin teselas PNOA 3D: como volúmenes extruidos en 3D y como huellas planas en vista cenital 2D; se colorean por uso con leyenda y el panel Edificios permite cambiar a las temáticas de viviendas y fecha de edición en 7 clases por cuantiles con sus leyendas; el clic sobre un edificio, en 2D o en 3D, lo selecciona, muestra su ficha con enlaces a la referencia catastral y a la imagen de fachada, y la selección se deshace pulsando «Limpiar selección» o haciendo clic en una zona sin edificio.

### Scenario 8: Resumen estadístico de la zona visible

Given la aplicación «Edificios 3D · Noroeste» con el botón «Resumen» en la barra de herramientas
When el visitante abre el panel y desplaza o acerca el mapa
Then el panel independiente muestra, calculados en el navegador y sin peticiones al servidor, los edificios publicados cuyo centro de la envolvente de su huella cae dentro de `map.getBounds()`, con tres tarjetas KPI (edificios visibles y porcentaje del piloto, viviendas totales y mediana, altura mediana y máxima), gráficos de uso, viviendas por los mismos tramos cuantílicos del mapa (incluido «0 viviendas») y fecha de edición anual con la rampa BuPu, tablas de datos accesibles, estado vacío cuando no hay edificios visibles y una nota que excluye los 7 edificios sin altimetría y aclara que no es una estadística oficial. El botón «Resumen» pliega y despliega su propio panel sin abrir ni cerrar el panel Edificios; ambos pueden estar abiertos a la vez.

### Scenario 6: Puerta de datum y licencia

Given que el datum vertical y las licencias no están verificados
When se genera el manifiesto
Then `vertical_datum_status = "unverified"` y `license_status = "pending"`; la escena combinada con PNOA 3D no se ofrece y la publicación se presenta como piloto de validación.

### Scenario 7: Vista 2D cenital y cambio de aplicación

Given la aplicación LOD1 abierta en 3D o en 2D
When se cambia entre 3D y 2D
Then la capa LOD1 permanece visible, extruida en 3D y plana en vista cenital 2D, con las mismas temáticas, leyenda, selección y panel; la ortofoto sigue disponible.
When se cambia a otra aplicación
Then la capa LOD1 y sus paneles desaparecen y no queda ningún control huérfano.

### Scenario 9: Paneles Edificios y Resumen plegables e independientes

Given la aplicación «Edificios 3D · Noroeste» con la capa LOD1 cargada
When el visitante pulsa el botón «Edificios» de la barra de herramientas
Then el panel «Edificio seleccionado» con su selector de temática y su leyenda se pliega o se despliega sin cerrar el panel «Resumen»; el botón refleja el estado con `aria-expanded` y no existe ningún desplegable duplicado que se superponga al panel. Al pulsar «Resumen» se pliega o despliega solo el panel de resumen, de modo que el visitante puede ver solo uno de los dos o ambos.

## Technical Approach

### 1. Dependencias y comando

Añadir al pipeline `geopandas`, `pyogrio`, `shapely` y `pyproj`, con `uv.lock` actualizado. Comando:

```text
uv run --directory data-pipeline qurtuba-build-lod1-pilot
```

Los valores por defecto apuntan a `REPOSITORY_ROOT.parent / "qurtuba-data"`, al polígono manual, a `data-pipeline/out/lod1` y a `public/data/lod1`. Las opciones `--parts`, `--buildings`, `--boundary`, `--output-dir` y `--public-dir` permiten sobrescribirlos.

### 2. Contrato de entrada

**Partes**

- El fichero existe y la capa es legible.
- CRS de la capa: EPSG:25830.
- Geometrías `Polygon` no vacías, sin Z.
- Columnas obligatorias: `gml_id`, `localId`, `namespace`, `catastro_ref`, `height_m`, `base_z`, `top_z`, `height_quality`, `base_z_quality`, `numberOfFloorsAboveGround`.
- `gml_id` y `localId` únicos y no nulos.

**Edificios**

- El fichero existe y la capa es legible.
- CRS de la capa: EPSG:25830.
- Geometrías `Polygon` o `MultiPolygon` no vacías, sin Z.
- Columnas obligatorias: `gml_id`, `localId`, `reference`, `currentUse`, `conditionOfConstruction`, `numberOfBuildingUnits`, `numberOfDwellings`, `value`, `beginLifespanVersion`, `sedecatastro_url`, `facade_image_url`.
- `gml_id` y `localId` únicos y no nulos.
- `beginLifespanVersion`, `sedecatastro_url` y `facade_image_url` se extrajeron del GML oficial `A.ES.SDGC.BU.14900.building.gml` del ATOM del Catastro, emparejando por `localId` los 37.850 edificios (0 valores ausentes). `beginLifespanVersion` es la fecha de edición del edificio; los enlaces de fachada se normalizan de `http://` a `https://`. El registro de fechas fuera de formato ISO y los enlaces que no sean `http(s)` se publican como `null`.

**Común**

- Checksum SHA-256 de cada insumo antes y después; debe coincidir.
- El polígono debe ser un `Polygon` válido en EPSG:4326 y cubrir un área positiva.

### 3. Elegibilidad y agregación

Se reutiliza la política de `lod1-buildingpart` para las partes. Una parte es elegible si la geometría es un `Polygon` válido con área ≥ 0,01 m², `height_m` finito y > 0, `base_z` y `top_z` finitos, `top_z > base_z` y `abs(top_z − (base_z + height_m)) ≤ 0,01` m.

Precedencia de exclusión de partes: `missing_height`, `missing_base_z`, `missing_top_z`, `invalid_height`, `invalid_base_z`, `invalid_top_z`, `inconsistent_altimetry`, `invalid_geometry`, `degenerate_area`.

Un edificio candidato es elegible si al menos una de sus partes enlazadas (`BuildingPart.catastro_ref = Building.localId`) es elegible. La altimetría del volumen se agrega de las partes elegibles:

- `base_z` = mínimo de `base_z`;
- `top_z` = máximo de `top_z`;
- `height_m` = `top_z − base_z`;
- `floors` = máximo de `numberOfFloorsAboveGround`.

Motivos de exclusión de edificios: `no_parts` (ninguna parte enlazada) y `no_eligible_part` (partes enlazadas, ninguna elegible).

No se inventan alturas, no se reparan geometrías y no se aplica un umbral de calidad: la calidad agregada se conserva (`baja` si alguna parte elegible es `baja`) y se muestra solo en la ficha.

### 4. Salidas

#### 4.1 GeoPackage derivado (validación, fuera de `public/`)

`<output-dir>/lod1_noroeste_piloto.gpkg` con:

- `lod1_buildings`: edificios elegibles con geometría `Polygon`/`MultiPolygon` en EPSG:25830, huella del Catastro y altimetría agregada.
- `lod1_buildings_excluded`: edificios candidatos sin volumen, con `lod1_reason` y cero partes.
- `lod1_parts`: partes enlazadas a los candidatos, con `lod1_status`, `lod1_reason`, `geometry_hash`, `pipeline_version`, `generated_at` y `source_sha256`.

El GeoPackage se escribe en `data-pipeline/out/lod1/`, ignorado por Git, y no forma parte del sitio publicado.

#### 4.2 GeoJSON estático

`public/data/lod1/noroeste.geojson`:

- `FeatureCollection` en EPSG:4326, coordenadas redondeadas a 6 decimales.
- Un `Feature` por edificio elegible, ordenado por `building_id` (referencia catastral de 14 caracteres).
- Geometría `Polygon` o `MultiPolygon`; los `MultiPolygon` de un solo polígono se normalizan a `Polygon`.
- Propiedades: `building_id`, `gml_id`, `use`, `use_label`, `condition`, `floors`, `height_m`, `base_z`, `top_z`, `height_quality`, `footprint_m2`, `gross_area_m2`, `dwellings`, `units`, `parts`, `volume_m3`, `edit_date` (ISO `YYYY-MM-DD` o `null`), `cadastre_url` (URL de Sede o `null`), `facade_image_url` (URL de imagen de fachada o `null`).
- Usos normalizados: `residential`, `retail`, `office`, `public_services`, `industrial`, `agriculture`, `unknown`.
- Sin `crs` explícito: GeoJSON usa WGS84 por defecto.
- Tamaño objetivo inferior a 10 MB.

#### 4.3 Manifiesto

`public/data/lod1/noroeste.manifest.json` con: fecha UTC, versión del pipeline, `unit = "building"`, fichero, capa y checksum de cada insumo, ámbito y tipo de delimitación, recuentos de edificios y partes, histogramas de exclusión, usos, CRS, `vertical_datum_status: "unverified"`, `license_status: "pending"`, atribución provisional, ficheros publicados y limitaciones. Incluye `content_sha256` del GeoJSON para trazabilidad.

### 5. Visor

- Nueva aplicación `edificios-noroeste` («Edificios 3D · Noroeste») con vistas 2D y 3D, vista inicial 3D.
- Barra de herramientas con dos botones de panel independientes: «Edificios» (icono de edificio, controla el panel de selección, temáticas y leyenda) y «Resumen» (controla el panel estadístico). Ambos usan `aria-expanded` y `aria-controls`, pueden plegarse y desplegarse por separado y no se cierran entre sí. Se elimina el desplegable `#menu-edificios` y la herramienta «Seleccionar»: no hay ningún cuadro superpuesto al panel «Edificio seleccionado». El botón «Edificios» está disponible en 2D y 3D.
- La barra de herramientas, el buscador, los menús desplegables y los paneles contextuales (selección de edificio, mediciones o consulta) se apilan en una columna bajo la barra dentro de `.viewer-tool-stack`; si no caben en el alto disponible, la pila tiene desplazamiento vertical. Las opciones de las herramientas nunca se superponen a los paneles contextuales.
- La vista 3D de esta aplicación **no carga** `Tile3DLayer` PNOA 3D: mantiene la ortofoto 2D y añade una `PolygonLayer` de deck.gl.
- La vista 2D muestra la misma capa LOD1 en vista cenital, plana y sin extrusión (`extruded: false`), sobre la ortofotografía, con las mismas temáticas, leyenda, selección por clic y ficha. La capa se carga también al abrir directamente en 2D y al alternar 2D/3D se reconstruye en el modo correspondiente (extruida o plana).
- Extrusión relativa desde el plano del mapa con `height_m` en 3D; `base_z` y `top_z` se muestran como atributos, no como geometría. Esta decisión evita una escena de edificios flotantes sin modelo de terreno y no reclama corrección vertical.
- Cada edificio es un `Feature` en el GeoJSON. Para deck.gl, los edificios `MultiPolygon` se descomponen en un polígono de render por parte, todos con el mismo `building_id`: deck.gl `PolygonLayer` no acepta `MultiPolygon` anidado en `getPolygon`. Color, selección y ficha siguen siendo por edificio.
- Relleno temático con tres modos conmutables en el panel:
  - **Uso del edificio** (modo inicial): colores por uso catastral (`residential`, `retail`, `office`, `public_services`, `industrial`, `agriculture`, `unknown`) y leyenda accesible.
  - **Viviendas**: los edificios con 0 viviendas se separan en una clase propia con color diferenciado y no participan en el cálculo de cuantiles; sobre los edificios con al menos una vivienda se calculan 7 clases por cuantiles. Los cortes se calculan en el cliente con la distribución publicada; si los cuantiles brutos se repiten en los valores bajos, se elevan al entero estrictamente creciente más próximo (en la publicación actual: cortes `1, 2, 3, 4, 13, 20`, con tramos `1, 2, 3, 4, 5–13, 14–20, 21–319`, más `0 viviendas`). Los edificios sin dato usan un color neutro y se añade «Sin dato» a la leyenda solo si existen.
  - **Edición**: colorea por el año de `edit_date` (procedente de `beginLifespanVersion` del Building) con 7 clases por cuantiles calculadas en el cliente y la misma elevación a enteros estrictamente crecientes. En la publicación actual: cortes `2001, 2002, 2003, 2007, 2012, 2015`, tramos `2001, 2002, 2003, 2004–2007, 2008–2012, 2013–2015, 2016–2026`. Usa una rampa secuencial fría BuPu (`EDITION_COLORS`), distinta de la rampa cálida de viviendas; los edificios sin fecha usan un color neutro y se añade «Sin dato» a la leyenda solo si existen.
- Color de selección cian (`rgba(0, 229, 255, 0.96)`), distinto del color de comercio y de las rampas de viviendas y edición.
- Clic sobre un edificio en 2D o en 3D: selección por `building_id`, resaltado y ficha con 14 campos: referencia catastral, fecha de edición, uso, viviendas, unidades del edificio, plantas sobre rasante, altura, cota base, cota superior, calidad de altura, superficie de huella, superficie construida, partes agregadas e imagen de fachada. El identificador INSPIRE y el estado de conservación siguen publicados en el GeoJSON pero no se muestran en el panel.
- La **referencia catastral** de la ficha es el único enlace a la Sede Electrónica del Catastro del edificio seleccionado (`target="_blank"`, `rel="noopener noreferrer"`), usando `cadastre_url` del Building o, si falta, `cadastralParcelUrl()`; no hay botón independiente duplicado. La fila «Imagen de fachada» enlaza a `facade_image_url` del Building en pestaña nueva (si no hay URL muestra «No disponible»). Al limpiar la selección se vacía la ficha y desaparecen ambos enlaces.
- Nota de vigencia (2026-12-27, #209): el botón «Limpiar selección» se retiró del panel para ganar espacio en pantallas pequeñas; la selección se deshace con `Escape` dentro del panel, al cerrar el panel con el botón «Edificios» (esto sustituye a «plegar el panel no borra la selección») o con el clic en el mapa descrito a continuación. «Centrar en el ámbito» es un botón de icono junto al selector.
- La selección se deshace de varias formas (ver la nota de vigencia anterior: el botón «Limpiar selección» ya no existe): con `Escape` en el panel, al cerrar el panel, o haciendo clic en el mapa, en 2D o en 3D, en una zona sin edificio (comprobación con `MapboxOverlay.pickObject` sobre la capa `lod1-noroeste`). Mensaje de estado accesible.
- El panel «Edificio seleccionado» está desplegado por defecto cuando la capa está activa; si el visitante lo pliega con el botón «Edificios», su preferencia se recuerda al cambiar entre 2D y 3D. Plegar el panel no borra la selección ni cambia la temática.
- **Resumen de la zona visible:** botón «Resumen» en la barra de herramientas que pliega y despliega un panel flotante independiente del panel de selección, cerrado por defecto. Abrir «Resumen» no cierra «Edificios» y viceversa; ambos pueden mostrarse a la vez. En escritorio ocupa el lado derecho del mapa; en móvil se presenta como hoja inferior. Se cierra con su botón o con `Escape` y devuelve el foco al botón; se coordina con el buscador para no solaparse.
  - Ámbito: edificios publicados cuyo centro del rectángulo envolvente de su huella cae dentro de `map.getBounds()`; se recalcula en `moveend`/`zoomend`, únicamente con los datos ya descargados del GeoJSON y sin peticiones al servidor. En 2D comparte la carga perezosa del GeoJSON con la capa y lo carga bajo demanda si aún no estaba cargado.
  - Tarjetas KPI: edificios visibles y porcentaje sobre los 1.370 del piloto; viviendas totales y mediana; altura mediana y máxima.
  - Gráficos sin dependencias nuevas (barras CSS e SVG en línea): uso del edificio con barras horizontales ordenadas por recuento y los colores del mapa; viviendas con barras verticales que reutilizan los tramos cuantílicos del mapa, incluida la clase «0 viviendas» y «Sin dato» si existe; fecha de edición con histograma anual del rango publicado (2001–2026) y los colores BuPu de la temática, indicando que es fecha administrativa del Catastro y no de construcción.
  - Tablas de datos equivalentes dentro de un `<details>` accesible; estado vacío cuando no hay edificios visibles; nota que indica que los 7 edificios excluidos por falta de altimetría no se cuentan y que el resumen no es una estadística oficial.
  - El panel usa markup con `role="status"` para el ámbito y los mensajes, foco visible y objetivos táctiles; en móvil limita su altura y permite desplazamiento interno.
- Si el GeoJSON no carga, se informa en el estado y la vista 2D sigue disponible; si falla la carga al abrir el resumen, el panel muestra un error accesible.
- La búsqueda geográfica existente se mantiene y sus resaltados se combinan con la capa LOD1.

#### Dirección postal (no incluida en esta iteración)

Se evaluó CartoCiudad como fuente de enriquecimiento postal. El servicio REST responde en `https://cartociudad.es/geocoder/api/geocoder/reverseGeocode?lon=…&lat=…` y `…/find?q=<RC>&type=refcatastral` con dirección, código postal y referencia catastral; `api.cartociudad.es` no resuelve y el WSDL/ASMX del Catastro `Consulta_DNPRC` devolvió `LA PROVINCIA NO EXISTE` en las pruebas. No se integra en el visor ni en el pipeline en esta iteración: requiere decidir licencia y atribución, diseñar una caché o fuente derivada versionada para mantener el build offline y determinista, y evitar peticiones por clic desde el navegador.

### 6. Puertas de datum y licencia

- `vertical_datum_status = "unverified"`: no se combina LOD1 con PNOA 3D ni se declara co-registro vertical.
- `license_status = "pending"`: el piloto se entrega para validación. Antes de presentarlo como publicación municipal hay que registrar la reutilización de Catastro, MDT02 y PNOA, la atribución y la licencia del derivado.
- La delimitación no se presenta como límite oficial.

### 7. Determinismo

Orden por `building_id`; sin `generated_at` en el hash; redondeo fijo de coordenadas y atributos; misma versión e insumos deben producir el mismo contenido.

Los GeoJSON se publican con saltos de línea LF y `.gitattributes` lo impone en el árbol de trabajo (`*.geojson text eol=lf`), de modo que el `content_sha256` del manifiesto se puede comprobar sobre el fichero clonado en cualquier sistema.

## Expected File Changes

- `data-pipeline/sources/lod1/noroeste-boundary.geojson` — polígono manual de trabajo.
- `data-pipeline/pyproject.toml` y `data-pipeline/uv.lock` — dependencias y comando.
- `data-pipeline/src/qurtuba_geohub_data/lod1/` — módulo del piloto y CLI.
- `data-pipeline/tests/test_lod1_pilot.py` — contrato, recorte, agregación, determinismo y salidas.
- `public/data/lod1/noroeste.geojson` y `noroeste.manifest.json` — publicación estática.
- `src/apps.ts`, `src/viewer.ts`, `src/viewer-lod1.ts`, `src/viewer-lod1-scale.ts`, `src/viewer-lod1-legend.ts`, `src/viewer-lod1-stats.ts`, `src/viewer-sources.ts`, `src/style.css` — aplicación, capa, escalas y leyenda, panel y resumen de la zona visible.
- `src/apps.test.ts`, `src/app.test.ts`, `src/viewer-lod1.test.ts`, `src/viewer-lod1-stats.test.ts` — pruebas.
- `qurtuba-data/Building_INSPIRE.gpkg` (externo al repositorio): insumo enriquecido con `beginLifespanVersion`, `sedecatastro_url` y `facade_image_url` extraídos del GML del ATOM.
- `feature_list.json`, `PROGRESS.md`, esta especificación.

## Visual Design Impact

- UI involved: sí, visor y ficha de la nueva aplicación.
- Perfil: visitante general; interacción principal clic sobre volumen.
- Se reutilizan la cabecera, la botonera y los paneles contextuales existentes.
- Requisitos: foco visible, paneles operables con teclado, dos botones de barra «Edificios» y «Resumen» que pliegan y despliegan cada panel de forma independiente con `aria-expanded`, sin desplegables superpuestos, texto alternativo en el estado, contraste suficiente y diseño responsive del panel, la leyenda y el resumen (panel lateral en escritorio y hoja inferior en móvil).
- El cambio no altera la dirección visual global ni introduce componentes de diseño nuevos fuera del panel de atributos, su leyenda y el resumen estadístico.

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
- Pipeline real sobre los insumos: 1.377 candidatos, 1.370 elegibles, 7 excluidos (`no_eligible_part = 7`); 6.722 partes enlazadas, 5.689 elegibles, 1.033 excluidas (`missing_height = 945`, `missing_base_z = 88`); checksums de los insumos sin cambios.
- Prueba de determinismo sobre el GeoJSON de contenido.
- Prueba del contrato con GeoPackages sintéticos inválidos.
- Prueba de recorte por centroide, agregación de partes y conservación de patios y multipolígonos.
- Prueba de la capa deck.gl: extrusión en 3D, opción plana `extruded: false` para la vista cenital 2D, colores por uso, clases por cuantiles de viviendas y de fecha de edición, color de selección, selección y callback.
- Prueba del panel: ficha de 14 campos, cambio de las tres temáticas y leyendas, enlace único a la Sede del Catastro en la referencia catastral, enlace a la imagen de fachada, limpieza, plegado y desplegado independiente desde `#lod1-panel-toggle` con `aria-expanded`, ausencia de `#menu-edificios` y `#lod1-select-toggle`, disponibilidad en 2D, estado y ausencia de controles cuando no aplica.
- Prueba de apilado de la interfaz: buscador, menús desplegables, resultado seleccionado y paneles contextuales quedan dentro de `.viewer-tool-stack` bajo la barra de herramientas, sin superponerse entre sí.
- Prueba del resumen: cálculo del centro de huella, filtrado por límites, KPIs y medianas, tramos de viviendas coincidentes con el mapa, histograma anual y colores de edición, estado vacío, apertura/cierre con botón y Escape, independencia de los paneles Edificios y Resumen (cada uno se pliega sin cerrar el otro y pueden estar abiertos a la vez), carga y error, tablas accesibles y ausencia del control fuera de la aplicación LOD1.
- Comprobación manual en navegador: carga del GeoJSON en 3D y en 2D, colores por uso, temáticas de viviendas y edición, volumen visible en 3D y huellas planas en 2D, selección en ambas vistas, enlaces al Catastro y a la fachada, clic en zona vacía para deseleccionar, botón «Limpiar selección», paneles «Edificios» y «Resumen» plegados y desplegados por separado y ambos a la vez, panel «Resumen» en escritorio y móvil con actualización al mover o acercar el mapa, cambio a otra aplicación, consola sin errores.
- Validación independiente L2 en sesión distinta: aceptada por el mantenedor el 2026-12-14.

## Evidence To Capture

- Salida de los gates y de `./init.sh`.
- Recuentos, histogramas, checksums y `content_sha256` del manifiesto.
- Tamaño del GeoJSON y del GeoPackage derivado.
- Captura o descripción de la vista 3D con usos coloreados y un edificio seleccionado, y de la vista 2D cenital con la capa LOD1 plana.
- Descripción de los paneles «Edificios» y «Resumen» plegados y desplegados de forma independiente, incluidos ambos abiertos a la vez.
- Confirmación de que la aplicación no solicita el tileset PNOA 3D.
- Enlaces a Issue #126, especificación y PR.

## Validator Checklist

- [x] La unidad se mantiene como piloto y no cierra las features municipales pendientes.
- [x] El polígono se documenta como manual y no como límite oficial.
- [x] El contrato falla antes de escribir y los insumos no se modifican.
- [x] La elegibilidad y las exclusiones coinciden con la especificación.
- [x] Se conservan identificadores, atributos, patios y multipolígonos.
- [x] La altura agregada usa mínimo `base_z`, máximo `top_z` y máximo de plantas.
- [x] El GeoJSON está ordenado, redondeado y por debajo de 10 MB.
- [x] La vista 3D no combina LOD1 con PNOA 3D.
- [x] La vista 2D muestra la capa LOD1 plana en vista cenital, con las mismas temáticas, leyenda y selección, y el cambio de vista no deja controles huérfanos.
- [x] Los colores corresponden al uso del edificio o a las 7 clases por cuantiles de viviendas o fecha de edición, con rampas distintas, y la leyenda es accesible.
- [x] El panel es accesible, muestra los 14 campos, enlaza la referencia catastral y la imagen de fachada, permite deseleccionar con clic fuera (hoy también con `Escape` o cerrando el panel; el botón «Limpiar selección» se retiró), se pliega y despliega de forma independiente desde el botón «Edificios» sin desplegable duplicado, no se superpone con el buscador ni con los menús de herramientas, y el cambio de aplicación no deja controles huérfanos.
- [x] El resumen de la zona visible es independiente, se pliega y despliega desde el botón «Resumen» sin cerrar el panel Edificios, se actualiza al mover o acercar el mapa sin peticiones al servidor, reutiliza los colores y tramos de las leyendas, ofrece tablas accesibles, estado vacío y nota de exclusión de los 7 edificios y de que no es estadística oficial.
- [x] Licencias y datum quedan registrados como pendientes.
- [x] Pasan tests, gates, build y `./init.sh`.
- [x] Validación independiente L2 realizada antes de `accepted`.

## Risks

- **Datum vertical:** las cotas son atributos y la extrusión es relativa; no se declara corrección vertical ni co-registro con PNOA 3D.
- **Delimitación:** el polígono simplificado no coincide con el límite oficial y los edificios de borde dependen del centroide.
- **Licencias:** Catastro, MDT02 y PNOA no tienen evidencia de reutilización registrada; la publicación queda condicionada.
- **Calidad altimétrica:** 825 de los 1.370 edificios tienen alguna parte con altura de calidad `baja`; el LOD1 es volumetría aproximada.
- **Agregación:** un volumen por edificio usa la envolvente de sus partes; no modela cubiertas, cuerpos interiores ni patios con detalle.
- **Rendimiento:** 1.370 volúmenes, muchos de ellos multipolígono, deben mantener una navegación fluida; se carga bajo demanda y solo en la aplicación del piloto.
- **Precisión visual:** la extrusión desde el plano del mapa no representa la pendiente del terreno.
- **Dirección postal:** no se publica; una futura integración con CartoCiudad debe resolver licencia, atribución y determinismo offline antes de incorporarse.
- **Enlaces externos de fachada y Sede:** la imagen de fachada es un enlace al servicio del Catastro (`sourceStatus = NotOfficial` en el GML), no se descarga, copia ni incrusta en el piloto; su disponibilidad, condiciones de uso y posible caché deberán revisarse junto con la licencia de Catastro.
- **Fecha de edición:** se usa `beginLifespanVersion` del Building como fecha de edición administrativa del Catastro; no representa la fecha de construcción (`dateOfConstruction`, con años incompletos o anómalos) y no se usa para datar el edificio.
- **Resumen estadístico:** se calcula en el cliente sobre la envolvente de los edificios publicados y el encuadre actual; excluye los 7 edificios sin altimetría, depende del nivel de zoom y no constituye una estadística oficial ni una desagregación censal.
- **Dependencias:** geopandas, pyogrio y pyproj amplían el pipeline; se fijan en `uv.lock`.

## References

- ADR 0001: arquitectura estática sin base de datos.
- ADR 0002: MapLibre GL JS + deck.gl como motor 3D.
- ADR 0003: PNOA como contexto y Catastro como capa analítica.
- `docs/specs/lod1-buildingpart.md`.
- `docs/development/change-planning.md` y `docs/development/github-issue-workflow.md`.
- Insumos verificados: `qurtuba-data/Building_INSPIRE.gpkg` y `qurtuba-data/BuildingPart_MDT02.gpkg`.
- Fuente oficial de `Building`: ATOM del Catastro `A.ES.SDGC.BU.14900.zip` (municipio 14900, actualizado el 2026-08-21); reutilización gratuita citando a la D.G. del Catastro.
