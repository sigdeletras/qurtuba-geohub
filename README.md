# Qurtuba Geohub

**Qurtuba Geohub** es una plataforma abierta de información geoespacial sobre Córdoba (España), concebida como laboratorio de datos territoriales y base para explorar el concepto de gemelo digital urbano.

El proyecto reúne datos abiertos de fuentes públicas, visualización 3D, información IoT y experimentos geoespaciales. Además de ofrecer recursos reutilizables, documenta las decisiones técnicas y las posibilidades de aplicación de estas tecnologías.

> Esta implementación añade un visor inicial de Córdoba con ortofotografía PNOA en 2D y teselas PNOA 3D. El catálogo, los edificios LOD1, IoT y el resto de funciones descritas siguen en desarrollo.

## Objetivos

- Explorar y mostrar un gemelo digital de Córdoba mediante visualización 3D y datos dinámicos.
- Recopilar, procesar y publicar conjuntos de datos geoespaciales de fuentes abiertas, con información sobre su procedencia y licencia.
- Ofrecer un catálogo público y descargable de datos.
- Experimentar con sensores IoT, analítica territorial y nuevas formas de visualización.
- Compartir desarrollos, pruebas y aprendizajes en un laboratorio de ideas.

## Alcance inicial

El MVP plantea una zona piloto de Córdoba en la que integrar:

- Teselas 3D de PNOA y LiDAR como contexto visual.
- Edificios LOD1 derivados de Catastro INSPIRE como elementos interactivos y analíticos.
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
- **Datos 3D:** teselas PNOA/LiDAR para contexto y LOD1 de Catastro INSPIRE para interacción.
- **Publicación:** ficheros estáticos y PMTiles.
- **Datos abiertos:** registro curado de fuentes en Git y procesos automáticos de recolección.
- **IoT:** combinación de consulta directa cuando sea posible e instantáneas periódicas.
- **Calidad:** ESLint, Prettier, TypeScript y Vitest en frontend; Ruff, mypy y pytest en Python; pre-commit y GitHub Actions.

Consulta los ADR para conocer el alcance y la justificación de cada decisión. Las tecnologías o componentes que todavía figuran como pendientes no deben interpretarse como decisiones cerradas.

## Desarrollo con IA agéntica

El desarrollo del proyecto se realizará mediante flujos de trabajo con agentes de IA y proveedores como ChatGPT, Claude CLI y GitHub Copilot, entre otros que puedan incorporarse.

En la etapa inicial se utilizarán las modalidades y suscripciones gratuitas disponibles. Cuando las necesidades del proyecto lo justifiquen, se podrá valorar la contratación de servicios de pago, inicialmente Claude.

Qurtuba Geohub también servirá como entorno de experimentación para evaluar y documentar cómo puede contribuir la IA al ciclo de vida del software: análisis, diseño, especificación, programación, pruebas, revisión, documentación y mantenimiento. Se registrarán tanto los resultados y mejoras como las limitaciones, errores, costes y necesidades de supervisión humana.

La estrategia, las condiciones de uso y el método de evaluación se describen en [Desarrollo asistido por IA](docs/ai-development.md).

## Estado del proyecto

El proyecto está iniciando su implementación y cuenta con una portada informativa; esta rama incorpora un visor inicial de Córdoba. El visor usa el WMS PNOA en 2D y el servicio de teselas indicado para 3D; no incluye todavía edificios LOD1, una delimitación de zona piloto, datasets ni funciones IoT.

El avance se organiza mediante funcionalidades verificables. Consulta [PROGRESS.md](PROGRESS.md) para conocer el estado registrado y [feature_list.json](feature_list.json) para consultar el backlog.

## Documentación

- [Visión, principios y modelo de plataforma](docs/project-vision.md)
- [Contexto y vocabulario](CONTEXT.md)
- [Build brief: objetivos y MVP](docs/build-brief.md)
- [Modelo de dominio](docs/domain-model.md)
- [Descubrimiento técnico](docs/technical-discovery.md)
- [Riesgos y preguntas abiertas](docs/risks-and-open-questions.md)
- [Diseño visual y de interfaz](DESIGN.md)
- [Guía de diseño de interfaces geoespaciales web](docs/design/geospatial-viewer-design.md)
- [Requisito del buscador y geolocalizador transversal](docs/requirements/buscador-geolocalizador-transversal.md)
- [Especificación del visor inicial](docs/specs/visor-navegacion-3d.md)
- [Desarrollo asistido por IA](docs/ai-development.md)
- [Flujo de trabajo mediante GitHub Issues y SDD](docs/development/github-issue-workflow.md)
- [Decisiones de arquitectura (ADR)](docs/adr/)
- [Instrucciones para agentes](AGENTS.md)
- [Registro de progreso](PROGRESS.md)
- [Backlog de funcionalidades](feature_list.json)

## Forma de trabajo

El desarrollo sigue un enfoque de **Spec-Driven Development (SDD)**: las funcionalidades se concretan mediante especificaciones, criterios de aceptación y verificaciones antes de considerarse terminadas.

Los cambios se realizan siempre en ramas específicas y se proponen mediante Pull Requests hacia `master`. No se realizan commits directos a `master` ni se integran PR sin revisión y aprobación.

Para crear un PR desde PowerShell, usa `.\scripts\new-pr.ps1`. Requiere GitHub CLI autenticado (`gh auth login`), una rama publicada y un árbol de trabajo limpio. El script comprueba esos requisitos, evita PR duplicados y pide confirmación antes de crear el PR. Admite `-Title`, `-Body` y `-Draft`; `-WhatIf` muestra lo que haría sin crear nada.

## Licencias y procedencia de datos

La licencia del software y las condiciones de redistribución de cada fuente de datos deben documentarse de forma explícita. Antes de publicar un conjunto de datos se comprobarán su licencia, atribución y posibles restricciones de reutilización.

## Participación

El repositorio es público y permite consultar la evolución, documentación y experimentos del proyecto. Las propuestas y contribuciones deben respetar las decisiones arquitectónicas vigentes y el flujo de revisión mediante Pull Requests.
