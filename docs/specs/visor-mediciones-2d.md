# Especificación: herramientas de medición planimétrica 2D del visor

## Feature de origen

- id: `visor-mediciones-2d`
- Issue: [#40 — Herramientas de medición 2D en el visor](https://github.com/sigdeletras/qurtuba-geohub/issues/40)
- area: gemelo-digital
- depends_on: [`visor-navegacion-3d`]
- status: in_progress
- estado de especificación: aprobado por integración de PR #42
- skill: `feature-spec` no disponible en esta sesión; no se atribuye este documento a esa skill.

## Objetivo

Incorporar al visor un conjunto compacto de herramientas planimétricas que permita consultar coordenadas y medir distancias, longitudes, perímetros y superficies mediante geometrías dibujadas por la persona usuaria sobre el mapa 2D.

Las herramientas compartirán el modelo de interacción y presentación con las capacidades 3D futuras, pero esta feature solo habilita operaciones 2D. La disponibilidad se resolverá por vista activa y por capacidad declarada.

## Usuarios y tareas

- Consulta rápida de coordenadas de una posición.
- Medición de longitud de calles, recorridos o elementos lineales.
- Medición de perímetros y superficies de parcelas, espacios públicos y ámbitos dibujados.
- Uso táctil en móvil y mediante ratón/teclado en escritorio.

## Alcance funcional

1. **Consulta de coordenadas**
   - Activar la herramienta y señalar una posición del mapa.
   - Mostrar longitud/latitud WGS84 en grados decimales, con precisión de presentación coherente con la escala.
   - Permitir copiar las coordenadas y ofrecer lectura accesible del resultado.
2. **Distancia entre puntos**
   - Seleccionar dos posiciones y calcular distancia horizontal.
   - Mostrar distancia en unidades métricas con redondeo adecuado.
3. **Longitud de línea**
   - Dibujar una polilínea con varios vértices.
   - Mostrar longitud acumulada y actualizarla al añadir vértices.
4. **Perímetro y superficie**
   - Dibujar y cerrar un polígono.
   - Mostrar perímetro y área, ambos con unidades explícitas.
   - No calcular el área a partir de coordenadas Web Mercator como si fueran metros cuadrados.
5. **Edición y ciclo de vida**
   - Finalizar, cancelar, deshacer el último vértice y limpiar mediciones.
   - Distinguir herramienta activa, geometría en curso y resultado final.
   - Evitar que los eventos de dibujo interfieran con pan/zoom fuera de la herramienta activa.
6. **Interfaz contextual**
   - Mostrar las herramientas planimétricas solo cuando la vista activa sea 2D.
   - Al pasar a 3D, cancelar o preservar de forma explícita el estado de dibujo según se defina en la implementación; nunca dejar una herramienta 2D capturando eventos invisiblemente.
   - La arquitectura visual debe permitir que una futura feature registre capacidades 3D sin duplicar la barra ni el modelo de estado.

## Fuera de alcance

- Consulta de cota o elevación.
- Distancias sobre la superficie de una malla 3D.
- Perfiles, pendientes, áreas de cubierta, volúmenes o alturas de edificios.
- Identificación semántica de edificios, parcelas o entidades catastrales.
- Persistencia, exportación de geometrías, servidor, API o base de datos.
- Cambios de motor, framework o dependencias sin justificación y aprobación.
- Presentar la ortofotografía como fuente de precisión superior a la que documenta el proveedor.

## Reglas geoespaciales y de cálculo

- La geometría de interacción se captura en coordenadas geográficas WGS84 (longitud, latitud) proporcionadas por MapLibre, no en píxeles ni en unidades del viewport.
- No usar distancias euclidianas directas sobre EPSG:3857 para reportar longitudes o áreas.
- El cálculo debe utilizar un método geodésico sobre el elipsoide WGS84 o una proyección local adecuada para Córdoba (ETRS89 / UTM zona 30N, EPSG:25830), con transformación documentada y pruebas de control.
- Si se implementa una solución sin dependencia adicional, documentar el algoritmo, sus hipótesis, límites numéricos y pruebas; no presentar una aproximación esférica como cálculo elipsoidal.
- El área poligonal debe contemplar anillos, orientación y cierre de forma explícita. Si solo se admite un anillo exterior, declararlo en la interfaz y la especificación de implementación.
- Las unidades se presentan como m, km, m² y ha según magnitud. La precisión visual se adapta a la escala y no implica precisión posicional equivalente.
- Validar geometrías degeneradas: menos de dos puntos en línea, polígono sin tres vértices distintos, vértices repetidos, autointersecciones y áreas nulas.

## Interacción y estados

- Estados mínimos: inactivo, activo/sin geometría, dibujando, resultado disponible y error.
- El usuario puede salir de una herramienta sin dejar handlers activos ni modificar la navegación normal.
- Escritorio: ratón y teclado; Enter o acción explícita finaliza, Escape cancela, Backspace elimina el último vértice cuando proceda.
- Móvil: tap para añadir vértices y controles explícitos para finalizar, deshacer y cancelar; no depender de doble tap ni de hover.
- Los controles tendrán foco visible, nombres accesibles, estado anunciado y objetivos táctiles de referencia ≥44 × 44 CSS px.
- El resultado debe estar disponible como texto y no solo como etiqueta superpuesta al mapa.

## Diseño y arquitectura

- Mantener Vite + TypeScript sin framework, MapLibre GL JS + deck.gl y la arquitectura estática.
- Seguir `docs/design/geospatial-viewer-design.md`: mapa como superficie principal, controles compactos contextuales y progressive disclosure.
- No introducir una librería de dibujo o cálculo por conveniencia sin justificar mantenimiento, peso, licencia, interoperabilidad y necesidad.
- Separar el modelo de herramienta/capacidad de la presentación y del adaptador de eventos MapLibre.
- Definir un contrato reutilizable para geometrías de medición (tipo, coordenadas, estado, resultados y unidades), sin incluir todavía supuestos 3D no verificados.
- Renderizar geometrías temporales mediante el mecanismo compatible con el mapa actual; limpiar fuentes/capas/handlers al cancelar o destruir la vista.
- No guardar las mediciones entre recargas.

## Archivos candidatos

A concretar al implementar tras revisar el árbol actual:
- `src/viewer.ts`: integración con vista activa y ciclo de vida.
- módulos nuevos para modelo de herramientas, cálculo geodésico, interacción y presentación.
- `src/style.css`: barra compacta, resultados y estados responsive.
- pruebas unitarias de cálculo y pruebas de interacción DOM/mapa con dobles adecuados.
- documentación y artefactos de backlog.

## Criterios de aceptación

- [ ] Consulta coordenadas en clic/tap y las presenta en longitud/latitud WGS84.
- [ ] Copia/lectura accesible de coordenadas sin depender exclusivamente de una etiqueta del mapa.
- [ ] Mide distancia entre dos puntos y longitud de polilínea.
- [ ] Mide perímetro y superficie de polígonos válidos, con unidades y redondeo adecuados.
- [ ] Los cálculos usan método geodésico o proyección local apropiada y están documentados; no se calculan áreas en Web Mercator sin corrección.
- [ ] Dibujo permite finalizar, cancelar, deshacer último vértice y limpiar.
- [ ] Los gestos de medición no interfieren con pan/zoom fuera de la herramienta activa.
- [ ] Herramientas 2D solo disponibles en modo 2D; al cambiar de vista no queda captura de eventos residual.
- [ ] Responsive móvil/escritorio, teclado, foco, anuncios accesibles y alternativa textual/tabular.
- [ ] Tests unitarios para distancias, longitud, perímetro, área y geometrías degeneradas.
- [ ] Pasan `npm run check`, `npm run build` y `./init.sh`.
- [ ] Verificación manual en móvil, tablet y escritorio.

## Riesgos y preguntas para revisión

- Confirmar si el usuario necesita exportar geometrías en una feature posterior; no se incluye aquí.
- Confirmar el alcance de polígonos: anillo exterior simple en primera entrega o soporte de huecos.
- Elegir algoritmo/implementación geodésica tras comparar exactitud, complejidad y coste de añadir dependencia.
- La herramienta mide geometría dibujada sobre el plano cartográfico; no incorpora elevación del terreno.

## Resultado esperado

Herramientas 2D operativas, accesibles y reproducibles para consulta de coordenadas, distancia, longitud, perímetro y superficie planimétrica, con unidades y método geoespacial explícitos.

## Implementación en curso (PR #43)

El primer corte implementa:

- Consulta de coordenadas WGS84 y copia al portapapeles.
- Distancia entre dos puntos (finaliza al segundo clic).
- Longitud de polilínea con varios vértices.
- Perímetro y superficie de polígono simple.
- Finalizar, cancelar, deshacer último vértice, limpiar y atajos Enter/Escape/Backspace.
- Barra contextual visible solo en 2D; al activar 3D se cancela la digitalización y se oculta el panel.

### Método de cálculo aplicado

- Proyección local Transversa de Mercator, zona 30N, sobre el elipsoide GRS80 (referencia de trabajo ETRS89 / UTM 30N, EPSG:25830).
- La entrada de MapLibre son coordenadas longitud/latitud WGS84. Se asume equivalencia WGS84–ETRS89 adecuada para medición urbana de visor; no es una transformación geodésica de precisión topográfica.
- La transformación utiliza la serie de Transversa de Mercator hasta el término de sexto orden. Se limita la operación al ámbito UTM zona 30N (longitud −6° a 0°, latitud 0° a 84°).
- Distancias y perímetros se calculan como suma de segmentos euclídeos en el plano UTM; áreas mediante fórmula de Gauss (shoelace) sobre coordenadas proyectadas.
- Los tests incluyen un punto de control en Córdoba contrastado con EPSG:25830, una distancia de control y un polígono de control.

### Limitaciones explícitas

- Solo se admiten polígonos simples de un anillo exterior; no se admiten huecos.
- Se rechazan geometrías con menos de tres vértices distintos, segmentos consecutivos nulos o autointersecciones.
- Los resultados son planimétricos, dependen de la precisión de la fuente y no sustituyen un levantamiento topográfico, catastral o una medición legal.
- No se calculan elevaciones ni superficies sobre malla 3D.
- La feature sigue en `in_progress` hasta superar CI y validación visual/funcional independiente en móvil y escritorio.

### Verificación de interacción y responsive

Prueba automatizada Chromium headless sobre el build estático (run #47869948621):

- Distancia entre dos puntos, longitud de polilínea y cálculo de área: correctos.
- Deshacer último vértice y copiar coordenadas: correctos.
- El panel 2D se oculta en vista 3D y reaparece al volver a 2D.
- Viewport móvil 375×812: panel expandido de 292 px dentro del viewport; `documentElement.scrollWidth=375`, sin desbordamiento horizontal.

### Actualización de presentación por `visor-toolbar`

La feature `visor-toolbar` (Issue #51) integra las herramientas 2D en la botonera horizontal del visor, junto al selector 2D/3D, y elimina el botón intermedio «Medir». Coordenadas, distancia, longitud y área se activan directamente y el estado se expresa con `aria-pressed`. Las acciones auxiliares y el resultado permanecen en el panel contextual, que se muestra mientras hay una herramienta activa o existen mediciones completadas para copiar o limpiar. Los cálculos, unidades, CRS y estados de error no cambian.

La feature sigue `in_progress` hasta revisión visual/manual del mantenedor.
