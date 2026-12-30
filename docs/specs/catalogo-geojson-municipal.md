# Feature Implementation Spec: Completar en el catálogo los GeoJSON del portal municipal

## Source Feature

- `id`: `catalogo-geojson-municipal`
- `area`: `datos`
- `depends_on`: `recolector-dataset`, `licencia-ckan-municipal` (ambas `accepted`)
- `status`: `in_progress` (al redactar la especificación, 2026-12-29)
- `source`: `feature_list.json`, Issue [#246](https://github.com/sigdeletras/qurtuba-geohub/issues/246) (modo autónomo; alcance aprobado con `status: approved-for-implementation`)
- Nivel: **L1**. Se apoya en los ADR 0001, 0005 y 0009; no los modifica.

> **Sustituido en parte por [#250](https://github.com/sigdeletras/qurtuba-geohub/issues/250).** La agrupación en `movilidad-cartografia` ya no está vigente: ver [`catalogo-conjuntos-tematicos.md`](catalogo-conjuntos-tematicos.md).

> **Resolución B1 (manda sobre cualquier recuento posterior).** `5fedc462` tiene 5 puntos fuera del término. El criterio de coordenadas del Issue dice que un recurso así «se excluye y se indica en la PR». Se excluye: **no se registra, no se publica y no se añade el conjunto `contenedores-papeleras`**. Se publican 29 recursos; el índice queda con **9 conjuntos y 35 recursos** municipales (el registro, con 10 conjuntos y 36 recursos: 35 `local_copy` y 1 `external_reference`). Los recuentos 10/36 del Issue eran una previsión sin esta exclusión. Las aserciones de tests se recalculan sobre el índice resultante; el escenario 8 se cubre solo con un test de geometría nula con datos sintéticos.

> **Sustituido en parte por [#255](https://github.com/sigdeletras/qurtuba-geohub/issues/255).** La exclusión B1 de `contenedores-papeleras` ya no está vigente: se publica sin modificar, con la limitación visible en la ficha; ver [`catalogo-zonas-verdes-contenedores.md`](catalogo-zonas-verdes-contenedores.md).

## Goal

El catálogo y el visor ofrecen 30 recursos GeoJSON municipales más, con ficha, descarga, visualización, licencia CC BY 3.0 y atribución como los 6 actuales. La parte municipal pasa de 4 a 10 conjuntos y de 6 a 36 recursos. Los bytes se copian sin modificar.

## Non-Goals

- Limpiar, corregir, reparar, recortar o reproyectar datos. Un recurso que lo necesite se excluye.
- Crear temas o iconos, cambiar el modelo del índice (`schema_version` 1.0) o asignar temas por recurso.
- Otros formatos (PDF, XLS, CSV, KML…) y fichas de conjuntos sin GeoJSON.
- Cambiar los datasets `dera-*`, `cdau-*` y `espand-*`.
- Cambiar el popup, la tabla, la simbología o la ficha, salvo que un escenario falle.
- Dependencias, ADR, workflows, hooks o servicios nuevos. Sin descargas en el build ni en CI.

## Job Story

Cuando busco datos municipales de Córdoba, quiero encontrar, ver en el mapa y descargar toda la cartografía GeoJSON que publica el Ayuntamiento, para no tener que recorrer el portal recurso a recurso.

## Users And Permissions

- Visitante anónimo: consulta, visualiza y descarga. Sin cuentas ni almacenamiento.
- Mantenedor o agente: ejecuta en local el registro, el recolector y la publicación.

## Contrato de datos

Verificado el 2026-12-29 descargando los 30 recursos: HTTP 200, `FeatureCollection`, longitud/latitud, 2.134.535 bytes en total. El conjunto completo pasa a unos 6,4 MB.

### `movilidad-cartografia` (existe; +24)

- Título «Recursos cartográficos»; descripción que cite movilidad, patrimonio y equipamientos.
- Temas, en este orden: `movilidad-transporte`, `patrimonio-espacios-protegidos`, `equipamientos-servicios`.
- `ambito`, `actualizado` (`2025-04-01`) y color no cambian. Los 3 recursos actuales conservan `id` y posición: hay enlaces `?catalogo=` que los usan.

| `resource_id` | `id` | Nombre visible | Entidades |
|---|---|---|---|
| `86a2162d` | `bicicletas` | Bicicletas | 293 puntos |
| `57c06859` | `bus` | Bus | 100 líneas, 18 puntos |
| `038abeba` | `motos` | Motos | 79 puntos |
| `95e26f42` | `parking` | Parking | 9 puntos |
| `20da85d7` | `puntos-de-recarga` | Puntos de recarga | 22 puntos |
| `b99f8760` | `zonas-pmr` | Zonas reservadas para P.M.R. | 185 puntos |
| `aa93cac8` | `zona-azul` | Zona Azul | 58 líneas, 21 puntos |
| `285717b8` | `banos-arabes` | Baños Árabes | 2 puntos |
| `0a9a7240` | `casas-y-palacios` | Casas y Palacios | 26 puntos |
| `65403dc3` | `esculturas` | Esculturas y conjuntos monumentales | 31 puntos |
| `94205139` | `iglesias-fernandinas` | Iglesias Fernandinas | 12 puntos |
| `1a15fabf` | `monumentos` | Monumentos | 14 puntos |
| `834ea5bd` | `museos` | Museos | 21 puntos |
| `2602d260` | `oficinas-de-atencion` | Oficinas de Atención al Público | 18 puntos |
| `ffc13016` | `dependencias-municipales` | Dependencias Municipales | 26 puntos |
| `d003f447` | `puertas-y-murallas` | Puertas y Murallas | 11 puntos |
| `3e6847d2` | `teatros` | Teatros | 4 puntos |
| `40d57164` | `cpa-mayores` | C.P.A. de mayores | 15 puntos |
| `8ab969b2` | `ecoparques-puntos` | Ecoparques (puntos) | 5 puntos |
| `bd583e7f` | `patios-2023` | Patios (2023) | 62 puntos |
| `720c0b4b` | `fuentes-y-jardines` | Fuentes y Jardines | 24 puntos |
| `97688449` | `colegios` | Colegios | 70 puntos |
| `667f3c4d` | `centros-servicios-sociales` | Centros de Servicios Sociales | 7 puntos |
| `07d9e9a5` | `ayuntamiento` | Ayuntamiento de Córdoba | 1 punto |

El nombre es el del CKAN, como en los 6 actuales, salvo `cpa-mayores` y `ecoparques-puntos`, que usan el del Issue.

### Conjuntos nuevos (un recurso cada uno)

El `id` del conjunto es su nombre en el CKAN. Título y nombre visible del recurso son el título del conjunto en el CKAN, porque los nombres de recurso no sirven como rótulo (`camarastrafico.json`, `AYUNCORDOBA_BIBLIOTECAS_localización`). `ambito`: «Municipio de Córdoba».

| Conjunto | `resource_id` | `id` del recurso | Título | Tema | `actualizado` | Entidades |
|---|---|---|---|---|---|---|
| `red-municipal-de-bibliotecas` | `429fd04d` | `bibliotecas-visualizacion` | Red Municipal de Bibliotecas | `equipamientos-servicios` | 2024-05-15 | 13 puntos |
| `ecopuntos` | `52442fcf` | `ecopuntos-visualizacion` | Ecopuntos | `residuos-economia-circular` | 2024-05-15 | 12 puntos |
| `contenedores-papeleras` | `5fedc462` | `contenedores-papeleras-visualizacion` | Contenedores / papeleras | `residuos-economia-circular` | 2024-01-17 | 5.791: 5.780 puntos, 11 sin geometría |
| `zonas-esparcimiento-canino-zec` | `0a3772ae` | `zec-visualizacion` | Zonas Esparcimiento Canino (ZEC) | `equipamientos-servicios` | 2024-05-14 | 14 puntos |
| `camaras-de-trafico` | `2aaabf00` | `camaras-de-trafico-visualizacion` | Cámaras de tráfico | `movilidad-transporte` | 2024-02-12 | 32 puntos |
| `transporte-taxi` | `9f70b035` | `paradas-de-taxi-visualizacion` | Paradas de taxi | `movilidad-transporte` | 2024-02-01 | 54 puntos |

`actualizado` es la fecha de `metadata_modified` del conjunto en el CKAN; es la convención que cumplen los 4 conjuntos actuales. Los `package_id`, `resource_id` completos y URL se toman de `package_show`, no se reconstruyen a mano.

### Exclusiones

- `eabfb7bd` (`centros-deportivos-municipales`): **se registra** en `source.json` como `external_reference`, con `license.exclusion: "personal_data"`, `exclusion_reason` y los tres permisos en `false`. No aparece en el índice. Comprobado: contiene direcciones de correo que no son institucionales.
- `525834b1`, `067cf16a` y `d7d0569d`: no se registran; el motivo consta aquí y en la PR. `525834b1` es idéntico byte a byte a `cb3e5952`. **`067cf16a` no lo es** respecto a `2aaabf00`, como dice el Issue (6.407 y 10.492 bytes): el JSON es equivalente y solo cambia el espaciado. `d7d0569d` responde HTTP 403.

El registro queda con 11 conjuntos y 37 recursos (36 `local_copy` y 1 `external_reference`); el índice, con 10 y 36.

## Acceptance Scenarios

### Scenario 1: Registro válido
Given `data-pipeline/sources/ayuntamiento-cordoba/source.json` ampliado
When se ejecuta `qurtuba-validate-registry`
Then termina con código 0, y cada uno de los 30 recursos declara `resource_id`, URL, `verified_by_general_terms`, la atribución literal del ADR 0009 y los tres permisos en `true`, dentro de un conjunto con `package_id`; `centros-deportivos-municipales` figura excluido con su motivo.

### Scenario 2: Captura y procedencia
Given el registro válido
When se ejecutan `qurtuba-collect` y `qurtuba-provenance`
Then ambos terminan con código 0, con 36 recursos capturados o sin cambios, 1 referencia externa y 11 documentos de procedencia.

### Scenario 3: Índice
When se ejecuta `node scripts/catalogo-datos.mjs`
Then `public/data/catalogo/index.json` contiene 10 conjuntos y 36 recursos municipales con `bytes`, `sha256`, `entidades`, `geometria` y `bbox`, los recuentos de las tablas y descripción no vacía; cada `sha256` coincide con el del manifiesto del recolector.

### Scenario 4: Recurso excluido
Given un recurso con exclusión en el registro
When se genera el índice
Then no se descarga ni publica, y su conjunto se omite si no le queda ningún recurso. Un recurso no redistribuible **sin** exclusión sigue deteniendo el script.

### Scenario 5: Resto del catálogo intacto
Given el índice anterior
When se regenera
Then los objetos `dera-*`, `cdau-*` y `espand-*` y sus ficheros son idénticos y no se añade ningún tema. Si cambia alguno de los 6 recursos actuales, la PR indica cuál y que procede del origen. (El 2026-12-29 los 6 coincidían con el origen.)

### Scenario 6: Coordenadas
When se comprueban todos los vértices de los 30 recursos
Then están en longitud/latitud y dentro del término municipal; el recurso que no lo cumpla se excluye y se indica en la PR. **Pendiente de B1 para `5fedc462`**; los otros 29 lo cumplen.

### Scenario 7: Visor, geometrías mixtas
When cargo `bus` o `zona-azul` desde «Catálogo» o con `?catalogo=movilidad-cartografia/bus`
Then se dibujan líneas y puntos, la leyenda muestra ambos símbolos, y el popup y la tabla funcionan.

### Scenario 8: Visor, entidades sin geometría
Given `contenedores-papeleras` publicado (B1)
When lo cargo y abro su tabla
Then se dibujan los 5.780 puntos sin error, la tabla lista las 5.791 entidades y «Ir a la entidad» en una sin geometría muestra el aviso existente.

### Scenario 9: Visor, resto de recursos
When cargo cada uno de los demás recursos nuevos
Then aparece en «Capas cargadas» y en el mapa, con encuadre y atribución, sin errores en consola.

### Scenario 10: HTML en atributos
Given recursos con `<br>` (`bicicletas`, `bus`, `zonas-pmr`…) y con `<img>` (`bibliotecas-visualizacion`, `paradas-de-taxi-visualizacion`)
When abro el popup y la tabla
Then se ve texto plano, no hay elementos `img`, `a` ni `script` procedentes de los datos y no se pide ninguna imagen externa.

### Scenario 11: Ficha con 27 recursos en móvil
When abro `catalogo.html?dataset=movilidad-cartografia` a 375 px
Then se listan los 27 recursos con «Visualizar en el visor» y «Descargar GeoJSON», la tabla de recursos sigue disponible con desplazamiento propio, la página no se desborda en horizontal y todo es accesible con teclado.

### Scenario 12: Datos personales
When se revisan los atributos de los 30 recursos antes de publicar
Then no hay correos, nombres de particulares, matrículas ni teléfonos particulares; un recurso dudoso se excluye y se indica en la PR, con el método de revisión.

### Scenario 13: Checksums estables en CI
Given los GeoJSON confirmados en Git y extraídos en un clon limpio
When se ejecuta `src/catalogo.test.ts`
Then `bytes` y `sha256` coinciden para todos los recursos, incluidos los que llegan con CRLF.

## Repository Research

### Files Inspected

- `data-pipeline/src/qurtuba_geohub_data/registry.py`, `licenses.py` — ya admiten exclusiones; exigen `external_reference` y permisos en `false`. `metadata_publication_allowed` debe ser `true` también en el excluido.
- `collector.py` — límites de 20 MB por recurso y 300 s en total, suficientes. Valida JSON y tipo raíz; **no** valida geometrías ni coordenadas.
- `provenance.py` — un documento por conjunto; admite `local_copy` y `external_reference`.
- `scripts/catalogo-datos.mjs`, `scripts/catalogo-dera.mjs` y su test — generación y conservación del índice.
- `src/catalogo-data.ts`, `src/catalogo.ts`, `src/style.css` (`.cat-*`) — ficha, recuentos y estilos móviles.
- `src/viewer-catalog-layers.ts`, `-popup.ts`, `-table.ts`, `-text.ts`, `-symbols.ts`, `-panels.ts` y sus tests.
- `.gitattributes`, `.pre-commit-config.yaml`.

No inspeccionado: el comportamiento en un navegador real.

### Ya resuelto en el código

- **Geometrías mixtas:** `anadirAlMapa` crea subcapas por tipo con filtro `geometry-type`; `leyendaRecurso` y `controlesEstilo` contemplan línea y punto.
- **Sin geometría:** `estadisticas` (script), `limitesGeometria`, `filtrarPorVista`, `datosEtiquetas` e `irA` toleran `null`; `geojson-vt` las omite.
- **HTML:** `textoAtributo` reduce a texto con `DOMParser` y popup y tabla escapan el resultado. El test del popup cubre la envoltura KML, no una cadena HTML directa como la de estos datos.

### Current Gaps

1. **CRLF y checksum.** `.gitattributes` declara `*.geojson text eol=lf`. `cpa-mayores` (184 CRLF) y `zec-visualizacion` (20 CRLF) se normalizarían al confirmarlos: los bytes dejarían de ser los del origen y `catalogo.test.ts` pasaría en local, pero fallaría en CI.
2. **Exclusiones.** `catalogo-datos.mjs` lanza un error ante cualquier recurso que no sea `local_copy` y ante cualquier conjunto sin entrada en `DATASETS`.
3. **Nombres.** `nombreRecurso` solo limpia «Localización» y «(VISUALIZACIÓN)»; falta poder fijar un nombre curado.
4. **Temas.** `patrimonio-espacios-protegidos` y `equipamientos-servicios` no están en `TEMAS`: existen solo porque los conserva `conservarDera` al usarlos DERA. Un tema ausente no se detecta.
5. **Recuento por tema.** Es el primer conjunto con más de un tema. `contarRecursosPorTema` suma todos los recursos del conjunto en cada tema (ver PA-2) y rompe la aserción «la suma por tema es el total».

## Technical Approach

1. **Registro:** añadir los 24 recursos tras los 3 actuales, los 6 conjuntos nuevos tras los 4 actuales y, al final, el excluido. `name` conserva el nombre literal del CKAN.
2. **Script:** extraer a `scripts/catalogo-municipal.mjs` las funciones puras necesarias para probarlas (selección de recursos publicables, nombre visible y comprobación de temas), porque `catalogo-datos.mjs` se ejecuta al importarlo. Añadir en `DATASETS` los metadatos nuevos y el nombre curado opcional. Fallar si un conjunto usa un tema que no está en el índice resultante.
3. **`.gitattributes`:** `public/data/catalogo/*/*.geojson -text`, después de la regla general. Solo alcanza a los originales municipales (`<conjunto>/<recurso>`); DERA, CDAU y ESPAND están un nivel más abajo. Confirmar con `git check-attr text` y `git ls-files --eol`.
4. **Colores:** uno por conjunto nuevo, distinto de los municipales actuales y con contraste mínimo 3:1 sobre blanco.
5. **Descripciones:** una frase por recurso que diga qué localiza, sin afirmar vigencia, cobertura ni exhaustividad.
6. **Código de `src/`:** sin cambios previstos fuera de los tests. Si un escenario del visor o de la ficha falla, corregir solo ese fallo.
7. **Comprobación de coordenadas y datos personales:** script fuera del repositorio; punto en polígono con `public/data/catalogo/dera/dera-limites-administrativos/t13-01-terminomunicipal.geojson`. En los tests del repositorio basta con que cada `bbox` municipal esté dentro de `CORDOBA_BBOX` (`src/geosearch.ts`).

## Expected File Changes

- `data-pipeline/sources/ayuntamiento-cordoba/source.json` — modificar.
- `data-pipeline/tests/test_registry.py` — modificar; recuentos y exclusión del registro municipal.
- `scripts/catalogo-datos.mjs` — modificar. `scripts/catalogo-municipal.mjs` y `scripts/catalogo-municipal.test.ts` — crear.
- `.gitattributes` — modificar.
- `public/data/catalogo/<conjunto>/*.geojson` (30) e `index.json` — generar.
- `src/catalogo.test.ts` — modificar: 10 conjuntos y 36 recursos municipales, 24 y 178 en total; recuentos por tema `[4, 1, 1, 3, 1, 1, 2, 2, 4, 1, 2, 2, 1, 1]`; recursos por tema 51 (movilidad), 41 (patrimonio) y 63 (equipamientos); búsqueda «taxi», filtros de fecha y de residuos, y 27 recursos en la primera ficha. La aserción de la suma pasa a Σ (recursos × temas del conjunto); indicarlo en la PR.
- `src/viewer-catalog-panels.test.ts` — modificar: 24 conjuntos y resultado de «taxi».
- `src/viewer-catalog-layers.test.ts`, `-popup.test.ts`, `-table.test.ts` — modificar: escenarios 7, 8 y 10 con datos reales.
- `feature_list.json`, `PROGRESS.md` — actualizar.

## Visual Design Impact

- UI involved: sí, solo por contenido; se reutilizan ficha, tarjetas, paneles, popup y tabla.
- Design source: `DESIGN.md`. New design artifact required: no.
- Alternativa al mapa: tabla de recursos en la ficha y tabla de atributos en el visor.

## Durable Documentation Impact

- `ARCHITECTURE.md`, `CONSTRAINTS.md`: not needed — no existen y no cambia la arquitectura.
- `AGENTS.md`, `CONTEXT.md`, ADR: not needed — sin cambios de reglas, vocabulario ni decisiones.
- Otros: ninguno, salvo `PROGRESS.md`.

## Implementation Tasks

- [ ] Excluir `5fedc462` (resolución B1).
- [ ] Regla de `.gitattributes`, antes de añadir los GeoJSON.
- [ ] Ampliar `source.json` y sus tests; validar, recolectar y generar procedencia.
- [ ] Revisar coordenadas y datos personales sobre las capturas; aplicar exclusiones.
- [ ] Funciones puras, metadatos y tests del script; generar el índice y comparar con el anterior.
- [ ] Actualizar los tests de `src/` y añadir los de geometría mixta, nula y HTML.
- [ ] Comprobar en navegador el visor y la ficha a 375 y 1280 px.
- [ ] Gates, evidencias, `feature_list.json` y `PROGRESS.md`.

## Verification Plan

- `uv run --directory data-pipeline qurtuba-validate-registry`, `qurtuba-collect` y `qurtuba-provenance`.
- `uv run --directory data-pipeline ruff check src tests`, `ruff format --check src tests`, `mypy src` y `pytest`.
- `npm run check`, `npm run build` y `./init.sh` (no inicia servidores).
- Diff del índice: igualdad de los objetos `dera-*`, `cdau-*` y `espand-*` antes y después.
- Tras el commit, `src/catalogo.test.ts` en un clon limpio del worktree (escenario 13).
- E2E: el repositorio no tiene comando persistente; cubren Vitest con datos reales y la comprobación manual.
- Manual (mantenedor, en la PR): exclusiones, ausencia de datos personales y visor con una capa de puntos, `bus`, `zona-azul` y `contenedores-papeleras`.

## Evidence To Capture

Salida de los tres comandos del pipeline, recuentos y bytes por recurso, vértices fuera del término, método y resultado de la revisión de datos personales, diff del índice, capturas de los escenarios 7, 8, 10 y 11, y resultados de los gates.

## Validator Checklist

- [ ] La implementación no amplía el alcance del Issue #246.
- [ ] Escenarios 1–13 cumplidos y B1 aplicado según la resolución de cabecera.
- [ ] Ningún GeoJSON difiere de los bytes del origen.
- [ ] Las aserciones cambiadas en los tests están justificadas en la PR.
- [ ] `feature_list.json` y `PROGRESS.md` actualizados; gates de `AGENTS.md` en verde.

## Puntos abiertos

- **B1 (resuelto).** `5fedc462` excluido por el criterio de coordenadas del Issue: 5 de 5.780 puntos fuera del término (37 a 247 m; índices 1052, 1174, 2573, 2909 y 5181), con el límite DERA y con el del IGN. Se indica en la PR para que el mantenedor decida si lo recupera en otro Issue.
- **PA-2.** Con tres temas en `movilidad-cartografia`, la tarjeta «Patrimonio» mostrará 41 recursos aunque solo una parte de los 27 sea patrimonio, y al filtrar por ese tema el recuento incluirá Bus o Parking. Es el comportamiento actual del código aplicado a los temas que fija el Issue. Por defecto no se cambia.
- **PA-3.** Los 54 registros de `9f70b035` citan un PDF de `todotaxi.org`, y varios enlazan imágenes alojadas en Google. El ADR 0009 (punto 6) excluye los recursos con derechos de terceros. El Issue aprueba el recurso sin mencionarlo; se señala en la PR para que el mantenedor lo confirme.

## Modelo recomendado para la implementación

`sonnet` (`claude-sonnet-5-6`), reasoning effort `medium`: trabajo acotado, con datos y huecos identificados. Escalar a `opus` (`claude-opus-5-6`) si un recurso falla en el visor por causas no previstas o si el origen cambia respecto a los recuentos de esta especificación.
