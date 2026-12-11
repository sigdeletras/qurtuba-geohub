# Especificación SDD: buscador y geolocalizador transversal

Estado: aprobada para iniciar la implementación tras la integración de PR #82. Las comprobaciones empíricas y decisiones técnicas D1–D8 continúan siendo puertas de validación.  
Feature: buscador-geolocalizador-transversal.  
Requisito: GEO-SEARCH-001.  
Issue: [#81](https://github.com/sigdeletras/qurtuba-geohub/issues/81).  
Nivel: **L2**.  
Fecha: 2026-12-10.

## 1. Objetivo

Incorporar un control común de búsqueda y localización en el shell de los visores. La experiencia seguirá el patrón de Google Maps —campo único, autocompletado, candidatos seleccionables y ficha de resultado— adaptado al sistema visual de Qurtuba Geohub.

La primera iteración se centrará en la búsqueda interactiva con CartoCiudad: búsqueda geográfica, referencia catastral y geocodificación inversa. También inventariará la geocodificación masiva CSV para decidir si merece una feature independiente; no se integrará en el control interactivo.

## 2. Estado de conocimiento

### 2.1 Capacidades documentadas por CartoCiudad

La documentación oficial del repositorio IDEESpain/Cartociudad describe:

- **candidates**: búsqueda de candidatos por texto (q), con filtros administrativos como municipio_filter y opciones para limitar tipos de resultado.
- **find**: resolución de un candidato por id y type, o por texto; puede devolver GeoJSON mediante outputformat=geojson. Los tipos incluyen entidades puntuales, lineales y superficiales, además de refcatastral.
- **Referencia catastral**: el geocoder REST se integra con el servicio SOAP de la Dirección General del Catastro. El README muestra ejemplos de consulta mediante candidates y find con tipo refcatastral.
- **reverseGeocode**: recibe lon y lat en WGS84/EPSG:4326 y devuelve la dirección o entidad más próxima. La documentación describe un radio predeterminado de 350 m, configurable mediante reverse_buffer.
- **unifiedcsvgeocoding**: operación POST para geocodificación masiva de CSV.

Fuentes: [README oficial de CartoCiudad](https://github.com/IDEESpain/Cartociudad) y sus secciones de Geocoding Service, búsqueda por coordenadas y geocodificación masiva.

### 2.2 No verificado todavía

No se ha demostrado:

- Que los endpoints estén accesibles desde el origen web de Qurtuba mediante CORS.
- Que todos los servicios funcionen por HTTPS con las políticas de uso actuales.
- Cuotas, rate limits, disponibilidad y condiciones de atribución.
- Que municipio_filter imponga el ámbito esperado para todas las categorías.
- Que reverseGeocode y refcatastral puedan restringirse de forma inequívoca al término municipal.
- Que las geometrías de find tengan la calidad y el CRS esperados para todas las categorías.
- Que la geometría catastral esté disponible para todos los resultados de referencia catastral.
- Que la respuesta de geocodificación inversa aporte siempre atributos suficientes para verificar el municipio.
- Que la interacción y el resaltado funcionen igual en la vista 2D y sobre la composición 3D actual.

La herramienta de consulta web no pudo recuperar las respuestas JSON de los endpoints de ejemplo. Esto no demuestra indisponibilidad del servicio: las pruebas deberán ejecutarse desde un navegador/origen compatible o un entorno de prueba controlado.

## 3. Alcance de la primera iteración

### Incluido en la especificación

1. Búsqueda de texto mediante candidates y resolución mediante find.
2. Detección y búsqueda de referencias catastrales mediante CartoCiudad (refcatastral).
3. Entrada de coordenadas y geocodificación inversa mediante reverseGeocode.
4. Control visual único con sugerencias, candidatos, selección y ficha de resultado.
5. Integración común con el mapa MapLibre, con comportamiento diferenciado por geometría.
6. Restricción territorial al municipio de Córdoba para las búsquedas textuales y catastrales.
7. Verificación de la regla territorial y del comportamiento en coordenadas próximas al límite municipal.
8. Inventario técnico y valoración de unifiedcsvgeocoding.

### Fuera de la implementación interactiva inicial

- Interfaz para cargar o descargar CSV.
- Procesamiento masivo en cliente.
- Backend, proxy, servidor o base de datos propios.
- Cambios en la arquitectura de publicación.
- Nuevas aplicaciones o visores independientes.
- Funcionalidades de navegación, rutas o indicaciones de viaje.

La geocodificación masiva se documentará como capacidad evaluada. Si su integración aporta valor, se propondrá en un Issue/feature independiente.

## 4. Experiencia de usuario

### 4.1 Campo único y detección de consulta

El control presentará un campo con una ayuda breve equivalente a «Buscar dirección, lugar o coordenadas». No habrá pestañas para cambiar entre dirección, Catastro y coordenadas.

La resolución deberá distinguir:

- **Texto geográfico**: consulta a candidates.
- **Referencia catastral**: consulta a candidates y resolución posterior con find. CartoCiudad puede devolver el portal asociado mediante una segunda consulta a candidates a partir de la etiqueta de dirección que acompaña al candidato refcatastral.
- **Coordenadas**: detección del CRS de entrada, validación, transformación a EPSG:4326, comprobación de pertenencia al municipio y llamada a reverseGeocode únicamente si la posición está dentro.

**Decisión funcional confirmada:** se admiten dos sistemas de referencia:

- EPSG:4326 (WGS84 geográfico): orden longitud, latitud.
- EPSG:25830 (ETRS89 / UTM huso 30N): orden X (Este), Y (Norte).

La entrada se normalizará a EPSG:4326 antes de cualquier operación territorial o consulta a CartoCiudad. El endpoint reverseGeocode recibirá siempre lon/lat en EPSG:4326.

La detección automática se basará en sintaxis y rangos plausibles de cada CRS, sin clasificar cualquier pareja numérica como coordenadas. Se admitirán separadores coma, punto y coma o espacios; cuando la entrada sea ambigua, el control deberá pedir que se indique el CRS o rechazarla con una ayuda clara. No se cambiará el orden de ejes silenciosamente.

**Decisión funcional confirmada para la implementación inicial:** si el punto transformado queda fuera del bounding box del municipio de Córdoba, se rechazará localmente antes de consultar CartoCiudad. La comprobación será contra una envolvente rectangular en EPSG:4326, no mediante punto-en-polígono.

**Limitación aceptada en esta fase:** el bounding box es un filtro aproximado y puede incluir puntos situados fuera del término municipal real. Se acepta expresamente esta aproximación: la regla territorial de esta iteración consiste en comprobar que la coordenada de entrada y la ubicación devuelta por CartoCiudad estén dentro de la envolvente. No se aplica punto-en-polígono ni se exige una segunda comprobación mediante atributos municipales en las respuestas de find/reverseGeocode.

**Estado técnico de la transformación:** implementada en `src/geosearch.ts` mediante la transformación inversa Transversa de Mercator para ETRS89 / UTM huso 30N (EPSG:25830), con parámetros del elipsoide GRS80 y meridiano central −3°. No se añade dependencia. La detección usa rangos plausibles para la zona 30N peninsular y conserva el orden X (Este), Y (Norte); el resultado se normaliza a longitud/latitud EPSG:4326. Hay un caso de prueba de referencia en Córdoba. La validación CI de este cambio sigue pendiente.

**Decisión pendiente:** patrón para detectar referencias catastrales. Se propone dejar que el tipo devuelto por CartoCiudad confirme la clasificación, evitando rechazar prematuramente consultas alfanuméricas.

### 4.2 Autocompletado

- Iniciar la consulta cuando exista una longitud mínima de texto, a concretar tras comprobar el comportamiento del servicio.
- Aplicar debounce y cancelar o invalidar peticiones anteriores para que una respuesta tardía no sustituya candidatos de una consulta más reciente.
- Limitar el número de sugerencias y mostrar únicamente candidatos válidos para Córdoba.
- Cada candidato incluirá nombre principal, tipo y contexto territorial disponible.
- Diferenciar tipologías mediante iconos monocromos coherentes con el sistema visual, no mediante colores categóricos arbitrarios.
- La selección resolverá el candidato con find; no se centrará el mapa usando únicamente un candidato sin geometría resuelta.

El valor inicial de debounce, límite de resultados y tratamiento de consultas de un solo carácter se fijará tras probar la API y medir la respuesta.

### 4.3 Selección y ficha de resultado

Tras resolver el candidato:

- Cerrar la lista de sugerencias.
- Mostrar una ficha compacta con nombre, tipología, dirección/contexto y atributos relevantes disponibles.
- Centrar o encuadrar la geometría.
- Resaltar la geometría sin modificar las capas de datos.
- Mantener una acción visible para limpiar el resultado y otra para editar la búsqueda.
- No mostrar campos vacíos ni inventar atributos que el proveedor no devuelva.

Para coordenadas, conservar el punto original consultado y distinguirlo de la entidad más próxima devuelta por reverseGeocode. La interfaz debe explicar que la dirección es una referencia próxima, no una dirección exacta del punto.

### 4.4 Diseño visual

- Control flotante sobre el mapa, preferentemente en la zona superior izquierda, sin reducir permanentemente el área cartográfica.
- Superficie blanca, borde neutro, radio y elevación de tarjeta del sistema visual.
- Campo compacto con foco verde de señal.
- Desplegable alineado con el campo, con separadores sutiles y jerarquía tipográfica clara.
- Burdeos reservado a información de dominio; no se utilizará para hover, foco ni acciones.
- Escritorio: panel de ancho contenido, superpuesto al mapa.
- Móvil: control de ancho disponible y lista de resultados táctil, sin desbordamiento horizontal; puede ocupar una superficie casi completa mientras se edita.
- El control no debe cubrir atribución, navegación MapLibre ni controles esenciales del visor.

No se copia el aspecto de marca de Google Maps; solo se adopta su patrón de interacción.

### 4.5 Accesibilidad

- Campo con semántica de combobox y lista con semántica listbox/option.
- Navegación con flechas, selección con Enter, cierre con Escape y foco visible.
- El foco debe volver al campo al cerrar la lista.
- Botón de limpieza con nombre accesible.
- Resultados y errores anunciados mediante una región aria-live no intrusiva.
- Los iconos decorativos se ocultan a tecnologías de asistencia; el texto comunica la tipología.
- Objetivos táctiles de al menos 44 × 44 CSS px.
- La selección debe ser posible sin ratón.

## 5. Contratos y flujo de datos propuestos

### 5.1 Cliente CartoCiudad

El cliente encapsulará los endpoints y parámetros del proveedor. La UI no construirá URLs ni interpretará directamente las respuestas originales.

Operaciones previstas:

- searchCandidates(query) → candidatos normalizados.
- resolveCandidate(candidate) → resultado geográfico normalizado mediante find.
- reverseGeocode(longitude, latitude) → entidad próxima normalizada.
- La consulta catastral se resuelve mediante candidates: se admite la coincidencia exacta de la referencia en un candidato portal o refcatastral y, cuando el proveedor solo devuelve refcatastral con una etiqueta de dirección, se realiza una segunda consulta para localizar el portal exacto.

La guía oficial de CartoCiudad identifica `lat` y `lng` como atributos de coordenadas en las respuestas; `lon` es el nombre del parámetro de entrada de `reverseGeocode`. La normalización deberá contemplar esta diferencia. Las respuestas JSON pueden incluir `geom` como WKT, mientras que `find` admite salida GeoJSON mediante `outputformat=geojson`.

La guía del plugin oficial del CNIG utiliza las variantes `candidatesJsonp` y `findJsonp` en su integración. Su existencia no acredita que los endpoints JSON normales no soporten CORS ni autoriza a sustituir automáticamente `fetch` por JSONP. D1 permanece abierta hasta realizar una prueba desde el origen publicado de Qurtuba.

La implementación utilizará HTTPS y fetch solo si CORS y las condiciones de uso lo permiten. No se implementará JSONP como alternativa automática sin una evaluación específica de seguridad y compatibilidad.

### 5.2 Modelo normalizado conceptual

El contrato común deberá representar:

- Candidato: identificador y tipo del proveedor, etiqueta principal, etiqueta secundaria opcional, municipio y código municipal cuando estén disponibles.
- Resultado: identificador, tipo, etiquetas, geometría GeoJSON opcional, coordenada opcional en longitud/latitud, extensión opcional, modalidad de consulta y procedencia CartoCiudad.
- La geometría y coordenadas deberán tener un CRS explícito; no se asumirán sistemas de referencia por el mero hecho de recibir números.

Es un contrato conceptual para revisión. El tipo final deberá ajustarse a las respuestas reales y a las dependencias de tipos ya disponibles; no se añadirá un paquete GeoJSON únicamente por comodidad.

### 5.3 Flujo de consulta

1. El control clasifica la consulta según reglas aprobadas.
2. El cliente consulta CartoCiudad.
3. La capa de normalización convierte la respuesta a candidatos/resultados comunes.
4. Se aplica validación territorial antes de presentar candidatos o aceptar un resultado.
5. La UI presenta los candidatos y resuelve la selección.
6. El adaptador del visor representa el resultado, centra/encuadra y gestiona la limpieza.

## 6. Restricción territorial de Córdoba

La regla territorial se basa en una única envolvente rectangular (BBOX) en OGC:CRS84, con orden longitud/latitud. No se realiza análisis punto-en-polígono ni se añade ninguna dependencia SIG.

### BBOX oficial

La envolvente se ha calculado recorriendo todos los vértices del MultiPolygon municipal del IGN:

- Colección OGC API Features: [administrativeunit](https://api-features.ign.es/collections/administrativeunit).
- Entidad: [1174700 — Córdoba](https://api-features.ign.es/collections/administrativeunit/items/1174700?f=json).
- Código nacional: `34011414021`; nivel: Municipio; nombre: Córdoba.
- Geometría: MultiPolygon; CRS de coordenadas: OGC:CRS84.
- Atribución: Instituto Geográfico Nacional (IGN), licencia CC BY 4.0.

| Límite | Valor (grados) |
|---|---:|
| Oeste | -4.998599390 |
| Sur | 37.665625770 |
| Este | -4.351428328 |
| Norte | 38.031517133 |

Orden de almacenamiento: `[west, south, east, north]`.

### Aplicación de la regla

- Las coordenadas de entrada se normalizan primero a EPSG:4326. Si quedan fuera de la BBOX, se rechazan localmente y no se consulta CartoCiudad.
- Los resultados de `find` y `reverseGeocode` solo se aceptan cuando su coordenada de localización está dentro de la misma BBOX.
- Si la respuesta no aporta una coordenada verificable, el resultado se rechaza.
- En resultados puntuales, si no hay atributos `lat/lng`, se utiliza la coordenada de la geometría GeoJSON Point.
- En la búsqueda textual, se conserva el filtro `municipio_filter=Córdoba` y la comprobación municipal existente sobre los candidatos de `candidates`; esta fase no altera ese comportamiento.
- En la búsqueda catastral, un candidato `refcatastral` sin atributos municipales solo se acepta cuando su coordenada (`lat/lng` o geometría WKT `POINT`) está dentro de la BBOX oficial. La resolución posterior con `find` vuelve a validar la coordenada. No se relaja el ámbito por la mera coincidencia textual de la referencia.
- La coordenada consultada en reverseGeocode se conserva separada de la coordenada de la entidad próxima devuelta por el servicio.

La BBOX es una aproximación deliberada: puede incluir posiciones exteriores al término municipal real. En esta iteración basta con estar dentro de la envolvente; no se exige adscripción municipal adicional en las respuestas de `find` o `reverseGeocode`.

**Implementado en esta PR:** BBOX oficial, validación de coordenadas de entrada, resultados de find y reverseGeocode, y pruebas de interior, exterior, límites y valores no finitos.

## 7. Integración con el visor

El control se integrará en el shell común del visor, no dentro de una aplicación de herramientas concreta. De esta forma estará disponible en Explorar y en las aplicaciones que reutilicen el shell.

El adaptador MapLibre deberá:

- Centrar puntos con un zoom apropiado.
- Usar fitBounds o un encuadre equivalente para líneas y polígonos.
- Añadir una representación temporal de selección, independiente de las fuentes/capas temáticas.
- Actualizar el resaltado al seleccionar otro resultado.
- Limpiar solo sus propias fuentes y capas.
- No interferir con mediciones 2D, consulta PNOA 3D, navegación, atribución ni controles de MapLibre.

La compatibilidad visual del resaltado sobre el modo 3D y la convivencia con deck.gl quedan resueltas con `src/viewer-search-3d.ts`: las capas GeoJSON de MapLibre quedan ocultas por las teselas PNOA interleaved, por lo que el resultado se dibuja con capas deck.gl (`PolygonLayer`, `PathLayer` y `ScatterplotLayer`) después de la capa de teselas, con `depthCompare: "always"`, sin escritura de profundidad y con `pickable: false` para no interferir con el picking PNOA 3D. El popup sigue siendo una ayuda 2D; en 3D se mantiene la ficha compacta con sus acciones.

## 8. Restricciones arquitectónicas y dependencias

- Mantener Vite + TypeScript sin framework (ADR 0007).
- Mantener la aplicación estática sin backend, proxy ni base de datos (ADR 0001).
- Mantener MapLibre GL JS + deck.gl (ADR 0002).
- No añadir dependencias de geocodificación ni de transformación CRS sin justificar tamaño, mantenimiento, compatibilidad y necesidad.
- No exponer claves ni secretos; no se presupone que CartoCiudad requiera autenticación.
- Si CORS, cuota, disponibilidad o condiciones de uso impiden el consumo directo, detener la implementación y presentar alternativas. Un proxy o backend requeriría un ADR y aprobación expresa.

## 9. Criterios de aceptación propuestos

1. El buscador está disponible desde el shell compartido de los visores.
2. Existe un único campo de búsqueda para texto, referencia catastral y coordenadas.
3. Las coordenadas se admiten en EPSG:4326 (longitud, latitud) y EPSG:25830 (X, Y), con detección inequívoca o solicitud de CRS cuando exista ambigüedad.
4. Las coordenadas EPSG:25830 se transforman correctamente a EPSG:4326 antes de la validación municipal y la geocodificación inversa.
5. Una coordenada exterior al bounding box municipal se rechaza antes de cualquier petición a CartoCiudad; se prueba explícitamente que no se invoca reverseGeocode.
6. El bounding box se expresa en EPSG:4326 y sus límites proceden de una fuente oficial identificada y versionada. Se documenta que es un filtro aproximado y no una comprobación exacta de pertenencia municipal.
7. Los candidatos muestran nombre, tipología y contexto territorial disponible.
8. Una respuesta obsoleta no reemplaza resultados de una consulta posterior.
9. La selección resuelve el candidato y obtiene geometría/posición antes de modificar el mapa.
10. Las búsquedas textuales no muestran candidatos de otros municipios ni candidatos sin adscripción verificable a Córdoba.
11. La referencia catastral se resuelve mediante CartoCiudad y solo se presenta cuando se acredita su pertenencia al municipio.
12. La geocodificación inversa conserva la coordenada original y diferencia la entidad próxima.
13. Puntos, líneas y polígonos se centran/encuadran y resaltan correctamente.
14. Limpiar la búsqueda retira únicamente la selección del buscador.
15. La ficha no inventa atributos ni presenta como exacta una dirección aproximada.
16. Se contemplan carga, vacío, error, consulta inválida y resultado seleccionado.
17. Teclado, foco, anuncios y objetivos táctiles cumplen los criterios de accesibilidad.
18. No hay desbordamiento horizontal a 320, 375, 768 y 1280 px.
19. La UI aplica el sistema visual de Qurtuba y no copia estilos de Google.
20. La integración no requiere backend, proxy, base de datos ni nuevas dependencias no aprobadas.
21. Los tests cubren normalización, clasificación, filtros territoriales, estados de UI, cancelación de peticiones y comportamiento del mapa con respuestas controladas.
22. La compatibilidad con el modo 3D se verifica manualmente.
23. La geocodificación masiva CSV queda documentada con una decisión explícita de inclusión/exclusión en una feature futura.

## 10. Plan de pruebas

### Unitarias

- Interpretación de texto, referencia catastral y coordenadas.
- Validación de coordenadas, orden de ejes y CRS (EPSG:4326 y EPSG:25830).
- Transformación de coordenadas UTM a geográficas con casos de referencia conocidos.
- Comprobación contra la BBOX oficial para puntos interiores, exteriores y sobre sus límites, además de coordenadas no finitas.
- Asegurar que un punto exterior a la BBOX no provoca ninguna petición a CartoCiudad.
- Rechazar resultados de find y reverseGeocode con coordenadas exteriores o no verificables.
- Normalización de respuestas de candidates, find y reverseGeocode.
- Filtrado de candidatos por municipio, incluidos valores ausentes y homónimos.
- Manejo de respuestas vacías, errores HTTP y JSON inválido.
- Control de concurrencia: consulta anterior cancelada/invalidada.
- Limpieza de geometría y estado de selección.

### Integración controlada

- Mock de fetch con respuestas representativas de CartoCiudad.
- Búsqueda textual y resolución de punto, línea y polígono.
- Referencia catastral.
- Geocodificación inversa con resultado dentro y fuera del municipio.
- Verificación de que una dirección próxima no sustituye al punto consultado.

### Pruebas empíricas

- Endpoints reales desde el origen web de Qurtuba, CORS y HTTPS.
- Cobertura y atributos administrativos de cada modalidad.
- Casos de coordenadas próximos al límite municipal.
- Referencias catastrales completas y parciales representativas.
- Atribución, términos de uso, cuotas y disponibilidad.
- Resaltado y encuadre en 2D y 3D.

### UI y accesibilidad

- Viewports 320, 375, 768 y 1280 px.
- Teclado: Tab, flechas, Enter y Escape.
- Lector de pantalla, foco, contraste y anuncios.
- Comprobación de que los controles y atribuciones del mapa permanecen accesibles.

## 11. Descomposición y archivos candidatos

Se mantiene una única feature funcional para evitar fragmentar el buscador. La evaluación CSV queda como decisión de alcance, no como subfeature implementada.

Estructura candidata, sujeta a inspección final del código:

- src/geosearch.ts: tipos normalizados, cliente CartoCiudad y lógica de resolución.
- src/geosearch.test.ts: clasificación, normalización, filtrado y errores.
- src/viewer-search.ts: control DOM, autocompletado, accesibilidad y eventos del visor.
- src/viewer-search.test.ts: estados, teclado y selección.
- src/style.css: estilos del control, sugerencias y ficha.
- src/viewer.ts: integración en el shell común y adaptador MapLibre.
- feature_list.json y PROGRESS.md: estado y evidencias conforme al flujo de trabajo.

No se consideran aprobados los nombres de módulos ni el contrato TypeScript hasta revisar el código completo y las respuestas reales del proveedor.

## 12. Decisiones pendientes de aprobación

| ID | Decisión | Propuesta inicial | Evidencia necesaria |
|---|---|---|---|
| D1 | Consumo desde frontend estático | fetch HTTPS directo; sin JSONP ni proxy | CORS, HTTPS, políticas y prueba desde origen real |
| D2 | Coordenadas | EPSG:4326 (longitud/latitud) y EPSG:25830 (X/Y); normalización a EPSG:4326 y filtro inicial mediante bounding box municipal | Decisión funcional confirmada; falta concretar detección, transformación, fuente/versionado de límites y pruebas |
| D3 | Ámbito municipal | Filtro de proveedor más validación administrativa posterior | Atributos/códigos reales en cada endpoint |
| D4 | Referencia catastral | CartoCiudad refcatastral; no invocar SOAP desde el cliente | Pruebas con referencias reales y geometrías devueltas |
| D5 | Resultado inverso | Mantener punto de entrada y dirección próxima como elementos distintos | Prueba del endpoint y respuesta en casos fronterizos |
| D6 | Resaltado 3D | Capas deck.gl sobre la composición 3D; las capas MapLibre quedan ocultas por las teselas PNOA interleaved | Verificación visual 2026-12-11 con captura en 3D y pruebas unitarias de punto, línea, polígono, `GeometryCollection` y punto de consulta |
| D7 | Geocodificación CSV | Evaluarla, sin UI ni procesamiento en esta feature | Valor de uso, límites y encaje en pipeline estático |
| D8 | Dependencias | Ninguna nueva inicialmente | Solo proponer si una necesidad técnica verificada lo exige |

## 13. Plan de implementación tras aprobación

1. Ejecutar ./init.sh y confirmar estado limpio de los gates.
2. Probar los endpoints y cerrar D1–D5.
3. Implementar cliente CartoCiudad y normalización con tests.
4. Implementar control de búsqueda, autocompletado, teclado y estados.
5. Integrar selección, ficha, centrado, encuadre y resaltado en MapLibre.
6. Verificar 2D/3D y corregir conflictos con controles existentes.
7. Aplicar responsive, accesibilidad y tokens visuales.
8. Actualizar documentación, backlog y progreso.
9. Ejecutar npm run check, npm run build, ./init.sh, pruebas empíricas y CI.
10. Solicitar validación independiente L2 en una sesión distinta.
11. Preparar PR hacia master; integración exclusivamente humana.

## 14. Trazabilidad

- Requisito: [GEO-SEARCH-001](../requirements/buscador-geolocalizador-transversal.md).
- Issue: [#81](https://github.com/sigdeletras/qurtuba-geohub/issues/81).
- Bug de representación 3D: [#101](https://github.com/sigdeletras/qurtuba-geohub/issues/101).
- CartoCiudad: [repositorio oficial IDEESpain](https://github.com/IDEESpain/Cartociudad).
- Arquitectura: ADR 0001, ADR 0002 y ADR 0007.
- Diseño: [DESIGN.md](../../DESIGN.md) y [guía de interfaces geoespaciales](../design/geospatial-viewer-design.md).


## 11. Diagnóstico de la incidencia de resolución de portales (2026-12-10)

La respuesta real de `candidates` para «calle plata 2» confirma que CartoCiudad devuelve como primer resultado:

- `id`: `01.14.MUN_140210037585`
- `type`: `portal`
- `address`: `CALLE PLATA 2, Córdoba`
- `muniCode`: `14021`; `muni`: `Córdoba`
- `portalNumber`: `2`
- `lat/lng`: `37.887908053261654, -4.750339640005234`
- `refCatastral`: `6250102UG4965S`

La causa del tipo de resolución incorrecto queda identificada en el cliente: `normalizeCandidate()` sustituía el tipo explícito devuelto por CartoCiudad (`portal`) por `refcatastral` cuando el registro incluía `refCatastral`. La presencia de una referencia catastral asociada al portal no cambia la tipología del candidato. La corrección da prioridad al campo `type`/`tipo`/`category` explícito y solo infiere `refcatastral` cuando no existe tipo y sí hay referencia catastral.

La petición de resolución para el candidato aportado debe usar `find?id=01.14.MUN_140210037585&type=portal&outputformat=geojson`. El parámetro `portal` no se añade: el candidato ya es un portal, no un vial de tipo `callejero`. La respuesta observada anteriormente para `type=refcatastral` era una FeatureCollection sin entidad resuelta (propiedades nulas, geometría nula y coordenadas 0,0); por tanto, el HTTP 200 no acreditaba una resolución válida ni permitía evaluar la adscripción municipal.

Se incorpora una prueba de regresión con el registro real de `candidates`, incluida la referencia catastral, que verifica que se conserva `type=portal`, se llama a `find` con ese tipo y se acepta una respuesta GeoJSON con identidad y adscripción municipal concordantes.

La respuesta de `find` con `type=portal` todavía debe comprobarse desde el navegador/origen publicado. Hasta disponer de ella y repetir la prueba funcional, la resolución completa se considera pendiente de validación empírica. La regla territorial no se relaja: `find` debe acreditar Córdoba por sus propios atributos administrativos.

Fuentes del contrato: [IDEESpain/Cartociudad](https://github.com/IDEESpain/Cartociudad) y [Servicios web de CartoCiudad, CNIG (11-12-2024)](https://www.idee.es/resources/documentos/Cartociudad/CartoCiudad_ServiciosWeb.pdf).


## 12. Auditoría complementaria de tipologías y consultas (2026-12-10)

### 12.1 Alcance y criterio de evidencia

Esta revisión concreta la cobertura que debe verificarse para la búsqueda textual. No introduce nuevas modalidades en la interfaz: direcciones, viales, portales, puntos kilométricos, carreteras, topónimos, puntos de interés y códigos postales son tipologías devueltas por CartoCiudad dentro de la búsqueda textual. La referencia catastral y las coordenadas mantienen sus reglas específicas.

La documentación del proveedor describe el comportamiento general de candidates, pero no acredita qué registros concretos devuelve hoy para Córdoba ni que todas las tipologías estén disponibles en cada consulta. Se separan por ello: (a) capacidades documentadas; (b) respuestas empíricas ya observadas en esta integración; y (c) pruebas todavía pendientes.

### 12.2 Contrato documentado que condiciona la clasificación

Según el README oficial de IDEESpain/Cartociudad:

- candidates devuelve candidatos ordenados por similitud fonética y con un orden intrínseco por tipología; no debe interpretarse ese orden como una puntuación global de relevancia configurable por Qurtuba.
- Una consulta sin números busca divisiones administrativas, viales, carreteras y topónimos.
- Una consulta que contiene números incorpora también portales y puntos kilométricos.
- Una consulta exclusivamente numérica de longitud adecuada busca códigos postales.
- Los tipos documentados incluyen callejero, portal (portal o PK), carreteras, Codpost, municipio, provincia, comunidad autonoma, toponimo, poblacion, expendeduría, punto_recarga_electrica, ngbe y refcatastral.
- Entre los atributos documentados figuran address, tip_via, portalNumber, noNumber, extension, muni, muniCode, province, provinceCode, poblacion, postalCode, countryCode, refCatastral, lat y lng.
- candidates no aporta geom. La resolución geométrica se realiza mediante find, con id y type, y puede solicitarse outputformat=geojson.
- El parámetro portal de find se reserva para resolver un número de portal o PK sobre un vial; no debe añadirse cuando el candidato ya tiene tipo explícito portal.

Fuente primaria: [README del servicio REST Geocoder CartoCiudad](https://github.com/IDEESpain/Cartociudad/blob/main/README.md). La guía describe el contrato general y no sustituye la comprobación de respuestas reales.

### 12.3 Matriz de pruebas empíricas: resultados

La matriz se ha ejecutado desde el origen publicado. Se revisaron 15 respuestas de `candidates`: todas respondieron HTTP 200 y no se observaron errores de transporte. Los resultados siguientes describen únicamente las consultas y respuestas comprobadas; no se extrapola cobertura a otras variantes.

| Caso | Consulta | Resultado observado | Tratamiento en Qurtuba |
|---|---|---|---|
| Código postal | `14001` | Candidato `type=Codpost`, `postalCode=14001`, con `lat=0` y `lng=0`. | Mantenerlo como resultado informativo. No crear un punto ni centrar el mapa con coordenadas 0,0. |
| Equipamiento | `Hospital Reina Sofía` | CartoCiudad devuelve un candidato `type=toponimo`. | Conservar la tipología del proveedor y presentar el nombre como topónimo/equipamiento. La consulta acredita cobertura de candidates, no una geometría concreta si no se ha seleccionado y resuelto el candidato. |
| Topónimo/espacio público | `Iglesia de San Fernando` | La consulta no devuelve candidatos. | Mostrar estado sin resultados. No añadir alias ni reescrituras heurísticas sin una decisión y evidencia adicional. |
| Carretera | `N-432` | Devuelve candidatos de tipos `callejero`, `portal` y `toponimo`; no se obtiene una única tipología homogénea. | Conservar cada `type` y sus atributos. No reclasificar ni reordenar por una categoría propia. |
| Punto kilométrico | `PK 273 N-432` | La consulta probada no devuelve candidatos. | No afirmar cobertura del PK a partir de la documentación general. No se han validado otras variantes de escritura. |
| Portal urbano | `calle plata 2` | `candidates` devuelve `CALLE PLATA 2, Córdoba`, `type=portal`, id `01.14.MUN_140210037585`, `muniCode=14021`, `portalNumber=2` y `refCatastral=6250102UG4965S`. La resolución `find` devuelve geometría GeoJSON `Point`; `reverseGeocode` confirma Córdoba y `muniCode=14021`. | La resolución queda validada. Mantener `type=portal` pese a la referencia catastral asociada y conservar la geometría resuelta por `find`. |

La revisión de 15 respuestas `candidates` concluyó sin errores HTTP. La evidencia disponible no permite afirmar que todas las tipologías documentadas por CartoCiudad estén presentes en Córdoba ni que las variantes de consulta no ejecutadas sean equivalentes.

### 12.4 Reglas de normalización y presentación derivadas

1. Conservar siempre el type explícito de CartoCiudad. La presencia de refCatastral asociada a un portal, topónimo u otra entidad no cambia su tipología.
2. Mantener el código original de tipología. Las etiquetas legibles y los iconos se derivarán en una capa de presentación, sin alterar el valor usado por find.
3. Conservar los atributos opcionales documentados (tip_via, portalNumber, noNumber, extension, postalCode, poblacion, códigos administrativos y referencia catastral) cuando estén presentes.
4. Construir el nombre visible con el atributo más completo disponible. No sustituir automáticamente una etiqueta de candidato completa por un address de find menos informativo; combinar tipo de vía y número solo cuando no se duplique información ya incluida.
5. Tratar portal como una tipología ambigua entre portal urbano y punto kilométrico. El contexto del vial, portalNumber y la consulta original deben guiar la descripción; no inferir que siempre es una dirección urbana.
6. No asignar una geometría a partir de las coordenadas de candidates: la documentación indica que geom no está disponible en esa operación. La selección debe resolverse con find.
7. No interpretar coordenadas 0,0, geometría nula o FeatureCollection sin entidades como una resolución correcta, aunque el estado HTTP sea 200.
8. Un código postal no se considerará punto geográfico por defecto. Se mostrará cartográficamente solo si find devuelve una geometría válida y su significado geométrico se ha comprobado; en otro caso será un resultado informativo sin centrar el mapa.
9. No crear una intención de búsqueda independiente para cada tipología. Todas las consultas textuales pasan por candidates y la selección se resuelve con find; las intenciones separadas siguen siendo coordenadas y referencia catastral.
10. No implementar un ranking propio ni reordenar por tipología sin una decisión explícita posterior. La prioridad intrínseca documentada pertenece al proveedor.

### 12.5 Resultado de la ejecución y conclusiones

La ejecución empírica desde el origen publicado queda cerrada para los casos registrados en la matriz:

- Se revisaron 15 respuestas de `candidates`; todas devolvieron HTTP 200 y no se observaron errores de transporte.
- El código postal `14001` se identifica como `Codpost`, pero sus coordenadas son `0,0`; no constituye una localización cartográfica válida.
- `Hospital Reina Sofía` se devuelve como `toponimo`.
- `Iglesia de San Fernando` no devuelve candidatos en la consulta probada.
- `N-432` devuelve candidatos de tipologías distintas (`callejero`, `portal` y `toponimo`).
- La consulta probada `PK 273 N-432` no devuelve candidatos. No se extrapola el resultado a variantes no verificadas.
- `calle plata 2` se resuelve mediante `find` como geometría GeoJSON `Point`; la geocodificación inversa confirma Córdoba (`muniCode=14021`).

La prueba de `CALLE PLATA 2` cierra la incidencia de resolución del portal: debe conservarse el tipo explícito `portal`, aunque el candidato incluya `refCatastral`. La referencia catastral asociada no convierte el portal en un candidato `refcatastral`.

Estos resultados cierran la matriz empírica descrita en esta sección, pero no completan por sí solos GEO-SEARCH-001 ni las decisiones D1–D8. Continúan pendientes las verificaciones territoriales con geometría municipal oficial, la búsqueda por referencia catastral, el comportamiento en casos fronterizos, la integración del resaltado 3D y la evaluación de la capacidad CSV. La ausencia de resultados para una consulta concreta se documenta como comportamiento observado del servicio, no como fallo de Qurtuba.

### 12.6 Referencias

- [IDEESpain/Cartociudad — README oficial](https://github.com/IDEESpain/Cartociudad/blob/main/README.md).
- [IDEESpain/Cartociudad — implementación pública del visualizador](https://github.com/IDEESpain/Cartociudad/blob/main/WebContent/index.html), que configura candidatesJsonp, findJsonp y reverseGeocode. La presencia de endpoints JSONP en el ejemplo no demuestra que los endpoints JSON carezcan de CORS.


## 13. Resolución de referencias catastrales: corrección y evidencia (2026-12-11)

### 13.1 Corrección de la evidencia anterior

La evidencia registrada previamente en esta sección era incorrecta: afirmaba que `candidates?q=6250102UG4965S` devolvía un candidato `type=portal`. La comprobación real muestra que ese portal aparece para la consulta textual `q=calle plata 2`, mientras que la consulta por la referencia devuelve un candidato `type=refcatastral` sin municipio. La confusión ocultaba la causa del fallo: la normalización descartaba el candidato por no poder acreditar municipio y la búsqueda devolvía una lista vacía.

### 13.2 Peticiones y respuestas reales

Consulta por referencia:

`GET https://www.cartociudad.es/geocoder/api/geocoder/candidates?q=6250102UG4965S&municipio_filter=C%C3%B3rdoba&limit=8`

Respuesta relevante:

- `id`: `6250102UG4965S`; `type`: `refcatastral`.
- `muni`: `null`; `muniCode`: `null`; `province`: `null`.
- `refCatastral`: `CL PLATA 2 CORDOBA (CÓRDOBA)`. En este tipo, `refCatastral` no contiene la referencia, sino una etiqueta de dirección.
- `lat`: `37.8878673296057`; `lng`: `-4.75031283741495`.
- `geom`: `POINT (-4.75031283741495 37.8878673296057)`.

Segunda consulta, usando la etiqueta de dirección:

`GET .../candidates?q=CL%20PLATA%202%20CORDOBA%20(C%C3%93RDOBA)&municipio_filter=C%C3%B3rdoba&limit=8`

Devuelve, entre otros portales de la misma calle:

- `id`: `01.14.MUN_140210037585`; `type`: `portal`.
- `address`: `CALLE PLATA 2, Córdoba`; `muni`: `Córdoba`; `muniCode`: `14021`.
- `refCatastral`: `6250102UG4965S`; `lat`: `37.887908053261654`; `lng`: `-4.750339640005234`.

Resolución del portal:

`GET .../find?q=6250102UG4965S&id=01.14.MUN_140210037585&type=portal&outputformat=geojson`

Devuelve una `FeatureCollection` con `Point` en `[-4.7503, 37.8879]`. `find` para el candidato `refcatastral` (`id=6250102UG4965S&type=refcatastral`) también devuelve un `Point` válido en la misma zona; su campo `refCatastral` sigue siendo la etiqueta de dirección.

### 13.3 Flujo implementado

1. Se valida el formato y se usa la clave de 14 caracteres en `candidates.q` y `find.q`.
2. Se consulta `candidates` con `municipio_filter=Córdoba`.
3. Se aceptan candidatos cuya referencia coincida exactamente con la clave. Un candidato `refcatastral` sin municipio solo se admite si `lat/lng` o la geometría WKT están dentro de la BBOX oficial.
4. Si ya hay un portal exacto, se devuelve como candidato preferente.
5. Si solo hay `refcatastral` con etiqueta de dirección, se repite `candidates` con esa etiqueta, se filtran los portales cuya `refCatastral` coincide y se devuelven como candidatos. El `refcatastral` queda como alternativa si no aparece ningún portal.
6. La selección se resuelve con `find` conservando `id` y `type`, añadiendo `q` y `outputformat=geojson`.
7. La ubicación se acepta solo dentro de la BBOX. Las coordenadas de propiedad se usan únicamente si son verificables; en caso contrario se recurre a una geometría `Point` válida. Una geometría `Point` exterior se sigue rechazando.
8. El resultado conserva la etiqueta más completa entre candidato y `find`, y no expone la etiqueta de dirección de un `refcatastral` como si fuera una referencia catastral.

### 13.4 Pruebas de regresión

`src/geosearch-cadastral.test.ts` cubre el flujo de dos pasos con las respuestas reales, la preferencia por el portal exacto, la alternativa `refcatastral`, el rechazo de un candidato sin municipio y fuera de la BBOX, la prioridad de una geometría `Point` válida frente a coordenadas de propiedad exteriores y la conservación de etiqueta y referencia en el resultado.

### 13.5 Estado

La corrección se ha verificado con peticiones reales a CartoCiudad y con `./init.sh` completo. La validación independiente L2 sigue pendiente y debe ejecutarse en una sesión distinta. Tampoco se ha validado todavía el resaltado en el visor 2D/3D ni el comportamiento desde el origen publicado.

Fuente de evidencia: peticiones REST de CartoCiudad comprobadas el 2026-12-11 y documentación oficial de [IDEESpain/Cartociudad](https://github.com/IDEESpain/Cartociudad). Issue de trazabilidad: [#93](https://github.com/sigdeletras/qurtuba-geohub/issues/93).
