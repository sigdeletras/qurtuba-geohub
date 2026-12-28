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

