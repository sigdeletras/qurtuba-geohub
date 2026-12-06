# ADR 0002: MapLibre GL JS + deck.gl como motor 3D

Estado: aceptada. Fecha: 2026-12-06.

## Contexto

La v1 es estática y necesita 3D en el navegador: extrusión de edificios LOD1, teselas 3D públicas y capas de datos encima.

## Decisión

Usar MapLibre GL JS con deck.gl, con teselas vectoriales y PMTiles, para el LOD1 y las teselas 3D mediante capas.

## Alternativas consideradas

- CesiumJS: soporte nativo de 3D Tiles y globo completo; más pesado y menos orientado a ficheros vectoriales estáticos.
- iTowns u otro visor basado en three.js: más personalizable, con menos comunidad.

## Consecuencias

- Solución ligera y vectorial que encaja con la arquitectura estática (ADR 0001).
- Riesgo: hay que validar que deck.gl soporta bien las teselas PNOA/LiDAR (ver `docs/risks-and-open-questions.md`).
