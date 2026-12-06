# ADR 0003: Fuentes 3D con roles distintos (contexto visual y capa analítica)

Estado: aceptada. Fecha: 2026-12-06.

## Contexto

Hay dos vías de 3D disponibles: servicios públicos de teselas 3D basadas en OGC (PNOA y LiDAR) y la generación de 3D vectorial a partir de datos de Catastro INSPIRE.

## Decisión

Usar ambas con roles distintos: las teselas PNOA/LiDAR como contexto visual y el LOD1 generado desde Catastro como capa interactiva y analítica.

## Alternativas consideradas

- Solo teselas públicas en la v1: sin coste de procesado, pero el edificio no es un objeto con atributos.
- Solo 3D vectorial desde Catastro: objetos con atributos, pero sin el realismo de las teselas.

## Consecuencias

- Las teselas dan contexto sin procesar nada; el LOD1 da los objetos con atributos que necesita la analítica futura.
- Hay que generar y publicar el LOD1 de la zona piloto.
- Ambas fuentes tienen licencias y condiciones propias que hay que documentar.
