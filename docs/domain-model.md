# Modelo de dominio: qurtuba-geohub

Términos definidos en `CONTEXT.md`. Los estados son una propuesta mínima derivada de las decisiones tomadas; se ajustan al implementar.

## Entidades y relaciones

- **Fuente de datos** (1) → (N) **Conjunto de datos**: de una fuente se obtienen uno o más conjuntos.
- **Conjunto de datos** (1) → (N) **Recurso**: un dataset puede contener recursos independientes publicados por el productor.
- **Recurso** (N) → (1) **Fuente de datos**: cada recurso conserva la referencia a su productor/catálogo original.
- **Recurso** (1) → (N) **Distribución**: un recurso de origen puede ofrecerse como enlace externo, copia local o mediante distribuciones derivadas.
- **Distribución** (1) → (N) **Versión de captura/publicación**: las versiones registran la evolución técnica de una distribución sin exigir conservar todos sus binarios.
- **Conjunto de datos** (1) → (1) **Metadatos de procedencia**: cada conjunto lleva sus datos de procedencia; las distribuciones documentan además sus capturas y transformaciones específicas.
- **Catálogo** (1) → (N) **Conjunto de datos**: el catálogo lista los conjuntos publicados.
- **Feed IoT** (1) → (N) **Instantánea**: cada feed genera instantáneas periódicas.
- **Capa** (N) → (1) **Conjunto de datos**, **Distribución** o **Instantánea**: una capa representa datos publicados en el visor.
- **Zona piloto** delimita el 3D y el IoT del MVP.
- **Experimento** (1) → (1) **Ficha**: cada experimento se acompaña de su explicación escrita.

## Definiciones

- **Fuente:** organismo, portal o servicio que produce o distribuye información.
- **Dataset:** unidad temática que se describe y descubre en el catálogo de Qurtuba. Puede agrupar varios recursos de origen.
- **Recurso:** elemento concreto publicado por una fuente (por ejemplo, un fichero GeoJSON o PDF), identificado por el ID original del proveedor cuando exista.
- **Distribución:** forma concreta de acceso a un recurso desde Qurtuba. Puede ser una referencia externa, una copia fiel autorizada o un producto derivado.
- **Versión:** registro de una captura o publicación, con fecha, tamaño, checksum y estado. No implica retención indefinida del fichero binario.
- **Procedencia:** origen, licencia, atribución, fechas de captura y publicación, y transformaciones aplicadas.

## Fuentes 3D

Dos fuentes con roles distintos (ver ADR 0003):

- Teselas PNOA/LiDAR: contexto visual.
- LOD1 generado desde Catastro INSPIRE: capa interactiva y analítica (cada edificio es un objeto con atributos).

## Ciclo de vida

**Fuente:** registrada en el registro curado (Git, con URL, licencia, atribución, frecuencia y política de integración) → consultada por el recolector.

**Dataset/Recurso:** descubierto o registrado → metadatos de origen actualizados → modalidad evaluada → recurso enlazado o capturado, según política → validación → distribuciones y procedencia publicadas. Una ejecución fallida no sustituye la última publicación válida.

**Distribución:** referencia externa, copia local o derivado local. Los derivados se producen sobre copias de trabajo; el original capturado no se modifica.

**Feed IoT / Instantánea:** la instantánea se genera periódicamente y se publica como fichero estático. Donde el feed lo permita, el navegador puede consultarlo directamente.

**Experimento / Ficha:** se publican juntos en el laboratorio de ideas.

## Reglas

- Todo lo publicado es público y de solo lectura.
- No se publica una copia o derivado sin licencia y permiso de redistribución documentados en el registro de fuentes.
- Una ficha de referencia externa puede publicarse cuando la descripción y el enlace estén permitidos por las condiciones de la fuente.
- Cada conjunto publicado lleva metadatos de procedencia (origen, licencia, atribución y fechas).
- Cada distribución local registra captura, checksum, validación y transformaciones.
- La fecha de modificación de la ficha del catálogo no se considera necesariamente fecha de actualización del fichero.
- Los fallos de actualización no borran ni sustituyen la última versión válida.
