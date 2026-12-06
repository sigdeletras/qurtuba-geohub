# Descubrimiento técnico: qurtuba-geohub

Resumen de restricciones. El porqué de las decisiones difíciles de revertir está en `docs/adr/`.

## Superficie

Aplicación web pública de solo lectura, más un pipeline de datos automático (recolector e instantáneas).

## Arquitectura

Estática en la v1: sin base de datos ni servidor propio, sin PostGIS ni TimescaleDB. Ver ADR 0001. Se puede añadir una base de datos más adelante.

## Visualización 3D

MapLibre GL JS + deck.gl: extrusión del LOD1 y teselas 3D mediante capas, con encaje con PMTiles. Ver ADR 0002.

Fuentes 3D: teselas OGC públicas de PNOA y LiDAR como contexto visual; LOD1 generado desde Catastro INSPIRE como capa interactiva y analítica. Ver ADR 0003.

## Datos

- Catálogo de datos abiertos alimentado de forma híbrida: registro curado de fuentes en Git (URL, licencia, atribución, frecuencia) y recolector automático que descarga y genera los metadatos de procedencia. Ver ADR 0005.
- IoT: feeds públicos de terceros en tiempo real (meteorología, calidad del aire, tráfico, etc.) y, si hace falta, datos simulados para investigar. Sin sensores propios. Refresco mixto. Ver ADR 0004.
- Exposición: ficheros descargables primero; el estándar de API se decide después.

## Despliegue y hosting

Sin decidir. Diseño infraestructura-agnóstico: la plataforma se sirve como ficheros estáticos.

## Autenticación y autorización

No aplica en la v1: todo es público y de solo lectura; el mantenedor es el único administrador.

## Privacidad, seguridad y legalidad

Los datos son públicos de fuentes oficiales y de terceros. La restricción clave es la licencia y las condiciones de redistribución de cada fuente, a documentar en el registro curado. Ver `docs/risks-and-open-questions.md`.

## Calidad de código

Linting, formato, tipos y tests desde el inicio, aplicados con pre-commit y CI en GitHub Actions. Las herramientas concretas dependen del lenguaje de cada componente (pendiente de decidir). Ver ADR 0006.

## Testabilidad y observabilidad

- Pipeline reproducible desde cero con un comando y CI en verde (criterio de éxito del MVP).
- Página de estado pública con la última actualización de cada conjunto de datos y feed.
- Alerta al mantenedor cuando falla una tarea.

## Presupuesto, tiempo y operación

Proyecto personal con un único mantenedor. El presupuesto y el calendario no se han definido.
