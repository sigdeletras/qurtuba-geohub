# Especificación: capacidades de medición sobre geometría 3D PNOA

## Feature de origen

- id: `visor-mediciones-3d-pnoa`
- Issue: [#41 — Validar y habilitar mediciones sobre geometría 3D PNOA](https://github.com/sigdeletras/qurtuba-geohub/issues/41)
- Issue de validación previa: [#37 — Validar picking y consulta de coordenadas sobre PNOA 3D Tiles](https://github.com/sigdeletras/qurtuba-geohub/issues/37)
- area: gemelo-digital
- depends_on: [`visor-navegacion-3d`, `pnoa-3d-picking-spike`, `visor-mediciones-2d`]
- status: not_started
- estado de especificación: borrador manual para revisión del mantenedor
- skill: `feature-spec` no disponible en esta sesión; no se atribuye este documento a esa skill.

## Objetivo

Extender el modelo común de herramientas del visor para ofrecer, exclusivamente en vista 3D, las operaciones de consulta y medición que puedan sustentarse en intersecciones reales con la geometría del tileset PNOA.

La implementación será progresiva y basada en evidencia. La existencia de picking en deck.gl o de una coordenada Z no demuestra por sí sola que la posición sea una cota ortométrica ni que la malla sea un MDT. Cada operación tendrá un estado de capacidad explícito y solo se habilitará si supera sus verificaciones.

## Principios y restricciones aprobadas

- ADR 0002: MapLibre GL JS + deck.gl es el motor aceptado; no introducir CesiumJS.
- ADR 0003: las teselas PNOA/LiDAR son contexto visual; no son entidades semánticas de edificios. El LOD1 de Catastro INSPIRE conserva el papel interactivo y analítico.
- Arquitectura estática: no añadir servidor, API propia, base de datos ni almacenamiento.
- Reutilizar la interfaz y el contrato de herramientas definido por `visor-mediciones-2d`; no duplicar barra, ciclo de vida ni presentación.
- El diagnóstico de PR #38 está integrado, pero la validación empírica del Issue #37 sigue abierta. CI verde no acredita CRS, datum, precisión ni calidad geométrica.
- No habilitar mediciones de superficie, altura de edificios o volumen por inferencia de metadatos de tesela.

## Modelo de disponibilidad por capacidad

Cada herramienta 3D debe declarar uno de estos estados, documentado y verificable:

- `available`: método, referencia espacial y precisión/limitaciones suficientes, contrastadas con datos independientes.
- `limited`: puede utilizarse bajo condiciones visibles (por ejemplo, solo distancia cartesiana aproximada dentro de un ámbito limitado o coordenada sin cota fiable). La interfaz debe explicar qué no garantiza.
- `unavailable`: evidencia insuficiente, comportamiento inestable o referencia espacial/altimétrica no verificable. No se ofrece como herramienta activa.

El estado debe estar definido por capacidad, no por una única bandera global de «3D compatible». No simular una capacidad deshabilitada como si fuera operativa.

## Operaciones a investigar y habilitar si procede

1. **Consulta de coordenadas de intersección**
   - Recuperar la intersección de picking con la superficie de tesela.
   - Determinar CRS horizontal, unidades y transformación a WGS84 para la posición mostrada.
   - Determinar CRS/datum vertical, unidades y significado de Z. Si no puede verificarse, mostrar únicamente componentes verificadas y etiquetar Z como desconocida/no disponible.
2. **Distancia 3D entre puntos**
   - Calcular distancia espacial solo si ambos puntos pertenecen a una referencia cartesiana 3D común, con unidades y datum compatibles.
   - Presentar, cuando sea válido, distancia horizontal, diferencia vertical con signo y distancia espacial.
   - Si solo se verifican lon/lat, no inventar una componente vertical; ofrecer como máximo la distancia horizontal 2D y marcar la capacidad 3D como no disponible.
3. **Desnivel entre puntos**
   - Calcular ΔZ solo si la referencia vertical y las unidades están verificadas y son comunes.
   - Indicar sentido ascendente/descendente y unidades; no denominarlo altura de edificio.
4. **Perfil longitudinal**
   - Muestrear la superficie real de la malla a lo largo de una línea con densidad y tolerancia documentadas.
   - No interpolar Z linealmente entre extremos como si fuese un perfil de terreno.
   - Si el API no permite ray casting repetible o muestreo sobre malla, marcar no disponible.
5. **Superficie de polígono sobre malla**
   - Distinguir superficie 3D de la malla y área de su proyección horizontal.
   - Requiere intersecciones suficientes, triangulación/topología utilizable y referencia 3D común.
   - No calcular área de cubierta ni superficie de edificio a partir de la mera envolvente visual de teselas.
6. **Pendiente local o media**
   - Derivar pendiente desde triángulos/muestreo de superficie con resolución y método documentados.
   - Diferenciar pendiente local de media y declarar escala/resolución.
   - Si el tileset no proporciona una malla recuperable o muestreo suficiente, no disponible.

## Investigación y validación obligatorias

Completar los criterios pendientes del Issue #37 antes de marcar como disponible cualquier capacidad que dependa de la intersección:

- Probar el servicio real `https://servicios3d.idee.es/pnoa-ma/json/tileset.json` en varias superficies, zonas y ángulos de cámara.
- Inspeccionar los metadatos del tileset y el contenido real de las teselas cargadas (formato, transformaciones, estructura y contenido geométrico).
- Determinar CRS, unidades, datum vertical y semántica de las coordenadas devueltas por deck.gl; no inferirlos por el nombre del servicio ni por el valor de Z.
- Contrastar una muestra espacial y altimétrica con referencias independientes oficiales adecuadas, documentando método, fecha, resolución, tolerancia y diferencias.
- Observar el picking con/sin geometría seleccionable y el coste de rendimiento.
- Probar zonas sin teselas, fallos de red, ausencia de intersección y cambios rápidos 2D/3D.
- Registrar evidencia reproducible y conclusión por operación en la especificación/informe del spike.

Si no se puede realizar la comprobación real en navegador, la implementación de la interfaz y la lógica de estado puede prepararse, pero las operaciones dependientes de malla deben permanecer `unavailable`. No declarar completada la validación a partir de pruebas unitarias o de mocks.

## Interfaz y comportamiento

- La barra contextual común se muestra en 3D solo para capacidades cuyo estado sea `available` o `limited`.
- Una capacidad `limited` muestra una explicación breve y visible de sus limitaciones antes o junto al resultado.
- No mostrar herramientas 2D planimétricas como si midieran la superficie 3D. Si una operación horizontal 2D se mantiene disponible, etiquetarla explícitamente como proyección en planta.
- Usar las mismas acciones de finalizar, cancelar, deshacer y limpiar definidas en la feature 2D.
- Los puntos de picking deben ser intersecciones de la geometría 3D; no sustituirlos silenciosamente por coordenadas del plano del mapa.
- La interfaz tendrá alternativa textual/tabular, controles táctiles, teclado, foco visible y estados anunciados.
- Los fallos de picking o falta de cobertura no producirán valores por defecto ni resultados ficticios.

## Arquitectura y calidad

- Mantener MapLibre + deck.gl y la carga 3D bajo demanda.
- No incorporar dependencias ni servicios externos sin evaluación y aprobación explícita.
- Separar adaptador de picking, normalización de coordenadas, validadores de referencia espacial, cálculo geométrico y presentación.
- No acoplar los cálculos a objetos internos voluminosos de Tile3DLayer; extraer solo coordenadas/metadatos necesarios.
- La configuración de capacidades debe poder probarse sin WebGL; las pruebas de integración reales deben documentarse aparte.
- Añadir pruebas unitarias de cálculo/transformación y pruebas de contrato para estados disponibles, limitados y no disponibles.
- No afirmar que las teselas contienen objetos semánticos ni atributos de Catastro.

## Archivos candidatos

A concretar al implementar:
- `src/viewer.ts`: conexión de la herramienta con la vista activa.
- `src/viewer-3d.ts`: adaptador de picking de Tile3DLayer y ciclo de vida.
- módulos compartidos creados por `visor-mediciones-2d`: registro de capacidades, estado, resultados y presentación.
- módulos 3D nuevos para normalización espacial, validación y operaciones habilitadas.
- pruebas focalizadas y actualización de documentación de la evidencia.

## Criterios de aceptación

- [ ] Issue #37 completado con evidencia empírica del servicio PNOA real, o limitaciones explícitas que impidan habilitar las operaciones dependientes de malla.
- [ ] Picking probado en varias superficies, zonas y ángulos de cámara, incluyendo ausencia de intersección.
- [ ] CRS horizontal, unidades, datum vertical y significado de Z determinados o declarados no verificables.
- [ ] Muestra de coordenadas/cotas contrastada con referencia independiente documentada.
- [ ] Cada operación (coordenadas, distancia 3D, desnivel, perfil, superficie y pendiente) tiene estado `available`, `limited` o `unavailable` y evidencia propia.
- [ ] La distancia 3D y el desnivel no se habilitan sin referencia cartesiana/vertical compatible.
- [ ] Perfil, superficie y pendiente no se habilitan sin muestreo/triangulación reproducible de la geometría real.
- [ ] No se infieren alturas, cubiertas o volúmenes de edificios a partir de teselas.
- [ ] Herramientas 3D solo aparecen en modo 3D; 2D conserva las capacidades planimétricas.
- [ ] Interfaz responsive, accesible y con alternativa textual/tabular.
- [ ] Tests focalizados, `npm run check`, `npm run build` y `./init.sh` pasan.
- [ ] Prueba manual en navegador documentada; las pruebas simuladas no sustituyen esta evidencia.

## Resultado esperado

Un conjunto de herramientas 3D contextual que habilita únicamente las operaciones demostradas por la evidencia del PNOA. Si el servicio no proporciona geometría y referencia suficientes, la interfaz informa de la limitación y mantiene deshabilitadas las mediciones no fiables, sin bloquear las herramientas 2D.

## Evidencia empírica posterior al borrador (2026-12-07)

### Picking PNOA real

Prueba temporal con Chromium headless sobre el visor construido y servido localmente:

- GitHub Actions run [#47866009743](https://github.com/sigdeletras/qurtuba-geohub/actions/runs/47866009743).
- Tileset `https://servicios3d.idee.es/pnoa-ma/json/tileset.json`: HTTP 200, `application/json`, `asset.version=1.1`.
- Cinco callbacks individuales de picking registraron `picked: true` sobre `pnoa-3d-tiles`.
- `info.coordinate` devolvió longitud/latitud/Z; ejemplos: `[-4.7787594493, 37.8866441240, 127.374683]` y `[-4.7801371401, 37.8865231620, 134.412355]`.
- El objeto seleccionado aparece como tipo interno `MN`; no se interpreta como edificio ni como entidad semántica.
- La prueba demuestra picking sobre la malla real, no precisión altimétrica ni semántica del objeto.

### Referencias oficiales MDT/MDS

- WCS MDT `Elevacion25830_5`: DescribeCoverage 2.0.1 declara EPSG:25830, ejes x/y en metros, malla 5 m y extensión que cubre Córdoba.
- WCS MDS `mds05`: EPSG:25830, ejes x/y en metros, malla aproximada 5,004 m y extensión que cubre Córdoba.
- Ambas respuestas declaran en `rangeType/swe:Quantity` la unidad `W.m-2.Sr-1` (radiancia), inconsistente con una banda de elevación. Debe aclararse antes de utilizar esos valores como referencia vertical.
- GetCoverage WCS 2.0.1 devolvió GeoTIFF HTTP 200 para MDT/MDS, pero la muestra no se ha decodificado ni contrastado. Un intento WCS 1.0 devolvió una rejilla cuyo origen y tamaño de celda no correspondían al BBOX solicitado; esos valores se descartan.
- La documentación de producto del IGN describe alturas ortométricas de los MDT, pero no se asigna por ello un datum vertical a `info.coordinate[2]`.

### Estado actualizado

El picking real está demostrado. La referencia vertical y la precisión de Z siguen sin verificar; no se han medido sistemáticamente rendimiento ni ausencia de intersección. Por tanto, distancia 3D, desnivel, perfil, superficie y pendiente permanecen `unavailable` hasta completar el contraste independiente. La feature continúa `not_started`; el spike de picking sigue `in_progress`.
