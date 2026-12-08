# Especificación: control mínimo de visualización 2D/3D

## Feature de origen

- `id`: `visor-selector-2d-3d`
- `area`: `gemelo-digital`
- `depends_on`: [`bootstrap-tecnico`, `visor-navegacion-3d`]
- `status`: `in_progress`
- Issue: [#29 — Simplificar el control de visualización 2D/3D](https://github.com/sigdeletras/qurtuba-geohub/issues/29)
- PR: [#31](https://github.com/sigdeletras/qurtuba-geohub/pull/31)

## Objetivo

Convertir el cambio de vista 2D/3D en un control flotante mínimo, independiente del contenido de Córdoba y reutilizable en otros visores. El mapa debe ocupar toda la superficie disponible; la interfaz propia de esta herramienta se limita a dos botones compactos, 2D y 3D.

Se elimina la tarjeta informativa. El título, eyebrow, instrucciones y créditos duplicados no forman parte del control. Las atribuciones se presentan mediante el control nativo de atribución de MapLibre, incorporando también la referencia a las teselas 3D PNOA.

## Job Story

Cuando utilizo un visor geográfico, quiero cambiar entre 2D y 3D mediante dos botones discretos superpuestos al mapa, para disponer de la máxima superficie de visualización y mantener una herramienta reutilizable en distintas aplicaciones.

## Alcance

- Sustituir la tarjeta informativa por un control flotante con dos botones: 2D y 3D.
- Mantener botones HTML nativos, estado activo mediante `aria-pressed`, etiqueta accesible del grupo y foco visible.
- Mantener un área táctil mínima de 44 × 44 CSS px por botón.
- Mantener el mapa a tamaño completo, sin reservar espacio para paneles.
- Colocar el control arriba a la izquierda, respetando las áreas seguras del dispositivo.
- Evitar solapamientos con los controles de navegación de MapLibre, arriba a la derecha.
- Eliminar instrucciones y créditos propios redundantes.
- Usar el control nativo de atribución de MapLibre para las atribuciones del WMS PNOA y las teselas 3D PNOA.
- Mantener una región de estado accesible para carga y errores, visualmente oculta.
- Mantener el control independiente del branding, títulos y contenidos específicos de Córdoba.

## Fuera de alcance

- Incorporar mediciones, distancias, dibujo, selección o herramientas de análisis; serán features posteriores.
- Rediseñar la cabecera global o la navegación del sitio.
- Cambiar MapLibre GL JS, deck.gl, sus versiones o el ADR 0002.
- Cambiar fuentes cartográficas, cámara, zoom, pitch, bearing o estrategia de carga bajo demanda 3D.
- Añadir frameworks, dependencias o persistencia de preferencias.
- Ocultar o eliminar atribuciones obligatorias de las fuentes.

## Escenarios de aceptación

### 1. Control mínimo

Dado que se carga el visor, cuando aparece el mapa, entonces la interfaz específica del modo muestra únicamente dos botones compactos, 2D y 3D, sin tarjeta, título, textos de ayuda ni créditos propios.

### 2. Mapa como superficie principal

Dado que se abre el visor, cuando se representa el área cartográfica, entonces el mapa ocupa toda la superficie disponible bajo la cabecera global y el control no reserva espacio en el layout.

### 3. Responsive

Dado que se utiliza el visor en anchos de 320, 375, 768 px o escritorio, cuando se adapta la interfaz, entonces el control mantiene sus dos botones, no excede el ancho disponible ni provoca scroll horizontal y respeta las áreas seguras. No se solapa con la navegación de MapLibre.

### 4. Accesibilidad

Dado que se navega mediante teclado o tecnología de asistencia, cuando se llega al selector, entonces el grupo tiene nombre accesible, los botones conservan nombres 2D/3D, el modo activo se expresa con `aria-pressed` y el foco es visible. Cada botón mantiene al menos 44 × 44 CSS px.

### 5. Atribuciones

Dado que se muestran datos PNOA 2D y teselas 3D PNOA, cuando se visualiza el mapa, entonces las atribuciones de ambas fuentes están disponibles mediante el control nativo de atribución de MapLibre, con enlaces a la procedencia correspondiente. No se duplica la atribución en un panel propio.

### 6. Estados y carga

Dado que cambia el modo o se produce una carga/error, cuando el visor actualiza su estado, entonces la región `role="status"` y `aria-live="polite"` anuncia el mensaje sin introducir un bloque visual permanente.

### 7. Comportamiento cartográfico conservado

Dado que se alterna entre 2D y 3D, cuando se activa cualquiera de los modos, entonces se mantienen el WMS PNOA 2D, la carga bajo demanda de las teselas 3D, las transiciones de cámara y el stack MapLibre + deck.gl.

## Diseño responsive y posicionamiento

- Control flotante en la esquina superior izquierda del área de mapa.
- Contenedor de ancho intrínseco, sin ancho ni alto fijo.
- El control puede compartir barra con las herramientas principales del visor según `visor-toolbar`; en ese caso conserva su grupo accesible y su estado `aria-pressed`, y las herramientas se ocultan por vista.
- Separación respecto al borde mediante `max()` y `env(safe-area-inset-*)`.
- Navegación MapLibre arriba a la derecha; atribución y escala en posiciones nativas de MapLibre.
- No añadir paneles, overlays opacos de gran tamaño ni texto explicativo permanente.
- Validar al menos 320 × 568, 375 × 667, 768 × 1024 y escritorio.
- Confirmar que no existe scroll horizontal y que los controles mantienen dimensiones táctiles.

## Investigación y decisiones del repositorio

- `docs/design/geospatial-viewer-design.md`: establece diseño mobile-first, priorizar el mapa, evitar paneles permanentes que lo oculten, controles táctiles de referencia de 44 × 44 CSS px y adaptación al ancho disponible.
- `docs/adr/0002-maplibre-deckgl-como-motor-3d.md`: mantiene MapLibre GL JS + deck.gl como motor aceptado.
- `src/viewer.ts`: el mapa incorpora navegación y escala de MapLibre; el estilo del WMS PNOA declara atribución.
- `src/viewer-3d.ts`: carga teselas 3D PNOA bajo demanda; su atribución debe seguir visible.
- La atribución nativa se configura explícitamente con `AttributionControl` y `customAttribution` para incluir el origen 3D.

## Cambios técnicos

- `src/viewer.ts`: sustituir el panel por `.viewer-tools`; ocultar visualmente pero mantener accesible la región de estado; configurar un único `AttributionControl` nativo con atribución adicional de teselas 3D.
- `src/style.css`: eliminar estilos del panel, textos y créditos; definir el control flotante mínimo, foco visible, dimensiones táctiles y posicionamiento responsive con áreas seguras.
- `src/viewer.test.ts`: verificar los dos botones, estado accesible, ausencia del panel y ausencia de contenidos redundantes.
- `feature_list.json` y `PROGRESS.md`: reflejar el alcance revisado y el estado real de validación.

## Verificación

Automatizada:
- `npm run check`
- `npm run build`
- `./init.sh`
- Test DOM: dos botones, grupo etiquetado, estado inicial, región viva y ausencia del panel, ayuda y créditos propios.

Manual:
- 320, 375, 768 px y escritorio.
- Comprobar control arriba a la izquierda, navegación arriba a la derecha y atribución nativa.
- Comprobar que atribuciones PNOA 2D y teselas 3D aparecen una sola vez y sus enlaces funcionan.
- Teclado: foco visible y activación de ambos botones.
- Comprobar 2D → 3D → 2D, carga diferida y mensajes de error.
- Confirmar ausencia de scroll horizontal y solapamiento con escala, atribución y controles de cámara.

## No aceptación

No se marcará como `passing` hasta que CI supere todos los gates y se aporte evidencia de inspección visual responsive y de atribuciones 2D/3D. No se modifica ningún ADR.
