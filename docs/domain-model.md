# Modelo de dominio: qurtuba-geohub

Términos definidos en `CONTEXT.md`. Los estados son una propuesta mínima derivada de las decisiones tomadas; se ajustan al implementar.

## Entidades y relaciones

- **Fuente de datos** (1) → (N) **Conjunto de datos**: de una fuente se obtienen uno o más conjuntos.
- **Conjunto de datos** (1) → (1) **Metadatos de procedencia**: cada conjunto lleva los suyos.
- **Catálogo** (1) → (N) **Conjunto de datos**: el catálogo lista los conjuntos publicados.
- **Feed IoT** (1) → (N) **Instantánea**: cada feed genera instantáneas periódicas.
- **Capa** (N) → (1) **Conjunto de datos** o **Instantánea**: una capa representa datos publicados en el visor.
- **Zona piloto** delimita el 3D y el IoT del MVP.
- **Experimento** (1) → (1) **Ficha**: cada experimento se acompaña de su explicación escrita.

## Fuentes 3D

Dos fuentes con roles distintos (ver ADR 0003):

- Teselas PNOA/LiDAR: contexto visual.
- LOD1 generado desde Catastro INSPIRE: capa interactiva y analítica (cada edificio es un objeto con atributos).

## Ciclo de vida

**Fuente de datos**: registrada en el registro curado (Git, con URL, licencia, atribución y frecuencia) → recolectada por el recolector automático.

**Conjunto de datos**: recolectado → publicado en el catálogo con sus metadatos de procedencia → actualizado en cada recolección. Si una tarea falla o los datos no se refrescan en el plazo esperado, la página de estado lo muestra y se alerta al mantenedor.

**Feed IoT / Instantánea**: la instantánea se genera periódicamente y se publica como fichero estático. Donde el feed lo permita, el navegador puede consultarlo directamente.

**Experimento / Ficha**: se publican juntos en el laboratorio de ideas.

## Reglas

- Todo lo publicado es público y de solo lectura.
- No se publica un conjunto de datos sin licencia y atribución documentadas en el registro de fuentes.
- Cada conjunto publicado lleva metadatos de procedencia (origen, licencia, fecha de descarga, transformaciones).
