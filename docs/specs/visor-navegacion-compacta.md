# Especificación: navegación compacta del visor

## Feature de origen

- id: `visor-navegacion-compacta`
- Issue: [#56 — Compactar la navegación y las herramientas del visor](https://github.com/sigdeletras/qurtuba-geohub/issues/56)
- area: `gemelo-digital`
- depends_on: [`aplicaciones-visor`]
- status: `not_started`
- nivel: L1
- estado de especificación: aprobada e integrada en `master` mediante la PR #57 (merge `f6f875c`)
- estado de implementación: `accepted`; PR #61 integrada en `master` (merge `a239c71`) y aceptada por el mantenedor el 2026-12-08
- skill: `feature-spec`

`aplicaciones-visor` está integrada en `master` (`50ea8eb`) y fue aceptada por el mantenedor el 2026-12-08. El mantenedor aprobó esta especificación mediante la PR #57 y autorizó la implementación.

> **Nota de vigencia (2026-12-15):** esta especificación queda parcialmente superada por `visor-unico-capacidades`. La franja horizontal de aplicaciones de la cabecera y la navegación con `aria-current` se retiran en favor de una cabecera con solo la marca, un menú desplegable Capas y una barra única con buscador, 2D/3D, mapa base, Mediciones, Capas y Ficha. Se conservan la barra única, los menús desplegables, el patrón disclosure, los objetivos táctiles, el foco visible y la región de estado accesible.

## Objetivo

Reducir la superficie de controles sobre el mapa y hacer que la navegación escale con nuevas aplicaciones y herramientas. La cabecera pasa a mostrar todas las aplicaciones disponibles en una franja horizontal, con la activa resaltada, y la barra flotante de aplicación se sustituye por una única barra de herramientas con selector 2D/3D, grupos desplegables y enlace a la ficha.

Se mantiene el shell estático compartido: no se duplica el visor, no se añade router y no cambia ningún cálculo geoespacial.

## No objetivos

- Implementar menús «Capas» o «Ayuda»: son ejemplos de la arquitectura y no tienen herramientas en esta entrega.
- Cambiar de aplicación sin recarga de página ni introducir un router.
- Panel inferior (bottom sheet) o rediseño del panel contextual.
- Modificar mediciones 2D, CRS, unidades, datum, picking PNOA o carga bajo demanda de módulos.
- Ámbitos por área o caja, buscador, catálogo, IoT o LOD1.
- Nuevas dependencias, backend, base de datos o servicios.

## Job story

Cuando entro al visor desde el móvil y quiero medir, quiero ver de un vistazo qué aplicaciones hay y elegir la herramienta con pocos toques, para no perder superficie de mapa ni abrir desplegables redundantes.

## Usuarios y permisos

- Visitante o ciudadanía: navega por las aplicaciones, abre sus herramientas y consulta la ficha. Sin autenticación ni permisos diferenciados.
- Mantenedor: declara aplicaciones, menús y herramientas en el registro; no necesita tocar la cabecera ni la botonera para añadir capacidades.

## Escenarios de aceptación

### 1. Cabecera en escritorio

Dado que se abre `visor.html?app=mediciones&view=2d`, cuando se carga el visor, entonces la cabecera muestra la marca, «Explorar», «Mediciones» y todas las aplicaciones disponibles en una sola fila, con «Mediciones» resaltada y `aria-current="page"`.

### 2. Cabecera con muchas aplicaciones

Dado que hay más aplicaciones de las que caben en el ancho disponible, cuando se carga o se redimensiona el visor, entonces la franja se desplaza horizontalmente en una sola fila, sin saltos de línea ni desbordamiento de página, y la aplicación activa queda visible.

### 3. Barra única de herramientas

Dado que se abre una aplicación disponible, cuando se carga el visor, entonces existe una sola barra flotante con el selector 2D/3D, los grupos de herramientas declarados y el botón de ficha; no existe la antigua barra «Aplicación · nombre · Ficha».

### 4. Explorar

Dado que se abre `visor.html`, cuando se carga el visor, entonces se muestra «Explorar» activo, el selector 2D/3D y ningún grupo de herramientas ni botón de ficha.

### 5. Menú «Mediciones» en 2D

Dado Mediciones en 2D, cuando se activa «Mediciones» en la barra, entonces se despliega un panel con coordenadas, distancia, longitud y área, y no aparece la consulta PNOA 3D.

### 6. Menú «Mediciones» en 3D

Dado Mediciones en 3D, cuando se activa «Mediciones», entonces el panel muestra la consulta PNOA 3D y no las herramientas planimétricas. Si se cambia de vista con el menú abierto, el panel se cierra y refleja la nueva vista.

### 7. Herramienta activa y panel contextual

Dado el menú abierto, cuando se elige una herramienta, entonces el menú se cierra, la herramienta queda con `aria-pressed="true"` y el panel contextual de resultados y acciones sigue visible mientras se dibuja.

### 8. Cierre y teclado

Dado un menú abierto, cuando se pulsa `Escape`, se hace clic fuera o se elige una herramienta, entonces el menú se cierra, `aria-expanded` vuelve a `false` y el foco regresa al botón del grupo cuando corresponda.

### 9. Ficha

Dado Mediciones activa, cuando se pulsa «Ficha» en la barra, entonces se abre `ficha.html?app=mediciones`. En Explorar el botón no existe.

### 10. URL no válida

Dado `visor.html?app=no-existe` o una vista no declarada, cuando se carga el visor, entonces se conserva el comportamiento actual: estado válido, mensaje anunciado y sin menús vacíos.

### 11. Responsive

Dados los anchos 320, 375, 768 y 1280 px, cuando se recorre el visor, entonces no hay desbordamiento horizontal de página, la cabecera y la barra ocupan una fila (la barra puede desplazarse), los objetivos táctiles miden al menos 44×44 px y los desplegables no tapan los controles de MapLibre.

### 12. Accesibilidad

Dado el recorrido con teclado y tecnologías de asistencia, cuando se navega por la cabecera y los menús, entonces la franja es un `nav` con enlaces y `aria-current`, los grupos usan el patrón disclosure (`aria-expanded`/`aria-controls`), los paneles no atrapan el foco, el estado se anuncia en la región `aria-live` existente y el foco es visible.

### 13. Sin regresiones funcionales

Dado cualquiera de los flujos anteriores, cuando se mide en 2D o se consulta PNOA en 3D, entonces los resultados, la copia, el deshacer, el limpiar y la conmutación 2D/3D se comportan como antes.

## Investigación del repositorio

### Archivos inspeccionados

- `src/apps.ts` — registro de herramientas y aplicaciones, `GrupoHerramienta`, validación y resolución de URL.
- `src/viewer.ts` — marcado del header y la botonera, `renderViewerNavigation`, `renderAppBar`, `renderToolGroups`, `setView`.
- `src/style.css` — estilos de `.viewer-header`, `.viewer-nav`, `.viewer-apps`, `.viewer-toolbar`, `.viewer-app-bar`, media queries.
- `src/viewer-measurements-2d.ts` — crea el grupo `#measurement-tools-2d`, enlaza clics al inicializarse y expone `setEnabled`.
- `src/viewer-3d.ts` — crea `#pnoa-coordinate-tools-3d` y su toggle.
- `src/viewer.test.ts`, `src/apps.test.ts`, `src/app.test.ts`, `src/ficha.test.ts` — expectativas actuales del marcado.
- `docs/specs/aplicaciones-visor.md`, `docs/specs/visor-toolbar.md` — contrato previo y patrón de especificación.
- `docs/design/geospatial-viewer-design.md`, `DESIGN.md`, `CONTEXT.md` — principios de mapa a pantalla completa, progressive disclosure, responsive y accesibilidad.
- `package.json`, `vite.config.ts`, `init.sh` — gates disponibles.

### Patrones existentes que se mantienen

- Registro declarativo con validación en `src/apps.ts`; la UI no codifica aplicaciones a mano.
- Estado en URL (`?app=&view=`), con normalización y fallback accesible.
- Módulos 3D bajo demanda y sin cambios en los cálculos.
- Tests de DOM con Vitest y jsdom, sin E2E persistente.
- Objetivos de 44 px, `focus-visible` y región de estado `aria-live`.

### Huecos y restricciones

- `GrupoHerramienta` mezcla agrupación y vista (`medicion-2d`, `pnoa-3d`); el nuevo diseño necesita menús independientes de la vista.
- `GRUPOS_VIEWER` fija en `viewer.ts` el id de DOM y la etiqueta de cada grupo.
- No existe controlador de menús desplegables ni patrón disclosure.
- Los módulos de medición enlazan sus botones al inicializarse: la barra no debe re-renderizarse al cambiar de vista; el filtrado debe usar `hidden`.
- Los tests actuales esperan `.viewer-app-bar` y el desplegable `.viewer-apps`; hay que actualizarlos.

## Enfoque técnico

### Modelo de menús

- Sustituir el concepto `GrupoHerramienta` por `MenuHerramientas` (`"mediciones"` y, en el futuro, `"capas"` o `"ayuda"`).
- `Herramienta.menu` declara el menú; `Herramienta.vistas` sigue decidiendo en qué vistas está disponible.
- `MENUS` define id, etiqueta y orden de presentación.
- `getMenusDeAplicacion(aplicacion, vista)` devuelve solo menús con al menos una herramienta disponible en esa vista, en el orden de `MENUS`.
- La validación exige que toda herramienta de operación declare un menú existente y que la aplicación tenga al menos una operación. Un menú sin herramientas para ninguna vista de la aplicación es un error de registro.

### Marcado propuesto

```html
<header class="viewer-header">
  <a class="viewer-brand" href="./" aria-label="Volver a la portada">Qurtuba Geohub</a>
  <nav class="viewer-app-nav" aria-label="Aplicaciones del visor">
    <ul class="viewer-app-tabs">
      <li><a href="./visor.html" aria-current="page">Explorar</a></li>
      <li><a href="./visor.html?app=mediciones&view=2d">Mediciones</a></li>
    </ul>
  </nav>
</header>
```

```html
<div class="viewer-toolbar" role="group" aria-label="Herramientas del visor">
  <div class="view-switch" role="group" aria-label="Modo de visualización">…</div>
  <div class="tool-group">
    <button type="button" class="tool-group-toggle" aria-expanded="false"
      aria-controls="menu-mediciones">Mediciones</button>
    <div class="tool-group-panel" id="menu-mediciones" role="group"
      aria-label="Herramientas de Mediciones" hidden>…</div>
  </div>
  <a class="viewer-app-sheet-link" href="./ficha.html?app=mediciones">Ficha</a>
</div>
```

- Se eliminan `.viewer-app-bar` y el desplegable `.viewer-apps`; el enlace «Portada» desaparece porque la marca ya enlaza a la portada.
- El contenedor `#measurement-tools-2d` y `#pnoa-coordinate-tools-3d` se conservan dentro del panel para no romper los módulos; se filtran con `hidden` según la vista.
- El panel se posiciona respecto a `.viewer-toolbar` (`position: relative`), bajo la barra, con `width: min(320px, calc(100vw - 2rem))` y `max-height: 60dvh; overflow: auto`.

### Comportamiento

- Un controlador en `viewer.ts` gestiona apertura y cierre: solo un menú abierto, cierre al elegir herramienta, `Escape` con retorno de foco, clic fuera y sincronización de `aria-expanded`.
- Usar delegación de eventos en la barra para no reenlazar botones al filtrar por vista.
- `setView` cierra menús abiertos, actualiza `hidden` de herramientas y grupos según la vista, y mantiene el `setEnabled` de los módulos.
- La franja de aplicaciones hace `scrollIntoView({ block: "nearest", inline: "nearest" })` sobre el enlace activo al cargar y al recibir foco.
- El contenedor de la franja es desplazable por teclado (`tabindex="0"` y `aria-label`) y muestra una señal visual de continuidad.

## Archivos esperados

- `src/apps.ts` — modificar; modelo de menús, orden, filtrado por vista y validación.
- `src/apps.test.ts` — modificar; cobertura del modelo y de los menús por vista.
- `src/viewer.ts` — modificar; cabecera, barra única, paneles, controlador y filtrado.
- `src/viewer.test.ts` — modificar; nuevas expectativas de cabecera, menús, Explorar y ficha.
- `src/style.css` — modificar; franja con scroll, barra, paneles y responsive.
- `src/app.test.ts` — sin cambios salvo que cambie el enlace de la portada (no previsto).
- `docs/specs/visor-navegacion-compacta.md` — este documento.
- `CONTEXT.md`, `DESIGN.md`, `docs/design/geospatial-viewer-design.md` — actualizar el vocabulario y la descripción del visor al integrar.
- `feature_list.json` y `PROGRESS.md` — estado y evidencias.

No se prevén cambios en `ficha.html`, `src/ficha.ts`, `src/viewer-measurements-2d.ts` ni `src/viewer-3d.ts`.

## Impacto en el diseño visual

- UI involucrada: sí.
- Fuente de diseño: `DESIGN.md` y `docs/design/geospatial-viewer-design.md` (4.1, 2.4, 6.1 y 6.2).
- Estados afectados: cabecera con una o varias aplicaciones, aplicación activa, foco de teclado, franja desbordada, menú cerrado/abierto, herramienta activa, Explorar y móvil.
- No se requiere nueva paleta ni artefacto visual: se reutilizan color de acento, superficies, bordes y sombras existentes. El estado activo no dependerá solo del color.

## Impacto en documentación durable

- `ARCHITECTURE.md`: no necesario — no cambian capas, superficies ni dependencias.
- `CONSTRAINTS.md`: no necesario — no introduce reglas MUST nuevas fuera de las ya recogidas.
- `AGENTS.md`: no necesario — no cambia el flujo de trabajo ni el arranque.
- `CONTEXT.md`: actualizar al integrar — añadir «Menú de herramientas» si se consolida el término.
- `DESIGN.md` y `docs/design/geospatial-viewer-design.md`: actualizar al integrar — describir la cabecera con aplicaciones y la barra única con grupos.

## Plan de implementación

1. Extender el registro con menús y validación; adaptar `apps.test.ts`.
2. Sustituir la navegación de aplicaciones por la franja de cabecera con scroll y estado activo.
3. Reemplazar la barra de aplicación por la barra única con grupos y ficha; añadir el controlador de menús y el filtrado por vista.
4. Ajustar CSS y responsive; retirar estilos del desplegable y de la barra eliminada.
5. Actualizar tests, documentación durable y evidencias; ejecutar gates y verificación manual.

## Tareas de implementación

- [ ] Definir `MenuHerramientas`, `MENUS` y `Herramienta.menu`; migrar las herramientas existentes.
- [ ] Implementar `getMenusDeAplicacion` y ampliar la validación del registro.
- [ ] Renderizar la franja de aplicaciones en la cabecera y retirar `.viewer-apps`, `.viewer-app-bar` y el enlace «Portada».
- [ ] Renderizar la barra única con selector, grupos, paneles y ficha condicionada a la aplicación.
- [ ] Implementar apertura/cierre de menús, `Escape`, clic fuera y retorno de foco.
- [ ] Filtrar herramientas y grupos por vista sin re-renderizar los botones de medición.
- [ ] Adaptar CSS para una fila, scroll horizontal, paneles y móvil; verificar 44 px.
- [ ] Actualizar `viewer.test.ts` y `apps.test.ts` con los nuevos contratos.
- [ ] Actualizar `CONTEXT.md`, `DESIGN.md` y la guía de diseño al integrar.
- [ ] Registrar evidencias en `feature_list.json` y `PROGRESS.md`.

## Plan de verificación

- `npm run check` (lint, formato, tipos y tests) debe pasar con los tests nuevos.
- `npm run build` debe generar `dist/index.html`, `dist/visor.html` y `dist/ficha.html`.
- `./init.sh` debe completar pre-commit y build; no inicia servidores.
- Verificación manual en navegador a 320, 375, 768 y 1280 px: `scrollWidth === clientWidth`, franja sin saltos, barra usable y desplegables sin tapar los controles de MapLibre.
- Recorrido de teclado: Tab por cabecera y barra, apertura con `Enter`/`Espacio`, cierre con `Escape` y foco devuelto, sin foco atrapado.
- Flujos: Explorar, Mediciones 2D, Mediciones 3D, cambio 2D↔3D con menú abierto, herramienta activa y panel contextual, ficha y URL inválida.
- Lighthouse: accesibilidad y buenas prácticas 1.0 en portada, visor y ficha; SEO puede seguir en 0.8 por el `robots.txt` existente, fuera de alcance.
- No existe comando E2E persistente; la cobertura es Vitest/jsdom más verificación manual en navegador.

## Evidencia a registrar

- Resultado de `npm run check` con el número de tests.
- Resultado de `npm run build` y de `./init.sh`.
- Medidas de `scrollWidth`/`clientWidth` por ancho y capturas representativas.
- Resultado del recorrido de teclado y de Lighthouse.
- Confirmación de que mediciones 2D y consulta PNOA 3D no cambian.

## Riesgos y decisiones abiertas

- El desplegable se superpone al mapa y puede tapar el punto de medición; se mitiga cerrando al elegir herramienta y manteniendo el panel contextual fuera del menú.
- La franja con scroll puede ocultar aplicaciones; se mitiga con señal visual, desplazamiento de la activa y objetivo táctil completo.
- A 320 px el espacio es ajustado; la marca compacta, la ausencia de «Portada» y la ficha como icono son parte de la solución, no adornos.
- «Capas» y «Ayuda» no se implementan: solo se renderizan menús declarados con herramientas.
- Dependencia `aplicaciones-visor`: aceptada por el mantenedor el 2026-12-08.

## Checklist del validador

- [ ] La implementación se mantiene dentro del alcance de esta especificación.
- [ ] Los escenarios de aceptación se cumplen.
- [ ] La cabecera muestra todas las aplicaciones y resalta la activa sin desbordar.
- [ ] La barra única sustituye a la barra de aplicación y conserva 2D/3D, grupos y ficha.
- [ ] Los menús filtran por vista y no aparecen vacíos.
- [ ] El flujo de medición 2D y la consulta PNOA 3D no cambian.
- [ ] Responsive, teclado, foco y objetivos táctiles verificados.
- [ ] `npm run check`, `npm run build`, `./init.sh` y CI en verde.
- [ ] `feature_list.json` y `PROGRESS.md` actualizados con evidencia.
- [ ] Sin trabajo ajeno a la feature.
