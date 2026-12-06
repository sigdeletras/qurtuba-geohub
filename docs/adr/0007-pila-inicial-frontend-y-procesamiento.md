# ADR 0007: Pila inicial para frontend y tareas de datos

Estado: aceptada. Fecha: 2026-12-06.

## Contexto

El proyecto necesita una interfaz pública estática y tareas reproducibles para procesar y publicar datos. La v1 no incorpora servidor ni base de datos (ADR 0001). La visualización 3D se implementará posteriormente con MapLibre GL JS y deck.gl (ADR 0002).

## Decisión

- Usar Vite con TypeScript sin framework para el frontend estático y Node.js 24 o posterior.
- Usar Python 3.12 o posterior para las tareas de datos, con uv como gestor de dependencias y lockfile.
- Mantener inicialmente las dependencias de runtime de Python vacías; añadir librerías geoespaciales cuando una feature las necesite.
- Aplicar ESLint, Prettier, TypeScript y Vitest al frontend; Ruff, mypy y pytest a Python.
- Ejecutar los checks mediante pre-commit y GitHub Actions. `init.sh` instala desde los lockfiles, ejecuta el gate y compila el frontend.

## Alternativas consideradas

- Framework frontend completo: no se añade en el bootstrap porque la página inicial no lo necesita y aún no hay flujos de interfaz que lo justifiquen.
- JavaScript también para procesamiento: Python se selecciona para las tareas de datos y su ecosistema geoespacial; se podrán añadir dependencias de forma gradual.
- Instalar dependencias sin lockfile: descartado porque impediría instalaciones reproducibles para el mantenedor y CI.

## Consecuencias

- El frontend genera ficheros estáticos compatibles con el alojamiento inicial en GitHub Pages.
- El repositorio mantiene dos entornos de desarrollo: npm para frontend y uv para tareas de datos.
- El gate inicial cubre ambos lenguajes y se ejecuta localmente y en CI.
- Las versiones y librerías geoespaciales concretas deben validarse al implementar las features que las necesiten.
