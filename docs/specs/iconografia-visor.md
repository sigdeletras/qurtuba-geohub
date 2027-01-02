# Especificación: normalizar la iconografía SVG de los controles del visor

## Feature de origen

- id: `iconografia-visor`
- Issue: [#304](https://github.com/sigdeletras/qurtuba-geohub/issues/304)
- area: `visor`
- depends_on: [`visor-toolbar`, `separacion-tres-aplicaciones`]
- status: `accepted`
- nivel: L1, confirmado por el mantenedor el 2027-01-01 (sin cambios de lógica, datos, dependencias ni arquitectura)
- estado de especificación: aprobada por el mantenedor el 2027-01-01
- skill: `feature-spec`

**Orden de integración.** Se puede implementar en paralelo con `gemelo-dashboard` (#268), pero su PR se integra después de que #268 quede reparada, revalidada y `accepted`. No se implementa a la vez que #269 ni #317, que tocan los mismos módulos.

## Objetivo

Reunir los iconos SVG de interfaz del visor en un catálogo semántico pequeño, `src/viewer-icons.ts`, sin definiciones repetidas y con una geometría común. Los controles conservan su función, su nombre accesible y su posición.

## Alcance por aplicación

Los módulos que pintan los controles son comunes a las tres aplicaciones. Por eso:

- **Explorador** (`visor.html`): objeto principal de la feature.
- **Gemelo urbano** (`gemelo.html`): hereda los iconos comunes (decisión del mantenedor, 2027-01-01). No cambian su composición, su CSS propio ni el icono «Herramientas» de `viewer-gemelo-dashboard.ts`.
- **Vista aérea 3D** (`vista-aerea-3d.html`): hereda los iconos comunes por la misma razón técnica.

## No objetivos

- Añadir, quitar o reordenar controles, o cambiar su disponibilidad, etiquetas o textos.
- Rediseñar la botonera, los menús o los paneles.
- Crear un registro de acciones o duplicar `viewer-capabilities.ts`.
- Cambiar la simbología cartográfica, las leyendas o los iconos editoriales (`app.ts`, `catalogo.ts`, `como-se-construye.ts`).
- Añadir dependencias, sprites, fuentes de iconos o SVG de terceros.

**Parada:** si hace falta cambiar lógica de interacción, gestión del foco, un ADR o una dependencia, detenerse y consultar.

## Job story

Cuando uso los controles del mapa, quiero que cada icono signifique siempre lo mismo y se distinga de los demás, para encontrar la acción sin probar botones.

Visitante anónimo, sin cuentas ni permisos.

## Inventario

Estado en `206660f`.

| Concepto | Identificador propuesto | Definición actual |
|---|---|---|
| Buscar | `search` | `viewer-chrome.ts` (`SEARCH_ICON` y otro SVG en línea), `viewer-catalog-table.ts` (`ICONO_LUPA`, trazado distinto) |
| Vista 2D / 3D | `view-2d`, `view-3d` | `viewer-chrome.ts` (`VIEW_ICONS`) |
| Mapa base | `base-map` | `viewer-basemaps.ts` |
| Catálogo de datos | `data-catalog` | `viewer-catalog-panels.ts` |
| Recursos cargados | `map-layers` | `viewer-catalog-panels.ts` |
| Menú Mediciones | `measure` | `viewer-chrome.ts` (`MEASURE_ICON`, también usado en Consulta) |
| Coordenada, distancia, longitud, área | `measure-coordinate`, `measure-distance`, `measure-length`, `measure-area` | `viewer-chrome.ts` (`TOOL_ICONS`) |
| Consulta de coordenadas 3D | `query-coordinate-3d` | `viewer-chrome.ts`; mismo dibujo que la vista 3D |
| Terminar, deshacer, cancelar | `finish`, `undo`, `cancel` | `viewer-chrome.ts` (`ACTION_ICONS`) |
| Limpiar medición o quitar recurso | `remove` | `ACTION_ICONS.clear` e `ICONO_QUITAR`; mismo dibujo |
| Copiar | `copy` | `ACTION_ICONS.copy` y `COPY_ICON` (`viewer-search.ts`); mismo dibujo |
| Cerrar | `close` | `panel-close.ts`, `viewer-lod1-chrome.ts` y `viewer-catalog-table.ts`; mismo dibujo. Además, el carácter «×» en tres botones del buscador |
| Enviar o compartir | `share` | `viewer-share-panel.ts` |
| Ficha de la aplicación | `app-sheet` | `viewer-chrome.ts` (`SHEET_ICON`) |
| Sede del Catastro | `cadastre` | `viewer-search.ts` |
| Centrar en el ámbito | `center-scope` | `viewer-lod1-chrome.ts` |
| Reordenar, información, tabla | `reorder`, `info`, `attribute-table` | `viewer-catalog-panels.ts` |
| Ampliar la tabla | `expand` | `viewer-catalog-table.ts` |
| Filtrar por zona, vértice en el centro (añadidos con `gemelo-filtros`, #269) | `draw-zone`, `add-center-vertex` | `viewer-zone-draw.ts` |

Sin uso aparente: `LAYERS_ICON` no se importa en `src/`, y `TOOL_ICONS["seleccionar-edificio"]` no llega a pintarse, porque los menús solo muestran herramientas de Mediciones. Confirmarlo y no migrarlos.

## Diseño

### 1. Catálogo

`src/viewer-icons.ts` no importa otros módulos del visor y exporta:

- `IconoId`, unión de los identificadores en kebab-case;
- `icono(id, clase?)`, que devuelve el SVG como texto; la clase por defecto es `tool-icon`.

Un identificador inexistente falla en la comprobación de tipos. La correspondencia entre herramienta e icono queda en `viewer-chrome.ts` y las capacidades siguen en `viewer-capabilities.ts`.

### 2. Convención SVG

- `viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, trazo de 2 y extremos y uniones redondeados.
- `aria-hidden="true"` y `focusable="false"` siempre. El nombre accesible lo aporta el botón.
- El tamaño lo fija la clase CSS: 18 px en barra y paneles, 16 px en filas del catálogo y tabla, y 20 px en «Centrar». No se usan atributos `width` ni `height`.
- Se retira de `style.css` el trazo de 1,8 de los iconos del buscador, que hoy se impone al atributo.

### 3. Cambios de dibujo

Solo estos. El resto conserva su trazado.

| Control | Cambio | Motivo |
|---|---|---|
| Consulta de coordenadas 3D | Punto de mira sobre una superficie en perspectiva | Hoy repite el cubo de «Vista 3D» |
| Menú Consulta | Usa `query-coordinate-3d` en lugar de la regla | Hoy repite el icono de Mediciones |
| Lupa de la tabla | Adopta `search` | Un dibujo por concepto |
| «×» del buscador y del resultado | Adoptan `close` | Un dibujo por concepto |

Capas y mapa base ya tienen dibujos distintos (planos apilados y mapa plegado). Se comprueban a 16, 18 y 24 px y solo se retocan si se confunden. Cualquier otro cambio de dibujo requiere aprobación.

### 4. Excepciones documentadas

Quedan fuera del catálogo, con un comentario breve en el código cuando no sea evidente:

- el icono «Herramientas» del Gemelo urbano, propio de su composición;
- `dibujoForma` y las muestras de simbología, que son leyenda cartográfica (`viewBox` de 16);
- el «?» de la ayuda del buscador y el «⌖» de sus sugerencias, que son texto (el segundo, confirmado por el mantenedor el 2027-01-01);
- los controles nativos de MapLibre.

## Criterios de aceptación

1. `src/viewer-icons.ts` contiene los iconos del inventario, con identificadores que nombran el concepto y no la forma.
2. Fuera del catálogo no quedan SVG de interfaz en los módulos del visor, salvo las excepciones del apartado 4. Un test lo comprueba.
3. No hay dos identificadores con el mismo trazado. Un test lo comprueba.
4. Todos los SVG del catálogo cumplen la convención del apartado 2. Un test lo comprueba.
5. «Vista 3D» y «Consulta», y «Mediciones» y «Consulta», tienen dibujos distintos.
6. Los `id`, `data-*`, `aria-*`, `title` y textos de los controles no cambian. En el snapshot del Gemelo solo varía el contenido o los atributos de elementos `<svg>` y los «×» sustituidos.
7. Se conservan los estados activo, expandido y deshabilitado, el foco visible y su retorno al cerrar paneles.
8. Los objetivos táctiles miden al menos 44 × 44 px donde hoy ya los miden. En las filas del catálogo y la tabla, eso ocurre con puntero táctil o hasta 768 px de ancho; con ratón se mantiene la densidad de 28 px ya decidida.
9. Sin desbordamientos ni solapamientos a 320, 375, 768 y 1280 px en las tres aplicaciones, ni en el Explorador con zoom al 200 %.
10. Los iconos se distinguen en la interfaz sobre PNOA, OpenStreetMap, Mapa Base IGN/CNIG y LOD1.
11. `package.json` y `package-lock.json` no cambian.
12. `npm run check`, `npm run build` y `./init.sh` en verde.

### Escenarios

- **Dado** el Explorador a 1280 px, **cuando** se recorre la botonera con el teclado, **entonces** el orden, los nombres y el foco visible son los de antes.
- **Dada** la Vista aérea 3D, **cuando** se abre Consulta, **entonces** su icono no coincide con el de Mediciones ni con el de Vista 3D.
- **Dado** un panel abierto, **cuando** se cierra con su botón, **entonces** se cierra y el foco vuelve al control que lo abrió.
- **Dado** un botón de copiar del buscador, **cuando** se pulsa y cambia su estado, **entonces** el icono y el aviso se muestran como antes.

## Cambios previstos en archivos

- `src/viewer-icons.ts` y `src/viewer-icons.test.ts`: nuevos.
- `src/viewer-chrome.ts`, `src/viewer-lod1-chrome.ts`, `src/viewer-basemaps.ts`, `src/viewer-catalog-panels.ts`, `src/viewer-catalog-table.ts`, `src/viewer-search.ts`, `src/viewer-share-panel.ts`, `src/panel-close.ts`: usan el catálogo.
- `src/viewer.ts`: solo las importaciones y las llamadas a los iconos de acciones y de ficha.
- `src/viewer-gemelo-dashboard.ts`: solo si cambia el origen de `SVG_ATTRS`. Para no chocar con la reparación de #268, conviene mantener esa exportación.
- `src/style.css`: tamaños y trazo de las clases de icono.
- `src/__snapshots__/viewer-gemelo-dashboard.test.ts.snap`: se regenera y se revisa según el criterio 6.

`viewer-catalog-table.ts` no figura en la lista orientativa del Issue. Se incluye porque repite los iconos de cierre y búsqueda.

## Impacto visual

Hay interfaz, según `DESIGN.md`: se usan los tokens actuales, sin colores nuevos. El mantenedor aprobó el icono nuevo de Consulta el 2027-01-01, en la PR #328.

## Documentación duradera

- `docs/design/sistema-interaccion-iconografia.md`: registrar la convención adoptada, el módulo TypeScript como formato elegido y las excepciones.
- `docs/specs/visor-toolbar.md`: nota de vigencia con el enlace al catálogo.
- `DESIGN.md`, `CONTEXT.md`, `AGENTS.md` y ADR: no necesario; no cambian tokens, vocabulario, procedimiento ni arquitectura.
- `PROGRESS.md` y `feature_list.json`: estado y evidencias.

## Tareas de implementación

- [x] 1. Ejecutar `./init.sh` y guardar capturas de partida de las tres aplicaciones.
- [x] 2. Crear el catálogo y sus tests (criterios 1, 3 y 4).
- [x] 3. Migrar los controles **sin cambiar ningún dibujo**, en un commit propio (criterios 2 y 6).
- [x] 4. Aplicar los cambios de dibujo y de trazo, en otro commit (criterio 5).
- [x] 5. Comprobar en navegador (criterios 7 a 10).
- [x] 6. Actualizar la documentación y abrir la PR en borrador.
- [x] 7. Integrar la PR. Se hizo el 2027-01-01 (PR #328), antes de que #268 quedase `accepted`; su revalidación incluirá los iconos nuevos.

## Verificación

- Vitest: `viewer-icons.test.ts` y los tests existentes de los módulos afectados. Solo cambian las expectativas sobre marcado SVG.
- No hay suite E2E en el repositorio. Se usa Chromium con `npm run preview` en las tres aplicaciones y a los cuatro anchos, revisando la consola y el recorrido con teclado.
- Validación independiente: no obligatoria por ser L1. Se recomienda una revisión de la PR centrada en el criterio 6.
- Pendiente del mantenedor: revisión visual, lector de pantalla y móvil real.

## Evidencias

Salida de los comandos, nombres de los tests por criterio, capturas de antes y después a 375 y 1280 px, y diferencia del snapshot del Gemelo.

## Riesgos

- **Conflicto con #268 (medio).** La interfaz del Gemelo cambia mientras se repara. Se mitiga con el orden de integración y sin tocar `viewer-gemelo-dashboard.ts`.
- **Cambio de grosor en el buscador (bajo).** El trazo pasa de 1,8 a 2. Se revisa en las capturas.
- **Icono de Consulta poco claro (medio).** La etiqueta visible y el nombre accesible se mantienen; el mantenedor aprueba el dibujo en la PR.
