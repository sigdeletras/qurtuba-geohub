# ADR 0011: ingesta de fuentes cartográficas de mayor cobertura con recorte territorial y licencia general DERA

- Estado: propuesto (pendiente de aprobación del mantenedor)
- Fecha: 2026-12-18
- Contexto: ADR 0001, ADR 0005 y ADR 0009
- Alcance: pipeline de datos y catálogo; fuentes cuya cobertura geográfica supera el término municipal de Córdoba

## Contexto

El catálogo incorpora fuentes cartográficas cuya cobertura es mayor que el término municipal de Córdoba. La primera es **DERA** (Datos Espaciales de Referencia de Andalucía), del Instituto de Estadística y Cartografía de Andalucía (IECA). El mantenedor ha descargado 13 paquetes GeoPackage (229 capas vectoriales, todas en EPSG:25830, ETRS89 / UTM 30N) y un paquete de toponimia en shapefile. El flujo se repetirá con otras fuentes.

El ADR 0005 fija un registro curado en Git, copia local o derivado solo con licencia y permiso verificados, y la prohibición de almacenar binarios grandes en Git. El ADR 0009 establece el precedente de una **licencia general de la fuente** (`license_policy.mode = general_terms`) sin duplicar evidencia por recurso.

Comprobaciones del 2026-12-18:

- El aviso legal del IECA (<https://www.juntadeandalucia.es/institutodeestadisticaycartografia/dega/aviso-legal>) declara como licencia general **CC BY 4.0** para la información estadística y cartográfica del Sistema Estadístico y Cartográfico de Andalucía, salvo indicación contraria, con las condiciones de cita, no desnaturalización, mantenimiento de la fecha de actualización y no insinuar patrocinio.
- El mismo aviso nombra DERA entre los productos que exigen revisar su aviso legal específico, porque combinan fuentes del IECA y de terceros, y el IECA solo puede autorizar lo que procede de sí mismo.
- Las páginas de DERA y de descarga no contienen un aviso legal, licencia ni cita propios. Describen la fuente de cada capa sin licencia. El documento «Información básica de los datos» no pudo leerse en la comprobación.
- Algunas capas integran datos de OpenStreetMap (ODbL), de Catastro u otros terceros.

## Decisión

1. **Licencia general de la fuente.** Se adopta CC BY 4.0 del aviso legal del IECA como licencia general de la fuente DERA, con atribución «Fuente: Instituto de Estadística y Cartografía de Andalucía», mantenimiento de la fecha de actualización de cada capa cuando la fuente la indique, y las cinco condiciones del aviso. El mantenedor asume el riesgo de que DERA figure como excepción en el aviso y de la ausencia de aviso específico, con el mismo criterio que el ADR 0009. Se registran la URL de la evidencia y la fecha de comprobación.
2. **Terceros dentro de DERA.** La licencia general no cubre datos de terceros. Las cinco capas que integran datos de OpenStreetMap (`01_01_Cumbre`, `01_02_PuertoMontana`, `07_06_ZonaVerde`, `09_23_CarrilBici` y `12_14_GranComercio`) **se incluyen** y se atribuyen nombrando el origen con la misma denominación que usa DERA en cada descripción, además de la atribución al IECA. Decisión del mantenedor del 2026-12-18. Asume el riesgo de que esa mención no cumpla por sí sola la ODbL de OSM (atribución a los colaboradores, indicación de la licencia y condiciones análogas en bases derivadas). Las capas con otras fuentes de terceros sin licencia declarada se anotan para revisión.
3. **Recorte territorial.** Para cada capa se seleccionan las entidades que **intersectan** el término municipal de Córdoba y se **recortan** a él. El recorte es una transformación documentada: se marca cada entidad modificada, se conserva la referencia al identificador original y los atributos no se recalculan en silencio.
4. **Territorio de referencia.** El polígono del término se obtiene de la capa de términos municipales de la propia fuente (`cod_mun = 14021`) y se valida antes de usarse.
5. **Flujo reutilizable.** Cada fuente se describe con un manifiesto declarativo (territorio, capas, descripciones, estado de licencia, decisión de inclusión). El motor de recorte es común. Otra fuente de cobertura mayor requiere un manifiesto nuevo, no código nuevo.
6. **Almacenamiento.** Los ficheros originales y los intermedios permanecen fuera de Git. Se versionan manifiestos, informes de ejecución y derivados pequeños.
7. **Publicación de derivados grandes.** Se decide después de conocer los tamaños reales de los recortes. Esta decisión no se toma aquí.
8. **Entrega en dos unidades.** Primero extracción y validación; después alta en el catálogo y en el visor.

## Restricciones

- Se mantienen la arquitectura estática del ADR 0001 y el modelo híbrido del ADR 0005.
- El pipeline usa los componentes aprobados en el ADR 0007 (Python, uv, geopandas, pyogrio, shapely, pyproj). No se añaden dependencias.
- El trabajo geoespacial se realiza en el CRS de origen (EPSG:25830). No se reproyecta en la extracción.
- Un cambio en el aviso legal del IECA o la aparición de un aviso específico de DERA obliga a revisar esta decisión.
- La clasificación del cambio es L2 por afectar a corrección geoespacial, topología y datos.

## Consecuencias

### Positivas

- Base legal documentada para publicar capas DERA con atribución.
- El recorte reduce el volumen y deja capas útiles para Córdoba, incluidas las de cobertura regional.
- El flujo es repetible y comprobable para otras fuentes.

### Costes y riesgos

- La licencia general se aplica sobre un producto que el propio aviso señala como excepción. Es un riesgo jurídico asumido, no resuelto.
- Recortar altera la geometría. Las medidas heredadas (longitud, superficie) dejan de coincidir con la geometría recortada.
- El recorte puede generar geometrías degeneradas, astillas y bordes inconsistentes con otras capas de fechas distintas.
- Varias capas de cobertura regional producirán resultados triviales o enormes; requieren revisión por capa.
- Las cinco capas con datos de OSM se publican con un riesgo de cumplimiento de la ODbL asumido por el mantenedor; si se plantea una reclamación o una revisión, se pueden añadir la atribución completa o retirar las capas.

## Criterios de aceptación

- El manifiesto de DERA declara licencia general, evidencia, fecha de comprobación, atribución y condiciones.
- Cada capa tiene estado de licencia, decisión de inclusión y motivo cuando se excluye o queda pendiente.
- El recorte cumple las validaciones de la especificación y genera un informe reproducible.
- La validación independiente L2 confirma la coherencia entre ADR, especificación, manifiesto, informe y pruebas.

## No decidido todavía

- Almacenamiento y URL estable de los derivados grandes.
- Tratamiento de otras capas con fuentes de terceros sin licencia declarada (por ejemplo Catastro, ministerios, REDIAM).
- Formato de distribución para el visor (GeoJSON en EPSG:4326, otros) y límites de tamaño.
- Condiciones de Catastro para la capa de manzanas, excluida del alcance actual.
- Frecuencia de revisión de la evidencia legal y de actualización de DERA.

## Referencias

- Aviso legal del IECA: <https://www.juntadeandalucia.es/institutodeestadisticaycartografia/dega/aviso-legal>
- DERA: <https://www.juntadeandalucia.es/institutodeestadisticaycartografia/dega/datos-espaciales-de-referencia-de-andalucia-dera>
- Descarga de información DERA: <https://www.juntadeandalucia.es/institutodeestadisticaycartografia/dega/datos-espaciales-de-referencia-de-andalucia-dera/descarga-de-informacion>
- ADR 0001, ADR 0005, ADR 0007 y ADR 0009.
- Especificación: [Extracción territorial de capas DERA para Córdoba](../specs/extraccion-capas-dera-cordoba.md).
