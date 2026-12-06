# ADR 0005: Catálogo híbrido (registro curado en Git y recolector automático)

Estado: aceptada. Fecha: 2026-12-06.

## Contexto

El catálogo de datos abiertos es amplio desde la v1, descargable y con metadatos de procedencia. Hacerlo a mano no escala, y sin automatizar se pierde la procedencia.

La primera fuente municipal prioritaria es el portal CKAN del Ayuntamiento de Córdoba. El catálogo debe poder descubrir conjuntos y recursos, pero no conviene replicar indiscriminadamente todos sus contenidos. Algunos recursos se necesitarán localmente para el visor o para análisis; otros deben seguir consumiéndose desde el portal original.

La arquitectura de la v1 es estática y no contempla una base de datos ni un servidor propio (ADR 0001).

## Decisión

Se mantiene un registro curado de fuentes en Git (URL, licencia, atribución, frecuencia y política de integración) y un recolector automático que consulta las fuentes, descarga los recursos autorizados y genera metadatos de procedencia.

La integración se decide **por recurso**, mediante tres modalidades:

1. **Referencia externa:** Qurtuba conserva metadatos y enlaces al recurso original, sin copiar sus bytes.
2. **Copia local:** Qurtuba descarga y publica una copia autorizada del recurso.
3. **Derivado local:** Qurtuba procesa una copia autorizada y publica distribuciones derivadas, manteniendo la relación con el recurso original y documentando las transformaciones.

El registro curado controla qué se descubre, qué se publica, bajo qué licencia y mediante qué modalidad. El recolector no puede inferir permisos de redistribución a partir de la mera disponibilidad pública.

Se conserva el fichero original capturado sin modificaciones cuando se autoriza su descarga. Las transformaciones se realizan sobre copias de trabajo y producen distribuciones diferenciadas.

La publicación es estática. Los binarios geoespaciales grandes no deben incorporarse al historial Git; se publicarán mediante almacenamiento estático compatible o un proveedor externo, con URL estable y metadatos en el catálogo.

## Alternativas consideradas

- **Totalmente automático:** el recolector descubre y cosecha desde catálogos oficiales sin registro previo; ofrece menos control sobre qué se publica y con qué licencia.
- **Manual:** cada dataset y sus metadatos se mantienen a mano; no escala y dificulta conservar procedencia.
- **Espejo completo del catálogo municipal:** duplica recursos que no necesariamente necesita Qurtuba y aumenta los riesgos legales, operativos y de almacenamiento.
- **Solo enlaces externos:** minimiza almacenamiento, pero introduce dependencia de disponibilidad, URL y formatos del productor, y dificulta alimentar el visor y los análisis con versiones reproducibles.

## Consecuencias

- El registro controla la selección, modalidad, licencia, atribución y frecuencia.
- El recolector automatiza descubrimiento, captura, validación y procedencia.
- Cada dataset puede agrupar recursos con modalidades distintas.
- Se necesita distinguir fuente, dataset, recurso de origen y distribución publicada por Qurtuba.
- Cada captura local registra fecha, URL, tamaño, checksum SHA-256, resultado de validación y versión del pipeline.
- Una descarga o validación fallida no sustituye la última versión válida.
- Las retiradas del origen se reflejan como estado; no causan borrado automático.
- Debe documentarse la licencia y el permiso de redistribución antes de publicar una copia o derivado.
- Los formatos de distribución se generan según el caso de uso; no se exige producir todos los formatos para cada dataset.
- La implementación debe respetar la arquitectura estática del ADR 0001 y evitar convertir Git en almacenamiento de grandes datos.

## Alcance de implementación

El detalle del modelo, registro, flujo, validaciones, versionado, publicación y criterios de aceptación se define en [Integración híbrida del catálogo municipal](../specs/catalogo-integracion-hibrida-municipal.md).

El piloto contempla tres escenarios candidatos, sujetos a verificación de disponibilidad y licencia: copia local de zonas verdes, integración híbrida de un recurso de carriles bici y referencia externa a un recurso documental.
