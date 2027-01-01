# Feature Implementation Spec: Oferta turística de OPEN RTA por categorías en el catálogo y el visor

## Source Feature

- `id`: `alta-catalogo-openrta`
- `area`: `datos`
- `depends_on`: `alta-catalogo-espand` (`accepted`), `explorar-tema-visor` (`accepted`)
- `status`: `accepted`
- Issue: [#308](https://github.com/sigdeletras/qurtuba-geohub/issues/308), unidad 1 de 2
- Nivel: **L2**, por validar y reproyectar coordenadas de calidad irregular y por posibles datos personales.
- Estado: decisiones de alcance tomadas por el mantenedor el 2027-01-01; aprobada con la PR #311 e implementada en la PR #313. Feature en `accepted` desde el 2027-01-01 tras la validación independiente.

El Issue se divide en dos unidades:

1. **`alta-catalogo-openrta`** (esta spec): captura bajo demanda, validación y alta en el catálogo y el visor.
2. **`captura-programada-openrta`**: ejecución diaria y publicación automática. Requiere un ADR y una spec propios.

## Goal

Publicar en el catálogo, y poder cargar en el visor, la oferta turística registrada en el municipio de Córdoba según OPEN RTA. Habrá un recurso por categoría, solo con registros de coordenadas utilizables y con todos los campos de la fuente. Los comandos deben poder ejecutarse sin intervención, para que la unidad 2 los reutilice.

## Job story

Cuando analizo el turismo en Córdoba, quiero ver por separado las viviendas de uso turístico, los hoteles y el resto de la oferta registrada, para conocer su distribución y su capacidad.

## Decisiones del mantenedor (2027-01-01)

1. Solo se incorporan registros con coordenadas.
2. Un recurso por categoría. Agencias de viajes y sucursales (tipos 6 y 13) forman un único recurso.
3. **Se publican todos los campos de la fuente**, incluidos titular, dirección completa, planta, puerta, referencia catastral y web.
4. **El nombre se muestra en todas las categorías**, también en viviendas.
5. **Se corrigen las coordenadas a las que les falta el separador decimal** (hoy 4) y se marca cada una. Los registros exteriores al término (hoy 7) se excluyen y se informan.
6. Se crea la temática **«Turismo»**.
7. La publicación se detiene con más de un 2 % de coordenadas anómalas, o si una categoría de 50 o más registros pierde más del 20 %.
8. La actualización será diaria y programada (unidad 2).
9. Los valores de la fuente se publican tal como están en el original, incluido un correo electrónico que figura en el campo `url` de un registro. La salvaguarda de contacto se limita a `email`, `phone` y `mobile`.

Las decisiones 3 y 4 se tomaron tras avisar de que los datos pueden identificar a personas físicas y viviendas concretas. La base legal de la republicación no está verificada (ver Riesgos).

## Non-Goals

- Sin tarea programada, workflow, ADR de publicación ni histórico de capturas (unidad 2).
- Sin geocodificar direcciones ni aplicar otra corrección de coordenadas que la del separador decimal.
- Sin consulta a la API desde el navegador.
- Sin cruces con LOD1, CDAU, barrios o Catastro; sin indicadores derivados.
- Sin modificar `t12-21-alojamiento` ni `t12-23-oficinaturismo` de DERA, que cubren parte de la misma realidad.
- Sin dependencias nuevas ni cambios en el contrato de `index.json`.

## Hechos verificados (2027-01-01)

Análisis completo en [`docs/research/openrta-cordoba.md`](../research/openrta-cordoba.md). Datos de origen actualizados el 2026-12-28.

| Recurso propuesto                        | `object_type_id` | Con coordenadas | Publicables |
| ---------------------------------------- | ---------------- | --------------: | ----------: |
| `viviendas-uso-turistico`                | 46               |           3.193 |       3.192 |
| `establecimientos-hoteleros`             | 1                |             116 |         115 |
| `viviendas-turisticas-alojamiento-rural` | 11               |              78 |          75 |
| `apartamentos-turisticos`                | 2                |              69 |          69 |
| `casas-rurales`                          | 4                |              12 |          11 |
| `agencias-viajes`                        | 6, 13            |               3 |           2 |
| `oficinas-turismo`                       | 7                |               2 |           2 |
| `campamentos-turismo`                    | 3                |               1 |           1 |
| `puntos-informacion-turistica`           | 12               |               1 |           1 |
| **Total**                                |                  |       **3.475** |   **3.468** |

- Publicables: dentro del término, una vez corregidos los 4 registros sin separador decimal (3 viviendas de uso turístico y 1 vivienda rural). Los 7 exteriores se descartan.
- Los 4 corregidos quedan dentro del término. Tres están a entre 11 y 16 m de otro registro de la misma vía. `VUT/CO/01716` no tiene ninguno con el que contrastarlo.
- Otros 450 registros de Córdoba no tienen coordenadas. Guías de turismo (369) y restauración (32) quedan sin representar.
- Cada registro con coordenadas tiene 72 campos. `email`, `phone` y `mobile` llegan siempre vacíos o con `-`.
- `holder` tiene valor en 733 registros con coordenadas; 129 podrían ser personas físicas. En 115 viviendas de uso turístico el nombre encaja con un patrón de nombre de persona. Son estimaciones automáticas.
- Prueba de conversión con todos los campos y 7 decimales: 6,1 MB en total. El recurso mayor ocupa 5,6 MB (0,34 MB con gzip).
- Licencia leída en la [ficha oficial](https://www.juntadeandalucia.es/datosabiertos/portal/dataset/openrta): CC BY 4.0. La ficha no indica texto de atribución ni condiciones sobre datos personales. No se ha localizado un aviso legal específico.

## Acceptance Scenarios

### Scenario 1: Captura completa

Given la API disponible
When se ejecuta la captura
Then se guarda fuera de Git la respuesta sin modificar, con URL, fecha de consulta, `lastUpdateData`, bytes y SHA-256. La captura falla si `hits`, `total_hits` y el número de resultados no coinciden, o si `lastUpdateData` cambia entre el inicio y el final.

### Scenario 2: Publicación correcta y reproducible

Given una captura válida
When se ejecuta la publicación dos veces
Then se generan los mismos nueve GeoJSON, con idénticos SHA-256, en EPSG:4326 (lon/lat) y 7 decimales, ordenados por `id`. Cada entidad está dentro del término municipal. En `index.json` solo cambian el dataset `openrta-cordoba` y la temática `turismo`.

### Scenario 3: Correcciones y descartes trazables

Given registros sin coordenadas, sin separador decimal o exteriores al término
When se publica
Then solo se corrigen los que cumplen la regla del separador, con `coordenada_corregida: true` y los valores originales en `coord_x` y `coord_y`. El resto no se publica. El informe lista los corregidos y los descartados por categoría y motivo. Para cada tipo se cumple: recibidos = publicados + descartados.

### Scenario 4: Fidelidad de los atributos

Given una captura válida
When se publica
Then los 72 campos coinciden con el origen en nombre y valor. Un campo nuevo, o un valor en `email`, `phone` o `mobile`, detiene la publicación hasta que el mantenedor decida.

### Scenario 5: Catálogo

When se abre la ficha del dataset `openrta-cordoba`
Then está en la temática «Turismo», muestra licencia, atribución, fuente, fecha de los datos, transformaciones y limitaciones, y permite descargar cada categoría.

### Scenario 6: Visor

When se carga una categoría desde «Catálogo» o con `?catalogo=openrta-cordoba/<recurso>`
Then se comporta como las demás capas: visibilidad, orden, popup, tabla y atribución. Cada categoría tiene un estilo propio.

### Scenario 7: Fallo seguro

Given una respuesta truncada, HTML en lugar de JSON, `srid` distinto de 25830, `id` duplicado o una caída brusca de registros
When se captura o publica
Then el comando termina con código distinto de cero y mensaje accionable, sin cambiar los datos publicados ni el índice.

## Repository Research

Inspeccionado: `territorial/espand.py` y `territorial/cli.py` (en parte), estructura de `collector.py`, `scripts/catalogo-dera.mjs`, `src/catalogo-presentacion.ts`, `src/catalogo.test.ts`, entrada ESPAND de `index.json`, ADR 0001, 0004, 0005 y 0011, y workflows.

No inspeccionado: detalle de `publish.py` y de las descargas de `collector.py`, popup del visor y `src/viewer-catalog-layers.ts`.

- `espand.py` es el patrón más cercano: valida en memoria, escribe de forma atómica y fusiona el índice. No sirve tal cual: lee shapefiles y fija SHA-256 y recuentos, incompatibles con una fuente que cambia a diario.
- `PREFIJOS_CONSERVADOS` debe incluir `openrta-`; si no, regenerar el catálogo municipal eliminaría el dataset.
- Las temáticas de DERA y CDAU se declaran en su `catalogo.json`; `conservarDera` mantiene las usadas por datasets conservados. `merge_index_espand` exige que la temática exista, así que aquí hay que añadirla, como en CDAU.
- `data-pipeline/out/` ya está excluido de Git.

## Technical Approach

### Captura

- Subcomando `capture-openrta`, con `urllib` de la biblioteca estándar. Valorar la reutilización de las descargas de `collector.py` si no obliga a cambiar su comportamiento.
- Consulta `/search` con provincia y municipio `CÓRDOBA` codificados en UTF-8 y `size=10000`. Hoy hay 3.925 registros.
- Tiempo máximo, reintentos acotados y límite de tamaño, con redirecciones solo al mismo host HTTPS.
- Salida en `data-pipeline/out/openrta/`. No se versiona.

### Validación de coordenadas

1. Aceptar números con coma o punto como único separador decimal, o enteros. Otro formato es «mal formada» y se descarta.
2. Exigir `srid = 25830` en todo registro con coordenadas; otro valor detiene la publicación.
3. **Regla del separador:** si el valor solo tiene cifras y más de 6 en `coord_x` o más de 7 en `coord_y`, insertar el punto tras la sexta o la séptima. Se acepta solo si el punto resultante cae dentro del término municipal; si no, se descarta como «mal formada».
4. Comprobar en EPSG:25830 que el punto está dentro del término (`t13-01-terminomunicipal.geojson`, `cod_mun = 14021`); si no, «exterior». Sin tolerancia.
5. Reproyectar con `always_xy`, redondear a 7 decimales y comprobar la ida y vuelta con tolerancia de 0,1 m.

### Salvaguardas para una fuente cambiante

Sustituyen a los recuentos fijos. Los umbrales se declaran en la lista curada:

- Falla si las coordenadas corregidas, mal formadas o exteriores superan el 2 % de los registros con coordenadas (hoy 11, un 0,3 %).
- Falla si un recurso con 50 o más entidades publicadas pierde más del 20 %. Un parámetro explícito permite aceptar la caída tras revisarla.
- Falla si una categoría publicada se queda sin registros. La unidad 2 decidirá su tratamiento automático.
- Un tipo desconocido con coordenadas no se publica y se avisa en el informe.

### Contrato de salida

- Los 72 campos del origen, con sus nombres, tipos y valores, incluidos `-`, las fechas `AAAAMMDD` y `coord_x`/`coord_y` en texto.
- Un campo añadido: `coordenada_corregida` (booleano).
- La lista de campos esperados se declara en la lista curada. `spec_list` es una lista: comprobar cómo la muestran popup y tabla.

### Índice y presentación

- Dataset `openrta-cordoba`, con salida en `public/data/catalogo/openrta/openrta-cordoba/<recurso>.geojson`.
- Temática nueva «Turismo» (`turismo`), con descripción, icono y categoría INSPIRE. Su icono lineal se añade al mapa de iconos de `src/catalogo.ts`, con el mismo estilo que los existentes. La categoría INSPIRE se contrasta con la lista oficial, no se inventa.
- `actualizado`: fecha UTC de `lastUpdateData`. La fecha de consulta figura en `transformaciones`.
- Atribución propuesta: «Fuente: OPEN RTA, Registro de Turismo de Andalucía. Junta de Andalucía».
- Limitaciones en las descripciones: la inscripción no demuestra actividad; la exactitud de la posición no está evaluada; varios registros comparten punto; algunas coordenadas se han corregido; hay registros sin coordenadas que no se muestran.
- Nueve estilos y la lista de principales de la temática en `src/catalogo-presentacion.ts`, según la regla de asignación de `DESIGN.md`. Principales: viviendas de uso turístico y establecimientos hoteleros.

## Expected File Changes

- `data-pipeline/src/qurtuba_geohub_data/territorial/openrta.py` (crear) y `cli.py` (modificar): `capture-openrta` y `publish-openrta`.
- `data-pipeline/sources/openrta/catalogo.json`: metadatos, temática, categorías, campos y umbrales (crear).
- `data-pipeline/tests/test_openrta.py` (crear), con datos sintéticos.
- `scripts/catalogo-dera.mjs`, su test y los comentarios de `scripts/catalogo-datos.mjs` (modificar).
- `src/catalogo-presentacion.ts`, `src/catalogo.test.ts` y el mapa de iconos de `src/catalogo.ts` (modificar).
- `public/data/catalogo/openrta/**` e `index.json` (generar).

## Visual Design Impact

Sin componentes nuevos. Se añaden una temática con su icono y nueve estilos: las categorías deben distinguirse por forma además de por color. Revisar la cuadrícula de temáticas con 15 elementos. La tabla existente es la alternativa textual al mapa.

## Durable Documentation Impact

- `resources.md`: pasar OPEN RTA a «Integrado» con su alcance (**update**).
- `docs/research/openrta-cordoba.md`: añadir la licencia verificada y las decisiones (**update**).
- `feature_list.json` y `PROGRESS.md`: evidencias (**update**).
- ADR: **not needed** en esta unidad; aplica los ADR 0001, 0005, 0007 y 0011. La unidad 2 sí lo requiere.
- `AGENTS.md`, `CONTEXT.md`, `DESIGN.md`: **not needed**, sin cambio de reglas ni vocabulario.
- `ARCHITECTURE.md`, `CONSTRAINTS.md`: no existen.

## Implementation Plan y Tasks

1. [ ] Ejecutar `./init.sh` y crear la rama.
2. [ ] Lista curada y tests sintéticos de coordenadas, correcciones, campos, descartes y fallos. Sin datos reales en los fixtures.
3. [ ] `capture-openrta`, con la red simulada en los tests.
4. [ ] `publish-openrta`, informe y fusión del índice.
5. [ ] Temática «Turismo» e icono.
6. [ ] Conservar `openrta-`, añadir estilos y actualizar los tests del catálogo.
7. [ ] Captura y publicación reales; comprobación independiente.
8. [ ] Revisar catálogo y visor; actualizar documentación y evidencias.

## Verification Plan

- Python: `ruff check`, `ruff format --check`, `mypy src` y `pytest`, con los comandos de `AGENTS.md`.
- Frontend: `npm run check` y `npm run build`. Después, `./init.sh`.
- Script independiente, sin importar `openrta.py`: recuentos por tipo, punto en polígono, diferencia de posición máxima, correcciones, igualdad de los 72 campos y resto del índice sin cambios.
- Visor a 375 y 1280 px: carga, popup, tabla y teclado en las nueve capas; tiempo de carga de viviendas.
- Sin E2E nuevo: no cambia ningún flujo de interfaz.

## Evidence To Capture

Fecha y SHA-256 de la captura, recuentos por categoría y motivo, bytes y SHA-256 por recurso, error máximo de reproyección, lista de correcciones, resultado de los gates y capturas del visor. Los recuentos pueden diferir de los de esta spec si la fuente ha cambiado: se explica la diferencia.

## Validator Checklist

Validación independiente obligatoria con `feature-validator`, en otra sesión:

- [ ] Los siete escenarios se cumplen con una captura real.
- [ ] Ningún registro publicado está fuera del término; solo se ha corregido el separador decimal y cada caso está marcado.
- [ ] Los descartes cuadran por tipo.
- [ ] Los atributos publicados coinciden con la captura y los fixtures no contienen datos reales.
- [ ] Las salvaguardas fallan sin modificar los datos publicados.
- [ ] No se ha añadido ninguna automatización ni dependencia.

## Riesgos

- **Datos personales:** se publican nombres, titulares y direcciones con planta y puerta que pueden identificar a personas físicas. El mantenedor asume este riesgo el 2027-01-01. La fuente ya los publica con CC BY 4.0, pero esa licencia no acredita por sí sola una base legal para republicarlos. Se recomienda verificarla antes de publicar.
- **Bajas y rectificaciones:** si la fuente retira un registro, seguirá en Qurtuba hasta la siguiente publicación y en el historial de Git de forma permanente. La unidad 2 debe tenerlo en cuenta.
- **Corrección de coordenadas:** la regla es una inferencia por magnitud, no un dato confirmado por la fuente.
- **Exactitud posicional:** no está evaluada. Los 3.475 registros ocupan 2.172 puntos; no deben usarse para medir ni para asignar edificio.
- **Solape con DERA:** `t12-21-alojamiento` tiene 109 entidades de otra fecha. Las descripciones deben evitar que se sumen ambos recursos.
- **Cambios en la API:** la versión declarada es 0.0.1. Un cambio de estructura debe provocar un fallo, no una publicación parcial.
- **Vigencia:** hasta la unidad 2, los datos solo se actualizan al ejecutar los comandos.

## Cuestiones para la unidad 2

No bloquean esta unidad. El ruleset `proteger-master` exige PR y el check `quality`, así que la tarea diaria no puede escribir en `master`. El ADR debe elegir entre:

- **Generar los datos en el despliegue**, sin versionarlos a diario. Es automático y no aumenta el historial, pero los datos publicados dejan de coincidir con Git y hay que conservar la última captura válida.
- **Abrir una PR por cada cambio.** Mantiene la revisión humana, pero deja de ser automático y puede añadir unos 6 MB de datos sin comprimir por actualización, además de fijar datos personales en el historial.

## Preguntas abiertas

Ninguna que bloquee la implementación. La base legal de la republicación sigue sin verificar y corresponde al mantenedor.

## Modelo recomendado para la implementación

`sonnet` (`claude-sonnet-5-6`), reasoning effort `medium`: el trabajo sigue un patrón existente y las reglas están cerradas. Escalar a `opus` (`claude-opus-5-6`) con effort `high` si los descartes no cuadran, aparece un error de CRS, cambia la estructura de la API o la regla del separador produce casos dudosos.
