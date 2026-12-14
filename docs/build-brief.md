# Build brief: qurtuba-geohub

Estado: discovery cerrado; implementación incremental en curso. Fecha: 2026-12-07; actualización: 2026-12-12.
Vocabulario en `CONTEXT.md`. Decisiones difíciles de revertir en `docs/adr/`. Restricciones técnicas en `docs/technical-discovery.md`. Dudas abiertas en `docs/risks-and-open-questions.md`.

## Problema

El Ayuntamiento de Córdoba no tiene una infraestructura de datos espaciales ni un portal de datos abiertos público y mantenido. No hay un lugar único donde consultar, descargar y combinar los datos geoespaciales de la ciudad ni ver su gemelo digital.

## Qué se construye

Una iniciativa abierta y pública, de solo lectura, que cubre ese hueco y comparte conocimiento sobre el territorio desde la experiencia profesional y comunitaria de su impulsor:

- Gemelo digital de Córdoba como horizonte evolutivo: 3D, sensores IoT en tiempo real o casi real y, más adelante, simulación o analítica.
- Catálogo de datos abiertos de fuentes oficiales de Córdoba, descargable y con metadatos de procedencia.
- Recolector automático de datos abiertos e instantáneas IoT.
- Paneles para visualizar los datos.
- Laboratorio de ideas: experimentos interactivos con su explicación escrita.
- Cuaderno editorial: artículos revisados sobre metodología, decisiones, desarrollos y experimentación.

Qurtuba GeoHub es una iniciativa propia y no oficial. No es un producto de Geoinnova ni del Ayuntamiento de Córdoba, y no debe presentarse como portal institucional. La trayectoria del impulsor aporta contexto y capacidad de desarrollo, pero el propósito territorial y la utilidad pública prevalecen sobre la difusión profesional.

La inteligencia artificial se aborda en tres planos diferenciados: el **desarrollo agéntico** como metodología actual de construcción de Qurtuba, bajo supervisión humana; la **IA aplicada a SIG y análisis geográfico** como línea de experimentación, aprendizaje y transferencia profesional; y la **IA integrada en la plataforma** como investigación exploratoria, sin funcionalidades comprometidas. La experimentación geoespacial se documenta en Laboratorio y Cuaderno. Ninguna de estas líneas implica por sí misma capacidades de IA en producción.

## Usuarios y acceso

- Visitantes públicos: acceso de solo lectura, sin cuenta.
- Mantenedor único: el impulsor, único administrador.
- No hay autenticación, roles, colaboradores externos ni escritura pública en la v1. Por tanto no hay revocación ni caducidad de accesos que gestionar.

## Objetivos

- Ofrecer un catálogo de datos abiertos de Córdoba amplio, con fuentes oficiales y procedencia verificable.
- Demostrar capacidades de gemelo digital urbano en varias áreas de Córdoba, asignando a cada una las funcionalidades pertinentes y permitiendo que evolucionen de forma independiente.
- Exponer públicamente recursos e ideas de desarrollo en el laboratorio de ideas.

## No-metas de la v1

- Base de datos y servidor propio (todo estático).
- Simulaciones físicas y analítica avanzada (van al laboratorio de ideas como investigación).
- Cuentas de usuario, colaboradores y escritura pública.
- Sensores propios y hardware.

## MVP

Corte vertical distribuido en varias áreas demostrativas, más el catálogo. Cada área tendrá una delimitación geográfica y una selección explícita de capacidades; no se exige que todas las áreas incluyan todas las funcionalidades.

- Áreas diferenciadas de Córdoba (barrios, sectores o ámbitos temáticos) con límites geográficos propios.
- Capacidades asignables por área: contexto PNOA/LiDAR, edificios LOD1 desde Catastro INSPIRE, datasets abiertos, feeds IoT e indicadores, y análisis territorial.
- Las capacidades se incorporan de forma incremental y pueden tener distinto estado de disponibilidad en cada área.
- Un dataset abierto visible en el visor y un feed IoT público mostrado mediante instantáneas periódicas (consulta directa solo donde el feed lo permita), asociados únicamente a las áreas donde tengan cobertura y sentido.
- Una ficha del laboratorio de ideas.
- Catálogo de datos abiertos amplio, con muchas fuentes oficiales ya en la v1, descargable y con metadatos de procedencia. Su alcance exacto (lista inicial de fuentes) está pendiente.

## Criterios de éxito

1. Al menos dos áreas demostrativas tienen límites geográficos explícitos y pueden consultarse desde una URL pública.
2. Cada área tiene documentada su propia matriz de capacidades, sin exigir paridad funcional entre áreas.
3. Las capas, datasets e indicadores se muestran únicamente en las áreas para las que se han configurado y cuya cobertura se ha validado; sus actualizaciones son automáticas cuando corresponda.
4. El pipeline es reproducible desde cero con un comando y el CI pasa en verde.
5. La ficha del laboratorio de ideas está publicada y difundida (LinkedIn, comunidad SIG).

## Principios de organización territorial

- El área demostrativa es la unidad geográfica de organización y publicación de las experiencias territoriales; no equivale necesariamente a un barrio administrativo.
- La geometría y la configuración funcional de cada área se gestionan por separado.
- La disponibilidad de una capacidad se declara por área y puede evolucionar sin modificar las demás.
- Una capacidad puede compartirse entre varias áreas, y un área puede combinar varias capacidades.
- La ausencia de una capacidad en un área es válida y no constituye una carencia del producto.
- El catálogo general de datos abiertos mantiene un alcance municipal y no queda limitado por las áreas demostrativas.

## Validación del MVP

Los criterios anteriores. La comprobación continua de frescura de los datos se apoya en la página de estado pública (ver Operación).

## Calidad de código

Linting, formato, tipos y tests desde el inicio, aplicados con pre-commit y CI en GitHub Actions, como puerta de cada feature. La pila inicial es Vite + TypeScript para el frontend y Python + uv para las tareas de datos. Las herramientas y comandos están definidos en `AGENTS.md` y en la especificación de bootstrap. Ver `docs/adr/0006-calidad-desde-el-inicio.md` y `docs/adr/0007-pila-inicial-frontend-y-procesamiento.md`.

## Operación

- Propietario operativo: el autor (mantenedor único).
- Observabilidad: página de estado pública con la última actualización de cada conjunto de datos y feed, y alerta al mantenedor cuando falla una tarea (recolector o instantáneas).
- Hosting inicial: GitHub Pages para servir la plataforma estática. La elección es revisable y se podrán valorar otros proveedores más adelante; la generación periódica de datos se ejecutará aparte.

## Diseño visual

El producto tiene interfaz visual. La dirección **archivo y estratos** está adoptada desde el 2026-12-08 y sus tokens globales se integraron con la PR #80: papel blanco, cromo mínimo, verde de señal y burdeos reservado al ámbito del laboratorio. La identidad pública sigue siendo Qurtuba GeoHub; no se crea una marca personal ni se incorporan fotografía, firma o logotipo del impulsor. El ADR 0010 permanece propuesto. Ver `DESIGN.md` y `docs/design/brand-brief.md`.


## Catálogo enriquecido y observatorio

El catálogo de datos abiertos incorpora, además del descubrimiento y descarga, capacidades de caracterización de recursos y explotación estadística del inventario. Se adopta el modelo descrito en ADR 0008 y desarrollado en `docs/specs/catalogo-enriquecido-observatorio.md`.

El alcance funcional comprende:

- **Caracterización por recurso:** análisis del formato, estructura, modelo de datos, atributos, geometría, CRS, extensión, contenido y controles de calidad según el tipo de recurso.
- **Clasificación semántica híbrida:** referencias INSPIRE cuando correspondan, GEMET y vocabulario temático propio de Qurtuba, con conceptos identificables y revisión de etiquetas relevantes.
- **Observatorio del catálogo:** estadísticas por fuente, temática, formato y tipo de recurso; estado de caracterización y calidad; cobertura territorial y evolución cuando existan datos suficientes.
- **Productos analíticos descargables:** inventarios, perfiles, indicadores y estadísticas publicados como recursos estáticos con metodología, procedencia, versión y fecha de generación.

Este alcance forma parte de la evolución del catálogo, pero el observatorio no bloquea el primer corte vertical. La implantación se secuencia después de disponer de recursos recolectados, procedencia y distribuciones estáticas: primero caracterización inicial vectorial/tabular, después productos analíticos y finalmente el panel. Los perfiles de ráster, documental y 3D se incorporarán progresivamente.

La analítica no sustituye los datos originales ni modifica las distribuciones capturadas. Solo se analizarán recursos cuyo acceso y procesamiento estén permitidos. Se mantiene la arquitectura estática, sin base de datos ni servidor propio.
