# ADR 0006: Calidad de código desde el inicio con pre-commit y CI

Estado: aceptada. Fecha: 2026-12-06.

## Contexto

El proyecto tiene dos pipelines en paralelo y un único mantenedor, y lo desarrollarán en buena parte agentes de código.

## Decisión

Linting, formato, tipos y tests desde el inicio, aplicados con pre-commit y CI en GitHub Actions, como puerta de cada feature. Las herramientas concretas se eligen según el lenguaje de cada componente.

## Alternativas consideradas

- Linting y formato obligatorios, tests y tipos solo en módulos críticos.
- Mínimo ahora y subir el listón con la madurez.
- Decidirlo más tarde con la pila elegida.

## Consecuencias

- Mayor rigor y esfuerzo inicial.
- Depende de decidir el lenguaje del recolector y demás componentes (ver `docs/risks-and-open-questions.md`).
- Sirve de puerta objetiva para el trabajo de los agentes.
