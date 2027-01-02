# Qurtuba GeoHub

**Qurtuba GeoHub** es una iniciativa abierta de información geoespacial sobre Córdoba (España). Reúne datos territoriales, herramientas de exploración, capacidades de análisis y experiencias tecnológicas para comprender mejor la ciudad y explorar de forma progresiva el concepto de gemelo digital urbano.

Es un proyecto propio e independiente, impulsado por **Patricio Soriano Castro**, geógrafo y desarrollador especializado en tecnologías de información geográfica. Su contexto profesional actual se sitúa en el Área de SIG y Desarrollo de Geoinnova, mientras que la iniciativa se desarrolla desde SIGdeletras y la comunidad geoespacial abierta. La página [Origen y enfoque](origen.html) reúne su trayectoria, comunidades y enlaces de referencia.

La visión, los principios y el modelo de plataforma se desarrollan en [Visión, principios y modelo de plataforma](docs/project-vision.md).

## Propósito

Qurtuba GeoHub busca reunir información geoespacial de Córdoba, explicar su procedencia y facilitar su consulta y reutilización. La plataforma conecta datos abiertos, representación cartográfica, análisis territorial y experimentación tecnológica.

Un gemelo digital urbano no es únicamente una representación tridimensional. Requiere datos de calidad, metadatos de procedencia, interoperabilidad, dimensión temporal cuando exista y herramientas para consultar, analizar y experimentar con la información. La plataforma aporta valor antes de alcanzar ese horizonte y distingue con claridad las capacidades implementadas, en desarrollo, propuestas y experimentales.

## Modelo de plataforma

La comunicación del proyecto se organiza en cinco ámbitos. La taxonomía es conceptual y no implica que todos dispongan ya de una sección funcional completa.

| Ámbito          | Estado actual | Contenido previsto                                                                                      |
| --------------- | ------------- | ------------------------------------------------------------------------------------------------------- |
| **Datos**       | En desarrollo | Catálogo y observatorio de información territorial, procedencia, licencias, caracterización y calidad.  |
| **Explorar**    | Disponible    | Tres aplicaciones (Explorador, Gemelo urbano y Vista aérea 3D) para consultar el territorio en 2D y 3D. |
| **Analizar**    | Planificado   | Indicadores, estadísticas, análisis espacial y conocimiento territorial con método explicable.          |
| **Laboratorio** | En desarrollo | Prototipos, datos dinámicos, IoT, 3D y experimentación con IA geoespacial.                              |
| **Cuaderno**    | Disponible    | Metodologías, experiencias, decisiones técnicas, formación y transferencia de conocimiento.             |

El **gemelo digital urbano** es un concepto transversal y un objetivo evolutivo. No es una sexta sección ni debe confundirse con disponer de una aplicación 3D.

## Estado actual

Córdoba se explora con tres aplicaciones. El **Explorador** (`visor.html`) ofrece ortofotografía PNOA y mapas base alternativos, el catálogo de datos abiertos con sus recursos y tablas y la capacidad **Mediciones** (coordenadas y medidas de distancias, longitudes, perímetros y superficies en 2D). El **Gemelo urbano** (`gemelo.html`) muestra los edificios LOD1 de tres ámbitos (Noroeste (zona piloto), Santa Cruz y Pol. Ind. Las Quemadas) en 2D y 3D, como un dashboard: indicadores, gráficos y calidad de los datos del ámbito elegido (no del encuadre) junto al mapa, con temáticas, filtros por uso, inmuebles residenciales y década de construcción desde los gráficos y por zona dibujada en el mapa, ficha del edificio, catálogo y mediciones 2D; el datum vertical del LOD1 permanece sin verificar. La **Vista aérea 3D** (`vista-aerea-3d.html`) recorre en 3D la malla fotográfica PNOA del IGN limitada a la zona cubierta de Córdoba, sobre fondo neutro, con buscador limitado a esa zona y consulta de la coordenada de intersección (Z devuelta por PNOA 3D, sin datum). El buscador y geolocalizador basado en CartoCiudad está en evolución.

El **Cuaderno** publica su primer artículo, que presenta el origen y los objetivos del proyecto. El catálogo de datos abiertos está disponible en el Explorador y en el Gemelo urbano, y la IA forma parte del método de construcción y de una línea de experimentación en desarrollo. El observatorio, la información IoT y los indicadores están planificados, y la extensión municipal de los edificios LOD1 y las funcionalidades de IA integradas en producción siguen siendo líneas propuestas. La delimitación de las primeras áreas demostrativas está pendiente; el Explorador trabaja por ahora con el ámbito municipal y el Gemelo urbano con los tres ámbitos LOD1.

El avance se organiza mediante funcionalidades verificables. Consulta [PROGRESS.md](PROGRESS.md) para conocer el estado registrado y [feature_list.json](feature_list.json) para consultar el backlog.

## Desarrollo agéntico e IA

Qurtuba GeoHub se construye mediante ingeniería de software agéntica, con especificaciones SDD, un entorno de trabajo contextualizado, validaciones técnicas y revisión humana. Los agentes participan en el ciclo de desarrollo, pero no sustituyen la responsabilidad del mantenedor ni aprueban o integran sus propios cambios. El flujo actual mantiene decisiones y autorizaciones humanas; no se inicia automáticamente desde los Issues. La explicación pública y sintética de este método está en [Cómo se construye Qurtuba](como-se-construye.html).

El proyecto distingue tres líneas de trabajo de IA:

- **Desarrollo agéntico:** metodología actual de construcción, bajo dirección y supervisión humana.
- **IA aplicada a SIG y análisis geográfico:** experimentación, aprendizaje y transferencia profesional.
- **IA integrada en la plataforma:** investigación exploratoria, sin funcionalidades comprometidas ni capacidades en producción.

La landing resume la IA en el apartado «IA en Qurtuba» y enlaza a «Cómo se construye Qurtuba», que detalla esta jerarquía.

Consulta la [especificación de la página «Cómo se construye Qurtuba»](docs/specs/como-se-construye-qurtuba.md) y la documentación de [desarrollo asistido por IA](docs/ai-development.md) para conocer el método y sus controles.

## Alcance inicial

El MVP plantea una zona piloto de Córdoba en la que integrar:

- Teselas 3D de PNOA y LiDAR como contexto visual.
- Edificios LOD1 derivados de Catastro INSPIRE como elementos interactivos y analíticos, con el piloto Noroeste (zona piloto) ya disponible como capa independiente.
- Un conjunto de datos abiertos visible en el visor.
- Un feed IoT público, publicado mediante instantáneas periódicas.
- Una primera experiencia documentada en el laboratorio de ideas.

El catálogo de datos abiertos tendrá un alcance más amplio que la zona piloto. La delimitación de esta zona y la selección de las primeras fuentes están pendientes de concretarse.

## Arquitectura prevista

La arquitectura de la v1 es estática y no contempla base de datos ni servidor propio. Los procesos de recopilación y transformación publicarán ficheros que podrán servirse desde un alojamiento estático.

Las decisiones técnicas recogidas hasta ahora incluyen:

- **Frontend inicial:** Vite + TypeScript sin framework, con salida estática.
- **Tareas de datos:** Python 3.12+ con entorno y lockfile de uv.
- **Visualización:** MapLibre GL JS y deck.gl.
- **Datos 3D:** teselas PNOA/LiDAR para contexto y LOD1 de Catastro INSPIRE para interacción, como capas independientes sin co-registro vertical declarado.
- **Publicación:** ficheros estáticos y PMTiles.
- **Datos abiertos:** registro curado de fuentes en Git y procesos automáticos de recolección.
- **IoT:** combinación de consulta directa cuando sea posible e instantáneas periódicas.
- **Calidad:** ESLint, Prettier, TypeScript y Vitest en frontend; Ruff, mypy y pytest en Python; pre-commit y GitHub Actions.

Consulta los ADR para conocer el alcance y la justificación de cada decisión. Las tecnologías o componentes que todavía figuran como pendientes no deben interpretarse como decisiones cerradas.

## Documentación

- [Visión, principios y modelo de plataforma](docs/project-vision.md)
- [Especificación de visión y modelo de plataforma](docs/specs/vision-modelo-plataforma.md)
- [Contexto y vocabulario](CONTEXT.md)
- [Build brief: objetivos y MVP](docs/build-brief.md)
- [Modelo de dominio](docs/domain-model.md)
- [Descubrimiento técnico](docs/technical-discovery.md)
- [Riesgos y preguntas abiertas](docs/risks-and-open-questions.md)
- [Diseño visual y de interfaz](DESIGN.md)
- [Brief de identidad visual](docs/design/brand-brief.md)
- [Guía de diseño de interfaces geoespaciales web](docs/design/geospatial-viewer-design.md)
- [Requisito del buscador y geolocalizador transversal](docs/requirements/buscador-geolocalizador-transversal.md)
- [Especificación del visor inicial](docs/specs/visor-navegacion-3d.md)
- [Especificación del Cuaderno](docs/specs/cuaderno.md)
- [Especificación: Cómo se construye Qurtuba](docs/specs/como-se-construye-qurtuba.md)
- [Referencias de gemelos digitales urbanos](docs/resources/digital-twins.md)
- [Referencias de IA geoespacial e inteligencia territorial](docs/research/geospatial-ai-applications.md)
- [Desarrollo asistido por IA](docs/ai-development.md)
- [Flujo de trabajo mediante GitHub Issues y SDD](docs/development/github-issue-workflow.md)
- [Decisiones de arquitectura (ADR)](docs/adr/)
- [Instrucciones para agentes](AGENTS.md)
- [Registro de progreso](PROGRESS.md)
- [Backlog de funcionalidades](feature_list.json)

## Forma de trabajo

El desarrollo sigue un enfoque de **Spec-Driven Development (SDD)**: las funcionalidades se concretan mediante especificaciones, criterios de aceptación y verificaciones antes de considerarse terminadas.

Los cambios se realizan siempre en ramas específicas y se proponen mediante Pull Requests hacia `master`. No se realizan commits directos a `master` ni se integran PR sin revisión y aprobación.

Para crear un PR desde PowerShell, usa `.\\scripts\\new-pr.ps1`. Requiere GitHub CLI autenticado (`gh auth login`), una rama publicada y un árbol de trabajo limpio. El script comprueba esos requisitos, evita PR duplicados y pide confirmación antes de crear el PR. Admite `-Title`, `-Body` y `-Draft`; `-WhatIf` muestra lo que haría sin crear nada.

## Licencias y procedencia de datos

La licencia del software y las condiciones de redistribución de cada fuente de datos deben documentarse de forma explícita. Antes de publicar un conjunto de datos se comprobarán su licencia, atribución y posibles restricciones de reutilización.

## Participación

El repositorio es público y permite consultar la evolución, documentación y experimentos del proyecto. Las propuestas y contribuciones deben respetar las decisiones arquitectónicas vigentes y el flujo de revisión mediante Pull Requests.
