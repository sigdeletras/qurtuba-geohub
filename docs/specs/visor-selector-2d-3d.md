# Especificación: selector compacto de vista 2D/3D del visor

## Feature de origen

- `id`: `visor-selector-2d-3d`
- `area`: `gemelo-digital`
- `depends_on`: `bootstrap-tecnico`
- `status`: `not_started`
- `source`: `feature_list.json`
- Issue de origen: [#29 — Compactar el selector 2D/3D de la tarjeta del visor](https://github.com/sigdeletras/qurtuba-geohub/issues/29)

## Objetivo

Reducir el peso visual y la ocupación vertical del selector de vista 2D/3D en la tarjeta «Explora la ciudad». El selector pasará de ocupar una fila completa a integrarse, en la misma cabecera, junto al título de la tarjeta. El control conservará una apariencia segmentada y compacta, con identificación inequívoca del modo activo.

La mejora es exclusivamente de presentación e interacción del control. Debe conservar sin cambios las fuentes cartográficas, el comportamiento de cámara, la carga diferida de deck.gl y los estados de carga y error existentes.

## Fuera de alcance

- Añadir capas, fuentes de datos, herramientas SIG o capacidades de consulta.
- Cambiar MapLibre GL JS, deck.gl, sus versiones o su configuración.
- Alterar la cámara, el zoom, el pitch, el bearing o la navegación al cambiar de modo.
- Cambiar la estrategia de carga bajo demanda de la vista 3D.
- Rediseñar el panel completo, la cabecera global, los controles de navegación o las atribuciones.
- Definir una identidad visual definitiva, nuevos tokens globales o nuevas dependencias.
- Añadir una alternativa textual completa al contenido cartográfico: esta feature no incorpora ni modifica información geográfica. Se mantienen el nombre accesible del mapa, el estado textual del visor y las atribuciones actuales.

## Job Story

Cuando exploro Córdoba en el visor,
quiero cambiar entre 2D y 3D desde un control compacto situado junto al título,
para dedicar menos espacio de la tarjeta a los controles y más superficie visual al mapa, sin perder claridad sobre el modo activo.

## Usuarios y permisos

- Visitante público: puede seleccionar la vista 2D o 3D. No requiere autenticación ni introduce permisos o persistencia de preferencias.

## Escenarios de aceptación

### Escenario 1: cabecera compacta en escritorio

Dado que una persona abre el visor en una ventana de escritorio,
cuando se representa la tarjeta «Explora la ciudad»,
entonces el título y el selector 2D/3D aparecen en una misma fila si existe espacio suficiente, y el selector ocupa únicamente el ancho necesario para sus dos opciones.

### Escenario 2: adaptación a espacio reducido

Dado que la tarjeta se muestra en un viewport estrecho o con zoom de navegador,
cuando el título y el selector no caben juntos,
entonces la composición puede reorganizarse o permitir que el selector pase a la siguiente línea sin solapamientos, recortes ni desbordamiento horizontal.

### Escenario 3: selección accesible del modo

Dado que el visor está en 2D,
cuando la persona activa 3D,
entonces el botón 3D pasa a comunicar el estado seleccionado mediante `aria-pressed` y el tratamiento visual existente, el botón 2D deja de estar seleccionado y el foco de teclado sigue siendo visible.

### Escenario 4: comportamiento cartográfico conservado

Dado que el visor está en cualquiera de los dos modos,
cuando la persona cambia entre 2D y 3D,
entonces se mantienen el WMS PNOA en 2D, la carga bajo demanda de las teselas 3D PNOA y las transiciones de cámara actuales, sin inicializar el módulo 3D al cargar inicialmente el visor.

### Escenario 5: estado textual coherente

Dado que la persona cambia de modo o se produce una carga/error,
cuando el visor actualiza su estado,
entonces el texto existente comunica el modo, la carga o el error correspondiente mediante la región `role="status"` y `aria-live="polite"`.

## Investigación del repositorio

### Archivos inspeccionados

- `AGENTS.md` — reglas de trabajo, calidad, accesibilidad y diseño geoespacial.
- `feature_list.json` — backlog y estado de la feature de visor existente.
- `PROGRESS.md` — evidencias y situación verificable del visor.
- `DESIGN.md` — dirección visual provisional y composición del visor implementado.
- `docs/design/geospatial-viewer-design.md` — paneles compactos, progressive disclosure, responsive, objetivos táctiles y accesibilidad.
- `docs/specs/visor-navegacion-3d.md` — contrato funcional y técnico del visor existente.
- `docs/adr/0002-maplibre-deckgl-como-motor-3d.md` — motores aprobados.
- `src/viewer.ts` — estructura DOM del panel, botones, estado y lógica de cambio 2D/3D.
- `src/style.css` — estilos del panel y del selector, breakpoints y foco visible.
- `src/viewer.test.ts` — prueba DOM de controles accesibles y atribuciones.
- `src/viewer-3d.ts` — carga de teselas 3D y actualización del estado.
- `package.json` — comandos disponibles: `npm run check` y `npm run build`.

### Patrones existentes que deben conservarse

- Vite + TypeScript sin framework.
- Panel flotante compacto sobre un mapa a pantalla completa.
- Tokens CSS provisionales definidos en `:root`; no crear una paleta nueva.
- Botones nativos con `aria-pressed` dentro de un grupo etiquetado.
- Foco visible mediante `:focus-visible`.
- Estado dinámico anunciado mediante `role="status"` y `aria-live="polite"`.
- MapLibre GL JS + deck.gl según ADR 0002.
- Importación dinámica de `./viewer-3d` al activar 3D.

### Estado y límites observados

- El panel contiene actualmente eyebrow, `h1`, selector, estado, ayuda y atribuciones.
- `.view-switch` usa una cuadrícula de dos columnas y ocupa el ancho disponible; tiene margen superior propio.
- Los botones tienen actualmente `min-height: 40px`, por debajo de la referencia de 44 × 44 CSS px indicada en la guía.
- El test DOM comprueba el estado inicial de `aria-pressed`, la etiqueta del mapa, la atribución y el enlace de retorno.
- No se ha identificado un comando E2E persistente en los scripts de `package.json`; la verificación visual responsive se hará manualmente.
- La feature `visor-navegacion-3d` permanece `in_progress`. Esta mejora no cambia ni presupone su aceptación.

## Enfoque técnico

1. Agrupar el `h1` y el selector existente en un contenedor de cabecera propio, manteniendo el eyebrow encima y el estado, ayuda y créditos debajo.
2. Presentar ese contenedor con Flexbox o Grid, alineación vertical centrada, separación compacta y capacidad de adaptación cuando el ancho disponible no permita mantener ambos elementos en una fila.
3. Convertir `.view-switch` en un control segmentado de ancho intrínseco, conservando las dos columnas, el fondo neutro y el estado activo verde ya definidos.
4. Aumentar el área interactiva de cada botón hasta al menos 44 × 44 CSS px. No reducir el tamaño táctil para conseguir el aspecto compacto; la reducción debe proceder del ancho sobrante y del margen vertical.
5. Conservar los atributos `data-view`, `aria-pressed`, el nombre accesible del grupo, los listeners y la función `setView`.
6. Mantener el estado textual existente para vista 2D, carga 3D, carga correcta y errores. No añadir una segunda fuente de estado ni duplicar mensajes.
7. Actualizar el test DOM para verificar la nueva estructura y los atributos semánticos. La comprobación de dimensiones y composición responsive requiere inspección visual en navegador.

## Cambios esperados

- `src/viewer.ts` — modificar la estructura del panel para agrupar título y selector en la misma cabecera; conservar etiquetas, atributos y comportamiento.
- `src/style.css` — ajustar la distribución de cabecera y selector; garantizar tamaño táctil, foco, estado activo y adaptación al ancho disponible.
- `src/viewer.test.ts` — ampliar la prueba de estructura y accesibilidad del control.
- `feature_list.json` — mantener la feature y registrar evidencias solo después de implementar y verificar; no marcarla como `passing` en la fase de especificación.

## Impacto visual

- UI involucrada: sí.
- Fuente de diseño: `DESIGN.md` y `docs/design/geospatial-viewer-design.md`.
- Pantalla afectada: panel «Explora la ciudad» del visor `visor.html`.
- Estado inicial: 2D seleccionado.
- Estado alternativo: 3D seleccionado.
- Estados transitorios: carga 3D y error de carga, con los mensajes actuales.
- Responsive: escritorio, tablet y móvil; el encabezado debe compartir fila cuando quepa y reorganizarse sin desbordamiento cuando no.
- Accesibilidad: botones nativos, teclado, foco visible, `aria-pressed`, región de estado anunciada y objetivos táctiles de al menos 44 × 44 CSS px.
- Alternativa textual: los nombres 2D/3D y el estado textual describen el modo y la fuente activa; no se añade contenido geográfico nuevo que requiera una tabla alternativa.
- Nuevo artefacto visual: no necesario. La mejora se resuelve con los patrones y tokens existentes.

## Impacto en documentación duradera

- `ARCHITECTURE.md`: no necesario — no cambian límites, capas ni dependencias.
- `CONSTRAINTS.md`: no necesario — no se introduce una nueva regla transversal.
- `AGENTS.md`: no necesario — no cambian el flujo de agentes ni las reglas generales.
- `DESIGN.md`: no necesario — el ajuste es una variación menor del panel y no establece una dirección visual nueva.
- `docs/design/geospatial-viewer-design.md`: no necesario — la implementación aplica criterios ya documentados, sin modificar la guía.
- `docs/specs/visor-navegacion-3d.md`: no modificar — el comportamiento cartográfico del visor no cambia.

## Plan de implementación

1. Revisar la rama de trabajo y ejecutar `./init.sh` antes de modificar código, según `AGENTS.md`.
2. Modificar la estructura de cabecera en `renderViewerLayout`, sin tocar la lógica de inicialización del mapa ni `setView`.
3. Ajustar los estilos del encabezado y del selector con los tokens existentes; permitir wrapping en espacios estrechos.
4. Actualizar la prueba DOM para la estructura de cabecera, el grupo y los estados iniciales.
5. Ejecutar `npm run check`, `npm run build` y `./init.sh`.
6. Inspeccionar manualmente el visor en escritorio, tablet y móvil; comprobar teclado, foco, tamaño táctil, ausencia de solapamientos y cambios 2D/3D.
7. Registrar evidencias y preparar una PR que cierre o enlace el Issue #29, sin integrar cambios.

## Tareas de implementación

- [ ] Ejecutar `./init.sh` y confirmar que la base pasa antes de implementar.
- [ ] Agrupar título y selector en una cabecera flexible dentro del panel.
- [ ] Convertir el selector en un control segmentado compacto de ancho intrínseco.
- [ ] Garantizar botones de al menos 44 × 44 CSS px y mantener foco visible.
- [ ] Adaptar el layout a espacios estrechos sin solapamientos ni scroll horizontal.
- [ ] Ampliar `src/viewer.test.ts` para comprobar estructura y semántica del selector.
- [ ] Ejecutar los gates y el build estándar.
- [ ] Verificar visualmente los estados 2D, 3D, carga y error en móvil, tablet y escritorio.
- [ ] Actualizar evidencias de la feature y el registro de progreso al finalizar la implementación.

## Plan de verificación

### Automatizada

- `npm run check` — ESLint, Prettier, TypeScript y Vitest deben finalizar correctamente.
- `npm run build` — debe generar las entradas estáticas existentes sin errores.
- `./init.sh` — debe completar el gate estándar del repositorio.
- Test focalizado: el DOM contiene el título y el selector en el mismo contenedor de cabecera; los botones conservan `data-view`, `aria-pressed` y el grupo etiquetado.
- Test focalizado: el mapa conserva su etiqueta accesible y la región de estado permanece disponible.

### Manual

- Escritorio: título y selector alineados en una fila; control de ancho reducido; tarjeta sin aumento innecesario de altura.
- Tablet: comprobar que la cabecera conserva una distribución legible.
- Móvil (incluido 375 px): sin solapamientos ni desbordamiento horizontal; el selector puede pasar a otra línea si el espacio no es suficiente.
- Teclado: recorrer ambos botones, activar con Enter/Espacio y comprobar foco visible.
- Táctil: cada botón dispone de al menos 44 × 44 CSS px.
- Funcional: cambiar repetidamente 2D → 3D → 2D; comprobar que no se altera la carga diferida ni la cámara existente.
- Errores: comprobar que los mensajes de carga/error siguen visibles y no quedan ocultos por la cabecera.
- Movimiento reducido: no añadir animaciones nuevas; respetar la regla global existente.

No hay un runner E2E persistente configurado en `package.json`; no se prescribe incorporar uno para esta mejora acotada. La inspección visual manual cubre los criterios de composición responsive.

## Evidencias que se deben registrar

- Salida de `npm run check`, `npm run build` y `./init.sh`.
- Resultado del test focalizado de `src/viewer.test.ts`.
- Capturas o registro de inspección en escritorio, tablet y móvil.
- Comprobación manual de teclado, foco y dimensiones táctiles.
- Confirmación de que la carga 3D sigue siendo bajo demanda y el cambio de vista no altera la navegación.

## Lista de validación independiente

- [ ] El cambio se limita al selector y la cabecera de la tarjeta del visor.
- [ ] El título y el selector comparten fila cuando el espacio lo permite.
- [ ] El selector ocupa solo el ancho necesario para las dos opciones.
- [ ] Los botones tienen un área táctil de al menos 44 × 44 CSS px.
- [ ] El estado activo se comunica visualmente y mediante `aria-pressed`.
- [ ] La navegación por teclado y el foco visible funcionan.
- [ ] El texto de estado conserva su función y anuncia los cambios relevantes.
- [ ] El layout responde en móvil, tablet y escritorio sin desbordamientos.
- [ ] El comportamiento cartográfico y la carga 3D bajo demanda no cambian.
- [ ] No se añaden dependencias ni se modifican ADR.
- [ ] Los gates definidos en `AGENTS.md` pasan y existe evidencia de verificación.
- [ ] `feature_list.json` y `PROGRESS.md` reflejan el estado real, sin marcar aceptación prematuramente.
