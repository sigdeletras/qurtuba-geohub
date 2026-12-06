# Especificación de implementación: Elegir y configurar la pila técnica inicial

## Feature de origen

- `id`: `bootstrap-tecnico`
- `area`: infraestructura
- `depends_on`: ninguna
- `status`: `not_started`
- `source`: `feature_list.json`

## Objetivo

Preparar el repositorio con una aplicación web estática mínima y ejecutable, y un paquete Python para las tareas de datos. Usar Vite con TypeScript sin framework en el frontend y Python, gestionado con uv, para el procesamiento de datos. Establecer los gates iniciales de lint, formato, tipos, tests, pre-commit y CI requeridos por `AGENTS.md`.

La página pública será solo una base neutra. Debe compilar a ficheros estáticos y no introducir servidor, base de datos ni procesamiento funcional de datos.

## Fuera de alcance

- Implementar el visor 3D, catálogo, ingesta IoT, transformaciones geoespaciales o el pipeline real de datos.
- Añadir MapLibre/deck.gl a la página inicial; su uso se rige por ADR 0002 y la feature del visor.
- Desplegar el sitio en GitHub Pages o implementar publicación programada. GitHub Pages es el alojamiento inicial elegido, pero el despliegue corresponde a otra feature.
- Definir la identidad visual final o añadir un framework frontend más allá de TypeScript sin framework.
- Añadir dependencias geoespaciales de producción antes de que las requiera una feature de procesamiento de datos.

## Historia de usuario

Cuando el repositorio esté listo para pasar del descubrimiento a la implementación,
quiero una base reproducible para el frontend y las tareas de datos, con un gate de calidad ejecutable,
para añadir funcionalidades sin volver a elegir herramientas ni contradecir la arquitectura estática.

## Usuarios y permisos

- Visitante público: puede cargar la página provisional; no hay cuentas ni escritura.
- Mantenedor: puede instalar dependencias, ejecutar comprobaciones locales y usar los gates de pre-commit y CI.

## Escenarios de aceptación

### Escenario 1: Compilar el frontend estático

Dado un checkout limpio y el runtime Node.js LTS declarado,
cuando se instalen las dependencias desde el lockfile y se ejecute la compilación,
entonces Vite generará el sitio estático en `dist/` sin backend.

### Escenario 2: Abrir la página inicial

Dado que el servidor de desarrollo del frontend se ha iniciado manualmente,
cuando un visitante abra la URL local,
entonces verá una página sencilla y accesible que identifica Qurtuba Geohub como proyecto en preparación, sin funcionalidades de producto incompletas.

### Escenario 3: Preparar el paquete de tareas de datos

Dado que Python 3.12 o posterior y uv están disponibles,
cuando se sincronice el entorno de tareas desde su lockfile,
entonces el paquete mínimo `data-pipeline` se podrá importar y pasará su test de humo, sin requerir bibliotecas SIG ni servicios externos.

### Escenario 4: Aplicar el gate local de calidad

Dadas las dependencias del frontend y de Python instaladas,
cuando el mantenedor ejecute los comandos documentados y los hooks de pre-commit,
entonces pasarán lint, formato, tipos, tests y compilación estática; si falla una comprobación, el proceso terminará con código distinto de cero y mostrará el comando que falló.

### Escenario 5: Aplicar calidad en CI

Dado un push o pull request al repositorio,
cuando se ejecute el workflow de GitHub Actions,
entonces instalará dependencias bloqueadas y ejecutará las mismas comprobaciones y la compilación, sin credenciales ni secretos de despliegue.

### Escenario 6: Ejecutar la inicialización estándar

Dado que los runtimes y las dependencias requeridas están disponibles,
cuando el mantenedor ejecute `./init.sh`,
entonces se ejecutarán las comprobaciones no interactivas y la compilación, se devolverá un error explícito si algo falla y no se iniciará un servidor de desarrollo ni otro proceso de larga duración.

## Investigación del repositorio

### Archivos inspeccionados

- `AGENTS.md` — flujo del repositorio, arquitectura estática, requisitos de calidad y contrato de `init.sh`.
- `PROGRESS.md` — bootstrap es la primera feature preparada; la pila técnica sigue pendiente.
- `feature_list.json` — alcance de origen y features posteriores de calidad, CI y despliegue.
- `init.sh` — actualmente informa del estado pre-bootstrap y no ejecuta comprobaciones.
- `README.md`, `CONTEXT.md`, `DESIGN.md` — alcance del producto, convención documental en español y dirección visual provisional.
- `docs/build-brief.md`, `docs/domain-model.md`, `docs/technical-discovery.md`, `docs/risks-and-open-questions.md` — arquitectura estática, necesidades de procesamiento de datos, dudas sobre la pila y decisión de alojamiento.
- `docs/adr/0001-arquitectura-estatica-sin-base-de-datos.md` a `docs/adr/0006-calidad-desde-el-inicio.md` — restricciones aceptadas sobre publicación estática, visualización, flujos de datos y calidad.

### Patrones existentes que se deben seguir

- El idioma de la documentación es español; los términos técnicos y los identificadores de código pueden mantenerse en inglés.
- La arquitectura v1 es estática; las tareas programadas publican ficheros en vez de servir peticiones.
- `init.sh` es la comprobación estándar del repositorio y no debe iniciar procesos de larga duración.
- El ADR 0006 exige lint, formato, tipos, tests, pre-commit y CI con GitHub Actions.
- La página inicial debe usar el estilo neutro de `DESIGN.md`, sin inventar una identidad definitiva.
- `./init.sh` se verificó con Git Bash y reportó correctamente el estado pre-bootstrap. En ese entorno hay Node.js 26, npm 11, Python 3.13 y uv 0.9.16; son observaciones, no requisitos de versión del proyecto.

### Carencias actuales

- No hay código de aplicación, manifiestos de dependencias, tests ni directorio `docs/specs/`.
- No existe aún configuración de runtime, gestor de paquetes, framework de tests ni herramientas de calidad; esta especificación fija las elecciones iniciales para implementarlas.
- El alcance de `calidad-inicial` y `ci-github-actions` se ha absorbido en `bootstrap-tecnico`, de acuerdo con `AGENTS.md`. Sus entradas duplicadas se retiraron del backlog y sus dependencias se redirigieron a bootstrap; esta feature sigue sin completar hasta ejecutar y validar el trabajo.
- El repositorio no tiene un harness E2E persistente. La página provisional se puede cubrir con un test DOM focalizado y una comprobación manual de la vista local; no se justifica añadir un framework E2E para este alcance.

## Enfoque técnico

- Usar Vite con TypeScript sin framework para el frontend estático. Mantener pequeño `src/`, activar TypeScript estricto y producir `dist/`. No añadir framework ni dependencias de mapas en este bootstrap.
- Usar npm con lockfile versionado y Node.js 24 LTS. Registrar el runtime seleccionado en la configuración del proyecto.
- Crear `data-pipeline/` como paquete Python independiente con estructura `src/` y lockfile de uv. Requerir Python 3.12 o posterior y no añadir dependencias de runtime hasta que una feature de datos las necesite.
- Configurar ESLint, Prettier, TypeScript y Vitest con jsdom para el frontend; Ruff, mypy y pytest para Python. Ejecutar Vitest en modo no interactivo (`vitest run`). Añadir un test de humo de importación del paquete y un test focalizado de renderizado de la página, sin crear comportamiento de procesamiento de datos ficticio solo para tener tests.
- Configurar pre-commit para ejecutar las comprobaciones de calidad del repositorio. Añadir CI en GitHub Actions para pushes y pull requests, instalando desde lockfiles y ejecutando esas comprobaciones y la compilación frontend.
- Actualizar `init.sh` para verificar herramientas necesarias, sincronizar dependencias, ejecutar el gate y compilar el frontend. Debe informar explícitamente de herramientas ausentes o comandos fallidos y no iniciar una vista previa.
- Mantener públicos y estáticos los ficheros del proyecto y de datos; no añadir secretos, backend, base de datos ni automatización de despliegue.

## Cambios de archivos previstos

- `package.json`, `package-lock.json`, `index.html`, `src/main.ts`, `src/style.css` y configuración de Vite/TypeScript — crear el frontend mínimo y scripts reproducibles.
- Configuración de ESLint, Prettier y Vitest, además de tests focalizados — crear las comprobaciones iniciales.
- `data-pipeline/pyproject.toml`, `data-pipeline/uv.lock`, `data-pipeline/src/`, `data-pipeline/tests/` — crear el paquete Python y sus comprobaciones reproducibles.
- `.pre-commit-config.yaml` y `.github/workflows/ci.yml` — crear gates locales de pre-commit y CI para pull requests.
- `.gitignore` y `.nvmrc` (o equivalente) — excluir ficheros generados y fijar la línea de runtime Node.js.
- `init.sh` — sustituir las instrucciones pre-bootstrap por comandos reales no interactivos de comprobación y compilación.
- `AGENTS.md` — reemplazar los comandos de calidad pendientes y documentar los runtimes requeridos.
- `README.md`, `docs/technical-discovery.md` y `docs/risks-and-open-questions.md` — registrar la pila elegida y resolver el bloqueo de selección.
- `docs/adr/0007-pila-inicial-frontend-y-procesamiento.md` — registrar la pila aceptada, alternativas y consecuencias, dado que determina los límites duraderos del frontend y de las tareas de datos.
- `feature_list.json` y `PROGRESS.md` — registrar evidencias y estado solo tras validar; no aceptar la feature solo porque existan archivos. Las dependencias afectadas por la absorción del trabajo de calidad/CI apuntan a bootstrap.
- `ARCHITECTURE.md` y `CONSTRAINTS.md` — no necesarios; los límites estáticos ya están cubiertos por los ADR aceptados y el descubrimiento técnico.

## Impacto en diseño visual

- ¿Hay interfaz? Sí, solo una página provisional.
- Fuente de diseño: `DESIGN.md`.
- Pantalla/estado afectado: página inicial, estado neutro «en preparación».
- ¿Hace falta un artefacto de diseño nuevo? No; usar estilo neutro mínimo y no inventar tokens de marca más allá de lo necesario para que el contenido sea legible.

## Impacto en documentación duradera

- `ARCHITECTURE.md`: no crear — no hace falta un resumen arquitectónico aparte para esta feature.
- `CONSTRAINTS.md`: no crear — los ADR existentes y el descubrimiento técnico siguen siendo la fuente de restricciones.
- `AGENTS.md`: actualizar — registrar runtimes y comandos reales de calidad e inicialización.
- `README.md`: actualizar — describir la pila inicial y cómo ejecutarla sin afirmar que las funcionalidades del producto ya están implementadas.
- `docs/technical-discovery.md`: actualizar — sustituir la pila pendiente por la elegida para frontend y tareas de datos.
- `docs/risks-and-open-questions.md`: actualizar — retirar el bloqueo de selección de pila y conservar riesgos de compatibilidad que queden por validar.
- `docs/adr/0007-pila-inicial-frontend-y-procesamiento.md`: crear — documentar la decisión duradera y sus alternativas.
- `feature_list.json` y `PROGRESS.md`: actualizar tras implementar y verificar; el estado de aceptación queda bajo control del validador.

## Plan de implementación

1. Añadir el frontend Vite + TypeScript sin framework y el esqueleto Python/uv con dependencias bloqueadas.
2. Añadir tests focalizados y configurar lint, formato, tipos, tests y compilación.
3. Configurar pre-commit y GitHub Actions para ejecutar las mismas comprobaciones desde instalaciones limpias.
4. Actualizar `init.sh`, la documentación y el ADR; después registrar evidencias de verificación.

## Tareas de implementación

- [ ] Crear el frontend estático, la configuración TypeScript estricta y el lockfile de npm.
- [ ] Crear el paquete Python con estructura `src/`, proyecto/lockfile uv y test de humo de importación, sin dependencias SIG de runtime.
- [ ] Configurar y ejecutar lint, formato, tipos y tests para ambos lenguajes; añadir un test DOM focalizado para el frontend.
- [ ] Configurar pre-commit y CI para ejecutar las comprobaciones y la compilación desde un checkout limpio.
- [ ] Actualizar `init.sh` para ejecutar comprobaciones y build, informar de errores y no iniciar procesos de larga duración.
- [ ] Actualizar el ADR, README, descubrimiento técnico, riesgos, instrucciones de agentes y evidencias de progreso.

## Plan de verificación

- `npm ci` — instala el frontend desde el lockfile versionado.
- `npm run lint`, `npm run format:check`, `npm run typecheck` y `npm test` — todos pasan.
- `npm run build` — genera `dist/` y devuelve error si falla la compilación.
- `uv sync --locked --directory data-pipeline` — instala el entorno Python de forma reproducible.
- `uv run --directory data-pipeline ruff check src tests`, `uv run --directory data-pipeline ruff format --check src tests`, `uv run --directory data-pipeline mypy src` y `uv run --directory data-pipeline pytest` — todos pasan.
- `pre-commit run --all-files` — pasa en el repositorio.
- `./init.sh` — ejecuta comprobaciones y build, termina correctamente y no inicia un servidor; comprobar también que una verificación fallida devuelve código distinto de cero.
- Iniciar manualmente la vista previa frontend y confirmar que el título y el estado «en preparación» son legibles. No se requiere E2E: el único comportamiento visible es una página provisional y el test DOM focalizado/build cubren este alcance sin harness E2E existente.

Comandos de calidad que debe ejecutar el equipo (registrados en el `AGENTS.md` actualizado):

- Frontend: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run build`.
- Python: los cuatro comandos `uv run --directory data-pipeline ...` indicados arriba.
- Repositorio: `pre-commit run --all-files`.
- CI: los mismos checks en pushes y pull requests; sin despliegue en esta feature.

## Evidencias a recopilar

- Resultado satisfactorio de instalación limpia de dependencias y compilación frontend.
- Salida correcta de cada comando local de calidad y de `pre-commit run --all-files`.
- URL/estado de la ejecución CI para la rama de la feature.
- Salida correcta de `./init.sh` y prueba negativa que demuestre que un comando fallido devuelve un código distinto de cero.
- Confirmación manual de la página provisional.
- Actualizar verificación/evidencias en `feature_list.json` y `PROGRESS.md` solo cuando existan estos resultados.

## Lista de validación

- [ ] La implementación respeta el alcance y conserva la arquitectura estática de v1.
- [ ] Pasan los escenarios de aceptación; no se añadieron mapa, procesamiento real, servidor ni base de datos.
- [ ] Las dependencias de frontend y Python están bloqueadas y son reproducibles.
- [ ] Lint, formato, tipos, tests, pre-commit, build y CI pasan con evidencias.
- [ ] `./init.sh` ejecuta comprobaciones y build, muestra errores explícitos y no inicia procesos de larga duración.
- [ ] La documentación registra pila, runtimes, comandos y motivo del ADR sin afirmar funcionalidades no implementadas.
- [ ] La base de calidad y CI queda implementada dentro de bootstrap; ninguna feature posterior duplicada figura como pendiente.
- [ ] `feature_list.json` y `PROGRESS.md` registran evidencias; la feature no se acepta solo porque haya código.
- [ ] No se añadieron funcionalidades de producto ajenas al alcance.
