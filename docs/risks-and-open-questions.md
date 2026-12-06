# Riesgos y preguntas abiertas

Fecha: 2026-12-06. Las preguntas resueltas viven en `docs/build-brief.md`, `docs/technical-discovery.md` y `docs/adr/`.

## Riesgos

1. **Alcance.** Dos flujos de datos con la misma prioridad (datos abiertos e IoT), catálogo amplio desde la v1, 3D con dos fuentes y laboratorio de ideas, con un único mantenedor. Es la decisión del autor; el riesgo es no llegar a cerrar el MVP. La zona piloto acota solo el 3D y el IoT.
2. **Licencias y redistribución.** El catálogo es redistribución directa de datos de terceros. Las condiciones se conocen a grandes rasgos pero no están documentadas fuente por fuente.
3. **Dependencia de terceros.** Los feeds IoT y las fuentes oficiales pueden cambiar de URL, formato, límites o disponibilidad, y el recolector depende de ellos.
4. **Teselas 3D de PNOA/LiDAR en deck.gl.** Hay que comprobar que el soporte de deck.gl para esas teselas es suficiente para la v1.
5. **Límites del hosting inicial.** Un catálogo amplio y datos 3D pueden crecer mucho. Hay que validar los límites de tamaño de GitHub Pages y del repositorio, además de que el flujo de publicación soporte las actualizaciones previstas.

## Preguntas abiertas

### Blocking next phase

- Zona piloto concreta (límites exactos; el casco histórico es el ejemplo manejado).
- Dataset abierto y feed IoT concretos para el MVP.
- Lista inicial de fuentes oficiales del catálogo y cuántas entran en la v1.
- Duración del "periodo definido" del criterio de éxito 2.
- Documentar licencia, atribución y límites de redistribución de cada fuente antes de publicar.

### Implementation-time

- Validar el despliegue inicial en GitHub Pages, incluidas rutas de la aplicación, tamaños y flujo de publicación; reconsiderar el proveedor si las necesidades superan sus límites.
- Referencias de inspiración de diseño (las aportará el autor) y de ahí la identidad visual.
- Modelo y formato de los metadatos de procedencia.
- Frecuencia de las instantáneas y latencia aceptable de los feeds IoT.
- Retención del histórico de instantáneas.
- Comportamiento responsive/móvil e idioma de la interfaz.
- Experimento técnico para validar las teselas PNOA/LiDAR en deck.gl (riesgo 4).

### Later

- Estándar de API para exponer los datos (se empieza con ficheros descargables).
- Tipo de simulación o analítica del gemelo digital (área de investigación del laboratorio de ideas).
