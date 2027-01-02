---
name: crear-issue
description: Crea un Issue de GitHub en Qurtuba GeoHub ya clasificado con sus etiquetas de tipo, área y tema. Usar siempre que haya que crear, abrir o registrar un Issue (bug, mejora, funcionalidad, tarea técnica, documentación o idea), también cuando surja como parte de otra tarea. Sustituye a gh issue create.
---

# Crear un Issue

Crea el Issue solo si el mantenedor lo ha pedido o lo ha autorizado.

1. Lee `docs/development/issue-labels.md` (reglas) y `.github/labels.json` (etiquetas y significado).
2. Comprueba que no haya un duplicado: `gh issue list --state all --search "<términos>"`.
3. Escribe el cuerpo en un archivo temporal fuera del repositorio, con los apartados del formulario de `.github/ISSUE_TEMPLATE/` que corresponda. Distingue hechos, hipótesis y dudas.
4. Clasifica por el contenido: un tipo, las áreas que cambian y los temas relevantes. Si dudas, añade `--needs-triage` y explica la duda en el cuerpo.
5. Comprueba la clasificación con `--dry-run` y después crea el Issue con la misma orden sin esa opción:

```bash
node .agents/skills/crear-issue/scripts/crear-issue.mjs --title "<título>" --body-file <archivo> \
  --type <tipo> --area <área> [--area <otra>] [--topic <tema>] [--needs-triage] --dry-run
```

Los valores van sin prefijo: `--type bug`, no `--type "type: bug"`.

6. Informa del enlace, de las etiquetas y de las dudas de clasificación.

## Límites

- El script no admite prioridad, aprobación ni otros estados: los decide el mantenedor. No los añadas después con `gh issue edit` salvo que lo pida expresamente. Nunca asignes `status: approved-for-implementation` por iniciativa propia.
- Crear un Issue no autoriza a implementarlo.
- Si el script falla, corrige los datos; no recurras a `gh issue create`. Si avisa de que el Issue ya existe sin etiquetas, no lo crees otra vez: informa al mantenedor.
