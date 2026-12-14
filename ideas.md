# Ideas

Notas breves de posibles funcionalidades, fuentes de datos y experimentos para Qurtuba Geohub. Este documento es un espacio de captura: incluir una idea aquí no implica que esté aprobada, priorizada ni planificada. Cuando alguna madure, se valorará su paso a un Issue y, si corresponde, al backlog de funcionalidades.

## Ficha municipal de Córdoba

Incorporar información de la ficha municipal del SIMA (IECA) como fuente para ofrecer una ficha sintética de Córdoba, con indicadores actualizados y contenidos del tipo «¿Sabías que...?» .

**Posible evolución para el laboratorio:** si se localizan datos con geometría y cobertura adecuadas, representarlos en el visor. Al cambiar la extensión o el nivel de zoom, mostrar tarjetas con indicadores calculados para el ámbito visible, por ejemplo número de colegios, edificios o árboles. La disponibilidad, granularidad y actualización de cada conjunto deberán comprobarse antes de definir los indicadores.

**Recurso:** [Ficha municipal de Córdoba — SIMA (código 14021)](https://www.juntadeandalucia.es/institutodeestadisticaycartografia/sima/ficha.htm?mun=14021).

## Datos de movilidad y transporte

Incorporar progresivamente datos estáticos y dinámicos sobre movilidad y transporte en Córdoba. Explorar fuentes que permitan integrar redes, paradas, líneas, horarios, incidencias y, cuando exista disponibilidad, posiciones o tiempos estimados en tiempo real.

**Posible evolución para el laboratorio:** combinar información de transporte con el visor para explorar cobertura y accesibilidad, visualizar servicios y analizar patrones de movilidad. Valorar formatos interoperables como GTFS para información estática y GTFS-RT u otras API para información dinámica, según lo que ofrezca cada operador o fuente.

**Análisis de movilidad con Big Data:** estudiar específicamente los conjuntos publicados por el Ministerio de Transportes en su portal Open Data de movilidad para extraer los registros o indicadores correspondientes a Córdoba y su entorno. A partir de ellos, explorar la creación de:

- **Cuadro de mando de movilidad:** indicadores agregados y gráficos sobre volumen y evolución temporal de los desplazamientos, distribución por periodos, relaciones origen-destino y otras dimensiones disponibles en los datos. La selección final dependerá de las variables, periodos y niveles de desagregación realmente publicados.
- **Mapa temático de apoyo:** representación cartográfica de los flujos de movilidad asociados a Córdoba, por ejemplo mediante relaciones origen-destino, mapas de flujos o coropletas, según la geometría y granularidad espacial disponible. El mapa podría permitir seleccionar ámbitos y consultar los indicadores relacionados en el cuadro de mando.

La propuesta se plantea como una experiencia de análisis territorial y visualización, no como una fuente de seguimiento de movilidad en tiempo real. Antes de concretarla habrá que revisar cobertura espacial y temporal, unidad de análisis, metodología de generación, restricciones de interpretación, licencia y condiciones de reutilización. También habrá que comprobar si los datos permiten distinguir movilidad municipal e intramunicipal o si su resolución solo permite determinados análisis supramunicipales.

**Fuentes para explorar:**

- [Open Data de movilidad — Ministerio de Transportes](https://www.transportes.gob.es/ministerio/proyectos-singulares/estudios-de-movilidad-con-big-data/opendata-movilidad).
- [NAP — Nodo de Acceso Nacional de transporte](https://nap.transportes.gob.es/).
- [Datos abiertos de transporte de la Junta de Andalucía](https://www.juntadeandalucia.es/datosabiertos/portal/catalogo-datos/transporte).
- [NAP DGT — Mapa de movilidad](https://nap.dgt.es/es/dataset/mapa-de-movilidad).
- [Catálogo Hermes RTIG — Visor Hermes (Tragsatec)](https://hermes.tragsatec.es/catalogo/es/group/visor-hermes-rtig).

El catálogo Hermes RTIG se incorpora como fuente externa para descubrir posibles conjuntos de datos geográficos de interés. En una fase posterior se revisarán sus fichas y metadatos para identificar recursos con cobertura de Córdoba y determinar si procede mantener una referencia externa, realizar una copia local autorizada o generar productos derivados. No se presupone que el catálogo ofrezca una API interoperable, descarga automatizada ni permisos de redistribución.

La disponibilidad de API, formatos, cobertura, frecuencia de actualización, condiciones de uso y posibilidad de reutilización está pendiente de revisión para cada recurso.

## Explotación y presentación de datos satelitales de Copernicus

Explorar la incorporación de datos de observación de la Tierra del programa Copernicus como fuente para análisis territoriales y ambientales de Córdoba. La idea contempla tanto la explotación de imágenes y productos satelitales como la presentación de resultados comprensibles dentro de Qurtuba GeoHub.

**Posibles líneas de trabajo:**

- Consultar y seleccionar imágenes Sentinel-1 y Sentinel-2 mediante catálogos STAC y servicios del Copernicus Data Space Ecosystem.
- Generar series temporales y composiciones de imágenes, aplicando máscaras de nubes y criterios de calidad.
- Calcular índices y variables derivadas para estudiar vegetación, humedad, superficies construidas, cambios de cobertura y otros fenómenos territoriales.
- Evaluar flujos de procesamiento reproducibles con openEO y herramientas abiertas como GDAL, Python y QGIS.
- Publicar los resultados como capas geoespaciales y productos derivados, acompañados de metadatos de procedencia, fecha, resolución, metodología y limitaciones.
- Diseñar visualizaciones comparativas y temporales, mapas temáticos y pequeños cuadros de mando que faciliten la interpretación de los resultados.

**Posible aplicación en Córdoba:** seguimiento de la evolución de la vegetación urbana y periurbana, análisis de cambios en la ocupación del suelo y exploración de indicadores ambientales. La selección de casos dependerá de la resolución espacial y temporal de los productos, la cobertura de nubes, la disponibilidad de datos y la validación necesaria.

La propuesta debe distinguir entre imágenes originales, productos procesados y resultados analíticos publicados por la plataforma. No se presupone que los datos satelitales se incorporen directamente al visor sin preparación, ni que todos los productos tengan resolución adecuada para análisis a escala de parcela o edificio.

**Fuentes y herramientas para explorar:**

- [Copernicus Data Space Ecosystem](https://dataspace.copernicus.eu/).
- [Copernicus Browser](https://browser.dataspace.copernicus.eu/).
- [Documentación de openEO](https://openeo.org/documentation/).
- [SatIndex para QGIS](https://plugins.qgis.org/plugins/satindex/).

## Módulo o apartado de skills geoespaciales

Valorar la creación de un módulo o apartado específico para reunir, documentar y presentar *skills* especializadas en tareas geoespaciales. El objetivo sería mostrar cómo se pueden estructurar procedimientos y conocimiento SIG reutilizable para asistir en trabajos de análisis, preparación de datos, desarrollo y publicación de información geográfica.

La primera skill que se incorporaría como referencia es **gis-grill**, ya disponible en el repositorio externo [sigdeletras/gis-skills](https://github.com/sigdeletras/gis-skills), en la ruta [skills/gis-grill/SKILL.md](https://github.com/sigdeletras/gis-skills/blob/master/skills/gis-grill/SKILL.md).

**Posible contenido del apartado:**

- Presentación de cada skill, objetivo, ámbito de aplicación y tipo de tareas para las que resulta adecuada.
- Enlace al repositorio de origen y a su documentación, manteniendo una única fuente de verdad para el contenido técnico.
- Requisitos, herramientas compatibles, instrucciones de uso y ejemplos de aplicación.
- Estado de madurez, versión, fecha de revisión, licencia y limitaciones conocidas.
- Organización progresiva por ámbitos, por ejemplo análisis espacial, ingeniería de datos geográficos, cartografía web, publicación de servicios y desarrollo SIG.

**Primera incorporación: gis-grill.** Presentarla como una skill de apoyo para iniciar y definir trabajos SIG mediante una entrevista estructurada sobre objetivos, datos, restricciones y resultados esperados. La skill guía la definición del trabajo antes de su ejecución; no debe describirse como un proceso de ejecución automática ni como una funcionalidad ya integrada en Qurtuba GeoHub.

El apartado podría encajar en el ámbito **Laboratorio**, como recurso de experimentación y transferencia de conocimiento. Su ubicación, alcance y posible integración funcional quedan pendientes de valorar. En una primera fase bastaría con una ficha descriptiva y enlaces al repositorio externo, sin duplicar ni modificar sus archivos.
