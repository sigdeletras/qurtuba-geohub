# Ideas

Notas breves de posibles funcionalidades, fuentes de datos y experimentos para Qurtuba Geohub. Este documento es un espacio de captura: incluir una idea aquí no implica que esté aprobada, priorizada ni planificada. Cuando alguna madure, se valorará su paso a un Issue y, si corresponde, al backlog de funcionalidades.

## Índice y seguimiento

Cada idea tiene un código fijo (`ID-001`, `ID-002`…) que se repite junto a su texto. La decisión, el estado y la clasificación se anotan solo en esta tabla. Revisada el 2027-01-02.

- **Decisión** (la toma el mantenedor): `Por decidir`, `Aceptada`, `Aplazada` o `Descartada`. Aceptar una idea no autoriza a implementarla: sigue haciendo falta su Issue y el procedimiento habitual.
- **Estado**: `No iniciada`, `Especificada` (especificación redactada, sin código), `En curso`, `Parcial` (una parte ya existe, sin trabajo en marcha para el resto) o `Implementada`.
- **Área** y **Tema**: valores de las etiquetas `area:` y `topic:` de los Issues, según [sus reglas](docs/development/issue-labels.md). El tema queda vacío (—) si ninguno aporta información.

Para añadir una idea, usa el siguiente código libre y crea su fila. Los códigos no se reutilizan ni se renumeran, aunque la idea se descarte.

| Código | Idea | Decisión | Estado | Área | Tema | Referencias y notas |
|---|---|---|---|---|---|---|
| ID-001 | Ficha municipal de Córdoba (SIMA) | Por decidir | No iniciada | `catalogo`, `plataforma` | — | — |
| ID-002 | Datos de movilidad y transporte | Por decidir | Parcial | `catalogo` | — | Publicadas redes y paradas (portal municipal y DERA). Faltan líneas, horarios (GTFS) y datos dinámicos |
| ID-003 | Cuadro de mando y mapa de movilidad con Big Data | Por decidir | No iniciada | `catalogo`, `plataforma` | `data-quality` | — |
| ID-004 | Datos satelitales de Copernicus | Por decidir | No iniciada | `catalogo` | `data-quality` | — |
| ID-005 | Apartado de skills geoespaciales | Por decidir | No iniciada | `plataforma` | `automation` | — |
| ID-006 | Modelos IFC de edificios (ref. BIMizer) | Por decidir | No iniciada | `gemelo` | `data-quality` | El LOD1 actual no genera IFC |
| ID-007 | Inventario de capas y trazabilidad (ref. MAPISTORIA) | Por decidir | Parcial | `catalogo`, `explorador`, `gemelo` | `data-quality` | La ficha ya muestra productor, licencia, atribución, origen y fecha. Faltan el inventario de fuentes y la comprobación de disponibilidad |
| ID-008 | Tratamiento visual de capas temáticas (ref. EveryCityMap) | Por decidir | No iniciada | `explorador` | `ux` | — |
| ID-009 | Cargar servicios WMS | Por decidir | No iniciada | `explorador` | — | — |
| ID-010 | Impresión y exportación a PDF | Por decidir | No iniciada | `explorador` | — | — |
| ID-011 | Descarga del proyecto para QGIS | Por decidir | No iniciada | `explorador` | — | — |
| ID-012 | Rutas de arquitectura contemporánea | Por decidir | No iniciada | `plataforma` | — | — |
| ID-013 | Comparador de ortofotografías históricas | Por decidir | No iniciada | `plataforma` | `data-quality` | — |
| ID-014 | Población por barrios | Por decidir | No iniciada | `catalogo`, `gemelo` | — | Relacionada: #180 |
| ID-015 | Evaluación conjunta de las ideas de aplicaciones | Por decidir | No iniciada | `plataforma` | — | Relacionadas: #157, #197 |
| ID-016 | Artículo: identidad visual | Por decidir | No iniciada | `cuaderno` | — | — |
| ID-017 | Artículo: buscador con CartoCiudad | Por decidir | Parcial | `cuaderno` | — | Borrador sin publicar: `content/cuaderno/buscador-cordoba-cartociudad.md` |
| ID-018 | Artículo: catálogo y tratamiento de las fuentes | Por decidir | No iniciada | `cuaderno` | — | — |
| ID-019 | Artículos: aplicaciones disponibles | Por decidir | No iniciada | `cuaderno` | — | — |
| ID-020 | Mejorar las descripciones de los datasets | Por decidir | Parcial | `catalogo` | `data-quality` | #185 resumió la presentación de los textos, no su contenido. #371: los 29 conjuntos y los 36 recursos municipales tienen texto nuevo (`docs/specs/catalogo-descripciones.md`). Pendientes los recursos de DERA, CDAU, ESPAND y OPEN RTA |
| ID-021 | Acceso «Ver en el visor» desde el catálogo | Aceptada | Implementada | `catalogo` | `ux` | «Visualizar en el visor» en cada recurso (`src/catalogo.ts`) y tema completo en #293 |
| ID-022 | Orden y jerarquía de los metadatos | Aceptada | Implementada | `catalogo` | `ux` | #357: la ficha muestra primero productor, fecha, licencia y ámbito (`docs/specs/catalogo-ficha-busqueda.md`) |
| ID-023 | Visibilidad de la fecha del dato | Aceptada | Implementada | `catalogo` | `ux`, `data-quality` | #357: listado y ficha etiquetan la fecha según la fuente y la ficha la explica. El panel Catálogo de los visores no cambia |
| ID-024 | Gemelo urbano: filtros | Aceptada | En curso | `gemelo` | — | #269. Filtros desde los gráficos integrados (PR #348); falta la zona dibujada |
| ID-025 | Gemelo urbano: carga de capas temáticas | Aceptada | Especificada | `explorador`, `gemelo` | — | #317, `docs/specs/cargar-tematica-panel.md` |
| ID-026 | Gemelo urbano: contadores de recursos cargados | Aceptada | Especificada | `gemelo` | — | #318, `docs/specs/indicadores-recursos-ambito.md` |
| ID-027 | Análisis por distancias | Aceptada | En curso | `explorador`, `gemelo` | — | #225. Red y cálculo aceptados; falta la herramienta, `docs/specs/area-influencia-herramienta.md` |
| ID-028 | Propuestas de uso y relaciones entre recursos | Por decidir | No iniciada | `catalogo` | `ux` | Relacionada: #160 |
| ID-029 | Mallas de población del IECA | Por decidir | No iniciada | `catalogo` | — | — |
| ID-030 | Servicios WFS como tipo de recurso | Por decidir | No iniciada | `catalogo` | — | — |
| ID-031 | Fichas de aplicaciones: versión, historial y próximos pasos | Aceptada | En curso | `plataforma` | `ux` | #351, `docs/specs/fichas-aplicaciones.md` |
| ID-032 | Vídeos cortos de difusión | Por decidir | No iniciada | `plataforma` | — | — |
| ID-033 | Canal de YouTube | Por decidir | No iniciada | `plataforma` | — | — |
| ID-034 | Comunidad en Discord | Por decidir | No iniciada | `plataforma` | — | — |
| ID-035 | Evaluación del flujo de desarrollo agéntico | Por decidir | No iniciada | `plataforma` | `automation` | Prevista para después de publicar la v1 |
| ID-036 | Piloto LOD2 y recreación realista con Claude y Blender | Por decidir | No iniciada | `gemelo`, `plataforma` | `data-quality` | Relacionadas: ID-006, ID-032 y #180 |
| ID-037 | Vista aérea 3D: mediciones sobre fachada | Por decidir | No iniciada | `visor-3d` | — | Publicada como «En estudio» en la ficha de la aplicación (#351) |

## ID-001 · Ficha municipal de Córdoba

Incorporar información de la ficha municipal del SIMA (IECA) como fuente para ofrecer una ficha sintética de Córdoba, con indicadores actualizados y contenidos del tipo «¿Sabías que...?» .

**Posible evolución para el laboratorio:** si se localizan datos con geometría y cobertura adecuadas, representarlos en el visor. Al cambiar la extensión o el nivel de zoom, mostrar tarjetas con indicadores calculados para el ámbito visible, por ejemplo número de colegios, edificios o árboles. La disponibilidad, granularidad y actualización de cada conjunto deberán comprobarse antes de definir los indicadores.

**Recurso:** [Ficha municipal de Córdoba — SIMA (código 14021)](https://www.juntadeandalucia.es/institutodeestadisticaycartografia/sima/ficha.htm?mun=14021).

## ID-002 · Datos de movilidad y transporte

Incorporar progresivamente datos estáticos y dinámicos sobre movilidad y transporte en Córdoba. Explorar fuentes que permitan integrar redes, paradas, líneas, horarios, incidencias y, cuando exista disponibilidad, posiciones o tiempos estimados en tiempo real.

**Posible evolución para el laboratorio:** combinar información de transporte con el visor para explorar cobertura y accesibilidad, visualizar servicios y analizar patrones de movilidad. Valorar formatos interoperables como GTFS para información estática y GTFS-RT u otras API para información dinámica, según lo que ofrezca cada operador o fuente.

**ID-003 · Análisis de movilidad con Big Data:** estudiar específicamente los conjuntos publicados por el Ministerio de Transportes en su portal Open Data de movilidad para extraer los registros o indicadores correspondientes a Córdoba y su entorno. A partir de ellos, explorar la creación de:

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

## ID-004 · Explotación y presentación de datos satelitales de Copernicus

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

## ID-005 · Módulo o apartado de skills geoespaciales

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

## ID-006 · BIMizer: exploración de edificios 3D y generación de modelos IFC

Analizar como referencia [BIMizer](https://bimizer.org/), una aplicación web que permite localizar edificios en un mapa 3D, consultar la procedencia de la información y descargar un modelo exterior en IFC cuando está disponible. Su propuesta combina geometría catastral, datos de elevación y cartografía abierta para ofrecer una representación tridimensional de referencia del entorno construido.

**Funcionalidades y enfoque observados:**

- Visor 3D territorial con búsqueda por dirección o referencia catastral y acceso a la ficha de cada edificio.
- Consulta de fuentes y procedencia por edificio.
- Inventario de cobertura por provincia y municipio, diferenciando la disponibilidad de geometría y de descarga IFC.
- Generación de modelos exteriores IFC a partir de huellas catastrales y, según el caso, datos de elevación IGN/PNOA.
- Descarga del modelo IFC como referencia para estudiar el entorno antes de iniciar un proyecto.
- Integración de fuentes estatales y locales: Catastro INSPIRE, PNOA LiDAR, límites administrativos IGN/CNIG, OpenStreetMap y, en determinados ámbitos, inventarios y planos municipales.

**Interés potencial para Qurtuba GeoHub:**

- Tomar como referencia el patrón de ficha de edificio con identificación explícita de fuentes, fecha, atributos, calidad y limitaciones.
- Explorar una representación 3D de edificios basada en los datos INSPIRE de Catastro y productos derivados de PNOA LiDAR, manteniendo la separación ya establecida entre PNOA como contexto y Catastro como capa analítica (ADR 0003).
- Valorar un inventario municipal de cobertura y calidad de los modelos, con indicadores de edificios procesables, datos ausentes y disponibilidad de productos derivados.
- Investigar la generación de modelos exteriores descargables en IFC para un ámbito piloto de Córdoba, como producto complementario al LOD1 visualizado actualmente.
- Documentar la trazabilidad del proceso de generación: fuentes y versiones, sistema de referencia, método de obtención de alturas y cotas, nivel de detalle, fecha de proceso y controles de calidad.

**Limitaciones y cautelas:**

Los IFC de BIMizer son modelos exteriores de referencia generados a partir de datos geográficos; no son los modelos BIM originales de los proyectos ni acreditan la geometría realmente ejecutada. La propia aplicación advierte que las alturas pueden ser estimadas y que los modelos no contienen interiores ni estructura. Por tanto, cualquier experiencia equivalente en Qurtuba debe etiquetar claramente el carácter aproximado del modelo, su nivel de detalle y la procedencia de cada atributo. No debe presentarse como BIM de proyecto ni como levantamiento fiable del edificio.

La generación de volúmenes o IFC exigiría comprobar la cobertura y calidad de las fuentes para Córdoba, la compatibilidad geométrica y vertical entre Catastro y PNOA, los métodos de asignación de alturas, los casos de edificios complejos y los controles de calidad. También deben revisarse las licencias y condiciones de reutilización de cada fuente y de los productos derivados antes de publicar o permitir descargas. La licencia de los datos de Catastro, PNOA y cualquier fuente municipal debe quedar documentada expresamente.

**Herramientas relacionadas:** [Modelizer](https://modelizer.xyz/) es un producto distinto, orientado al modelado y edición BIM con asistencia de IA y lenguaje natural, con funciones de integración con ChatGPT y Claude descritas como desarrollo. Puede seguirse como referencia de interacción BIM asistida, pero no forma parte del alcance de esta idea de catálogo y visualización territorial.

**Estado:** idea exploratoria. No implica aprobar la generación de IFC, ampliar el piloto LOD1, modificar la arquitectura ni incorporar una nueva funcionalidad al backlog. Cualquier evolución deberá valorarse mediante un caso de uso acotado y una comprobación previa de datos, licencias y viabilidad técnica.

**Referencias:**

- [BIMizer — Catastro BIM de España, mapa 3D y descargas IFC](https://bimizer.org/catastro-bim/).
- [BIMizer — fuentes y cobertura](https://bimizer.org/).
- [Catastro — servicios INSPIRE de cartografía catastral](https://www.catastro.hacienda.gob.es/webinspire/index.html).
- [IGN — PNOA LiDAR y productos derivados](https://pnoa.ign.es/pnoa-lidar/).
- [Modelizer — modelado BIM asistido por IA](https://modelizer.xyz/).

## ID-007 · MAPISTORIA: inventario de capas y trazabilidad de fuentes

Analizar [MAPISTORIA](https://mapistoria.com/) como referencia para la agregación y visualización de información territorial procedente de múltiples administraciones y proveedores. Su principal interés para Qurtuba GeoHub es la forma en que documenta la procedencia de cada capa y hace visible el estado de sus datos, además de integrarlos en un visor común.

La página [Qué es MAPISTORIA](https://mapistoria.com/que-es?temas=1) presenta un inventario de 69 capas y explica para cada una su ámbito territorial, organismo o proveedor, conjunto de datos o servicio de origen, licencia y condiciones de atribución. También comunica la fecha u hora de actualización y el estado de disponibilidad, diferenciando información actualizada, desfasada y sin datos. La plataforma declara expresamente que no es un servicio oficial, aunque agregue datos oficiales y abiertos, y que cada conjunto conserva las condiciones de reutilización de su fuente.

**Aspectos funcionales que merece la pena estudiar:**

- **Inventario público de capas y fuentes:** relación navegable de las capas disponibles, con una ficha de procedencia asociada a cada una.
- **Identificación de productor y fuente original:** organismo responsable, nombre del conjunto, portal, servicio o API de procedencia y, cuando exista, enlace directo al recurso.
- **Cobertura territorial:** indicación de los municipios o ámbitos para los que existe información, sin asumir que todas las capas tienen cobertura homogénea.
- **Vigencia y disponibilidad:** fecha de la última actualización conocida, momento de consulta o descarga y estado operativo del recurso.
- **Licencia y atribución:** condiciones de reutilización específicas de cada fuente, visibles junto a la información que se representa.
- **Método y limitaciones:** explicación de cómo se obtiene o integra la información y advertencias cuando el dato no está disponible, está desactualizado o no cubre el ámbito consultado.
- **Contextualización en el visor:** posibilidad de pasar de la capa cartográfica a su ficha de información y procedencia sin perder el contexto territorial.

**Interés potencial para Qurtuba GeoHub:**

La referencia puede ayudar a definir un modelo de trazabilidad que conecte el catálogo de datos con las capas del visor. No bastaría con mostrar una atribución genérica al pie del mapa: el usuario debería poder identificar qué conjunto de datos está viendo, quién lo produce, dónde se publica, cuándo se actualizó y bajo qué condiciones puede reutilizarlo.

Se propone explorar una ficha de fuente asociada a cada dataset y, cuando una capa combine varios conjuntos o productos derivados, documentar también las relaciones entre ellos. Conviene distinguir explícitamente:

- **Productor:** organismo que genera o mantiene el dato.
- **Distribuidor o proveedor:** entidad o portal desde el que se obtiene.
- **Recurso de origen:** fichero, servicio, API, catálogo o endpoint concreto.
- **Dataset publicado en Qurtuba:** copia, subconjunto o referencia que se incorpora al catálogo.
- **Capa del visor:** representación o servicio que consume el usuario.
- **Producto derivado:** resultado de procesos de transformación, agregación o análisis realizados por Qurtuba.

**Información mínima que se podría documentar por fuente o recurso:**

- Identificador, título y descripción.
- Productor, distribuidor y contacto, cuando estén disponibles.
- URL del catálogo, ficha original y recurso de descarga o servicio.
- Cobertura geográfica y extensión temporal.
- Fecha de publicación, fecha de actualización declarada y última comprobación realizada por Qurtuba.
- Frecuencia de actualización prevista, si se conoce.
- Formato, sistema de referencia y tipo de acceso.
- Licencia, condiciones de uso y texto de atribución.
- Método de obtención e integración, transformaciones aplicadas y relación con los productos derivados.
- Estado de disponibilidad y observaciones sobre calidad, vigencia o limitaciones.

**Posible evolución funcional:** incorporar al catálogo un apartado o panel «Fuentes y método» y permitir acceder a él desde la ficha del dataset y desde la consulta de una capa en el visor. En una fase posterior, se podría publicar un inventario de fuentes con indicadores de cobertura, disponibilidad y actualización. El estado operativo debería proceder de comprobaciones reales y tener fecha de verificación; no debe confundirse la fecha de consulta de Qurtuba con la fecha de actualización del organismo productor.

La idea complementa el enfoque del catálogo municipal simplificado: comenzar con pocos datasets y metadatos mínimos, pero conservar desde el principio la relación con sus fuentes originales. No implica desarrollar un sistema de monitorización en tiempo real ni incorporar las 69 capas de MAPISTORIA. La selección, profundidad de metadatos y automatización se decidirán según las necesidades y capacidad de mantenimiento de Qurtuba.

**Estado:** referencia exploratoria, especialmente relevante para el diseño del catálogo, las fichas de datasets y la identificación de fuentes. No modifica las especificaciones ni el modelo de datos aprobado.

**Referencias:**

- [MAPISTORIA — Qué es y cómo documenta sus datos](https://mapistoria.com/que-es?temas=1).
- [MAPISTORIA — Visor territorial](https://mapistoria.com/mapa?temas=1).

## ID-008 · Reconstrucción visual de capas temáticas de la ciudad

Explorar como referencia visual una aplicación que permite contemplar la ciudad mediante distintas capas temáticas, con un tratamiento gráfico muy cuidado. El interés principal es el nivel visual y la forma de combinar capas y temas sobre el territorio.

**Referencia:** [EveryCityMap — Madrid (tema wash, lente mobility)](https://everycitymap.com/studio/madrid?theme=wash&poi=0&lens=mobility#artworkz=VY9BjsMgFEPv4jUThUJJwg1mN5obUEKbr5L8KKBGbZW7F5Zdfuvbfn7jEbZEvMBKAU_5-TvCYnbjRiMEkg9LgP1-e1DYqxaXG-yPaswwnFvdngWiy7C6bbQ0vRyUNr0xg8CLeS5O2XTadLo7SanVqRe4BLdRDWkFVsp-glU1hfleIHaXpoIw81gIoCrOGp2vRyWbeP9jgr26mEIxhSVVcr5QLDNwCLi0Bp__XSYu7UVI-RnrmuP4AA).

**Posible evolución para el laboratorio:** estudiar qué elementos visuales y de interacción podrían trasladarse a Qurtuba GeoHub para representar capas temáticas de Córdoba, siempre respetando la arquitectura estática y los motores aprobados por ADR. La idea queda como inspiración de diseño, pendiente de revisar la aplicación de referencia, sus licencias y sus condiciones de uso; no implica adoptar su tecnología ni copiar su contenido.


## Notas rápidas de evolución y contenidos — 2 de enero de 2027

Registro de ideas y tareas para revisar. Su inclusión no implica aprobación, priorización ni compromiso de implementación.

### Herramientas nuevas para el visor

- **ID-009** · Incorporar una opción para cargar servicios WMS.
- **ID-010** · Valorar una herramienta de impresión y exportación a PDF.
- **ID-011** · Valorar herramientas de descarga del proyecto para QGIS.

### Aplicaciones y experiencias temáticas

- **ID-012** · **Rutas de arquitectura contemporánea:** aplicación de narrativa cartográfica para recorrer y conocer ejemplos de arquitectura contemporánea en Córdoba, con Rafael de la Hoz como posible caso inicial.
- **ID-013** · **Comparador de ortofotografías históricas:** aplicación para comparar ortofotografías de distintas fechas y explorar la georreferenciación de cartografía histórica (por ejemplo, el mapa de los franceses y el denominado mapa del Casañal; nombres y fuentes pendientes de confirmar).
- **ID-014** · **Población por barrios:** aplicación basada en datos municipales de población desagregados por barrios. Valorar su posterior integración como temática o indicador en el gemelo urbano 3D.
- **ID-015** · Revisar y evaluar conjuntamente las ideas de aplicaciones ya registradas, atendiendo a disponibilidad de datos, interés territorial, viabilidad técnica y encaje con el catálogo.

### Artículos para el Cuaderno

Preparar artículos que documenten y expliquen:
- **ID-016** · La identidad visual de Qurtuba GeoHub.
- **ID-017** · El buscador geográfico basado en CartoCiudad.
- **ID-018** · El catálogo de datos y el tratamiento de las fuentes.
- **ID-019** · Cada una de las aplicaciones actualmente disponibles.

### Catálogo de datos

- **ID-020** · Revisar y mejorar las descripciones de los datasets, incorporando contexto y posibilidades de uso.
- **ID-021** · Añadir un acceso explícito del tipo «Ver en el visor» cuando exista una capa asociada.
- **ID-022** · Revisar el orden y la jerarquía visual de los metadatos en las fichas.
- **ID-023** · Dar mayor visibilidad a la fecha del dato o de actualización, diferenciándola de otras fechas cuando sea necesario.

### Evolutivos pendientes

- **Gemelo urbano:**
  - **ID-024** · Revisar filtros.
  - **ID-025** · Revisar la carga de capas temáticas.
  - **ID-026** · Revisar los contadores de recursos cargados.
- **ID-027** · **Análisis por distancias:** revisar el cálculo y la presentación de resultados basados en distancias.
- **ID-028** · **Catálogo:** estudiar propuestas de usos agrupadas por temáticas y relaciones entre recursos, para facilitar la exploración de conjuntos relacionados.

### Nuevos recursos de datos

- **ID-029** · Mallas de población del IECA.
- **ID-030** · Servicios WFS como posible tipo de recurso a incorporar o documentar. Identificar servicios concretos, cobertura, licencia y condiciones de acceso antes de su alta.

### ID-031 · Fichas de aplicaciones

Revisar las fichas para orientarlas más claramente a lo que el usuario puede hacer con cada aplicación. Valorar la incorporación de:
- Código o identificador de versión.
- Changelog o historial de cambios.
- Próximos evolutivos e ideas relacionadas, diferenciando claramente lo planificado de lo meramente propuesto.

### Difusión y comunidad

- **ID-032** · Preparar vídeos cortos para mostrar funcionalidades, datos y casos de uso.
- **ID-033** · Valorar la creación o activación de un canal de YouTube.
- **ID-034** · Valorar un canal o espacio de comunidad en Discord.



## ID-035 · Evaluación y mejora del flujo de desarrollo agéntico

Tras el lanzamiento de la primera versión estable de Qurtuba GeoHub, realizar una evaluación retrospectiva del proceso de desarrollo asistido por IA para identificar mejoras en la metodología SDD, la selección de herramientas y modelos, la organización del trabajo y los mecanismos de control. El análisis debe abarcar el ciclo completo, no solo la calidad del código generado.

**Objetivo:** convertir la experiencia acumulada durante la construcción de la v1 en evidencias y propuestas concretas para que las siguientes iteraciones sean más eficientes, previsibles y mantenibles, sin reducir la calidad técnica, la trazabilidad ni la supervisión humana.

### Ámbitos de análisis

- **Skills y procedimientos:** inventariar las skills que han intervenido, cuándo se han utilizado y qué aportación han tenido. Detectar usos innecesarios, solapamientos, carencias y tareas repetitivas que podrían justificar una nueva skill o la mejora de una existente. Distinguir entre skills disponibles, invocadas y realmente útiles.
- **Modelos y proveedores:** identificar los modelos utilizados en cada tipo de tarea y valorar su idoneidad para análisis, especificación, programación, depuración, revisión, validación y documentación. Considerar calidad del resultado, correcciones humanas, latencia, límites de contexto, disponibilidad y coste. No atribuir un resultado a un modelo si no existe registro fiable de esa utilización.
- **Flujo de desarrollo:** reconstruir las fases efectivas desde el registro del Issue hasta la integración de la PR. Localizar esperas, bloqueos, retrabajo, cambios de alcance, validaciones repetidas, dependencias y pasos que hayan ralentizado o detenido el trabajo.
- **Issues:** evaluar la claridad y suficiencia de sus descripciones, contexto, alcance, exclusiones, criterios de aceptación, dependencias y evidencias. Identificar qué información inicial evita preguntas e iteraciones posteriores y qué contenido resulta redundante.
- **Pull Requests:** analizar tipologías, tamaño, número de archivos y cambios, duración hasta la integración, rondas de revisión, correcciones solicitadas, fallos de CI y causas de bloqueo. Valorar si la granularidad de las PR facilita la revisión humana y el trabajo de los agentes.
- **GitHub como soporte del desarrollo agéntico:** revisar el aprovechamiento de Issues, formularios, etiquetas, Projects, PR, plantillas, GitHub Actions, checks, artefactos, búsquedas, enlaces de trazabilidad y automatizaciones. Identificar capacidades infrautilizadas y automatizaciones seguras que reduzcan coordinación manual.
- **Validación y control humano:** comprobar qué defectos detectan los tests y la CI, cuáles aparecen en revisión humana o validación independiente y cuáles llegan a fases posteriores. Evaluar la relación entre nivel L0/L1/L2, controles aplicados y resultados.
- **Documentación y continuidad:** valorar la trazabilidad entre Issue, feature_list.json, especificación, ADR, PR y PROGRESS.md; detectar duplicidades, información desactualizada y pérdidas de contexto entre sesiones.

### Método y evidencias

Construir una línea base a partir de la información disponible en GitHub y en los registros de desarrollo: Issues y sus eventos, PR y revisiones, commits, ejecuciones de Actions, incidencias de CI, estados del backlog, documentación y registros de uso de agentes o skills cuando existan. Combinar métricas cuantitativas con una revisión cualitativa de una muestra representativa de tareas sencillas, features convencionales y cambios complejos.

Indicadores posibles:

- Tiempo transcurrido entre apertura, autorización, inicio de implementación, primera PR, resolución de bloqueos y merge.
- Tiempo de espera frente a tiempo de trabajo activo, cuando pueda distinguirse con evidencia.
- Número de iteraciones de implementación y revisión, comentarios de cambios y actualizaciones de PR.
- Frecuencia y duración de fallos de CI, causas recurrentes y número de ejecuciones hasta superar los checks.
- Tamaño y distribución de las PR por tipología y nivel de cambio.
- Skills y modelos utilizados por tarea, tasa de reutilización y valoración de utilidad, si hay registros suficientes.
- Retrabajo atribuible a requisitos incompletos, especificaciones ambiguas, errores de implementación o validaciones insuficientes.

Las métricas deben interpretarse con contexto: el tiempo de una PR puede incluir esperas humanas, y el tamaño de un diff no representa por sí solo su complejidad. No se debe equiparar actividad registrada con esfuerzo real ni inventar tiempos, costes o atribuciones que no puedan reconstruirse. Si faltan datos, señalar la limitación y proponer una instrumentación ligera para las siguientes iteraciones, evitando registrar cada interacción rutinaria.

### Resultados esperados

- Diagnóstico del flujo actual, con fortalezas, fricciones y causas principales de bloqueo o retrabajo.
- Matriz de adecuación de modelos y herramientas por tipo de tarea, basada en evidencias y con sus limitaciones.
- Inventario de skills utilizadas y propuestas justificadas de creación, consolidación o retirada.
- Recomendaciones para mejorar formularios y plantillas de Issues y PR, así como los criterios de aceptación y la información de validación.
- Propuestas de mejora en GitHub: etiquetas, vistas de Projects, automatizaciones, workflows, checks y trazabilidad entre artefactos.
- Ajustes propuestos al procedimiento SDD y a la clasificación L0/L1/L2, sin rebajar controles de calidad ni aprobación humana.
- Hoja de ruta priorizada de mejoras, diferenciando cambios de bajo esfuerzo, experimentos y decisiones que requieran revisión o ADR.

### Criterios de aplicación

La evaluación se realizará después de disponer de una v1 publicada y de un volumen de trabajo suficiente para observar patrones. Las recomendaciones no se aplicarán automáticamente: se contrastarán con el mantenedor y, cuando afecten a procedimientos normativos, arquitectura, permisos o controles, se tramitarán mediante la documentación, Issue y PR correspondientes. Las conclusiones deberán distinguir datos observados, interpretaciones e hipótesis.

**Estado:** idea de evaluación posterior al lanzamiento de la v1. No modifica el flujo de desarrollo vigente ni aprueba nuevas skills, modelos, herramientas o automatizaciones.

## ID-036 · Piloto LOD2 y recreación realista con Claude y Blender

Experimento de **Laboratorio** para reconstruir en LOD2 (edificios con la forma de sus cubiertas) una plaza o manzana del casco histórico a partir de datos públicos, y usar ese modelo en Blender, con asistencia de Claude, para producir una recreación realista. Ámbito inicial propuesto: la plaza de la Corredera y su entorno.

**Alcance propuesto:**

- Generar el LOD2 con las huellas de Catastro INSPIRE y la nube de puntos PNOA-LiDAR, por ejemplo con [roofer](https://github.com/3DBAG/roofer), conservando coordenadas, alturas y referencia catastral.
- Preparar en Blender la escena, los materiales y las cámaras, y obtener un vídeo corto.
- Publicar en Cuaderno un artículo con el método, las fuentes y las limitaciones.

**Interés:** el valor principal está en el modelo georreferenciado y en un método abierto y reproducible, no solo en el vídeo. El LOD2 podría servir después para estudiar sombras y soleamiento, potencial solar de cubiertas o impacto visual. Llevarlo al Gemelo urbano sería una fase posterior e independiente, de nivel L2.

**Limitaciones y cautelas:**

- Ni Catastro ni PNOA describen las fachadas. Lo que se complete con fotografías, reglas o IA debe rotularse como recreación.
- Falta confirmar que las hojas de la tercera cobertura LiDAR (5 puntos/m² o más) están disponibles para Córdoba.
- Hay que comprobar la compatibilidad vertical entre fuentes y las licencias de los productos derivados.

**Fuera de alcance:** el casco histórico completo y Unreal Engine. Una experiencia interactiva de Unreal en la web requeriría en la práctica un servidor con GPU, incompatible con la arquitectura estática (ADR 0001).

**Criterio para parar:** si las cubiertas LOD2 no mejoran claramente el LOD1 actual al contrastarlas con la ortofoto y el LiDAR, se documenta el aprendizaje y se cierra.

**Estado:** idea exploratoria. No autoriza su implementación ni incorpora dependencias o cambios de arquitectura.

**Referencias:**

- [IGN — PNOA-LiDAR, tercera cobertura](https://pnoa.ign.es/pnoa-lidar/tercera-cobertura).
- [Anthropic — Claude for Creative Work (conector de Blender)](https://www.anthropic.com/news/claude-for-creative-work).

## ID-037 · Mediciones sobre fachada

Valorar herramientas propias para medir sobre las fachadas en la Vista aérea 3D, que declaren qué garantía ofrecen.
