# Registro de progreso

## Estado verificable actual

- Raíz del repositorio: raíz de `qurtuba-geohub`.
- Ruta de arranque estándar: `./init.sh`.
- Ruta de verificación estándar: `./init.sh`.
- Feature activa: `visor-navegacion-3d`; implementación en la rama `feat/visor-pnoa-cordoba`.
- Estado de bootstrap: `accepted`; validación independiente aceptada, PR #4 integrado en `master` y CI remota en verde.
- Decisión operativa: GitHub Pages como hosting inicial revisable para la plataforma estática.
- Última verificación: 2026-12-06, `./init.sh` pasa con los gates frontend y Python y compila portada/visor; navegador confirma WMS PNOA en 2D, teselas 3D, retorno a portada y layout sin desbordamiento en móvil.

## Registro de sesiones

### Sesión 001

- Fecha: 2026-12-06
- Proveedor de IA: no registrado.
- Modelo: no registrado.
- Tipo de esfuerzo: no registrado.
- Objetivo: Crear el harness mínimo de arranque.
- Completado: `AGENTS.md`, `init.sh`, `PROGRESS.md` y `feature_list.json` preparados o actualizados.
- Verificación: pendiente de validar JSON, dependencias y modo ejecutable de `init.sh`.
- Evidencia: descubrimiento cerrado disponible en `CONTEXT.md`, `docs/build-brief.md`, `docs/domain-model.md`, `docs/risks-and-open-questions.md`, `docs/technical-discovery.md` y `docs/adr/`.
- Riesgo conocido: lenguaje, framework y herramientas concretas aún sin decidir.
- Siguiente paso: ejecutar `feature-spec` para `bootstrap-tecnico`.

### Sesión 002

- Fecha: 2026-12-06
- Proveedor de IA: no registrado.
- Modelo: no registrado.
- Tipo de esfuerzo: no registrado.
- Objetivo: Registrar el hosting inicial de la plataforma.
- Completado: GitHub Pages quedó documentado como opción inicial revisable en el descubrimiento técnico, el brief, los riesgos y la feature de despliegue.
- Verificación: JSON válido en `feature_list.json`; comprobación documental de referencias y estado.
- Riesgo conocido: validar límites de tamaño, rutas y flujo de publicación al implementar el despliegue.
- Siguiente paso: ejecutar `feature-spec` para `bootstrap-tecnico`.

### Sesión 003

- Fecha: 2026-12-06
- Proveedor de IA: no registrado.
- Modelo: no registrado.
- Tipo de esfuerzo: no registrado.
- Objetivo: Resolver el solapamiento entre bootstrap, calidad inicial y CI.
- Completado: los alcances de `calidad-inicial` y `ci-github-actions` se integraron en `bootstrap-tecnico`; las dependencias afectadas apuntan ahora a bootstrap. No se marcó ninguna feature como completada.
- Verificación: JSON válido y referencias de dependencias consistentes; la especificación de bootstrap refleja el alcance consolidado.
- Riesgo conocido: falta implementar y ejecutar los gates definidos por la especificación.
- Siguiente paso: implementar `bootstrap-tecnico` siguiendo `docs/specs/bootstrap-tecnico.md`.

### Sesión 004

- Fecha: 2026-12-06
- Proveedor de IA: GitHub Copilot (Copilot SDK en VS Code).
- Modelo: no disponible en los metadatos de esta sesión.
- Tipo de esfuerzo: no disponible en los metadatos de esta sesión.
- Objetivo: Registrar proveedor, modelo y tipo de esfuerzo en cada sesión.
- Completado: se añadieron los tres campos a todas las sesiones registradas; los datos históricos no disponibles se identifican explícitamente.
- Verificación: revisión del registro para confirmar que cada sesión incluye los tres campos.
- Riesgo conocido: completar proveedor, modelo y tipo de esfuerzo al registrar futuras sesiones.
- Siguiente paso: implementar `bootstrap-tecnico` siguiendo `docs/specs/bootstrap-tecnico.md`.

### Sesión 005

- Fecha: 2026-12-06
- Proveedor de IA: GitHub Copilot (Copilot SDK en VS Code).
- Modelo: no disponible en los metadatos de esta sesión.
- Tipo de esfuerzo: no disponible en los metadatos de esta sesión.
- Objetivo: Implementar `bootstrap-tecnico`.
- Completado: frontend estático Vite + TypeScript, paquete Python con uv, gates de calidad locales, pre-commit, workflow CI y documentación de la pila.
- Verificación: `npm run check`, `npm run build`, checks Python, `pre-commit run --all-files` y `./init.sh` pasaron. La prueba de fallo por falta de `uv` también devolvió error explícito. GitHub Actions finalizó correctamente para el commit `578a611`.
- Riesgo conocido: la feature sigue `in_progress` hasta registrar la aceptación.
- Siguiente paso: confirmar la aceptación y proponer un PR hacia `master`.

### Sesión 006

- Fecha: 2026-12-06
- Proveedor de IA: GitHub Copilot (Copilot SDK en VS Code).
- Modelo: no disponible en los metadatos de esta sesión.
- Tipo de esfuerzo: no disponible en los metadatos de esta sesión.
- Objetivo: Registrar la aceptación de `bootstrap-tecnico` tras su integración.
- Completado: estado actualizado a `accepted` después del veredicto independiente `accept` y la integración del PR #4.
- Verificación: GitHub Actions pasó para el commit `95e3969` en push y pull request; `feature_list.json` y `git diff --check` validados.
- Riesgo conocido: la portada no estará disponible públicamente hasta que se revise e integre el PR #5 en `master`; CI remota aún en ejecución.
- Siguiente paso: revisión e integración mantenida del PR #5 y confirmar el primer despliegue en Pages.

### Sesión 007

- Fecha: 2026-12-06
- Proveedor de IA: GitHub Copilot (Copilot SDK en VS Code).
- Modelo: no disponible en los metadatos de esta sesión.
- Tipo de esfuerzo: no disponible en los metadatos de esta sesión.
- Objetivo: Implementar una portada informativa básica y preparar su publicación en GitHub Pages.
- Completado: añadida una portada en español con áreas previstas y aviso explícito de disponibilidad; configurado un workflow de publicación al actualizar `master`; añadida la feature `portada-publica-inicial`; abierto PR #5 hacia `master` y configurada Pages con fuente GitHub Actions.
- Verificación: `npm run check`, `npm run build` y `./init.sh` pasaron; el navegador integrado mostró todo el contenido y confirmó que no hay desbordamiento horizontal en un viewport de 300 px. CI remota está en ejecución.
- Riesgo conocido: la publicación pública espera la revisión e integración mantenida del PR #5.
- Siguiente paso: revisar e integrar el PR #5 y verificar el primer despliegue público.

### Sesión 009

- Fecha: 2026-12-06
- Proveedor de IA: GitHub Copilot (Copilot SDK en VS Code).
- Modelo: no disponible en los metadatos de esta sesión.
- Tipo de esfuerzo: no disponible en los metadatos de esta sesión.
- Objetivo: Implementar un visor inicial de Córdoba con ortofotografía PNOA 2D y teselas 3D accesible desde la portada.
- Completado: página estática `visor.html`, navegación 2D/3D con MapLibre y deck.gl, cargas 3D diferidas, controles y atribuciones; creada la especificación y actualizados diseño, descubrimiento, README y backlog. La vista inicia centrada en Córdoba sin fijar límites de zona piloto.
- Verificación: `./init.sh` pasó con pre-commit, gates frontend/Python y build de ambas entradas. `npm audit --omit=dev` encontró 0 vulnerabilidades. En navegador se verificaron WMS PNOA visible, tileset 3D cargado, vuelta a portada y viewport de 375 px sin desbordamiento horizontal. MapLibre 5.24.1 se eligió tras observar incompatibilidad del overlay con 6.x.
- Riesgo conocido: no se ha delimitado la zona piloto; falta confirmar formalmente la cobertura y las condiciones de uso del servicio 3D. Vite también avisa de chunks grandes; el código 3D se carga bajo demanda y el rendimiento queda por medir. La feature sigue `in_progress` hasta validación independiente.
- Siguiente paso: validar `visor-navegacion-3d` y después delimitar la zona piloto antes de añadir LOD1, LiDAR o datos IoT.
