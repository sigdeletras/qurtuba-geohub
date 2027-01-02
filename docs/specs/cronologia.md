# Especificación: cronología del desarrollo de cada componente

## Feature de origen

- id: `cronologia`
- Issue: [#361](https://github.com/sigdeletras/qurtuba-geohub/issues/361)
- area: `desarrollo`
- depends_on: [`bootstrap-tecnico`]
- status: `accepted`, por decisión del mantenedor el 2027-01-02
- nivel: L1, confirmado por el mantenedor el 2027-01-02 (herramienta interna de solo lectura; sin cambios de producto, datos, dependencias ni arquitectura)
- estado de especificación: decisiones de alcance confirmadas por el mantenedor el 2027-01-02; la especificación se aprueba con la integración de su PR
- skill: `feature-spec`

## Objetivo

Una skill interna, `cronologia`, que muestra en orden cronológico cómo se ha desarrollado un componente de la plataforma y cómo se relaciona con los demás. Un script recoge los datos de Git, GitHub y `feature_list.json`; la skill lo ejecuta y resume el resultado.

Se entrega en dos partes, cada una con su PR:

- **A. Datos:** modelo, JSON, tabla Markdown e incoherencias.
- **B. Cronograma:** HTML interactivo y autocontenido.

## No objetivos

- Página pública o publicación automática.
- Redactar el historial de las fichas (#351, #354). La tabla es material de partida.
- Métricas de esfuerzo, duración o retrospectiva.
- Escribir en GitHub o en el repositorio, o corregir las incoherencias detectadas.
- Cambiar `feature-flow`, el tablero de estado, las etiquetas o `feature_list.json` para facilitar la recogida.
- Interpretar el texto de `PROGRESS.md`.
- Guardar una copia local de los datos de GitHub.

**Parada:** si hace falta una dependencia, un workflow, cambiar la taxonomía de etiquetas o modificar `feature-flow`, detenerse y consultar.

## Job story

Cuando quiero entender o explicar cómo ha evolucionado una parte de Qurtuba, quiero ver sus trabajos ordenados en el tiempo, con enlaces y dependencias, para no reconstruirlo entre Issues, PR y documentos.

Usuarios: el mantenedor y los agentes de desarrollo. Requiere `gh` autenticado para el resultado completo; no usa otros permisos.

## Modelo

### Componentes

Son las seis etiquetas `area:` de `.github/labels.json`: `explorador`, `gemelo`, `visor-3d`, `catalogo`, `cuaderno` y `plataforma`. El script lee la lista de ese archivo.

Un trabajo con varias áreas aparece en cada una de ellas y una sola vez en la vista de todos los componentes.

Los trabajos anteriores a la separación del visor llevan el componente que hoy tiene esa función, como fija `docs/development/issue-labels.md`. No se crea un componente «visor antiguo»: el cronograma marca el 2026-12-30 (aceptación del ADR 0012) con una línea de referencia.

### Trabajos

Cada fila es un **trabajo**: una feature de `feature_list.json` o un Issue sin feature.

Issue de una feature, por este orden:

1. Primer enlace `issues/<n>` de la cabecera de su especificación (hasta el primer apartado posterior a «Feature de origen» o «Source Feature»).
2. Primer `Issue #<n>` o `issues/<n>` de `notes` y, si no hay, de `evidence`. Ambos campos pueden ser texto, lista o faltar.

Solo cuentan los números que son Issues, no PR.

Componente de un trabajo: las áreas de su Issue. Las features sin Issue se asignan en `references/componentes.json`:

| Componente | Features sin Issue (27) |
|---|---|
| `plataforma` | `bootstrap-tecnico`, `portada-publica-inicial`, `definir-areas-demostrativas`, `pagina-estado`, `alerta-mantenedor`, `experimento-laboratorio`, `ficha-experimento`, `desplegar-estaticos`, `registro-referencias-gemelos-digitales`, `guia-diseno-visores-geoespaciales`, `flujo-issues-sdd` |
| `catalogo` | `registro-fuentes`, `validar-registro-fuentes`, `catalogo-listado`, `catalogo-descarga`, `catalogo-metadatos`, `caracterizacion-recursos`, `productos-analiticos-catalogo`, `observatorio-catalogo` |
| `gemelo` | `lod1-catastral`, `lod1-interactivo`, `indicador-iot-visor` |
| `visor-3d` | `teselas-pnoa-lidar` |
| `explorador` | `dataset-visible-visor` |
| `explorador`, `gemelo` y `visor-3d` | `visor-navegacion-3d` |
| Ninguno por ahora (lista vacía) | `seleccionar-feed-iot`, `instantaneas-iot` |

Si el Issue existe, mandan sus etiquetas. Las features con lista vacía quedan «sin componente» por decisión del mantenedor: se ven en la vista completa, sin aviso. Una feature sin Issue y fuera de la tabla también queda «sin componente», pero con un aviso. No se usa el campo `area` de `feature_list.json`: tiene 14 valores y `gemelo-digital` mezcla las tres aplicaciones.

### Asociación de las PR

Solo PR integradas. Se aplica la primera regla que dé resultado:

| Orden | Señal | Tipo |
|---|---|---|
| 1 | Issues que cierra (`closingIssuesReferences`) | declarada |
| 2 | Issue en la rama (`<tipo>/<n>-…`) o en el título (`#<n>`) | inferida |
| 3 | PR citada en `notes` o `evidence` de una sola feature | inferida |
| 4 | `id` de feature contenido en la rama; si hay varios, el más largo | inferida |
| 5 | Ámbito del título: `gemelo`, `cuaderno`, `catalogo`, `catalog`, `datos` (catálogo) o `portada` (plataforma) | inferida, solo componente |
| 6 | Ninguna | sin asociar |

- Una PR puede pertenecer a varios trabajos con las reglas 1 y 2.
- El ámbito `visor` no se usa: no distingue la aplicación.
- **Issue con varias features** (hoy #176, #225 y #308): las reglas 3 y 4 eligen entre ellas. Si no deciden, la PR queda en una fila del Issue, sin atribuirla a ninguna.
- Las PR de las reglas 5 y 6 se muestran en grupos propios, «Otras PR del componente» y «Sin asociar», con su recuento.

### Hitos

| Hito | Fecha |
|---|---|
| Issue abierto / cerrado | `createdAt` / `closedAt` |
| Especificación | Commit que añade `docs/specs/<id>.md` a `master` |
| PR integrada | `mergedAt` |
| Corrección | PR de tipo `fix` posterior a la primera `feat` del mismo trabajo |

- Las fechas se muestran como día en `Europe/Madrid`.
- El tipo de PR sale del prefijo del título (`feat`, `fix`, `docs`…); sin prefijo, «sin tipo».
- La barra va de la primera a la última PR. El Issue se marca aparte: su apertura no indica cuándo empezó el trabajo.
- Un trabajo sin PR no tiene barra y figura como «sin PR integradas», con el estado de la feature.

### Relaciones

- **Dependencia declarada:** `depends_on`, en los dos sentidos («depende de» y «lo necesitan»). Puede cruzar componentes.
- **Trabajo compartido:** el Issue tiene varias áreas.

Una mención no es una relación.

### Incoherencias

Se incluyen siempre, al final de la salida. Son avisos para revisar; no cambian el código de salida.

1. Feature `not_started` con una PR `feat` o `fix` integrada.
2. Issue abierto cuyas features están todas en `accepted`, o que una PR integrada declara cerrar.
3. PR `feat` o `fix` posterior al primer Issue y sin Issue asociado.

## Salidas

```bash
node .agents/skills/cronologia/scripts/cronologia.mjs --componente gemelo --md
```

| Opción | Uso |
|---|---|
| `--componente <id>` | Uno de los seis. Sin ella, todos |
| `--md` / `--json` | Tabla Markdown / modelo completo, por la salida estándar |
| `--out <ruta>` | Escribe la salida en esa ruta |
| `--no-gh` | No consulta GitHub |
| `--no-open` | (B) Genera el HTML sin abrirlo |
| `--repo <ruta>`, `--help` | Raíz del repositorio; ayuda |

En la entrega A hay que indicar `--md` o `--json`. En la B, sin ninguna de las dos se genera el HTML en la carpeta temporal del sistema.

**Markdown:** tabla cronológica con fecha, hito, trabajo, enlace y origen de la asociación; después, relaciones, PR sin asociar e incoherencias. Toda salida indica fecha de generación y commit de referencia.

**HTML (B):**

- Selector de componente, filtro por estado y escala por días. Los días con muchos hitos los agrupan con su número, sin ocultar ninguno en la tabla.
- Al seleccionar un trabajo se muestran sus hitos, enlaces y relaciones. No se dibujan todas las dependencias a la vez.
- Hitos y relaciones se distinguen por forma y texto, además de color.
- Tabla equivalente con los mismos filtros.
- Autocontenido, sin CDN ni peticiones. Colores y tipografía de `DESIGN.md`.

## Sin GitHub

Con `--no-gh`, o si `gh` falla, se usan Git y los archivos locales. Medido el 2027-01-02, los asuntos de los commits de `origin/master` identifican 251 de las 255 PR integradas; faltan #102, #105, #177 y #217.

Las áreas de los Issues no se pueden obtener así. Los trabajos afectados quedan en «componente desconocido» y la salida avisa de que el filtro por componente está incompleto. Tampoco se evalúan las incoherencias que dependen del Issue.

## Criterios de aceptación

Entrega A:

1. **Componente.** Given `--componente gemelo`, Then solo aparecen trabajos con esa área o asignados a ella, en orden cronológico. Un valor no válido termina con error y la lista de valores. Las dos features de IoT solo aparecen en la vista completa, como «sin componente» y sin aviso.
2. **Trazabilidad.** Then cada hito tiene fecha y enlace, y cada asociación indica si es declarada o inferida y por qué regla.
3. **Nada se pierde.** Then, sin filtro, cada PR integrada aparece en al menos un trabajo, en «Otras PR del componente» o en «Sin asociar». Los recuentos lo demuestran.
4. **Varias áreas.** Given un Issue con dos áreas, Then su trabajo sale en ambas y una vez en la vista completa.
5. **Issue compartido.** Given una PR de un Issue con dos features, Then se atribuye a una solo si la regla 3 o 4 lo decide.
6. **Relaciones.** Then «depende de» y «lo necesitan» coinciden con `depends_on`, y el trabajo compartido se indica aparte.
7. **Incoherencias.** Then las tres reglas se prueban con casos positivos y negativos.
8. **Sin GitHub.** Given que `gh` no está, falla o agota el tiempo, Then hay resultado, avisos y código de salida 0.
9. **Solo lectura.** Then el script ejecuta únicamente `git log`, `git rev-parse`, `git remote get-url`, `gh issue list` y `gh pr list`; un test lo comprueba con un ejecutor simulado.
10. **Contenido no confiable.** Given títulos con `|`, saltos de línea, HTML o `</script>`, Then no rompen la tabla ni se ejecutan en el HTML.

Entrega B:

11. **Cronograma.** Then la barra va de la primera a la última PR, el Issue se marca aparte y la línea del ADR 0012 aparece con su texto.
12. **Equivalencia.** Then la tabla contiene los mismos trabajos e hitos que el gráfico con cualquier filtro.
13. **Uso.** Then funciona con teclado, con foco visible, a 320, 375, 768 y 1280 px, sin red y sin errores en consola.

## Investigación del repositorio

Medido el 2027-01-02 sobre `82c7a70`:

- 92 Issues, todos con área; 26 tienen más de una.
- 255 PR integradas, sin etiquetas; 57 declaran el Issue que cierran. Una prueba rápida con reglas parecidas dejó 43 sin asociar. No se ha revisado cada asociación, así que no es una cifra exigible.
- 90 features: 45 tienen Issue en la especificación, 18 solo en `notes` o `evidence` y 27 no tienen.

Archivos consultados:

- `.agents/skills/feature-flow/`: patrón de argumentos, ejecución con tiempo límite, plantilla HTML y degradación. Su colector se centra en una unidad y exporta pocas utilidades; se sigue el patrón sin importarlo.
- `.agents/skills/crear-issue/scripts/crear-issue.mjs`: lectura de `.github/labels.json`.
- `docs/development/issue-labels.md`, `docs/development/github-issue-workflow.md`, `docs/adr/0012-tres-aplicaciones-explorador-gemelo-vista-aerea.md`.
- `package.json`: las pruebas de skills usan `node --test` y están encadenadas en `npm test`.
- `docs/specs/feature-flow.md` y `docs/specs/fichas-aplicaciones.md`.

`.claude/skills` es un enlace a `.agents/skills`: no hay que duplicar archivos.

## Enfoque técnico

- ESM para Node 24, sin dependencias. Recogida, modelo y salidas en funciones separadas; las dos últimas, puras y probadas con datos de ejemplo.
- Las consultas a Git y GitHub se lanzan a la vez, con un tiempo límite de 30 s cada una. Se ejecutan sin shell, con los argumentos en lista.
- Una sola llamada a `gh issue list` y otra a `gh pr list`, con `--limit 1000`. Si se alcanza el límite, se avisa.
- Las fechas de las especificaciones salen de un único `git log --diff-filter=A --name-only -- docs/specs`, no de una llamada por archivo.
- Se lee `origin/master` si existe y, si no, `HEAD`. El script no hace `git fetch`; la skill lo recomienda si la referencia está atrasada.
- En el HTML los datos van como JSON con `<` escapado y se insertan con `textContent`. Los enlaces se construyen con la dirección del remoto y el número, no con texto de los Issues.

## Archivos previstos

| Archivo | Cambio | Entrega |
|---|---|---|
| `.agents/skills/cronologia/SKILL.md` | Nuevo: uso, límites y cómo resumir el resultado | A, B |
| `.agents/skills/cronologia/references/componentes.json` | Nuevo: las 27 features sin Issue | A |
| `.agents/skills/cronologia/scripts/cronologia.mjs` | Nuevo | A, B |
| `.agents/skills/cronologia/scripts/cronologia.test.mjs` | Nuevo | A, B |
| `.agents/skills/cronologia/assets/cronograma.html` | Nuevo: plantilla | B |
| `package.json` | Añadir las pruebas a `npm test` | A |
| `docs/development/github-issue-workflow.md` | Una fila en la tabla de skills | A |
| `feature_list.json`, `PROGRESS.md` | Estado y evidencias | A, B |

Documentación duradera: `AGENTS.md`, `DESIGN.md`, `CONTEXT.md` y los ADR no cambian; no hay reglas, arquitectura ni vocabulario de dominio nuevos. El repositorio no tiene `ARCHITECTURE.md` ni `CONSTRAINTS.md`, y no hacen falta.

## Tareas

Entrega A:

- [x] 1. Datos de ejemplo y pruebas de las reglas de asociación, componentes e incoherencias.
- [x] 2. Recogida con Git y GitHub, y modo sin GitHub.
- [x] 3. Modelo y `componentes.json`.
- [x] 4. Salidas JSON y Markdown.
- [x] 5. `SKILL.md`, `package.json` y tabla de skills.
- [x] 6. Ejecutar con datos reales y revisar una muestra de 20 PR inferidas. Registrar los aciertos.

Entrega B, con la A integrada:

- [x] 7. Plantilla HTML, filtros, detalle y tabla.
- [x] 8. Comprobación en navegador y actualización de `SKILL.md`.

Modelo recomendado: `sonnet` (`claude-sonnet-5-6`), effort `medium`. Las reglas están cerradas y se comprueban con tests. Subir a effort `high` si la entrega B no cumple los criterios 11 a 13 tras una corrección; pasar a `opus` (`claude-opus-5-6`) si la muestra de la tarea 6 obliga a replantear las reglas.

## Verificación

- `node --test .agents/skills/cronologia/scripts/cronologia.test.mjs`
- Ejecución real con cada componente, sin filtro y con `--no-gh`.
- `git status` limpio tras ejecutar el script.
- `npm run check`, `npm run build` y `./init.sh`.
- Entrega B: navegador a 320, 375, 768 y 1280 px, teclado, sin red y con la consola abierta. El repositorio no tiene E2E persistente, y una herramienta interna no justifica añadirlo.

Evidencias: recuentos por componente, PR sin asociar, resultado de la muestra, incoherencias encontradas, salida de los gates y, en la B, capturas.

## Riesgos

- **Asociación equivocada (medio).** Un título puede citar un Issue solo como referencia. Se muestra la regla usada y se revisa una muestra.
- **Cronología tomada como medida de esfuerzo (medio).** Una barra larga puede tener días sin trabajo. La leyenda lo explica.
- **Dependencia de las etiquetas (bajo).** Una etiqueta equivocada coloca mal el trabajo. Se corrige en el Issue, no en el script.
- **Tabla de componentes desactualizada (bajo).** Las features nuevas tienen Issue; las que no, generan un aviso.

## Decisiones del mantenedor

Confirmadas el 2027-01-02:

- **P1. Features sin Issue.** `visor-navegacion-3d` va en las tres aplicaciones. `seleccionar-feed-iot` e `instantaneas-iot` no van en ningún componente todavía. El resto, según la tabla.
- **P2. Visor anterior a la separación.** Se reparte según las etiquetas actuales, con una línea de referencia.
- **P3. Incoherencias.** Se muestran siempre, al final y sin una opción aparte.

## Lista para la validación

- [x] Los 13 criterios se cumplen y tienen evidencia.
- [x] Los recuentos de PR cuadran con `gh pr list`.
- [x] No hay escrituras en GitHub ni en el repositorio.
- [x] No hay dependencias nuevas ni cambios fuera de los archivos previstos.
- [x] Los gates terminan bien y `feature_list.json` y `PROGRESS.md` están actualizados.
