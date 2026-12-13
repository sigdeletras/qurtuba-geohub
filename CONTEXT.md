# Contexto: qurtuba-geohub

Glosario del dominio. Solo recoge términos estables. No es un PRD, un cuaderno de notas ni un registro de decisiones (ver `docs/adr/`).

Idioma de los documentos del proyecto: español, con términos técnicos en inglés.

## Términos

**Ámbitos de plataforma**
Etiquetas editoriales que organizan la comunicación pública de Qurtuba GeoHub: **Datos**, **Explorar**, **Analizar**, **Laboratorio** y **Cuaderno**. No son entidades de dominio, servicios ni secciones con paridad funcional; cada una declara su propio estado de disponibilidad.

**Datos**
Ámbito de plataforma dedicado a las fuentes, conjuntos y metadatos de procedencia: qué información pública existe, de dónde procede y en qué condiciones puede reutilizarse.

**Explorar (ámbito de plataforma)**
Ámbito de plataforma que reúne el acceso al territorio: el visor 2D/3D, las áreas demostrativas y las capas disponibles. No equivale al estado del visor sin aplicación activa, que se define más abajo.

**Analizar**
Ámbito de plataforma que agrupa las capacidades de consulta, medición, indicadores y análisis territorial. Su disponibilidad es incremental y no implica simulación ni analítica avanzada.

**Laboratorio**
Ámbito de plataforma donde se documentan prototipos y experimentos, incluidos los relacionados con IoT, 3D y tecnologías geoespaciales. En el apartado «IA en Qurtuba» se distinguen tres líneas: desarrollo agéntico como metodología actual de construcción, IA aplicada a SIG como experimentación profesional e IA integrada en la plataforma como investigación exploratoria. Un experimento o una línea de investigación no es una funcionalidad de producción.

**Cuaderno**
Sección editorial y de memoria técnica del proyecto. Publica artículos revisados sobre metodología, decisiones, desarrollos, formación y experimentación; no es un blog corporativo, un registro de commits ni un canal de publicación automática.

**Gemelo digital**
Concepto transversal y horizonte evolutivo de Qurtuba GeoHub, no una sección ni un sinónimo de visor 3D. Designa la representación estructurada de Córdoba que integra geometría, semántica, datos de referencia, información temporal y, cuando exista, datos operativos. La v1 explora 3D y datos vivos en la zona piloto; la simulación y el comportamiento operacional se investigan en el laboratorio de ideas.

**Laboratorio de ideas**
Sección pública de la plataforma donde se exponen experimentos interactivos acompañados de su explicación escrita (ficha).

**Aplicación del visor**
Caso de uso temático que declara qué vistas, herramientas, ámbito y configuración de cámara activa en el visor compartido. Agrupa herramientas para una tarea concreta y no duplica el visor. Ejemplo: Mediciones.

**Herramienta del visor**
Capacidad concreta que activa una aplicación. Las herramientas de vista (`2D`, `3D`) cambian la representación; las de operación (consulta de coordenadas, medición) actúan sobre el mapa.

**Menú de herramientas**
Agrupación declarada de herramientas de operación que se despliega desde la barra única del visor. Solo se muestra si tiene herramientas para la vista activa y permanece abierto un menú cada vez. Ejemplo: Mediciones.

**Explorar (estado del visor)**
Estado del visor sin aplicación activa: permite navegar en 2D y 3D y no muestra herramientas de operación. No debe confundirse con el ámbito de plataforma homónimo.

**Fuente de datos**
Origen externo de datos, con su licencia y atribución. Ejemplos: Catastro, PNOA, un feed meteorológico.

**Conjunto de datos (dataset)**
Colección de datos geoespaciales ya procesada y publicada por la plataforma. No confundir con la fuente de datos de la que procede.

**Feed IoT**
Fuente externa de observaciones de sensores en tiempo real o casi real.

**Instantánea**
Copia periódica de un feed IoT publicada como fichero estático.

**Capa**
Conjunto de datos representado en el visor. Una capa es una vista; el conjunto de datos es el dato publicado.

**Zona piloto**
Área acotada de Córdoba donde se demuestra el 3D y el IoT del MVP (por ejemplo, el casco histórico; zona exacta pendiente).

**Experimento**
Pieza interactiva del laboratorio de ideas.

**Ficha**
Explicación escrita que acompaña a un experimento o a una aplicación del visor.

**Catálogo**
Listado público y descargable de los conjuntos de datos publicados por la plataforma.

**Metadatos de procedencia**
Registro del origen, la licencia, la fecha de descarga y las transformaciones aplicadas a cada conjunto de datos.
