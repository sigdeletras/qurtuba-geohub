# Referencias de gemelos digitales urbanos

> **Uso interno del proyecto.** Este documento es un registro de trabajo para estudiar plataformas y proyectos de gemelos digitales urbanos. No forma parte del contenido público de Qurtuba Geohub ni implica que las funcionalidades descritas estén aprobadas o implementadas.

## Objetivo

Mantener una relación curada de proyectos que sirvan como referencia para analizar:

- Funcionalidades y casos de uso.
- Diseño de interfaz y experiencia de usuario.
- Representación cartográfica y visualización 2D/3D.
- Integración de datos territoriales, BIM, IoT y tiempo real.
- Herramientas de consulta, análisis y simulación.
- Arquitectura tecnológica e interoperabilidad.

El propósito del análisis es identificar aprendizajes y oportunidades que puedan convertirse en mejoras, experimentos o decisiones para Qurtuba Geohub.

## Cómo utilizar el registro

1. Añadir cada proyecto en el índice con su nombre, ámbito, URL y estado del análisis.
2. Completar su ficha con información observable y fuentes consultadas.
3. Separar lo que se ha comprobado directamente de las hipótesis o información no verificada.
4. Registrar las funcionalidades y patrones de diseño que merezca la pena estudiar.
5. Formular propuestas para Qurtuba Geohub sin tratarlas como decisiones aprobadas.
6. Cuando una propuesta se acepte, trasladarla al backlog, a una especificación SDD o a un ADR, según su alcance.

## Estados del análisis

- **Pendiente:** referencia registrada, todavía sin revisar.
- **En revisión:** exploración y documentación en curso.
- **Analizado:** revisión completada; se han registrado observaciones y posibles aprendizajes.
- **Descartado:** no aporta referencias relevantes o no resulta aplicable; documentar brevemente el motivo.

## Índice de referencias

| Proyecto | Ciudad / ámbito | URL | Estado | Interés principal |
|---|---|---|---|---|
| [Gemelo digital de la ZBE de Getafe](https://www.esri.es/es-es/descubre-los-gis/casos-de-exito/administracion-/2026/cs-zbe-getafe) | Getafe, España | [Caso Esri](https://www.esri.es/es-es/descubre-los-gis/casos-de-exito/administracion-/2026/cs-zbe-getafe) | En revisión | Movilidad, LOD2, sensórica y actualización de datos |
| [Gemelo digital integrado de Fuengirola](https://www.esri.es/es-es/descubre-los-gis/casos-de-exito/administracion-/2026/cs-fuengirola-gdintegrado?) | Fuengirola, España (por confirmar) | [Caso Esri](https://www.esri.es/es-es/descubre-los-gis/casos-de-exito/administracion-/2026/cs-fuengirola-gdintegrado?) | Pendiente | Enfoque de gemelo digital integrado; contenido por revisar |
| [LVSC](https://lvsc.aetheralabs.es/) | Por determinar | [Visor web](https://lvsc.aetheralabs.es/) | Pendiente | Inspección funcional y de diseño |
| [Experiencia 3D mcode](https://72pk0f2jyz2o9.space.mcode.io/) | Por determinar | [Visor web](https://72pk0f2jyz2o9.space.mcode.io/) | Pendiente | Inspección funcional y de diseño |
| [Barcelona Digital Twin](https://bcn-digital-twin.pages.dev/) | Barcelona (según identificador del proyecto; por confirmar) | [Visor web](https://bcn-digital-twin.pages.dev/) | Pendiente | Referencia urbana y visualización 3D |
| [Gemelos digitales urbanos y datos abiertos](https://datos.gob.es/es/blog/gemelos-digitales-urbanos-y-datos-abiertos) | España / enfoque general | [Artículo de datos.gob.es](https://datos.gob.es/es/blog/gemelos-digitales-urbanos-y-datos-abiertos) | Analizado documentalmente | Gobierno del dato, estándares abiertos e interoperabilidad |
| [Gemelo Digital de Madrid](https://gemelo.madrid.es/es/) | Madrid, España | [Plataforma municipal](https://gemelo.madrid.es/es/) | En revisión | GeoDataLake, arquitectura federada, simulación y aplicaciones urbanas |
| [Málaga Pulse](https://malaga.is/pulse) | Málaga, España | [Mapa urbano en tiempo real](https://malaga.is/pulse) | Analizado documentalmente | Datos abiertos de movilidad, cámaras, aparcamientos y servicios urbanos en un mapa unificado |


---

## Referencias incorporadas

Fecha de alta inicial: 2026-12-06. Las fichas se completarán progresivamente. Los datos no confirmados se identifican expresamente como pendientes.




### Málaga Pulse

**Identificación**

- **Ámbito territorial:** Málaga, Andalucía, España.
- **Proyecto / sitio:** Málaga.is.
- **URL:** https://malaga.is/pulse
- **Fuentes de datos indicadas:** datos abiertos del Ayuntamiento de Málaga, incluidos los portales movilidad.malaga.eu y datosabiertos.malaga.eu.
- **Fecha de consulta:** 2026-12-06.
- **Estado del análisis:** Analizado documentalmente.
- **Tipo de referencia:** Mapa web de información urbana operativa y datos en tiempo real. No se clasifica como gemelo digital urbano integral ni como plataforma municipal oficial.

**Descripción general**

Málaga Pulse presenta en un mapa unificado distintas fuentes de información relacionadas con la movilidad y los servicios urbanos de Málaga. La página describe la cobertura de 134 cámaras de tráfico, 10 aparcamientos municipales con disponibilidad de plazas en tiempo real, líneas de autobús de EMT, puntos de recarga eléctrica y paradas de taxi.

La propuesta resulta relevante por su enfoque de agregación y visualización de datos operativos de distintas fuentes, con una interfaz cartográfica orientada a la consulta rápida.

**Capas y datos identificados en la página**

- **Cámaras de tráfico:** localización de 134 cámaras distribuidas por la ciudad.
- **Aparcamientos municipales:** 10 aparcamientos con información de plazas libres en tiempo real.
- **Transporte público:** líneas de autobús de EMT.
- **Movilidad eléctrica:** puntos de recarga.
- **Taxi:** paradas o puntos de servicio de taxi.

La página identifica como fuentes datos abiertos municipales, entre ellos los portales de movilidad y datos abiertos de Málaga. La disponibilidad y frecuencia de actualización de cada conjunto de datos debe comprobarse individualmente en su fuente.

**Observaciones verificadas documentalmente**

La descripción de capas y cifras se basa en el contenido publicado por Málaga Pulse. La atribución de los datos a fuentes municipales procede de la propia página; no se ha realizado una auditoría independiente de los servicios consumidos ni de sus frecuencias de actualización.

Fuente: [Málaga Pulse — Real-Time City Map](https://malaga.is/pulse).

**Elementos de interés para Qurtuba Geohub**

- **Agregación de datos abiertos:** integrar en un mismo mapa fuentes municipales heterogéneas sin necesidad de que todas formen parte de una plataforma única.
- **Capas operativas de consulta inmediata:** cámaras, aparcamientos, transporte público, recarga eléctrica y otros servicios pueden constituir una vista temática de movilidad urbana.
- **Representación espacial de activos:** localizar infraestructuras y servicios mediante entidades cartográficas identificables y consultables.
- **Accesibilidad de la información:** convertir datasets y servicios abiertos en una experiencia cartográfica sencilla para usuarios no especializados.
- **Reutilización de fuentes oficiales:** aprovechar datos ya publicados por administraciones y evitar duplicar su almacenamiento cuando sea suficiente consumir servicios de origen.
- **Enfoque incremental:** incorporar capas de utilidad concreta puede aportar valor al proyecto sin requerir inicialmente un modelo 3D completo.

**Propuestas derivadas (no aprobadas)**

- Diseñar una vista temática de movilidad para Córdoba que integre aparcamientos, transporte público, puntos de recarga y otros activos con datos abiertos disponibles.
- Crear un catálogo de capas operativas que documente fuente, cobertura, licencia, frecuencia de actualización y método de acceso.
- Evaluar qué fuentes deben consumirse directamente y cuáles requieren procesos ETL, normalización o almacenamiento local.
- Estudiar una interfaz de mapa con selección de categorías y ventanas de información para consultar activos urbanos.
- Considerar esta aproximación como complemento 2D operativo de la visualización 3D, no como sustituto del modelo urbano.

**Limitaciones del análisis**

La revisión se ha basado en el contenido accesible de la página. No se han inspeccionado las peticiones de red, APIs, repositorio de código, librerías cartográficas, mecanismo de actualización ni licencias específicas de cada dataset. Tampoco se ha verificado que todas las capas tengan actualización en tiempo real: la página lo indica expresamente para la disponibilidad de aparcamientos, mientras que para el resto debe consultarse la fuente correspondiente.


### Gemelo Digital de Madrid

**Identificación**

- **Ciudad / ámbito territorial:** Madrid, Comunidad de Madrid, España.
- **Entidad responsable:** Ayuntamiento de Madrid.
- **URL principal:** https://gemelo.madrid.es/es/
- **Fecha de consulta:** 2026-12-06.
- **Estado del análisis:** En revisión.
- **Tipo de referencia:** Plataforma municipal y demostrador de capacidades de gemelo digital urbano.

**Descripción general**

La plataforma se presenta como una representación virtual de Madrid, alimentada por datos, algoritmos, información de sensores e imágenes. Su objetivo declarado es apoyar la gestión municipal y el desarrollo urbano, facilitar la comprensión de la situación de la ciudad y simular y evaluar políticas públicas relacionadas, entre otros ámbitos, con sostenibilidad, recursos, movilidad, seguridad y emergencias.

**Capacidades declaradas**

El portal identifica expresamente las siguientes capacidades:

- Análisis y simulaciones.
- Modelos 3D.
- Inteligencia artificial.
- Datos en tiempo real y sensores.
- 5G.
- APIs.
- Mapas de nubes de puntos.
- Integración y explotación de datos.

**Casos de uso y aplicaciones publicados**

El portal enumera demostradores o aplicaciones asociados a:

- Madrid Nuevo Norte.
- Puente de Bailén.
- Media Maratón.
- Inventario de Ciudad.
- Mercamadrid.
- Cabalgata de Reyes.
- Casa de Campo.
- Paisaje de la Luz.
- Santiago Bernabéu.
- Sentimiento Ciudadano.
- M-30, Nudo Norte.
- Urbanismo.

La variedad de aplicaciones sugiere un enfoque de plataforma común que da soporte a gemelos o demostradores especializados por ámbito y caso de uso.

**Arquitectura e interoperabilidad descritas por el Ayuntamiento**

- **GeoDataLake:** uso de datos georreferenciados procedentes de servicios municipales para analítica avanzada con capacidades geoespaciales.
- **Integración:** incorporación de datos y servicios municipales y de fuentes externas.
- **Arquitectura cloud-ready:** diseño declarado para desplegarse en distintos proveedores de nube.
- **APIs como servicio:** capacidades de la plataforma consumibles por usuarios y otros sistemas.
- **Ecosistema federado:** el portal describe un «gemelo de gemelos», distribuido, interoperable, abierto, federado, descentralizado y escalable.
- **Arquitectura orientada a casos de uso:** no plantea un gemelo único y monolítico, sino gemelos construidos según necesidades concretas e integrables en un ecosistema común.

**Aplicaciones municipales destacadas**

La web agrupa sus aportaciones en cuatro líneas:

1. Diseño de políticas públicas fundamentadas en datos sociodemográficos, físicos y ambientales, junto con información sobre dotaciones.
2. Simulación, planificación y gestión de actuaciones, operativos y servicios, incluyendo eventos multitudinarios.
3. Monitorización y mantenimiento de infraestructuras, dotaciones y activos, con orientación al mantenimiento preventivo.
4. Información a la ciudadanía, lugares de interés y análisis de opciones de movilidad.

**Observaciones verificadas documentalmente**

La información de esta ficha procede de la web oficial del Ayuntamiento de Madrid. Describe capacidades y arquitectura declaradas por el proyecto; no supone una verificación independiente de su despliegue, rendimiento o grado de madurez.

Fuente: [Gemelo Digital de Madrid — Ayuntamiento de Madrid](https://gemelo.madrid.es/es/).

**Elementos de interés para Qurtuba Geohub**

- **Plataforma frente a visor:** separar la infraestructura de datos y servicios de las aplicaciones de visualización.
- **GeoDataLake geoespacial:** estudiar una organización lógica de los datos municipales y externos que facilite analítica y reutilización.
- **Arquitectura federada:** permitir que diferentes dominios o aplicaciones publiquen y consuman capacidades sin centralizar necesariamente todos sus sistemas.
- **Gemelos especializados:** explorar aplicaciones temáticas conectadas a una base común de datos y servicios, en lugar de concentrar todas las funcionalidades en una única interfaz.
- **APIs como producto:** diseñar servicios reutilizables tanto por el visor de Qurtuba como por aplicaciones externas y agentes de análisis.
- **Demostradores por caso de uso:** estructurar la evolución del proyecto mediante experiencias acotadas (por ejemplo, patrimonio, movilidad, medio ambiente o planeamiento).
- **Nubes de puntos y modelos 3D:** considerar la integración de datos de captura de realidad junto con modelos urbanos y cartografía temática.

**Propuestas derivadas (no aprobadas)**

- Definir una arquitectura lógica por capas: fuentes y captura, almacenamiento e integración, servicios y APIs, analítica y aplicaciones.
- Estudiar un catálogo de aplicaciones o demostradores temáticos apoyados en servicios compartidos.
- Evaluar una aproximación federada para integrar sistemas externos y conjuntos de datos municipales sin exigir su migración a una única plataforma.
- Documentar contratos de API y metadatos de los servicios para facilitar su consumo desde distintos clientes.
- Seleccionar un primer caso de uso demostrador con alcance y métricas de evaluación bien delimitados.

**Limitaciones del análisis**

La revisión se ha realizado sobre la página institucional. No se han inspeccionado en profundidad los demostradores enlazados, la documentación técnica, los endpoints de API, los modelos de datos, la infraestructura cloud ni los estándares concretos utilizados. Términos como «abierto» o «federado» se recogen como descripción del portal y no implican que todos los componentes, datos o servicios tengan licencias abiertas o acceso público.


### Gemelos digitales urbanos y datos abiertos — datos.gob.es

**Tipo de recurso:** artículo de referencia conceptual y técnica (no es un visor ni un proyecto municipal concreto).

**Identificación**

- **Ámbito:** enfoque general sobre gemelos digitales urbanos y datos abiertos.
- **Entidad editora:** datos.gob.es.
- **Autora indicada:** Mayte Toscano, Senior Consultant en tecnologías ligadas a la economía del dato.
- **Fecha de publicación:** 26-01-2026.
- **Fecha de actualización indicada:** 27-01-2026.
- **URL:** https://datos.gob.es/es/blog/gemelos-digitales-urbanos-y-datos-abiertos
- **Estado del análisis:** Analizado documentalmente.

**Descripción general**

Artículo que aborda el papel de los datos abiertos estandarizados como base de los gemelos digitales urbanos. Defiende que un gemelo digital no debe reducirse a un modelo 3D o a un visor avanzado, sino entenderse como una representación estructurada y dinámica de la ciudad, que integra geometría, semántica, datos geoespaciales de referencia, información temporal y, cuando existe, información operacional procedente de sensores y sistemas municipales.

**Conceptos y estándares destacados**

- **Modelos urbanos semánticos:** CityGML y CityJSON para describir edificios, infraestructuras y espacios públicos, combinando geometría y significado.
- **Visualización 3D:** 3D Tiles para organizar y servir grandes volúmenes de modelos urbanos mediante carga progresiva en visores web.
- **Interoperabilidad:** OGC APIs como interfaces normalizadas para consultar y combinar datos urbanos entre aplicaciones.
- **Gobierno del dato:** disponibilidad, calidad, trazabilidad, semántica explícita y mecanismos de acceso bien definidos.
- **Datos abiertos:** reutilización de información urbana para múltiples casos de uso sin generar duplicidades ni dependencias innecesarias.
- **Actualización:** integración de fuentes dinámicas y procesos que mantengan la representación digital alineada con la evolución urbana.
- **Seguridad y privacidad:** protección de la información sensible y control de accesos.

**Casos de uso y ejemplo citado**

El artículo menciona la regeneración urbana de la Plaza de las Glòries Catalanes, en Barcelona, como ejemplo de uso de modelos digitales para apoyar el diseño y la evaluación de escenarios relacionados con movilidad, calidad del aire y accesibilidad peatonal.

**Elementos de interés para Qurtuba Geohub**

1. **Arquitectura orientada a datos y servicios:** separar fuentes, modelos de información, servicios de acceso y aplicaciones consumidoras.
2. **Interoperabilidad desde el diseño:** priorizar estándares abiertos y modelos comunes frente a integraciones específicas de cada visor.
3. **Semántica urbana:** valorar cómo asociar a los objetos 3D información temática y atributos normalizados, más allá de su geometría.
4. **Trazabilidad:** conservar procedencia, fecha, calidad y condiciones de uso de los datos utilizados en análisis y visualizaciones.
5. **Reutilización:** diseñar los conjuntos de datos y servicios para que alimenten distintos casos de uso, no solo una escena 3D.
6. **Gobierno del dato:** considerar calidad, actualización, licencias, privacidad y sostenibilidad como componentes del gemelo digital.

**Propuestas derivadas (no aprobadas)**

- Elaborar un inventario de fuentes de datos de Qurtuba Geohub con metadatos de procedencia, licencia, frecuencia de actualización, cobertura y calidad.
- Definir criterios de selección de estándares para geometría, semántica urbana, distribución de modelos 3D y APIs.
- Evaluar qué entidades urbanas requieren un modelo semántico y qué información puede vincularse mediante identificadores persistentes.
- Diseñar una arquitectura lógica que desacople almacenamiento, publicación de servicios y visualizadores.
- Incorporar la trazabilidad y las condiciones de reutilización en los procesos ETL y en la documentación de cada dataset.

**Limitaciones del análisis**

El recurso es un artículo divulgativo y de orientación técnica, no una especificación normativa ni una evaluación independiente de implementaciones concretas. Las propuestas anteriores son líneas de estudio para Qurtuba Geohub; no constituyen decisiones arquitectónicas aprobadas.

**Fuente:** [datos.gob.es — Gemelos digitales urbanos y datos abiertos](https://datos.gob.es/es/blog/gemelos-digitales-urbanos-y-datos-abiertos).

### Gemelo digital de la ZBE de Getafe

**Identificación**

- **Ciudad / ámbito territorial:** Getafe, Comunidad de Madrid, España.
- **Entidad responsable:** Ayuntamiento de Getafe.
- **Partners mencionados en el caso:** INNOVASUR (desarrollo) e IMESAPI (dispositivos sensóricos).
- **URL principal:** https://www.esri.es/es-es/descubre-los-gis/casos-de-exito/administracion-/2026/cs-zbe-getafe
- **Fecha de consulta:** 2026-12-06.
- **Estado del análisis:** En revisión.

**Descripción general**

Gemelo digital 3D orientado a la gestión de la Zona de Bajas Emisiones (ZBE), que integra información de movilidad, dispositivos, sensores y fuentes externas para apoyar la operación y la planificación municipal.

**Funcionalidades y tecnologías descritas por la fuente**

- Modelo urbano 3D en nivel LOD2, generado a partir de datos LiDAR del CNIG y huella catastral municipal.
- Publicación del modelo en ArcGIS Online e interoperabilidad con ArcGIS Enterprise en infraestructura municipal.
- Procesos Python mediante notebooks, con 24 ejecuciones diarias; determinados datos se actualizan cada hora.
- Integración de tráfico de TomTom desde ArcGIS Living Atlas, con actualización indicada de cinco minutos.
- Integración de cámaras e incidencias de la DGT filtradas para el municipio.
- Visor 3D, dashboards temáticos y panel de sanciones.
- Análisis cruzado, seguimiento histórico e interpolación por franjas horarias.
- Aplicación móvil para registrar incidencias y gestionar geográficamente dispositivos.

**Observaciones verificadas documentalmente**

La descripción anterior procede de la ficha de caso publicada por Esri. Se trata de información declarada por el proveedor del caso, no de una auditoría independiente del sistema desplegado.

Fuente: [Caso de éxito de Esri: Ayuntamiento de Getafe](https://www.esri.es/es-es/descubre-los-gis/casos-de-exito/administracion-/2026/cs-zbe-getafe).

**Elementos de interés para Qurtuba Geohub**

- Relación entre modelo urbano LOD2 y variables operativas de movilidad.
- Integración de fuentes heterogéneas mediante procesos ETL programados.
- Combinación de visor 3D, dashboards y herramientas específicas de gestión.
- Trazabilidad temporal para comparar evolución y evaluar medidas urbanas.
- Posible patrón de arquitectura: separar la representación 3D del conjunto de procesos de actualización y explotación analítica.

**Propuestas derivadas (no aprobadas)**

- Estudiar una ficha temporal por ámbito o zona que permita consultar indicadores urbanos en distintas fechas.
- Evaluar dashboards temáticos vinculados espacialmente a elementos seleccionables del visor.
- Documentar patrones de actualización y procedencia para futuros feeds de movilidad o IoT.

**Limitaciones del análisis**

No se ha realizado una inspección funcional del visor operativo ni se han verificado endpoints, servicios OGC, APIs, licencias de los datos integrados o arquitectura interna más allá de lo descrito en la publicación.

### Gemelo digital integrado de Fuengirola

**Identificación**

- **Ciudad / ámbito territorial:** Fuengirola, España (pendiente de confirmar en la fuente).
- **Entidad responsable:** Pendiente de identificar.
- **URL principal:** https://www.esri.es/es-es/descubre-los-gis/casos-de-exito/administracion-/2026/cs-fuengirola-gdintegrado?
- **Fecha de consulta:** 2026-12-06.
- **Estado del análisis:** Pendiente.

**Descripción y observaciones**

La URL y el identificador de la página proporcionados apuntan a un caso de Esri denominado «gemelo digital integrado». El contenido no se ha podido recuperar durante esta revisión; no se atribuyen funcionalidades ni tecnologías concretas hasta consultar la publicación.

**Interés para Qurtuba Geohub**

Analizar, cuando la fuente esté disponible, qué entiende el proyecto por integración: disciplinas municipales, modelos de datos, sistemas corporativos, BIM/GIS, sensores, procesos de actualización y herramientas de explotación.

**Limitaciones**

Ficha pendiente de inspección y contraste documental.

### LVSC — referencia Aetherea Labs

**Identificación**

- **Ámbito territorial:** Por determinar.
- **Entidad responsable:** No verificada.
- **URL:** https://lvsc.aetheralabs.es/
- **Fecha de consulta:** 2026-12-06.
- **Estado del análisis:** Pendiente.

**Descripción y observaciones**

Se incorpora la URL facilitada como referencia de visor o proyecto. No se ha podido recuperar contenido verificable durante esta revisión.

**Interés para Qurtuba Geohub**

Pendiente de inspección: analizar navegación, jerarquía de interfaz, representación 3D, capas, interacción y posibles tecnologías identificables.

### Experiencia 3D publicada en mcode

**Identificación**

- **Ámbito territorial:** Por determinar.
- **Entidad responsable:** No verificada.
- **URL:** https://72pk0f2jyz2o9.space.mcode.io/
- **Fecha de consulta:** 2026-12-06.
- **Estado del análisis:** Pendiente.

**Descripción y observaciones**

Se registra la URL como experiencia web de referencia. El nombre del dominio no permite identificar por sí solo el proyecto, su territorio ni la tecnología de visualización.

**Interés para Qurtuba Geohub**

Pendiente de inspección: estudiar especialmente la experiencia de navegación, rendimiento, carga de escenas, controles de cámara y tratamiento de objetos 3D.

### Barcelona Digital Twin

**Identificación**

- **Ámbito territorial:** Barcelona, pendiente de confirmar.
- **Entidad responsable:** No verificada.
- **URL:** https://bcn-digital-twin.pages.dev/
- **Fecha de consulta:** 2026-12-06.
- **Estado del análisis:** Pendiente.

**Descripción y observaciones**

El identificador de la URL sugiere una experiencia denominada Barcelona Digital Twin, pero no se ha podido recuperar contenido verificable en esta revisión.

**Interés para Qurtuba Geohub**

Pendiente de inspección: valorar su enfoque de representación urbana, escala territorial, navegación, capas temáticas y presentación de información asociada a entidades espaciales.


---

## Plantilla de ficha

Copia esta plantilla para cada nueva referencia.

### Nombre del proyecto

**Identificación**

- **Ciudad / ámbito territorial:**
- **País:**
- **Entidad responsable:**
- **URL principal:**
- **URL del visor (si es distinta):**
- **Fecha de consulta:**
- **Estado del análisis:** Pendiente / En revisión / Analizado / Descartado

**Descripción general**

Resumen del proyecto, sus objetivos, alcance territorial y público destinatario.

**Funcionalidades observadas**

- **Visualización 2D/3D:**
- **Modelos urbanos y nivel de detalle (LOD):**
- **Edificios, infraestructuras y activos:**
- **Datos temáticos y territoriales:**
- **IoT y datos en tiempo real:**
- **Análisis, indicadores y simulaciones:**
- **Consultas, filtros e interacción:**
- **Otros casos de uso:**

**Diseño y experiencia de usuario**

- Organización de la interfaz y navegación.
- Jerarquía de información y paneles.
- Herramientas de búsqueda, selección y consulta.
- Simbología, representación temática y leyendas.
- Adaptación a escritorio y dispositivos móviles.
- Accesibilidad y claridad de uso.

**Tecnologías e interoperabilidad**

Registrar únicamente tecnologías identificadas mediante evidencias o fuentes. Incluir, cuando proceda:

- Motor de visualización 2D/3D.
- Formatos y estándares geoespaciales (OGC API, WMS, WFS, 3D Tiles, CityGML, IFC, etc.).
- Fuentes y modelos de datos.
- Integración BIM, GIS e IoT.
- APIs o servicios accesibles.
- Licencias y condiciones de reutilización.

**Observaciones verificadas**

Hechos comprobados directamente en el visor, documentación técnica o publicaciones del responsable. Añadir enlaces a las fuentes y fecha de consulta cuando sea posible.

**Hipótesis y aspectos por confirmar**

Información inferida, tecnologías supuestas o capacidades que no se hayan podido verificar. Indicar qué evidencia sería necesaria para confirmarlas.

**Elementos de interés para Qurtuba Geohub**

- Funcionalidades que merece la pena estudiar.
- Patrones de diseño o interacción reutilizables.
- Aplicaciones potenciales para Córdoba.
- Datos o servicios que podrían complementar el proyecto.

**Propuestas derivadas**

| Propuesta | Área de Qurtuba | Beneficio esperado | Complejidad / dependencias | Estado |
|---|---|---|---|---|
| | | | | Pendiente de valorar |

**Decisiones relacionadas**

Enlazar, si existen, las especificaciones, features o ADR de Qurtuba Geohub relacionados con esta referencia. No registrar aquí una decisión como aprobada si no ha seguido el proceso de revisión del proyecto.

**Limitaciones del análisis**

Indicar restricciones de acceso, funcionalidades no disponibles, documentación insuficiente o aspectos que no se hayan podido evaluar.

---

## Criterios de análisis comparativo

Al revisar varias referencias, valorar los proyectos con criterios comunes:

1. **Utilidad territorial:** problemas urbanos o territoriales que permite abordar.
2. **Profundidad geoespacial:** calidad geométrica, semántica y temporal de los datos.
3. **Interoperabilidad:** estándares, formatos abiertos y disponibilidad de servicios.
4. **Capacidad de actualización:** integración de sensores, APIs y procesos de actualización.
5. **Interacción:** posibilidades reales de consulta, análisis y exploración.
6. **Experiencia de usuario:** facilidad de navegación, comprensión y acceso a la información.
7. **Viabilidad de transferencia:** adecuación a la arquitectura, recursos y alcance de Qurtuba Geohub.

La comparación debe basarse en evidencias disponibles. Si un aspecto no puede comprobarse, se indicará como desconocido en lugar de asignarle una valoración especulativa.
