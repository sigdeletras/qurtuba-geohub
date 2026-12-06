# Instrucciones para agentes

Este repositorio desarrolla `qurtuba-geohub`: una plataforma pública y estática de datos abiertos, gemelo digital 3D, datos IoT y experimentos documentados sobre Córdoba.

## Leer primero

- `CONTEXT.md`: vocabulario estable del dominio.
- `docs/build-brief.md`: objetivos, MVP y criterios de éxito.
- `docs/domain-model.md`: entidades, relaciones y ciclos de vida.
- `docs/risks-and-open-questions.md`: riesgos y decisiones pendientes.
- `docs/technical-discovery.md`: restricciones técnicas.
- `docs/ai-development.md`: estrategia de desarrollo asistido por IA y reglas de supervisión.
- `docs/adr/`: decisiones aceptadas que no deben contradecirse.

## Flujo de arranque

1. Confirma la raíz del repositorio y lee `PROGRESS.md`.
2. Lee `feature_list.json` y elige la primera feature pendiente cuya dependencia ya esté `accepted`.
3. Ejecuta `./init.sh`.
4. Si falla una verificación base, corrige esa base antes de continuar con trabajo funcional.

## Desarrollo mediante IA agéntica

- El proyecto se desarrolla con agentes y proveedores de IA, pero el mantenedor conserva la responsabilidad y aprobación final.
- Consulta `docs/ai-development.md` para conocer las herramientas contempladas, la situación de suscripciones y el enfoque de experimentación.
- No presupongas que una herramienta, modelo o plan de pago está contratado o disponible.
- No introduzcas secretos, credenciales ni datos sensibles en prompts, repositorios o servicios externos.
- Contrasta el código, los datos geoespaciales, las licencias y las afirmaciones técnicas generadas por IA.
- Documenta los experimentos y aprendizajes relevantes; no presentes capacidades hipotéticas como resultados demostrados.

## Reglas de trabajo

- Trabaja en una sola feature por sesión.
- No marques una feature como completa solo porque exista código nuevo.
- Mantén los cambios dentro del alcance de la feature seleccionada.
- No cambies silenciosamente las reglas de verificación.
- Actualiza artefactos duraderos al finalizar.
- La arquitectura v1 es estática: no introduzcas servidor propio ni base de datos salvo una decisión nueva y documentada.
- Todas las modificaciones se realizan en una rama específica y se proponen mediante Pull Request hacia `master`.
- No realices commits directos a `master`, no integres PR y no ejecutes cambios destructivos sin autorización expresa del mantenedor.

## Calidad de código

El ADR 0006 exige linting, formato, comprobación de tipos y tests desde el inicio, con pre-commit y CI en GitHub Actions.

- Lint: planificado. Comando concreto pendiente de elegir el lenguaje y las herramientas del componente.
- Formato: planificado. Comando concreto pendiente de elegir el lenguaje y las herramientas del componente.
- Tipos: planificados. Comando concreto pendiente de elegir el lenguaje y las herramientas del componente.
- Tests: planificados. Comando concreto pendiente de elegir el lenguaje y las herramientas del componente.
- Comprobación pre-bootstrap: `./init.sh` confirma honestamente que el producto aún no está inicializado.

El feature de bootstrap debe instalar y configurar esta base de calidad y actualizar `init.sh` con los comandos reales.

## Artefactos obligatorios

- `feature_list.json`: fuente de verdad del estado de las features.
- `PROGRESS.md`: estado verificable y sesión actual.
- `init.sh`: arranque y verificación estándar.

## Definition of Done

Una feature solo está terminada cuando:

- el comportamiento objetivo está implementado;
- sus verificaciones se han ejecutado;
- la evidencia se registra en `feature_list.json` o `PROGRESS.md`;
- el repositorio sigue arrancando con `./init.sh`;
- se actualiza la documentación afectada.

Antes de terminar una sesión, actualiza `PROGRESS.md` y `feature_list.json`, registra riesgos o bloqueos y deja una siguiente feature claramente identificable.
