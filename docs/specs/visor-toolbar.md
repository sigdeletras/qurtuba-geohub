# Especificación: botonera contextual de herramientas 2D/3D del visor

## Feature de origen

- id: `visor-toolbar`
- Issue: [#51 — Rediseñar la botonera contextual de herramientas 2D/3D](https://github.com/sigdeletras/qurtuba-geohub/issues/51)
- area: `gemelo-digital`
- depends_on: [`visor-selector-2d-3d`, `visor-mediciones-2d`, `visor-mediciones-3d-pnoa`]
- status: `not_started`
- nivel: L1
- estado de especificación: aprobada por el mantenedor el 2026-12-08
- skill: `feature-spec`

Las dependencias tienen código integrado, pero sus estados formales son `in_progress`, `in_progress` y `passing`. Esta feature reutiliza su implementación sin asumir que estén aceptadas; la aprobación del alcance debe confirmar esta situación.

## Nota de vigencia

Los iconos de la botonera y de sus paneles se definen en el catálogo [`src/viewer-icons.ts`](../../src/viewer-icons.ts), según la [especificación de normalización de iconos](iconografia-visor.md) (#304).

## Objetivo

Reunir el selector 2D/3D y las herramientas principales del visor en una única botonera horizontal flotante sobre el mapa. En 2D se activan directamente coordenadas, distancia, longitud y área; en 3D se activa directamente la consulta de coordenadas PNOA. Las acciones auxiliares y los resultados se mantienen en un panel contextual.

La botonera declara explícitamente qué herramientas están disponibles en cada vista. La disponibilidad no se infiere por la existencia de un módulo o de un botón deshabilitado.

## No objetivos

- Nuevas operaciones de medición 3D: distancia espacial, desnivel, perfil, superficie, pendiente, altura o volumen.
- Cambiar algoritmos, proyección, CRS, unidades, precisión o resultados 2D.
- Cambiar el contrato de picking de PNOA 3D Tiles ni interpretar Z como cota o altitud.
- Añadir fuentes, servicios, backend, persistencia, dependencias o motores.
- Rediseñar la cabecera global, la navegación del sitio o la identidad visual.
- Modificar ADR, exportar geometrías o conservar mediciones entre recargas.

## Job story

Cuando utilizo el visor,

quiero cambiar entre 2D y 3D y activar las herramientas disponibles desde una sola botonera compacta,

para no perder superficie de mapa ni mezclar operaciones de vistas distintas.

## Usuarios y permisos

- Visitante público: usa todas las herramientas disponibles en la vista activa sin autenticación.
- Mantenedor: revisa comportamiento y evidencia; no hay controles de administración en esta interfaz.

## Escenarios de aceptación

### 1. Botonera única en 2D

Dado que se carga el visor en vista 2D,

cuando aparece la interfaz,

entonces el selector 2D/3D y las herramientas coordenadas, distancia, longitud y área forman una botonera horizontal coherente, sin el botón intermedio «Medir».

### 2. Activación directa y exclusiva

Dado que la vista activa es 2D,

cuando se pulsa una herramienta principal,

entonces se activa directamente, se refleja con `aria-pressed` y solo queda una herramienta principal activa.

### 3. Acciones y resultados contextuales

Dado que hay una herramienta 2D activa o un resultado disponible,

cuando se muestra el panel contextual,

entonces aparecen las acciones aplicables (terminar, deshacer, cancelar, limpiar, copiar) y el resultado textual anunciado, sin un panel permanente que tape el mapa.

### 4. Copia tras finalizar

Dado que se consulta una coordenada,

cuando la herramienta se reinicia tras el clic,

entonces el resultado y la acción «Copiar» siguen disponibles hasta pulsar «Limpiar».

### 5. Vista 3D y capacidades

Dado que se activa la vista 3D,

cuando se actualiza la botonera,

entonces se ocultan las herramientas 2D, se muestra únicamente la consulta de coordenadas PNOA y no aparece ninguna medición 3D no implementada.

### 6. Consulta PNOA 3D

Dado que la vista 3D está activa,

cuando se pulsa «Consultar» y se hace clic en la geometría,

entonces se muestran longitud, latitud y, si existe, el valor Z bruto devuelto por PNOA, con lectura y copia accesibles, sin atribuir unidad, datum o altitud.

### 7. Cambio de vista sin estados ocultos

Dado que hay un dibujo 2D en curso,

cuando se cambia a 3D,

entonces se cancela el dibujo, se cierra el panel contextual y no queda ningún manejador 2D capturando eventos invisiblemente.

### 8. Responsive y controles del mapa

Dado que se usa el visor en 320, 375, 768 px o escritorio,

cuando se adapta la botonera,

entonces no hay desbordamiento horizontal ni solapamiento con navegación, escala o atribución de MapLibre, y los objetivos táctiles conservan al menos 44 × 44 CSS px.

### 9. Teclado y tecnologías de asistencia

Dado que se navega con teclado o lector de pantalla,

cuando se recorren los controles,

entonces los grupos tienen nombre accesible, el estado activo se anuncia, el foco es visible, Escape cierra el panel contextual y los resultados se anuncian de forma educada.

### 10. Conservación funcional

Dado que se usan las herramientas existentes,

cuando se ejecutan sus operaciones,

entonces los cálculos y resultados 2D y el parsing/formato de PNOA 3D no cambian.

## Investigación del repositorio

### Archivos inspeccionados

- `src/viewer.ts` — composición actual de `.viewer-tools`, selector, widget de medición y widget PNOA; coordinación de `setView`.
- `src/viewer-measurements-2d.ts` — modos, acciones, estado de dibujo y acoplamiento a los toggles/paneles.
- `src/viewer-3d.ts` — capa PNOA, picking y control de consulta.
- `src/style.css` — posicionamiento absoluto y estilos duplicados entre medición y PNOA.
- `src/viewer.test.ts`, `src/viewer-3d.test.ts`, `src/viewer-measurements-2d.test.ts`.
- `docs/specs/visor-selector-2d-3d.md`, `docs/specs/visor-mediciones-2d.md`, `docs/specs/visor-mediciones-3d-pnoa.md`.
- `docs/design/geospatial-viewer-design.md`, `DESIGN.md`, `docs/development/change-planning.md`, `AGENTS.md`, `feature_list.json`, `PROGRESS.md`.
- `package.json`, `init.sh`, `.pre-commit-config.yaml`.

### Patrones existentes que se mantienen

- HTML nativo y TypeScript sin framework; MapLibre GL JS + deck.gl según ADR 0002.
- Botones con nombre accesible, `aria-pressed`, foco visible y objetivos de 44 × 44 CSS px.
- Controles flotantes con áreas seguras y mapa como superficie principal.
- Carga 3D bajo demanda y estado accesible `role="status"`/`aria-live="polite"`.
- Pruebas Vitest con jsdom; cálculos 2D cubiertos por tests unitarios.
- Gates `npm run check`, `npm run build`, `./init.sh`, pre-commit y CI.

### Huecos y restricciones

- No existe un registro explícito de herramientas por vista; la disponibilidad está implícita en el DOM y en `setView`.
- Los tests actuales validan los toggles y paneles que se van a sustituir.
- No hay un comando E2E persistente; las comprobaciones de navegador se han hecho con ejecuciones temporales de Chromium y revisión manual.
- `visor-mediciones-3d-pnoa` está `passing`; tocar su presentación exige actualizar su evidencia y revalidar.
- Las dependencias no están `accepted`, aunque su implementación esté integrada.

## Enfoque técnico

### Modelo explícito de herramientas

Definir en `src/viewer.ts` una constante pequeña y tipada con las herramientas disponibles por vista: `coordinate`, `distance`, `line` y `polygon` en 2D; `pnoa-coordinate` en 3D. Cada entrada declara identificador, vista, etiqueta visible y nombre accesible. Solo se incluyen capacidades `available`; las operaciones 3D no implementadas no se registran. No se crea un framework de componentes ni una capa de abstracción mayor.

### Estructura DOM propuesta

```html
<div class="viewer-toolbar" role="group" aria-label="Herramientas del visor">
  <div class="view-switch" role="group" aria-label="Modo de visualización">…</div>
  <div id="measurement-tools-2d" role="group" aria-label="Medición 2D">…4 botones…</div>
  <div id="pnoa-coordinate-tools-3d" role="group" aria-label="Consulta PNOA 3D" hidden>…1 botón…</div>
</div>
<div class="viewer-tool-context">
  <div id="measurement-context" hidden>acciones 2D + resultado</div>
  <div id="pnoa-coordinate-context" hidden>acciones 3D + resultado</div>
</div>
```

- La botonera y el panel contextual comparten posición superior izquierda, áreas seguras y ancho máximo.
- Se eliminan `#measurement-toggle`, `#measurement-panel`, `#pnoa-coordinate-toggle` y `#pnoa-coordinate-panel` como controles de divulgación.
- Se conservan los identificadores de acciones y resultados (`data-measure-action`, `#measurement-result`, `data-pnoa-action`, `#pnoa-coordinate-result`).
- El botón 3D «Consultar» usa `aria-expanded` y `aria-controls` porque abre un panel; los modos 2D usan `aria-pressed`.

### Estado e interacción

- `activeView`: `2d` o `3d`; `activeTool`: una herramienta 2D, `pnoa-coordinate` o `null`.
- Cambiar de herramienta cancela el dibujo en curso y reinicia la geometría temporal.
- Pulsar de nuevo la herramienta 2D activa la cancela.
- El panel 2D se muestra si hay herramienta activa, mediciones completadas o última coordenada; así «Copiar» y «Limpiar» siguen accesibles tras finalizar.
- El panel 3D se abre con «Consultar». Si el picking devuelve un resultado con el panel cerrado, se conserva y se muestra al abrirlo; no se abre automáticamente.
- Al cambiar a 3D se cancela el dibujo 2D, se cierra su panel y se ocultan sus herramientas. Las mediciones 2D completadas se conservan; al volver a 2D, el panel se reabre si existen resultados para poder limpiarlos.
- Al cambiar a 2D se limpia el estado de consulta 3D, como en la implementación actual.
- Enter, Escape y Backspace mantienen su comportamiento en 2D. Escape cierra el panel 3D y devuelve el foco a «Consultar».

### Presentación y responsive

- Escritorio y tablet: botonera en una fila con etiquetas completas o abreviadas.
- 375 px: una fila si el contenido cabe; etiquetas cortas o icono + texto.
- 320 px: permitir que la botonera fluya a dos filas antes que solaparse con la navegación de MapLibre o reducir objetivos táctiles. En ese ancho pueden ocultarse las etiquetas visibles de las herramientas; el nombre accesible se conserva.
- El panel contextual queda debajo, con ancho `min(292px, calc(100vw - 1.5rem))` y sin tapar controles esenciales.
- Los iconos siempre van acompañados de nombre accesible; `title` es un complemento, nunca el único identificador.
- No se introducen tokens visuales nuevos: se reutilizan los existentes en `src/style.css`.

### Accesibilidad

- Grupos con `role="group"` y `aria-label`; no se usa `role="toolbar"` sin navegación por flechas.
- `aria-pressed` en modos 2D y `aria-expanded`/`aria-controls` en el panel 3D.
- Resultado en `role="status"` y `aria-live="polite"`, visible cuando se produce el mensaje.
- Foco visible; Escape cierra y devuelve el foco al control que abrió el panel; no se mueve el foco tras finalizar o limpiar.
- Objetivos táctiles de referencia ≥44 × 44 CSS px.

## Archivos esperados

- `src/viewer.ts` — modificar; nueva estructura de botonera, configuración de herramientas y coordinación de vistas.
- `src/style.css` — modificar; barra flex, panel contextual compartido, responsive y foco.
- `src/viewer-measurements-2d.ts` — modificar solo el acoplamiento de interfaz; cálculos y estado se conservan.
- `src/viewer-3d.ts` — modificar solo el acoplamiento de interfaz; picking, parsing y formato se conservan.
- `src/viewer.test.ts` y `src/viewer-3d.test.ts` — actualizar la estructura DOM y el contrato de «Consultar».
- `docs/specs/visor-mediciones-2d.md` y `docs/specs/visor-mediciones-3d-pnoa.md` — actualizar la descripción de interfaz tras implementar.
- `feature_list.json`, `PROGRESS.md` y, si procede, `DESIGN.md` — estado, evidencia y descripción del visor.

## Impacto en el diseño visual

- UI involucrada: sí.
- Fuente de diseño: `DESIGN.md` y `docs/design/geospatial-viewer-design.md`.
- Estados afectados: 2D inactivo, herramienta activa, dibujando, resultado, error; 3D cerrado, abierto, resultado y sin intersección; responsive de 320 a escritorio.
- No se requiere un artefacto de diseño nuevo ni una identidad visual definitiva.

## Impacto en documentación durable

- `ARCHITECTURE.md`: no existe; no necesario.
- `CONSTRAINTS.md`: no existe; no necesario.
- `AGENTS.md`: no necesario; no cambian reglas de trabajo ni comandos.
- Otras: especificaciones de medición 2D/3D, `feature_list.json` y `PROGRESS.md`.

## Plan de implementación

1. Registrar la feature y aprobar esta especificación.
2. Crear rama e implementar la estructura de botonera y la configuración explícita de herramientas.
3. Refactorizar el acoplamiento de interfaz de medición 2D y consulta 3D sin tocar cálculos ni picking.
4. Aplicar estilos compartidos, responsive y accesibilidad.
5. Actualizar tests focalizados y ejecutar los gates.
6. Comprobar manualmente en navegador y registrar evidencias.
7. Actualizar especificaciones relacionadas, backlog y progreso; preparar PR.

## Tareas de implementación

- [x] Añadir `visor-toolbar` a `feature_list.json` y revisar esta especificación.
- [x] Crear la estructura DOM de botonera y panel contextual.
- [x] Definir la configuración explícita de herramientas por vista.
- [x] Refactorizar `createMeasurementTools` para activar modos directamente.
- [x] Refactorizar `createPnoa3DCoordinateTools` para integrar «Consultar» en la botonera.
- [x] Actualizar `setView` para mostrar/ocultar grupos y cancelar estados incompatibles.
- [x] Sustituir estilos duplicados por estilos compartidos y resolver responsive.
- [x] Actualizar tests DOM y de estructura.
- [x] Verificar teclado, foco, anuncios y objetivos táctiles.
- [x] Ejecutar gates y prueba manual responsive.
- [x] Actualizar documentación y evidencias.

## Plan de verificación

Automatizada:

- `npm run check`
- `npm run build`
- `./init.sh`
- Tests DOM: botonera única, cuatro herramientas 2D, una herramienta 3D, grupos ocultos según vista, ausencia de «Medir», panel contextual y región de resultado.
- Tests existentes de cálculos 2D y de parsing/formato PNOA deben seguir pasando sin cambios.

Manual:

- 320, 375, 768 px y escritorio; sin scroll horizontal ni solapamiento con navegación, escala o atribución.
- Activar cada herramienta 2D, finalizar, deshacer, cancelar, limpiar y copiar.
- Cambiar 2D → 3D → 2D con dibujo en curso y con mediciones completadas.
- Consultar PNOA 3D, comprobar resultado, ausencia de intersección, copia y limpieza.
- Teclado: tabulación, Enter, Escape, Backspace y foco visible.
- Comprobar que no aparecen herramientas 3D no implementadas.

No existe un comando E2E persistente. Si la comprobación manual no cubre el flujo completo, se puede usar una ejecución temporal de Chromium como en features anteriores, sin incorporar infraestructura E2E permanente.

## Evidencia a registrar

- Resultado de `npm run check`, `npm run build` y `./init.sh`, con número de tests.
- Enlaces a las ejecuciones de CI de la rama y de la PR.
- Resultado de la comprobación manual responsive y de accesibilidad.
- Confirmación de que los cálculos 2D y el contrato PNOA no cambian.
- Estado y notas en `feature_list.json` y `PROGRESS.md`.

## Riesgos y decisiones abiertas

- **Dependencias no aceptadas:** el código está integrado, pero el backlog no las marca `accepted`. La aprobación debe confirmar que se construye sobre ellas.
- **Feature 3D `passing`:** el rediseño de su control exige revalidar y actualizar su evidencia.
- **320 px:** la fila única puede no caber junto a la navegación de MapLibre; se acepta un salto de línea controlado.
- **Persistencia de mediciones 2D al cambiar de vista:** se conservan los resultados completados para poder limpiarlos; si el mantenedor prefiere borrarlos, debe indicarse antes de implementar.
- **Acoplamiento de tests:** los tests actuales dependen de los toggles; hay que actualizarlos en la misma PR.
- **Estilos duplicados:** la unificación de medición y PNOA puede ampliar el diff; se limita a clases compartidas, sin rediseñar otros componentes.

## Checklist del validador

- [ ] La implementación se mantiene dentro del alcance de esta feature.
- [ ] Los escenarios de aceptación se cumplen.
- [ ] La evidencia de verificación está registrada.
- [ ] No se han añadido mediciones 3D ni cambiado cálculos o contratos.
- [ ] `feature_list.json` y `PROGRESS.md` reflejan el estado real.
- [ ] Los gates de calidad se ejecutaron y pasaron.
- [ ] No se ha añadido comportamiento no relacionado.
