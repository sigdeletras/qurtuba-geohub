# Requisito: buscador y geolocalizador transversal

Estado: requisito funcional aprobado; implementación en curso conforme a la especificación SDD integrada en PR #82.  
Identificador: GEO-SEARCH-001.  
Issue de seguimiento: [#81](https://github.com/sigdeletras/qurtuba-geohub/issues/81).  
Fecha de actualización: 2026-12-10.

## 1. Propósito

Todos los visores geoespaciales de Qurtuba Geohub deberán ofrecer una herramienta común para localizar lugares, direcciones, referencias catastrales y posiciones. La persona usuaria podrá realizar la búsqueda desde un único control y utilizar el resultado para desplazar la vista cartográfica hasta la entidad seleccionada.

El buscador es una capacidad transversal de la plataforma, no una herramienta que cada visor implemente por separado. La interfaz, el contrato de resultados, la resolución de consultas y la integración cartográfica deberán ser reutilizables. La presentación seguirá un patrón de búsqueda y sugerencias inspirado en Google Maps, adaptado a la identidad visual de Qurtuba Geohub; no se copiarán su marca ni sus estilos.

Este documento registra el requisito funcional. La arquitectura de componentes, las operaciones concretas, el contrato normalizado, los filtros territoriales, el comportamiento cartográfico y los criterios detallados se desarrollan en [la especificación SDD](../specs/buscador-geolocalizador-transversal.md). La especificación SDD fue aprobada e integrada mediante la PR #82; sus criterios guían la implementación en curso.

## 2. Alcance funcional

La primera iteración investigará y concretará las capacidades de CartoCiudad pertinentes para la localización:

| Modalidad | Operación de referencia | Resultado esperado |
|---|---|---|
| Búsqueda geográfica | candidates + find | Candidatos de direcciones, viales, portales, entidades administrativas, localidades, topónimos, POI y códigos postales, según cobertura |
| Referencia catastral | candidates + find, tipo refcatastral | Localización y geometría catastral cuando el servicio las proporcione |
| Geocodificación inversa | reverseGeocode | Dirección o entidad más próxima a las coordenadas consultadas |
| Geocodificación masiva | unifiedcsvgeocoding | Evaluación de la capacidad de procesar CSV; no se presupone su incorporación al control interactivo |

CartoCiudad será el proveedor prioritario para las modalidades anteriores. La referencia catastral deja de estar excluida y pasa a formar parte del alcance de investigación y especificación. La integración con Catastro se realizará, si resulta viable, a través de CartoCiudad; el frontend no invocará directamente el servicio SOAP de Catastro.

La geocodificación inversa sustituye al planteamiento anterior de localizar coordenadas como operación independiente. La consulta de coordenadas deberá resolverse mediante reverseGeocode; la posición original introducida y la entidad próxima devuelta por el proveedor se conservarán como conceptos diferenciados.

La inclusión de una operación en este alcance no demuestra que pueda consumirse desde el navegador ni que su cobertura, precisión o condiciones de uso sean suficientes. Estos aspectos deberán verificarse.

## 3. Ámbito territorial

- Las búsquedas textuales y por referencia catastral se limitarán al término municipal de Córdoba (España).
- No basta con priorizar Córdoba en la ordenación: los resultados fuera del municipio deberán excluirse.
- La especificación definirá la combinación de filtros administrativos del proveedor y validación posterior de los atributos o geometrías.
- Los candidatos sin adscripción municipal inequívoca no se presentarán como resultados válidos.
- En geocodificación inversa se comprobará que la entidad devuelta pertenece al municipio. El radio de búsqueda del proveedor puede alcanzar entidades próximas situadas fuera del término municipal.
- Se admitirán coordenadas de entrada en WGS84 geográfico (EPSG:4326, longitud/latitud) y ETRS89 UTM huso 30N (EPSG:25830, X/Y).
- Antes de consultar CartoCiudad, las coordenadas se normalizarán a EPSG:4326 y se comprobará si la posición está dentro del bounding box del término municipal de Córdoba. Las posiciones exteriores a esa envolvente se rechazarán sin petición al proveedor.
- El bounding box es un filtro preliminar aproximado: no equivale al límite municipal y puede admitir puntos exteriores al municipio que queden dentro del rectángulo. La adscripción municipal de la entidad devuelta por CartoCiudad se comprobará igualmente.
- Los cuatro límites del bounding box deberán obtenerse de una fuente municipal oficial, documentada y versionada. No se introducirán valores aproximados sin trazabilidad.
- La transformación se realizará con un mecanismo geodésico adecuado y documentado. La elección de librería o implementación deberá respetar las restricciones de dependencias y el proceso de aprobación vigente.

## 4. Interacción y presentación

El control ofrecerá un único campo de búsqueda, sin pestañas por modalidad. La consulta podrá interpretarse como texto, referencia catastral o coordenadas según reglas explícitas y verificables.

El comportamiento previsto es:

1. La persona usuaria escribe en el campo.
2. El control consulta CartoCiudad y presenta sugerencias dinámicas.
3. Cada candidato muestra denominación, tipología y contexto territorial disponible.
4. La selección resuelve el candidato y obtiene la geometría o posición mediante la operación correspondiente.
5. El visor centra o encuadra la entidad y la resalta.
6. Se presenta una ficha compacta del resultado con los datos disponibles.
7. La persona usuaria puede limpiar la selección o volver a editar la consulta.

La interfaz se inspirará en el patrón funcional de Google Maps, pero aplicará la identidad visual de Qurtuba: tipografía, paleta, radios, elevación, espaciado, foco y estados definidos en DESIGN.md y la guía de diseño geoespacial. El verde de señal se reserva para interacción; el burdeos es un color de dominio, no un estado interactivo.

## 5. Representación cartográfica

El comportamiento se adaptará a la geometría devuelta:

- Punto: centrar el mapa y mostrar un marcador.
- Línea: ajustar la extensión y resaltar el trazado.
- Polígono: ajustar la extensión y resaltar el perímetro/superficie.
- Referencia catastral: representar la geometría catastral si está disponible y mostrar su identificación.
- Coordenadas con geocodificación inversa: mantener visible la posición consultada y diferenciarla de la dirección o entidad próxima.

La integración deberá permitir limpiar el resaltado sin afectar a capas, mediciones ni herramientas de otros módulos.

## 6. Restricciones y principios de arquitectura

Se mantienen las decisiones vigentes:

- Arquitectura estática, sin servidor propio ni base de datos en v1 (ADR 0001).
- MapLibre GL JS + deck.gl como motores de visualización (ADR 0002).
- Vite + TypeScript sin framework (ADR 0007).
- No se añadirá un proxy, backend, servicio propio, dependencia de geocodificación o librería de transformación CRS sin evaluación y aprobación mediante el proceso correspondiente.
- La viabilidad de consumir CartoCiudad desde navegador dependerá de HTTPS, CORS, políticas de uso, atribución, disponibilidad y límites de consulta.
- Las consultas enviarán al proveedor únicamente el texto o las coordenadas necesarios para geocodificar.

## 7. Requisitos no funcionales

La solución deberá contemplar:

- Una implementación reutilizable por los visores.
- Autocompletado eficiente, con control de peticiones obsoletas.
- Estados de edición, carga, resultados, ausencia de resultados, error del proveedor y entrada inválida.
- Accesibilidad: navegación por teclado, foco visible y anuncios de estado.
- Responsive en escritorio y móvil, sin ocultar controles esenciales del mapa.
- Gestión robusta de errores, respuestas vacías y datos incompletos.
- Normalización de resultados para aislar los formatos de CartoCiudad.
- Pruebas unitarias con respuestas simuladas y pruebas empíricas de integración cuando sean viables.

## 8. Fuentes

- [CartoCiudad — repositorio y documentación oficial](https://github.com/IDEESpain/Cartociudad).
- [Requisito y especificación SDD](../specs/buscador-geolocalizador-transversal.md).
- [Guía de diseño de interfaces geoespaciales](../design/geospatial-viewer-design.md).
- [Identidad visual](../../DESIGN.md).
- ADR 0001, 0002 y 0007.

La documentación oficial de CartoCiudad describe las operaciones y parámetros, pero la compatibilidad real con el frontend estático y la cobertura municipal deben comprobarse antes de implementar.


## 9. Cobertura de tipologías dentro de la búsqueda textual

La búsqueda textual única debe permitir que CartoCiudad devuelva las tipologías que contemple para la consulta. No se crean modalidades ni pestañas independientes para viales urbanos, carreteras, portales, puntos kilométricos, topónimos, equipamientos o códigos postales.

La documentación del proveedor establece que las consultas sin números buscan divisiones administrativas, viales, carreteras y topónimos; las consultas con números incorporan portales y puntos kilométricos; y las consultas exclusivamente numéricas de longitud adecuada buscan códigos postales. La respuesta identifica cada candidato mediante su campo type, que se conservará sin inferir otra tipología por la presencia de atributos asociados.

La selección de cualquier candidato textual se resolverá mediante find usando el id y el type devueltos por CartoCiudad. No se utilizarán las coordenadas de candidates como geometría definitiva ni se presentarán coordenadas nulas o 0,0 como una localización válida. Los resultados sin geometría válida podrán mantenerse como información textual, sin desplazar el mapa.

La ficha del resultado mostrará la denominación más completa disponible, la tipología y el contexto territorial. Se conservarán atributos opcionales como tip_via, portalNumber, noNumber, extension, postalCode, poblacion y refCatastral. El tipo portal puede representar un portal urbano o un punto kilométrico y no se etiquetará automáticamente como dirección urbana.

La cobertura concreta en Córdoba y las respuestas de find para códigos postales, topónimos, equipamientos, carreteras y PK deben validarse empíricamente. La matriz reproducible y el estado de esas comprobaciones se registran en la especificación SDD, sección 12. Esta ampliación no cambia el ámbito municipal ni acredita que las pruebas pendientes se hayan ejecutado.
