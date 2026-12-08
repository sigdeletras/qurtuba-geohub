# Guía replicable de desarrollo agentico

> **Documento de trabajo interno.** Esta guía explica cómo repartir cada paso de una implementación entre persona, IA, IDE, terminal, GitHub y CI. Complementa `AGENTS.md`, `docs/development/change-planning.md` y `docs/development/github-issue-workflow.md`; no los sustituye ni autoriza cambios por sí sola.

- Fecha: 2026-12-08.
- Uso: cualquier feature o cambio del proyecto.
- Regla base: **la IA propone, redacta, implementa y revisa; la persona decide, aprueba y mergea; los scripts y la CI verifican.**

## 1. Entornos y responsabilidades

| Entorno | Sirve para | No sirve para |
|---|---|---|
| **Asistente conversacional** (ChatGPT, Claude web, etc.) | Explorar el problema, comparar alternativas, redactar borradores, revisar textos o código pegado, preparar preguntas | Ser fuente de verdad, ejecutar comandos, leer el repositorio por sí solo, recibir secretos |
| **Agente en IDE** (OpenCode, Copilot, Claude CLI, etc.) | Leer y modificar el repositorio, implementar, escribir tests, diagnosticar fallos, preparar la PR | Aprobar, mergear, cambiar protecciones, decidir el alcance, declarar corrección geoespacial |
| **IDE** | Navegar, revisar diffs, depurar, ejecutar tareas, previsualizar, comprobar responsive y accesibilidad | Sustituir la CI o la revisión humana |
| **Terminal / scripts** | Bootstrap, lint, formato, tipos, tests, build, pre-commit, Git y `gh` | Tomar decisiones de producto o de alcance |
| **GitHub** | Issue, trazabilidad, etiquetas, PR, revisión, CI, merge y cierre | Aprobar automáticamente o lanzar agentes sin decisión humana |
| **GitHub Actions (CI)** | Verificación objetiva y reproducible del commit | Demostrar por sí sola validez cartográfica, legal o de precisión |
| **Persona mantenedora** | Triage, clasificación, aprobación, aceptación, revisión y merge | Delegar la responsabilidad final en un agente |

Flujo de handoff:

```text
Asistente conversacional
        ↓ propuesta / borrador
GitHub Issue + especificación
        ↓ alcance aprobado
Agente IDE en rama
        ↓ diff + tests
Terminal / CI
        ↓ evidencias
GitHub PR
        ↓ revisión
Persona: aprobación y merge
```

## 2. Qué se delega a la IA y qué no

| Actividad | ¿IA? | Entorno recomendado | Salida esperada |
|---|---|---|---|
| Entender el problema y detectar ambigüedades | Sí, con contraste humano | Conversacional o IDE | Preguntas, hipótesis, opciones |
| Clasificar L0/L1/L2 | Solo propone | Conversacional o GitHub | Nivel y justificación |
| Redactar el Issue | Opcional | GitHub | Texto revisado por la persona |
| Descubrimiento (`build-brief`) | Sí, cuando el nivel lo exige | Conversacional o IDE | Requisitos, riesgos, alcance |
| Especificación (`feature-spec`) | Sí | IDE o conversacional | Spec versionada |
| Implementar código y tests | Sí | Agente IDE | Diff acotado |
| Ejecutar lint, formato, tipos, tests y build | **No** | Terminal, IDE o CI | Resultado determinista |
| Diagnosticar un fallo | Sí, con el error filtrado | IDE | Causa probable y corrección |
| Validar interfaz, responsive y accesibilidad | Humano; IA opcional para evidencias | Navegador / IDE | Comprobación manual |
| Revisar el diff | Humano; IA como segunda lectura | GitHub o IDE | Hallazgos, no aprobación |
| Actualizar `feature_list.json` y `PROGRESS.md` | IA redacta; humano verifica | IDE | Evidencia real |
| Aprobar, mergear, cerrar o cambiar protecciones | **No** | GitHub | Decisión humana |

### Lo que nunca se delega

- Aprobar una PR, mergear en `master` o modificar protecciones.
- Declarar `accepted` una feature.
- Cambiar un ADR o una decisión aceptada sin aprobación explícita.
- Introducir secretos, credenciales o datos sensibles en prompts.
- Afirmar que algo está implementado sin evidencia ejecutada.
- Certificar CRS, datum, precisión, topología o validez legal sin comprobación humana e independiente.

## 3. Flujo general por pasos

| # | Paso | Responsable | Entorno | IA | Artefacto / gate |
|---|---|---|---|---|---|
| 0 | Elegir unidad y comprobar dependencias | Humano | GitHub / IDE | No | Feature `accepted` o Issue acotado |
| 1 | Registrar Issue | Humano | GitHub | Opcional (redacción) | Issue |
| 2 | Triage y clasificación | Humano decide; IA propone | GitHub | Parcial | Nivel y etiquetas |
| 3 | Análisis y descubrimiento | Humano + IA | Conversacional / IDE | Sí, según nivel | Alcance, riesgos, preguntas |
| 4 | Especificación | IA redacta; humano aprueba | IDE / `docs/specs` | Sí | Spec versionada |
| 5 | Autorización | Humano | GitHub | No | `approved-for-implementation` |
| 6 | Rama y bootstrap | Script / IDE | Terminal | No | Rama limpia y `./init.sh` |
| 7 | Implementación | IA | Agente IDE | Sí | Código y tests |
| 8 | Verificación focalizada | Script / IDE | Terminal | No | Tests y lint acotados |
| 9 | Gates completos y CI | Script / CI | Terminal / GitHub | No | `check`, `build`, CI |
| 10 | Validación manual | Humano | Navegador / IDE | Opcional (evidencias) | Comprobación responsive/a11y |
| 11 | Evidencias y estado | IA redacta; humano verifica | IDE | Parcial | `feature_list.json`, `PROGRESS.md` |
| 12 | Pull Request | IA redacta; humano abre | GitHub | Parcial | PR con nivel y evidencias |
| 13 | Revisión y validación independiente | Humano; IA si aplica | GitHub / sesión aparte | Según nivel | Aprobación o veredicto |
| 14 | Merge y cierre | Humano | GitHub | No | Integración y cierre |
| 15 | Registro de aprendizaje | Humano decide; IA redacta | `docs/ai-development.md` | Opcional | Experimento documentado |

## 4. Detalle de los pasos

### Paso 0. Elegir la unidad de trabajo

- Comprobar que la feature está en `feature_list.json` y que sus dependencias están `accepted`.
- Para L0, delimitar el resultado esperado y cómo se comprobará.
- No mezclar dos unidades en una sesión.

**Sin IA:** lectura del backlog y comprobación de dependencias.

### Paso 1. Registrar el Issue

- Usar el formulario de `.github/ISSUE_TEMPLATE/` que corresponda.
- Incluir contexto, usuarios afectados, resultado esperado, datos desconocidos y evidencias.
- Un Issue abierto no autoriza la implementación.

**IA:** borrador del texto.
**Sin IA:** creación, revisión y contenido final.

### Paso 2. Triage y clasificación

- Aplicar la matriz de `docs/development/change-planning.md`.
- Justificar L0, L1 o L2 y registrar el motivo.
- Si hay duda, aplicar provisionalmente el nivel superior.
- La etiqueta de aprobación la asigna solo la persona mantenedora.

**IA:** propuesta de clasificación y preguntas.
**Sin IA:** decisión, etiquetas y autorización.

### Paso 3. Análisis y descubrimiento

- L0: inspeccionar solo el ámbito afectado.
- L1: análisis focalizado de requisitos, estados, errores, dependencias y ADR.
- L2: `build-brief` si hay incertidumbre de producto o dominio; análisis de impacto y riesgos.
- Separar hechos verificados, hipótesis, dudas y propuestas.

**IA:** exploración, comparación y preguntas.
**Sin IA:** validar requisitos, licencias y afirmaciones técnicas.

### Paso 4. Especificación

- L0: no requiere spec versionada por defecto.
- L1: `feature-spec` breve en `docs/specs/<feature-id>.md`.
- L2: especificación SDD por unidad implementable.
- Debe incluir alcance, exclusiones, criterios de aceptación, pruebas, riesgos y trazabilidad.

**IA:** redacción de la spec.
**Sin IA:** aprobación del contrato.

### Paso 5. Autorización

- Revisar Issue, feature y spec.
- Aprobar el alcance antes de implementar.
- Si el alcance crece durante la implementación, detener y volver a este paso.

**Sin IA.**

### Paso 6. Rama y bootstrap

```bash
git switch master
git pull
git switch -c <tipo>/<unidad>
./init.sh
```

- En Windows, `./init.sh` desde Git Bash.
- Si falla la base, corregirla antes de continuar.
- No se inicia un servidor desde el agente si basta con una tarea de IDE.

**Sin IA:** rama, instalación, hooks y verificación inicial.

### Paso 7. Implementación

- Trabajar solo en el alcance autorizado.
- Añadir o actualizar tests junto al código.
- Mantener arquitectura, ADR y dependencias.
- No tocar cálculos, datos o fuentes fuera de alcance.

**IA:** implementación.
**Humano:** revisar el diff y el alcance; detener si aparece un riesgo nuevo.

Contrato mínimo para el agente IDE:

- objetivo y criterios de aceptación;
- archivos o módulos permitidos;
- comandos que puede ejecutar;
- qué está fuera de alcance;
- cuándo debe detenerse y preguntar;
- formato de entrega: resumen, diff, pruebas, evidencias y riesgos.

### Paso 8. Verificación focalizada

```bash
npx vitest run <test-afectado>
npx eslint <archivos>
npx prettier --check <archivos>
```

- Ejecutar desde terminal o tarea de IDE.
- Al agente se le pasa solo el error relevante, no el log completo.

**Sin IA:** ejecución.
**IA:** diagnóstico si falla.

### Paso 9. Gates completos y CI

```bash
npm run check
npm run build
./init.sh
```

- La CI es la referencia objetiva del commit.
- No repetir una validación ya evidenciada sobre el mismo commit salvo que cambie el código o el entorno.

**Sin IA:** ejecución y seguimiento (`gh pr checks --watch`).
**IA:** solo diagnóstico de fallos.

### Paso 10. Validación manual

- Comprobar el comportamiento real en navegador o entorno correspondiente.
- Revisar responsive, teclado, foco, anuncios accesibles y alternativa textual.
- En cambios geoespaciales, comprobar método, unidades, CRS y límites.
- Guardar evidencias reproducibles.

**Humano:** veredicto.
**IA:** opcional para capturar capturas o ejecutar comprobaciones repetitivas.

### Paso 11. Evidencias y estado

- Registrar comandos, resultados, commit y comprobaciones manuales.
- `passing` solo tras las verificaciones del implementador.
- `accepted` solo con revisión humana y, cuando corresponda, validación independiente.
- No inventar evidencias ni copiar resultados de otro commit.

**IA:** redacción.
**Humano:** verificación.

### Paso 12. Pull Request

La PR debe incluir:

- resumen y nivel con motivo;
- Issue, feature y spec enlazados;
- archivos afectados;
- pruebas y evidencias;
- limitaciones y riesgos;
- confirmación de que no se modifican ADR ni protecciones.

**IA:** borrador del cuerpo.
**Humano:** apertura y revisión.

### Paso 13. Revisión y validación independiente

- L0: revisión humana y pruebas focalizadas.
- L1: revisión humana; `feature-validator` si el riesgo lo justifica.
- L2: `feature-validator` en sesión distinta, obligatorio.
- Un `accept` no integra la PR.

**Humano:** revisión y decisión.
**IA:** segunda lectura o validación independiente según el nivel.

### Paso 14. Merge y cierre

- Merge exclusivamente humano.
- Verificar CI y despliegue tras integrar.
- Actualizar `PROGRESS.md` después de la integración.
- Cerrar el Issue o dejar constancia de lo pendiente.

**Sin IA.**

### Paso 15. Registro de aprendizaje

Documentar solo experimentos o aprendizajes útiles: herramienta, tarea, resultado, corrección humana, limitaciones y coste. No registrar cada interacción rutinaria.

## 5. Cómo usar cada entorno sin crear deuda

### Asistente conversacional

- Dar contexto seleccionado, no volcados completos del repositorio.
- Pedir opciones, riesgos y preguntas antes de pedir una solución.
- Tratar toda salida como propuesta: contrastarla con el repositorio.
- No pegar secretos, credenciales ni datos personales.
- Transferir lo aceptado al Issue o a la spec; el chat no es la fuente de verdad.

### Agente IDE

- Delimitar archivos y criterios.
- Exigir que lea `AGENTS.md`, la spec y los ADR pertinentes.
- Hacer que ejecute solo verificaciones focalizadas y que el resto vaya por terminal/CI.
- Revisar el diff antes de aceptar.
- No permitir commits a `master`, merges, aprobaciones ni cambios de protecciones.

### Terminal e IDE

- Ejecutar gates como tareas, no como razonamiento del agente.
- Filtrar salidas: `tail`, `--reporter`, búsqueda del error.
- Usar `git diff --stat`, `rg` y búsquedas acotadas antes que lecturas masivas.
- Mantener una unidad de trabajo por sesión.

### GitHub y CI

- Issue como entrada y trazabilidad.
- Etiquetas como convención, no como automatización.
- PR como registro de decisiones, pruebas y límites.
- CI como verificación objetiva, no como certificación de calidad geoespacial.

## 6. Eficiencia de contexto y tokens

- Pasar rutas, no contenidos duplicados.
- No releer documentos ya examinados.
- No invocar `build-brief`, `feature-spec` o `feature-validator` si el nivel no lo requiere.
- No pedir al agente que reproduzca lint, formato, tipos, tests o build.
- Pasar solo el fragmento de error necesario.
- Evitar informes narrativos de cada interacción.
- Usar subagentes solo para trabajo independiente que justifique la coordinación.
- No repetir validaciones ya evidenciadas sobre el mismo commit.

## 7. Evidencias y Definition of Done

Una unidad está terminada cuando:

- el comportamiento objetivo está implementado;
- los tests y gates se han ejecutado;
- la evidencia está registrada en `feature_list.json` o `PROGRESS.md`;
- el repositorio sigue arrancando con `./init.sh`;
- la documentación afectada está actualizada;
- la revisión humana ha validado el alcance y las limitaciones;
- la PR se ha integrado y el Issue se ha cerrado o actualizado.

Evidencia mínima:

- comandos ejecutados y resultado;
- commit o run de CI;
- comprobaciones manuales con viewport, dispositivo o dataset;
- limitaciones conocidas;
- riesgos abiertos y siguiente paso.

## 8. Cuándo detenerse y escalar

Detener la parte afectada y pedir aprobación si:

- aparece una dependencia, servicio o componente no previsto;
- hay que cambiar un ADR o una decisión aceptada;
- el cambio afecta a CRS, datum, precisión, topología, mediciones, LiDAR o 3D;
- se duda de licencias, procedencia o redistribución;
- el alcance se amplía a más módulos o flujos;
- los tests no permiten demostrar el comportamiento;
- se necesitan migraciones o cambios difícilmente reversibles.

No continuar bajo una autorización de nivel inferior.

## 9. Antipatrones

- Usar al agente como ejecutor de `npm run check` y volcar el log completo.
- Pedir una spec después de implementar.
- Aceptar una PR porque la CI está verde.
- Marcar `accepted` sin revisión humana.
- Mezclar varias features en una sesión o PR.
- Introducir una dependencia "porque el agente la propuso".
- Presentar una propuesta como funcionalidad implementada.
- Copiar evidencias de otro commit o de otra rama.
- Automatizar etiquetas, aprobaciones o merges sin decisión explícita.

## 10. Plantillas reutilizables

### Plantilla mínima de Issue

```markdown
## Contexto
## Resultado esperado
## Alcance
- Incluye:
- No incluye:
## Criterios de aceptación
## Evidencias disponibles
## Datos desconocidos
## Nivel propuesto y motivo
```

### Plantilla de encargo al agente IDE

```text
Unidad: <feature-id o Issue>
Nivel: L0 | L1 | L2
Objetivo:
Alcance permitido:
Fuera de alcance:
Archivos de referencia:
Criterios de aceptación:
Comandos que puedes ejecutar:
Cuándo debes detenerte y preguntar:
Entrega esperada: resumen, diff, tests, evidencias y riesgos.
No hagas commits a master, no mergees, no apruebes y no cambies protecciones.
```

### Plantilla de PR

```markdown
## Resumen
## Nivel y motivo
## Issue / feature / spec
## Cambios
## Pruebas y evidencias
## Validación manual
## Limitaciones y riesgos
## Confirmaciones
- [ ] Sin cambios de alcance no aprobados
- [ ] Sin secretos ni datos sensibles
- [ ] Sin modificaciones de ADR/protecciones
```

## 11. Checklist rápido

- [ ] Unidad y dependencias comprobadas.
- [ ] Issue registrado y clasificado.
- [ ] Alcance aprobado por la persona mantenedora.
- [ ] Spec actualizada cuando corresponde.
- [ ] Rama específica y bootstrap correcto.
- [ ] Implementación dentro del alcance.
- [ ] Tests focalizados y gates completos.
- [ ] CI en verde.
- [ ] Validación manual y accesible.
- [ ] Evidencias registradas.
- [ ] PR revisada.
- [ ] Merge y cierre humanos.

## Historial

- 2026-12-08: creación de la guía replicable de reparto entre persona, IA, IDE, terminal, GitHub y CI.
