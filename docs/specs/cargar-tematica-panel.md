# Especificación: cargar una temática completa desde el panel Catálogo

## Feature de origen

- id: `cargar-tematica-panel`
- Issue: [#317](https://github.com/sigdeletras/qurtuba-geohub/issues/317)
- area: `visor`
- depends_on: [`explorar-tema-visor`, `gemelo-dashboard`]
- status: `not_started`
- nivel: L1 (amplía una capacidad existente; sin cambios de datos, CRS, mediciones, pipeline ni arquitectura)
- estado de especificación: decisiones de alcance confirmadas por el mantenedor el 2027-01-01; la especificación se aprueba con la integración de su PR
- skill: `feature-spec`

El Issue se limitaba al Gemelo urbano. El mantenedor amplió el alcance al Explorador el 2027-01-01. Las dos aplicaciones comparten el panel Catálogo, así que es una sola implementación.

## Objetivo

Desde el panel Catálogo del Explorador (`visor.html`) y del Gemelo urbano (`gemelo.html`), el visitante elige una temática y la carga entera con un botón. Las capas principales quedan visibles y el resto, apagadas y sin descargar. También puede retirarla de una vez.

## No objetivos

- Indicadores o cálculos sobre los recursos (#318).
- Conjuntos definidos por el usuario o carga de un dataset completo.
- Aceptar `?tematica=` en el Gemelo urbano, que hoy lo ignora por contrato, o añadir otros parámetros de enlace.
- Enlazar al Gemelo desde `catalogo.html`.
- Cambiar los GeoJSON, `index.json`, la simbología o el pipeline.
- La Vista aérea 3D, que no tiene catálogo.

**Parada:** si hace falta tocar `public/data/`, el pipeline, un ADR o una dependencia, detenerse y consultar.

## Job story

Cuando estudio una zona en el mapa, quiero añadir de una vez los recursos de un tema, para verlos juntos sin buscarlos uno a uno ni perder lo que ya tengo cargado.

Visitante anónimo, sin cuentas ni almacenamiento.

## Diseño

### 1. Selector de temática

La lista «Temática» sale del desplegable «Filtros» y queda siempre visible bajo el buscador. Sigue siendo el mismo filtro de resultados, con la opción inicial «Todas», y «Limpiar filtros» también la restablece. No se añade una segunda lista.

### 2. Bloque de la temática

Con una temática elegida aparece un bloque entre el formulario y el recuento de resultados. Con «Todas», el bloque no existe. Sus cifras se refieren siempre a la temática completa, aunque haya texto de búsqueda u otros filtros.

| Situación | Texto | Botones |
|---|---|---|
| Ningún recurso en la lista | «33 recursos: 9 visibles al cargar (2,2 MB) y 24 apagados.» | «Cargar temática» |
| Algunos en la lista | «5 de 33 recursos ya cargados.» | «Cargar los 28 restantes», «Quitar temática» |
| Descargando | «Cargando la temática…» | El de carga, con `aria-disabled`; «Quitar temática» |
| Todos en la lista | «Temática cargada: 33 recursos.» | «Quitar temática» |

- El peso es la suma de `bytes` de los recursos que se van a descargar, en MB con un decimal («menos de 0,1 MB» por debajo). Se omite lo que ya esté en caché.
- «Apagados» se omite si es cero. Singular y plural correctos.
- El nombre accesible de cada botón incluye la temática: «Cargar temática: Movilidad y transporte».
- El texto del bloque no es una región viva: los anuncios van a `#viewer-status`.

### 3. Qué hace «Cargar temática»

1. Añade a la lista los recursos de `capasDeTema` que falten, **encima** de los existentes y en el orden de esa función (puntos, líneas y polígonos, con las principales primero en cada grupo).
2. Las principales entran visibles y se descargan en paralelo. Las demás entran apagadas, sin petición de red.
3. Un recurso que ya estaba en la lista conserva posición, visibilidad y simbología, también si es principal y está apagado.
4. Un recurso que se está cargando con su propio botón «Cargar» se omite: lo añade su propia petición. Si se incluyera, podría acabar dibujado y marcado como apagado.
5. **No mueve la cámara**, en ninguna de las dos aplicaciones. Es la regla actual de «Cargar» en este panel. `?tematica=` conserva su encuadre.
6. En el Gemelo no cambian ámbito, temática de los edificios, selección, ficha ni cifras.
7. Si la lista estaba vacía, se abre «Cargados» como ya ocurre al cargar el primer recurso, con el mismo tratamiento del foco, pero sin esperar a las descargas. Si no, el panel sigue abierto y el foco permanece en el bloque.

### 4. Qué hace «Quitar temática»

Retira de la lista todos los recursos de la temática, también los que se cargaron sueltos, y no toca los demás. No pide confirmación: los datos siguen en caché, pero se pierde la simbología personalizada, igual que con «Quitar». Si se retira el recurso cuya tabla está abierta, la tabla se cierra. Las descargas en curso terminan en caché y la capa no reaparece. El foco pasa a «Cargar temática».

### 5. Anuncios

Un solo mensaje por acción en `#viewer-status`, sin mensajes por recurso:

- al empezar: «Cargando la temática «Movilidad y transporte»…»;
- al terminar: «Temática «Movilidad y transporte» cargada: 9 recursos visibles y 24 apagados.» y, si procede, «No se pudieron cargar: …». Cuenta solo los recursos añadidos por esta acción;
- al quitar: «Temática «Movilidad y transporte» retirada: 33 recursos.».

Si se quita antes de que termine la carga, el mensaje final de carga no se emite.

### 6. Enlaces

No cambia el contrato de `compartir-vista`. Cargar o quitar una temática es un cambio de capas: la barra escribe `catalogo` y `ocultas` y, en el Explorador, retira `tematica`. «Compartir» reproduce la misma lista en ambas aplicaciones.

### 7. Paradas de autobús

`dera-transportes-comunicaciones/t09-09-paradaautobus` (197 puntos, 71 kB) pasa a ser principal de «Movilidad y transporte», que queda con 9 principales de 33 recursos. Conserva su estilo `rojo/rombo`: está entre los ocho colores distinguibles y ningún otro punto principal del tema lo usa. El cambio afecta también a `visor.html?tematica=movilidad-transporte`.

## Criterios de aceptación

1. **Cargar en ambas aplicaciones.** Given el Explorador o el Gemelo con la lista vacía, When elijo una temática y pulso «Cargar temática», Then la lista, el orden y la visibilidad son los de `capasDeTema`, para las 15 temáticas.
2. **Descarga diferida.** Given esa carga, Then solo se piden los GeoJSON de las principales; con «Callejero y direcciones» no se piden `portalpk` ni `tramo`.
3. **Conservar lo cargado.** Given dos recursos del tema ya en la lista, uno con color cambiado y otro apagado, y uno de otro tema, When cargo la temática, Then los tres conservan posición relativa, estilo y visibilidad, ninguno se duplica y los nuevos quedan encima.
4. **Carga simultánea.** Given un recurso no principal que se está cargando con «Cargar», When cargo su temática, Then hay una sola petición y queda en la lista una vez, visible y dibujado.
5. **Cámara y contexto.** When cargo o quito una temática, Then no se llama a `fitBounds`, `easeTo` ni `flyTo`. En el Gemelo se conservan además ámbito, temática de edificios, selección, ficha e indicadores, en 2D y 3D.
6. **Fallo parcial.** Given una principal cuya descarga falla, Then queda apagada con su aviso y se puede reintentar, las demás se dibujan y el mensaje final la nombra.
7. **Quitar.** Given dos temáticas cargadas, When quito una, Then desaparecen sus recursos de lista y mapa, la otra no cambia y se cumple el apartado 4, también con descargas en curso.
8. **Bloque.** Se cumplen los textos y botones de cada fila del apartado 2, también al quitar recursos desde «Cargados» o al cambiar de temática durante una carga.
9. **Anuncios.** Cada acción emite solo los mensajes del apartado 5. Given `?tematica=` todavía descargando, When cargo otra temática, Then cada resumen cuenta solo sus recursos.
10. **Enlace.** Given una temática cargada en cada aplicación, When abro el enlace de «Compartir», Then se reproducen capas, orden y visibilidad. En el Explorador, `tematica` desaparece de la barra al cargar otra.
11. **Teclado y pantallas.** La temática se elige, carga y quita solo con teclado, con foco visible y áreas de 44 px. El foco sobrevive a los repintados. Sin desbordamiento horizontal ni errores propios en consola a 320, 375, 768 y 1280 px; en el Gemelo, también con el menú «Herramientas» de la composición estrecha.
12. **Filtro.** La lista «Temática» filtra como antes, junto con el texto y los demás filtros, y elegirla no carga nada por sí sola.
13. **Comandos.** `npm run check`, `npm run build` y `./init.sh` terminan bien.

## Investigación del repositorio

Inspeccionado en `master` (`a20f20e`):

- `src/viewer-catalog-panels.ts`: `renderCatalogoPaneles`, `renderFiltros`, `pintarResultados` y el manejador de «Cargar», que pasa `encuadrar: false` y abre «Cargados» si la lista estaba vacía.
- `src/viewer-catalog-layers.ts`: `cargarVarias` ya registra a la vez, descarga solo las visibles y devuelve las fallidas sin anunciar.
- `src/catalogo-presentacion.ts`: `capasDeTema`, `PRINCIPALES` y tabla de estilos (`*` marca las principales).
- `src/viewer.ts`: `abrirCapasIniciales`, `sincronizarUrlCatalogo` y `resumenApertura`. `src/viewer-share.ts`: `tematica` solo se lee con `app.id === "explorador"`.
- `src/viewer-gemelo-dashboard.ts`: usa los mismos `renderCatalogoToggles` y `renderCatalogoPaneles`.
- Specs `explorar-tema-visor`, `compartir-vista` y `gemelo-dashboard`.

Catálogo actual: 29 conjuntos, 187 recursos y 15 temáticas; cada conjunto tiene una sola temática. Peso en MB, sin comprimir, antes del apartado 7:

| Temática | Recursos | Visibles | MB visibles | MB apagados |
|---|---|---|---|---|
| Equipamientos y servicios | 42 | 8 | 0,3 | 0,3 |
| Movilidad y transporte | 33 | 8 | 2,1 | 2,2 |
| Medio ambiente y zonas verdes | 2 | 1 | 3,5 | 0,2 |
| Callejero y direcciones | 3 | 1 | 4,2 | 39,6 |
| Turismo | 9 | 2 | 6,0 | 0,3 |

Carencias:

- `cargarVarias` añade al final de la lista y no excluye las referencias con una carga individual en curso.
- El resumen de `?tematica=` cuenta toda la lista al terminar, no solo lo que abrió (criterio 9).
- `quitar` emite un mensaje por recurso; no hay retirada conjunta.
- No hay E2E persistente: se cubre con Vitest y comprobación manual en navegador.

## Enfoque técnico

1. **Gestor.** `cargarVarias` recibe la opción `encima` y omite las referencias en `cargando`. Nuevo `quitarVarias(refs)`, silencioso, que reutiliza `quitarDelMapa` y `olvidar` y llama una vez a `onChange`.
2. **Estado derivado.** La situación del bloque se calcula al pintar con `gestor.capas()` y `estadoDescarga`. «Descargando» significa que alguna capa visible de la temática está en `cargando`. No se guarda «temática cargada» en otro sitio.
3. **Panel.** Función pura `renderBloqueTematica(...)`, comprobable sin DOM, y su repintado en `refrescar`, con el foco conservado como en `pintarResultados`.
4. **Resumen.** Extraer `resumenApertura` a una función que reciba las referencias de la acción. La apertura por enlace la usa con las suyas.
5. **Una implementación.** Sin ramas por `app.id`: el panel es el mismo en las dos aplicaciones.

## Cambios previstos

| Archivo | Cambio |
|---|---|
| `src/viewer-catalog-layers.ts` | `encima`, exclusión de cargas en curso, `quitarVarias` |
| `src/viewer-catalog-panels.ts` | Lista fuera de «Filtros», bloque y acciones |
| `src/viewer.ts` | Resumen por referencias |
| `src/catalogo-presentacion.ts` | Paradas de autobús como principal (lista y `*` de la tabla) |
| `src/viewer-apps.ts` | Ficha de las dos aplicaciones: carga por temática |
| `src/style.css` | Bloque de temática |
| `src/*.test.ts` | Pruebas nuevas y adaptadas |

Tests que cambian por el alcance: el recuento de principales de `catalogo-presentacion.test.ts` pasa de 63 a 64; los de filtros del panel, si dependen de que «Temática» esté dentro del desplegable; y el snapshot del Gemelo, si cambia el marcado estático.

## Impacto visual

Hay interfaz, según `DESIGN.md`: se usan los controles y tokens actuales, sin colores nuevos ni maqueta previa. El bloque debe dejar visible al menos el principio de los resultados a 375 × 667 px.

## Documentación duradera

- `docs/specs/explorar-tema-visor.md`: nota de vigencia sobre la nueva principal de Movilidad.
- `docs/specs/visor-capas-catalogo-gestion.md`: nota sobre la carga y retirada por temática.
- `README.md`: actualizar si describe la carga de recursos uno a uno.
- `docs/specs/compartir-vista.md`, `DESIGN.md`, `CONTEXT.md`, `AGENTS.md` y ADR: no necesario; no cambian el contrato de enlaces, los tokens, el vocabulario ni la arquitectura.
- `PROGRESS.md` y `feature_list.json`: estado y evidencias.

## Tareas de implementación

- [ ] 1. Confirmar las dependencias y ejecutar `./init.sh`.
- [ ] 2. Gestor: `encima`, exclusión de cargas en curso y `quitarVarias`, con tests (criterios 3, 4, 6 y 7).
- [ ] 3. Resumen por referencias en la apertura por enlace (criterio 9).
- [ ] 4. Panel: lista visible, bloque, acciones, foco y anuncios (criterios 1, 2, 5, 8, 9, 11 y 12).
- [ ] 5. Paradas de autobús como principal.
- [ ] 6. Enlaces en las dos aplicaciones (criterio 10).
- [ ] 7. Textos, documentación, navegador y evidencias (criterios 11 y 13).

## Verificación

- Gestor: Vitest en `viewer-catalog-deferred.test.ts`, con `fetch` controlado para las carreras de los criterios 4 y 7.
- Panel: Vitest en `viewer-catalog-panels.test.ts`, con un caso por fila del apartado 2, foco y anuncios.
- Integración: `viewer.test.ts` (Explorador) y `viewer-gemelo-dashboard.test.ts` (Gemelo), con las 15 temáticas en al menos una de ellas y Movilidad y Callejero en ambas.
- Navegador, con `npm run preview`: Movilidad, Equipamientos y Callejero en las dos aplicaciones, a los cuatro anchos; en el Gemelo, 2D y 3D. Revisar la red, la consola y el recorrido con teclado.
- Validación independiente: no obligatoria por ser L1. Se recomienda una revisión de la PR centrada en las carreras de descarga.

## Evidencias

Nombres de tests por criterio, salida de los comandos, peticiones de red al cargar «Callejero y direcciones» y capturas de ambas aplicaciones a 375 y 1280 px.

## Riesgos

- **Legibilidad (medio).** Varias temáticas a la vez saturan el mapa, y los polígonos de la última pueden cubrir puntos anteriores. Se puede reordenar, apagar o quitar; no se fija un máximo.
- **Rendimiento en el Gemelo (medio).** Las capas se suman al LOD1. Comprobar la fluidez en 3D con Movilidad y Equipamientos cargadas.
- **Enlaces largos (bajo).** Con Movilidad o Equipamientos, el enlace ronda los 3.000 caracteres según `explorar-tema-visor`; dos temáticas lo alargan más. Algunas aplicaciones de mensajería podrían recortarlo.
- **Coincidencia con otras tareas.** #269 y #304 tocan los mismos módulos. Conviene no implementarlas a la vez.

## Decisiones del mantenedor

Confirmadas el 2027-01-01 mediante cuestionario:

1. La lista «Temática» sale de «Filtros» y sirve para filtrar y para cargar.
2. Cargar una temática no mueve la cámara tampoco en el Explorador, a diferencia de abrirla desde `catalogo.html`.
3. «Quitar temática» retira también los recursos de ese tema cargados sueltos, sin confirmación.
4. El Gemelo sigue ignorando `?tematica=`.
5. Las paradas de autobús de DERA pasan a principales también en el Explorador.

## Modelo recomendado para implementar

`sonnet` (`claude-sonnet-5-6`), effort `medium`: el gestor ya resuelve la descarga diferida y el alcance es acotado. Subir a effort `high` si fallan las carreras de los criterios 4 o 7, y a `opus` (`claude-opus-5-6`), effort `medium`, si siguen fallando tras dos correcciones.

## Lista del validador

- [ ] Los 13 criterios se cumplen y tienen evidencia en las dos aplicaciones.
- [ ] No hay ramas por aplicación en el panel ni estado duplicado de «temática cargada».
- [ ] Ni cargar ni quitar mueven la cámara.
- [ ] `git diff` no toca `public/data/`, `data-pipeline/`, `docs/adr/` ni `package*.json`.
- [ ] `?tematica=` y los enlaces existentes se comportan igual, salvo la nueva principal de Movilidad.
- [ ] Sin alcance añadido.
