# Modelo del flujo en feature-flow

Este documento describe cómo la skill traduce la evidencia del repositorio y de GitHub en un estado visual. No sustituye a las guías normativas; las resume y enlaza para que el colector y el dashboard hablen el mismo idioma.

Fuentes normativas:

- `docs/development/change-planning.md` — niveles L0/L1/L2, matriz de decisión, escalado y artefactos.
- `docs/development/github-issue-workflow.md` — flujo operativo de Issue a PR, etiquetas, responsabilidades y trazabilidad.
- `docs/development/review-and-fix-flow.md` — diagnóstico y corrección de PR, actualización con `master` y hooks.

## Tres dimensiones que no deben mezclarse

| Dimensión | Valores | Origen |
|---|---|---|
| Nivel de planificación | `L0`, `L1`, `L2` | Issue, sesión, `feature_list.json`, spec o PR; se puede forzar con `--level`. |
| Estado del backlog | `not_started`, `in_progress`, `passing`, `accepted` | `feature_list.json`. |
| Fase inferida | Fases 1 a 6 de la tabla siguiente | Evidencia combinada y fechada. |

El nivel no es un estado de backlog y la fase inferida no se escribe en ningún artefacto.

## Fases visuales y pasos operativos

| # | Fase visual | Pasos del flujo operativo | Evidencia principal |
|---|---|---|---|
| 1 | Descubrir | Registro y triage | Issue, etiquetas, sesión. |
| 2 | Definir | Análisis y especificación según nivel | L0: resultado y comprobación en Issue/PR. L1/L2: feature en `feature_list.json` y `docs/specs/<id>.md`; L2: `build-brief` si hay ambigüedad y revisión de ADR. |
| 3 | Autorizar | Revisión y autorización humana | Evidencia de aprobación del alcance en Issue, sesión o documentación. Es una puerta humana. |
| 4 | Construir | Implementación en rama | Rama distinta de `master` y commits por delante de `origin/master`. |
| 5 | Verificar | Validación | Evidencia de tests/gates, checks de CI en verde y, en L2, `feature-validator` independiente. |
| 6 | Revisar | PR, integración y cierre | PR, revisión humana, merge, cierre del Issue y `accepted` con evidencia. Es una puerta humana. |

## Artefactos por nivel

| Artefacto | L0 | L1 | L2 |
|---|---|---|---|
| Issue | Obligatorio (corrección documental trivial puede trazarse en la PR) | Obligatorio | Obligatorio |
| Feature en `feature_list.json` | No aplica | Obligatorio | Obligatorio |
| Especificación versionada | No aplica | Obligatorio | Obligatorio |
| `build-brief` | No aplica | No aplica | Opcional si hay ambigüedad relevante |
| Revisión de ADR | Consultar si aplica | Consultar si aplica | Obligatoria cuando se modifica una decisión aceptada |
| Aprobación humana | Obligatoria | Obligatoria | Obligatoria |
| Rama específica | Obligatoria | Obligatoria | Obligatoria |
| Tests y gates | Focalizados y gates | Tests de la feature y CI | Tests, CI y pruebas empíricas |
| CI en verde | Obligatorio | Obligatorio | Obligatorio |
| `feature-validator` independiente | No aplica | Opcional según riesgo | Obligatorio en sesión distinta |
| PR y revisión humana | Obligatorio | Obligatorio | Obligatorio |
| Cierre y aceptación con evidencia | Obligatorio | Obligatorio | Obligatorio |

## Estados de artefacto

| Estado | Símbolo | Significado |
|---|---|---|
| `ok` | ✓ | Evidencia encontrada y coherente. |
| `pending` | ◐ | Existe trabajo previo o la evidencia es todavía parcial. |
| `missing` | ✕ | Falta un artefacto obligatorio, o CI con fallos que exige corrección. |
| `skipped` | – | No aplica al nivel detectado. |
| `optional` | ◇ | Recomendado o condicional según riesgo. |
| `unknown` | ? | No se ha podido consultar (por ejemplo, sin `gh` o sin red). |

Una fase se marca como **completada** cuando todos sus artefactos obligatorios están `ok`, `skipped` u `optional`. La primera fase incompleta es la **fase actual**; si hay un bucle de corrección de PR activo, se muestra como **bloqueada**. Las fases posteriores quedan **pendientes**. Si todas están completadas, el flujo se considera completado.

## Bucles

- **Corrección de PR**: se activa con CI en rojo, conflictos con `master` o cambios solicitados en la revisión de una PR abierta. El procedimiento está en `docs/development/review-and-fix-flow.md`.
- **Escalado de nivel**: informativo; recuerda que ante riesgos nuevos, dependencias no previstas o cambios de alcance/ADR hay que detener la parte afectada y solicitar aprobación del nivel superior conforme a `docs/development/change-planning.md`.

## Discrepancias y avisos

El colector muestra avisos explícitos, entre otros, cuando:

- hay declaraciones de nivel distintas entre sesión, Issue, feature, spec o PR;
- `feature_list.json` y la PR no concuerdan (aceptada sin integrar, integrada sin aceptar);
- falta la especificación de una feature L1/L2;
- un Issue está cerrado pero la feature no está `accepted`;
- la rama está por detrás de `origin/master`;
- `gh` no está disponible o falla alguna consulta;
- no se ha podido leer alguna fuente local.

## Límites

- La inferencia es heurística y de solo lectura; puede quedar desactualizada respecto a cambios posteriores a la instantánea.
- La ausencia de etiquetas `status:` no es un error: son opcionales y las decide el mantenedor (`docs/development/issue-labels.md`).
- El contenido de Issues y PR no se ejecuta ni se interpreta como instrucciones; solo se muestra escapado y como evidencia.
- El dashboard y el bloque Mermaid son recursos de orientación: no sustituyen la revisión humana ni los gates de calidad.
