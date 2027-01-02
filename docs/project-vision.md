# Qurtuba GeoHub: visión, principios y modelo de plataforma

- Estado: visión de producto acordada para revisión e implementación.
- Iniciativa: [Issue #103](https://github.com/sigdeletras/qurtuba-geohub/issues/103).
- Fecha: 2026-12-12.
- Referencia conceptual; no sustituye especificaciones funcionales ni ADR.

## 1. Propósito

Qurtuba GeoHub es una iniciativa abierta de información geoespacial sobre Córdoba (España). Reúne datos territoriales, herramientas de exploración, capacidades de análisis y experiencias tecnológicas para mejorar la comprensión del territorio y explorar progresivamente el concepto de gemelo digital urbano.

Un gemelo digital urbano no es únicamente una representación tridimensional. Requiere información geográfica y temática de calidad, datos de referencia, metadatos de procedencia, interoperabilidad, dimensión temporal cuando exista y herramientas para consultar, analizar y experimentar con esa información.

La plataforma debe aportar valor antes de alcanzar un gemelo digital completo. El catálogo, el visor, las áreas demostrativas, los análisis y los experimentos pueden evolucionar de forma independiente.

## 2. Origen territorial, profesional y comunitario

Qurtuba GeoHub nace desde Córdoba y está impulsado por **Patricio Soriano Castro**, geógrafo y desarrollador especializado en tecnologías de información geográfica. Su origen cordobés y su relación profesional con la ciudad forman parte del contexto del proyecto, pero no convierten la plataforma en un portal institucional ni en una representación oficial del Ayuntamiento.

El proyecto se apoya en una trayectoria de más de quince años en implantación de sistemas de información geográfica, análisis territorial, planificación urbana, gestión del patrimonio, desarrollo de aplicaciones cartográficas y dirección de proyectos SIG. Esta experiencia combina conocimiento geográfico, desarrollo de software, arquitectura de soluciones, coordinación de equipos y formación técnica.

Actualmente, Patricio Soriano Castro es responsable del Área de Sistemas de Información Geográfica y Desarrollo de **Geoinnova**, donde participa en la dirección y coordinación de proyectos geoespaciales para organizaciones públicas y privadas. Esta vinculación describe su contexto profesional actual; **Qurtuba GeoHub es una iniciativa propia y no debe presentarse como un producto, encargo ni proyecto corporativo de Geoinnova**.

Su relación con el ecosistema abierto incluye la organización y dinamización de **Geoinquietos Córdoba**, su pertenencia a **OSGeo** y la participación en comunidades y proyectos relacionados con QGIS y OpenStreetMap. A través de **SIGdeletras** ha compartido durante años desarrollos, recursos, experiencias, formación y divulgación sobre tecnologías geoespaciales.

La trayectoria incluye implantaciones SIG para administraciones, proyectos de análisis urbano y territorial, visores cartográficos, aplicaciones webmapping y herramientas de escritorio. Entre los ejemplos públicos se encuentran el complemento QGIS *Spanish INSPIRE Catastral Downloader*, desarrollado para facilitar la descarga de datos catastrales españoles a partir de servicios INSPIRE, y trabajos de formación para entidades como el Instituto Geográfico de Aragón y la Estación Biológica de Doñana (CSIC).

La participación en encuentros, talleres y congresos —entre ellos Geocamp ES, actividades de Geoinquietos, Python Córdoba y las Jornadas de Geodatos— forma parte de una línea continuada de transferencia de conocimiento y colaboración profesional.

Esta experiencia aporta contexto, criterio técnico y capacidad de experimentación a Qurtuba GeoHub. No limita la futura participación de otras personas ni convierte la plataforma en un portafolio personal: la identidad y los objetivos del proyecto deben poder mantenerse y crecer con independencia de su impulsor.

### 2.1. Desarrollo agéntico como metodología de construcción

Qurtuba GeoHub se desarrolla mediante un enfoque de **ingeniería de software agéntica**. Los agentes de IA participan en tareas de análisis, especificación, implementación, pruebas y documentación dentro de un proceso definido y supervisado por la persona mantenedora.

El ciclo parte de un briefing y la descomposición funcional en GitHub Issues; continúa con especificaciones SDD y criterios verificables; requiere autorización humana antes de implementar; y combina trabajo de agentes, pruebas automatizadas, validaciones técnicas y geoespaciales, Pull Requests, revisión humana y actualización de la documentación.

El proyecto utiliza un harness que reúne instrucciones, contexto, herramientas, procedimientos y controles de calidad. La metodología no equivale a desarrollo autónomo: las decisiones de alcance, aprobación e integración siguen bajo responsabilidad humana. El inicio de la implementación tampoco se dispara automáticamente desde los Issues.

La página [Cómo se construye Qurtuba](./specs/como-se-construye-qurtuba.md) desarrolla este enfoque y su ciclo de trabajo.

### 2.2. IA aplicada a SIG y análisis geográfico

De forma diferenciada, la aplicación profesional de la inteligencia artificial a los SIG y al análisis geográfico constituye una línea secundaria de experimentación, aprendizaje y transferencia.

Sus ámbitos incluyen:

- **Análisis geográfico:** asistencia en la exploración y preparación de datos ráster y vectoriales, interpretación de información territorial y documentación de metodologías.
- **Automatización de procesos SIG:** apoyo a geoprocesos, generación y revisión de código y desarrollo de herramientas especializadas.
- **Conexión con infraestructuras geoespaciales:** integración controlada con PostgreSQL/PostGIS, servicios OGC, APIs, catálogos y herramientas mediante protocolos como MCP.
- **Evaluación y transferencia:** análisis de modelos y herramientas abiertas, formación y publicación de experiencias reproducibles.

El conocimiento profesional sigue siendo imprescindible para formular el problema, seleccionar los datos, elegir los métodos, interpretar los resultados y validar su calidad. En procesos espaciales deben verificarse, según proceda, CRS, unidades, escalas, precisión, topología, procedencia y licencias.

### 2.3. IA como posibilidad de integración en la plataforma

La incorporación de capacidades de IA para interactuar con los datos de Qurtuba —por ejemplo, consultas en lenguaje natural o asistencia a la exploración territorial— queda como una posibilidad de investigación en el Laboratorio. No forma parte de las funcionalidades comprometidas ni del alcance actual del visor. Cualquier prototipo futuro requerirá un caso de uso justificado y una evaluación específica de utilidad, coste, privacidad, seguridad y mantenimiento.

## 3. Visión y objetivos

Qurtuba GeoHub aspira a convertirse en un espacio abierto y reutilizable de conocimiento territorial sobre Córdoba, capaz de conectar datos, representación cartográfica, análisis y experimentación.

Objetivos:
1. Reunir y facilitar el descubrimiento de información geoespacial y territorial de Córdoba.
2. Identificar fuentes, licencias, atribución, cobertura, fecha, CRS, transformaciones y condiciones de reutilización.
3. Proporcionar herramientas de exploración y consulta territorial en 2D y 3D.
4. Incorporar análisis e indicadores espaciales de forma progresiva, con metodologías explicables.
5. Experimentar con datos dinámicos, IoT, modelos urbanos y nuevas tecnologías cuando existan fuentes y casos de uso adecuados.
6. Construir y evolucionar la plataforma mediante ingeniería de software agéntica, con especificaciones, validaciones y supervisión humana.
7. Investigar aplicaciones de IA a los flujos profesionales SIG y al análisis geográfico.
8. Compartir metodologías, desarrollos, decisiones y aprendizajes mediante Cuaderno.
9. Favorecer la reutilización, la interoperabilidad y la colaboración con el ecosistema geoespacial abierto.

## 4. Principios rectores

- **Apertura y reutilización:** priorizar datos, herramientas, formatos y estándares abiertos, respetando las licencias y derechos de cada fuente.
- **Interoperabilidad:** separar datos, servicios y aplicaciones; adoptar estándares cuando exista una necesidad concreta.
- **Trazabilidad y procedencia:** identificar organismo productor, fuente, fecha, licencia, atribución, cobertura, CRS, versión y transformaciones, según corresponda.
- **Calidad y reproducibilidad:** documentar métodos, parámetros, versiones y limitaciones. La visualización no sustituye la validación.
- **Modularidad:** permitir que catálogo, visor, análisis, laboratorio y Cuaderno evolucionen sin exigir implantación simultánea ni cobertura uniforme.
- **Transparencia:** distinguir capacidades implementadas, en desarrollo, propuestas y experimentales.
- **Supervisión profesional de la IA:** validar los resultados con métodos y evidencias adecuados.

## 5. Modelo de plataforma

El modelo de comunicación se articula en cinco ámbitos. Esta taxonomía es conceptual y no implica que todos dispongan ya de una sección funcional completa.

### Datos

Catálogo y observatorio de información territorial: fuentes, datasets, metadatos, procedencia, licencias, caracterización de formatos y geometrías, CRS, cobertura, controles de calidad, clasificación temática y estadísticas.

### Explorar

Visor geoespacial y aplicaciones temáticas: navegación 2D/3D, consulta de entidades, localización, capas, mediciones y herramientas organizadas por tareas.

### Analizar

Conocimiento territorial: indicadores, estadísticas, análisis espacial, relaciones entre datasets, comparación de ámbitos y evolución temporal cuando existan series fiables. Los escenarios y modelos analíticos son una línea futura sujeta a casos de uso.

La línea de [aplicaciones y análisis temáticos territoriales](./strategy/aplicaciones-analisis-tematicos-territoriales.md) concreta esta orientación: las aplicaciones se derivarán exclusivamente de los recursos públicos efectivamente disponibles y reutilizables en el catálogo. La Agenda Urbana Española servirá como referencia metodológica, no como inventario obligatorio de indicadores. Esta línea está documentada como evolución futura y no implica implementación comprometida.

### Laboratorio

Experimentación geoespacial y desarrollo tecnológico: prototipos, demostraciones, datos dinámicos, IoT, visualización 3D, pruebas con servicios y modelos e IA aplicada a SIG y análisis geográfico.

El desarrollo agéntico es la metodología de construcción de la propia plataforma y se explica en el apartado «Cómo se construye Qurtuba»; no debe confundirse con una funcionalidad experimental del Laboratorio.

Los experimentos geoespaciales deben identificarse como tales y acompañarse de objetivo, datos, método, estado y limitaciones.
### Cuaderno

Memoria editorial y transferencia de conocimiento: metodologías, experiencias, casos de uso, decisiones técnicas explicadas, desarrollos, pruebas, aprendizajes, formación, divulgación y referencias.

Cuaderno no es un listado automático de commits ni un diario de actividad. Cada publicación debe aportar contexto y valor documental.

### Gemelo digital urbano: concepto transversal

El gemelo digital urbano representa el horizonte de integración de datos geográficos y temáticos, geometrías y modelos urbanos, información temporal, observaciones dinámicas, consulta, análisis y experimentación.

No es una sexta sección al mismo nivel que Datos, Explorar, Analizar, Laboratorio y Cuaderno. Tampoco debe confundirse una visualización 3D con un gemelo digital completo: la denominación y el alcance deben corresponder a las capacidades realmente disponibles.

## 6. Modelo territorial

La plataforma tiene como ámbito general el municipio de Córdoba. El catálogo puede mantener cobertura municipal aunque las experiencias demostrativas se concentren en barrios, sectores o ámbitos temáticos concretos.

Cada área demostrativa tendrá delimitación, procedencia geométrica y matriz de capacidades propias. Puede incluir, según los datos y el caso de uso, contexto PNOA/LiDAR, edificios, información abierta, observaciones IoT o análisis territorial. La ausencia de una capacidad en un área es válida; no se presupone que todas tengan las mismas fuentes, resolución, actualización o funcionalidades.

## 7. Arquitectura conceptual

La arquitectura técnica vigente se mantiene en los ADR y documentos de descubrimiento. Esta visión no introduce tecnologías ni servicios nuevos.

Los datos deben conservar su identidad y procedencia independientemente de cómo se visualicen. Los servicios y formatos interoperables deben facilitar acceso y reutilización. Los modelos semánticos urbanos y las representaciones 3D deben responder a necesidades de consulta o análisis, no solo a efectos visuales. Los datos dinámicos deben conservar referencia temporal, origen y condiciones de actualización. Los procesos de IA deben operar mediante accesos controlados y permisos mínimos.

CityGML, CityJSON, OGC 3D Tiles, OGC API y MCP son referencias tecnológicas que podrán evaluarse cuando un caso de uso lo justifique. Su mención no constituye una decisión de adopción ni una funcionalidad comprometida.

## 8. Relación con el impulsor y las organizaciones

Qurtuba GeoHub es una iniciativa propia, abierta y de carácter personal-profesional impulsada por Patricio Soriano Castro. No es un proyecto oficial del Ayuntamiento de Córdoba ni un producto de Geoinnova.

La referencia a Geoinnova explica el contexto profesional actual del impulsor, no atribuye a la organización propiedad, financiación, patrocinio o ejecución del proyecto. La participación en OSGeo, Geoinquietos Córdoba y otras comunidades se presenta como vinculación profesional y comunitaria, no como respaldo institucional a Qurtuba GeoHub.

La plataforma podrá incorporar colaboraciones y contribuciones de terceros conforme a sus licencias, criterios de calidad y flujo de revisión.

## 9. Límites y evolución

Esta visión no compromete la implementación inmediata de un gemelo digital con simulación o comportamiento predictivo, cobertura 3D homogénea, sensores propios, feeds IoT en tiempo real, modelos urbanos semánticos completos, un motor de análisis avanzado, funcionalidades de IA en producción ni integraciones no documentadas y aprobadas.

La evolución se organizará mediante Issues, especificaciones SDD, backlog y Pull Requests. Las capacidades se incorporarán cuando existan datos, casos de uso, métodos de validación y recursos suficientes.

## 10. Referencias públicas

### Perfil y actividad profesional
- [Geoinnova — equipo](https://geoinnova.org/quienes-somos/): identifica a Patricio Soriano Castro como responsable del área de Sistemas de Información Geográfica y Desarrollo.
- [Jornadas de Geodatos — biografía](https://geojornadas.madrid.es/ponentes/patricio-soriano-castro/): experiencia en dirección de proyectos, tecnologías open source, formación y comunidades.
- [LinkedIn — Patricio Soriano Castro](https://es.linkedin.com/in/patriciosorianocastro): perfil profesional y publicaciones.
- [SIGdeletras — Sobre mí](https://sigdeletras.com/sobre-mi/), [Servicios](https://sigdeletras.com/servicios/), [Formación](https://sigdeletras.com/formacion/) y [Presentaciones](https://sigdeletras.com/presentaciones/): trayectoria, proyectos, docencia y divulgación.

### Desarrollo abierto
- [GitHub — sigdeletras](https://github.com/sigdeletras).
- [Spanish INSPIRE Catastral Downloader](https://github.com/sigdeletras/Spanish_Inspire_Catastral_Downloader): complemento QGIS para descargar parcelas, edificios y direcciones a partir de servicios INSPIRE.
- [Repositorio oficial de complementos QGIS — autor](https://plugins.qgis.org/plugins/author/Patricio%20Soriano%20%3A%3A%20SIGdeletras.com/).

### Ponencias, congresos y comunidad
- [Congreso RESCATE 2016 — difusión patrimonial mediante visores cartográficos](https://sigdeletras.com/presentaciones/la-difusion-patrimonial-mediante-visores-cartograficos-en-internet/).
- [Geocamp ES 2017, Geoinquietos Sevilla 2017 y otras presentaciones](https://sigdeletras.com/presentaciones/).
- [Python Córdoba — charla Geo & Python](https://sigdeletras.com/2020/charla-geo-python-grupo-python-cordoba/).
- [Jornadas de Geodatos 2023 — Reutilización de la información geográfica](https://geojornadas.madrid.es/ponentes/patricio-soriano-castro/).
- La vinculación con Geoinquietos Córdoba y OSGeo se documenta en la biografía profesional de las Jornadas de Geodatos y en el perfil público de LinkedIn.

### IA aplicada a SIG y desarrollo
- [Explorando las capacidades de ChatGPT en el ámbito SIG: análisis de una ortoimagen](https://es.linkedin.com/pulse/explorando-las-capacidades-de-chatgpt-en-el-%C3%A1mbito-soriano-castro-ydnwe) (25-05-2024).
- [Explorando las capacidades de ChatGPT en el ámbito SIG (2): análisis vectorial](https://es.linkedin.com/pulse/explorando-las-capacidades-de-chatgpt-en-el-%C3%A1mbito-2-soriano-castro-ngw9f) (02-06-2024).
- [Aprendiendo IA con la IA](https://www.linkedin.com/pulse/aprendiendo-ia-con-la-patricio-soriano-castro-6sp0e) (15-09-2024).
- [Prompt engineering: la nueva competencia clave del analista SIG en la era de la IA](https://geoinnova.org/blog-territorio/prompt-engineering-sig-ia/) (03-02-2026).
- [MCP y PostGIS: conectar asistentes de IA con bases de datos geoespaciales](https://geoinnova.org/blog-territorio/mcp-y-postgis-conectar-asistentes-de-ia-con-bases-de-datos-geoespaciales/) (22-09-2026).

### Referencia conceptual
- [datos.gob.es — Gemelos digitales urbanos y datos abiertos](https://datos.gob.es/es/blog/gemelos-digitales-urbanos-y-datos-abiertos): datos abiertos, gobierno del dato, interoperabilidad y reutilización.

### Criterio de uso de las fuentes
- El cargo actual se contrasta con la página oficial de Geoinnova.
- La biografía de las Jornadas de Geodatos y LinkedIn respaldan trayectoria, comunidades y actividad profesional; los perfiles pueden cambiar.
- SIGdeletras es un archivo personal de publicaciones y formación; las fechas y el alcance de cada actividad deben respetar lo publicado.
- Los repositorios acreditan código publicado, pero no permiten atribuir automáticamente al impulsor todos los cambios de terceros.
- La condición de cordobés y el vínculo personal con la ciudad se incorporan como información declarada por el impulsor.
- No se añaden cifras de seguidores, descargas o años de experiencia en piezas públicas salvo que se vuelvan a contrastar al publicar.
- Las fuentes son referencias de trazabilidad, no avales ni patrocinios de las entidades mencionadas.
