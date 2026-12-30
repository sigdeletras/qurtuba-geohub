# Feature Implementation Spec: Zonas verdes DERA en Medio ambiente y alta de contenedores y papeleras

## Source Feature

- `id`: `catalogo-zonas-verdes-contenedores`
- `area`: `catalogo`
- `depends_on`: `catalogo-conjuntos-tematicos`
- `status`: `in_progress` (al redactar la especificación, 2026-12-29)
- `source`: `feature_list.json`, Issue [#255](https://github.com/sigdeletras/qurtuba-geohub/issues/255) (modo autónomo; alcance aprobado con `status: approved-for-implementation`)
- Nivel: **L1**. Reorganiza y amplía la publicación. No transforma geometrías ni CRS y no toca ADR ni dependencias.

## Goal

Las zonas verdes de DERA aparecen en «Medio ambiente y zonas verdes», en un conjunto propio, y los enlaces antiguos siguen abriendo la capa. El catálogo publica además los contenedores y papeleras municipales sin modificar, con sus limitaciones a la vista en la ficha.

## Non-Goals

- Corregir, filtrar o recortar datos, incluidos los 5 puntos fuera del término y las 11 entidades sin geometría.
- Crear temas o iconos, o cambiar el modelo del índice (`schema_version` 1.0).
- Cambiar el tema de ningún otro conjunto.
- Publicar `centros-deportivos-municipales`: su exclusión sigue vigente.
- Redirigir la descarga antigua `data/catalogo/dera/dera-sistema-urbano/t07-06-zonaverde.geojson`.
- Volver a extraer DERA o cambiar `manifest.json`, `convert_layer` o el recorte.

## Job Story

Cuando busco datos ambientales de Córdoba, quiero encontrar las zonas verdes en su temática y consultar los contenedores y papeleras, para no tener que buscarlos en otros temas ni en el portal municipal.

## Users And Permissions

- Visitante anónimo: consulta, visualiza, descarga y abre enlaces antiguos o nuevos.
- Mantenedor o agente: ejecuta en local los dos scripts de publicación.

## Contrato de datos

### `dera-zonas-verdes` (nuevo, justo después de `dera-sistema-urbano`)

| Campo | Valor |
|---|---|
| `paquete` (lista curada) | `07_sistema_urbano` |
| Título | DERA · Zonas verdes |
| Descripción | «Capas de zonas verdes de DERA: parques, jardines, plazas y parques caninos, recortadas al término municipal de Córdoba.» |
| Tema | `medio-ambiente-zonas-verdes` |
| Color | `#c2410c`, el actual de la capa (PA-1) |
| Capa | `T07_06_ZonaVerde`, «Zonas verdes» |

- Productor, ámbito, fecha (2026-06-18), licencia (CC BY 4.0), atribución y fuente: los de `dera-sistema-urbano`; los pone el publicador.
- Del recurso `t07-06-zonaverde` solo cambia `archivo`, que pasa a `data/catalogo/dera/dera-zonas-verdes/t07-06-zonaverde.geojson`. Siguen iguales `id`, nombre, descripción, `nota_origen`, transformaciones, `bytes` (197.666), `sha256` (`1be97d01…8b63`), 336 entidades y `bbox`.
- `dera-sistema-urbano` queda con 5 recursos y su descripción deja de citar las zonas verdes: «Capas del sistema urbano de DERA: poblaciones, núcleos urbanos y entidades de población, recortadas al término municipal de Córdoba.»

### `contenedores-papeleras` (nuevo, después de `ecopuntos`)

| Campo | Valor |
|---|---|
| `package_id` | `4afa9d65-c410-44b5-a1fd-0de2dfde73e1` |
| Título y nombre curado del recurso | Contenedores / papeleras |
| Descripción | «Localización de contenedores y papeleras de Córdoba.» |
| Tema / ámbito | `residuos-economia-circular` / «Municipio de Córdoba» |
| `actualizado` | `2024-01-17` (`metadata_modified` del CKAN, como los demás) |
| Color | `#7a6a00` (contraste 5,40:1 sobre blanco; no se repite en el índice) |
| Recurso | `id` `contenedores-papeleras-visualizacion`; `resource_id` `5fedc462-03ab-455f-87de-88e371def533` |
| Nombre en el CKAN | «Localización contenedores/papeleras (VISUALIZACIÓN)» |
| URL | `https://datosabiertos.cordoba.es/ckan/dataset/4afa9d65-c410-44b5-a1fd-0de2dfde73e1/resource/5fedc462-03ab-455f-87de-88e371def533/download/contenedores.geojson` |
| Descripción del recurso | «Puntos de contenedores y papeleras. 5 puntos quedan fuera del término municipal y 11 entidades no tienen geometría.» |

La limitación va en la descripción del recurso porque no exige campos nuevos. Tiene 115 caracteres: si pasa de 140, la ficha la pliega (`resumirTexto`) y deja de estar a la vista. No se usa `nota_origen`, que la ficha rotula «según el productor».

Comprobado el 2026-12-29 con el fichero del CKAN, fuera del repositorio:

- 1.369.500 bytes, sin CRLF, `sha256` `b2ac4512dc353130724ac4f5a67edd05998927bb0027efe20f0bd73f3e1e567a`.
- 5.791 entidades: 5.780 `Point` y **11 sin geometría** (índices 5224 a 5231, 5713, 5717 y 5718).
- **5 puntos fuera** del término DERA (`t13-01-terminomunicipal`): índices 1052, 1174, 2573, 2909 y 5181, a entre 37 y 247 m del límite. El punto interior más próximo está a 65 m, así que el recuento no depende del redondeo.
- `bbox` dentro de `CORDOBA_BBOX`. Atributos: `RESIDUO`, `VOLUMEN_L`, `CALLE ubic`, `x`, `Y`; sin datos personales.

### Recuentos esperados

28 conjuntos y 178 recursos: 13 y 36 municipales, 13 y 137 de DERA, 1 y 3 de CDAU, 1 y 2 de ESPAND. Solo cambian tres temas:

| Tema | Conjuntos (antes) | Recursos (antes) |
|---|---|---|
| `medio-ambiente-zonas-verdes` | 2 (1) | 2 (1) |
| `residuos-economia-circular` | 3 (2) | 4 (3) |
| `ciudad-limites` | 3 (3) | 11 (12) |

En el orden del índice: conjuntos `[4, 2, 1, 3, 1, 1, 3, 2, 4, 1, 2, 2, 1, 1]`; recursos `[33, 2, 1, 4, 2, 14, 11, 24, 42, 2, 14, 12, 14, 3]`.

## Acceptance Scenarios

### Scenario 1: Zonas verdes en su tema
Given la lista curada de DERA actualizada
When se ejecuta `qurtuba-extract-territory publish`
Then `dera-zonas-verdes` tiene como único tema `medio-ambiente-zonas-verdes` y un recurso, y `dera-sistema-urbano` conserva los otros 5 en el mismo orden, sin `t07-06-zonaverde`.

### Scenario 2: GeoJSON movido idéntico
When se compara el fichero nuevo con el anterior
Then `sha256` y `bytes` coinciden, Git lo muestra como renombrado al 100 % y no queda copia en la carpeta antigua. En el recurso del índice solo cambia `archivo`.

### Scenario 3: Enlace antiguo con `?catalogo=`
When abro `visor.html?catalogo=dera-sistema-urbano/t07-06-zonaverde`, y lo mismo en `gemelo.html`
Then se carga la capa «Zonas verdes» sin avisos y la barra de direcciones pasa a `dera-zonas-verdes/t07-06-zonaverde`.

### Scenario 4: Enlace permanente antiguo
Given `?cam=…&catalogo=dera-sistema-urbano/t07-06-zonaverde,dera-sistema-urbano/t07-01-poblaciones&ocultas=dera-sistema-urbano/t07-06-zonaverde`
When lo abro y pulso «Compartir»
Then se restauran las dos capas en su orden, zonas verdes sigue oculta, no hay avisos y el enlace generado usa la referencia nueva en `catalogo` y en `ocultas`. Las demás referencias `dera-sistema-urbano/*` no cambian.

### Scenario 5: Ficha de contenedores
When abro `catalogo.html?dataset=contenedores-papeleras` a 375 y 1280 px
Then muestra licencia CC BY 3.0, «Información obtenida del Portal del Ayuntamiento de Córdoba», fecha y fuente, «Visualizar en el visor» y «Descargar GeoJSON» operativos, y la limitación completa **sin desplegar nada**. La tabla de recursos sigue disponible y la página no se desborda en horizontal.

### Scenario 6: Contenedores en el visor
When cargo la capa y abro su tabla
Then se dibujan los 5.780 puntos, incluidos los 5 de fuera del término, sin errores en consola; la tabla lista las 5.791 entidades y «Ir a la entidad» en una sin geometría muestra el aviso existente.

### Scenario 7: Copia fiel
When se compara el GeoJSON publicado con el que sirve el CKAN en la misma sesión
Then los bytes son idénticos y `sha256` coincide con el índice.

### Scenario 8: Recuentos de la limitación comprobados
Given el GeoJSON publicado
When se ejecutan los tests
Then un test cuenta las entidades sin geometría y los puntos fuera del término publicado, y falla si no coinciden con los de la descripción. Si el CKAN cambia el fichero, la descripción no puede quedarse anticuada sin aviso.

### Scenario 9: Recuentos por tema
When abro `catalogo.html`
Then las temáticas muestran los recuentos de este documento y el total es «28 conjuntos de datos · 178 recursos en total».

### Scenario 10: Resto del catálogo intacto
When se compara el índice nuevo con el anterior
Then `temas` es idéntico, también en orden, y los demás conjuntos son iguales y siguen en el mismo orden relativo, con CDAU y ESPAND al final. No cambia ningún otro GeoJSON.

### Scenario 11: Publicación repetible
Given el índice ya publicado
When se vuelven a ejecutar los dos scripts, en cualquier orden
Then el contenido del índice y los GeoJSON no cambian (solo puede variar `descargado`).

### Scenario 12: Exclusión vigente
Then `centros-deportivos-municipales` sigue registrado como excluido y no aparece en el índice.

### Scenario 13: Gates y documentación
When se ejecuta `./init.sh`
Then termina en verde con las pruebas actualizadas, y la documentación indicada más abajo está al día.

## Repository Research

### Files Inspected

- `data-pipeline/src/qurtuba_geohub_data/territorial/publish.py`, `cli.py`, `cdau.py`, `espand.py` y sus tests — publicación y fusión del índice.
- `data-pipeline/sources/dera/catalogo.json` — lista curada; `publish` admite varios conjuntos por paquete y temas municipales ya presentes en el índice.
- `data-pipeline/sources/ayuntamiento-cordoba/source.json`, `data-pipeline/tests/test_registry.py`.
- `scripts/catalogo-datos.mjs`, `catalogo-municipal.mjs`, `catalogo-dera.mjs` y sus tests.
- `src/catalogo-data.ts` (`resolverReferencia`), `src/viewer-share.ts`, `src/viewer-catalog-layers.ts`, `src/viewer-catalog-table.ts`, `src/catalogo.ts` y sus tests.
- `.gitattributes`: `public/data/catalogo/*/*.geojson -text` cubre contenedores; DERA sigue con LF.
- ADR 0009 y 0011: ninguno impide publicar puntos fuera del término.

No inspeccionado: comportamiento en un navegador real.

### Salida local de DERA

`publish` no lee los ZIP: necesita la salida de `extract` (`informe.json` y GeoPackage), que Git ignora.

- **En este worktree no existe** `data-pipeline/out/dera`, y `publish` sin opciones falla sin escribir nada. **Sí existe en el checkout principal** (extracción del 2026-12-21, unos 30 MB), y los ZIP están en `qurtuba-data/dera`, fuera del repositorio.
- Ensayo del 2026-12-29 con una copia de esa salida y el índice en un directorio temporal: los 137 GeoJSON salen idénticos byte a byte a los publicados, con la lista curada actual y con el conjunto nuevo.
- La repetibilidad es, por tanto, local: exige esa salida o repetir `extract` con los ZIP. La CI no puede ejecutarlo. Una extracción nueva cambiaría la fecha en `transformaciones` de los 137 recursos, así que aquí **no se repite**.

### Current Gaps

1. **`publish` reordena el índice.** `merge_index` quita los elementos DERA y los añade al final. Sobre el índice actual pasa CDAU y ESPAND por delante de DERA y mueve la temática «Callejero» de la última posición a la quinta, aunque no cambie nada más. CDAU y ESPAND ya sustituyen en su posición (`_replace_or_append`).
2. `publish` no borra ficheros que dejan de publicarse: hay que mover el antiguo.
3. `EQUIVALENCIAS` solo contempla `movilidad-cartografia`.
4. Nada comprueba en CI que el índice corresponda a la lista curada de DERA.

## Technical Approach

1. **Fusión en su posición (`publish.py`).** `merge_index` inserta el bloque DERA donde estaba el primer elemento DERA del índice, o al final si no había ninguno. Lo mismo para los temas. Es la corrección mínima para los escenarios 10 y 11; no toca la conversión. Comprobado en el ensayo: con la lista actual devuelve un índice idéntico.
2. **Lista curada (`catalogo.json`).** Mover la capa al conjunto nuevo y ajustar la descripción de `dera-sistema-urbano`.
3. **Traslado.** `git mv` del GeoJSON y después `publish --out <copia de la salida existente>`. Usar una copia temporal: abrir los GeoPackage puede escribir ficheros `-wal` y `-shm` en el checkout principal. Si algún `sha256` cambia, detenerse e informar.
4. **Registro y script municipal.** Añadir el conjunto a `source.json` tras `ecopuntos`, con la misma licencia (`verified_by_general_terms`), atribución y permisos que los demás, y sus metadatos a `DATASETS`. No necesita `REPARTO`. Si el CKAN devuelve bytes distintos en un recurso ya publicado, detenerse e informar.
5. **Equivalencia (`src/catalogo-data.ts`).** Añadir a `EQUIVALENCIAS` la entrada `dera-sistema-urbano/t07-06-zonaverde` → `dera-zonas-verdes/t07-06-zonaverde`. `parsearReferencias` y `leerVista` ya la aplican.
6. **Recuento de la limitación.** Test con datos reales: geometrías nulas y punto en polígono (regla par-impar) con `t13-01-terminomunicipal.geojson`. La función auxiliar va en el test; el cálculo ya se ha probado en JavaScript y da 5 y 11.
7. **Correspondencia con la lista curada.** Test en `scripts/catalogo-dera.test.ts`: los conjuntos `dera-*` del índice coinciden en orden, título, descripción, temas, color e `id` de recursos con `catalogo.json`.

## Expected File Changes

- `data-pipeline/src/qurtuba_geohub_data/territorial/publish.py` y `data-pipeline/tests/test_territorial_publish.py` — modificar: fusión en su posición, con un caso que tenga CDAU detrás de DERA.
- `data-pipeline/sources/dera/catalogo.json` — modificar.
- `data-pipeline/sources/ayuntamiento-cordoba/source.json` y `data-pipeline/tests/test_registry.py` — modificar: 11 conjuntos y 36 copias locales.
- `scripts/catalogo-datos.mjs` — modificar: metadatos del conjunto.
- `scripts/catalogo-municipal.test.ts` — modificar: 13 conjuntos y 36 recursos. `scripts/catalogo-dera.test.ts` — modificar: correspondencia con la lista curada.
- `public/data/catalogo/` — mover 1 GeoJSON, añadir `contenedores-papeleras/contenedores-papeleras-visualizacion.geojson` y regenerar `index.json`.
- `src/catalogo-data.ts` — modificar: equivalencia.
- `src/catalogo.test.ts` — modificar: recuentos; `contenedores-papeleras` deja de estar entre los excluidos; residuos con CC-BY-3.0 → 3; desde 2026 → 15; hasta 2024-02-28 → `fuentes-de-agua-para-beber`, `contenedores-papeleras`, `camaras-de-trafico`, `transporte-taxi`; la nota de OSM se prueba con `dera-zonas-verdes`; ficha de contenedores y escenario 8.
- `src/viewer-catalog-panels.test.ts` — modificar: 28 conjuntos.
- `src/viewer-share.test.ts`, `src/viewer-catalog-layers.test.ts`, `src/viewer-catalog-table.test.ts` — modificar: escenarios 3, 4 y 6 con datos reales.
- Documentación de la sección siguiente, `feature_list.json` y `PROGRESS.md`.

## Visual Design Impact

- UI involved: sí, solo por contenido; se reutilizan tarjetas, ficha, paneles y tabla.
- Design source: `DESIGN.md`. New design artifact required: no.
- Alternativa al mapa: tabla de recursos en la ficha y tabla de atributos en el visor.

## Durable Documentation Impact

- `ARCHITECTURE.md`, `CONSTRAINTS.md`: not needed — no existen y no cambia la arquitectura.
- `AGENTS.md`, `CONTEXT.md`, ADR: not needed — sin cambios de reglas, vocabulario ni decisiones.
- `docs/specs/catalogo-geojson-municipal.md`: update — nota junto a la resolución B1: #255 la sustituye para `contenedores-papeleras`.
- `docs/specs/compartir-vista.md`: update — añadir la referencia antigua de zonas verdes a las que se resuelven al leer.
- `docs/specs/alta-catalogo-visor-dera-tanda-2.md`: update — nota de una línea: `T07_06_ZonaVerde` se publica en `dera-zonas-verdes`.

## Implementation Tasks

- [ ] Guardar copia del índice actual y de `out/dera` en un directorio temporal.
- [ ] Corregir `merge_index`, con un test que falle antes.
- [ ] Editar la lista curada, mover el GeoJSON con `git mv` y ejecutar `publish`.
- [ ] Ampliar `source.json`, sus tests y `DATASETS`; ejecutar `qurtuba-validate-registry` y `node scripts/catalogo-datos.mjs`.
- [ ] Repetir los dos scripts y comparar índices y ficheros (escenarios 2, 7, 10 y 11).
- [ ] Añadir la equivalencia y actualizar los tests.
- [ ] Comprobar en navegador los escenarios 3 a 6 y 9.
- [ ] Actualizar documentación, `feature_list.json` y `PROGRESS.md`; ejecutar los gates.

## Verification Plan

- `uv run --directory data-pipeline qurtuba-extract-territory publish --out <copia>`, dos veces.
- `uv run --directory data-pipeline qurtuba-validate-registry` y `node scripts/catalogo-datos.mjs`, dos veces (necesita acceso al CKAN).
- Comparación por script del índice anterior y el nuevo, y del GeoJSON de contenedores con una descarga directa.
- `git diff --cached -M100% --summary`.
- `uv run --directory data-pipeline ruff check src tests`, `ruff format --check src tests`, `mypy src` y `pytest`.
- `npm run check`, `npm run build` y `./init.sh`, que no inicia servidores.
- E2E: el repositorio no tiene comando persistente; cubren Vitest con datos reales y la comprobación en navegador.
- Manual (mantenedor, en la PR): ver los contenedores en el visor, incluidos los puntos fuera del término (al norte, junto a Cerro Muriano y el embalse del Guadanuño), y la nota de la ficha.

## Evidence To Capture

Salida de las dos ejecuciones de cada script, comparación de índices, renombrado al 100 %, `sha256` del CKAN y del fichero publicado, recuentos de la limitación, capturas de la ficha y del visor, y salida de los gates.

## Validator Checklist

- [ ] La implementación no amplía el alcance del Issue #255.
- [ ] Escenarios 1 a 13 cumplidos.
- [ ] Ningún GeoJSON existente cambia de bytes y el nuevo coincide con el CKAN.
- [ ] El orden de temas y conjuntos no cambia, salvo las dos altas.
- [ ] La limitación se lee en la ficha sin desplegar nada y sus recuentos están probados.
- [ ] El cambio en `publish.py` se limita a la posición en el índice.
- [ ] Documentación, `feature_list.json` y `PROGRESS.md` actualizados; gates en verde.

## Puntos abiertos

No impiden implementar; se indican en la PR.

- **PA-1. Color de las zonas verdes.** El Issue no lo menciona. Por defecto la capa conserva el naranja `#c2410c`, compartido con `dera-sistema-urbano`, para que no cambie de aspecto en el visor. El mantenedor puede preferir un verde propio.
- **PA-2. Otras copias de la lista de excluidos.** `PROGRESS.md` recoge la exclusión de contenedores en la entrada de #246. Se conserva como historial; la entrada nueva indica que #255 la sustituye.

## Modelo recomendado para la implementación

`sonnet` (`claude-sonnet-5-6`), reasoning effort `medium`: alcance cerrado, con datos, recuentos y puntos de cambio comprobados. Escalar a `opus` (`claude-opus-5-6`) si `publish` produce bytes distintos o si dos vueltas de corrección no bastan.
