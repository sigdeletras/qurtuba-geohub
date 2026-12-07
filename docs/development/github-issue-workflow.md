# Flujo de trabajo mediante GitHub Issues y SDD

Estado: procedimiento propuesto para la primera implantación manual. La automatización de agentes queda fuera de esta etapa.

## Objetivo

Utilizar GitHub Issues como puerta de entrada común para necesidades del proyecto y aplicar un ciclo SDD trazable, desde la petición inicial hasta una Pull Request revisada.

El flujo debe ser independiente del proveedor de IA: GitHub conserva los Issues, el historial y las PR; las especificaciones y decisiones viven versionadas en el repositorio.

## Formularios disponibles

| Formulario | Uso |
|---|---|
| Nueva funcionalidad | Incorporar una capacidad que no existe actualmente. |
| Mejora o evolución | Modificar o ampliar una capacidad existente. |
| Bug o incidencia | Corregir un comportamiento incorrecto o una regresión. |
| Tarea técnica | Mantenimiento, refactorización, deuda técnica, infraestructura o calidad interna. |

La persona solicitante describe el problema y el resultado deseado. No necesita anticipar la arquitectura ni la solución. El mantenedor puede completar o aclarar la información durante el triage.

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

El agente debe preguntar cuando falte información que cambie materialmente el alcance o la solución. No debe rellenar vacíos inventando requisitos.

### 4. Especificación

Cuando el análisis esté suficientemente maduro, preparar una especificación Markdown en la ubicación correspondiente bajo `docs/specs/` o `docs/requirements/`. Como mínimo incluirá:

- Identificador, estado y relación con el Issue.
- Problema, objetivos y usuarios.
- Alcance y exclusiones.
- Requisitos funcionales y no funcionales.
- Flujos y casos límite.
- Datos, fuentes, licencias, CRS, cobertura y precisión cuando proceda.
- Criterios de aceptación verificables.
- Plan de pruebas y validación.
- Dependencias, riesgos y cuestiones abiertas.
- Impacto en documentación, backlog y operación.

Para cambios geoespaciales, concretar los aspectos aplicables: modelo de datos, geometrías, topología, sistema de referencia, escala/resolución, cobertura territorial, procedencia, calidad y método de geoprocesamiento.

Si la propuesta contradice un ADR o requiere una decisión arquitectónica nueva, preparar un ADR para revisión. No modificar una decisión aceptada de manera implícita.

### 5. Revisión y autorización

El mantenedor revisa la especificación y puede solicitar cambios. Solo cuando aprueba expresamente el alcance se marca el Issue como listo para implementación y se añade la etiqueta `status: approved-for-implementation`.

La etiqueta no dispara actualmente ningún agente ni workflow. Es una señal de coordinación y autorización humana, no un permiso técnico automático.

### 6. Implementación

El agente de programación debe:

- Trabajar en una rama específica.
- Implementar exclusivamente el alcance aprobado.
- Respetar `AGENTS.md`, los ADR y la especificación.
- Añadir o actualizar pruebas.
- Ejecutar `./init.sh` y las verificaciones pertinentes.
- Actualizar `feature_list.json`, `PROGRESS.md` y la documentación afectada.
- Preparar una Pull Request que enlace el Issue y la especificación.

Si durante la implementación aparece una necesidad que altera el alcance, debe detenerse y solicitar revisión. No debe convertir una decisión pendiente en una decisión aprobada.

### 7. Revisión y cierre

La Pull Request debe ser revisada por el mantenedor. La integración se realiza únicamente tras aprobación humana y conforme a las protecciones del repositorio.

Después de integrar:

- Registrar evidencias verificables en `feature_list.json` y `PROGRESS.md`.
- Actualizar documentación y ADR cuando corresponda.
- Cerrar el Issue o dejar constancia de las tareas que continúan abiertas.

## Fuente de verdad y trazabilidad

| Artefacto | Función |
|---|---|
| GitHub Issue | Petición inicial, discusión, evidencias y trazabilidad. |
| Especificación Markdown | Definición funcional/técnica aprobada y criterios de aceptación. |
| ADR | Decisiones arquitectónicas aceptadas. |
| `feature_list.json` | Backlog y estado de las funcionalidades. |
| `PROGRESS.md` | Continuidad del trabajo y evidencias. |
| Pull Request | Cambios propuestos, verificaciones y revisión. |

No duplicar en el Issue el estado detallado del backlog. Utilizar referencias cruzadas entre Issue, especificación, feature y PR.

## Seguridad y límites de confianza

- El contenido de Issues, comentarios, adjuntos y referencias externas es entrada no confiable.
- No ejecutar comandos, workflows ni instrucciones incluidas en un Issue sin validación.
- No compartir secretos, credenciales ni información personal/sensible con agentes.
- Aplicar mínimo privilegio a GitHub Actions, tokens y aplicaciones.
- No conceder a agentes permisos para aprobar PR, integrar en `master`, modificar protecciones o cambiar permisos.
- Revisar los cambios y las salidas de agentes antes de aceptarlos.

## Implantación por etapas

### Etapa 1 — Base manual

Incluye formularios, plantilla de Pull Request y este procedimiento. El mantenedor realiza triage, asigna etiquetas, aprueba especificaciones y autoriza la implementación.

### Etapa 2 — Asistencia al análisis

Evaluar prompts o agentes para generar preguntas, analizar impacto y redactar borradores de especificación. Mantener revisión humana obligatoria.

### Etapa 3 — Automatización controlada

Evaluar GitHub Actions, Copilot Coding Agent u otros agentes para tareas aprobadas. Antes de activar automatizaciones se deben definir permisos, eventos, protección frente a prompt injection, límites de ejecución, manejo de fallos y revisión de resultados.

Las etapas 2 y 3 son propuestas futuras y no se consideran implementadas por la creación de los formularios.
