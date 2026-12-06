# ADR 0004: Refresco mixto de datos IoT

Estado: aceptada. Fecha: 2026-12-06.

## Contexto

La arquitectura es estática (ADR 0001) pero se quieren datos IoT en tiempo real o casi real de feeds públicos de terceros.

## Decisión

Modelo mixto: estático para los datos abiertos; instantáneas periódicas para IoT, generadas por tareas programadas y publicadas como ficheros; consulta directa desde el navegador solo donde el feed lo permita.

## Alternativas consideradas

- Solo instantáneas periódicas: sencillo, con latencia de minutos u horas.
- Solo consulta directa desde el navegador: tiempo real de verdad, pero depende de CORS, límites y disponibilidad de cada feed.

## Consecuencias

- Los datos IoT tienen la latencia de las instantáneas, salvo en feeds consultables directamente.
- Hay que vigilar las tareas con alertas y con la página de estado pública.
- Frecuencia de instantáneas y retención del histórico quedan abiertas (ver `docs/risks-and-open-questions.md`).
