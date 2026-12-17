# Referencias de IA geoespacial e inteligencia territorial

> **Uso interno del proyecto.** Registro de investigación y vigilancia tecnológica. Las aplicaciones descritas son referencias externas y oportunidades de experimentación; no forman parte de las capacidades implementadas ni constituyen decisiones aprobadas para Qurtuba GeoHub.

- **Fuente principal:** [Architect AI Solutions — Blog, Denis Berroeta](https://denissebastian.github.io/architect-ai-solutions/blog/).
- **Fecha de revisión del índice:** 2026-12-16.
- **Ámbito:** 15 publicaciones sobre IA geoespacial, teledetección, geocodificación, indicadores territoriales, análisis espacial y arquitectura de datos.

## 1. Objetivo y criterios de lectura

Identificar patrones metodológicos y aplicaciones que puedan inspirar experimentos reproducibles en Qurtuba GeoHub, plataforma abierta de información geoespacial sobre Córdoba.

La revisión busca responder a cuatro preguntas:

1. ¿Qué problema territorial o geoespacial aborda cada trabajo?
2. ¿Qué método, datos y componentes técnicos utiliza?
3. ¿Qué adaptación tendría sentido en el contexto de Córdoba y de la arquitectura actual?
4. ¿Qué condiciones, dependencias o riesgos habría que resolver antes de experimentar?

Se distingue entre:

- **Hecho de la referencia:** información descrita en el artículo o en la ficha del índice.
- **Lectura para Qurtuba:** interpretación y posible transferencia metodológica.
- **Propuesta:** línea que podría estudiarse, sin autorización implícita para implementarla.

La profundidad de revisión no es idéntica en todas las entradas. Cuando la descripción procede del resumen del índice y no de una inspección completa del artículo, se indica expresamente.

## 2. Síntesis ejecutiva

Las oportunidades con mayor interés para Qurtuba son:

1. **Consulta y descubrimiento de datos mediante lenguaje natural**, con generación controlada de consultas espaciales y resultados sincronizados en mapa y tabla.
2. **Indicadores de bienestar y condiciones urbanas**, con metodología transparente, normalización, agregación territorial y comparación entre barrios.
3. **Observación multitemporal del territorio**, mediante teledetección, clasificación y detección de cambios.
4. **Segmentación asistida de imágenes**, como apoyo a la extracción y revisión de objetos urbanos.
5. **Pipelines reproducibles de inteligencia territorial**, que conecten adquisición, preprocesamiento, modelización, agregación y publicación.
6. **Geocodificación con control explícito de calidad**, como referencia para evolucionar el buscador geográfico existente.

Estas líneas son complementarias, pero no deben convertirse en un único desarrollo. Conviene tratarlas como experimentos independientes, con datos, criterios de validación y resultados propios.

## 3. Catálogo de publicaciones

### 3.1. Detección de incendios y optimización de cámaras

**Artículo:** [Where to place cameras to spot and locate wildfires in Algarrobo](https://denissebastian.github.io/architect-ai-solutions/blog/wildfire-detection-algarrobo/)

- **Fecha:** 2026-12-15.
- **Temas:** visibilidad, optimización de emplazamientos, análisis del relieve, triangulación y resiliencia de redes de cámaras.
- **Método descrito:** evaluación de sitios candidatos, líneas de visión considerando terreno y obstáculos, combinación de observaciones desde varias cámaras y simulación de pérdida de equipos y niebla. El artículo describe una aplicación que ejecuta cálculos en navegador mediante WebAssembly y Rust.
- **Lectura para Qurtuba:** patrón transferible a estudios de visibilidad urbana, cobertura de observación y emplazamiento de sensores. En Córdoba podrían estudiarse, por ejemplo, la visibilidad desde puntos elevados o la cobertura visual de determinados espacios.
- **Requisitos y cautelas:** modelo de elevaciones y superficies de obstáculos adecuados, alturas de observación, definición del objetivo, incertidumbre angular y contraste de campo. La visibilidad geométrica no equivale por sí sola a detección efectiva.
- **Interés:** alto como referencia metodológica; caso de uso específico por seleccionar.

### 3.2. Geocodificación y normalización de direcciones

**Artículo:** [From Messy Addresses to Useful Maps: Local Geocoding in Chile](https://denissebastian.github.io/architect-ai-solutions/blog/tachyon-chile-address-geocoding/)

- **Fecha:** 2026-12-11.
- **Temas:** normalización contextual, resolución de calles, geocodificación, interpolación y control de calidad.
- **Método descrito:** pipeline que combina reglas editables de normalización, análisis de componentes de dirección, similitud textual, validación contra unidades territoriales, búsqueda de candidatos e interpolación de números de portal. El artículo describe Tachyon como motor de geocodificación y una aplicación de escritorio para operar y revisar lotes.
- **Lectura para Qurtuba:** referencia directa para evaluar la calidad del buscador geográfico existente, especialmente la normalización de abreviaturas, desambiguación de vías, coherencia territorial y comunicación de la precisión del resultado.
- **Requisitos y cautelas:** nomenclátor y direcciones de referencia, reglas locales, métricas de evaluación, trazabilidad de correcciones y separación entre coordenadas exactas, interpoladas y aproximadas. Una similitud textual alta no demuestra que la localización sea correcta.
- **Interés:** alto como referencia técnica; no se propone crear un geocodificador paralelo.

### 3.3. Clasificación y enrutamiento de solicitudes mediante un modelo local

**Artículo:** [A local decision-model prototype for highway requests](https://denissebastian.github.io/architect-ai-solutions/blog/laya-local-decision-model-highway-requests/)

- **Fecha:** 2026-10-08.
- **Temas:** clasificación de solicitudes, NLP, modelos locales y apoyo a decisiones.
- **Método descrito en el índice:** prototipo de decisión en dos etapas para solicitudes relacionadas con carreteras, con conjunto de entrenamiento y evaluación independiente, y previsión de supervisión humana.
- **Lectura para Qurtuba:** patrón aplicable a la clasificación asistida de incidencias territoriales, siempre que existan datos autorizados y categorías operativas definidas. La georreferenciación permitiría añadir reglas espaciales para asignar incidencias a barrios o ámbitos de gestión.
- **Requisitos y cautelas:** corpus representativo, taxonomía acordada, evaluación de errores por categoría, control de sesgos y revisión humana. No debe automatizar decisiones administrativas ni sustituir los procedimientos responsables.
- **Profundidad de revisión:** resumen del índice; detalles del modelo pendientes de inspección.
- **Interés:** medio, condicionado a disponer de un caso de uso y datos adecuados.

### 3.4. Descubrimiento de datasets y generación de cartografía mediante GeoSQL

**Artículo:** [A local experiment in which an AI agent discovers a PostGIS dataset](https://denissebastian.github.io/architect-ai-solutions/blog/geosql-chile-census-agentic-mapping/)

- **Fecha:** 2026-07-17.
- **Temas:** agentes, PostGIS, descubrimiento de datos, SQL espacial y cartografía.
- **Método descrito:** un agente descubre un conjunto de datos, valida SQL espacial y produce un mapa censal interpretable mediante Dekart.
- **Lectura para Qurtuba:** oportunidad para conectar el catálogo de datos abiertos y los metadatos de las capas con un asistente capaz de identificar datasets adecuados, explicar sus variables y proponer consultas espaciales.
- **Requisitos y cautelas:** catálogo y esquema de datos legibles por máquina, permisos mínimos, SQL de solo lectura, validación de tablas/columnas/funciones, límites de coste y tamaño, y revisión de resultados. La consulta generada debe ser inspeccionable y explicable.
- **Interés:** muy alto como línea de experimentación.

### 3.5. Decisión territorial multiagente y análisis multicriterio

**Artículo:** [A territorial decision-support pilot combining AHP and agent profiles](https://denissebastian.github.io/architect-ai-solutions/blog/mirofish-ahp-multiagent-wind-siting/)

- **Fecha:** 2026-06-02.
- **Temas:** AHP, agentes, construcción de escenarios y aptitud territorial.
- **Método descrito:** piloto de apoyo a la decisión que combina perfiles de agentes, análisis jerárquico y escenarios para estudiar la localización de instalaciones eólicas.
- **Lectura para Qurtuba:** referencia para un laboratorio de escenarios de localización de equipamientos, infraestructura verde u otras dotaciones, combinando restricciones espaciales y criterios ponderados.
- **Requisitos y cautelas:** criterios explícitos, escalas comparables, normalización, justificación de ponderaciones, análisis de sensibilidad y presentación de alternativas. Los agentes pueden ayudar a explorar argumentos, pero no deben ocultar ni decidir los pesos ni presentar una preferencia como verdad objetiva.
- **Profundidad de revisión:** resumen del índice; diseño y evaluación multiagente pendientes de inspección detallada.
- **Interés:** alto como experimento metodológico, no como automatización de decisiones.

### 3.6. Detección de cambios con modelos fundacionales geoespaciales

**Artículo:** [A doctoral research agenda for scalable, transferable, and interpretable change detection](https://denissebastian.github.io/architect-ai-solutions/blog/geospatial-foundation-models-chile-change-detection/)

- **Fecha:** 2026-05-01.
- **Temas:** teledetección, deep learning, modelos fundacionales y detección de cambios.
- **Método descrito en el índice:** agenda de investigación sobre detección de cambios transferible e interpretable en paisajes diversos.
- **Lectura para Qurtuba:** línea para detectar transformaciones de cobertura vegetal, expansión urbana, cambios en superficies impermeables o alteraciones del periurbano de Córdoba.
- **Requisitos y cautelas:** imágenes comparables, corrección atmosférica y geométrica, control de nubes, resolución y fechas, definición de clases de cambio y validación con referencias independientes. Los cambios espectrales no deben interpretarse automáticamente como cambios reales de uso del suelo.
- **Profundidad de revisión:** resumen del índice; arquitectura y resultados experimentales pendientes de inspección.
- **Interés:** alto, condicionado a la selección de una pregunta territorial concreta.

### 3.7. Pipeline local de geocodificación con LLM y PostGIS

**Artículo:** [A functional prototype combining deterministic parsing, local LLMs and PostGIS validation](https://denissebastian.github.io/architect-ai-solutions/blog/geo-llm-local-geocoding-pipeline-chile/)

- **Fecha:** 2026-03-15.
- **Temas:** LLM local, normalización, geocodificación y validación espacial.
- **Método descrito en el índice:** combinación de parsing determinista, modelos locales, validación en PostGIS, similitud de nombres de calles y monitorización de lotes.
- **Lectura para Qurtuba:** referencia complementaria al artículo de Tachyon para estudiar qué tareas requieren reglas deterministas y cuáles pueden beneficiarse de un modelo de lenguaje. La validación espacial debe seguir siendo explícita.
- **Requisitos y cautelas:** evaluación comparativa frente a reglas sin LLM, tratamiento de ambigüedades, registro de decisiones y separación de estimaciones y resultados confirmados.
- **Interés:** alto como referencia para el buscador, sin duplicar la línea de geocodificación.

### 3.8. Segmentación de imágenes con instrucciones

**Artículo:** [GeoSAM3: text, point and example prompts for object extraction](https://denissebastian.github.io/architect-ai-solutions/blog/geosam3-r-satellite-segmentation/)

- **Fecha:** 2026-02-01.
- **Temas:** visión artificial, segmentación, teledetección e interacción mediante prompts.
- **Método descrito en el índice:** extracción de objetos en imágenes aéreas y satelitales mediante instrucciones textuales, puntos y ejemplos, con un flujo de trabajo en R.
- **Lectura para Qurtuba:** prototipo de segmentación asistida para copas de árboles, edificios, láminas de agua u otras clases de interés urbano. El resultado podría convertirse en una capa candidata para revisión, no en cartografía oficial automática.
- **Requisitos y cautelas:** disponibilidad y licencia del modelo, resolución y calidad de imagen, clases soportadas, coste computacional y validación de geometrías. Debe medirse precisión y exhaustividad con muestras etiquetadas.
- **Profundidad de revisión:** resumen del índice; compatibilidad, licencia y rendimiento del modelo pendientes de verificación.
- **Interés:** alto como demostrador de IA aplicada a imágenes.

### 3.9. Indicadores territoriales de seguridad

**Artículo:** [MBHT Security Dimension: police cases and interpretable indicators](https://denissebastian.github.io/architect-ai-solutions/blog/mbht-security-indicators-chile-2025/)

- **Fecha:** 2026-02-01.
- **Temas:** indicadores de seguridad, normalización, categorías de riesgo y agregación territorial.
- **Método descrito en el índice:** transformación de registros policiales en indicadores interpretables para manzanas urbanas, con categorías, normalización, inversión de puntuaciones y anonimización espacial.
- **Lectura para Qurtuba:** referencia para diseñar indicadores territoriales sensibles, siempre que existan datos oficiales, autorizados y suficientemente agregados.
- **Requisitos y cautelas:** evaluación jurídica, privacidad, secreto estadístico, sesgos de registro, denominadores adecuados, estabilidad temporal y prevención de estigmatización de barrios. No se deben publicar microdatos ni inferir seguridad real a partir de registros incompletos.
- **Profundidad de revisión:** resumen del índice; fórmulas y salvaguardas completas pendientes de inspección.
- **Interés:** medio y condicionado por la disponibilidad y gobernanza de los datos.

### 3.10. Indicadores socioeconómicos de bienestar territorial

**Artículo:** [MBHT Socioeconomic Dimension: census microdata and urban blocks](https://denissebastian.github.io/architect-ai-solutions/blog/mbht-socioeconomic-indicators-chile-2017/)

- **Fecha:** 2026-01-16.
- **Temas:** indicadores censales, vivienda, educación, empleo y vulnerabilidad.
- **Método descrito:** construcción de indicadores a partir de microdatos censales y agregación a manzanas urbanas o unidades rurales. El artículo desarrolla variables de calidad habitacional, hacinamiento, escolaridad, resiliencia del hogar, empleo y participación juvenil.
- **Lectura para Qurtuba:** referencia para un observatorio de condiciones urbanas y comparación entre barrios. La selección de indicadores debe partir de fuentes disponibles para Córdoba y de unidades territoriales con cobertura y denominadores consistentes.
- **Requisitos y cautelas:** disponibilidad de datos a escala suficiente, protección estadística, normalización documentada, tratamiento de valores ausentes y análisis de sensibilidad. Un índice compuesto no debe ocultar las variables que lo forman.
- **Interés:** muy alto como referencia metodológica.

### 3.11. Indicadores ambientales con Google Earth Engine

**Artículo:** [Google Earth Engine and environmental indicators at scale](https://denissebastian.github.io/architect-ai-solutions/blog/google-earth-engine-at-scale/)

- **Fecha:** 2026-01-15.
- **Temas:** observación terrestre, indicadores ambientales y procesamiento de imágenes.
- **Método descrito en el índice:** uso de Google Earth Engine para construir indicadores ambientales de la Matriz de Bienestar Humano Territorial.
- **Lectura para Qurtuba:** referencia para series temporales de vegetación, temperatura superficial y cobertura del suelo, con agregación a barrios u otras unidades de análisis.
- **Requisitos y cautelas:** revisar disponibilidad y condiciones de uso de colecciones, resolución espacial y temporal, máscaras de nubes, metodología de cálculo y reproducibilidad. La dependencia de una plataforma externa debe valorarse frente a alternativas abiertas y procesos descargables.
- **Profundidad de revisión:** resumen del índice; colecciones, scripts y condiciones concretas pendientes de inspección.
- **Interés:** alto.

### 3.12. SQL espacial en lenguaje natural ejecutado localmente

**Artículo:** [Natural Language Spatial SQL, Running Locally](https://denissebastian.github.io/architect-ai-solutions/blog/natural-language-spatial-sql-local-ai/)

- **Fecha:** 2025-11-20.
- **Temas:** lenguaje natural, SQL espacial, DuckDB y modelos locales.
- **Método descrito:** prototipo que traduce preguntas a SQL espacial, ejecuta las consultas con DuckDB y devuelve resultados preparados para su representación cartográfica. El artículo plantea una arquitectura local-first con Ollama.
- **Lectura para Qurtuba:** referencia directa para un asistente que entregue consulta, tabla y geometría en un mismo flujo, con explicación del SQL y posibilidad de inspeccionar los resultados.
- **Requisitos y cautelas:** validar consultas antes de ejecutarlas, limitar operaciones y recursos, usar permisos de solo lectura y controlar la exposición de datos. DuckDB puede ser adecuado para análisis de ficheros; PostGIS responde a otro papel como infraestructura espacial persistente. No son sustitutos automáticos.
- **Interés:** muy alto.

### 3.13. Datos espaciales como infraestructura pública

**Artículo:** [Treating Spatial Data as Public Infrastructure](https://denissebastian.github.io/architect-ai-solutions/blog/public-spatial-data-as-infrastructure-planeo/)

- **Fecha:** 2025-09-09.
- **Temas:** datos abiertos, política pública, interoperabilidad e infraestructura de información territorial.
- **Método descrito en el índice:** reflexión sobre IA, territorio, política pública y valor institucional de los datos espaciales abiertos, interoperables y actualizados.
- **Lectura para Qurtuba:** refuerza el papel del catálogo como infraestructura de conocimiento territorial: procedencia, licencias, actualización, metadatos, calidad y reutilización deben ser parte del producto, no información secundaria.
- **Requisitos y cautelas:** gobernanza, responsabilidades de actualización, licencias claras, estabilidad de identificadores y documentación de limitaciones.
- **Profundidad de revisión:** resumen del índice; contenido completo pendiente de inspección.
- **Interés:** estratégico y transversal.

### 3.14. Modelos multimodales para observación terrestre: TerraMind

**Artículo:** [TerraMind and multimodal Earth observation](https://denissebastian.github.io/architect-ai-solutions/blog/terramind-multimodal-earth-observation/)

- **Fecha:** 2025-06-02.
- **Temas:** modelos fundacionales, teledetección multimodal e inteligencia territorial.
- **Método descrito en el índice:** nota profesional sobre la relevancia estratégica de modelos multimodales como TerraMind para sistemas de inteligencia territorial.
- **Lectura para Qurtuba:** línea de vigilancia tecnológica para evaluar si combinar diferentes modalidades de observación aporta mejoras medibles en clasificación, segmentación o detección de cambios.
- **Requisitos y cautelas:** verificar modalidades admitidas, pesos y licencia, datos de entrenamiento, disponibilidad de inferencia, coste y rendimiento en el contexto mediterráneo. No asumir que un modelo generalista funciona correctamente en Córdoba sin evaluación local.
- **Profundidad de revisión:** resumen del índice; evaluación técnica del modelo pendiente.
- **Interés:** medio-alto como referencia tecnológica.

### 3.15. Pipelines de inteligencia territorial con R y Python

**Artículo:** [Building Territorial Intelligence Pipelines with R and Python](https://denissebastian.github.io/architect-ai-solutions/blog/territorial-intelligence-pipelines/)

- **Fecha:** 2025-02-10.
- **Temas:** reproducibilidad, teledetección, estadística espacial y arquitectura de datos.
- **Método descrito:** pipeline que conecta adquisición, preprocesamiento, construcción de variables, modelización, agregación territorial y publicación. El artículo destaca R y Python como herramientas complementarias y formatos como GeoParquet, COG, STAC y PostGIS.
- **Lectura para Qurtuba:** referencia arquitectónica para evitar análisis aislados y convertirlos en procesos reproducibles, documentados y regenerables.
- **Requisitos y cautelas:** registrar fuentes, parámetros, versiones, CRS, unidades territoriales, incertidumbre y reglas de actualización. La salida debe incluir datos, metodología y explicación, no solo una imagen cartográfica.
- **Interés:** muy alto como principio de diseño de los futuros módulos analíticos.

## 4. Aplicaciones candidatas para Qurtuba GeoHub

La siguiente selección es una propuesta de investigación, no un backlog aprobado.

| Línea candidata | Referencias principales | Resultado experimental posible | Prioridad propuesta |
|---|---|---|---|
| Asistente de consulta territorial | GeoSQL y Natural Language Spatial SQL | Pregunta en lenguaje natural, SQL validado, tabla y capa de resultados | Alta |
| Descubrimiento inteligente del catálogo | GeoSQL y datos espaciales como infraestructura | Selección de datasets y variables adecuados para una pregunta | Alta |
| Observatorio de indicadores urbanos | MBHT socioeconómica y de seguridad | Indicadores documentados y comparación territorial por barrios | Alta |
| Observatorio ambiental | Google Earth Engine y pipelines territoriales | Series temporales de vegetación, temperatura y cobertura | Alta |
| Detección de cambios | Modelos fundacionales y TerraMind | Mapa de cambios candidatos entre fechas | Alta |
| Segmentación asistida | GeoSAM3 | Extracción revisable de objetos desde ortoimagen o satélite | Media-alta |
| Análisis de visibilidad y sensores | Optimización de cámaras | Cuencas visuales, cobertura y escenarios de emplazamiento | Media |
| Apoyo multicriterio | MiroFish-AHP | Comparación explicable de alternativas de localización | Media |
| Geocodificación con calidad explícita | Geo-LLM y Tachyon | Métricas de precisión, niveles de resultado y cola de revisión | Evolución del buscador |
| Clasificación de incidencias | LAYA | Clasificación asistida y asignación territorial supervisada | Media-baja |

### 4.1. Tres experimentos iniciales recomendados

**Experimento A — Preguntar al territorio**

- **Objetivo:** comprobar si una persona puede formular preguntas sobre capas y tablas disponibles y obtener resultados espaciales correctos.
- **Alcance mínimo:** un conjunto de datos pequeño y bien documentado, preguntas predefinidas, SQL de solo lectura, tabla y geometría de salida.
- **Evaluación:** corrección semántica de la consulta, validez SQL, exactitud de resultados, latencia y capacidad de explicar limitaciones.
- **Dependencias:** catálogo/esquema de datos, motor SQL espacial y modelo de lenguaje.
- **Fuera de alcance inicial:** acceso irrestricto a toda la infraestructura, escritura en base de datos y ejecución de operaciones arbitrarias.

**Experimento B — Perfil territorial de los barrios**

- **Objetivo:** construir una primera lectura comparativa de condiciones urbanas mediante indicadores independientes y trazables.
- **Alcance mínimo:** seleccionar pocas variables con fuente verificable, unidad territorial, fecha y denominador conocidos.
- **Evaluación:** calidad de datos, cobertura, normalización, sensibilidad a ponderaciones y legibilidad de resultados.
- **Dependencias:** fuentes estadísticas y espaciales adecuadas, unidades de agregación y metodología documentada.
- **Fuera de alcance inicial:** publicar un índice global de bienestar sin validación ni justificar causalidad o rankings de barrios.

**Experimento C — Cambios observables en Córdoba**

- **Objetivo:** detectar cambios candidatos en vegetación o cobertura del suelo entre dos o más fechas.
- **Alcance mínimo:** área de estudio acotada, una clase temática, imágenes comparables y validación mediante muestras independientes.
- **Evaluación:** precisión, exhaustividad, matriz de confusión, superficie afectada y sensibilidad a estacionalidad/nubes.
- **Dependencias:** catálogo de imágenes, preprocesamiento y método reproducible.
- **Fuera de alcance inicial:** atribuir automáticamente causas a los cambios detectados o publicar resultados como cartografía oficial.

## 5. Encaje arquitectónico y restricciones del proyecto

Las referencias no autorizan cambios en la arquitectura aprobada. Antes de plantear implementaciones se deben comprobar los ADR vigentes y la documentación de dominio.

### 5.1. Principios de integración propuestos

- Mantener separadas las interfaces de consulta, los procesos analíticos y la infraestructura de datos.
- Preferir formatos interoperables y resultados exportables.
- Mantener trazabilidad de fuentes, transformaciones, parámetros y versiones.
- Hacer explícita la incertidumbre y diferenciar resultados observados, estimados y modelizados.
- Evitar que una respuesta de IA se convierta directamente en una modificación de datos o en una decisión administrativa.
- Permitir que un resultado analítico se publique como capa, tabla, indicador o informe, sin acoplar todo al visor.
- Evaluar las dependencias externas por licencia, disponibilidad, coste, privacidad y portabilidad.

### 5.2. Arquitectura actual y límites

El README describe una arquitectura v1 estática, sin base de datos ni servidor propio, con frontend Vite + TypeScript, procesos de datos en Python, MapLibre GL JS y deck.gl, y publicación de ficheros estáticos/PMTiles.

Por tanto:

- **PostGIS, Ollama, DuckDB, servicios de inferencia, APIs dinámicas y ejecución de agentes en producción no deben darse por disponibles ni aprobados.**
- Las referencias que requieren esos componentes deben comenzar como estudios o prototipos aislados.
- Incorporar un servicio persistente, backend, motor de inferencia o nueva dependencia estructural exigiría análisis L2 y, si modifica una decisión vigente, revisión formal del ADR correspondiente.
- No se debe incorporar información personal, sensible o microdatos sujetos a restricciones a servicios externos de IA.

### 5.3. Validación geoespacial mínima

Según el experimento, documentar y verificar:

- CRS, unidades, resolución y escala.
- Cobertura espacial y temporal.
- Calidad geométrica y topológica.
- Fuentes, licencia y atribución.
- Parámetros, versiones y reproducibilidad.
- Datos de referencia y método de validación.
- Incertidumbre, falsos positivos, falsos negativos y casos no clasificables.
- Límites de interpretación y condiciones para reutilizar o publicar los resultados.

## 6. Priorización y siguiente proceso

La prioridad de la tabla es una valoración inicial de oportunidad, no una estimación de esfuerzo ni una aprobación de desarrollo.

Antes de convertir una línea en trabajo:

1. Formular una pregunta territorial concreta y el perfil de usuario.
2. Identificar fuentes disponibles para Córdoba, licencias, cobertura y granularidad.
3. Revisar la metodología y reproducir un ejemplo mínimo con datos de prueba.
4. Definir métricas de validación y criterios de descarte.
5. Identificar impacto arquitectónico y ADR afectados.
6. Registrar la propuesta en un Issue y clasificarla conforme a L0/L1/L2.
7. Si se aprueba, descomponerla en features pequeñas, especificación SDD y PR.

No se deben crear entradas en `feature_list.json` ni modificar `PROGRESS.md` por el mero hecho de registrar oportunidades de investigación. Esos artefactos reflejan el backlog y el estado de trabajo aprobado, no un inventario de ideas.

## 7. Limitaciones de esta revisión

- El índice del blog permitió identificar 15 publicaciones y sus fechas, títulos, descripciones y enlaces.
- Se revisaron con mayor detalle los artículos sobre optimización de cámaras, Tachyon Geo Studio, GeoSQL, MiroFish-AHP, Geo-LLM, GeoSAM3, las dos dimensiones MBHT, SQL espacial local y pipelines territoriales.
- Para otras publicaciones, la caracterización inicial se basa en el resumen visible en el índice; se han marcado expresamente las inspecciones pendientes.
- Las tecnologías, métricas y resultados descritos pertenecen a los trabajos de origen y no se han reproducido en Córdoba.
- No se ha realizado una auditoría independiente del código, licencias, modelos, datos ni resultados de los proyectos externos.
- La selección y priorización son propuestas de investigación; no equivalen a funcionalidades implementadas, aprobadas o comprometidas.

## 8. Fuente principal

- [Architect AI Solutions — Blog](https://denissebastian.github.io/architect-ai-solutions/blog/), Denis Berroeta. Índice consultado el 2026-12-16.

Cada ficha enlaza directamente al artículo de origen para facilitar su revisión posterior.
