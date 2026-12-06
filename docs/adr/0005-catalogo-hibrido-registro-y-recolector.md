# ADR 0005: Catálogo híbrido (registro curado en Git y recolector automático)

Estado: aceptada. Fecha: 2026-12-06.

## Contexto

El catálogo de datos abiertos es amplio desde la v1, descargable y con metadatos de procedencia. Hacerlo a mano no escala, y sin automatizar se pierde la procedencia.

## Decisión

Un registro curado de fuentes en Git (URL, licencia, atribución, frecuencia) y un recolector automático que descarga los datos y genera los metadatos de procedencia.

## Alternativas consideradas

- Totalmente automático: el recolector descubre y cosecha desde catálogos oficiales sin registro previo; menos control sobre qué se publica y con qué licencia.
- Manual: cada dataset y sus metadatos a mano; no escala.

## Consecuencias

- El registro controla qué se publica y bajo qué licencia; el recolector automatiza descarga y procedencia.
- Encaja con la arquitectura estática en Git y con GitHub Actions.
- Hay que documentar la licencia de cada fuente antes de publicar.
