# Feature Implementation Spec: Enriquecimiento del LOD1 con portal, barrio y distrito al vuelo

## Source Feature

- `id`: `enriquecimiento-lod1-portales`
- `area`: `gemelo-digital`
- `depends_on`: `alta-catalogo-cdau` (debe estar `accepted`; hoy `passing`), `alta-catalogo-visor-dera` (`accepted`), `lod1-noroeste-piloto` (`accepted`), `visor-capas-catalogo-gestion` (`accepted`)
- `status`: `accepted` (aceptada por el mantenedor el 2026-12-27 tras la revalidación acotada del `feature-validator`)
- Issue: [#193](https://github.com/sigdeletras/qurtuba-geohub/issues/193)
- Nivel propuesto: **L2** (unión espacial y por clave sobre la capa 3D, modelo de datos del edificio, rendimiento en cliente). Requiere aprobación del mantenedor y validación independiente con `feature-validator` en otra sesión.
- Estado: **aprobada por el mantenedor el 2026-12-26** con las decisiones 1 a 8. `alta-catalogo-cdau` está `accepted` (2026-12-26). Implementada (PR #196). El `feature-validator` emitió `revise` el 2026-12-27; los hallazgos se corrigieron en la PR #199 (atribución de CDAU y DERA en el mapa y en la ficha, robustez del controlador, foco, recuento de barrios descartados) y la revalidación acotada devolvió `accept`. El mantenedor confirmó `accepted` el 2026-12-27 y aceptó la atribución con el identificador de licencia entre paréntesis.
- `build-brief` no se ha aplicado: las decisiones de producto están cerradas (ver «Decisiones») y no queda ambigüedad de dominio significativa.

> Nota de vigencia (2026-12-27): la línea de fuente («Fuente: CDAU … · Fuente: IECA …») de la ficha de dirección se retiró por decisión del mantenedor; la atribución de CDAU y DERA permanece en el control de atribuciones del mapa.

> Nota de vigencia (2026-12-27, PR #203): el Scenario 3 ya no incluye el desplegable «Ver los portales (N)» con la tabla de portales; el modelo `portales[]` se conserva en los datos del edificio y solo cambia la presentación. En su lugar, «Dirección y ámbito» muestra la fila «Información adicional» (texto adicional `txt_app` de los portales, sin duplicados y solo si existe). Ver `docs/specs/lod1-ficha-simplificada.md`.

## Goal

Al cargar el LOD1 en el visor, enriquecer cada edificio **en el navegador** con los datos de los portales de su parcela (unión por referencia catastral) y con su barrio y distrito (cruce espacial del portal con los barrios DERA, trasladado al edificio por la misma referencia), y mostrarlos en la ficha. Si se sustituyen los ficheros del catálogo, el resultado cambia sin regenerar el LOD1.

## Decisiones (mantenedor, 2026-12-26)

1. **Portal, atributos unidos (13):** `nom_tip_vi`, `nom_via`, `etiqueta`, `num_por_de`, `ext_desde`, `portal`, `bloque`, `txt_app`, `cod_postal`, `seccion_ce`, `nom_nucleo`, `fecha_real`, `id_vial`.
2. **Derivados:** `barrio`, `distrito`, `direccion_resumen`, `n_portales`.
3. **Almacenamiento en el edificio:** lista `portales[]` (13 campos por portal) **y** campos de resumen.
4. **Barrio y distrito por portal**, no por centroide del edificio.
5. **Unión en el navegador** sobre ficheros estáticos del catálogo.
6. **Barrio múltiple:** el barrio (y el distrito) más frecuente entre los portales, con `barrio_multiple`, `barrios[]` y `distritos[]`; nunca se infiere de otra fuente.
7. **`direccion_resumen`:** se guarda el texto tal como lo publica CDAU y se formatea al mostrarlo en la ficha (por ejemplo «Crucero Baleares»).
8. **Presupuesto de rendimiento:** si el análisis de `portalpk` supera 3 s en un equipo de gama media, se detiene la unidad y se propone el fichero auxiliar por referencia, con aprobación del mantenedor.

## Non-Goals

- Sin regenerar ni modificar `public/data/lod1/noroeste.geojson`; sin servidor, base de datos ni servicios en vivo; sin dependencias nuevas de frontend.
- Sin unión con `tramo` ni `vial` (se conserva `id_vial` para el futuro); sin coloreado, filtros ni estadísticas por barrio o distrito; sin búsqueda por dirección.
- Sin ampliar el LOD1 más allá del piloto Noroeste; sin cambios en las capas del catálogo ni en su publicación.
- Sin mediciones ni cambios de CRS: todo el cruce es horizontal en EPSG:4326.

## Hechos verificados (2026-12-26, piloto con los ficheros publicados)

| Hecho | Valor |
|---|---|
| Edificios del LOD1 | 1.370 (`building_id` de 14 caracteres) |
| Portales enlazados (`refcatparc` = `building_id`) | 2.066, todos `PORTAL`; 1.336 edificios (97,5 %) |
| Edificios sin portal (sin barrio ni distrito) | 34 |
| Portales dentro de algún barrio DERA | 2.066 de 2.066 (ninguno en el borde ni fuera) |
| Edificios con portales en más de un barrio | 2 (mismo distrito) |
| Edificios con portales en más de un distrito | 0 |
| Barrios DERA | 70 polígonos sin solapes; 8 distritos |
| Portales de todo el municipio fuera de cualquier barrio | 14.512 de 43.108 `PORTAL` (cobertura urbana de la capa de barrios) |

- **Discrepancia de nomenclatura a vigilar:** el piloto se delimitó con el distrito municipal «05 Distrito NOROESTE», pero el `distrito` de los barrios DERA para esos portales es «Norte Centro». Son clasificaciones distintas. El campo derivado debe etiquetarse con su origen («Distrito (DERA)») y no presentarse como el distrito municipal.
- El portal CDAU es un punto sobre el lindero de la parcela (Especificaciones CDAU v7.3), por lo que el cruce puede caer en un límite de barrio; en el piloto no ocurre, pero la regla debe estar definida.
- Mediciones de los ficheros: `portalpk.geojson` 31,4 MB (≈ 1,3 MB con gzip), `t13-24-barriourbano.geojson` ≈ 90 kB.

## Reglas de unión (contrato)

- **Clave:** `portalpk.refcatparc` = `lod1.building_id` (comparación exacta de cadenas; los 75 portales sin `refcatparc` se ignoran).
- **Barrio del portal:** punto en polígono (lon/lat) contra `T13_24_BarrioUrbano`, con prefiltro por bbox. Soporta `Polygon`, `MultiPolygon` y huecos. Un punto sobre el borde se asigna al polígono de menor `id` (determinista). Sin barrio: `null`.
- **Barrio del edificio:** conjunto de barrios de sus portales. Un solo barrio → `barrio` y `distrito`. Varios → `barrio` = el más frecuente (empate: orden alfabético), `barrios[]` con todos, `barrio_multiple = true`. Igual con `distrito`/`distritos[]`. Sin portal o sin barrio: `null`; nunca se infiere de otra fuente (propuesta, a confirmar).
- **`direccion_resumen`:** por vía (`nom_tip_vi` + `nom_via`) con rango de `num_por_de` (mínimo–máximo; `S/N` si no hay número); varias vías separadas por «; », las 3 primeras y «(+N)». Texto tal como lo publica CDAU; el formato de visualización (mayúsculas/minúsculas) se resuelve en la interfaz y es una decisión abierta.
- **`n_portales`:** nº de portales unidos. **`portales[]`:** orden estable por `id_vial`, `num_por_de`, `ext_desde`, `portal`, `bloque`.
- **Fuentes por identificador del catálogo**, no por ruta fija: se leen de `index.json` (`cdau-callejero/portalpk`, `dera-limites-administrativos/t13-24-barriourbano`) usando `archivo` y, para evitar caché obsoleta, `sha256` como parámetro de versión.

## Acceptance Scenarios

### Scenario 1: Unión por referencia
Given el LOD1 y `portalpk` publicados
When el visor carga la capa LOD1
Then cada edificio con portales muestra `n_portales`, `portales[]` y `direccion_resumen`; en el piloto 1.336 edificios quedan enriquecidos y 34 sin datos, y el resultado coincide con el cálculo independiente de referencia (Scenario 5).

### Scenario 2: Barrio y distrito
Given los barrios DERA
When se asigna barrio a cada portal y se traslada al edificio
Then los 2.066 portales del piloto tienen barrio; los 2 edificios con portales en dos barrios llevan `barrio_multiple = true`, `barrios[]` y el barrio más frecuente; ningún edificio tiene más de un distrito; la ficha indica el origen «DERA».

### Scenario 3: Ficha del edificio
Given un edificio seleccionado
When se abre su ficha
Then aparecen dirección o direcciones, barrio, distrito (DERA), código postal, sección censal y la lista de portales en un `details` con tabla accesible por teclado; un edificio sin portal muestra «Sin dirección en el CDAU» y no un hueco; la ficha es legible a 375 y 1280 px.

### Scenario 4: Degradación y actualización
Given que falla la descarga de `portalpk` o de los barrios, o el fichero es inválido
When se carga el LOD1
Then la capa se dibuja y funciona como hoy, con un aviso discreto «Datos de dirección no disponibles»; sin errores no capturados en consola. Given un `portalpk` o unos barrios sustituidos en el catálogo, la unión se recalcula sin cambiar el LOD1.

### Scenario 5: Validación independiente
Given un script de referencia en Python (geopandas, fuera del código de producción) que calcula la misma unión sobre los ficheros publicados
When se compara con la salida del módulo del visor sobre el piloto
Then coinciden, edificio a edificio, `n_portales`, `barrio`, `distrito`, `barrio_multiple` y `direccion_resumen`; el fixture de prueba (subconjunto de portales y barrios del piloto) y su resultado esperado se versionan.

### Scenario 6: Rendimiento
Given un equipo de gama media y la red habitual
When se activa el LOD1
Then la capa se muestra sin esperar al enriquecimiento (el enriquecimiento llega después y no bloquea el hilo de forma perceptible); se registran tiempos de descarga, análisis del GeoJSON, unión y memoria. Si el análisis de `portalpk` supera el presupuesto acordado, se detiene la unidad y se propone el fichero auxiliar por referencia (cambio de alcance a aprobar).

## Repository Research

Inspeccionado: `docs/specs/lod1-noroeste-piloto.md`, `docs/specs/alta-catalogo-cdau.md`, `src/viewer-lod1.ts` (tipos `Lod1BuildingProperties`, `parseLod1Collection`, `loadLod1Collection`, `describeLod1Building`, `formatLod1Attributes`, `createLod1SelectionPanel`), referencias a LOD1 en `src/viewer.ts`, `public/data/lod1/noroeste.geojson` (propiedades por edificio) y los GeoJSON del catálogo. No inspeccionado en detalle: `src/viewer-lod1-stats.ts`, `src/viewer-catalog-layers.ts` (reutilización de la carga del catálogo) ni el índice de búsqueda 3D; el implementador debe revisarlos y registrarlo.

ADR relevantes: 0001 (arquitectura estática, respetada), 0002 (MapLibre + deck.gl), 0003 (LOD1 como capa interactiva y analítica). Ningún ADR cambia.

## Technical Approach

1. Módulo puro `src/lod1-enrichment.ts` (sin DOM): `indexPortals`, `assignBarrio` (punto en polígono con bbox), `aggregateBuilding`, `enrichCollection`; sin mutar la colección de entrada. Pruebas Vitest con fixtures.
2. Carga diferida en `src/viewer-lod1.ts`/`viewer.ts`: tras dibujar el LOD1, leer el índice del catálogo, descargar `portalpk` y barrios en paralelo, conservar solo los portales cuyo `refcatparc` está en el LOD1 y liberar el resto, y fusionar las propiedades en los edificios. Reutilizar el cargador del catálogo si encaja.
3. Interfaz: ampliar `formatLod1Attributes`/panel de selección con direcciones, barrio, distrito (DERA), CP, sección censal y `details` con la tabla de portales. Sin cambios en estadísticas, leyenda ni coloreado.
4. Referencia independiente: script Python en `data-pipeline/` (herramienta de verificación, no de producción) que genera el resultado esperado del fixture.

## Expected File Changes

- `src/lod1-enrichment.ts`, `src/lod1-enrichment.test.ts` — crear.
- `src/viewer-lod1.ts`, `src/viewer.ts` — modificar; `src/viewer-lod1-enrichment.test.ts` (ficha, carga y controlador) y `src/viewer.test.ts` (atribución) — pruebas.
- `src/style.css` — estilos mínimos de la ficha.
- `data-pipeline/` script y fixture de referencia; `data-pipeline/tests/` si procede — crear.
- `feature_list.json`, `PROGRESS.md`, `docs/specs/enriquecimiento-lod1-portales.md` — actualizar; `docs/specs/lod1-noroeste-piloto.md` — nota de vigencia.

## Verification Plan

- Frontend: `npm run check` y `npm run build`; pruebas de `lod1-enrichment` (clave, punto en polígono con huecos, `MultiPolygon`, borde, empate, edificio sin portal, portal sin `refcatparc`, múltiples barrios, entrada inválida).
- Python: gates habituales si se añade código; el script de referencia ejecutado y su salida comparada con el módulo.
- Manual (mantenedor): ficha y degradación en `visor.html` a 375 y 1280 px, con teclado; medición de rendimiento (Scenario 6), simulando fallo de red.
- Validación independiente L2 con `feature-validator`: recuentos 1.336/34/2, CRS, regla de empate, atribución de origen y que no se presente el distrito DERA como municipal.

## Evidence To Capture

Recuentos de unión, comparación con la referencia, tiempos y memoria de carga, capturas de la ficha y resultados de los gates.

## Decisiones de implementación (2026-12-26)

Donde la spec dejaba libertad, la implementación fija (y la referencia Python replica):

- **`num_por_de` = 0 es «sin número»:** el CDAU publica 0 con `etiqueta` «S/N» en los 1.141 portales sin número del municipio; `direccion_resumen` usa `S/N` si ningún portal de la vía tiene `num_por_de` > 0 y, si hay mezcla, el rango solo cuenta los portales con número.
- **Sin filtro por `tipo_porta`:** la clave es `refcatparc` (contrato). En el piloto los 2.066 portales enlazados son todos `PORTAL`; si en el futuro un punto kilométrico o un diseminado llevara `refcatparc` de un edificio del LOD1, se uniría.
- **Orden de las vías en `direccion_resumen`:** el de aparición en `portales[]` (por `id_vial`); portales de distinta `id_vial` con el mismo texto de vía se agrupan. Un portal sin tipo ni nombre de vía se muestra como «Vía sin nombre».
- **`distrito` independiente de `barrio`:** se calcula como el distrito más frecuente entre los portales (empate: alfabético), no como el distrito del barrio elegido. En el piloto no puede diferir (0 edificios con más de un distrito); si en otro ámbito difiriera, `distritos[]` lo muestra.
- **Comparación de textos** (empates y orden de `barrios[]`/`distritos[]`): por código Unicode, igual en TypeScript y Python.
- **Borde y huecos:** un punto sobre cualquier anillo (también el de un hueco) cuenta como dentro; la prueba de «sobre el segmento» usa producto vectorial exacto en coma flotante, equivalente al predicado `intersects` de geopandas para coordenadas con 6 decimales salvo en casos degenerados de redondeo.
- **Portales sin geometría válida** se conservan (cuentan en `n_portales` y `portales[]`) y quedan sin barrio.
- **Carga:** `fetch` + `text()` + `JSON.parse` por separado (se cede el hilo entre fases con `setTimeout`); los recursos se resuelven desde `index.json` con `archivo` y `?v=<sha256>`. El resultado sustituye la colección en memoria; la capa deck.gl no se vuelve a crear.

## Riesgos

- **Rendimiento:** analizar 31,4 MB de GeoJSON en el cliente para usar 2.066 portales. Mitigación: carga diferida, filtrado inmediato, medición y puerta de salida al fichero auxiliar.
- **Nomenclatura de distritos:** DERA («Norte Centro») frente al municipal («Noroeste»). Etiquetado explícito del origen.
- **Calidad del dato:** portales sobre el lindero, 2 edificios en dos barrios, 14.512 portales municipales fuera de los barrios (relevante si el LOD1 crece).
- **Corrección espacial:** el punto en polígono es propio; contrastar con la referencia geopandas.
- **Dependencia:** `alta-catalogo-cdau` debe aceptarse tras la revisión visual de `portalpk` en el visor.

## Preguntas abiertas

Ninguna. El mantenedor aceptó el 2026-12-26 las propuestas de barrio múltiple, formato de `direccion_resumen` y presupuesto de rendimiento (decisiones 6 a 8).

## Modelo recomendado para la implementación

`sonnet` (`claude-sonnet-5-5`), effort `high` por la corrección espacial y la integración en el visor. Escalar a `opus` (`claude-opus-5-5`) si el rendimiento exige cambiar el diseño, si la regla de unión resulta ambigua o si la validación independiente devuelve `revise` por la corrección geométrica.
