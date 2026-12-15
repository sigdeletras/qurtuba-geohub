# Especificación: aplicaciones y herramientas del visor

## Feature de origen

- id: `aplicaciones-visor`
- Issue: [#53 — Organizar aplicaciones y herramientas del visor](https://github.com/sigdeletras/qurtuba-geohub/issues/53)
- PR de especificación: [#54 — Especificación de aplicaciones y herramientas del visor](https://github.com/sigdeletras/qurtuba-geohub/pull/54) (integrada en `master`)
- Implementación: [#55 — Organizar aplicaciones y herramientas](https://github.com/sigdeletras/qurtuba-geohub/pull/55) (integrada en `master`)
- area: `gemelo-digital`
- depends_on: [`visor-toolbar`, `visor-mediciones-2d`, `visor-mediciones-3d-pnoa`, `portada-publica-inicial`]
- status: `accepted`
- nivel: L1
- estado de especificación: aprobada por el mantenedor el 2026-12-08
- estado de aceptación: aceptada por el mantenedor el 2026-12-08
- skill: `feature-spec`

Las dependencias tienen código integrado y fueron aceptadas por el mantenedor el 2026-12-08. La implementación se registró en la rama `feat/aplicaciones-visor`.

> **Nota de vigencia (2026-12-15):** esta especificación queda parcialmente superada por `visor-unico-capacidades`. El modelo de «aplicación activa» y la navegación entre aplicaciones se sustituyen por un visor único con estado inicial Explorar y capacidades y capas independientes activables sin recargar; los ids `mediciones` y `edificios-noroeste` se conservan como alias de URL y fichas. El registro declarativo, las herramientas de Mediciones y la ficha por capacidad se mantienen.

## Objetivo

Introducir una capa de organización entre el shell del visor y las herramientas: la **aplicación**. Una aplicación declara qué herramientas activa, en qué vistas y con qué configuración de cámara y zoom. El 2D/3D deja de ser una aplicación y pasa a ser una herramienta de vista.

La primera aplicación publicada es **Mediciones**. Un visitante puede descubrirla en la portada, abrirla desde el visor, ver solo sus vistas y herramientas y consultar su ficha. El estado sin aplicación es **Explorar**: mapa navegable en 2D y 3D sin herramientas de operación.

## No objetivos

- Publicar o implementar la aplicación de ejemplo **Planeamiento**.
- Implementar ámbitos por área o caja, límites de navegación o máscaras geográficas.
- Añadir IoT, LOD1, movilidad, catálogo, observatorio o relaciones dataset-aplicación.
- Cambiar cálculos 2D, proyección, CRS, unidades, precisión ni el contrato de picking PNOA 3D.
- Añadir backend, base de datos, autenticación, router, dependencias o motores.
- Cambiar la identidad visual, los tokens existentes o la arquitectura estática.
- Conservar mediciones entre aplicaciones o recargas.

## Job story

Cuando entro en Qurtuba Geohub,

quiero elegir una aplicación temática y ver solo las vistas y herramientas que necesita,

para entender qué puedo hacer, usar el mapa sin controles irrelevantes y consultar su ficha.

## Usuarios y permisos

- Visitante público: descubre y abre aplicaciones disponibles sin autenticación; no hay roles ni permisos diferenciados.
- Mantenedor: añade aplicaciones mediante el registro declarativo y revisa evidencias; no hay controles de administración públicos.

## Escenarios de aceptación

### 1. Aplicación visible en la portada

Dado que se carga la portada, cuando se revisa la sección de aplicaciones, entonces aparece Mediciones como aplicación disponible con resumen, enlace para abrir y enlace a su ficha, sin presentar aplicaciones no implementadas como disponibles.

### 2. Apertura y separación de conceptos

Dado que se pulsa «Abrir» en la tarjeta de Mediciones, cuando se carga el visor, entonces la aplicación está activa, la URL identifica aplicación y vista, el selector 2D/3D aparece porque ambas vistas están declaradas y solo se muestran las herramientas compatibles con la vista activa.

### 3. Aplicación con una sola vista

Dado un registro de prueba con una aplicación que solo declara `vista-3d` y una herramienta 3D, cuando se abre, entonces el visor entra en 3D, no muestra un selector 2D/3D vacío ni permite activar la vista 2D. La aplicación de prueba no se publica.

### 4. Estado Explorar

Dado que se abre el visor sin aplicación, cuando se carga la interfaz, entonces el estado es Explorar, el mapa permite 2D y 3D y no se muestran herramientas de medición ni de consulta.

### 5. Enlace directo y estado inválido

Dado que se abre `visor.html?app=mediciones&view=3d`, cuando se resuelve la URL, entonces se activa Mediciones en 3D. Si la aplicación no existe o no está disponible, o la vista no está declarada, se vuelve a un estado válido y se anuncia el motivo sin página de error.

### 6. Configuración de vista

Dado que una aplicación declara centro, zoom, pitch, bearing y rangos de zoom, cuando se activa o cambia de vista, entonces se aplican esos valores y los controles respetan `zoomMin` y `zoomMax`; al volver a Explorar se restauran los valores del shell.

### 7. Ficha informativa

Dado que se pulsa el enlace de ficha desde la portada o el visor, cuando se carga `ficha.html?app=mediciones`, entonces se muestra finalidad, uso paso a paso, vistas, herramientas, alcance, procedencia y limitaciones, con un enlace para abrir la aplicación.

### 8. Responsive y accesibilidad

Dado que se usa la interfaz en 320, 375, 768 px o escritorio, cuando se navega con teclado, lector de pantalla o pantalla táctil, entonces no hay desbordamiento horizontal, el menú es operable, el foco es visible, los anuncios son educados y los objetivos táctiles conservan al menos 44 × 44 CSS px.

### 9. Sin regresiones

Dado que se usan las herramientas de Mediciones, cuando se ejecutan sus operaciones, entonces los cálculos 2D, la consulta PNOA 3D y el comportamiento de la botonera no cambian respecto a `visor-toolbar`.

## Investigación del repositorio

### Archivos inspeccionados

- `src/viewer.ts`, `src/viewer.test.ts` — layout, botonera, estado de vista y carga diferida de 3D.
- `src/viewer-measurements-2d.ts`, `src/viewer-3d.ts`, `src/viewer-3d.test.ts` — herramientas, `setEnabled` y consulta PNOA.
- `src/app.ts`, `src/app.test.ts`, `src/style.css` — portada, tarjetas, tokens y estilos.
- `index.html`, `visor.html`, `vite.config.ts`, `package.json` — entradas multipágina, build y formato.
- `docs/specs/visor-toolbar.md`, `docs/specs/visor-mediciones-2d.md`, `docs/specs/visor-mediciones-3d-pnoa.md` — contratos existentes.
- `CONTEXT.md`, `DESIGN.md`, `docs/design/geospatial-viewer-design.md`, `docs/domain-model.md`, `AGENTS.md`, `feature_list.json`, `PROGRESS.md` y ADR 0001/0002/0007.

### Patrones existentes que se mantienen

- TypeScript y HTML nativo sin framework; Vite multipágina.
- MapLibre GL JS + deck.gl; 3D bajo demanda.
- Botones con nombre accesible, `aria-pressed`, `aria-expanded`, foco visible y 44 × 44 CSS px.
- Estado del visor en `role="status"` con `aria-live="polite"`.
- Tests Vitest con jsdom; gates `npm run check`, `npm run build`, `./init.sh`, pre-commit y CI.
- Estilos centralizados con tokens en `src/style.css`.

### Huecos y restricciones

- No existe registro de aplicaciones ni de herramientas; la botonera actual es fija y el 2D/3D siempre está visible.
- No existe página de ficha ni estado de aplicación en la URL.
- La portada tiene tarjetas narrativas, no un listado operativo de aplicaciones.
- No hay router ni servidor; los enlaces deben funcionar como navegación estática.
- No hay áreas demostrativas ni geometrías validadas; no se pueden representar límites reales.
- Las dependencias no están `accepted`; la implementación debe esperar la aprobación del alcance.
- No existe un comando E2E persistente; las comprobaciones de navegador se han hecho con ejecuciones temporales de Chromium.

## Enfoque técnico

### Registro declarativo

Crear `src/apps.ts` con tipos, `HERRAMIENTAS`, `APLICACIONES` y funciones puras de resolución y validación.

```ts
type Vista = "2d" | "3d";
type TipoHerramienta = "vista" | "operacion";
type GrupoHerramienta = "medicion-2d" | "pnoa-3d";

type Herramienta = {
  id: string;
  tipo: TipoHerramienta;
  vistas: Vista[];
  etiqueta: string;
  nombreAccesible: string;
  grupo?: GrupoHerramienta;
  icono?: string;
};

type ConfiguracionVista = {
  centro?: [number, number];
  zoom?: number;
  pitch?: number;
  bearing?: number;
  zoomMin?: number;
  zoomMax?: number;
};

type Ambito = { tipo: "municipal" };
// Futuro, no implementado: área (areaId) y bbox.

type Aplicacion = {
  id: string;
  nombre: string;
  tarea: string;
  resumen: string;
  estado: "disponible" | "en-preparacion" | "despublicada";
  herramientas: string[];
  vistaInicial: Vista;
  vistas: Partial<Record<Vista, ConfiguracionVista>>;
  ambito: Ambito;
  contenidoFicha: {
    quePermite: string;
    comoSeUsa: string[];
    alcance: string[];
    datos: string[];
    limitaciones: string[];
  };
};
```

- `HERRAMIENTAS` reutiliza los identificadores actuales (`coordinate`, `distance`, `line`, `polygon`, `pnoa-coordinate`) y añade `vista-2d` y `vista-3d` con `tipo: "vista"`.
- `APLICACIONES` contiene solo `mediciones`, con vistas 2D y 3D, herramientas de medición 2D y consulta PNOA 3D, y `ambito: { tipo: "municipal" }`.
- `Planeamiento` no se registra: fue solo un ejemplo del modelo.
- Funciones: `getAplicacion`, `getAplicacionesDisponibles`, `getHerramientasDeAplicacion`, `validarAplicaciones` y `resolverEstadoVisor`.

### Validaciones

- `vistaInicial` está entre las claves de `vistas`.
- Cada vista declarada tiene su herramienta `vista-*`.
- La aplicación tiene al menos una herramienta que no sea de tipo vista.
- Cada herramienta existe y es compatible con alguna vista declarada.
- `zoomMin <= zoom <= zoomMax` cuando existan; rango global razonable.
- `ambito.tipo === "municipal"` en esta entrega; otros ámbitos se rechazan con un mensaje explícito hasta que exista la feature de áreas.

### Estado y URL

- El visor se abre con `visor.html` (Explorar) o `visor.html?app=<id>&view=<2d|3d>`.
- Una aplicación no disponible o inexistente vuelve a Explorar con un mensaje accesible.
- Una vista no declarada usa `vistaInicial` y anuncia el cambio.
- El selector 2D/3D actualiza `view` con `history.replaceState`, sin recargar.
- Cambiar de aplicación es una navegación completa. Reinicia el mapa y evita estados residuales de mediciones o capas. Es una decisión de simplicidad para L1; la navegación sin recarga queda para una feature posterior.
- Los enlaces del menú son `<a>` normales y funcionan sin JavaScript.

### Composición del visor

`renderViewerLayout(root, app)` recibe la aplicación resuelta o `null`:

- Cabecera: marca, menú de aplicaciones y enlace a la portada.
- Menú: `<details>` nativo con «Aplicaciones», una entrada «Explorar» y una por aplicación disponible, con enlace para abrir y enlace a la ficha.
- Barra flotante: nombre de la aplicación activa y enlace «Ficha»; en Explorar, etiqueta «Explorar».
- Botonera: selector 2D/3D solo si la aplicación declara ambas vistas; si declara una, etiqueta estática. Las herramientas se generan desde `app.herramientas`, agrupadas por vista.
- Paneles contextuales: solo si la aplicación declara el grupo correspondiente.
- Con `app === null` no se crean grupos de herramientas ni se inicializan módulos de medición o PNOA.

### Cámara y zoom

- `SHELL_CONFIG`: Explorar 2D con centro de Córdoba y zoom 12.5; 3D con zoom 15.5, pitch 55 y bearing -18.
- `configEfectiva(app, vista)` combina `SHELL_CONFIG[vista]` con `app.vistas[vista]`.
- Al crear el mapa se usa la configuración de la vista inicial para evitar un salto visible.
- `setView` aplica `jumpTo`/`easeTo`, `setMinZoom` y `setMaxZoom`.
- Al volver a Explorar se restauran los valores del shell.
- Si la vista inicial es 3D, la carga de teselas se inicia tras `load`; si falla, se informa y se mantiene la vista si la aplicación no ofrece 2D.

### Ficha y portada

- Nueva entrada `ficha.html` y módulo `src/ficha.ts` con `renderFicha(root, appId)`.
- Lee `?app=`; si falta o no está disponible, muestra «Aplicación no encontrada» con enlace a la portada.
- Renderiza desde `contenidoFicha`; no duplica textos en HTML. Actualiza `document.title`.
- Enlaces: «Abrir aplicación» a `visor.html?app=<id>`, «Volver a la portada».
- Portada: sección «Aplicaciones» generada desde `getAplicacionesDisponibles()`, con nombre, tarea, resumen, estado «Disponible», «Abrir» y «Ficha».
- No se listan aplicaciones `en-preparacion` ni `despublicadas`. Se mantienen las tres tarjetas narrativas y el enlace principal al visor.
- Actualizar el panel de estado: visor y Mediciones disponibles; catálogo, LOD1 e IoT en preparación.

### Accesibilidad y responsive

- Menú `<details>`/`<summary>` operable con teclado, sin trampa de foco.
- Enlace de ficha con nombre accesible y objetivo táctil ≥44 × 44.
- Selector con `aria-pressed`; vista única sin control vacío.
- Anuncios de activación, cambio de vista y error en `role="status"`.
- Ficha con jerarquía de encabezados, listas semánticas y enlaces visibles.
- 320 px: menú dentro del ancho, botonera en varias filas, ficha sin scroll horizontal.
- Respeto a `prefers-reduced-motion` y foco visible existente.

## Archivos esperados

- `src/apps.ts` y `src/apps.test.ts` — crear; tipos, registro, validación y tests.
- `src/viewer.ts` y `src/viewer.test.ts` — modificar; layout condicional, menú, URL y configuración.
- `src/ficha.ts`, `src/ficha-main.ts`, `src/ficha.test.ts`, `ficha.html` — crear; ficha y entrada.
- `src/app.ts`, `src/app.test.ts`, `src/style.css` — modificar; sección de aplicaciones, estilos y responsive.
- `vite.config.ts` y `package.json` — modificar; entrada `ficha.html` y formato.
- `CONTEXT.md`, `DESIGN.md`, `docs/design/geospatial-viewer-design.md` — actualizar; vocabulario y modelo de interfaz.
- `feature_list.json` y `PROGRESS.md` — actualizar; estado y evidencias.

## Impacto en el diseño visual

- UI involucrada: sí.
- Fuente de diseño: `DESIGN.md` y `docs/design/geospatial-viewer-design.md`.
- Superficies: portada, cabecera y barra flotante del visor, menú de aplicaciones, selector de vista y ficha.
- Estados: Explorar 2D/3D, aplicación activa 2D/3D, aplicación de una sola vista, aplicación no disponible, menú abierto/cerrado, ficha válida/no encontrada, 320–escritorio.
- No se requiere identidad visual nueva; se reutilizan tokens, tipografía, bordes, sombras y foco.

## Impacto en documentación durable

- `ARCHITECTURE.md`: no existe; no necesario.
- `CONSTRAINTS.md`: no existe; no necesario.
- `AGENTS.md`: no necesario; no cambian arranque, comandos ni reglas.
- `CONTEXT.md`: actualizar; añadir «Aplicación del visor» y «Herramienta del visor»; aclarar que «Laboratorio de ideas» se reserva para experimentos.
- `DESIGN.md`: actualizar la descripción del visor implementado.
- `docs/design/geospatial-viewer-design.md`: añadir una nota breve sobre aplicaciones, herramientas de vista y configuración por aplicación.
- `docs/specs/visor-toolbar.md`: no modificar; es el registro histórico de la botonera.

## Plan de implementación

1. Registrar la feature y aprobar esta especificación.
2. Crear `src/apps.ts` con tipos, herramientas, Mediciones, validaciones y tests.
3. Refactorizar `src/viewer.ts` para recibir la aplicación, renderizar menú y botonera condicional y aplicar la configuración.
4. Añadir resolución de URL, estados Explorar/aplicación y fallbacks.
5. Crear `ficha.html`, `src/ficha.ts` y `src/ficha-main.ts`; añadir la entrada al build.
6. Añadir la sección de aplicaciones a la portada y actualizar tests.
7. Aplicar estilos, responsive y accesibilidad.
8. Actualizar documentación durable, backlog y progreso.
9. Ejecutar gates, comprobación manual y preparar PR.

## Tareas de implementación

- [ ] Crear el registro de herramientas y aplicaciones con validación.
- [ ] Añadir el fixture de aplicación solo 3D en tests, sin publicarlo.
- [ ] Refactorizar el layout del visor para Explorar y aplicación activa.
- [ ] Implementar el menú de aplicaciones y el enlace a la ficha.
- [ ] Implementar la resolución de `app`/`view` y los fallbacks accesibles.
- [ ] Aplicar y restaurar configuración de cámara y zoom.
- [ ] Inicializar solo los módulos de herramientas declarados.
- [ ] Crear la página y el render de ficha.
- [ ] Añadir la sección de aplicaciones a la portada.
- [ ] Actualizar estilos, responsive y accesibilidad.
- [ ] Actualizar tests, documentación, backlog y progreso.
- [ ] Ejecutar `npm run check`, `npm run build`, `./init.sh` y la comprobación manual.

## Plan de verificación

Automatizada:

- `npm run check`, `npm run build`, `./init.sh`.
- `src/apps.test.ts`: registro válido, Mediciones disponible, aplicación solo 3D válida, aplicación sin herramienta de operación rechazada, herramienta incompatible rechazada, zoom inválido rechazado, ámbito no municipal rechazado, aplicación desconocida.
- `src/viewer.test.ts`: Explorar sin herramientas; Mediciones con selector y herramientas; aplicación solo 3D sin selector; URL inválida con fallback.
- `src/ficha.test.ts`: ficha de Mediciones, aplicación desconocida y enlaces.
- `src/app.test.ts`: sección de aplicaciones, enlaces y tarjetas existentes.

Manual:

- Portada en 320, 375, 768 px y escritorio; abrir Mediciones y su ficha.
- `visor.html` → Explorar; `visor.html?app=mediciones` → Mediciones 2D; `?view=3d` → 3D.
- App inexistente, app no disponible y vista no declarada → fallback y mensaje.
- Cambio 2D/3D dentro de Mediciones; sin estados residuales al volver a Explorar.
- Teclado: menú, enlaces, selector, foco visible y anuncios.
- Ficha: contenido, enlaces de vuelta y ausencia de scroll horizontal.
- Comprobar que no aparece Planeamiento ni ninguna aplicación no implementada.

No existe un comando E2E persistente. La cobertura principal es Vitest/jsdom y la comprobación manual; si se necesita un flujo completo, puede usarse una ejecución temporal de Chromium como en features anteriores, sin infraestructura permanente.

## Evidencia a registrar

- Resultado de `npm run check`, `npm run build` y `./init.sh`, con número de tests.
- Enlaces a CI de la rama y de la PR.
- Comprobación manual de portada, visor, ficha, URL, responsive, teclado y fallbacks.
- Confirmación de que no cambian cálculos 2D ni el contrato PNOA 3D.
- Estado y notas en `feature_list.json` y `PROGRESS.md`.

## Riesgos y decisiones abiertas

- **Cambio de comportamiento:** `visor.html` pasa a abrir Explorar sin herramientas. Mediciones se abre desde su tarjeta, el menú o una URL directa. Si se prefiere conservar las mediciones como entrada por defecto, el enlace principal de la portada puede apuntar a `?app=mediciones`; debe decidirse antes de implementar.
- **Dependencias pendientes:** si el backlog no las marca `accepted`, la implementación debe esperar la aprobación y, cuando corresponda, la aceptación.
- **Cambio de aplicación con recarga:** se acepta para L1 para evitar estados residuales. La navegación sin recarga requiere un router o una API de reset y queda fuera.
- **Un solo caso real:** el modelo se valida con Mediciones y un fixture solo 3D; no se publican aplicaciones ficticias.
- **Ámbitos geográficos:** el tipo se limita a municipal. No se dibujan límites ni se simula cobertura de áreas no definidas.
- **Contenido de ficha:** debe reutilizar la procedencia y limitaciones ya documentadas; no inventar datos, métricas ni cobertura.
- **320 px:** el menú y la botonera deben fluir; se prioriza claridad sobre una sola fila.
- **Tests existentes:** el contrato DOM cambia para Explorar y Mediciones; hay que actualizarlos en la misma PR.

## Checklist del validador

- [ ] La implementación se mantiene dentro del alcance de esta feature.
- [ ] Los escenarios de aceptación se cumplen.
- [ ] La separación aplicación / herramienta de vista / herramienta de operación es real y verificable.
- [ ] No se publican aplicaciones no implementadas ni límites geográficos inventados.
- [ ] La configuración de vista se aplica y se restaura.
- [ ] La evidencia de verificación está registrada.
- [ ] `feature_list.json` y `PROGRESS.md` reflejan el estado real.
- [ ] Los gates de calidad se ejecutaron y pasaron.
- [ ] No se han cambiado cálculos, CRS, unidades ni picking PNOA.
- [ ] No se ha añadido comportamiento no relacionado.
