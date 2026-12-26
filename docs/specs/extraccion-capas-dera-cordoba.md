# Especificación: extracción territorial de capas DERA para Córdoba

Estado: aprobada por el mantenedor el 2026-12-18 (nivel L2), con los umbrales fijados por el spike de solo lectura de esa fecha (§16). Implementada (§17); validada por un subagente con `feature-validator` el 2026-12-21 (accept, sin hallazgos bloqueantes); aceptada por el mantenedor el 2026-12-26.
Fecha: 2026-12-18.
Feature: `extraccion-capas-dera-cordoba`.
Issue: #174.
Relacionado con: ADR 0001, ADR 0005, ADR 0009, ADR 0011 (aceptado el 2026-12-18), `docs/specs/catalogo-integracion-hibrida-municipal.md` y `docs/specs/licencia-ckan-municipal.md`.

## 1. Objetivo

Obtener, mediante un script local reproducible, las entidades de las capas vectoriales de DERA que intersectan el término municipal de Córdoba, recortadas a ese término, con validaciones, manifiesto de capas y un informe de ejecución. El motor y el manifiesto se diseñan para reutilizarse con otras fuentes de cobertura mayor que el término.

Esta unidad **no** da de alta las capas en el catálogo ni en el visor (unidad 2, §11).

## 2. Alcance

### Incluido

- Los 13 paquetes GeoPackage de DERA descargados en local: relieve (1), infraestructura geográfica (2), hidrografía (3), medio físico (4), medio marino (5), usos del suelo (6), sistema urbano (7), tejido económico productivo (8), transportes y comunicaciones (9), infraestructuras energéticas y medioambientales (10), patrimonio (11), servicios (12) y límites administrativos (13).
- Las capas vectoriales de esos paquetes: **228** (229 del inventario menos `T07_04_Manzana`).
- Manifiesto de capas con descripciones, estado de licencia y decisión de inclusión.
- Informe de ejecución y validaciones.

### Excluido

- Rasters (MDT, orografía, satélite, fondos). No figuran en los GeoPackage; sus descripciones se ignoran.
- `T07_04_Manzana` (256.097 entidades; origen Catastro), por decisión del mantenedor.
- Capas de contexto 14 y 15 (mundo y Europa), sin GeoPackage en los paquetes descargados.
- El paquete de toponimia maquetada (shapefile y PDF): formato distinto. Queda fuera de la primera versión.
- 25 capas de límites administrativos del paquete 13, por decisión del mantenedor del 2026-12-21: `T13_01_Provincia`, `T13_03` a `T13_13` (juntas electorales, demarcaciones, distritos y comarcas), `T13_17`, `T13_19`, `T13_21`, `T13_22`, `T13_23`, `T13_33`, `T13_34`, `T13_35_LimiteAdministrativo`, `T13_38_DCalidad_DOrigen`, `T13_38_DCalidad_DOrigenProtegida`, `T13_39`, `T13_40` y `T13_41`. Permanecen en el manifiesto con `inclusion: excluded` y su motivo, pero no se extraen ni se cargan.
- Alta en el catálogo y el visor, publicación de derivados y formato de distribución (unidad 2).
- Cualquier servidor, base de datos o dependencia nueva.

## 3. Entradas

- Directorio local de los ZIP de DERA, indicado por parámetro. No forma parte del repositorio ni se versiona.
- Los GeoPackage se leen dentro del ZIP (`/vsizip/`) sin modificar los ficheros originales.
- Fichero de descripciones por capa (`capas_dera.md`), con un párrafo por capa en el formato `NN_NN_Nombre. texto`. Algunas descripciones ocupan varias líneas.

Hallazgos del inventario (solo lectura, 2026-12-18):

- Las 229 capas vectoriales están en EPSG:25830.
- 228 de 229 capas tienen descripción. `13_31_DemarcacionZBSS` figura como `13_31_DemarcacionZBS` en el texto; la correspondencia se registra en el manifiesto como corrección explícita.
- 37 descripciones corresponden a rasters y capas de contexto sin GeoPackage.

## 4. Territorio de referencia

- Se obtiene de `T13_01_TerminoMunicipal`, entidad con `cod_mun = '14021'` (texto de 5 dígitos: provincia y municipio).
- Comprobaciones previas, con parada si fallan: existe exactamente una entidad con ese código; la geometría es válida; su área está entre 1.250 y 1.260 km² (observado: 1.253,41 km²); su CRS es EPSG:25830.
- La capa de términos usa los recintos municipales de diciembre de 2024. Se registra la capa, su SHA-256 y su fecha.
- Se guarda como `territorio/cordoba` en el directorio de trabajo. No se versiona.

## 5. Selección y recorte

### 5.1 Regla única

Para **todas** las capas:

1. Se leen los candidatos con la máscara del territorio (prefiltro por envolvente).
2. Se conservan las entidades que **intersectan** el término (predicado exacto). Intersectar exige una intersección con interior no vacío: los contactos solo en el borde (por ejemplo, polígonos vecinos que comparten el límite) no cuentan y se descartan como degenerados.
3. Se **recortan** al término.

Los atributos de código o nombre de municipio no determinan la selección; se usan como **comprobación cruzada** (§5.3). Se elige la regla espacial única porque el recorte es espacial, la geometría es la referencia autoritativa y 115 capas carecen de campo de municipio.

### 5.2 Recorte por tipo de geometría

- **Puntos:** no se modifican. Entran si caen dentro o sobre el borde.
- **Líneas:** se recortan; se conservan solo las partes de tipo línea. Un recorte que degenere en punto se descarta y se cuenta.
- **Polígonos:** se recortan; se conservan solo las partes de tipo polígono. Un recorte que degenere en línea o punto se descarta y se cuenta.
- El resultado se normaliza al tipo multi-geometría de la capa original, se aplica `make_valid` si procede y se descartan geometrías vacías.
- **Astillas:** solo se evalúan las piezas de entidades que cruzan el límite. Una pieza poligonal con **anchura media inferior a 1 m** (2 × área / perímetro) y una pieza lineal con **longitud inferior a 1 m** se descartan, se cuentan y se listan por identificador en el informe. Los umbrales son configurables; los valores se fundamentan en el spike (§16). Se usa la anchura y no el área porque el ruido de borde ocupa de 0,01 a ~500 m², pero siempre en franjas estrechas.
- Las entidades completamente contenidas no se alteran.

### 5.3 Comprobación cruzada con atributos

Cuando la capa tiene campos de municipio:

- Código: `cod_mun`, `codigo_ine`, o `codine_1` y `codine_2` en `T13_35_LimiteAdministrativo`. Formato `'14021'`.
- Nombre: `nombre`, `municipio` o `municipios`. La comparación se hace por igualdad exacta tras normalizar mayúsculas, tildes y espacios, nunca por subcadena. `municipios` es una lista separada por comas y se divide. Un campo `provincia` no sirve como criterio.
- Se informa de dos discrepancias: entidades con atributo de Córdoba que no intersectan, y entidades que intersectan con otro municipio declarado. Esperadas en los bordes; se revisan si superan un umbral configurable.
- Las entidades con el código de Córdoba que no intersectan **no se descartan en silencio**: se listan en el informe.

### 5.4 Marca y trazabilidad

- Cada entidad de salida lleva `dera_recortada` (booleano: la geometría fue modificada).
- Se conservan todos los atributos originales, incluido el identificador de origen (`id_dera` u otro disponible).
- Los campos de medida heredados (longitud, superficie o similares) **no se recalculan** y miden la entidad original. El informe los lista por capa. Recalcularlos requeriría una transformación explícita y una decisión posterior.

### 5.5 Capas de cobertura trivial o regional

- Si el recorte de una capa cubre al menos el 99 % del término (por ejemplo la capa de provincias o el contorno de Andalucía), el informe la marca «cubre todo el término» para decisión humana.
- Capas sin entidades dentro del término (por ejemplo las marinas) se registran con 0 entidades y no generan salida.
- La decisión de incluir o excluir cada capa vive en el manifiesto, con motivo.

## 6. Salidas

- GeoPackage por paquete de origen, con los mismos nombres de capa y EPSG:25830, en el directorio de salida (por defecto `data-pipeline/out/dera/`, ignorado por Git).
- `informe.json` y un resumen en Markdown, por ejecución.
- El original no se modifica. Los intermedios son copias de trabajo.
- Las ejecuciones con las mismas entradas y parámetros producen el mismo contenido (se compara el SHA-256 del contenido normalizado).
- Un fallo no sustituye la última salida válida (ADR 0005).

## 7. Manifiesto de fuente

Fichero declarativo en `data-pipeline/sources/dera/` con:

- **Fuente:** identificador, productor, URLs, fecha de descarga, fecha de actualización de DERA indicada por la fuente (2026-06-18) y hash de cada ZIP.
- **Territorio:** nombre, código INE, capa y campo de origen.
- **Licencia:** CC-BY-4.0, evidencia (aviso legal del IECA), fecha de comprobación, atribución y condiciones.
- **Capas**, una por cada una de las 228: nombre en el GeoPackage, título, descripción literal de `capas_dera.md`, método de comprobación cruzada, estado de licencia, decisión de inclusión, motivo y notas.

El manifiesto se genera a partir de `capas_dera.md` y se revisa antes de ejecutar.

## 8. Licencia

Base: ADR 0011 y ADR 0009 (precedente).

| Elemento | Valor |
|---|---|
| Licencia general | Creative Commons Reconocimiento 4.0 (`CC-BY-4.0`) |
| Evidencia | <https://www.juntadeandalucia.es/institutodeestadisticaycartografia/dega/aviso-legal> |
| Fecha de comprobación | 2026-12-18 |
| Atribución | Fuente: Instituto de Estadística y Cartografía de Andalucía |
| Condiciones | Citar la fuente; mantener la fecha de última actualización cuando la fuente la indique; no alterar ni desnaturalizar el sentido de la información; no sugerir que el IECA participa, patrocina o apoya la reutilización; el IECA no responde del uso |

Riesgos documentados:

- El aviso legal nombra DERA entre los productos con aviso específico y no se ha localizado uno. El mantenedor acepta aplicar la licencia general (decisión del 2026-12-18).
- El documento «Información básica de los datos» de DERA no se pudo leer; podría contener condiciones adicionales.
- El IECA puede modificar sus condiciones sin previo aviso: la fecha de comprobación queda registrada.

Estado por capa en el manifiesto:

- **Licencia general verificada:** capas cuya fuente es el IECA u organismos públicos sin condición adicional declarada.
- **Incluidas con atribución adicional a OpenStreetMap:** `01_01_Cumbre`, `01_02_PuertoMontana`, `07_06_ZonaVerde`, `09_23_CarrilBici` y `12_14_GranComercio` integran datos de OSM según su descripción en DERA. Decisión del mantenedor del 2026-12-18: **se incluyen** y se nombra el origen **con la misma denominación que usa DERA** en la descripción de cada capa («Open Street Map (OSM)» u «OpenStreetMap»), además de la atribución general al IECA. El manifiesto guarda la frase de origen literal de DERA por capa (`source_note`) y la ficha la muestra. Estado de licencia `general_terms_with_third_party_notice`.
  - **Riesgo asumido:** OSM se publica bajo ODbL, que exige atribución a los colaboradores de OpenStreetMap, indicar la licencia y mantener en condiciones análogas las bases de datos derivadas. Nombrar el origen como lo hace DERA no equivale necesariamente a cumplir la ODbL. No se ha verificado qué condiciones aplica el IECA a su integración. Se documenta como riesgo del mantenedor y puede revisarse (por ejemplo añadiendo «© colaboradores de OpenStreetMap» y enlace a la ODbL, o excluyendo las capas).
- **Revisar:** capas que citan OSM o Google Maps solo como fuente de validación del inventario (`08_03`, `09_29`, `10_27`, `12_01`, `12_02`, `12_03`, `12_05`, `12_06`, `12_07`, `12_11`, `12_18`, `12_32`, `12_33`). No bloquean; se anotan.
- **Aviso de calidad:** `13_34_DistritoHidrografico` indica «Esta información no tiene validez legal»; debe mostrarse en la ficha. La capa quedó excluida el 2026-12-21 (§2) y el aviso solo aplicaría si se reincorpora.
- **Fuente de terceros con condiciones propias:** otras capas procedentes de organismos estatales o de REDIAM sin licencia declarada. Se anotan para revisión; la política general se aplica según la decisión del mantenedor.

Compatibilidad del recorte con la condición «no alterar el sentido»: el recorte es una transformación documentada, marcada por entidad y trazable al original.

## 9. Validaciones

Bloquean la publicación y se recogen en el informe:

- CRS definido en cada capa y coincidente con EPSG:25830.
- Territorio válido y dentro de los límites de §4.
- Tipo de geometría de salida coherente con el de origen.
- Geometrías inválidas: contadas, reparadas con `make_valid` y registradas.
- Geometrías vacías o nulas: contadas.
- Todas las entidades de salida intersectan el término y están dentro de su envolvente.
- Número de entidades antes y después, recortadas, descartadas por degeneración y por astilla.
- Duplicados de identificador.
- Codificación de texto: ausencia del carácter de sustitución U+FFFD en valores.
- Comprobación cruzada de §5.3.
- Capas con 0 entidades, cobertura total del término y avisos de calidad listadas.
- SHA-256 de los ZIP y de las salidas, versión del pipeline, fecha y parámetros.
- Estado de licencia presente y atribución registrada para cada capa de salida.

No realizan peticiones de red.

## 10. Criterios de aceptación

- [x] El script lee los ZIP sin modificarlos y no versiona datos originales.
- [x] El territorio de Córdoba se obtiene de `T13_01_TerminoMunicipal` y supera sus comprobaciones.
- [x] Todas las capas aplican la regla «intersecta y recorta» con tratamiento por tipo de geometría.
- [x] Las entidades recortadas llevan `dera_recortada` y se conservan los atributos y el identificador original.
- [x] Los campos de medida heredados no se recalculan y quedan listados en el informe.
- [x] Geometrías degeneradas, vacías, inválidas y astillas se descartan o reparan de forma contada y documentada.
- [x] La comprobación cruzada de código y nombre informa de las discrepancias sin descartar entidades en silencio.
- [x] Las capas con 0 entidades o cobertura total del término quedan marcadas.
- [x] El manifiesto cubre las 228 capas, con descripción, estado de licencia y decisión de inclusión.
- [x] Las 5 capas con datos de OSM figuran en el manifiesto como incluidas, con la frase de origen literal de DERA y el riesgo ODbL anotado. Mostrar su atribución junto a la del IECA corresponde a la unidad 2.
- [x] El informe es reproducible entre ejecuciones con las mismas entradas.
- [x] Un fallo no sustituye la última salida válida.
- [x] Las pruebas con datos sintéticos pequeños cubren los casos de §12 y los gates del repositorio pasan.
- [x] La validación independiente L2 (`feature-validator`) confirma la coherencia entre ADR, especificación, manifiesto, informe y pruebas. Ejecutada el 2026-12-21 por un subagente de la misma sesión (accept); el mantenedor la acepta el 2026-12-26.

## 11. Unidad 2 (fuera de esta especificación)

La unidad 2 se especifica en [`docs/specs/alta-catalogo-visor-dera.md`](alta-catalogo-visor-dera.md) (Issue #176, L1, primera tanda de 21 capas en GeoJSON WGS84).

Planteamiento inicial: alta en el registro y el catálogo, metadatos y enlaces a la fuente, formato de distribución para el visor (por ejemplo GeoJSON en EPSG:4326), decisión sobre almacenamiento de derivados grandes y carga en el visor. Requiere su propia especificación una vez conocidos los tamaños y resultados de esta unidad.

## 12. Pruebas previstas

Datos sintéticos pequeños, sin los datos reales de DERA:

1. Punto dentro, fuera y sobre el borde.
2. Línea que cruza el límite, línea contenida y línea que solo lo toca.
3. Polígono que cruza el límite, contenido y que contiene al territorio.
4. Geometría multi-parte con una parte dentro y otra fuera.
5. Recorte que produce `GeometryCollection`, punto o línea a partir de polígono.
6. Astilla por debajo del umbral.
7. Geometría inválida reparada.
8. Capa sin entidades dentro del término.
9. CRS ausente o distinto de EPSG:25830.
10. Valor con carácter de sustitución.
11. Código de municipio en campo `cod_mun`, `codigo_ine`, `codine_1/2` y nombre en `nombre`, `municipio` y `municipios` en lista.
12. Discrepancia cruzada: atributo de Córdoba fuera del término.
13. Territorio con 0 o 2 entidades, inválido o con área fuera del rango.
14. Reproducibilidad: dos ejecuciones producen el mismo informe y hashes.
15. Un fallo no sobrescribe la salida válida anterior.
16. Descripciones de varias líneas y corrección `13_31`.

## 13. Riesgos

- **Corrección geoespacial (L2):** el recorte altera geometría y medidas. Mitigación: marca por entidad, sin recálculo silencioso, validaciones y revisión humana de capas dudosas.
- **Desajuste de borde:** capas de fechas distintas al término de diciembre de 2024. Mitigación: comprobación cruzada y astillas contadas.
- **Rendimiento:** capas muy grandes (`T02_08_Malla250m` con 1.416.159 entidades, `T09_14_RedCarreteras` con 184.622, `T03_13_CanalArtificial` con 108.180). Mitigación: máscara en la lectura, proceso por capa y sin cargar todo.
- **Licencia:** DERA es excepción en el aviso general; terceros dentro de DERA; PDF de información básica sin revisar. Mitigación: estado por capa y decisión del mantenedor documentada.
- **Tamaño de los derivados:** puede exceder los límites de publicación estática. Mitigación: decisión aplazada a la unidad 2, tras medir.
- **Descripciones:** texto de origen con erratas (`13_31`). Mitigación: corrección explícita en el manifiesto.

## 14. Preguntas abiertas

1. Capas de cobertura trivial: incluir, excluir o conservar como referencia.
2. Formato y umbral de tamaño de distribución para el visor (unidad 2); el spike indica que todo cabe en unos 36 MB (§16).
3. Alcance del paquete de toponimia en una versión posterior.

## 15. Modelo recomendado para la implementación

- Modelo: `sonnet` (`claude-sonnet-5-5`), reasoning effort `medium`.
- Justificación: el diseño queda cerrado en ADR y especificación; la implementación es acotada y comprobable con pruebas.
- Escalar a effort `high` o al modelo `opus` (`claude-opus-5-5`) si aparecen discrepancias de CRS, problemas de topología al reparar o diferencias grandes en la comprobación cruzada.
- La validación independiente se hace con `feature-validator` en una sesión distinta.

## 16. Resultados del spike de solo lectura (2026-12-18)

Ejecución sobre los 13 GeoPackage con el territorio de §4, sin escribir en el repositorio ni modificar los ZIP. Cada paquete se extrajo a un directorio temporal y se borró. Los scripts no se versionan: la implementación repite estas mediciones.

**Territorio:** 1 entidad `14021`, válida, 1.253,41 km², EPSG:25830, sin errores en ninguna capa.

**Resultado por capa (228 capas, sin errores de lectura):**

- **172 capas con entidades** y **56 sin ninguna** dentro del término. Entre las 56: capas marinas y costeras, infraestructuras energéticas puntuales, espacios naturales y servicios sin presencia en Córdoba, y `T01_01_Cumbre` (una de las cinco capas OSM, sin salida).
- **34.905 entidades intersectan** el término: 32.307 quedan dentro sin modificar y 2.598 cruzan el límite. De estas, 88 degeneran al recortar y se descartan, por lo que hay **34.817 entidades de salida**, 2.510 de ellas recortadas.
- **88 entidades degeneradas** (contacto solo de borde, sin interior): 16 en `T13_01_TerminoMunicipal` (municipios vecinos), 17 en `T13_35_LimiteAdministrativo`, y el resto en capas de límites administrativos. Justifica la regla de interior no vacío de §5.1.
- **0** geometrías inválidas, vacías, con caracteres U+FFFD o identificadores `id_dera` duplicados. Todas las capas en EPSG:25830.
- **47 capas cubren al menos el 99 % del término** (capas administrativas, mallas, cuencas, medio físico y usos del suelo). Son esperadas y se marcan para decisión humana (§5.5), incluida `T13_01_Provincia`.

**Umbral de astillas (polígonos de vecinos que solapan el término):**

| Entidad | Solapes de ruido | Solapes reales |
|---|---|---|
| `T13_27_SeccionCensal` | 0,25 a 484 m², anchura ≤ 0,04 m | desde 41.797 m², anchura ≥ 8,5 m |
| `T07_02_EntidadSingular` | 0,01 a 2,6 m², anchura 0,00 m | desde 10.987 m², anchura ≥ 3,6 m |
| `T13_41_DemarcacionTransporteMetro` | 16 a 4.335 m², anchura ≤ 0,46 m | desde 22.203 m², anchura ≥ 5 m |
| `T07_01_Poblaciones` | 7,1 m², anchura 0,65 m | desde 194 m², anchura 3,9 m |

Un umbral de área no separa bien (el ruido llega a 4.335 m² y hay solapes reales pequeños). La anchura media separa con claridad: todo el ruido queda por debajo de 0,65 m y lo real por encima de 3,6 m. El umbral de 1 m cae en ese hueco. Para líneas no hay hueco claro: de 29 piezas por debajo de 10 m, 17 miden menos de 1 m. El umbral de 1 m es provisional y se revisa con el informe de la implementación.

**Comprobación cruzada (87 capas con campo de municipio):** 75 sin discrepancia y 12 con ella.

- Casi todas se explican por polígonos vecinos que solapan el término en franjas de ruido o por solapes reales con otro municipio (secciones censales, entidades singulares, límites).
- `T12_24_InstalacionesDeportivas` tiene 3 puntos con código 14021 fuera del término (a 17,5 m, 1,8 km y 4,0 km) y 4 puntos dentro del término con otro código (a 5,9 km del borde): errores de atributo en DERA. La regla espacial los trata correctamente y el informe los lista.
- `T09_22_ViasPecuarias` (18 tramos) y `T11_18_BienesProtegidos_pol` (1) discrepan por el campo de nombre. Las vías pecuarias cruzan varios términos, como se anticipó.
- Ninguna capa tiene entidades con código de Córdoba y 0 intersecciones.
- La comprobación cruzada **informa y lista**; no necesita umbral numérico para decidir la inclusión.

**Campos de medida heredados** (no se recalculan, §5.4): `area` y `cod_area` en `T13_31_DemarcacionZBSS`; `area` en `T13_41`; `superf_ha` en `T13_45`, `T11_04`, `T11_07_Enp_FiguraProteccion`, `T11_09_RedNatura_ZEC`, `T11_09_RedNatura_ZEPA`, `T11_10`, `T11_15` y `T08_09`; `areas` en `T06_02`; `perimetro` y `superf_m2` en `T08_01`. `id_area` de los aeropuertos no es una medida.

**Tamaños de salida (172 capas):** unos 42 MB en GeoPackage y unos 36 MB en GeoJSON EPSG:4326 con 6 decimales. Mayores: `T02_08_Malla250m` (20.626 celdas, 7,6 MB), `T06_01_UsoSuelo` (6,9 MB), `T01_05_IntervaloAltimetrico` y `T08_09_TerrenosCinegeticos` (1,9 MB cada una), `T09_14_RedCarreteras` (1,8 MB). El resto, por debajo de 1,7 MB. Con estos datos el almacenamiento externo del ADR 0005 puede no hacer falta; la decisión se toma en la unidad 2.

**Rendimiento:** el procesamiento de las 228 capas tardó menos de 2 minutos; la extracción de los ZIP domina el tiempo total. La lectura con máscara espacial es suficiente incluso para `T02_08_Malla250m` (1,4 millones de celdas).

**Avisos de lectura:** campos de fecha con formato no conforme (`fecha_inco`) que GDAL interpreta con una advertencia. No afectan a la geometría; el informe debe recogerlos.

## 17. Resultados de la implementación y desviaciones (2026-12-18)

Implementación en `data-pipeline/src/qurtuba_geohub_data/territorial/` (CLI `qurtuba-extract-territory`, subcomandos `build-manifest` y `extract`), manifiesto en `data-pipeline/sources/dera/manifest.json` y 45 pruebas sintéticas nuevas. Los gates de Python pasan (ruff, formato, mypy estricto y 243 tests). Ejecución real sobre los 13 paquetes: 228 capas procesadas, sin errores, unos 2 minutos.

| Medida | Spike | Implementación |
|---|---|---|
| Capas con entidades / sin ninguna | 172 / 56 | 170 / 58 |
| Entidades que intersectan (predicado) | 34.905 | 34.905 |
| Degeneradas (solo contacto de borde) | 88 | 88 |
| Entidades de salida | 34.817 | **34.754** |
| Recortadas | 2.510 | **2.430** |
| Capas que cubren ≥ 99 % | 47 | 47 |
| Capas con discrepancia cruzada | 12 de 87 | 12 de 87 |
| Inválidas, vacías, U+FFFD, duplicados | 0 | 0 |

La verificación independiente del coordinador sobre los GeoPackage de salida confirma 170 capas, 34.754 entidades, 2.430 recortadas, todas dentro del término, válidas y en EPSG:25830.

**Diferencias respecto al spike:**

- La salida baja de 34.817 a 34.754 porque el spike no aplicó la regla de astillas. Se descartaron 1.838 piezas astilla y 63 entidades completas, sobre todo en `T13_27_SeccionCensal`, `T07_02_EntidadSingular`, `T02_08_Malla250m`, `T09_14_RedCarreteras` y `T09_19_Camino`.
- `T13_15_PlanSubregional` y `T13_37_Mancomunidades` solo tocan el borde: sus entidades quedan degeneradas y no generan salida.

**Decisiones de implementación en puntos ambiguos de la spec:**

1. Las líneas que recorren el borde del término (`T13_35_LimiteAdministrativo`) se conservan: su intersección tiene longitud positiva. No se marcan como recortadas si la geometría no cambia.
2. `dera_recortada` marca solo el recorte, no la reparación. Se añade siempre `dera_fid` (FID original) y se conserva `id_dera`.
3. En la comprobación cruzada, un campo de un solo valor distinto de Córdoba cuenta como «otro municipio»; en un campo lista solo si no incluye Córdoba.
4. Capas adicionales con OSM en su descripción: `T09_09_ParadaAutobus` y `T12_22_EstablecimientoOcio`. Entran incluidas con estado `review_required`, de modo que son 15 capas en revisión, no 13.
5. Los terceros detectados por palabra clave (Catastro, REDIAM, Ministerio) se anotan en `notes` de 83 capas sin cambiar su estado.
6. Validaciones bloqueantes: CRS, tipo de geometría, salida fuera del término, inválidas residuales, U+FFFD, duplicados de `id_dera`, hash de ZIP distinto al del manifiesto y falta de licencia o atribución. Un fallo deja `informe-fallido.json` y no sustituye la salida anterior. La comprobación cruzada, la cobertura y las capas vacías son avisos.
7. El informe no contiene rutas absolutas. El SHA-256 del `.gpkg` cambia entre ejecuciones por marcas internas de SQLite; la reproducibilidad se comprueba sobre el contenido normalizado (`contenido_sha256`).
8. El manifiesto tiene 228 capas (208 `verified_by_general_terms`, 5 OSM con `general_terms_with_third_party_notice` y 15 `review_required`) y una lista aparte `out_of_scope` con 38 entradas. Los títulos se derivan del nombre de la capa porque DERA no publica un título.
9. Los GeoPackage de salida usan el nombre interno del fichero de cada ZIP, no siempre el del ZIP. Un paquete no genera salida: el de medio marino, sin entidades dentro del término. Salen 12 ficheros de 13 paquetes.

**Medidas heredadas sin recalcular:** 21 capas (las 14 del spike más `T03_05_Marisma` y varias de `T11_*` con `superf_ha`). El detalle está en `informe.md`.

**Resuelto el 2026-12-26:** el mantenedor confirma el umbral de longitud de 1 m (descarta 10 entidades en `T09_14_RedCarreteras` y 6 en `T09_19_Camino`, listadas en `informe.md`). `./init.sh` no pudo completarse en esta sesión por un bloqueo de `node_modules` ajeno al código (ver `PROGRESS.md`). La validación independiente L2 (`feature-validator`) sigue pendiente.

### Actualización del 2026-12-21: exclusión de 25 capas

Por decisión del mantenedor se excluyen 25 capas de límites administrativos (§2). El manifiesto conserva las 228 entradas, 203 incluidas y 25 con `inclusion: excluded`; la constante `MAINTAINER_EXCLUDED` del generador mantiene la exclusión al regenerar el manifiesto. Nueva ejecución real sobre los 13 paquetes: 203 capas procesadas, sin errores, 145 con salida y 58 sin entidades; 34.742 entidades intersectan con interior no vacío, 23 degeneradas, 55 entidades descartadas por astilla y **34.687 entidades de salida** (2.389 recortadas), todas dentro del término. Capas que cubren todo el término: 24; capas con discrepancia cruzada: 10 de 111. Pruebas: 245 (dos nuevas: la exclusión llega al extractor y el manifiesto versionado coincide con la constante).

Los números de la tabla anterior corresponden a las 228 capas antes de la exclusión.

