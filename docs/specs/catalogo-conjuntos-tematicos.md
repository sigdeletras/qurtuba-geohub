# Feature Implementation Spec: Repartir «Recursos cartográficos» en conjuntos temáticos

## Source Feature

- `id`: `catalogo-conjuntos-tematicos`
- `area`: `catalogo`
- `depends_on`: `catalogo-geojson-municipal` (`accepted`)
- `status`: `in_progress` (al redactar la especificación, 2026-12-29)
- `source`: `feature_list.json`, Issue [#250](https://github.com/sigdeletras/qurtuba-geohub/issues/250) (modo autónomo; alcance aprobado con `status: approved-for-implementation`)
- Nivel: **L1**. Cambia la agrupación al publicar y la lectura de enlaces. No toca datos, CRS, geometrías, ADR ni dependencias.

## Goal

El conjunto `movilidad-cartografia` desaparece del catálogo y sus 27 recursos se reparten en conjuntos con un solo tema. Los enlaces antiguos al visor siguen abriendo su capa.

## Non-Goals

- Crear temas o iconos, cambiar el modelo del índice (`schema_version` 1.0) o asignar temas por recurso.
- Modificar datos, añadir o quitar recursos, o cambiar su `id` o nombre.
- Cambiar `source.json`, el recolector, la procedencia o los tests de `data-pipeline/`.
- Cambiar el tema de los demás conjuntos municipales, `dera-*`, `cdau-*` o `espand-*`.
- Redirigir las descargas de `data/catalogo/movilidad-cartografia/` o la ficha `catalogo.html?dataset=movilidad-cartografia`.
- Resolver el solape entre recursos parecidos (`paradas-de-taxi` y `transporte-taxi`, `ecoparques-puntos` y `ecoparques-visualizacion`).

## Job Story

Cuando busco datos de Córdoba por temática, quiero ver solo los recursos de ese tema, para no encontrar museos en movilidad ni líneas de autobús en patrimonio.

## Users And Permissions

- Visitante anónimo: consulta, visualiza, descarga y abre enlaces antiguos o nuevos.
- Mantenedor o agente: ejecuta en local `node scripts/catalogo-datos.mjs`.

## Contrato de datos

### Reparto

Los conjuntos nuevos ocupan, en este orden, la posición que tenía `movilidad-cartografia` al principio del índice. Los recursos siguen el orden de la tabla.

| Conjunto (`id`) | Título | Tema | Color | Recursos |
|---|---|---|---|---|
| `movilidad-aparcamiento` | Movilidad y aparcamiento | `movilidad-transporte` | `#5d7fa3` | `zonas-carga-descarga-geojson`, `paradas-de-taxi`, `bicicletas`, `bus`, `motos`, `parking`, `puntos-de-recarga`, `zonas-pmr`, `zona-azul` |
| `patrimonio-cultura` | Patrimonio y cultura | `patrimonio-espacios-protegidos` | `#9c4a1a` | `banos-arabes`, `casas-y-palacios`, `esculturas`, `iglesias-fernandinas`, `monumentos`, `puertas-y-murallas`, `museos`, `teatros`, `patios-2023`, `fuentes-y-jardines` |
| `equipamientos-municipales` | Equipamientos municipales | `equipamientos-servicios` | `#2f6f73` | `colegios`, `oficinas-de-atencion`, `dependencias-municipales`, `cpa-mayores`, `centros-servicios-sociales`, `ayuntamiento` |
| `distritos-municipales` | Distritos municipales | `ciudad-limites` | `#6b5b95` | `distritos` |
| `ecoparques` (existe) | sin cambios | sin cambios | sin cambios | `ecoparques-visualizacion`, `ecoparques-puntos` |

Los colores no se repiten en el índice y tienen contraste de al menos 3:1 sobre blanco (4,17, 6,16, 5,77 y 5,91). `movilidad-aparcamiento` hereda el del conjunto retirado, así que esas capas no cambian de aspecto.

### Metadatos de los conjuntos nuevos

- `actualizado` `2025-04-01`; licencia, atribución y productor como hasta ahora; `fuente_url` `https://datosabiertos.cordoba.es/ckan/dataset/movilidad-cartografia`.
- `ambito`: «Municipio de Córdoba». `distritos-municipales` añade «Distritos» (PA-2).
- Descripciones:
  - `movilidad-aparcamiento`: «Aparcamientos, paradas de taxi, autobús, puntos de recarga y zonas de carga y descarga de la cartografía municipal de Córdoba.»
  - `patrimonio-cultura`: «Monumentos, museos, teatros, patios, fuentes y otros elementos de patrimonio y cultura de la cartografía municipal de Córdoba.»
  - `equipamientos-municipales`: «Colegios, oficinas de atención, centros de mayores, servicios sociales y otras dependencias de la cartografía municipal de Córdoba.»
  - `distritos-municipales`: «Límites de los distritos municipales de Córdoba.»
- Cada recurso conserva `id`, `nombre`, `descripcion`, `url_origen`, `bytes`, `sha256`, `entidades`, `geometria` y `bbox`. Solo cambia `archivo`. Única excepción: la descripción de `ecoparques-puntos` (PA-1).
- Descripción del tema `movilidad-transporte`: «Aparcamiento, taxis, autobús y redes de transporte para moverse por la ciudad.»

### Recuentos esperados

26 conjuntos y 177 recursos en total; 12 y 35 municipales. Por tema, en el orden del índice:

| Tema | Conjuntos | Recursos (antes) |
|---|---|---|
| `movilidad-transporte` | 4 | 33 (51) |
| `medio-ambiente-zonas-verdes` | 1 | 1 |
| `agua-abastecimiento` | 1 | 1 |
| `residuos-economia-circular` | 2 | 3 (2) |
| `relieve-elevaciones` | 1 | 2 |
| `hidrografia` | 1 | 14 |
| `ciudad-limites` | 3 | 12 (11) |
| `patrimonio-espacios-protegidos` | 2 | 24 (41) |
| `equipamientos-servicios` | 4 | 42 (63) |
| `cartografia-geodesia` | 1 | 2 |
| `medio-fisico-territorio` | 2 | 14 |
| `economia-actividad` | 2 | 12 |
| `energia-infraestructuras` | 1 | 14 |
| `callejero-direcciones` | 1 | 3 |

La suma vuelve a ser el total (177), porque ningún conjunto tiene más de un tema.

## Acceptance Scenarios

### Scenario 1: Índice repartido
Given el registro municipal sin cambios
When se ejecuta `node scripts/catalogo-datos.mjs`
Then `index.json` no contiene `movilidad-cartografia`, tiene 12 conjuntos y 35 recursos municipales según la tabla, y cada conjunto de la tabla tiene exactamente un tema.

### Scenario 2: Ficheros idénticos
Given los 27 GeoJSON de `public/data/catalogo/movilidad-cartografia/`
When se publican en la carpeta de su conjunto nuevo
Then `sha256` y `bytes` coinciden con los del índice anterior, Git los muestra como renombrados al 100 % y no queda ningún fichero versionado en la carpeta antigua.

### Scenario 3: Resto del catálogo intacto
When se compara el índice nuevo con el anterior
Then son iguales los objetos `dera-*`, `cdau-*` y `espand-*`, los otros 7 conjuntos municipales y los metadatos y el primer recurso de `ecoparques`. En `temas` solo cambia la descripción de `movilidad-transporte`.

### Scenario 4: Reparto repetible y completo
When se vuelve a ejecutar el script
Then produce el mismo reparto y orden (solo puede variar `descargado`). Si el origen añade un recurso publicable a `movilidad-cartografia` sin conjunto asignado, si uno está asignado dos veces o si un recurso asignado no existe, el script falla con un mensaje que lo identifica y no escribe el índice.

### Scenario 5: Portada del catálogo
When abro `catalogo.html`
Then cada temática muestra los recuentos de la tabla, «Movilidad y transporte» no menciona los distritos y, al filtrar por «Patrimonio y espacios protegidos», no aparece Bus ni Parking.

### Scenario 6: Enlace antiguo con `?catalogo=`
Given cualquiera de los 27 recursos
When abro `visor.html?catalogo=movilidad-cartografia/<recurso>`
Then se carga su capa sin aviso de capa no válida o inexistente, y la barra de direcciones pasa a la referencia nueva. Funciona igual en `gemelo.html`. `movilidad-cartografia/ecoparques-puntos` abre `ecoparques/ecoparques-puntos`.

### Scenario 7: Enlace permanente antiguo
Given `?cam=…&catalogo=movilidad-cartografia/distritos,movilidad-cartografia/bus,ecoparques/ecoparques-visualizacion&ocultas=movilidad-cartografia/bus`
When lo abro
Then se restauran las tres capas en su orden, Bus sigue oculta, la cámara es la del enlace y no hay avisos.

### Scenario 8: Enlaces nuevos
When pulso «Compartir», también mientras cargan las capas de un enlace antiguo, o uso «Visualizar en el visor» en una ficha
Then el enlace solo contiene referencias nuevas, en `catalogo` y en `ocultas`.

### Scenario 9: Referencias mezcladas o desconocidas
When un enlace incluye la referencia antigua y la nueva del mismo recurso
Then la capa se carga una vez y sin aviso.
When incluye `movilidad-cartografia/no-existe` o `movilidad-cartografia/constructor`
Then se comporta como hoy cualquier recurso inexistente.

### Scenario 10: Fichas
When abro la ficha de cada conjunto nuevo y la de `ecoparques`, a 375 y 1280 px
Then lista sus recursos con «Visualizar en el visor» y «Descargar GeoJSON» operativos, y muestra licencia, atribución, fecha y fuente. La página no se desborda en horizontal y la tabla de recursos sigue disponible como alternativa al mapa.

### Scenario 11: Ficha antigua
When abro `catalogo.html?dataset=movilidad-cartografia`
Then aparece «Conjunto de datos no encontrado», como con cualquier conjunto inexistente.

### Scenario 12: Gates y documentación
When se ejecuta `./init.sh`
Then termina en verde con las pruebas actualizadas, y la documentación de la sección correspondiente está al día.

## Repository Research

### Files Inspected

- `scripts/catalogo-datos.mjs` — un conjunto publicado por cada conjunto del registro; se ejecuta al importarlo, así que no se puede probar directamente. Descarga del CKAN.
- `scripts/catalogo-municipal.mjs`, `scripts/catalogo-dera.mjs` y sus tests — funciones puras ya separadas. `comprobarTemas` cubre `ciudad-limites`, que `conservarDera` mantiene porque lo usa DERA.
- `data-pipeline/sources/ayuntamiento-cordoba/source.json` — `movilidad-cartografia` con los 27 `id` de la tabla.
- `src/catalogo-data.ts`, `src/catalogo.ts` — recuentos, `buscarRecurso`, `urlVisorRecurso` y mensaje de ficha inexistente. Sin referencias fijas al conjunto antiguo.
- `src/viewer-catalog-layers.ts` — `parsearReferencias`, gestor de capas.
- `src/viewer-share.ts` — `leerVista`, `serializarVista`.
- `src/viewer.ts` — `refsEnlace`, `capasPendientes`, `capasParaEnlace`, `sincronizarUrlCatalogo`.
- `src/viewer-apps.ts` — `rutaGemeloDesdeEnlaceLegado` copia `catalogo` tal cual; lo resuelve `gemelo.html` al abrirse.
- Tests de `src/` que citan `movilidad-cartografia`, `.gitattributes`, `tsconfig.json`, ADR 0009.

Comprobado el 2026-12-29: el CKAN sirve los 35 recursos municipales con el mismo `sha256` que el índice actual.

No inspeccionado: comportamiento en un navegador real. No se han ejecutado los tests.

### Current Gaps

1. El script no puede separar un conjunto del registro ni llevar un recurso a otro conjunto.
2. `leerVista` compara los valores **literales** de `catalogo` y `ocultas` con `parsearReferencias`. Si solo se resuelve en `parsearReferencias`, un enlace antiguo mostraría «El enlace incluye capas no válidas» y perdería las capas ocultas.
3. `tsconfig.json` solo incluye `src/` (`rootDir: src`): el código y los tests de `src/` no pueden importar de `scripts/`.

## Technical Approach

1. **Reparto (`scripts/catalogo-municipal.mjs`).** Constante exportada `REPARTO`: conjunto del registro → conjuntos publicados con sus `id` de recurso, en orden. Función pura que recibe los conjuntos del registro y devuelve los conjuntos que se publican, cada uno con su conjunto de origen y sus recursos. Usa `recursosPublicables`, añade `ecoparques-puntos` tras el recurso propio de `ecoparques` y lanza los errores del escenario 4 **antes** de descargar nada.
2. **Publicación (`scripts/catalogo-datos.mjs`).** Recorre ese resultado. `DATASETS` sustituye la entrada `movilidad-cartografia` por las cuatro nuevas y añade a `ecoparques` la descripción y el nombre curado de `ecoparques-puntos`; `cpa-mayores` conserva su nombre curado. La carpeta y `archivo` usan el `id` publicado. `fuente_url` es la del conjunto de origen y, en `ecoparques`, la suya.
3. **Traslado.** Mover los 27 ficheros con `git mv` y después ejecutar el script. Si el CKAN devuelve bytes distintos en algún recurso, detenerse e informar: el Issue exige ficheros idénticos y no autoriza actualizar datos.
4. **Equivalencias (`src/catalogo-data.ts`).** Función pura `resolverReferencia(ref)`, con una tabla explícita de los 27 recursos y su conjunto nuevo. Devuelve la referencia nueva o la recibida si no hay equivalencia. Usar `Map` u `Object.hasOwn`, para que `constructor` no resuelva a nada.
5. **Lectura de enlaces.** Resolver solo al leer la URL:
   - `parsearReferencias` resuelve cada referencia válida; el `Set` existente elimina duplicados.
   - `leerVista` resuelve `pedidas` y `ocultas` antes de compararlas, y elimina duplicados de `ocultas` sin generar avisos.
   - `buscarRecurso`, el gestor y la serialización no cambian: trabajan ya con referencias nuevas.
6. **Sin desvíos entre tablas.** Como `src/` no puede importar de `scripts/`, un test de `scripts/catalogo-municipal.test.ts` comprueba que `REPARTO` y `resolverReferencia` coinciden en los 27 recursos.

## Expected File Changes

- `scripts/catalogo-municipal.mjs` y `scripts/catalogo-municipal.test.ts` — modificar: reparto, errores y coincidencia con las equivalencias.
- `scripts/catalogo-datos.mjs` — modificar: publicación por reparto, metadatos y descripción del tema.
- `public/data/catalogo/` — mover 27 GeoJSON y regenerar `index.json`.
- `src/catalogo-data.ts`, `src/viewer-catalog-layers.ts`, `src/viewer-share.ts` — modificar: equivalencias.
- `src/catalogo.test.ts` — modificar: recuentos de este documento; «taxi» → `movilidad-aparcamiento`, `transporte-taxi`; filtro de 2025 → los cuatro conjuntos nuevos; primera ficha con 9 recursos; suma por tema igual a 177; un tema por conjunto municipal; ficha de cada conjunto nuevo y ficha antigua.
- `src/viewer-share.test.ts`, `src/viewer.test.ts` — modificar: escenarios 6 a 9.
- `src/viewer-catalog-layers.test.ts` — modificar: referencias nuevas y carga de los 27 recursos desde la referencia antigua con el índice real.
- `src/viewer-catalog-panels.test.ts` — modificar: 26 conjuntos; «taxi» → «2 conjuntos de datos · 10 recursos»; enlace a la ficha.
- `src/viewer-catalog-popup.test.ts`, `src/viewer-catalog-table.test.ts` — modificar: rutas de los GeoJSON.
- `docs/specs/compartir-vista.md`, `docs/specs/catalogo-geojson-municipal.md`, `feature_list.json`, `PROGRESS.md` — actualizar.

Sin cambios: `scripts/catalogo-dera.test.ts` y los tests de `data-pipeline/`, que usan `movilidad-cartografia` como dato sintético; `.gitattributes`, cuyo patrón `public/data/catalogo/*/*.geojson` ya cubre las carpetas nuevas.

## Visual Design Impact

- UI involved: sí, solo por contenido; se reutilizan tarjetas, fichas y paneles.
- Design source: `DESIGN.md`. New design artifact required: no.
- Screens or states affected: portada y fichas del catálogo, panel «Catálogo» y colores por defecto en el visor.

## Durable Documentation Impact

- `ARCHITECTURE.md`, `CONSTRAINTS.md`: not needed — no existen y no cambia la arquitectura.
- `AGENTS.md`, `CONTEXT.md`, ADR: not needed — sin cambios de reglas, vocabulario ni decisiones.
- `docs/specs/compartir-vista.md`: update — el contrato de la URL debe recoger que las referencias `movilidad-cartografia/*` se resuelven al leer y no se escriben.
- `docs/specs/catalogo-geojson-municipal.md`: update — nota de una línea que indique que #250 sustituye la agrupación.

## Implementation Plan

1. Reparto puro con tests.
2. Publicación: mover ficheros, regenerar el índice y compararlo con el anterior.
3. Equivalencias y lectura de enlaces, con tests que fallen antes.
4. Actualizar los demás tests y la documentación.
5. Comprobación en navegador y gates.

## Implementation Tasks

- [ ] Guardar una copia del índice actual fuera del repositorio, para comparar.
- [ ] Añadir `REPARTO`, la función de reparto y sus tests, incluidos los errores.
- [ ] Adaptar `catalogo-datos.mjs`, mover los 27 ficheros y ejecutar el script dos veces.
- [ ] Verificar `sha256`, renombrados y objetos no afectados.
- [ ] Añadir `resolverReferencia` y aplicarla en `parsearReferencias` y `leerVista`.
- [ ] Actualizar los tests listados y añadir los de los escenarios 6 a 11.
- [ ] Comprobar en navegador los escenarios 5 a 11.
- [ ] Actualizar documentación, `feature_list.json` y `PROGRESS.md`; ejecutar los gates.

## Verification Plan

- `node scripts/catalogo-datos.mjs`, dos veces (necesita acceso al CKAN).
- Comparación por script del índice anterior y el nuevo: `sha256` de los 27 recursos y objetos no afectados.
- `git diff --cached -M100% --summary` y `git ls-files public/data/catalogo/movilidad-cartografia` (vacío).
- `npm run check`, `npm run build` y `./init.sh`, que no inicia servidores. Los gates Python de `AGENTS.md` deben seguir en verde, aunque no se toque Python.
- Navegador: portada y fichas a 375 y 1280 px; los 27 enlaces antiguos; el enlace del escenario 7 en `visor.html` y `gemelo.html`; consola sin errores propios.
- E2E: el repositorio no tiene comando persistente; cubren Vitest con el índice real y la comprobación en navegador.
- Manual (mantenedor, en la PR): revisar el reparto, en especial Teatros, Museos y Fuentes y jardines, y abrir un enlace antiguo al visor.

## Evidence To Capture

Resumen de las dos ejecuciones, resultado de la comparación de índices, los 27 renombrados, resultado de los 27 enlaces antiguos, capturas de la portada y de las fichas, y salida de los gates.

## Validator Checklist

- [ ] La implementación no amplía el alcance del Issue #250.
- [ ] Escenarios 1 a 12 cumplidos.
- [ ] `source.json` sin cambios y GeoJSON idénticos byte a byte.
- [ ] Un enlace antiguo no muestra avisos y conserva orden y capas ocultas.
- [ ] Ningún enlace generado contiene `movilidad-cartografia`.
- [ ] Las aserciones cambiadas en los tests corresponden al reparto y se indican en la PR.
- [ ] Documentación, `feature_list.json` y `PROGRESS.md` actualizados; gates en verde.

## Puntos abiertos

El Issue no menciona estos dos detalles. No impiden implementar; se indican en la PR.

- **PA-1. Fecha y fuente de `ecoparques-puntos`.** El modelo solo tiene fecha y fuente por conjunto, y `ecoparques` declara 2024-05-15 y su propia página del CKAN. El recurso añadido procede de otra, con fecha 2025-04-01. Por defecto no se tocan los metadatos de `ecoparques` y la descripción del recurso lo aclara: «Localización de los ecoparques como puntos de la cartografía municipal. Procede del conjunto «Recursos cartográficos» del CKAN, actualizado el 01/04/2025.» El enlace «Origen» de cada recurso ya apunta a su fichero.
- **PA-2. Ubicación «Distritos».** `movilidad-cartografia` declaraba «Municipio de Córdoba» y «Distritos». Por defecto solo `distritos-municipales` conserva «Distritos»; el filtro «Ubicación» sigue devolviendo 2 conjuntos, pero ya no incluye los otros 26 recursos.

## Modelo recomendado para la implementación

`sonnet` (`claude-sonnet-5-6`), reasoning effort `medium`: alcance cerrado, con reparto, recuentos y puntos de cambio identificados. Escalar a `opus` (`claude-opus-5-6`) si la restauración de enlaces falla por el orden de carga en `viewer.ts` o si dos vueltas de corrección no bastan.
