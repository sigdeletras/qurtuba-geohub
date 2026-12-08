# Contexto: qurtuba-geohub

Glosario del dominio. Solo recoge términos estables. No es un PRD, un cuaderno de notas ni un registro de decisiones (ver `docs/adr/`).

Idioma de los documentos del proyecto: español, con términos técnicos en inglés.

## Términos

**Gemelo digital**
Modelo vivo de Córdoba que combina visualización 3D, datos de sensores IoT en tiempo real o casi real y, a futuro, simulación o analítica. En la v1 se materializa como 3D más datos vivos en la zona piloto; la simulación se investiga en el laboratorio de ideas.

**Laboratorio de ideas**
Sección pública de la plataforma donde se exponen experimentos interactivos acompañados de su explicación escrita (ficha).

**Aplicación del visor**
Caso de uso temático que declara qué vistas, herramientas, ámbito y configuración de cámara activa en el visor compartido. Agrupa herramientas para una tarea concreta y no duplica el visor. Ejemplo: Mediciones.

**Herramienta del visor**
Capacidad concreta que activa una aplicación. Las herramientas de vista (`2D`, `3D`) cambian la representación; las de operación (consulta de coordenadas, medición) actúan sobre el mapa.

**Menú de herramientas**
Agrupación declarada de herramientas de operación que se despliega desde la barra única del visor. Solo se muestra si tiene herramientas para la vista activa y permanece abierto un menú cada vez. Ejemplo: Mediciones.

**Explorar**
Estado del visor sin aplicación activa: permite navegar en 2D y 3D y no muestra herramientas de operación.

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
