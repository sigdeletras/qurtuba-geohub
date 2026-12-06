# ADR 0001: Arquitectura estática sin base de datos en la v1

Estado: aceptada. Fecha: 2026-12-06.

## Contexto

La plataforma pública es de solo lectura, la mantiene una sola persona y el hosting no está decidido. Se necesitan datos espaciales y datos IoT en tiempo real o casi real. Se evaluó PostgreSQL/PostGIS con TimescaleDB como opción natural.

## Decisión

La v1 es estática: los datos se procesan en tareas programadas y se publican como ficheros. No se levanta PostGIS ni ninguna otra base de datos.

## Alternativas consideradas

- PostgreSQL/PostGIS + TimescaleDB: una sola base de datos con geometría y series temporales; descartada para la v1 para evitar operar una base de datos.
- PostGIS + base de datos de series temporales aparte: más piezas que operar.
- Solo PostGIS con particionado por tiempo: sigue exigiendo un servidor de base de datos.

## Consecuencias

- Menos infraestructura y coste; encaja con un diseño infraestructura-agnóstico.
- Los datos vivos dependen de tareas periódicas (ver ADR 0004) y de una página de estado para detectar fallos.
- Las consultas dinámicas y cruces complejos no están disponibles en la v1.
- Se puede añadir una base de datos más adelante si el proyecto lo requiere.
