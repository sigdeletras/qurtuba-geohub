# Contexto: qurtuba-geohub

Glosario del dominio. Solo recoge términos estables. No es un PRD, un cuaderno de notas ni un registro de decisiones (ver `docs/adr/`).

Idioma de los documentos del proyecto: español, con términos técnicos en inglés.

## Términos

**Ámbitos de plataforma**
Etiquetas editoriales que organizan la comunicación pública de Qurtuba GeoHub: **Datos**, **Explorar**, **Analizar**, **Laboratorio** y **Cuaderno**. No son entidades de dominio, servicios ni secciones con paridad funcional; la portada no muestra su estado; el estado real de cada feature está en `feature_list.json`.

**Datos**
Ámbito de plataforma dedicado a las fuentes, conjuntos y metadatos de procedencia: qué información pública existe, de dónde procede y en qué condiciones puede reutilizarse.

**Explorar (ámbito de plataforma)**
Ámbito de plataforma que reúne el acceso al territorio: el visor 2D/3D, las áreas demostrativas y los recursos y capas disponibles. No equivale al estado inicial del visor sin capacidad de operación activa, que se define más abajo.

**Analizar**
Ámbito de plataforma que agrupa las capacidades de consulta, medición, indicadores y análisis territorial. Su disponibilidad es incremental y no implica simulación ni analítica avanzada.

**Laboratorio**
Ámbito de plataforma donde se documentan prototipos y experimentos, incluidos los relacionados con IoT, 3D y tecnologías geoespaciales. En «Cómo se construye Qurtuba» (apartado «Líneas de IA») se distinguen tres líneas: desarrollo agéntico como metodología actual de construcción, IA aplicada a SIG como experimentación profesional e IA integrada en la plataforma como investigación exploratoria. Un experimento o una línea de investigación no es una funcionalidad de producción.

**Cuaderno**
Sección editorial y de memoria técnica del proyecto. Publica artículos revisados sobre metodología, decisiones, desarrollos, formación y experimentación; no es un blog corporativo, un registro de commits ni un canal de publicación automática.

**Gemelo digital**
Concepto transversal y horizonte evolutivo de Qurtuba GeoHub, no una sección ni un sinónimo de visor 3D. Designa la representación estructurada de Córdoba que integra geometría, semántica, datos de referencia, información temporal y, cuando exista, datos operativos. La v1 explora 3D y datos vivos en la zona piloto; la simulación y el comportamiento operacional se investigan en el laboratorio de ideas.

**Laboratorio de ideas**
Sección pública de la plataforma donde se exponen experimentos interactivos acompañados de su explicación escrita (ficha).

**Aplicación (de la plataforma)**
Producto público con página de entrada, ficha y alcance propios, compuesto con módulos del núcleo compartido del visor (ADR 0012). Publicadas: Explorador (`visor.html`: catálogo de datos abiertos y mediciones en planta, solo 2D), Gemelo urbano (`gemelo.html`: dashboard de edificios LOD1 por ámbito, con indicadores, gráficos y mapa en una misma página, catálogo y mediciones 2D, en 2D y 3D, sin teselas PNOA) y Vista aérea 3D (`vista-aerea-3d.html`: malla fotográfica PNOA solo en 3D, limitada a su cobertura, con fondo neutro, buscador limitado a la zona cubierta y consulta de coordenada con Z bruta). Los enlaces antiguos de `visor.html` que abrían el LOD1 redirigen al Gemelo urbano y los que abrían la vista 3D o las teselas PNOA, a la Vista aérea 3D. «Capacidad del visor» describe el modelo anterior, sustituido por este.

**Módulo del visor**
Pieza del núcleo compartido que una aplicación incluye o no: buscador, selector 2D/3D, mapas base, mediciones 2D, catálogo, LOD1, malla PNOA 3D y consulta PNOA. El registro `src/viewer-apps.ts` declara qué módulos compone cada aplicación y valida las reglas de composición.

**Capacidad del visor**
Término del modelo anterior al ADR 0012, que se conserva en el código. Caso de uso o función que el visitante activa en una aplicación sin recargar la página. Declara sus vistas, herramientas o capas asociadas, ámbito, contenido de ficha y configuración de cámara, y no duplica el visor. Ejemplos: Mediciones y Edificios 3D (LOD1). Los antiguos identificadores de aplicación se conservan como alias de URL y ficha.

**Capa del visor**
Conjunto de datos que se puede activar o desactivar de forma independiente en una aplicación, con su propio estado, atribución y reglas de interacción. Ejemplos: teselas 3D PNOA (Vista aérea 3D) y edificios LOD1 (Gemelo urbano). No implica co-registro vertical ni mediciones combinadas entre capas.

**Herramienta del visor**
Acción concreta que activa o usa una capacidad. Las herramientas de vista (`2D`, `3D`) cambian la representación; las de operación (consulta de coordenadas, medición) actúan sobre el mapa.

**Menú de herramientas**
Agrupación declarada de herramientas de operación que se despliega desde la barra de cada aplicación. Solo se muestra si tiene herramientas para la vista activa y permanece abierto un menú cada vez. Ejemplo: Mediciones.

**Explorar (estado del visor)**
Estado inicial y limpio de una aplicación, sin capacidad de operación ni capa opcional activa: permite navegar en las vistas que ofrezca y activar herramientas o capas desde la barra sin recargar. No debe confundirse con el ámbito de plataforma homónimo.

**Fuente de datos**
Origen externo de datos, con su licencia y atribución. Ejemplos: Catastro, PNOA, un feed meteorológico.

**Conjunto de datos (dataset)**
Colección de datos geoespaciales ya procesada y publicada por la plataforma. No confundir con la fuente de datos de la que procede.

**Recurso**
Cada uno de los datos geográficos de un conjunto de datos, con su propio fichero, geometría y procedencia. Se descarga desde el catálogo o se carga en una aplicación, y conserva ese nombre en el mapa.

**Feed IoT**
Fuente externa de observaciones de sensores en tiempo real o casi real.

**Instantánea**
Copia periódica de un feed IoT publicada como fichero estático.

**Capa**
Representación de datos en el visor. En la interfaz se reserva a lo que no procede del catálogo (edificios LOD1, PNOA 3D); en el código designa también la representación de un recurso en el mapa. Véase también «Capa del visor».

**Red a pie**
Grafo de nodos y aristas derivado de los tramos del CDAU, sin autovías ni enlaces, que se usa para calcular distancias andando. Es un producto interno modificado, no un recurso del catálogo, y no garantiza que cada vía sea transitable.

**Distancia por red**
Metros que se recorren por la red a pie entre dos puntos, más el acceso en línea recta (hasta 50 m) desde cada punto a la arista más cercana. No es la distancia en línea recta ni un tiempo de recorrido. Si no hay red cerca o los puntos no están conectados, no existe distancia por red.

**Área de influencia**
Conjunto de lugares situados a una distancia por red dada, o menor, desde un origen. Es también el nombre de la herramienta prevista que cuenta los elementos de los recursos cargados dentro de esa área; todavía no está publicada.

**Ámbito de análisis**
Conjunto de edificios publicados sobre el que se calculan las cifras del Gemelo urbano (hoy, Noroeste (zona piloto), Santa Cruz y Pol. Ind. Las Quemadas). El visitante lo elige y no cambia al mover el mapa. No es el encuadre, que es la parte del territorio visible en pantalla, ni un límite administrativo: la delimitación de Noroeste es manual y no coincide por definición con el distrito oficial.

**Filtro**
Condición que el visitante marca en un gráfico del Gemelo urbano (uso, inmuebles residenciales o décadas de construcción) o pone con una zona dibujada. Actúa dentro del ámbito de análisis: atenúa en el mapa los edificios que no cumplen y recalcula las cifras, sin ocultar edificios. Cambiar de ámbito quita los filtros.

**Zona dibujada**
Polígono de 3 a 20 vértices que el visitante traza sobre el mapa del Gemelo urbano para filtrar. Un edificio está dentro si lo está el centroide de su huella. No es un ámbito de análisis, que viene publicado y fija el universo de las cifras, ni la zona piloto. No se guarda ni se envía: solo viaja en el enlace compartido.

**Zona piloto**
Área acotada de Córdoba donde se demuestra el 3D y el IoT del MVP (por ejemplo, el casco histórico; zona exacta pendiente).

**Experimento**
Pieza interactiva del laboratorio de ideas.

**Ficha**
Explicación escrita que acompaña a un experimento o a una aplicación de la plataforma. La de una aplicación dice qué permite, cómo se usa, con qué límites, qué versión está publicada, qué ha cambiado y qué está planificado o en estudio.

**Catálogo**
Listado público y descargable de los conjuntos de datos publicados por la plataforma.

**Metadatos de procedencia**
Registro del origen, la licencia, la fecha de descarga y las transformaciones aplicadas a cada conjunto de datos.
