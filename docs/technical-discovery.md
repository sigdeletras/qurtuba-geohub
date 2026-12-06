# Descubrimiento técnico: qurtuba-geohub

Resumen de restricciones. El porqué de las decisiones difíciles de revertir está en `docs/adr/`.

## Superficie

Aplicación web pública de solo lectura, más un pipeline de datos automático (recolector e instantáneas).

## Arquitectura

Estática en la v1: sin base de datos ni servidor propio, sin PostGIS ni TimescaleDB. Ver ADR 0001. Se puede añadir una base de datos más adelante.

## Pila inicial

- Frontend estático: Vite + TypeScript sin framework, Node.js 24+ y npm.
- Tareas de datos: paquete Python 3.12+ en `data-pipeline/`, dependencias y lockfile gestionados con uv.
- Calidad: ESLint, Prettier, TypeScript y Vitest para frontend; Ruff, mypy y pytest para Python; pre-commit y CI en GitHub Actions.
- El bootstrap crea solo una página de inicio; las dependencias de visualización y procesamiento se incorporan con sus features.

## Visualización 3D

MapLibre GL JS 5.x + deck.gl 9.4: extrusión del LOD1 y teselas 3D mediante capas, con encaje con PMTiles. Ver ADR 0002. El visor inicial usa el WMS PNOA `OI.OrthoimageCoverage` para 2D y deck.gl `Tile3DLayer` para el tileset PNOA 3D; el código 3D se carga bajo demanda. La versión MapLibre 5.x se mantiene por compatibilidad observada entre `MapboxOverlay` y la API de render de MapLibre.

Fuentes 3D: teselas OGC públicas de PNOA y LiDAR como contexto visual; LOD1 generado desde Catastro INSPIRE como capa interactiva y analítica. Ver ADR 0003.

## Datos

- Catálogo de datos abiertos alimentado de forma híbrida: registro curado de fuentes en Git (URL, licencia, atribución, frecuencia y modalidad de integración por recurso) y recolector automático que descubre recursos, aplica la política curada, captura los autorizados y genera metadatos de procedencia. Ver ADR 0005 y `docs/specs/catalogo-integracion-hibrida-municipal.md`.
- La integración municipal distingue referencia externa, copia local y derivado local. No se redistribuye ningún recurso sin licencia y permisos verificados.
- Los originales capturados se conservan sin modificación; los procesos geoespaciales trabajan sobre copias y generan distribuciones identificadas como derivadas.
- Las publicaciones son ficheros estáticos. Los binarios grandes no se incorporan al historial Git; su alojamiento se resolverá mediante almacenamiento estático compatible o proveedor externo.
- La primera fuente municipal candidata es el portal CKAN del Ayuntamiento de Córdoba. Los identificadores y licencias de cada recurso deben verificarse antes de habilitar su descarga o publicación.
- IoT: feeds públicos de terceros en tiempo real (meteorología, calidad del aire, tráfico, etc.) y, si hace falta, datos simulados para investigar. Sin sensores propios. Refresco mixto. Ver ADR 0004.
- Exposición: ficheros descargables primero; el estándar de API se decide después. La exportación DCAT-AP-ES requiere una especificación y validación propias antes de declarar conformidad.

## Despliegue y hosting

GitHub Pages será el hosting inicial para la plataforma estática pública. Es una elección revisable: el diseño seguirá siendo infraestructura-agnóstico y se podrán valorar otros proveedores más adelante. Pages sirve ficheros estáticos; la generación y actualización periódica de datos deberá ejecutarse en tareas separadas y publicar sus resultados estáticos. Durante el despliegue se validarán los límites de tamaño, las rutas de la aplicación y el flujo de publicación. Ver `docs/risks-and-open-questions.md`.

## Autenticación y autorización

No aplica en la v1: todo es público y de solo lectura; el mantenedor es el único administrador.

## Privacidad, seguridad y legalidad

Los datos son públicos de fuentes oficiales y de terceros. La restricción clave es la licencia y las condiciones de redistribución de cada fuente, a documentar en el registro curado. Los recolectores deben limitar tamaños, validar respuestas y evitar publicar artefactos parciales. Ver ADR 0005 y `docs/risks-and-open-questions.md`.

## Calidad de código

Linting, formato, tipos y tests desde el inicio, aplicados con pre-commit y CI en GitHub Actions. Los comandos seleccionados se documentan en `AGENTS.md`. Ver ADR 0006.

## Testabilidad y observabilidad

- Pipeline reproducible desde cero con un comando y CI en verde (criterio de éxito del MVP).
- Página de estado pública con la última actualización de cada conjunto de datos y feed.
- Para cada recurso municipal: última comprobación, última captura válida, última publicación y estado.
- Una tarea fallida no sustituye la última publicación válida.
- Alerta al mantenedor cuando falla una tarea.

## Presupuesto, tiempo y operación

Proyecto personal con un único mantenedor. El presupuesto y el calendario no se han definido.
