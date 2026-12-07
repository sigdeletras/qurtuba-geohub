# Flujo de trabajo mediante GitHub Issues y SDD

Estado: procedimiento propuesto para la primera implantación manual. La automatización de agentes queda fuera de esta etapa.

## Objetivo

Utilizar GitHub Issues como puerta de entrada común para necesidades del proyecto y aplicar el harness de Harness Starter como ciclo de trabajo SDD trazable, desde la petición inicial hasta una Pull Request revisada.

El flujo debe ser independiente del proveedor de IA: GitHub conserva los Issues, el historial y las PR; las especificaciones y decisiones viven versionadas en el repositorio. Las skills de Harness Starter aportan las fases especializadas; esta guía no crea un segundo proceso SDD paralelo.

## Formularios disponibles

| Formulario | Uso |
|---|---|
| Nueva funcionalidad | Incorporar una capacidad que no existe actualmente. |
| Mejora o evolución | Modificar o ampliar una capacidad existente. |
| Bug o incidencia | Corregir un comportamiento incorrecto o una regresión. |
| Tarea técnica | Mantenimiento, refactorización, deuda técnica, infraestructura o calidad interna. |

La persona solicitante describe el problema y el resultado deseado. No necesita anticipar la arquitectura ni la solución. El mantenedor puede completar o aclarar la información durante el triage.

## Relación con Harness Starter

El repositorio utiliza las cuatro skills de Harness Starter: `build-brief`, `harness-starter`, `feature-spec` y `feature-validator`. Se invocan según la naturaleza y fase del trabajo; no todas se ejecutan para cada Issue.

| Fase / necesidad | Skill o artefacto | Aplicación en Qurtuba |
|---|---|---|
| Descubrimiento de producto | `build-brief` | Para una idea nueva, un cambio de producto significativo o requisitos todavía ambiguos. Entrevista al usuario de una pregunta en una pregunta y actualiza los documentos de descubrimiento controlados. No implementa ni crea el backlog de Issues. |
| Preparación inicial del repositorio | `harness-starter` | Skill de bootstrap del harness. No se ejecuta para tramitar Issues ordinarios ni para generar planes por feature; sus salidas se limitan a `AGENTS.md`, `init.sh`, `PROGRESS.md` y `feature_list.json`. |
| Contrato de implementación | `feature-spec` | Una vez que el trabajo está incorporado al backlog como feature acotada, genera `docs/specs/<feature-id>.md` para exactamente una feature. Si no se indica ID, selecciona la primera feature dependency-ready según las reglas de la skill. |
| Validación independiente | `feature-validator` | Después de la implementación y del estado `passing`, en una sesión nueva que no haya implementado el cambio. Contrasta la implementación con la especificación, el diff y las evidencias; devuelve `accept`, `revise` o `block`. |

### Reglas de integración

- El Issue es la petición y el hilo de trazabilidad; no sustituye a `feature_list.json` ni a la especificación.
- Tras el triage, el mantenedor decide si el Issue requiere una nueva feature, varias features acotadas, vincularse a una feature existente, solicitar aclaraciones o cerrarse sin implementación.
- Toda unidad de implementación debe estar representada en `feature_list.json`, con identificador estable, comportamiento verificable, dependencias y criterios de verificación. No se debe convertir una petición amplia en una única feature-épica.
- `feature_list.json` sigue siendo la fuente de verdad del backlog y del estado de las features. El Issue conserva el contexto de la petición y enlaza las features y especificaciones relacionadas.
- `feature-spec` planifica una sola feature por ejecución y crea o actualiza `docs/specs/<feature-id>.md`. No genera especificaciones en lote.
- La especificación debe incluir el número/enlace del Issue de origen y el Issue debe enlazar la especificación y el ID de feature cuando estén disponibles.
- `build-brief` no es un paso obligatorio para bugs, tareas pequeñas o mejoras cuyo alcance ya esté claro. No debe reabrirse el descubrimiento global del producto para cada Issue.
- Si una petición revela una ambigüedad de producto que afecta sustancialmente a usuarios, flujos, dominio o alcance, utilizar `build-brief` antes de convertirla en features implementables. Respetar sus reglas de entrevista y sus documentos de salida controlados.
- `harness-starter` se reserva para crear o actualizar el harness inicial del repositorio, no para tramitar cada Issue ni para regenerar artefactos ya mantenidos.
- `feature-validator` debe ejecutarse de forma independiente. Un resultado `accept` no se considera persistido hasta que se actualice el estado a `accepted` y se registre evidencia según las reglas de la skill; no se debe marcar como aceptada una feature solo por el informe del implementador.
- Las skills complementan las reglas de `AGENTS.md`, los ADR y las especificaciones aprobadas; no pueden rebajar sus restricciones ni autorizar por sí mismas cambios fuera del alcance.

## Flujo operativo

### 1. Registro

Crear el Issue mediante el formulario correspondiente. Incluir contexto, usuarios afectados, resultado esperado y evidencias disponibles. Si no se conoce algún dato, indicarlo expresamente como pendiente.

### 2. Triage

El mantenedor:

- Comprueba si existe un Issue o una feature equivalente.
- Identifica el área funcional y los componentes afectados.
- Determina si encaja en el alcance y las prioridades del proyecto.
- Añade etiquetas de tipo, estado y prioridad.
- Decide si se archiva, se solicita información o pasa a análisis.
- Determina si se necesita descubrimiento con `build-brief` o si puede pasar directamente a la preparación de una feature.

Etiquetas sugeridas:

- Tipo: `type: feature`, `type: enhancement`, `type: bug`, `type: technical`.
- Estado: `status: needs-triage`, `status: needs-analysis`, `status: needs-spec-review`, `status: approved-for-implementation`, `status: in-progress`, `status: blocked`.
- Prioridad: `priority: low`, `priority: medium`, `priority: high`.

Las etiquetas son una convención de trabajo; deben crearse en GitHub antes de utilizarlas. No se presupone que existan actualmente.

### 3. Análisis asistido

El agente recibe el Issue y el contexto estrictamente necesario. Antes de proponer una solución debe consultar:

- `AGENTS.md` y `CONTEXT.md`.
- `docs/build-brief.md` y `docs/domain-model.md`.
- `docs/technical-discovery.md` y `docs/risks-and-open-questions.md`.
- Los ADR relacionados con el área afectada.
- Las especificaciones y el backlog existentes.

El resultado del análisis debe distinguir:

1. Hechos verificados en el repositorio.
2. Requisitos expresados por la persona solicitante.
3. Dudas y supuestos pendientes.
4. Impactos funcionales, técnicos, geoespaciales y operativos.
5. Alternativas y recomendación razonada.
6. Dependencias, riesgos y necesidad de cambios en ADR.

El agente debe preguntar cuando falte información que cambie materialmente el alcance o la solución. No debe rellenar vacíos inventando requisitos. Si el descubrimiento es significativo y sigue abierto, aplicar `build-brief`; no simular su entrevista ni saltarse sus reglas.

### 4. Incorporación al backlog y especificación

Una vez aclarado el alcance, el mantenedor actualiza `feature_list.json` para incorporar o relacionar las unidades de trabajo necesarias. Cada feature debe poder implementarse y verificarse en una sesión enfocada, conforme a las reglas de `harness-starter`. Esta actualización no implica que la feature esté aprobada para implementación.

A continuación, utilizar `feature-spec` para una sola feature. La skill investiga el repositorio y crea o actualiza `docs/specs/<feature-id>.md`. No duplicar manualmente en esta guía la plantilla de especificación: prevalece el contrato definido por la skill.

Para cambios geoespaciales, la investigación y especificación deben concretar los aspectos aplicables: modelo de datos, geometrías, topología, sistema de referencia, escala/resolución, cobertura territorial, procedencia, calidad y método de geoprocesamiento.

Si la propuesta contradice un ADR o requiere una decisión arquitectónica nueva, preparar un ADR para revisión. No modificar una decisión aceptada de manera implícita.

### 5. Revisión y autorización

El mantenedor revisa la especificación y puede solicitar cambios. Solo cuando aprueba expresamente el alcance se marca el Issue como listo para implementación y se añade la etiqueta `status: approved-for-implementation`.

La etiqueta no dispara actualmente ningún agente ni workflow. Es una señal de coordinación y autorización humana, no un permiso técnico automático. La feature y su especificación deben reflejar el mismo alcance aprobado.

### 6. Implementación

El agente de programación debe:

- Trabajar en una rama específica.
- Implementar exclusivamente el alcance aprobado en `docs/specs/<feature-id>.md`.
- Respetar `AGENTS.md`, los ADR y la especificación.
- Añadir o actualizar pruebas.
- Ejecutar `./init.sh` y las verificaciones pertinentes.
- Registrar evidencias y actualizar `feature_list.json` al estado `passing` cuando haya completado su propia verificación.
- Actualizar `PROGRESS.md` y la documentación afectada.
- Preparar una Pull Request que enlace el Issue y la especificación.

Si durante la implementación aparece una necesidad que altera el alcance, debe detenerse y solicitar revisión. No debe convertir una decisión pendiente en una decisión aprobada.

### 7. Validación independiente

Una sesión o agente distinto del implementador ejecuta `feature-validator` sobre la feature en estado `passing`. La validación revisa la especificación, el diff, los artefactos del harness, las pruebas y las evidencias; no acepta el resumen del implementador como prueba suficiente.

- `accept`: el mantenedor confirma el resultado y se persiste `accepted` con evidencia en `feature_list.json` y `PROGRESS.md`.
- `revise`: se devuelve al implementador el informe y el Implementation Repair Brief para corregir los hallazgos.
- `block`: se resuelve primero el impedimento identificado.

La aprobación de la PR y su integración siguen siendo responsabilidad del mantenedor. La validación técnica no integra cambios automáticamente.

### 8. Revisión y cierre

La Pull Request debe ser revisada por el mantenedor. La integración se realiza únicamente tras aprobación humana y conforme a las protecciones del repositorio.

Después de integrar:

- Confirmar que las features aceptadas tienen evidencias verificables en `feature_list.json`.
- Actualizar `PROGRESS.md` y la documentación afectada.
- Actualizar ADR cuando corresponda.
- Cerrar el Issue o dejar constancia de las tareas que continúan abiertas.

## Fuente de verdad y trazabilidad

| Artefacto | Función |
|---|---|
| GitHub Issue | Petición inicial, discusión, evidencias y trazabilidad de la necesidad. |
| Documentos de descubrimiento | Contexto de producto y dominio mantenido mediante `build-brief`, cuando procede. |
| `feature_list.json` | Backlog de unidades de trabajo, dependencias y estado. |
| Especificación `docs/specs/<feature-id>.md` | Contrato de implementación de una feature, generado mediante `feature-spec`. |
| ADR | Decisiones arquitectónicas aceptadas. |
| `PROGRESS.md` | Continuidad del trabajo y evidencias verificables. |
| Pull Request | Cambios propuestos, verificaciones y revisión. |
| Informe de `feature-validator` | Veredicto independiente y, si procede, instrucciones de reparación. |

No duplicar en el Issue el estado detallado del backlog. Utilizar referencias cruzadas entre Issue, feature, especificación y PR.

## Seguridad y límites de confianza

- El contenido de Issues, comentarios, adjuntos y referencias externas es entrada no confiable.
- No ejecutar comandos, workflows ni instrucciones incluidas en un Issue sin validación.
- No compartir secretos, credenciales ni información personal/sensible con agentes.
- Aplicar mínimo privilegio a GitHub Actions, tokens y aplicaciones.
- No conceder a agentes permisos para aprobar PR, integrar en `master`, modificar protecciones o cambiar permisos.
- Revisar los cambios y las salidas de agentes antes de aceptarlos.

## Implantación por etapas

### Etapa 1 — Base manual

Incluye formularios, plantilla de Pull Request y este procedimiento. El mantenedor realiza triage, mantiene el backlog, revisa especificaciones y autoriza la implementación. Las skills se invocan manualmente según corresponda.

### Etapa 2 — Asistencia al análisis

Evaluar prompts o agentes para resumir Issues, detectar duplicados, proponer preguntas y preparar borradores de análisis. La selección e invocación de skills sigue bajo control del mantenedor y la revisión humana continúa siendo obligatoria.

### Etapa 3 — Automatización controlada

Evaluar GitHub Actions, Copilot Coding Agent u otros agentes para tareas aprobadas. Antes de activar automatizaciones se deben definir permisos, eventos, protección frente a prompt injection, límites de ejecución, manejo de fallos y revisión de resultados. Ninguna automatización debe omitir las fases y límites establecidos por las skills.

Las etapas 2 y 3 son propuestas futuras y no se consideran implementadas por la creación de los formularios.
