# OPEN RTA: estructura real de los datos de Córdoba

Análisis de la API de OPEN RTA (Registro de Turismo de Andalucía) para el municipio de Córdoba. Consulta realizada el **2027-01-01**; la API declaraba como última actualización de los datos el **2026-12-28**.

Este documento describe la fuente. No aprueba su integración ni la da de alta en el pipeline. La ficha del recurso está en [`resources.md`](../../resources.md).

## Resumen

- Córdoba tiene **3.925 registros**, de los que **3.475 (88,5 %) tienen coordenadas**.
- **Criterio de incorporación:** solo se incorporarán registros con coordenadas. Quedan fuera 450.
- De los 3.475, **3.464 caen dentro del término municipal**. Los otros 11 tienen coordenadas mal formadas (4) o exteriores (7).
- El 92 % de los registros con coordenadas son viviendas de uso turístico.
- El criterio excluye por completo a los guías de turismo y la restauración: ninguno tiene coordenadas.
- Hay datos potencialmente personales (`holder`, `name`, dirección completa) que deben resolverse antes de publicar.

## Acceso

Base: `https://datos.juntadeandalucia.es/api/v0/openrta`

| Operación                | Uso                            | Observado                                   |
| ------------------------ | ------------------------------ | ------------------------------------------- |
| `/search`                | Búsqueda con filtros           | Respuesta municipal en segundos             |
| `/all?format=json`       | Descarga completa de Andalucía | 184.563 registros, 341 MB, unos 150 s       |
| `/count`                 | Recuento total                 | 184.563, coincide con la descarga           |
| `/search/lastUpdateData` | Fecha de actualización         | `2026-12-28T19:17:54.000Z`                  |
| `/option-values/*`       | Valores admitidos en filtros   | No consultado; los valores están en OpenAPI |

Consulta municipal comprobada:

```text
/search?id=-&object_type=-&category=-&group=-&modality=-&province=C%C3%93RDOBA&municipality=C%C3%93RDOBA&order_by=id&mode=ASC&size=5000
```

- Todos los filtros son obligatorios; `-` significa «sin filtro».
- El municipio es `CÓRDOBA`, con tilde y codificado en UTF-8. Otro valor devuelve HTTP 422.
- **Sin `size` suficiente la respuesta se trunca a 1.000 registros.** Hay que comprobar que `hits` es igual a `total_hits`.
- La respuesta JSON contiene `hits`, `total_hits`, `schema` y `results`. `/all` devuelve directamente una lista.
- La consulta filtrada y la descarga completa dan el mismo recuento para Córdoba: 3.925.

## Registros por tipo

| `object_type_id` | `objects_type_id`                                       |     Total | Con coordenadas | Dentro del término |
| ---------------: | ------------------------------------------------------- | --------: | --------------: | -----------------: |
|               46 | Vivienda de uso turístico                               |     3.213 |           3.193 |              3.189 |
|                1 | Establecimiento Hotelero                                |       116 |             116 |                115 |
|               11 | Vivienda turística de alojamiento rural                 |        82 |              78 |                 74 |
|                2 | Apartamento turístico                                   |        70 |              69 |                 69 |
|                4 | Casa rural                                              |        13 |              12 |                 11 |
|                7 | Oficina de turismo                                      |         2 |               2 |                  2 |
|                6 | Agencia de viajes                                       |         7 |               2 |                  1 |
|               13 | Agencias de viajes. Sucursal                            |         7 |               1 |                  1 |
|                3 | Campamento de turismo                                   |         1 |               1 |                  1 |
|               12 | Punto de información turística                          |         1 |               1 |                  1 |
|                9 | Guía de turismo                                         |       369 |               0 |                  0 |
|               15 | REST. Restauración y catering turístico                 |        32 |               0 |                  0 |
|               20 | Organización de congresos, convenciones u otros eventos |         8 |               0 |                  0 |
|               22 | AIAT. Actividades de intermediación                     |         2 |               0 |                  0 |
|               21 | AIAT. Actividades deportivas                            |         1 |               0 |                  0 |
|               24 | AIAT. Lengua castellana para personas extranjeras       |         1 |               0 |                  0 |
|                  | **Total**                                               | **3.925** |       **3.475** |          **3.464** |

Las agencias de viajes con coordenadas son 3 de 14: no representan al sector.

## Identificación

- `id`: entero, único en los 3.925 registros.
- `registration_code`: código de inscripción, también único. Casi siempre `PREFIJO/CO/NÚMERO`, por ejemplo `H/CO/00305`.
- Prefijos con coordenadas: `VUT` (vivienda de uso turístico), `H` (hotelero), `VTAR` (vivienda rural), `A` (apartamento), `CR` (casa rural), `OT` (oficina), `PIT` (punto de información), `CM` (campamento), `AV` (sucursal de agencia). Las dos agencias de viajes usan otro formato, como `C.I.AN-148288-2`.
- La estabilidad de ambos identificadores entre actualizaciones no está comprobada.

## Coordenadas

- Campos `coord_x` y `coord_y`, en **texto**, no numéricos.
- CRS declarado en cada registro: `srid` = `25830` (ETRS89 / UTM 30N). Vale para los 3.475; en el resto es nulo.
- `coord_x` es el este y `coord_y` el norte.
- **Separador decimal mixto en `coord_x`:** coma en 3.229 registros, punto en 212 y ninguno en 34. Hay que normalizarlo.
- No hay campo que indique el método de geocodificación ni la precisión. El número de decimales no equivale a exactitud.
- Los 3.475 registros ocupan 2.172 puntos distintos. En 604 puntos hay más de un registro, y en 376 de ellos las direcciones difieren en vía o número. Parte puede deberse a variantes de escritura; la causa no está comprobada.

### Registros con coordenadas no utilizables directamente

Contraste con el término municipal publicado en el catálogo (DERA, `t13-01-terminomunicipal.geojson`), transformado a EPSG:25830.

| Código            | `coord_x`          | `coord_y`    | Problema                        |
| ----------------- | ------------------ | ------------ | ------------------------------- |
| `VUT/CO/00838`    | 343317.6287        | 4194096524   | Norte sin separador decimal     |
| `VTAR/CO/00260`   | 338059.03750000003 | 4204063582   | Norte sin separador decimal     |
| `VUT/CO/00869`    | 343383879          | 4192596.1482 | Este sin separador decimal      |
| `VUT/CO/01716`    | 344308454          | 4194301.6967 | Este sin separador decimal      |
| `H/CO/00719`      | 428041.213         | 4172004.105  | Fuera, a 49,8 km                |
| `VTAR/CO/00439`   | 389328,65          | 4215497,69   | Fuera, a 25,7 km                |
| `CR/CO/00496`     | 348653.73          | 4145724.59   | Fuera, a 24,9 km                |
| `VTAR/CO/00924`   | 314167,86          | 4190038,47   | Fuera, a 12,5 km                |
| `C.I.AN-148288-2` | 329147,64          | 4170826,22   | Fuera, a 6,0 km                 |
| `VUT/CO/04797`    | 347757,96          | 4170517,82   | Fuera, a 3,7 km                 |
| `VTAR/CO/00710`   | 342753,96          | 4210003,91   | Fuera, a 0,3 km (Cerro Muriano) |

La pérdida del separador en los cuatro primeros es una interpretación por su magnitud. No deben corregirse en silencio.

## Campos

Cada registro tiene 72 campos. Uno de los 3.925 incluye además 20 campos `guide_*`. La tabla recoge los útiles y su cobertura sobre los 3.475 registros con coordenadas, contando como vacíos `null`, `-` y `No disponible`.

| Campo                                  | Tipo           |                     Con valor | Contenido                                           |
| -------------------------------------- | -------------- | ----------------------------: | --------------------------------------------------- |
| `id`                                   | entero         |                         3.475 | Identificador interno                               |
| `registration_code`                    | texto          |                         3.475 | Código de inscripción                               |
| `object_type_id`                       | entero         |                         3.475 | Código del tipo                                     |
| `objects_type_id`                      | texto          |                         3.475 | **Nombre** del tipo, pese al sufijo `_id`           |
| `name`                                 | texto          |                         3.471 | Nombre comercial o del registro                     |
| `group` / `group_id`                   | texto / entero |                         3.382 | Completa, Por habitaciones, Hotel, Hostal, Pensión… |
| `categories` / `category_id`           | texto / entero |                           198 | Estrellas, llaves, Básica, Única…                   |
| `modalities` / `modality_id`           | texto / entero |                           196 | Ciudad, Rural, Carretera…                           |
| `tot_gen_places`                       | entero         |                         3.469 | Plazas                                              |
| `tot_gen_ua`                           | entero         |                         3.469 | Unidades de alojamiento; significado por confirmar  |
| `activity_start_date`                  | texto          |                         3.475 | Inicio de actividad, `AAAAMMDD`                     |
| `registration_date`                    | texto          |                         3.475 | Inscripción, `AAAAMMDD`                             |
| `establishment_address`                | texto          |                         3.475 | Dirección completa                                  |
| `road_name`, `km_num`, `floor`, `door` | texto          | 3.475 / 3.299 / 2.496 / 2.501 | Dirección desglosada                                |
| `postal_code`                          | texto          |                         3.475 | Código postal                                       |
| `locality`                             | texto          |                         2.216 | Localidad                                           |
| `catastral_ref`                        | texto          |                         3.373 | Referencia catastral; 3.363 tienen 20 caracteres    |
| `holder`                               | texto          |                           733 | Titular                                             |
| `url`                                  | texto          |                            13 | Web; algún valor es un correo electrónico           |

Sin ningún valor en los registros con coordenadas: `email`, `phone`, `mobile`, `description`, `languages`, `active_tourism_activities`, `np_fixed_installations`, `surface_fixed_installations` y `total_camp_sites`.

Otras trampas de formato: `rtadseg_presentation_date` usa `DD/MM/AAAA HH:MM`, distinto del resto de fechas, y `tourism_office_ownership` contiene el texto literal `null`.

### Plazas declaradas

Sumas de `tot_gen_places` en registros con coordenadas, incluidos los 11 anómalos.

| Tipo                                    | Registros | Plazas |
| --------------------------------------- | --------: | -----: |
| Vivienda de uso turístico               |     3.193 | 16.487 |
| Establecimiento Hotelero                |       116 |  8.371 |
| Apartamento turístico                   |        69 |  1.830 |
| Vivienda turística de alojamiento rural |        78 |    629 |
| Campamento de turismo                   |         1 |    280 |
| Casa rural                              |        12 |    134 |

Son inscripciones en el registro: no demuestran que el alojamiento esté en activo.

## Protección de datos

- `holder` tiene valor en 733 registros. Una revisión automática por forma societaria deja 129 que podrían ser personas físicas; es una estimación, no un recuento exacto.
- `name` puede contener nombres de personas.
- La dirección con planta y puerta y la referencia catastral de 20 caracteres identifican viviendas concretas.

Propuesta: no publicar `holder`, `url`, planta, puerta ni referencia catastral completa, y revisar `name`. La decisión corresponde al mantenedor.

## Reglas propuestas para una futura integración

1. Consultar `/search` con el filtro municipal y fallar si `hits` difiere de `total_hits`.
2. Descartar los registros sin `coord_x` o `coord_y` e informar de cuántos son, por tipo.
3. Normalizar el separador decimal y validar que `srid` es `25830`.
4. Separar los registros mal formados o exteriores al término, con listado de incidencias y sin corregirlos automáticamente.
5. Conservar `id` y `registration_code` para la trazabilidad.
6. Indicar en la ficha del catálogo que faltan los registros sin coordenadas y que guías y restauración no están representados.
7. **Incorporar los recursos por categoría** (criterio del mantenedor): un recurso independiente por cada tipo (`object_type_id`) que tenga registros utilizables, no un único fichero con todos. Por definir en la especificación si las categorías con uno a tres registros se agrupan.

## Actualización de los datos

La API no avisa de los cambios. Mantener los datos al día exige volver a consultarla. El portal declara frecuencia diaria, pero en la consulta del 2027-01-01 la última actualización tenía cuatro días.

| Opción                              | Actualidad                  | Inconvenientes                                                                                                           |
| ----------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Captura manual                      | La de la última captura     | Depende de que alguien la ejecute                                                                                        |
| **Captura programada (propuesta)**  | Según la frecuencia elegida | Requiere una tarea programada, que hoy no existe en el repositorio                                                       |
| Consulta directa desde el navegador | La de la API en cada visita | Depende de su disponibilidad, descarga todos los campos (incluidos titulares y direcciones) y omite la validación previa |

La captura programada puede consultar `/search/lastUpdateData` y descargar solo si la fecha ha cambiado. Si falla la descarga o la validación, debe conservarse la última versión correcta. Cada recurso debe mostrar la fecha de los datos.

Encaja con la arquitectura estática del ADR 0001 (tareas programadas que publican ficheros) y con el registro de procedencia del ADR 0005. La API responde con `Access-Control-Allow-Origin: *`, por lo que la consulta directa parece posible, aunque no se ha probado desde un navegador. La frecuencia y el modo de publicación están sin decidir.

Al afectar a coordenadas y a datos potencialmente personales, la integración debe clasificarse como L2, con Issue y especificación propios.

## Licencia y decisiones

Licencia leída en la [ficha oficial](https://www.juntadeandalucia.es/datosabiertos/portal/dataset/openrta) el 2027-01-01: CC BY 4.0. La ficha no indica texto de atribución ni condiciones sobre datos personales, y no se ha localizado un aviso legal específico.

El mantenedor decidió el 2027-01-01, y así lo recoge la [especificación](../specs/alta-catalogo-openrta.md), publicar todos los campos y el nombre en todas las categorías, un recurso por categoría (agencias y sucursales juntas), corregir las coordenadas sin separador decimal marcándolas, excluir las exteriores y crear la temática «Turismo». Estas decisiones sustituyen a las propuestas anteriores de este documento sobre campos personales y registros anómalos.

## Pendiente

- Verificar la base legal de la republicación de los datos que pueden identificar a personas físicas.
- Evaluar la exactitud posicional, por ejemplo contra portales de CDAU o parcelas catastrales.
- Comprobar la estabilidad de identificadores y cómo se reflejan las bajas, comparando dos capturas.
