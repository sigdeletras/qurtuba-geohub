# Especificación: herramientas de medición 2D del visor

## Feature de origen

- `id`: `mediciones-2d`
- `area`: `gemelo-digital`
- `depends_on`: [`visor-navegacion-3d`]
- `status`: `in_progress`
- Issue: [#40 — Herramientas de medición 2D en el visor](https://github.com/sigdeletras/qurtuba-geohub/issues/40)

## Objetivo

Incorporar un conjunto mínimo y reutilizable de mediciones planimétricas en el visor. Las herramientas estarán disponibles exclusivamente en vista 2D y se ocultarán/cancelarán al cambiar a 3D. La interfaz se organiza mediante un control compacto «Medir» y un panel contextual, sin alterar la superficie cartográfica ni el selector 2D/3D.

## Herramientas incluidas

1. **Coordenadas:** consultar longitud y latitud WGS84 al seleccionar una posición.
2. **Distancia:** digitalizar una línea de dos o más vértices y calcular su longitud.
3. **Perímetro y superficie:** digitalizar un polígono y calcular perímetro y área.

Acciones de edición de la medición en curso: finalizar, cancelar y limpiar resultados. No se implementa persistencia de geometrías.

## Modelo espacial y metodología

- La geometría de interacción se captura en coordenadas geográficas longitud/latitud devueltas por MapLibre.
- Las distancias se calculan con la fórmula de Haversine sobre una esfera de radio medio terrestre documentado.
- El área se calcula mediante una integral esférica sobre el anillo lon/lat; el perímetro suma distancias geodésicas entre vértices, incluido el cierre del anillo.
- No se calculan longitudes ni áreas directamente en unidades Web Mercator.
- Las coordenadas se muestran en grados decimales WGS84; distancias y perímetros en metros; superficies en m² o ha según magnitud.
- Los resultados son mediciones sobre el plano cartográfico 2D. No incorporan pendiente, elevación ni distancia sobre la superficie real.
- El redondeo de presentación no debe sugerir precisión superior a la escala de la cartografía.

## Interacción

- El panel se abre desde un botón compacto «Medir».
- Cada modo se activa explícitamente; el cursor y el estado accesible indican que se está digitalizando.
- En distancia y polígono, cada clic añade un vértice; «Terminar» cierra la operación cuando hay suficientes vértices.
- «Cancelar» descarta solo la geometría en curso; «Limpiar» elimina las mediciones completadas y la selección actual.
- Al cambiar a vista 3D se cancela la geometría en curso, se oculta el control y se restablece la navegación del mapa.
- Fuera de un modo de medición, los eventos de mapa conservan su comportamiento normal.
- La geometría se representa en una fuente GeoJSON local en memoria y no se envía a ningún servicio.

## Fuera de alcance

- Mediciones sobre malla 3D, cotas, desniveles, perfiles, pendientes o superficies reales.
- Alturas de edificios, cubiertas o volúmenes.
- Guardar/exportar geometrías, compartir enlaces o persistir sesiones.
- Edición avanzada de vértices, snapping, undo/redo o topología.
- Añadir dependencias, servidor, API o base de datos.
- Cambiar los ADR 0001, 0002 o 0003.

## Accesibilidad y responsive

- Botones HTML nativos, nombres accesibles, estado expandido y foco visible.
- Resultados anunciados mediante una región `role=status` con `aria-live=polite`.
- Objetivos táctiles mínimos de 44 × 44 CSS px.
- Panel compacto y adaptable al ancho disponible; no debe bloquear el selector de vista ni los controles de navegación.
- Las mediciones deben tener una representación textual con vértices y valores, no depender solo de la geometría dibujada.

## Criterios de aceptación

- [ ] Consultar coordenadas WGS84 al pulsar el mapa.
- [ ] Digitalizar líneas de al menos dos vértices y obtener longitud en metros.
- [ ] Digitalizar polígonos de al menos tres vértices y obtener perímetro y superficie.
- [ ] Cálculos independientes del plano Web Mercator y cubiertos con pruebas unitarias, incluidos casos de referencia y geometrías inválidas.
- [ ] Mostrar resultados y unidades en el panel contextual.
- [ ] Finalizar, cancelar y limpiar sin dejar interacciones activas.
- [ ] Ocultar y cancelar el modo de medición al cambiar a 3D; no mostrar herramientas 2D en la vista 3D.
- [ ] Mantener navegación normal cuando no se está midiendo.
- [ ] Verificar teclado, foco, anuncios accesibles y objetivos táctiles.
- [ ] Comprobar móvil, tablet y escritorio.
- [ ] Pasar `npm run check`, `npm run build` y `./init.sh`.

## Riesgos y limitaciones

- La aproximación esférica introduce un error pequeño frente a un elipsoide; debe documentarse y evaluarse para el ámbito municipal.
- La medición es planimétrica y depende de la precisión y escala de la fuente cartográfica.
- La geometría digitalizada no equivale a un levantamiento topográfico ni a una medición catastral.
- El servicio PNOA 2D aporta contexto visual; la operación geométrica se realiza en el plano lon/lat.

## Estado de implementación

Borrador de especificación preparado para la implementación autorizada por el mantenedor. La feature no se considerará `passing` hasta ejecutar los gates y la validación visual y funcional.
