# Requisito: buscador y geolocalizador transversal

Estado: requisito funcional documentado; pendiente de especificación SDD e implementación.  
Identificador: `GEO-SEARCH-001`.  
Fecha: 2026-12-07.

## 1. Propósito

Todos los visores geoespaciales de Qurtuba Geohub deberán ofrecer una herramienta común para localizar lugares y posiciones. La persona usuaria debe poder introducir una consulta desde cualquier visor y utilizar el resultado para desplazar la vista cartográfica hasta la ubicación seleccionada.

El buscador se concibe como una capacidad transversal de la plataforma, no como una herramienta que cada visor implemente por separado. La interfaz, el contrato de resultados y la integración con el mapa deberán ser reutilizables. Cada visor podrá adaptar su presentación al patrón de interfaz que corresponda, sin duplicar la lógica de geocodificación.

Este documento registra el requisito y sus límites conocidos. **No es una especificación técnica ni autoriza por sí solo la implementación.** La selección definitiva de endpoints, contratos, dependencias, arquitectura de componentes y criterios de aceptación detallados se resolverá mediante una especificación SDD posterior.

## 2. Alcance funcional

El componente deberá contemplar estas modalidades:

| Modalidad | Consultas previstas | Resultado esperado |
|---|---|---|
| Búsqueda textual | Dirección postal, nombre de vía, número de portal, municipio, localidad o barrio | Uno o varios candidatos geográficos seleccionables |
| Coordenadas | Par de coordenadas X/Y introducido por la persona usuaria | Posición puntual que permita centrar el mapa |

La búsqueda textual utilizará **CartoCiudad como proveedor prioritario**. La referencia catastral queda expresamente fuera del alcance de este requisito: no se define un flujo específico de búsqueda catastral ni un adaptador independiente para Catastro.

La introducción de coordenadas será una modalidad directa del componente y no dependerá de que CartoCiudad resuelva la consulta.

### 2.1 Búsqueda textual

- Admitirá consultas parciales y completas en la medida en que lo permita el servicio de CartoCiudad.
- Permitirá buscar direcciones, vías y números de portal, así como nombres de municipios, localidades y barrios.
- Presentará los candidatos de forma diferenciada y comprensible, indicando el tipo de entidad cuando el proveedor aporte esa información.
- Permitirá seleccionar un candidato para localizarlo en el visor.
- **Ámbito territorial obligatorio:** todas las búsquedas textuales se limitarán al término municipal de Córdoba (España). El buscador no deberá devolver resultados de otros municipios, aunque CartoCiudad los incluya entre sus candidatos. La futura especificación deberá determinar cómo aplicar y verificar este filtro con las operaciones disponibles del proveedor; no basta con dar prioridad a Córdoba en la ordenación.
- La cobertura real de cada tipo de entidad y la semántica de los servicios de CartoCiudad deberán comprobarse durante la especificación.
- Los resultados deberán quedar filtrados espacial o administrativamente al término municipal de Córdoba; si el proveedor no permite imponer el ámbito en la consulta, la especificación deberá definir un filtrado posterior verificable y compatible con la geometría/atributos disponibles.

No se presupone que todas las categorías tengan idéntica cobertura, precisión o capacidad de autocompletado.

### 2.2 Entrada directa de coordenadas

- Admitirá un par X/Y.
- La interfaz deberá hacer explícito el orden de los valores y el sistema de referencia utilizado.
- No se fija todavía un CRS predeterminado ni se presupone que todos los visores trabajen en el mismo CRS.
- La especificación decidirá cómo seleccionar o identificar el CRS, cómo validar rangos y valores y si se incorporará transformación entre sistemas de referencia.
- Una entrada válida generará una localización puntual que el visor pueda representar y utilizar para centrar la cámara.

La referencia ETRS89 / UTM zona 30N (EPSG:25830) es habitual en el ámbito de Córdoba, pero **no queda establecida aquí como CRS predeterminado**. Esta decisión requiere validación en la especificación.

## 3. Comportamiento común esperado

Tras seleccionar un resultado válido, el componente deberá proporcionar al visor información suficiente para:

1. Centrar la vista en la localización.
2. Aplicar una escala o nivel de zoom apropiado al tipo de resultado.
3. Mostrar un marcador, resaltar la geometría o aplicar una representación equivalente.
4. Conservar una etiqueta legible que permita reconocer qué se ha localizado.
5. Permitir que el usuario continúe explorando el mapa sin perder el contexto de la búsqueda.

Para resultados que representen áreas o entidades lineales, el comportamiento de encuadre deberá ajustarse a su geometría cuando el proveedor la proporcione. No se debe asumir que todos los resultados son puntos.

El componente deberá contemplar, como mínimo, estados de edición, consulta en curso, resultados disponibles, ausencia de resultados, error del proveedor y entrada no válida. El diseño de esos estados se concretará siguiendo la guía de interfaces geoespaciales.

## 4. Propuesta de separación de responsabilidades

La futura solución deberá mantener separadas estas responsabilidades lógicas:

- **Interfaz GeoSearch:** campo de consulta, presentación de sugerencias y entrada de coordenadas.
- **Resolución de búsquedas:** interpretación de la consulta y selección del mecanismo de resolución.
- **Adaptador CartoCiudad:** encapsula las particularidades del servicio externo de búsqueda textual.
- **Resolutor de coordenadas:** valida y convierte la entrada X/Y en una posición geográfica utilizable.
- **Contrato de resultado común:** representa de forma homogénea los resultados de los distintos mecanismos.
- **Adaptador del visor/mapa:** aplica centrado, zoom, marcador o resaltado en el motor cartográfico.

Este desglose es una orientación funcional, no una decisión sobre nombres de módulos, clases, paquetes ni tecnología. La especificación podrá ajustar la estructura para respetar la organización real del frontend.

### 4.1 Contrato conceptual del resultado

El resultado común deberá poder expresar, como mínimo, los siguientes conceptos cuando estén disponibles:

- Identificador del resultado o del proveedor.
- Texto principal para mostrar.
- Texto secundario o contexto territorial.
- Tipo de entidad (por ejemplo, dirección, vía, localidad, barrio o coordenada).
- Geometría o posición geográfica.
- Sistema de referencia de la geometría.
- Proveedor y referencia de procedencia.

No se fija todavía un formato de serialización. GeoJSON puede evaluarse en la especificación, pero no se declara como contrato aprobado en este documento.

## 5. Integración en los visores

- Todos los visores que se desarrollen dentro de la plataforma deberán incorporar el buscador común.
- La integración no deberá obligar a cada visor a conocer los endpoints ni los formatos propios de CartoCiudad.
- El componente deberá poder utilizarse con el motor cartográfico aprobado en la plataforma, actualmente MapLibre GL JS y deck.gl (ADR 0002).
- La interacción concreta podrá adaptarse al patrón de interfaz de cada visor, manteniendo consistentes las capacidades y el comportamiento.
- La configuración de un visor no deberá ofrecer capacidades de búsqueda que el proveedor o el propio visor no puedan resolver.

La incorporación de este requisito no implica que el visor inicial actualmente publicado ya disponga de la herramienta.

## 6. Restricciones y principios de arquitectura

La solución deberá respetar las decisiones vigentes de Qurtuba Geohub:

- La arquitectura de la v1 es estática y no contempla servidor propio ni base de datos (ADR 0001).
- El frontend utiliza Vite y TypeScript sin framework (ADR 0007).
- El motor cartográfico aprobado es MapLibre GL JS + deck.gl (ADR 0002).
- No se añadirá un backend, proxy, servicio de geocodificación propio o infraestructura adicional sin revisar y aprobar su encaje arquitectónico mediante el proceso de decisión correspondiente.
- La comunicación con CartoCiudad desde una aplicación estática dependerá de las capacidades reales del servicio, sus políticas de uso, CORS, disponibilidad y límites de consulta. Estos aspectos deben verificarse antes de cerrar la solución.
- No se incorporarán dependencias de geocodificación o transformación de coordenadas hasta justificar su necesidad, mantenimiento, tamaño y compatibilidad con el frontend estático.

## 7. Requisitos no funcionales

La especificación deberá definir y verificar:

- **Reutilización:** una implementación común integrable en todos los visores.
- **Usabilidad:** consultas y resultados comprensibles, sin exigir conocer el proveedor.
- **Accesibilidad:** navegación por teclado, foco visible, etiquetas accesibles y anuncios adecuados de resultados y errores.
- **Responsive:** funcionamiento en escritorio y móvil sin ocultar controles esenciales del mapa.
- **Rendimiento:** evitar peticiones innecesarias durante la escritura y gestionar adecuadamente las respuestas asíncronas.
- **Robustez:** validar entradas, gestionar errores, respuestas vacías y cambios de disponibilidad del proveedor.
- **Privacidad:** no enviar a terceros información distinta de la consulta necesaria para la geocodificación; documentar qué texto se transmite al proveedor.
- **Interoperabilidad:** aislar el formato del proveedor de la representación interna utilizada por los visores.

No se fijan en esta fase umbrales numéricos de latencia, límites de resultados, duración de caché ni cuotas de consulta.

## 8. Aspectos que deberá resolver la futura especificación

1. Endpoints y operaciones concretas de CartoCiudad que cubren cada tipo de búsqueda; formatos, parámetros, paginación y límites.
2. Cobertura efectiva para direcciones, portales, vías, municipios, localidades y barrios.
3. Condiciones de uso, atribución, disponibilidad, CORS y posibles restricciones de consulta del servicio.
4. Estrategia de autocompletado, debounce, cancelación de peticiones obsoletas, ordenación y presentación de candidatos.
5. Mecanismo para restringir todas las búsquedas al término municipal de Córdoba (España), incluyendo la identificación de resultados fronterizos, homónimos o sin municipio inequívoco y el tratamiento de candidatos que no puedan adscribirse con seguridad al término municipal.
6. Sintaxis de coordenadas X/Y, separadores admitidos, orden de ejes, CRS seleccionable o predeterminado y validación de rangos.
7. Necesidad y mecanismo de transformación de coordenadas entre el CRS de entrada, el del proveedor y el del mapa.
8. Estructura exacta del resultado normalizado y tratamiento de geometrías puntuales, lineales y poligonales.
9. Política de caché, límites de frecuencia, tratamiento de errores y comportamiento cuando CartoCiudad no esté disponible.
10. API de integración con MapLibre y estrategia de resaltado/limpieza de resultados.
11. Diseño visual, interacción por teclado, responsive y pruebas de accesibilidad.
12. Estrategia de pruebas automatizadas con respuestas simuladas y, cuando proceda, pruebas de integración controladas con el servicio real.

## 9. Criterios para iniciar la especificación SDD

La feature podrá pasar a especificación cuando:

- El alcance funcional de este documento haya sido revisado.
- Se hayan consultado las operaciones oficiales de CartoCiudad y se haya verificado su adecuación a las búsquedas requeridas.
- Se hayan documentado las restricciones del servicio y la viabilidad de consumirlo desde el frontend estático.
- Se haya decidido el tratamiento de CRS y la sintaxis de entrada de coordenadas.
- Se haya identificado el punto de integración común con los visores existentes.

La especificación SDD deberá concretar escenarios de usuario, contrato de datos, estados de interfaz, criterios de aceptación, pruebas, dependencias y cambios documentales necesarios antes de implementar.

## 10. Fuentes y referencias

- [CartoCiudad — portal de información y servicios](https://www.cartociudad.es/).
- [IDE — documentación de CartoCiudad](https://www.idee.es/).
- [Guía de diseño de interfaces geoespaciales de Qurtuba](../design/geospatial-viewer-design.md).
- [Modelo de dominio](../domain-model.md).
- [Descubrimiento técnico](../technical-discovery.md).
- [ADR 0002 — MapLibre GL JS + deck.gl](../adr/0002-maplibre-deckgl-como-motor-3d.md).
- [ADR 0007 — Pila inicial para frontend y tareas de datos](../adr/0007-pila-inicial-frontend-y-procesamiento.md).

Las referencias externas son puntos de partida para la investigación técnica; no sustituyen la comprobación de endpoints, operaciones, políticas y documentación vigentes durante la especificación.
