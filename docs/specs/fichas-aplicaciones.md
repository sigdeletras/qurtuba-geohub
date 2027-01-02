# Especificación: fichas de aplicación más claras, con versión e historial

## Feature de origen

- id: `fichas-aplicaciones`
- Origen: `ideas.md`, «Fichas de aplicaciones» (2 de enero de 2027). Issue: [#351](https://github.com/sigdeletras/qurtuba-geohub/issues/351)
- area: `plataforma`
- depends_on: [`separacion-tres-aplicaciones`]
- status: `not_started`
- nivel: L1 (mejora una página existente; sin cambios de datos, CRS, mediciones, pipeline, dependencias ni arquitectura)
- estado de especificación: decisiones de alcance confirmadas por el mantenedor el 2027-01-02; la especificación se aprueba con la integración de su PR
- skill: `feature-spec`
- cambios del 2027-01-02, fijados en el Issue #351 aprobado: la regla de `AGENTS.md` (P5) sale de esta feature, el mantenedor lee los textos en la PR y el filtro por zona dibujada (#355, ya integrado) pasa de «Planificado» al historial

## Objetivo

Quien abre la ficha de una aplicación (`ficha.html?app=<id>`) entiende en menos de un minuto qué puede hacer con ella, cómo y con qué límites, sin conocer vocabulario SIG. También sabe qué versión está publicada, qué ha cambiado y qué está planificado o solo propuesto.

Según el mantenedor (2027-01-02), las fichas tienen mucha información y sus apartados son correctos, pero no resultan claras. Por eso **los seis apartados se conservan**: cambian la redacción, la jerarquía y la cantidad de texto visible.

## No objetivos

- Cambiar las aplicaciones, sus barras de herramientas o las tarjetas de la portada.
- Mostrar la versión dentro de los visores.
- Fichas de dataset (`catalogo.html`) o de edificio.
- Versionar los datos: cada recurso ya declara su fecha. La actualización diaria de OPEN RTA no cambia la versión.
- Etiquetas de Git, GitHub Releases, cambios en `package.json` o un historial generado desde los commits.
- Fechas de entrega para lo planificado.
- Modificar `AGENTS.md`: la regla de P5 se tramita en otra PR.
- Eliminar `EDIFICIOS_NOROESTE.contenidoFicha`, salvo la parte que deje de usarse (ver «Enfoque técnico»).

**Parada:** si hace falta una dependencia, una petición de red desde la ficha o cambiar un ADR, detenerse y consultar.

## Job story

Cuando dudo si una aplicación me sirve, quiero ver qué tareas resuelve y en qué estado está, para decidir si la abro y saber qué puedo esperar de ella.

Visitante anónimo, sin cuentas ni almacenamiento.

## Diseño

### 1. Estructura

Cabecera: nombre, lema, resumen de una o dos frases y la línea «Versión 2027.01.02 · [Historial de cambios]», con enlace interno a su sección. Después, las acciones actuales.

| Apartado | Cómo queda |
|---|---|
| Qué permite | Lista de tareas que empiezan por infinitivo, en lugar de un párrafo |
| Cómo se usa | Los pasos de cada tarea, bajo un `h3` con su mismo nombre |
| Vistas y herramientas | Igual, con nombres sin siglas ni términos técnicos |
| Alcance | De dos a cuatro frases: qué zona cubre y qué no incluye. El resto, en «Detalle técnico» |
| Datos y procedencia | Una línea por fuente: qué aporta, organismo y licencia. El resto, en «Detalle técnico» |
| Limitaciones | Lo que puede llevar a interpretar mal un resultado, con su consecuencia. El resto, en «Detalle técnico» |
| Historial de cambios | Nuevo (apartado 4) |
| Próximos pasos | Nuevo (apartado 5) |

«Qué permite», «Cómo se usa», el historial y los próximos pasos ocupan todo el ancho; el resto conserva las dos columnas.

«Detalle técnico» es un `<details>` cerrado al final del apartado. Ninguna limitación, advertencia de precisión o datum, ni licencia se elimina. Las que afectan a cómo se interpreta un resultado quedan visibles, no dentro del desplegable.

### 2. Redacción

Reglas para el texto visible, fuera de «Detalle técnico»:

- Una idea por frase y 25 palabras como máximo por elemento de lista.
- Sin siglas ni jerga: no aparecen LOD1, datum, EPSG, UTM, WMTS, GeoJSON, tileset, extrusión, cuantiles, co-registro, `BuildingPart` ni nombres de campos. Se admiten los nombres propios de las fuentes (Catastro, PNOA, IGN), explicados la primera vez.
- Cada control se nombra como aparece en la aplicación.
- No se explica la historia interna del proyecto ni por qué se construyó así.
- Entre 200 y 450 palabras visibles por ficha, sin contar historial ni próximos pasos.

Ejemplos, del Gemelo urbano:

| Hoy | Propuesta |
|---|---|
| «Un volumen por edificio: 2.198 con altimetría válida de 2.210 candidatos (1.370 de 1.377 en Noroeste, 386 de 387 en Santa Cruz y 442 de 446 en Las Quemadas); 12 quedan fuera por no tener ninguna parte con altura y cota.» | Visible: «Incluye 2.198 edificios. Faltan 12, porque no hay datos de su altura.» El desglose, en «Detalle técnico» |
| «La extrusión relativa no incorpora la pendiente del terreno y no sustituye a un levantamiento.» | «Los edificios se dibujan sobre un terreno plano, sin la pendiente real. No sirven para medir alturas con precisión.» |
| «Las mediciones 2D son planimétricas: no incorporan altura, pendiente ni volumen…» | «Las medidas se toman sobre el plano: no tienen en cuenta cuestas ni alturas.» |

Tareas de cada aplicación:

| Aplicación | Tareas |
|---|---|
| Explorador | Encontrar un lugar · Ver datos abiertos en el mapa · Abrir un tema completo · Consultar la tabla y cambiar el estilo de un recurso · Medir en planta · Cambiar el mapa base · Compartir la vista |
| Gemelo urbano | Resumir un ámbito · Filtrar edificios desde los gráficos · Filtrar edificios por una zona · Colorear los edificios por temática · Consultar un edificio · Alternar entre 2D y 3D · Añadir datos del catálogo · Medir en planta · Encontrar un lugar · Cambiar el mapa base · Compartir la vista |
| Vista aérea 3D | Recorrer la ciudad en 3D · Encontrar un lugar en la zona cubierta · Consultar una coordenada · Compartir la vista |

Cada tarea tiene de uno a tres pasos.

### 3. Versión

El identificador es la fecha del último cambio publicado en esa aplicación, con el formato `AAAA.MM.DD`. Se calcula a partir del historial: no se escribe en ningún otro sitio. Cada aplicación tiene la suya. Dos cambios del mismo día comparten versión.

### 4. Historial de cambios

- Entradas por fecha, de la más reciente a la más antigua. Cada cambio lleva un tipo escrito («Novedad», «Mejora» o «Corrección»), una frase para el visitante y un enlace a su PR en GitHub.
- Se ven las tres fechas más recientes; las demás, en un `<details>` «Ver cambios anteriores».
- **Entra** lo que el visitante puede notar en esa aplicación. **No entran** refactorizaciones, pruebas, documentación ni cambios de la portada.
- La fecha es la de integración en `master`, que es la que dispara la publicación.
- Empieza el 2026-12-06, con la primera versión del visor. Hasta el 2026-12-28 había un solo visor (ADR 0012): los cambios anteriores se resumen y se asignan a la aplicación que hoy tiene esa función. Una nota lo indica: «Hasta el 28 de diciembre de 2026, las tres aplicaciones eran un único visor».

Contenido inicial, comprobado con la fecha de integración de cada PR:

| Fecha | Cambio | PR | Explorador | Gemelo | Vista aérea |
|---|---|---|---|---|---|
| 2027-01-02 | Corrección: el doble toque y la pulsación larga seleccionan el edificio correcto | #356 | | ✓ | |
| 2027-01-02 | Novedad: filtrar edificios por una zona dibujada | #355 | | ✓ | |
| 2027-01-02 | Novedad: filtrar edificios desde los gráficos | #348 | | ✓ | |
| 2027-01-02 | Corrección: la tabla muestra filas con el móvil apaisado | #340 | ✓ | ✓ | |
| 2027-01-01 | Novedad: panel de indicadores y gráficos por ámbito, también en móvil | #310, #312 | | ✓ | |
| 2027-01-01 | Corrección: panel lateral en móvil apaisado y selección de edificios con un toque | #324, #327 | | ✓ | |
| 2027-01-01 | Novedad: oferta turística de OPEN RTA en el catálogo | #313 | ✓ | ✓ | |
| 2027-01-01 | Mejora: iconos comunes en los controles | #328 | ✓ | ✓ | ✓ |
| 2026-12-31 | Novedad: abrir un tema completo desde el catálogo | #297 | ✓ | | |
| 2026-12-31 | Mejora: cada recurso del catálogo tiene su propio color y símbolo | #297 | ✓ | ✓ | |
| 2026-12-31 | Novedad: indicadores calculados por ámbito | #300 | | ✓ | |
| 2026-12-30 | Corrección: foco, tamaño de los controles táctiles y avisos | #272, #284 | ✓ | ✓ | ✓ |
| 2026-12-28 | Novedad: compartir la vista mediante enlace | #230 | ✓ | ✓ | ✓ |
| 2026-12-28 | Novedad: etiquetas, formas y tramas en los recursos | #229 | ✓ | ✓ | |
| 2026-12-28 | Novedad: publicación como aplicación propia | #221, #224 | ✓ | ✓ | ✓ |
| 2026-12-27 | Novedad: edificios de Santa Cruz y Las Quemadas | #210 | | ✓ | |
| 2026-12-27 | Novedad: año de construcción, portal, barrio y distrito de cada edificio | #196, #206 | | ✓ | |
| 2026-12-26 | Novedad: recursos de DERA y del callejero (CDAU) en el catálogo | #183, #188, #192 | ✓ | ✓ | |
| 2026-12-18 | Novedad: cargar recursos del catálogo en el mapa | #167, #172 | ✓ | ✓ | |
| 2026-12-14 | Novedad: edificios en 3D del distrito Noroeste | #127 | | ✓ | |
| 2026-12-14 | Novedad: elegir el mapa base | #129 | ✓ | ✓ | |
| 2026-12-14 | Corrección: cabecera, barra y paneles en el móvil | #132 | ✓ | ✓ | ✓ |
| 2026-12-11 | Mejora: copiar resultados del buscador y abrirlos en el Catastro | #98, #99 | ✓ | ✓ | ✓ |
| 2026-12-10 | Novedad: buscador de direcciones y referencias catastrales | #83 | ✓ | ✓ | ✓ |
| 2026-12-07 | Novedad: mediciones en planta | #44 | ✓ | ✓ | |
| 2026-12-07 | Novedad: consultar coordenadas sobre la malla 3D | #49 | | | ✓ |
| 2026-12-06 | Novedad: primera versión del visor, en 2D y 3D | #9 | ✓ | | ✓ |

El implementador comprueba en cada PR las aplicaciones marcadas y añade lo que se integre antes de su propia rama. La publicación como aplicación propia es de #221 para el Gemelo, de #224 para la Vista aérea y de ambas para el Explorador.

### 5. Próximos pasos

Dos listas separadas, con encabezado y explicación propios. La diferencia se entiende sin color ni iconos.

- **Planificado.** «Tiene alcance aprobado. Sin fecha comprometida.» Solo entra lo que tiene una feature en `feature_list.json` con estado `not_started` o `in_progress` y una especificación aprobada. Enlaza a la especificación.
- **En estudio.** «Ideas sin aprobar: pueden cambiar o no hacerse.» Enlaza a su Issue si existe o, si no, a `ideas.md`.

Una lista vacía se sustituye por «Nada planificado por ahora.» o «Ninguna idea registrada por ahora.».

| Aplicación | Planificado | En estudio |
|---|---|---|
| Explorador | Cargar una temática completa desde el panel Catálogo (`cargar-tematica-panel`) · Ver qué hay a una distancia a pie (`area-influencia-herramienta`) | Añadir servicios WMS · Imprimir y exportar a PDF · Descargar un proyecto para QGIS |
| Gemelo urbano | Cargar una temática completa (`cargar-tematica-panel`) · Indicadores de recursos por ámbito (`indicadores-recursos-ambito`) · Ver qué hay a una distancia a pie (`area-influencia-herramienta`) | Población por barrios |
| Vista aérea 3D | — | Mediciones sobre fachada |

La frase «Las mediciones sobre fachada podrán llegar más adelante…» pasa de las limitaciones de la Vista aérea 3D a «En estudio». En limitaciones queda que hoy no se pueden hacer.

### 6. Ficha general

`ficha.html` sin parámetro añade la versión de cada aplicación. Su introducción menciona las tres: hoy omite la Vista aérea 3D.

## Criterios de aceptación

1. **Apartados.** Given `ficha.html?app=<id>` de cada aplicación, Then aparecen los ocho apartados en el orden del diseño, y «Qué permite» y «Cómo se usa» recogen las tareas del apartado 2 con los mismos nombres.
2. **Cobertura.** Given el registro de aplicaciones, Then cada módulo de una aplicación está asociado al menos a una de sus tareas, y ninguna tarea cita un módulo que la aplicación no tiene. Un test lo impide.
3. **Filtros del Gemelo.** Given la ficha del Gemelo urbano, Then explica cómo filtrar desde los gráficos y por una zona dibujada, y cómo quitar los filtros.
4. **Claridad.** Un test comprueba, en el texto visible de las tres fichas, el máximo de 25 palabras por elemento, el total de 200 a 450 palabras y la ausencia de los términos excluidos. Antes de integrar, el mantenedor lee las tres fichas y confirma que se entienden.
5. **Sin pérdidas.** Given las limitaciones, el alcance y las fuentes actuales, Then todas siguen en la ficha, visibles o en «Detalle técnico», incluidas `LOD1_DATUM_NOTE` y las licencias. Quedan visibles que las medidas son en planta, que los volúmenes son aproximados y que la Z de PNOA no es una altitud.
6. **Versión.** Given un historial, Then la versión coincide con su fecha más reciente, y añadir una entrada la actualiza sin tocar otro archivo.
7. **Historial.** Then las fechas son válidas, no futuras respecto al día de la prueba y van en orden descendente; cada cambio tiene tipo, texto y al menos una PR. Con más de tres fechas aparece «Ver cambios anteriores», que se abre con teclado, igual que «Detalle técnico».
8. **Planificado veraz.** Given una entrada planificada, Then un test comprueba que su feature existe en `feature_list.json`, que su estado es `not_started` o `in_progress` y que su especificación existe. Cuando la feature pasa a `passing` o `accepted`, el test falla e indica que hay que moverla al historial.
9. **Distinción.** «Planificado» y «En estudio» son listas con encabezado propio y su explicación; una lista vacía muestra su texto.
10. **Enlaces antiguos.** `?app=mediciones`, `?app=edificios-noroeste`, `?cap=` y un identificador desconocido se comportan como hoy.
11. **Accesibilidad y anchos.** Jerarquía `h1`–`h3` sin saltos, fechas en `<time datetime>`, foco visible y enlaces con texto que identifica su destino («PR #348», no «ver»). Sin desbordamiento horizontal a 320, 375, 768 y 1280 px, ni errores en consola.
12. **Sin red.** La ficha no hace peticiones a GitHub ni a otros servicios, y `feature_list.json` no entra en el paquete publicado.
13. **Comandos.** `npm run check`, `npm run build` y `./init.sh` terminan bien.

## Investigación del repositorio

Inspeccionado en `master` (`665e655`):

- `src/viewer-apps.ts`: tipo `FichaAplicacion`, textos de las tres fichas, `APLICACIONES` y `ETIQUETA_MODULO`, que usa `ficha.ts`.
- `src/ficha.ts`, `src/ficha-main.ts`, `ficha.html` y `src/ficha.test.ts`: la página se genera en el navegador a partir del registro.
- `src/viewer-capabilities.ts`: `EDIFICIOS_NOROESTE.contenidoFicha`, del modelo anterior al ADR 0012.
- `src/style.css`: bloque `.sheet-*`, compartido en parte con `origen.html`.
- `feature_list.json`, `ideas.md`, Issues abiertos, y las PR citadas en el apartado 4 del diseño.
- `.github/workflows/deploy-pages.yml`: publica al integrar en `master`.

Texto actual de cada ficha, medido el 2027-01-02 sin contar «Vistas y herramientas»:

| Ficha | Palabras | Elementos de más de 30 palabras | Elemento más largo |
|---|---|---|---|
| Explorador | 375 | 2 de 20 | 34 |
| Gemelo urbano | 799 | 10 de 28 | 72 |
| Vista aérea 3D | 331 | 2 de 16 | 34 |

Carencias:

- **La ficha del Gemelo no menciona los filtros de #348.** Esa PR actualizó `EDIFICIOS_NOROESTE.contenidoFicha.comoSeUsa`, pero `FICHA_GEMELO` tiene su propia lista y no usa ese texto.
- `FICHA_GEMELO` reutiliza el alcance, los datos y las limitaciones descartando frases con `includes(...)`: si cambia la redacción, el filtro deja de actuar sin avisar.
- No hay versión visible, historial ni etiquetas de Git. `package.json` está en `0.1.0` y es privado.
- No hay E2E persistente: se cubre con Vitest y comprobación manual en navegador.

## Enfoque técnico

1. **Contenido aparte.** Nuevo `src/fichas-aplicaciones.ts` con los textos de las tres fichas. `viewer-apps.ts` lo cargan los visores, y estos no necesitan el historial. El registro deja de tener `ficha`; `ficha.ts` lo obtiene con `getFichaAplicacion(id)`.
2. **Tipos.**

   ```ts
   type Tarea = { titulo: string; pasos: string[]; modulos: ModuloId[] };
   type Apartado = { visible: string[]; detalle?: string[] };
   type Cambio = { tipo: "novedad" | "mejora" | "correccion"; texto: string; pr: number[] };
   type EntradaHistorial = { fecha: string; cambios: Cambio[] };
   type Planificado = { texto: string; feature: string };
   type EnEstudio = { texto: string; issue?: number };
   ```

   `FichaAplicacion` queda con `resumen`, `tareas`, `alcance`, `datos` y `limitaciones` (de tipo `Apartado`), `historial`, `planificado` y `enEstudio`.
3. **Versión derivada.** `versionDeFicha(ficha)` devuelve la fecha mayor con puntos. Sin constante aparte.
4. **Gemelo.** Los textos de alcance, datos y limitaciones se escriben completos en la ficha nueva y desaparecen los filtros por `includes`. Las cifras que hoy comprueba `lod1-ambitos.test.ts` se comprueban sobre la ficha pública. De `EDIFICIOS_NOROESTE.contenidoFicha` se retira solo lo que no use ningún otro módulo ni validación.
5. **Pruebas contra el backlog.** El test lee `feature_list.json` con `node:fs`; el código publicado no lo importa.
6. **Enlaces.** La URL del repositorio sale de `REPOSITORIO_URL`, en `src/site-links.ts`.

## Cambios previstos

| Archivo | Cambio |
|---|---|
| `src/fichas-aplicaciones.ts` | Nuevo: contenido, tipos, `getFichaAplicacion`, `versionDeFicha` |
| `src/fichas-aplicaciones.test.ts` | Nuevo: criterios 2, 4, 6, 7 y 8 |
| `src/ficha.ts`, `src/ficha.test.ts` | Estructura nueva y pruebas de cada sección |
| `src/viewer-apps.ts`, `src/viewer-apps.test.ts` | Salen los textos y `ficha`; `ETIQUETA_MODULO`, con nombres claros |
| `src/viewer-capabilities.ts` y pruebas | Retirar textos sin uso |
| `src/style.css` | Apartados a todo el ancho, «Detalle técnico», historial y próximos pasos |

## Impacto visual

Hay interfaz, según `DESIGN.md`: se usan los estilos `.sheet-*` y los tokens actuales, sin colores nuevos. El tipo de cambio es texto, no una insignia de color. La voz sigue la regla de `DESIGN.md` (#334): impersonal, con «tú» para quien lee. No hace falta maqueta previa.

## Documentación duradera

- `AGENTS.md`: no se modifica. La regla de P5 se tramita en otra PR.
- `DESIGN.md`: describir la estructura de la ficha; su línea actual sobre `ficha.html` habla del «visor único», anterior al ADR 0012.
- `CONTEXT.md`: revisar el término «Ficha», que hoy se refiere a los experimentos.
- `ideas.md`: enlazar la idea con esta especificación.
- `README.md`, ADR y otros: no necesario.
- `PROGRESS.md` y `feature_list.json`: estado y evidencias.

## Tareas de implementación

- [x] 1. Comprobar qué PR se han integrado desde `665e655` y ejecutar `./init.sh`.
- [x] 2. Crear `fichas-aplicaciones.ts` con tipos, funciones y pruebas (criterios 2, 4, 6, 7 y 8).
- [x] 3. Reescribir las tres fichas, empezando por la del Gemelo, la más densa. El mantenedor las lee en la PR. Comparar cada texto con el actual (criterios 3, 4 y 5).
- [x] 4. Completar historial y próximos pasos.
- [x] 5. Cambiar `ficha.ts` y estilos (criterios 1, 9, 10 y 11).
- [x] 6. Limpiar textos sin uso en `viewer-apps.ts` y `viewer-capabilities.ts`.
- [x] 7. Documentación, navegador y evidencias (criterios 11, 12 y 13).

## Verificación

- Vitest para los criterios 1 a 10.
- Navegador, con `npm run preview`: las tres fichas, la general y una desconocida, a los cuatro anchos; recorrido con teclado, consola y red.
- Seguir en cada aplicación los pasos de cada tarea y comprobar que los controles se llaman igual.
- `grep` en `dist/` para confirmar que no contiene `feature_list.json` (criterio 12).
- Validación independiente: no obligatoria por ser L1.

## Evidencias

Nombres de pruebas por criterio, salida de los comandos, tabla de correspondencia entre textos antiguos y nuevos, y capturas de la ficha del Gemelo a 375 y 1280 px.

## Riesgos

- **Historial desactualizado (medio).** Ningún test detecta un cambio visible sin entrada. Lo mitigan la línea en `AGENTS.md` y el test de «Planificado», que obliga a tocar la ficha al terminar una feature planificada.
- **Expectativas (medio).** Publicar ideas puede leerse como promesa. Lo mitigan el texto de «En estudio» y la ausencia de fechas.
- **Coincidencia con otras tareas (medio).** #269 (entrega B), #317 y #318 cambian los textos de la ficha. La entrega B de #269 ya está integrada (#355). Conviene implementar esto antes de #317.
- **Pérdida de advertencias (medio).** Lo cubre el criterio 5.
- **Simplificar hasta ser inexacto (medio).** Una frase más llana puede decir algo falso. El texto técnico se conserva en «Detalle técnico» y el mantenedor revisa las dos versiones.

## Decisiones del mantenedor

Confirmadas el 2027-01-02 mediante cuestionario:

- **P1. Versión.** Fecha del último cambio, calculada a partir del historial.
- **P2. Inicio del historial.** El 2026-12-06, con un resumen del visor anterior a la separación.
- **P3. Ideas que se publican.** WMS, impresión y PDF, proyecto para QGIS, mediciones sobre fachada y población por barrios. La ampliación de los edificios 3D a más barrios (#180) no se publica.
- **P4. Enlaces del historial.** A la PR de cada cambio.
- **P5. Mantenimiento.** Se añade la regla a `AGENTS.md` en una PR aparte, después de esta feature.
- **P6. Detalle técnico.** Plegado dentro de cada apartado.

## Modelo recomendado para implementar

`sonnet` (`claude-sonnet-5-6`), effort `medium`: la estructura está definida y los textos tienen reglas y ejemplos. Subir a `opus` (`claude-opus-5-6`), effort `medium`, si, tras una corrección, los textos siguen sin entenderse, se han perdido limitaciones o los pasos no coinciden con la aplicación.

## Lista del validador

- [ ] Los 13 criterios se cumplen y tienen evidencia.
- [ ] Cada texto de limitación, alcance y fuente anterior tiene destino.
- [ ] La versión no está escrita a mano en ningún archivo.
- [ ] «Planificado» solo contiene features con especificación aprobada.
- [ ] `git diff` no toca `public/data/`, `data-pipeline/`, `docs/adr/` ni `package*.json`.
- [ ] Sin alcance añadido.
