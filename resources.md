# Recursos candidatos para el catálogo

Registro inicial de fuentes, conjuntos de datos y servicios que podrían incorporarse al catálogo de Qurtuba GeoHub.

Este documento funciona como espacio de identificación y seguimiento preliminar de recursos. La inclusión de una fuente no implica que haya sido analizada en profundidad, que sus datos sean adecuados, que exista autorización de redistribución, ni que se haya aprobado su incorporación o priorizado su desarrollo.

Cada recurso deberá someterse a una evaluación específica antes de proponer su alta en el registro de fuentes del pipeline, su captura, transformación, publicación o consumo por el visor. Cuando el análisis lo justifique, se abrirá un Issue y se preparará la correspondiente especificación SDD. Este documento no sustituye al registro técnico de fuentes ni a los metadatos de procedencia de los datasets incorporados.

## Criterios de uso del registro

- Registrar recursos potencialmente útiles para conocer y analizar el territorio de Córdoba.
- Conservar el enlace a la ficha oficial, API, servicio o descarga original.
- Separar la información comprobada de las cuestiones pendientes de verificación.
- No asumir que un recurso es geográfico por contener direcciones o referencias territoriales.
- No asumir que la licencia del portal autoriza cualquier transformación o redistribución de todos sus recursos; comprobar las condiciones aplicables.
- No registrar como implementada ninguna integración hasta que exista una decisión aprobada y su correspondiente evidencia en el repositorio.

## Estados

- **Candidato:** identificado y registrado; pendiente de análisis.
- **En análisis:** se está comprobando su contenido, cobertura, calidad, acceso y condiciones de uso.
- **Evaluado:** análisis documentado; puede quedar recomendado, condicionado o descartado.
- **Aprobado:** existe decisión explícita para iniciar su integración, con el alcance definido.
- **Integrado:** recurso incorporado al catálogo y verificado.
- **Descartado:** no se considera adecuado; se documentará el motivo.

## Ficha de registro

Para cada recurso se recogerá, en la medida en que la información esté disponible:

- **Identificación:** nombre, organismo productor, temática y descripción.
- **Acceso:** ficha de catálogo, API, servicio, descarga y documentación técnica.
- **Cobertura:** ámbito territorial, resolución espacial y periodo temporal.
- **Contenido:** entidades, atributos, identificadores y relaciones relevantes.
- **Componente geográfico:** geometría, sistema de referencia, método de georreferenciación y precisión, si existen.
- **Actualización:** frecuencia declarada, fecha de actualización de origen y mecanismo de consulta.
- **Condiciones de uso:** licencia, atribución, restricciones y permisos de descarga, transformación y redistribución.
- **Interés para Qurtuba:** posibles usos, análisis o relaciones con otros datasets.
- **Evaluación pendiente:** incertidumbres y comprobaciones necesarias.
- **Estado:** situación dentro de este registro.

La ficha inicial puede ser breve. Los resultados del análisis posterior se añadirán sin presentar como hechos los aspectos todavía no verificados.

---

## Espacios Productivos de Andalucía (ESPAND)

- **Estado:** Integrado (parcial): parcelas catastrales y directorio de establecimientos del municipio de Córdoba (Issue #218, `docs/specs/alta-catalogo-espand.md`).
- **Productor:** Instituto de Estadística y Cartografía de Andalucía. **Licencia:** CC BY 4.0.
- **Ficha:** <https://www.juntadeandalucia.es/institutodeestadisticaycartografia/dega/espacios-productivos-de-andalucia-espand>
- **Fuera:** `espacios_productivos` (geometría ya publicada con DERA) y `ciudades_industriales`.
- **Pendiente:** definición de `rango`, `dl_peak_sp` y `dl_peak_s0`.

## OPEN RTA — Registro de Turismo de Andalucía

**Estado:** Candidato  
**Organismo productor:** Junta de Andalucía  
**Temática:** Turismo y actividad económica  
**Ámbito de interés:** Municipio de Córdoba  
**Tipo de recurso:** API REST y descargas masivas  
**Identificador interno propuesto:** `openrta`  
**Dataset municipal potencial:** Oferta turística registrada de Córdoba

### Descripción

OPEN RTA proporciona información del Registro de Turismo de Andalucía sobre viviendas con fines turísticas y la oferta de servicios turísticos de Andalucía. El portal identifica, entre otros contenidos, establecimientos y servicios turísticos inscritos, informes de oferta turística, declaraciones de interés turístico y municipios turísticos.

Se registra como posible fuente para incorporar al catálogo información de la oferta turística correspondiente al municipio de Córdoba. La selección de registros, el contenido definitivo del dataset y su utilidad geoespacial quedan pendientes de análisis.

### Fuentes y acceso

- [Ficha OPEN RTA en el Portal de Datos Abiertos de la Junta de Andalucía](https://www.juntadeandalucia.es/datosabiertos/portal/dataset/openrta).
- [Documentación OpenAPI](https://datos.juntadeandalucia.es/api/v0/openrta/openapi.json).
- [API: descarga completa](https://datos.juntadeandalucia.es/api/v0/openrta/all).
- [API: fecha de última actualización](https://datos.juntadeandalucia.es/api/v0/openrta/search/lastUpdateData).

La documentación de la API describe operaciones de descarga completa, búsqueda, consulta individual, recuento y consulta de la última actualización. También expone valores auxiliares para filtros, entre ellos provincias y municipios. La consulta filtrada por municipio deberá contrastarse con los parámetros y valores admitidos por la versión vigente de la API.

### Información conocida inicialmente

- El portal declara una frecuencia de actualización diaria.
- La ficha del conjunto de datos indica licencia **Creative Commons Reconocimiento 4.0 Internacional (CC BY 4.0)**.
- Se ofrecen recursos de descarga en JSON y CSV, además de la especificación OpenAPI.
- La API permite consultar el conjunto completo y realizar búsquedas mediante filtros.
- La cobertura declarada para el conjunto es Andalucía.

Estos datos describen la ficha y documentación del proveedor. Antes de integrar el recurso se comprobarán de nuevo la vigencia de la licencia, las condiciones aplicables a cada distribución y el comportamiento real de la API.

### Interés potencial para Qurtuba GeoHub

- Incorporar al catálogo información oficial sobre establecimientos y oferta turística de Córdoba.
- Representar espacialmente los registros que dispongan de coordenadas válidas.
- Analizar la distribución y concentración territorial de las distintas tipologías de oferta turística.
- Agregar indicadores por barrios y distritos, cuando la georreferenciación y las correspondencias territoriales lo permitan.
- Explorar relaciones con el parque residencial y los edificios LOD1, manteniendo identificada la metodología de asociación y su nivel de fiabilidad.
- Ofrecer una fuente complementaria a los datos municipales para conocer la actividad turística de la ciudad.

### Análisis pendiente

1. **Estructura y contenido:** inspeccionar respuestas reales de la API y documentar los tipos de registro, atributos, identificadores y posibles diferencias entre tipologías.
2. **Filtrado municipal:** verificar cómo seleccionar Córdoba mediante los filtros de provincia y municipio, comprobar los códigos utilizados y contrastar el resultado con una consulta independiente.
3. **Georreferenciación:** comprobar qué registros tienen coordenadas, el sistema de referencia, el orden de los ejes, los valores nulos y la distribución espacial. No se presupone que todos los registros estén georreferenciados.
4. **Calidad posicional:** evaluar la precisión y el método de geocodificación, si esta información está disponible, y detectar coordenadas fuera del término municipal o localizaciones anómalas.
5. **Licencia y protección de datos:** verificar las condiciones de reutilización y atribución, así como la posible presencia de datos personales o de contacto que no deban reproducirse en una distribución pública.
6. **Actualización:** comprobar el significado de la fecha de última actualización, la estabilidad de los identificadores y la posibilidad de detectar altas, modificaciones y bajas.
7. **Volumen y captura:** medir el tamaño de la respuesta municipal y valorar si conviene utilizar consultas filtradas o descargar el conjunto completo.
8. **Modelo de publicación:** determinar si procede publicar un único GeoJSON municipal con tipologías diferenciadas o varios recursos, conservando los atributos y la trazabilidad de origen.
9. **Relación con otros datos:** estudiar la asignación a barrios y distritos y la posible asociación con edificios, sin confundir coincidencia espacial con identificación inequívoca del inmueble.

### Posible integración (no aprobada)

Si el análisis confirma su adecuación, se podría incorporar como fuente externa en el pipeline de datos, capturar una selección municipal reproducible, generar una distribución geográfica derivada y documentar su procedencia. La transformación a GeoJSON, los controles de calidad y la publicación deberán definirse en una especificación propia.

La integración deberá respetar las responsabilidades de los componentes existentes: registro curado de fuentes, recolector, metadatos de procedencia y mecanismo de publicación. La inclusión de OPEN RTA en este documento no autoriza todavía su alta en el registro operativo ni la ejecución de esos procesos.

### Referencias iniciales

- [Portal de Datos Abiertos de la Junta de Andalucía — OPEN RTA](https://www.juntadeandalucia.es/datosabiertos/portal/dataset/openrta).
- [API OPEN RTA — OpenAPI](https://datos.juntadeandalucia.es/api/v0/openrta/openapi.json).
- [Portal de Datos Abiertos — descripción de las APIs](https://www.juntadeandalucia.es/datosabiertos/portal/actualidad/detalle/1387).

---

## Recursos de la Junta de Andalucía identificados mediante OpenAPI

Se agrupan aquí seis conjuntos de datos del Portal de Datos Abiertos de la Junta de Andalucía que publican un recurso OpenAPI y que podrían aportar información territorial de interés para Qurtuba GeoHub. La disponibilidad de una API facilita la consulta automatizada, el filtrado y la descarga estructurada, pero no garantiza por sí sola que la respuesta sea GeoJSON ni que todos los registros dispongan de geometría.

El ámbito de interés para el proyecto será la selección de registros correspondientes al municipio de Córdoba. Los seis recursos permanecen en estado **Candidato** y no se consideran todavía incorporados al catálogo.

## Inmuebles propiedad de la Junta de Andalucía

**Estado:** Candidato  
**Organismo productor:** Junta de Andalucía  
**Temática:** Patrimonio público e inmuebles  
**Ámbito de interés:** Municipio de Córdoba  
**Tipo de recurso:** API REST OpenAPI y descargas  
**Identificador interno propuesto:** `inmuebles-junta-andalucia`

### Descripción y acceso

Catálogo de bienes inmuebles propiedad de la Junta de Andalucía, con información sobre su ubicación y uso actual. La ficha consultada publica datos con referencia al tercer trimestre de 2026 y declara una actualización trimestral.

- [Ficha del conjunto de datos](https://www.juntadeandalucia.es/datosabiertos/portal/dataset/inmuebles-propiedad-de-la-junta-de-andalucia).
- [Documentación OpenAPI](https://datos.juntadeandalucia.es/api/v0/inmovables/openapi.json).
- [Información institucional sobre bienes inmuebles](https://www.juntadeandalucia.es/organismos/transparencia/informacion-institucional-organizativa/patrimonio/datos-bienes-inmuebles.html).

### Información conocida inicialmente

La ficha declara licencia CC BY 4.0 y ofrece recursos XLS, XML/Atom, RDF, CSV, JSON y OpenAPI. La descripción indica que el conjunto contiene referencias a ubicación y uso actual. La cobertura declarada es Andalucía y la periodicidad indicada es trimestral.

### Interés potencial para Qurtuba GeoHub

- Localizar y caracterizar inmuebles de titularidad autonómica en Córdoba.
- Analizar su distribución territorial y los usos declarados.
- Contrastar su presencia con equipamientos, edificios LOD1 y otros datos de patrimonio público.
- Explorar posibles análisis de accesibilidad y cobertura territorial de dotaciones públicas, sin presuponer que todos los inmuebles sean equipamientos o estén destinados a uso ciudadano.

### Análisis pendiente

Comprobar los campos de identificación, titularidad, naturaleza y uso; el modo de consulta y filtrado por municipio; la existencia, tipo y precisión de las coordenadas o referencias de localización; la relación entre inmuebles y posibles parcelas o edificios; la fecha de referencia de cada registro; y las condiciones de reutilización de los distintos formatos. Será necesario distinguir la localización descriptiva de una geometría espacial utilizable.

## Centros culturales de Andalucía

**Estado:** Candidato  
**Organismo productor:** Consejería de Cultura, Patrimonio Histórico y Deporte  
**Temática:** Cultura y equipamientos  
**Ámbito de interés:** Municipio de Córdoba  
**Tipo de recurso:** API REST OpenAPI y descargas  
**Identificador interno propuesto:** `centros-culturales-andalucia`

### Descripción y acceso

Catálogo de centros culturales de Andalucía, con referencia a su ubicación y uso actual.

- [Ficha del conjunto de datos](https://www.juntadeandalucia.es/datosabiertos/portal/dataset/centros-culturales-de-andalucia).
- [Documentación OpenAPI](https://datos.juntadeandalucia.es/api/v0/cultural-centers-jda/openapi.json).

### Información conocida inicialmente

La ficha declara licencia CC BY 4.0, cobertura de Andalucía y actualización diaria. Ofrece recursos CSV, JSON y OpenAPI. El diccionario de datos del recurso CSV incluye, entre otros campos, nombre, tipo de unidad, dirección, municipio, provincia, código INE municipal, latitud, longitud, horario y página web.

### Interés potencial para Qurtuba GeoHub

- Representar la distribución de centros culturales en el municipio.
- Analizar la cobertura territorial de los equipamientos culturales por barrios y distritos.
- Relacionar los centros con población, tejido urbano, transporte público y otros equipamientos.
- Diferenciar tipologías de centros a partir de los atributos disponibles.

### Análisis pendiente

Verificar los tipos de centro incluidos, el significado y codificación de sus categorías, la integridad de las coordenadas, el sistema de referencia y la precisión posicional. Comprobar la consulta municipal, la correspondencia entre identificadores y la estabilidad de los registros, así como la coherencia entre ubicación, uso actual y estado de actividad.

## Bibliotecas y Centros de Documentación de Andalucía

**Estado:** Candidato  
**Organismo productor:** Consejería de Cultura, Patrimonio Histórico y Deporte  
**Temática:** Cultura, lectura y equipamientos públicos  
**Ámbito de interés:** Municipio de Córdoba  
**Tipo de recurso:** API REST OpenAPI y descargas  
**Identificador interno propuesto:** `bibliotecas-andalucia`

### Descripción y acceso

El conjunto publicado bajo el nombre «Bibliotecas y Centros de Documentación de Andalucía» recoge información básica de las instituciones inscritas en el registro correspondiente: nombre, dirección, provincia, municipio, estado, geolocalización y datos de contacto. Es el recurso enlazado por la ficha facilitada como «Bibliotecas públicas de Andalucía».

- [Ficha del conjunto de datos](https://www.juntadeandalucia.es/datosabiertos/portal/dataset/bibliotecas-publicas-de-andalucia).
- [Documentación OpenAPI](https://datos.juntadeandalucia.es/api/v0/libraries/openapi.json).

### Información conocida inicialmente

La ficha indica cobertura de Andalucía y actualización diaria. Ofrece recursos XML/Atom, RDF/XML, CSV, JSON y OpenAPI. El diccionario de datos del CSV incluye nombre, dirección, municipio, provincia, estado, tipología, latitud, longitud y datos de contacto. En la información del recurso CSV consultada, la licencia figura como «Consultar a la Consejería de Cultura»; por tanto, no debe darse por supuesta la licencia CC BY 4.0 para este conjunto.

### Interés potencial para Qurtuba GeoHub

- Cartografiar bibliotecas y centros de documentación del municipio.
- Analizar su distribución y cobertura por barrios, distritos y población residente.
- Estudiar accesibilidad peatonal y proximidad a otros equipamientos.
- Diferenciar bibliotecas públicas, centros de documentación y otras tipologías registradas.

### Análisis pendiente

Confirmar el alcance real de las tipologías incluidas y qué registros corresponden específicamente a bibliotecas públicas. Revisar la licencia aplicable y obtener aclaración del organismo productor antes de cualquier redistribución. Comprobar coordenadas, estados de actividad, duplicidades, datos de contacto y filtros municipales. Contrastar el inventario con otras fuentes oficiales o municipales.

## Lugares de Memoria Histórica

**Estado:** Candidato  
**Organismo productor:** Junta de Andalucía  
**Temática:** Memoria histórica y patrimonio  
**Ámbito de interés:** Municipio de Córdoba  
**Tipo de recurso:** API REST OpenAPI y descargas  
**Identificador interno propuesto:** `lugares-memoria-historica`

### Descripción y acceso

Conjunto de datos que recoge lugares relevantes desde el punto de vista de la memoria histórica en Andalucía. La ficha indica que para cada lugar se especifican nombre, provincia, latitud y longitud.

- [Ficha del conjunto de datos](https://www.juntadeandalucia.es/datosabiertos/portal/dataset/lugares-de-memoria-historica).
- [Buscador de APIs del Portal de Datos Abiertos](https://www.juntadeandalucia.es/datosabiertos/portal/aplicaciones/buscador-apis).

La ficha del conjunto ofrece un recurso OpenAPI, pero queda pendiente identificar y comprobar la URL directa de su especificación y las operaciones disponibles.

### Información conocida inicialmente

La ficha declara licencia CC BY 4.0, cobertura de Andalucía y actualización diaria. Publica recursos XML/Atom, RDF, CSV, JSON y OpenAPI. La descripción confirma la presencia de coordenadas geográficas en los registros.

### Interés potencial para Qurtuba GeoHub

- Identificar y representar lugares vinculados a la memoria histórica en Córdoba.
- Relacionar estos elementos con el patrimonio cultural, histórico y urbano.
- Incorporar una dimensión histórica y patrimonial a la exploración territorial.
- Facilitar análisis de proximidad, itinerarios temáticos y contextualización espacial, si la calidad de la localización lo permite.

### Análisis pendiente

Localizar la URL OpenAPI exacta y revisar sus operaciones. Verificar el inventario vigente, la naturaleza y categoría de cada lugar, la precisión de las coordenadas y su correspondencia con el espacio físico al que se refiere la declaración. Comprobar posibles cambios de denominación o régimen jurídico y la fecha de actualización efectiva.

## Museos y Colecciones Museográficas de Andalucía

**Estado:** Candidato  
**Organismo productor:** Consejería de Cultura, Patrimonio Histórico y Deporte  
**Temática:** Cultura, patrimonio y equipamientos  
**Ámbito de interés:** Municipio de Córdoba  
**Tipo de recurso:** API REST OpenAPI y descargas  
**Identificador interno propuesto:** `museos-andalucia`

### Descripción y acceso

Información básica sobre las instituciones inscritas en el Registro de Museos y Colecciones Museográficas de Andalucía. La ficha indica que recoge nombre del centro, dirección, provincia, municipio, estado y datos de contacto.

- [Ficha del conjunto de datos](https://www.juntadeandalucia.es/datosabiertos/portal/dataset/museos-de-andalucia).
- [Documentación OpenAPI](https://datos.juntadeandalucia.es/api/v0/museums/openapi.json).

### Información conocida inicialmente

La ficha declara licencia CC BY 4.0, cobertura de Andalucía y actualización diaria. Ofrece recursos XML/Atom, RDF/XML, CSV, JSON y OpenAPI. El diccionario de datos CSV incluye, entre otros campos, identificador, nombre, dirección, municipio, provincia, latitud, longitud, tipo de unidad, observaciones, horario de apertura y web.

### Interés potencial para Qurtuba GeoHub

- Cartografiar museos y colecciones museográficas en Córdoba.
- Analizar la distribución y accesibilidad de los equipamientos museísticos.
- Relacionar los centros con patrimonio, espacio público, transporte y otros equipamientos culturales.
- Incorporar información de tipología y horarios a posibles análisis de servicio y cobertura.

### Análisis pendiente

Comprobar el alcance del registro, las diferencias entre museos y colecciones museográficas, el estado de actividad, la validez y precisión de las coordenadas y la actualización de horarios y datos de contacto. Verificar filtros municipales, identificadores y posibles duplicidades con el conjunto de centros culturales.

## Oficinas de registro de documentos

**Estado:** Candidato  
**Organismo productor:** Junta de Andalucía  
**Temática:** Administración pública y servicios a la ciudadanía  
**Ámbito de interés:** Municipio de Córdoba  
**Tipo de recurso:** API REST OpenAPI y descargas  
**Identificador interno propuesto:** `oficinas-registro-andalucia`

### Descripción y acceso

Conjunto de datos de las oficinas de la Junta de Andalucía que cuentan con servicio de registro de documentos. Para cada oficina se recoge dirección, horario y coordenadas.

- [Ficha del conjunto de datos](https://www.juntadeandalucia.es/datosabiertos/portal/dataset/oficinas-de-registro-de-documentos).
- [Documentación OpenAPI](https://datos.juntadeandalucia.es/api/v0/registration-offices/openapi.json).

### Información conocida inicialmente

La ficha declara licencia CC BY 4.0, cobertura de Andalucía y actualización diaria. Ofrece recursos XML/Atom, RDF/XML, CSV, JSON y OpenAPI. La descripción del conjunto confirma que se publican dirección, horario y coordenadas.

### Interés potencial para Qurtuba GeoHub

- Localizar los puntos de atención y registro de la Administración autonómica en Córdoba.
- Analizar su distribución y accesibilidad desde los barrios y áreas residenciales.
- Comparar la cobertura territorial de servicios administrativos con otros equipamientos públicos.
- Incorporar información de horarios como atributo descriptivo, sujeto a verificación.

### Análisis pendiente

Verificar coordenadas y sistema de referencia, precisión posicional, horarios vigentes, estado operativo y posibles cambios de ubicación. Comprobar filtros municipales, identificadores, duplicidades con otros directorios administrativos y periodicidad real de actualización.

## Consideraciones comunes para el análisis de estos recursos

La existencia de una especificación OpenAPI permite plantear un proceso de consulta y captura reproducible, pero cada API debe auditarse individualmente antes de desarrollar un conector común. Como mínimo, el análisis posterior deberá:

1. Inspeccionar la especificación OpenAPI y documentar endpoints, parámetros, paginación, límites y formatos de respuesta.
2. Probar las operaciones de búsqueda y descarga con el filtro correspondiente al municipio de Córdoba, validando el código INE municipal cuando esté disponible.
3. Comprobar si la API devuelve coordenadas, geometrías o únicamente direcciones y referencias administrativas. No asumir que la presencia de latitud y longitud equivale a una geometría validada.
4. Verificar sistema de referencia, orden de ejes, valores nulos, rangos y calidad posicional. Si se generan geometrías a partir de coordenadas, documentar el proceso y los controles aplicados.
5. Revisar licencia y condiciones de reutilización en la ficha y en cada recurso descargable. La licencia de un conjunto no debe extrapolarse a otro, incluso si pertenecen al mismo portal u organismo.
6. Comprobar actualización, estabilidad de identificadores y diferencias entre versiones para poder detectar altas, modificaciones y bajas.
7. Evaluar solapamientos entre catálogos —especialmente centros culturales, bibliotecas y museos— para evitar duplicidades o interpretaciones erróneas al integrarlos.
8. Mantener la procedencia y la identificación de la fuente en cualquier dataset derivado.

La posible incorporación de estos recursos al catálogo, la definición de sus productos geográficos y su publicación siguen pendientes de evaluación. Su registro aquí no supone aprobación ni autoriza todavía su captura o integración en el pipeline.
