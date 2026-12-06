# Build brief: qurtuba-geohub

Estado: discovery cerrado; implementación de bootstrap iniciada. Fecha: 2026-12-06.
Vocabulario en `CONTEXT.md`. Decisiones difíciles de revertir en `docs/adr/`. Restricciones técnicas en `docs/technical-discovery.md`. Dudas abiertas en `docs/risks-and-open-questions.md`.

## Problema

El Ayuntamiento de Córdoba no tiene una infraestructura de datos espaciales ni un portal de datos abiertos público y mantenido. No hay un lugar único donde consultar, descargar y combinar los datos geoespaciales de la ciudad ni ver su gemelo digital.

## Qué se construye

Una plataforma personal y pública, de solo lectura, que cubre ese hueco y sirve a la vez de escaparate de los desarrollos e ideas del autor:

- Gemelo digital de Córdoba: 3D, sensores IoT en tiempo real o casi real y, más adelante, simulación o analítica.
- Catálogo de datos abiertos de fuentes oficiales de Córdoba, descargable y con metadatos de procedencia.
- Recolector automático de datos abiertos e instantáneas IoT.
- Paneles para visualizar los datos.
- Laboratorio de ideas: experimentos interactivos con su explicación escrita.

## Usuarios y acceso

- Visitantes públicos: acceso de solo lectura, sin cuenta.
- Mantenedor único: el autor, único administrador.
- No hay autenticación, roles, colaboradores externos ni escritura pública en la v1. Por tanto no hay revocación ni caducidad de accesos que gestionar.

## Objetivos

- Ofrecer un catálogo de datos abiertos de Córdoba amplio, con fuentes oficiales y procedencia verificable.
- Demostrar un gemelo digital vivo (3D más datos vivos) sobre una zona piloto.
- Exponer públicamente recursos e ideas de desarrollo en el laboratorio de ideas.

## No-metas de la v1

- Base de datos y servidor propio (todo estático).
- Simulaciones físicas y analítica avanzada (van al laboratorio de ideas como investigación).
- Cuentas de usuario, colaboradores y escritura pública.
- Sensores propios y hardware.

## MVP

Corte vertical: una zona piloto pequeña con el flujo completo, más el catálogo.

- 3D de la zona piloto: teselas PNOA/LiDAR como contexto visual y LOD1 generado desde Catastro INSPIRE como capa interactiva y analítica.
- Un dataset abierto visible en el visor.
- Un feed IoT público mostrado mediante instantáneas periódicas (consulta directa solo donde el feed lo permita).
- Una ficha del laboratorio de ideas.
- Catálogo de datos abiertos amplio, con muchas fuentes oficiales ya en la v1, descargable y con metadatos de procedencia. Su alcance exacto (lista inicial de fuentes) está pendiente.

## Criterios de éxito

1. La zona piloto se puede navegar en 3D desde una URL pública.
2. El dataset abierto y el indicador IoT se actualizan solos, sin intervención manual, durante un periodo definido (duración pendiente de fijar).
3. El pipeline es reproducible desde cero con un comando y el CI pasa en verde.
4. La ficha del laboratorio de ideas está publicada y difundida (LinkedIn, comunidad SIG).

## Validación del MVP

Los cuatro criterios anteriores. La comprobación continua de frescura de los datos se apoya en la página de estado pública (ver Operación).

## Calidad de código

Linting, formato, tipos y tests desde el inicio, aplicados con pre-commit y CI en GitHub Actions, como puerta de cada feature. La pila inicial es Vite + TypeScript para el frontend y Python + uv para las tareas de datos. Las herramientas y comandos están definidos en `AGENTS.md` y en la especificación de bootstrap. Ver `docs/adr/0006-calidad-desde-el-inicio.md` y `docs/adr/0007-pila-inicial-frontend-y-procesamiento.md`.

## Operación

- Propietario operativo: el autor (mantenedor único).
- Observabilidad: página de estado pública con la última actualización de cada conjunto de datos y feed, y alerta al mantenedor cuando falla una tarea (recolector o instantáneas).
- Hosting inicial: GitHub Pages para servir la plataforma estática. La elección es revisable y se podrán valorar otros proveedores más adelante; la generación periódica de datos se ejecutará aparte.

## Diseño visual

El producto tiene interfaz visual. Aún no hay identidad propia; las referencias de inspiración las aportará el autor más adelante. Ver `DESIGN.md`.
