# Especificación: extracción territorial de capas DERA para Córdoba

Estado: propuesta para revisión del mantenedor (nivel L2).
Fecha: 2026-12-18.
Feature: `extraccion-capas-dera-cordoba`.
Issue: #174.
Relacionado con: ADR 0001, ADR 0005, ADR 0009, ADR 0011 (propuesto), `docs/specs/catalogo-integracion-hibrida-municipal.md` y `docs/specs/licencia-ckan-municipal.md`.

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
2. Se conservan las entidades que **intersectan** el término (predicado exacto).
3. Se **recortan** al término.

Los atributos de código o nombre de municipio no determinan la selección; se usan como **comprobación cruzada** (§5.3). Se elige la regla espacial única porque el recorte es espacial, la geometría es la referencia autoritativa y 115 capas carecen de campo de municipio.

### 5.2 Recorte por tipo de geometría

- **Puntos:** no se modifican. Entran si caen dentro o sobre el borde.
- **Líneas:** se recortan; se conservan solo las partes de tipo línea. Un recorte que degenere en punto se descarta y se cuenta.
- **Polígonos:** se recortan; se conservan solo las partes de tipo polígono. Un recorte que degenere en línea o punto se descarta y se cuenta.
- El resultado se normaliza al tipo multi-geometría de la capa original, se aplica `make_valid` si procede y se descartan geometrías vacías.
- **Astillas:** polígonos recortados con área inferior a un umbral y líneas con longitud inferior a un umbral se descartan y se cuentan. Los umbrales son configurables; el valor inicial se fija en el spike (propuesta: 1 m² y 1 m).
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
- **Aviso de calidad:** `13_34_DistritoHidrografico` indica «Esta información no tiene validez legal»; debe mostrarse en la ficha.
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

- [ ] El script lee los ZIP sin modificarlos y no versiona datos originales.
- [ ] El territorio de Córdoba se obtiene de `T13_01_TerminoMunicipal` y supera sus comprobaciones.
- [ ] Todas las capas aplican la regla «intersecta y recorta» con tratamiento por tipo de geometría.
- [ ] Las entidades recortadas llevan `dera_recortada` y se conservan los atributos y el identificador original.
- [ ] Los campos de medida heredados no se recalculan y quedan listados en el informe.
- [ ] Geometrías degeneradas, vacías, inválidas y astillas se descartan o reparan de forma contada y documentada.
- [ ] La comprobación cruzada de código y nombre informa de las discrepancias sin descartar entidades en silencio.
- [ ] Las capas con 0 entidades o cobertura total del término quedan marcadas.
- [ ] El manifiesto cubre las 228 capas, con descripción, estado de licencia y decisión de inclusión.
- [ ] Las 5 capas con datos de OSM figuran en el manifiesto como incluidas, con la frase de origen literal de DERA y el riesgo ODbL anotado, y su atribución se muestra junto a la del IECA.
- [ ] El informe es reproducible entre ejecuciones con las mismas entradas.
- [ ] Un fallo no sustituye la última salida válida.
- [ ] Las pruebas con datos sintéticos pequeños cubren los casos de §12 y los gates del repositorio pasan.
- [ ] La validación independiente L2 (`feature-validator`) confirma la coherencia entre ADR, especificación, manifiesto, informe y pruebas.

## 11. Unidad 2 (fuera de esta especificación)

Alta en el registro y el catálogo, metadatos y enlaces a la fuente, formato de distribución para el visor (por ejemplo GeoJSON en EPSG:4326), decisión sobre almacenamiento de derivados grandes y carga en el visor. Requiere su propia especificación una vez conocidos los tamaños y resultados de esta unidad.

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

1. Valores definitivos de los umbrales de astilla (propuesta 1 m² y 1 m).
2. Umbral de la comprobación cruzada que dispara revisión.
3. Capas de cobertura trivial: incluir, excluir o conservar como referencia.
4. Formato y umbral de tamaño de distribución para el visor (unidad 2).
5. Alcance del paquete de toponimia en una versión posterior.

## 15. Modelo recomendado para la implementación

- Modelo: `sonnet` (`claude-sonnet-5-5`), reasoning effort `medium`.
- Justificación: el diseño queda cerrado en ADR y especificación; la implementación es acotada y comprobable con pruebas.
- Escalar a effort `high` o al modelo `opus` (`claude-opus-5-5`) si aparecen discrepancias de CRS, problemas de topología al reparar o diferencias grandes en la comprobación cruzada.
- La validación independiente se hace con `feature-validator` en una sesión distinta.
