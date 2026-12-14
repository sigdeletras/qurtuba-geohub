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
| [Gemelos digitales urbanos y datos abiertos](https://datos.gob.es/es/blog/gemelos-digitales-urbanos-y-datos-abiertos) | España / enfoque general | [Artículo de datos.gob.es](https://datos.gob.es/es/blog/gemelos-digitales-urbanos-y-datos-abiertos) | Analizado documentalmente | Gobierno del dato, estándares abiertos, interoperabilidad y diferencia entre 3D y gemelo digital |
| [Gemelo Digital de Madrid](https://gemelo.madrid.es/es/) | Madrid, España | [Plataforma municipal](https://gemelo.madrid.es/es/) | En revisión | GeoDataLake, arquitectura federada, simulación y aplicaciones urbanas |
| [Málaga Pulse](https://malaga.is/pulse) | Málaga, España | [Mapa urbano en tiempo real](https://malaga.is/pulse) | Analizado documentalmente | Datos abiertos de movilidad, cámaras, aparcamientos y servicios urbanos en un mapa unificado |
| [Gemelo Digital 3D de Vigo](https://mapas.vigo.org/pages/gemelo-digital-3d-vigo) | Vigo, Galicia, España | [Portal de mapas de Vigo](https://mapas.vigo.org/pages/gemelo-digital-3d-vigo) | Analizado documentalmente | Más de 25 visores 3D en siete temáticas: simulación, analítica urbana, patrimonio, edificios, población, servicios y nubes de puntos |
| [Gemelo Digital de Segovia](https://gemelo-digital-aytosegovia.hub.arcgis.com/) | Segovia, Castilla y León, España | [Portal ArcGIS Hub](https://gemelo-digital-aytosegovia.hub.arcgis.com/) | Pendiente | Referencia municipal de gemelo digital; funcionalidades y arquitectura por inspeccionar |
| [SIGData – OMM (IMIDA)](https://sigdata.imida.es/omm/) | Región de Murcia, España (por confirmar) | [Visor SIGData OMM](https://sigdata.imida.es/omm/) | Pendiente | Referencia de visor SIG temático; ámbito, variables y servicios por identificar |


---

## Referencias incorporadas

Fecha de alta inicial: 2026-12-06. Las fichas se completarán progresivamente. Los datos no confirmados se identifican expresamente como pendientes.





### Gemelo Digital de Segovia

**Identificación**

- **Ciudad / ámbito territorial:** Segovia, Castilla y León, España.
- **Entidad responsable:** Ayuntamiento de Segovia (según la identificación del portal; pendiente de contraste documental).
- **URL principal:** https://gemelo-digital-aytosegovia.hub.arcgis.com/
- **Fecha de consulta:** 2026-12-08.
- **Estado del análisis:** Pendiente.
- **Tipo de referencia:** Portal municipal identificado como gemelo digital, publicado mediante ArcGIS Hub.

**Descripción y observaciones**

Se incorpora el portal facilitado como referencia de gemelo digital urbano de Segovia. La página es accesible y su título identifica el recurso como «Gemelo Digital», pero la consulta automatizada no ha devuelto contenido textual suficiente para describir con rigor sus aplicaciones, datos o arquitectura.

No se atribuyen funcionalidades concretas —como análisis de sombras, catastro 3D, potencial solar, modelos de edificios o simulación— hasta poder contrastarlas directamente en el portal o en documentación institucional.

**Interés para Qurtuba Geohub**

- Analizar la organización del portal y la relación entre página de entrada, visores y aplicaciones temáticas.
- Identificar las tareas urbanas que resuelve y los perfiles de usuario a los que se dirige.
- Revisar la representación 2D/3D, las herramientas de consulta y la información asociada a los elementos espaciales.
- Identificar fuentes de datos, servicios geoespaciales, tecnologías y condiciones de reutilización, únicamente cuando exista evidencia.
- Comparar el modelo de publicación y navegación con la arquitectura estática y el visor de Qurtuba Geohub.

**Limitaciones del análisis**

Ficha de alta inicial basada en la URL proporcionada y en la identificación visible del portal. No se ha podido recuperar contenido textual suficiente para verificar funcionalidades, fuentes, servicios, tecnologías, licencias o grado de actualización. Se mantiene el estado **Pendiente** hasta una inspección funcional y documental.

Fuente: [Gemelo Digital de Segovia — portal ArcGIS Hub](https://gemelo-digital-aytosegovia.hub.arcgis.com/).

### SIGData – OMM (IMIDA)

**Identificación**

- **Ámbito territorial:** Región de Murcia, España (pendiente de confirmar).
- **Entidad / organismo asociado:** Instituto Murciano de Investigación y Desarrollo Agrario y Medioambiental (IMIDA), según la identificación facilitada.
- **URL principal:** https://sigdata.imida.es/omm/
- **Fecha de consulta:** 2026-12-08.
- **Estado del análisis:** Pendiente.
- **Tipo de referencia:** Visor SIG temático identificado como OMM dentro del portal SIGData.

**Descripción y observaciones**

Se incorpora el visor SIGData OMM como referencia complementaria para estudiar la publicación cartográfica de información temática. La ruta y el organismo facilitados permiten registrar el recurso, pero no se ha podido acceder a su contenido durante esta revisión.

La expansión del acrónimo OMM, el objeto temático concreto, la cobertura territorial, las variables representadas y la naturaleza temporal de los datos quedan pendientes de confirmación. Por tanto, no se clasifica todavía como gemelo digital ni se presupone que disponga de sensores, datos en tiempo real o capacidades de simulación.

**Interés para Qurtuba Geohub**

- Estudiar el diseño de un visor SIG especializado y la organización de sus capas temáticas.
- Identificar cómo se representan y consultan observaciones o variables ambientales, si se confirma esa temática.
- Revisar la procedencia, cobertura, escala, resolución temporal y metadatos de los datos.
- Identificar servicios de mapas, APIs y formatos interoperables utilizados para la publicación.
- Valorar patrones reutilizables para futuros visores temáticos y conjuntos de datos de Qurtuba Geohub.

**Limitaciones del análisis**

Ficha de alta inicial basada en la URL proporcionada. El recurso no ha podido inspeccionarse; no se han verificado el significado de OMM, las variables, los servicios, las tecnologías, la frecuencia de actualización ni las condiciones de reutilización. Se mantiene el estado **Pendiente**.

Fuente: [SIGData – OMM, IMIDA](https://sigdata.imida.es/omm/).

### Gemelo Digital 3D de Vigo

**Identificación**

- **Ciudad / ámbito territorial:** Vigo, Galicia, España.
- **Entidad responsable:** Concello de Vigo.
- **Iniciativa relacionada:** Vigo Vertical, financiada mediante fondos DUSI, según la documentación municipal.
- **URL del portal:** https://mapas.vigo.org/pages/gemelo-digital-3d-vigo
- **Portal municipal de datos abiertos:** https://datos.vigo.org/es/xemelgo-dixital-de-vigo/
- **Fecha de consulta:** 2026-12-06.
- **Estado del análisis:** Analizado documentalmente.
- **Tipo de referencia:** Gemelo digital urbano 3D con catálogo de visores temáticos.

**Descripción general**

El Concello de Vigo describe el proyecto como una representación digital tridimensional de la ciudad construida a partir de datos de edificios, modelos digitales del terreno, cartografía y nubes de puntos. El portal ofrece más de 25 visores web 3D interactivos, agrupados en siete temáticas, para explorar la ciudad, consultar información municipal, visualizar reconstrucciones y proyectos futuros, y mostrar resultados de análisis espaciales.

La documentación municipal presenta el portal también como laboratorio urbano para realizar análisis avanzados y simulaciones, además de como canal de comunicación y difusión de información a la ciudadanía.

**Estructura funcional: siete temáticas**

1. **Vigo futuro 3D:** representación de proyectos urbanos antes de su ejecución, con ejemplos como el ascensor Halo y las rampas de Gran Vía.
2. **Analíticas 3D de ciudad:** análisis de energía solar, ruido, inundabilidad, sombras, zonas de calor y otras variables urbanas.
3. **Reconstrucciones de ciudad:** reconstrucciones y visitas virtuales de espacios y etapas históricas, como el monte de O Castro y una representación de Vigo del siglo XIX; incluye reconstrucción del arbolado a partir de nubes de puntos.
4. **Mapas 3D de servicios de ciudad:** información de tráfico, turismo, transporte y otros servicios.
5. **Información de edificios:** visualización temática de edificios por usos y otras características, junto con información y croquis catastrales.
6. **Distribución de población:** mapas 3D de densidad y distribución de población por edificios, distritos, secciones y grupos de edad.
7. **Nubes de puntos e imágenes 360º:** consulta de nubes de puntos procedentes de mobile mapping municipal y LiDAR del PNOA, además de imágenes panorámicas 360º. La documentación de presentación del proyecto menciona más de 70.000 imágenes.

**Datos y modelos de partida descritos**

- Datos de edificios.
- Modelos digitales del terreno.
- Cartografía municipal.
- Nubes de puntos de captura móvil y LiDAR del PNOA.
- Información catastral y atributos de edificios.
- Información demográfica.
- Datos temáticos de servicios municipales y variables ambientales.

La documentación municipal indica que los modelos se publican en abierto para su reutilización por ciudadanía, empresas e investigadores. La disponibilidad, licencia y condiciones de descarga de cada recurso deben comprobarse en su catálogo o servicio correspondiente.

**Capacidades de interacción descritas**

- Navegación tridimensional por la ciudad y los edificios.
- Visualización de escenarios urbanos futuros.
- Consulta de resultados de analíticas espaciales.
- Mediciones y secciones tridimensionales.
- Visitas virtuales a espacios de interés.
- Exploración de nubes de puntos e imágenes 360º.
- Consulta de cartografía y datos municipales desde el navegador web, sin instalar software específico.

**Observaciones verificadas documentalmente**

La descripción funcional y los datos de partida se han contrastado con el portal municipal de datos abiertos y con la información institucional del Concello de Vigo. La cifra de más de 25 visores y la clasificación en siete temáticas aparecen en la documentación municipal. La cifra de más de 70.000 imágenes 360º procede de la documentación de presentación del proyecto y debe entenderse como dato publicado por el propio proyecto, no como recuento verificado actualmente.

Fuentes:
- [Concello de Vigo — Gemelo Digital 3D de Vigo](https://datos.vigo.org/es/xemelgo-dixital-de-vigo/).
- [Portal de mapas — Gemelo Digital 3D de Vigo](https://mapas.vigo.org/pages/gemelo-digital-3d-vigo).
- [Concello de Vigo — presentación institucional de Vigo 3D](https://www.xornal.vigo.org/noticias/29680-abel-caballero-vigo-3d-e-un-dos-maiores-proxectos-deste-tipo-desenvolto-nunha-cidade-espanola).

**Elementos de interés para Qurtuba Geohub**

- **Catálogo de aplicaciones temáticas:** organizar la plataforma como un conjunto de visores especializados conectados a una base de datos y servicios comunes.
- **Analítica urbana aplicada al modelo 3D:** incorporar resultados de geoprocesamiento (radiación solar, sombras, inundabilidad, ruido o isla de calor) como capas y experiencias explorables.
- **Escenarios de transformación urbana:** comparar estado actual y propuestas de intervención mediante modelos 3D georreferenciados.
- **Integración de datos de captura de realidad:** combinar modelos de edificios y terreno con nubes de puntos LiDAR/mobile mapping e imágenes 360º.
- **Información semántica de edificios:** relacionar entidades 3D con usos, antigüedad, datos catastrales, población y otros indicadores.
- **Dimensión demográfica:** representar población y estructura por edad en distintas unidades espaciales y, cuando proceda, asociarla a edificios.
- **Difusión del patrimonio:** utilizar reconstrucciones históricas y visitas virtuales como aplicaciones de divulgación territorial.
- **Acceso desde navegador:** ofrecer experiencias 3D sin requerir instalación local, teniendo en cuenta las capacidades del dispositivo.

**Propuestas derivadas (no aprobadas)**

- Diseñar un catálogo de visores o aplicaciones temáticas de Qurtuba Geohub, con navegación común y servicios de datos compartidos.
- Priorizar un primer conjunto de analíticas urbanas reproducibles mediante geoprocesamiento SIG: potencial solar, sombras, inundabilidad y exposición al calor.
- Evaluar un flujo de integración de nubes de puntos LiDAR y mobile mapping para enriquecer el modelo urbano y validar geometrías.
- Estudiar una ficha de edificio que vincule geometría 3D, atributos catastrales, usos y variables territoriales.
- Explorar la publicación de escenarios de planeamiento o proyectos urbanos sobre el contexto 3D existente.
- Valorar imágenes 360º georreferenciadas como complemento de la cartografía y de los modelos tridimensionales.
- Separar en la arquitectura los datos fuente, los procesos analíticos, los resultados derivados y las aplicaciones de visualización.

**Limitaciones del análisis**

La ficha se basa en documentación pública municipal y de presentación del proyecto. No se ha realizado una auditoría técnica de los visores ni se han identificado de forma concluyente sus motores de visualización, APIs, servicios OGC, formatos de distribución 3D, esquema de datos o licencias dataset por dataset. Tampoco se ha comprobado el estado operativo actual de cada uno de los más de 25 visores. Las capacidades enumeradas describen funcionalidades publicadas por el Concello, no una evaluación independiente de su funcionamiento actual.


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

**Del visor 3D al gemelo digital**

La publicación distingue tres niveles que conviene no confundir:

1. **Visualización 3D:** representación gráfica de geometrías, útil para explorar y comunicar, pero sin semántica ni comportamiento por sí sola.
2. **Modelo urbano:** añade estructura y significado a los objetos —edificios, infraestructuras, espacios públicos— mediante modelos como CityGML o CityJSON y datos de referencia.
3. **Gemelo digital:** incorpora además información temporal, procesos de actualización y, cuando existe, datos operacionales de sensores y sistemas municipales. Su valor está en mantener la representación alineada con la ciudad y en permitir análisis o simulación.

Por tanto, un visor 3D no es automáticamente un gemelo digital, y un gemelo digital no se agota en una escena tridimensional.

**Gobierno del dato, interoperabilidad y reutilización**

El artículo sitúa los datos abiertos como infraestructura habilitadora del gemelo digital. Para que esa infraestructura sea útil, la publicación subraya:

- **Gobierno del dato:** disponibilidad, calidad, semántica explícita, trazabilidad y condiciones de acceso definidas.
- **Interoperabilidad:** estándares abiertos y APIs normalizadas para reducir integraciones específicas y facilitar la combinación de datos.
- **Trazabilidad:** conservación de procedencia, fecha, calidad y condiciones de uso de la información empleada.
- **Reutilización:** conjuntos y servicios concebidos para alimentar varios casos de uso, evitando duplicidades y dependencias innecesarias.
- **Colaboración:** la publicación de datos y el mantenimiento del gemelo requieren coordinación entre productores, mantenedores y consumidores de información.

Estos elementos se recogen como lectura documental del artículo, no como decisión tecnológica ni como arquitectura aprobada para Qurtuba GeoHub.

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
7. **Distinción conceptual:** presentar el gemelo digital como horizonte evolutivo y no como sinónimo de visor 3D, evitando prometer simulación o comportamiento operacional antes de verificarlo.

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
