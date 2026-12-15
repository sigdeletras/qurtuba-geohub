# Riesgos y preguntas abiertas

Fecha: 2026-12-07. Las preguntas resueltas viven en `docs/build-brief.md`, `docs/technical-discovery.md` y `docs/adr/`.

## Riesgos

1. **Alcance.** Dos flujos de datos con la misma prioridad (datos abiertos e IoT), catálogo amplio desde la v1, 3D con dos fuentes y laboratorio de ideas, con un único mantenedor. Es la decisión del autor; el riesgo es no llegar a cerrar el MVP. Las áreas demostrativas acotan las funcionalidades territoriales por ámbito; el catálogo municipal general conserva alcance de ciudad.
2. **Licencias y redistribución.** El catálogo es redistribución directa de datos de terceros. Las condiciones se conocen a grandes rasgos pero no están documentadas fuente por fuente.
3. **Dependencia de terceros.** Los feeds IoT y las fuentes oficiales pueden cambiar de URL, formato, límites o disponibilidad, y el recolector depende de ellos.
4. **Dependencia de los servicios geográficos.** El visor depende de disponibilidad, CORS, cobertura real sobre Córdoba y condiciones de uso del WMS y del tileset 3D públicos.
5. **Límites del hosting inicial.** Un catálogo amplio y datos 3D pueden crecer mucho. Hay que validar los límites de tamaño de GitHub Pages y del repositorio, además de que el flujo de publicación soporte las actualizaciones previstas.
6. **Peso del visor en cliente.** MapLibre y deck.gl generan chunks grandes; la vista 3D se carga bajo demanda, pero hay que medir el peso y el rendimiento en dispositivos y redes modestos antes de ampliar el visor.

## Preguntas abiertas

### Blocking next phase

- Selección y delimitación de las primeras áreas demostrativas, con límites exactos y matriz de capacidades por área.
- Dataset abierto y feeds IoT concretos y las áreas a las que se asociarán.
- Lista inicial de fuentes oficiales del catálogo y cuántas entran en la v1.
- Duración del "periodo definido" del criterio de éxito 2.
- Documentar licencia, atribución y límites de redistribución de cada fuente antes de publicar.

### Implementation-time

- Validar el despliegue inicial en GitHub Pages, incluidas rutas de la aplicación, tamaños y flujo de publicación; reconsiderar el proveedor si las necesidades superan sus límites.
- Referencias de inspiración de diseño (las aportará el autor) y de ahí la identidad visual.
- Modelo y formato de los metadatos de procedencia: resuelto con el esquema JSON 1.0 de `docs/specs/metadatos-procedencia.md` (no se declara conformidad con DCAT-AP-ES ni JSON-LD).
- Frecuencia de las instantáneas y latencia aceptable de los feeds IoT.
- Retención del histórico de instantáneas.
- Comportamiento responsive/móvil e idioma de la interfaz.
- Confirmar la cobertura efectiva del tileset 3D sobre Córdoba y documentar sus condiciones de uso antes de ampliar su publicación (riesgo 4).

### Later

- Estándar de API para exponer los datos (se empieza con ficheros descargables).
- Tipo de simulación o analítica del gemelo digital (área de investigación del laboratorio de ideas).
