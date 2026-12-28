# Especificación: unificar las aplicaciones del visor en un único visor con capas independientes

## Feature de origen

- id: `visor-unico-capacidades`
- Issue: [#139 — Unificar las aplicaciones del visor en un único visor con capas independientes](https://github.com/sigdeletras/qurtuba-geohub/issues/139)
- area: `gemelo-digital`
- depends_on: [`aplicaciones-visor`, `visor-navegacion-compacta`, `selector-mapas-base-visor`, `lod1-noroeste-piloto`]
- status: `passing`
- nivel: L2 (refactor del shell del visor, control de capas 3D excluyentes, documentación normativa del modelo de aplicaciones y riesgo de regresión de interacción; sin cambios de cálculo, CRS, datum ni pipeline)
- estado de especificación: aprobada por el mantenedor el 2026-12-15 e integrada en `master` mediante PR #141
- estado de aceptación: implementación en `passing`, pendiente de validación independiente L2 en sesión distinta
- skill: `feature-spec`
- sesión de planificación: 2026-12-15
- sesión de implementación: 2026-12-15, rama `feat/visor-unico-capacidades`
- PR de implementación: [#152 — Unificar aplicaciones en visor único con capas independientes](https://github.com/sigdeletras/qurtuba-geohub/pull/152) (integrada en `master` mediante merge `0b4391a`; validación independiente L2 pendiente)
- Correcciones posteriores: Issue [#154](https://github.com/sigdeletras/qurtuba-geohub/issues/154), rama `fix/visor-unico-ajustes` y PR [#155](https://github.com/sigdeletras/qurtuba-geohub/pull/155) (panel Edificios, cámara al alternar 2D/3D, atribución contraída y exclusividad de capas PNOA 3D/LOD1)

> **Nota de vigencia (2026-12-28):** el ADR 0012 y `docs/specs/separacion-tres-aplicaciones.md` (Issue #214) sustituyen el modelo de visor único con capacidades y capas excluyentes por tres aplicaciones con entrada propia (Explorador, Gemelo urbano y Vista aérea 3D) compuestas con un núcleo compartido. Las unidades 1 a 3 están implementadas: esta especificación describe el comportamiento previo a la separación y se conserva como histórico. Su validación independiente L2 sigue pendiente.

> **Nota de vigencia (2026-12-27):** la feature `lod1-ficha-simplificada` (`docs/specs/lod1-ficha-simplificada.md`) retira del panel «Edificios» la nota fija del pie con el aviso del datum vertical y la trasladada a una ayuda contextual en el campo «Altura» de la ficha, con el mismo texto (`LOD1_DATUM_NOTE`); la ficha de la capacidad conserva el aviso sin cambios.

Decisión del mantenedor (2026-12-15): las teselas 3D PNOA y la capa LOD1 serán **dos capas con controles propios** en el visor único. Se descarta por ahora la investigación de co-registro vertical; `vertical_datum_status` permanece `unverified`.

Aclaración del mantenedor (2026-12-16): las teselas 3D PNOA y la capa de edificios LOD1 **no pueden activarse a la vez**. Usan sistemas de renderizado y formatos que no coinciden visualmente, por lo que al activar una se desactiva la otra. Las teselas 3D PNOA se ofrecen para visualizarlas y, en el futuro, tomar mediciones propias sobre ellas (por ejemplo, mediciones de fachada; pendientes de desarrollo). Esta aclaración prevalece sobre la redacción inicial de convivencia.

## Objetivo

Sustituir la navegación entre aplicaciones (`Explorar`, `Mediciones` y `Edificios 3D`) por **un único visor** en el que «Explorar» es el estado inicial limpio y las capacidades se activan sin recargar la página:

- Las herramientas de **Mediciones** (2D y consulta PNOA 3D) se ofrecen desde la barra del visor.
- El piloto **Edificios LOD1** del Distrito Noroeste se activa como capa independiente con sus temáticas, ficha del edificio, panel «Resumen», leyenda y enlaces al Catastro.
- Las **teselas 3D PNOA** y la **capa LOD1** tienen controles propios y son **excluyentes**: al activar una se desactiva la otra. Las teselas 3D PNOA se destinan a visualización y futuras mediciones propias (pendientes de desarrollo). No se declara co-registro vertical ni se habilitan mediciones combinadas.

Se conservan el stack MapLibre GL JS + deck.gl, la arquitectura estática sin router ni backend, las URLs directas compatibles y la calidad actual de mediciones, búsqueda, mapas base y 2D/3D.

## No objetivos

- Ejecutar la puerta de datum vertical ni comparar MDT02 con PNOA 3D Tiles; queda descartada por ahora.
- Modificar `base_z`/`top_z`, recalcular alturas o corregir el posicionamiento vertical del LOD1.
- Permitir mediciones métricas combinadas entre LOD1 y PNOA 3D, presentar ambas capas a la vez o afirmar que la escena es co-registrada.
- Cambiar cálculos de medición 2D, transformación EPSG:4326/25830, CRS, datum, unidades, topología o el contrato de picking/consulta PNOA.
- Cambiar el pipeline de datos LOD1, el GeoJSON publicado o las licencias.
- Implementar áreas demostrativas, límites geográficos o nuevas capas (IoT, catálogo, movilidad).
- Introducir framework, router, backend, base de datos o dependencias nuevas.
- Rediseñar la identidad visual global ni sustituir la barra única existente por otro patrón.

## Job Story

Cuando entro en Qurtuba GeoHub para explorar, medir o consultar edificios en 3D,
quiero usar un único mapa y activar las herramientas y capas que necesito sin cambiar de aplicación ni recargar,
para no perder mi contexto y entender qué capacidades están activas en cada momento.

## Usuarios y permisos

- Visitante público: usa el visor sin autenticación; activa o desactiva herramientas y capas, consulta el mapa, el buscador, las fichas y las atribuciones.
- Mantenedor: mantiene el registro declarativo de capacidades y capas, revisa evidencias y condiciones de las fuentes; no hay controles de administración públicos.

## Escenarios de aceptación

### 1. Visor único y estado inicial Explorar

Dado que se abre `visor.html`, cuando carga el visor, entonces no existe franja ni navegación de aplicaciones; se muestran cabecera con marca, buscador, selector 2D/3D, selector de mapa base, menú Mediciones, menú Capas y enlace a ficha. LOD1 está desactivado, no se cargan su GeoJSON ni sus paneles y, en 3D, PNOA 3D está activo por defecto como contexto.

### 2. Mediciones sin cambio de aplicación

Dado el visor único, cuando se abre el menú Mediciones en 2D, entonces aparecen coordenadas, distancia, longitud y área y funcionan como hasta ahora; en 3D aparece la consulta PNOA 3D si la capa PNOA 3D está activa. Elegir una herramienta no recarga la página ni pierde el mapa base, la búsqueda, la capa LOD1 ni su selección.

### 3. LOD1 como capa independiente

Dado el visor único, cuando se activa la capa «Edificios LOD1 (piloto Noroeste)» desde Capas, entonces se carga el GeoJSON bajo demanda, se muestran los volúmenes extruidos en 3D o las huellas planas en 2D, aparecen los paneles Edificios y Resumen y se conservan temáticas, selección, leyenda, ficha y enlaces al Catastro. Al desactivar la capa se retira del mapa, se cierran sus paneles y se limpia la selección; la temática elegida se conserva en memoria.

### 4. Capas PNOA 3D y LOD1 excluyentes

Dado el menú Capas, cuando se activa una de las dos capas, entonces la otra se desactiva automáticamente y se retira de la escena: nunca se renderizan ni atribuyen a la vez las teselas 3D PNOA y el LOD1. Al activar PNOA 3D se desactiva LOD1 (se retiran sus paneles, se limpia la selección y se conserva la temática en memoria); al activar LOD1 se desactiva PNOA 3D y se deshabilita la consulta PNOA con explicación. En 2D, activar LOD1 desactiva también el estado lógico de PNOA 3D para que al volver a 3D no aparezca. Las URLs con `?capa=lod1` abren solo LOD1 activo. El panel Edificios mantiene el aviso de datum vertical sin verificar y de ausencia de mediciones combinadas. Las teselas 3D PNOA se ofrecen para visualización y futuras mediciones propias (pendientes de desarrollo).

### 5. Interacción y picking según la capa activa

Dado LOD1 activo en 3D, cuando se hace clic sobre un edificio, entonces se selecciona y se abre su ficha, aunque el panel Edificios estuviera plegado antes del clic; al hacer clic fuera de los edificios se deselecciona. Dado PNOA 3D activo en 3D con la herramienta Consulta PNOA 3D activa, cuando se hace clic, entonces se devuelve la intersección PNOA (longitud, latitud y Z bruto si existe); si PNOA 3D está desactivada, la consulta PNOA está deshabilitada con explicación.

### 6. Cambio 2D/3D y persistencia de estado

Dado el visor con LOD1 activo y una selección realizada, cuando se alterna 2D↔3D desde el selector de vista, entonces se mantiene el estado de las capas activas (si LOD1 está activo, PNOA 3D permanece inactivo al volver a 3D), la temática, la selección, los paneles y el encuadre activo (centro, zoom y orientación), ajustando solo la inclinación a la vista de destino (0 en 2D y la inclinación configurada en 3D) y respetando los límites de zoom; LOD1 pasa de extrusión a plano cenital y vuelta sin recargar. Las aperturas directas con `?capa=lod1` mantienen la cámara configurada del piloto. Si PNOA 3D estaba activo sin LOD1, se conserva y se renderiza al volver a 3D.

### 7. URLs directas y compatibilidad

Dadas las URLs `visor.html?app=mediciones`, `visor.html?app=mediciones&view=3d`, `visor.html?app=edificios-noroeste` y `visor.html?app=edificios-noroeste&view=2d`, cuando se abren, entonces se normalizan a URLs canónicas equivalentes (`?cap=mediciones` / `?view=3d&cap=mediciones`, `?capa=lod1&view=3d` / `?capa=lod1&view=2d`) y activan el mismo estado: Mediciones disponible con su menú abierto o LOD1 activo con la cámara del piloto. Una aplicación inexistente o vista inválida cae a Explorar o a la vista válida con mensaje accesible. `ficha.html?app=mediciones` y `ficha.html?app=edificios-noroeste` siguen resolviendo; `ficha.html` sin parámetro muestra la ficha general del visor único.

### 8. Capas bajo demanda y errores

Dado LOD1 desactivado, cuando se carga o se alterna 2D/3D, entonces no se solicita el GeoJSON LOD1. Al activarlo se muestra estado de carga; si falla, se informa del error, la capa queda desactivada y el resto del visor sigue operativo. El selector de mapas base y el buscador conservan su comportamiento y atribución dinámica; la atribución PNOA 3D solo aparece si la capa PNOA 3D está activa en 3D y nunca junto a la atribución LOD1.

### 9. Portada y fichas

Dado que se carga la portada, cuando se revisa la sección de acceso al visor, entonces no se presenta «Aplicaciones del visor» como registro de aplicaciones independientes; se ofrece el acceso al visor único y enlaces directos a Mediciones y Edificios 3D como capacidades del visor, con enlaces a sus fichas. Las fichas actualizan el vocabulario de «aplicación» a «capacidad» y mantienen alcance, procedencia y limitaciones.

### 10. Responsive, accesibilidad y rendimiento

Dados los anchos 320, 375, 768 y 1280 px, cuando se usa el visor con menús, capas, paneles y buscador abiertos, entonces no hay desbordamiento horizontal, los controles táctiles miden al menos 44 × 44 CSS px, el teclado opera todos los controles con foco visible y Escape devuelve el foco, los cambios de capa se anuncian en la región de estado y la carga de ambas capas no bloquea la interfaz ni genera errores de consola.

## Investigación del repositorio

### Archivos inspeccionados

- `src/apps.ts` y `src/apps.test.ts` — registro actual de herramientas, aplicaciones, menús, estado Explorar/aplicación, URL y validaciones.
- `src/viewer.ts` y `src/viewer.test.ts` — shell, cabecera con franja de aplicaciones, barra única, menús desplegables, paneles contextuales, atribución dinámica, carga de PNOA 3D y LOD1, `setView` y eventos.
- `src/viewer-lod1.ts`, `src/viewer-lod1-legend.ts`, `src/viewer-lod1-scale.ts`, `src/viewer-lod1-stats.ts` y sus tests — capa LOD1, selección, temáticas, leyenda, resumen y panel.
- `src/viewer-3d.ts`, `src/viewer-measurements-2d.ts`, `src/viewer-search.ts`, `src/viewer-search-3d.ts`, `src/viewer-basemaps.ts` y sus tests — herramientas y capas que deben conservar su comportamiento.
- `src/app.ts`, `src/app.test.ts`, `src/ficha.ts`, `src/ficha.test.ts` y `src/ficha-main.ts` — portada, sección de aplicaciones y fichas.
- `src/style.css` — cromo del visor, toolbar, menús, paneles apilados y responsive móvil.
- `docs/specs/aplicaciones-visor.md`, `docs/specs/visor-navegacion-compacta.md`, `docs/specs/lod1-noroeste-piloto.md`, `docs/specs/lod1-buildingpart.md`, `docs/specs/selector-mapas-base-visor.md`, `docs/specs/pnoa-3d-picking-spike.md`.
- `CONTEXT.md`, `DESIGN.md`, `docs/design/geospatial-viewer-design.md`, `README.md` y `docs/adr/0002-maplibre-deckgl-como-motor-3d.md`, `docs/adr/0003-fuentes-3d-contexto-y-lod1.md`.
- `PROGRESS.md`, `feature_list.json`, `package.json`, `vite.config.ts` y `init.sh` — estado, backlog, entradas del build y gates.

### Patrones existentes que se mantienen

- Vite + TypeScript sin framework; entradas multipágina `index.html`, `visor.html`, `ficha.html`.
- MapLibre GL JS 5.x + deck.gl 9.4 con `MapboxOverlay` interleaved; carga bajo demanda de módulos 3D y LOD1.
- Registro declarativo validado con funciones puras y tests Vitest/jsdom.
- Barra única con selector 2D/3D, grupos desplegables, paneles contextuales apilados, foco visible y objetivos táctiles de 44 px.
- Atribución dinámica por mapa base y fuente activa; estado accesible en `role="status"` con `aria-live="polite"`.
- Carga diferida del GeoJSON LOD1 y de las capas 3D; sin dependencias nuevas.

### Huecos y restricciones

- `APLICACIONES` y `resolverEstadoVisor` acoplan hoy la UI a una aplicación activa; la cabecera y los paneles se renderizan según ese estado.
- El LOD1 solo se inicializa si `aplicacion.recurso3d === "lod1"`; la vía 3D de PNOA y LOD1 son caminos excluyentes dentro de `setView`.
- PNOA 3D y LOD1 crean overlays deck.gl propios en el código actual; la convivencia exige un único orden de capas y reglas de picking.
- El LOD1 usa extrusión relativa (`height_m` desde el plano del mapa) sin `base_z`; la convivencia visual requiere comprobar que no quede oculto bajo la malla PNOA, sin introducir corrección de datum.
- El texto de `src/apps.ts` y de `docs/specs/lod1-noroeste-piloto.md` declara que LOD1 no se combina con PNOA 3D; debe actualizarse como decisión superada.
- No existe comando E2E persistente; la verificación de navegador se hace con ejecución temporal de Chromium/CDP, como en features previas.

## Enfoque técnico

### Registro de capacidades y capas

Refactorizar `src/apps.ts` en un registro sin concepto de «aplicación activa», por ejemplo `src/viewer-capabilities.ts`:

- `CapacidadId`: `"mediciones" | "edificios-noroeste"` (los ids existentes se conservan como alias de ficha y compatibilidad).
- `CAPACIDADES`: metadatos de Mediciones y Edificios 3D (nombre, tarea, resumen, contenido de ficha, herramientas o capa asociada).
- `CAPAS`: `pnoa-3d` (solo 3D, activa por defecto en 3D) y `lod1-noroeste` (2D/3D, inactiva por defecto, carga bajo demanda).
- Estado de visor sin aplicación: `{ vista: "2d" | "3d", capaActiva: Record<CapaId, boolean>, menuInicial?: "mediciones" }`.
- Funciones puras: resolución/normalización de URL, validación del registro, construcción de URLs canónicas y alias de compatibilidad.

Mantener `HERRAMIENTAS`, iconos y textos ya existentes; los tests de registro se migran a `src/viewer-capabilities.test.ts` o nombre equivalente.

### Interfaz y composición

- Cabecera: solo marca como retorno a portada; se elimina `.viewer-app-nav`, la franja de aplicaciones y el scroll de pestañas.
- Barra única: buscador, selector 2D/3D, selector de mapa base, menú desplegable **Mediciones**, menú desplegable **Capas** y enlace **Ficha**. Cuando LOD1 está activo se muestran además los botones **Edificios** y **Resumen** ya existentes (o sus equivalentes), manteniendo su plegado independiente.
- Menú **Capas**: dos controles propios con estado accesible (`aria-pressed` o `role="switch"` con etiqueta clara), mutuamente excluyentes:
  - «Teselas 3D PNOA»: visible/operable en 3D; en 2D se muestra deshabilitado con explicación «Disponible solo en 3D» y conserva su estado. Al activarlo se desactiva LOD1.
  - «Edificios LOD1 (piloto Noroeste)»: activable en 2D y 3D; carga el GeoJSON y los paneles solo al activarse. Al activarlo se desactiva PNOA 3D.
- Paneles contextuales y apilado bajo la barra: reutilizar `.viewer-tool-stack`, la coordinación de cierre con buscador/menús/mapa base y los estilos responsive existentes, incluida la corrección móvil de la PR #132.
- Al activar LOD1 desde la barra no se mueve la cámara de forma automática; el panel Edificios incluye una acción para centrar la vista en la zona del piloto Noroeste y un aviso si no hay edificios en el encuadre. Los enlaces con `capa=lod1` aplican la configuración de cámara del piloto (2D: centro `[-4.79519, 37.8915]`, zoom `14.6`; 3D: zoom `15.1`, pitch `55`, bearing `18`).
- Explorar conserva la configuración del shell (2D: centro `[-4.7794, 37.8882]`, zoom `12.5`; 3D: zoom `15.5`, pitch `55`, bearing `-18`).

### URL y compatibilidad

- URLs canónicas: `./visor.html`, `./visor.html?view=3d`, `./visor.html?cap=mediciones`, `./visor.html?capa=lod1&view=3d`, combinables con `view`.
- `?app=mediciones` → `?cap=mediciones`; `?app=mediciones&view=3d` → `?view=3d&cap=mediciones`; `?app=edificios-noroeste` → `?capa=lod1&view=3d`; `?app=edificios-noroeste&view=2d` → `?capa=lod1&view=2d`. Normalizar con `history.replaceState` sin recargar.
- `app` inexistente o no disponible: estado Explorar con mensaje accesible; `view` inválida: vista inicial o 2D con mensaje, como hasta ahora.
- Los cambios de vista siguen actualizando `view` con `replaceState`. El resto del estado de capas/menús no se persiste en URL salvo los parámetros de apertura directa indicados.
- `ficha.html?app=<id>` conserva las fichas de Mediciones y Edificios 3D con vocabulario de capacidad; `ficha.html` sin parámetro muestra la ficha general del visor único.

### Capas 3D, orden y picking

- Un único `MapboxOverlay` interleaved (o coordinación equivalente en `src/viewer.ts`) compone las capas activas y los resaltados de búsqueda. La exclusividad se aplica en el estado (`activarCapaExclusiva`) y de forma defensiva en el overlay y la atribución: nunca se añaden a la vez teselas 3D PNOA y LOD1.
- PNOA 3D se crea solo bajo demanda al entrar en 3D con la capa activa; desactivarla retira la capa del overlay y deshabilita la consulta PNOA. Al volver a 2D deja de renderizarse y se conserva el estado lógico si sigue siendo la capa activa.
- LOD1 se carga perezosamente al activarse (compartido con el panel Resumen) y se reconstruye al alternar 2D/3D con `extruded: true` en 3D y `false` en 2D. Se conserva temática, selección y leyenda; al desactivar la capa se limpia la selección y se cierran paneles. Activar una capa desactiva la otra con las mismas rutinas de limpieza.
- LOD1 mantiene las opciones de renderizado `overTiles` (`depthCompare: "always"`, `depthWriteEnabled: false`) sin cambiar `height_m` ni usar `base_z`; al ser excluyente con PNOA 3D no comparte escena con las teselas.
- Reglas de clic: si LOD1 está activo, el clic selecciona edificio o deselecciona al hacer clic fuera; si PNOA 3D está activo y la herramienta Consulta PNOA 3D está activa, el clic consulta PNOA. El clic en controles/paneles no debe disparar picking del mapa.
- Atribución dinámica: mapa base activo + `Teselas 3D PNOA · IDEE` solo si capa PNOA 3D activa en 3D, o fuentes LOD1 (Catastro y MDT02) solo si capa LOD1 activa; nunca ambas. El control de atribución se muestra contraído por defecto (solo el botón de información) y se expande o contrae bajo demanda; al recrearse por cambio de vista, capa o mapa base vuelve a estar contraído.
- Textos de LOD1: nota equivalente a «Datum vertical sin verificar; la capa LOD1 no se combina con las teselas 3D PNOA: sin co-registro vertical ni mediciones combinadas».

### Herramientas y estado entre vistas

- Menú Mediciones: 2D con coordenadas, distancia, longitud y área; 3D con Consulta PNOA 3D. No se cambian cálculos, proyección, resultados, copia, deshacer ni limpiar.
- Si PNOA 3D está desactivado en 3D, la herramienta de consulta PNOA aparece deshabilitada con explicación accesible y no captura clics.
- Cambiar 2D/3D cierra menús/paneles flotantes como ahora, mantiene capas activas y selección LOD1, y conserva el comportamiento existente de las mediciones 2D al pasar a 3D (se desactivan y no persisten al recargar).
- El buscador y el selector de mapa base conservan su contrato, apertura/cierre, foco, atribución y persistencia visual al cambiar de vista.

### Portada y fichas

- `src/app.ts`: sustituir la sección «Aplicaciones del visor» por un acceso al visor único y tarjetas de capacidades del visor (Mediciones y Edificios 3D) con enlaces canónicos para abrir el estado correspondiente y enlaces a su ficha. No presentar aplicaciones no implementadas.
- `src/ficha.ts`: añadir la ficha general del visor único reutilizando el cromo y contenido estructurado; mantener las fichas por `app` como alias de capacidad actualizando «Aplicación» por «Capacidad» y el texto de exclusión PNOA 3D/LOD1.

## Archivos esperados

- `src/apps.ts` — modificar o sustituir por registro de capacidades/capas; retirar el modelo de aplicación activa y actualizar textos de ficha y avisos de datum.
- `src/viewer-capabilities.ts` y `src/viewer-capabilities.test.ts` — crear si se separa del módulo anterior; tipos, registro, URL canónica/alias y tests.
- `src/viewer.ts` y `src/viewer.test.ts` — modificar; cabecera sin aplicaciones, menú Capas, estado de capas independiente, overlay/orden/picking, resumen y carga bajo demanda, URLs.
- `src/viewer-lod1.ts` y `src/viewer-lod1.test.ts` — modificar; opciones de render/visibilidad si procede, textos del panel, adaptación a capa activable; conservar selección, temática, leyenda y resumen.
- `src/viewer-3d.ts` y `src/viewer-3d.test.ts` — modificar si hace falta para activar/desactivar la capa PNOA y la consulta; mantener contrato de `parsePnoaCoordinate` y `formatPnoaCoordinate`.
- `src/viewer-lod1-stats.ts`, `src/viewer-lod1-legend.ts`, `src/viewer-lod1-scale.ts` — sin cambios funcionales previsibles; ajustar solo si el refactor lo exige.
- `src/app.ts`, `src/app.test.ts`, `src/ficha.ts`, `src/ficha-main.ts`, `src/ficha.test.ts` — modificar; portada sin aplicaciones, fichas de capacidad y ficha general.
- `src/style.css` — modificar; estado de capas, menú Capas, toolbar móvil y paneles sin regresiones.
- `docs/specs/visor-unico-capacidades.md` — este documento.
- `docs/specs/lod1-noroeste-piloto.md`, `docs/specs/aplicaciones-visor.md`, `docs/specs/visor-navegacion-compacta.md` — añadir nota de decisión superada/vigente.
- `CONTEXT.md`, `DESIGN.md`, `docs/design/geospatial-viewer-design.md`, `README.md` — actualizar vocabulario y descripción del visor al implementar.
- `feature_list.json` y `PROGRESS.md` — registrar la feature y evidencias.

## Impacto en el diseño visual

- UI involucrada: sí.
- Fuente de diseño: `DESIGN.md`, `docs/design/geospatial-viewer-design.md` (2.3, 2.4, 4.1, 4.11 y 6) y tokens existentes.
- Superficies afectadas: cabecera del visor, barra única, menú Capas, paneles Edificios/Resumen, portada (sección de acceso al visor) y fichas.
- Estados: Explorar 2D/3D, capa PNOA activa, capa LOD1 activa, ninguna capa activa, carga/error de LOD1, menús abiertos/cerrados, paneles apilados, móvil y escritorio.
- No se requiere identidad visual nueva ni artefacto visual adicional; se reutilizan superficies, bordes, sombras, foco y botones existentes. El estado activo no dependerá solo del color.

## Impacto en documentación durable

- `ARCHITECTURE.md`: no existe; no se crea. La arquitectura estática y el stack no cambian.
- `CONSTRAINTS.md`: no existe; no se crea. Las reglas de datum/licencia/licencias se mantienen en specs y registro de fuentes.
- `AGENTS.md`: no se modifica; no cambian flujo, comandos ni reglas de agentes.
- `CONTEXT.md`: actualizar; retirar o reconvertir «Aplicación del visor», definir «Capacidad del visor» y «Capa del visor», y precisar «Explorar (estado del visor)».
- `DESIGN.md`: actualizar; describir el visor único con capas excluyentes y mediciones.
- `docs/design/geospatial-viewer-design.md`: actualizar 2.3, 4.1 y 4.11 al integrar; mantener la guía sin presentar capacidades propuestas como implementadas.
- `README.md`: actualizar la descripción del visor y de las capacidades disponibles.
- `docs/specs/lod1-noroeste-piloto.md` y `docs/specs/lod1-buildingpart.md`: añadir nota de que PNOA 3D y LOD1 son excluyentes según la aclaración del mantenedor del 2026-12-16 y que la puerta de datum sigue pendiente para co-registro futuro.
- `docs/specs/aplicaciones-visor.md` y `docs/specs/visor-navegacion-compacta.md`: marcar como parcialmente superadas por esta feature.
- `docs/adr/`: no se requiere ADR nuevo; ADR 0002 y ADR 0003 siguen vigentes.

## Plan de implementación

1. Aprobar alcance, esta especificación y la clasificación L2; crear rama de implementación desde `master` y ejecutar `./init.sh`.
2. Refactorizar el registro a capacidades y capas con resolución de URL canónica y alias de compatibilidad; tests puros.
3. Rehacer el shell: cabecera sin aplicaciones, menú Capas, paneles condicionados a capas activas, estado de visor único y eliminación de la navegación por `app`.
4. Integrar PNOA 3D y LOD1 como capas excluyentes en 3D: carga bajo demanda, activación mutua, picking, desactivación, atribución y avisos de datum.
5. Mantener Mediciones, buscador, mapas base y 2D/3D; adaptar portada, fichas y textos.
6. Actualizar estilos responsive, accesibilidad y pruebas Vitest; comprobar en navegador 2D/3D, alternancia de capas, selección, consulta PNOA, teclado y móvil.
7. Actualizar documentación durable, `feature_list.json` y `PROGRESS.md`; ejecutar gates y preparar PR con validación independiente L2.

## Tareas de implementación

- [x] Definir `CAPACIDADES`, `CAPAS`, estado y funciones puras de URL/alias con tests.
- [x] Retirar la franja de aplicaciones y el estado `aplicacion` del layout del visor.
- [x] Implementar el menú Capas con controles propios y excluyentes PNOA 3D y LOD1, incluyendo deshabilitado en 2D y conservación de estado.
- [x] Integrar la activación/desactivación de LOD1 como capa bajo demanda con paneles, temática, selección, resumen y acción de centrar en el piloto.
- [x] Integrar PNOA 3D como capa activable/desactivable en 3D manteniendo consulta de coordenadas y picking.
- [x] Verificar la exclusividad de capas y las reglas de picking de cada capa activa.
- [x] Implementar atribución dinámica según la capa activa y avisos de datum/limitaciones.
- [x] Conservar herramientas de medición 2D, búsqueda, mapas base y cambio 2D/3D sin regresiones.
- [x] Actualizar URLs canónicas, alias `?app=`, fallback accesible y `ficha.html` general/por capacidad.
- [x] Actualizar portada y estilos responsive/accesibles.
- [x] Actualizar pruebas, documentación durable, `feature_list.json` y `PROGRESS.md`.
- [x] Ejecutar `npm run check`, `npm run build`, `./init.sh` y comprobación en navegador.

## Plan de verificación

- `npm run check` (ESLint, Prettier, TypeScript y Vitest) en verde, con tests nuevos/actualizados para registro de capacidades/capas, URL y alias, layout sin aplicaciones, menú Capas, estado independiente, atribución, portada y fichas.
- `npm run build` correcto con `dist/index.html`, `dist/visor.html` y `dist/ficha.html`.
- `./init.sh` completo en verde; no inicia servidores.
- Gates Python sin cambios funcionales: `ruff check`, `ruff format --check`, `mypy src` y `pytest` (ejecutados por `./init.sh` o directamente) en verde.
- Comprobación manual en navegador con servidor temporal:
  - 320, 375, 768 y 1280 px: sin desbordamiento horizontal, toolbar usable, menús y paneles sin solaparse, objetivos táctiles ≥44 px.
  - Explorar 2D/3D; Mediciones 2D y consulta PNOA 3D; activación/desactivación de capas; LOD1 en 2D/3D con temáticas, clic, ficha, enlaces, Resumen y centrado en Noroeste.
  - Exclusividad de capas: activar LOD1 desactiva PNOA 3D y viceversa; sin atribución simultánea. Con LOD1 activo, clic en edificio selecciona y abre la ficha, clic fuera deselecciona; con PNOA 3D activo, la consulta PNOA devuelve la coordenada.
  - Cambio 2D↔3D conserva la capa activa, temática y selección; PNOA no se renderiza en 2D y no reaparece en 3D si LOD1 sigue activo.
  - Atribución correcta en cada combinación de mapa base/capas; sin PNOA 3D residual en 2D o con capa apagada.
  - URLs antiguas normalizan al estado equivalente; `ficha.html` y fichas por capacidad resuelven; fallback de app/vista inválida.
  - Teclado: apertura/cierre de menús, Capas, paneles, Escape y retorno de foco; consola sin errores; sin peticiones al GeoJSON LOD1 mientras la capa está apagada.
- No existe E2E persistente en el repositorio; se justifica cobertura con Vitest/jsdom y comprobación manual/CDP temporal, sin añadir infraestructura.

## Evidencia a capturar

- Salida de `npm run check`, `npm run build`, `./init.sh` y gates Python, con número de tests y archivos.
- Resultados de la comprobación manual/CDP por ancho y escenario, incluida la exclusividad de capas.
- Confirmación de que no cambian cálculos de medición 2D, transformación de coordenadas, búsqueda ni contrato de consulta PNOA.
- Registro de riesgos residuales: datum vertical `unverified`, licencias pendientes y ausencia de co-registro o mediciones combinadas entre capas excluyentes.
- Actualización de `feature_list.json`, `PROGRESS.md`, documentación durable, Issue #139 y PR con enlace a esta especificación.

## Riesgos y decisiones abiertas

- **Datum vertical:** LOD1 y PNOA 3D no comparten referencia vertical verificada y además son excluyentes en el visor; no debe presentarse como escena co-registrada ni usarse para mediciones combinadas. Las mediciones propias sobre teselas 3D PNOA están pendientes de desarrollo.
- **Renderizado excluyente:** PNOA 3D y LOD1 usan sistemas de renderizado y formatos que no coinciden visualmente; el estado garantiza que nunca se activen a la vez y el overlay lo refuerza de forma defensiva.
- **Picking:** cada capa tiene reglas de clic propias según cuál esté activa; la selección de edificio LOD1 y la consulta PNOA deben probarse con clics reales.
- **Regresiones funcionales:** el refactor toca el shell y la carga 3D; mediciones 2D, búsqueda, mapas base y 2D/3D requieren pruebas de no regresión.
- **URLs y enlaces públicos:** la normalización de `?app=` y las fichas deben conservar enlaces existentes; los enlaces de portada se actualizan a URLs canónicas.
- **Densidad móvil:** el menú Capas añade controles a la barra; debe mantenerse el comportamiento responsive validado en la PR #132.
- **Rendimiento:** cargar PNOA 3D o LOD1 se hace bajo demanda y de forma excluyente; se mantiene la carga perezosa y se evita renderizar ambas escenas.
- **Licencias:** Catastro, MDT02 y PNOA siguen pendientes de registro; la feature no publica datos nuevos ni cambia condiciones de uso.

## Evidencia de implementación

- Rama `feat/visor-unico-capacidades` desde `origin/master` (`f2c43c3`); `./init.sh` ejecutado antes de implementar y de nuevo al cerrar la sesión.
- Registro `src/viewer-capabilities.ts` con `CAPACIDADES`, `CAPAS`, `HERRAMIENTAS`, `MENUS`, estado `EstadoVisor`, resolución de URL, alias `?app=` y construcción de URLs canónicas; pruebas en `src/viewer-capabilities.test.ts` (sustituyen a `src/apps.ts` y `src/apps.test.ts`).
- Shell único en `src/viewer.ts` sin franja ni estado de aplicación; menú Capas con PNOA 3D y LOD1 propios y excluyentes, paneles Edificios/Resumen condicionados a LOD1, overlay interleaved único con la capa activa, picking según capa activa, atribución dinámica y aviso persistente `#viewer-notice` para fallbacks de URL.
- LOD1 bajo demanda con error controlado, centrado explícito en el piloto y aviso de encuadre vacío; PNOA 3D se recrea como capa deck.gl nueva en cada actualización para evitar estados finalizados; los callbacks de carga de teselas no sobrescriben estados ajenos a PNOA.
- Portada y fichas actualizadas al vocabulario de capacidad del visor, con ficha general en `ficha.html` y enlaces canónicos en las tarjetas.
- `npm run check`: lint, formato, tipos, 183 tests Vitest en 18 ficheros y 9 tests Node de la skill en verde.
- `npm run build` correcto con `dist/index.html`, `dist/visor.html` y `dist/ficha.html`; warning preexistente de chunks >500 kB.
- Gates Python: `ruff check src tests`, `ruff format --check src tests`, `mypy src` y `pytest` (193 tests) en verde; `./init.sh` completo en verde con pre-commit.
- Verificación histórica de la implementación inicial (superseded por la aclaración del 2026-12-16): Explorar 2D/3D sin navegación de aplicaciones; menú Capas y estados deshabilitado/activo; LOD1 y PNOA 3D simultáneos con LOD1 visible y seleccionable (ficha de 14 campos, enlaces a Catastro y fachada, temáticas y leyenda conservadas), clic fuera deselecciona, consulta PNOA devuelve longitud/latitud/Z bruta, 2D↔3D conserva capas, selección y temática, LOD1 no se solicita con la capa apagada; error simulado de LOD1 controlado; Resumen y plegado de paneles; aviso de encuadre y centrado en 2D y 3D.
- URLs verificadas con normalización por `history.replaceState`: alias `?app=` a canónicas, `?capa=lod1` a 3D, orden canónico de parámetros, `app`/`cap`/`capa` inválidos y `view` inválida con aviso visible y accesible; portada sin «Aplicaciones del visor», tarjetas y fichas general/por capacidad/no encontrada correctas.
- Responsive a 320, 375, 768 y 1280 px sin desbordamiento horizontal, controles táctiles ≥44 px, teclado con apertura/cierre y Escape con retorno de foco, mediciones 2D, búsqueda y mapas base con atribución dinámica; consola sin errores propios ni assertions de deck.gl. Corregido contraste de botones activos en hover en Capas y mapa base.
- Riesgos residuales: datum vertical `unverified`, licencias pendientes y ausencia de co-registro o mediciones combinadas entre capas excluyentes.
- Correcciones posteriores (Issue #154, rama `fix/visor-unico-ajustes`, 2026-12-15): al seleccionar un edificio LOD1 se reabre el panel Edificios aunque estuviera plegado; el cambio interactivo 2D↔3D conserva centro, zoom y orientación activos y ajusta solo la inclinación (con límites de zoom aplicados antes del movimiento); el control de atribución arranca y se recrea contraído, con desplegable funcional.
- Exclusividad de capas (aclaración del mantenedor del 2026-12-16, Issue #154, rama `fix/visor-unico-ajustes`): `activarCapaExclusiva()` en `src/viewer-capabilities.ts` garantiza que activar PNOA 3D desactive LOD1 y viceversa; `crearEstadoVisor()` y `resolverEstadoVisor()` nunca devuelven ambas capas activas (`?capa=lod1` abre solo LOD1); `src/viewer.ts` aplica la exclusividad en los clics, retira la capa inactiva del overlay y evita atribuciones simultáneas; `src/ficha.ts` y los textos de capacidades describen la exclusión y las mediciones propias pendientes sobre PNOA 3D. Pruebas nuevas en `src/viewer-capabilities.test.ts` y `src/viewer.test.ts`. Verificación en Chrome headful real con GPU: activar LOD1 desactiva PNOA y retira sus teselas; activar PNOA desactiva LOD1, retira paneles y limpia la selección; 2D↔3D no reaviva PNOA con LOD1 activo; consola sin errores.

## Checklist del validador

- [ ] La implementación se mantiene dentro del alcance y no modifica cálculos, CRS, datum ni pipeline.
- [ ] Existe un único visor sin navegación entre aplicaciones; Explorar, Mediciones y LOD1 funcionan sin recarga.
- [ ] PNOA 3D y LOD1 tienen controles propios, son excluyentes y ajustan atribución, carga y picking a la capa activa según esta especificación.
- [ ] La exclusividad se verificó en navegador, no se renderizan ni atribuyen ambas capas a la vez y los avisos de datum están presentes.
- [ ] URLs antiguas y fichas conservan acceso y los estados inválidos son accesibles.
- [ ] Mediciones 2D, búsqueda, mapas base, 2D/3D y resumen LOD1 no tienen regresiones.
- [ ] Responsive, teclado, foco y objetivos táctiles están verificados en los anchos indicados.
- [ ] `npm run check`, `npm run build`, `./init.sh` y gates Python pasan; CI en verde.
- [ ] `feature_list.json`, `PROGRESS.md`, documentación durable e Issue/PR reflejan la decisión y evidencias.
- [ ] Validación independiente L2 ejecutada en sesión distinta antes de `accepted`.
