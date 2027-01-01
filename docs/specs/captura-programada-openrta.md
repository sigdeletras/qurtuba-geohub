# Feature Implementation Spec: Actualización diaria de la oferta turística de OPEN RTA

## Source Feature

- `id`: `captura-programada-openrta`
- `area`: `datos`
- `depends_on`: `alta-catalogo-openrta` (`accepted` el 2027-01-01)
- `status`: `in_progress`
- Issue: [#308](https://github.com/sigdeletras/qurtuba-geohub/issues/308), unidad 2 de 2
- ADR: [0014](../adr/0014-actualizacion-programada-de-datos.md), aceptado el 2027-01-01
- Nivel: **L2**, por publicar sin revisión previa, escribir en el repositorio desde un workflow y cambiar el despliegue.
- Estado: **aprobada por el mantenedor el 2027-01-01**. La implementación requiere autorización aparte. El mismo día se añadieron las correcciones derivadas de la validación de la unidad 1.

## Goal

Mantener al día los recursos de OPEN RTA sin intervención. Cuando la fuente cambie, una tarea diaria captura, valida y publica los datos. Si algo falla, el sitio conserva la última versión válida y el mantenedor recibe un aviso.

## Job story

Cuando consulto la oferta turística de Córdoba, quiero que corresponda a la última versión publicada por la Junta de Andalucía y ver su fecha, para no trabajar con datos atrasados sin saberlo.

## Decisiones aceptadas (ADR 0014)

1. Rama `datos/openrta`, con un único commit que se sustituye en cada actualización.
2. Todo despliegue combina el código de `master` con los datos de esa rama.
3. Los datos se publican sin revisión humana previa; el resto de cambios sigue exigiendo PR.
4. Solo `GITHUB_TOKEN`, con permisos mínimos por trabajo.

## Decisiones del mantenedor (2027-01-01)

1. **Hora:** 06:17, hora de Madrid. La última actualización observada de la fuente fue a las 19:17 UTC, y se evita el inicio de la hora.
2. **Categoría sin registros:** si tenía menos de 50 entidades, se retira del dataset con un aviso y se publica el resto. Si tenía 50 o más, se detiene todo. Hoy la desaparición del único campamento bloquearía también las viviendas.
3. **Caída superior al 20 %:** el mantenedor la acepta ejecutando el workflow a mano con una opción explícita, válida solo para esa ejecución.
4. **Aviso de fallo:** el correo de GitHub Actions. No se abren Issues automáticos.

## Non-Goals

- Sin histórico de versiones ni comparación entre fechas.
- Sin otras fuentes; el mecanismo no se generaliza.
- Sin página de estado (`pagina-estado`) ni sistema de alertas propio (`alerta-mantenedor`).
- Sin cambios en campos publicados, corrección de coordenadas, umbrales o interfaz.
- Sin secretos, tokens personales, GitHub App, servicios externos ni dependencias nuevas.
- Sin actualizar la copia de `master`, que queda como muestra para desarrollo y pruebas.

## Acceptance Scenarios

### Scenario 1: La fuente ha cambiado

Given una fecha `lastUpdateData` distinta de la guardada
When se ejecuta la tarea
Then captura, valida, sustituye el commit de `datos/openrta` y lanza un despliegue. La ficha muestra la nueva fecha, `master` no cambia y la rama conserva un solo commit.

### Scenario 2: La fuente no ha cambiado

Given la misma fecha y la misma configuración de generación
When se ejecuta la tarea
Then termina con éxito sin descargar los registros, escribir en la rama ni desplegar.

### Scenario 3: Fallo de captura o validación

Given API caída, respuesta truncada, estructura distinta o umbral superado
When se ejecuta la tarea
Then termina con error antes de cualquier escritura. La rama y el sitio publicado no cambian.

### Scenario 4: Despliegue por un cambio de código

Given un merge en `master` y datos más recientes en `datos/openrta`
When se despliega
Then el sitio publica el código nuevo con los datos de la rama, no con la copia de `master`.

### Scenario 5: Datos ausentes o alterados

Given una rama inexistente, un fichero con SHA-256 distinto o una entrada no válida
When se despliega
Then el trabajo falla antes de construir y el sitio anterior sigue en línea.

### Scenario 6: Registro retirado en origen

Given un registro publicado que ya no está en la fuente
When se completa una actualización
Then deja de aparecer en el sitio y en la punta de `datos/openrta`.

### Scenario 7: Categorías y caídas

Given una categoría pequeña sin registros
When se actualiza
Then se publica el resto y el registro del workflow avisa de la retirada.

Given una categoría de 50 o más entidades que pierde más del 20 %, o que desaparece
When se ejecuta la tarea programada
Then falla. Solo una ejecución manual con la opción explícita la publica.

### Scenario 8: Captura incoherente

Given registros con una sola coordenada, una fecha `lastUpdateData` anterior a la publicada o un campo cuyo tipo ha cambiado
When se publica
Then los primeros cuentan como coordenadas mal formadas para el umbral del 2 %; los otros dos casos detienen la publicación sin cambiar los datos.

### Scenario 9: Error de escritura

Given un fichero de salida que no se puede escribir
When se publica
Then los GeoJSON y el índice quedan como estaban y el comando termina con un mensaje claro.

### Scenario 10: Ejecución fuera de `master`

Given una ejecución manual desde otra rama
When termina la captura
Then no escribe en `datos/openrta` ni despliega.

## Repository Research

Inspeccionado: ADR 0014, `.github/workflows/ci.yml` y `deploy-pages.yml`, `territorial/openrta.py`, la parte de OPEN RTA de `territorial/cli.py`, `sources/openrta/catalogo.json`, `vite.config.ts`, `package.json` y ajustes de Actions del repositorio.

No inspeccionado: comportamiento del catálogo y del visor cuando falta un recurso que tiene estilo o figura como capa principal.

- El despliegue solo instala Node. Lo lanzan los cambios en `master` y `workflow_dispatch`, con el grupo de concurrencia `github-pages`. El entorno solo admite `master`.
- El permiso por defecto de los workflows es de lectura: cada trabajo debe declarar los suyos.
- El ruleset protege `master`, no `datos/openrta`.
- `vite.config.ts` calcula las cifras de la portada desde `index.json` al construir. Los datos deben combinarse antes.
- `publish-openrta` compara las caídas con el índice que recibe. Si recibe el de `master`, compara con una copia antigua: hay que aplicar antes la última versión válida.
- `_check_drop` omite las categorías ausentes del resultado. Al permitir su retirada, debe contarlas como cero.
- `capture-openrta` comprueba `lastUpdateData` antes y después, pero siempre descarga los registros.
- Las transformaciones incluyen la fecha de consulta, así que la entrada del índice cambia en cada captura aunque los GeoJSON sean iguales.

## Technical Approach

### Contenido de `datos/openrta`

```text
dataset.json      entrada openrta-cordoba del índice
estado.json       versión del formato, lastUpdateData, fecha de consulta,
                  SHA-256 de la captura, commit de master y firma de configuración
recursos/*.geojson
README.md         qué es la rama y por qué no debe integrarse
```

No contiene la respuesta original, el informe ni la temática, que sigue en `master`. La **firma de configuración** es el SHA-256 de `catalogo.json` y `openrta.py`: si cambian en `master`, la siguiente ejecución regenera los datos aunque la fuente no haya cambiado.

### Script `scripts/datos-openrta.mjs`

En Node, para no añadir Python al despliegue:

- `exportar`: crea el contenido de la rama desde `public/data/catalogo/`.
- `verificar`: comprueba formato, rutas, tamaños, SHA-256, recuentos y que los recursos pertenecen a las categorías de `catalogo.json`. Rechaza rutas absolutas, `..` y ficheros no declarados.
- `aplicar`: verifica y después sustituye los GeoJSON y la entrada `openrta-cordoba` del índice. No cambia otros datasets. Retira los ficheros de categorías que ya no existan.

### Cambios en el pipeline

- `capture-openrta --known-update <fecha>`: si `lastUpdateData` coincide, termina con éxito sin descargar los registros ni escribir la captura.
- `publish-openrta`: retirada de categorías vacías según la decisión 2 y recuento cero en `_check_drop`. El informe y la salida las mencionan.
- Añadido tras las pruebas en Actions, a petición del mantenedor (2027-01-01): una respuesta completa que no es UTF-8 o JSON válido se descarga de nuevo, hasta tres respuestas por petición y dentro del límite global de 300 s, con diagnóstico sin contenido. La ejecución 53185023972 falló así en la búsqueda y la siguiente, con el mismo commit, funcionó. Los demás fallos siguen deteniendo la captura a la primera.

### Correcciones derivadas de la validación de la unidad 1

Ninguna afecta a los datos publicados hoy, pero sin revisión humana dejarían pasar errores:

- **H1. Una sola coordenada:** se clasifica como «mal formada», no como «sin coordenadas». Un registro sin ninguna de las dos sigue siendo «sin coordenadas».
- **H2. Captura antigua:** `publish-openrta` rechaza una `lastUpdateData` anterior a la fecha `actualizado` del dataset publicado, salvo con la opción `--accept-older`. El workflow no ofrece esa opción.
- **H3. Escritura:** si falla cualquier sustitución, se restauran todos los GeoJSON y el índice. Los errores de sistema se muestran como mensaje, sin traza.
- **H4. Tipos:** la lista curada declara el tipo de cada campo. Un valor de otro tipo, distinto de `null`, detiene la publicación.
- **Tests:** cubrir también el cómputo de las corregidas en el 2 %, el límite exacto de 50 entidades, la tolerancia de ida y vuelta, el campo `mobile` y el orden de escritura.

### Workflow `actualizar-openrta.yml`

Programado (`cron` con `timezone: Europe/Madrid`) y manual, con dos opciones: `forzar`, para regenerar sin cambios en la fuente, y `aceptar_caida`. Grupo de concurrencia propio, sin cancelar ejecuciones en curso.

| Trabajo     | Permisos          | Función                                                                        |
| ----------- | ----------------- | ------------------------------------------------------------------------------ |
| `capturar`  | `contents: read`  | Aplica la última versión válida, captura, publica en local, exporta y verifica |
| `guardar`   | `contents: write` | Verifica de nuevo, crea el commit sin historial y sustituye la rama            |
| `desplegar` | `actions: write`  | Lanza `deploy-pages.yml` sobre `master`                                        |

- `guardar` y `desplegar` solo se ejecutan desde `master` y si hay datos nuevos.
- El resultado pasa entre trabajos como artefacto con retención de un día. Nunca incluye la captura original.
- La rama se sustituye con `--force-with-lease` sobre el commit leído al inicio y una referencia literal. Si alguien la ha cambiado entretanto, falla.
- Las opciones manuales se pasan como variables de entorno, sin interpolarlas en comandos.
- Solo acciones oficiales ya usadas en el repositorio, más las de artefactos de GitHub.
- El resumen del workflow muestra fecha, recuentos por categoría y avisos, sin nombres ni direcciones.

Si `guardar` termina bien y `desplegar` falla, los datos se publican al reintentar ese trabajo o en el siguiente despliegue.

### Cambios en `deploy-pages.yml`

Antes de construir: obtener `datos/openrta` en una carpeta aparte, ejecutar `aplicar` y mostrar en el resumen la fecha y el commit de datos usados. Sin alternativa silenciosa a la copia de `master`.

## Entregas

El despliegue no puede exigir una rama que aún no existe, por lo que hay dos PR:

- **A:** script, cambios del pipeline y `actualizar-openrta.yml`. Tras integrarla, el mantenedor lanza la primera ejecución y se comprueba la rama.
- **B:** cambio de `deploy-pages.yml`. Solo se integra cuando la rama existe y `verificar` la acepta.

Entre A y B el sitio sigue mostrando la copia de `master`.

## Expected File Changes

- `.github/workflows/actualizar-openrta.yml` (crear, A) y `deploy-pages.yml` (modificar, B).
- `scripts/datos-openrta.mjs` y `scripts/datos-openrta.test.ts` (crear).
- `data-pipeline/src/qurtuba_geohub_data/territorial/openrta.py`, `cli.py` y `data-pipeline/tests/test_openrta.py` (modificar).
- `src/catalogo-presentacion.ts` o el visor, solo si un recurso ausente provoca un error.

## Visual Design Impact

Ninguno previsto: la ficha ya muestra la fecha de actualización. Hay que comprobar catálogo, `?tematica=turismo` y un enlace directo cuando falta una categoría.

## Durable Documentation Impact

- `docs/development/actualizacion-openrta.md`: ejecución manual, aceptación de caídas, recuperación de la rama, reactivación y retirada urgente de un registro (**create**).
- `AGENTS.md`: excepción de la rama de datos a la norma de PR, con enlace al ADR (**update**).
- `resources.md`, `feature_list.json` y `PROGRESS.md` (**update**).
- ADR 0014: **not needed**, salvo que la implementación se aparte de él.
- `ARCHITECTURE.md`, `CONSTRAINTS.md`: no existen.

## Implementation Plan y Tasks

Entrega A:

1. [x] Ejecutar `./init.sh` y crear la rama.
2. [x] Correcciones H1 a H4, `--known-update`, categorías vacías y `_check_drop`, con tests.
3. [x] `datos-openrta.mjs`, con tests de ida y vuelta, alteración y rutas no permitidas.
4. [x] Comprobar el comportamiento de la interfaz sin una categoría.
5. [x] Workflow de actualización y guía de operación.
6. [x] PR A. Tras el merge, el mantenedor lanza la primera ejecución.

Entrega B:

7. [x] Despliegue combinado y actualización de `AGENTS.md`.
8. [x] PR B. Tras el merge, comprobar el sitio publicado.
9. [ ] Observar al menos dos ejecuciones programadas y registrar evidencias.

## Verification Plan

- Python y frontend: los comandos de `AGENTS.md`, `npm run build` y `./init.sh`.
- Local: `exportar`, `verificar` y `aplicar` dan los mismos SHA-256; el resto del índice no cambia.
- Local, con una rama de datos simulada: construir y comprobar que `dist/` contiene sus datos y no los de `master`.
- Actions, desde una rama de prueba: captura correcta y captura con URL errónea. En ambos casos, `datos/openrta` no cambia (escenarios 3 y 10).
- Actions, desde `master`: con cambios, sin cambios y con `forzar`.
- Tras cada escritura: un solo commit en la rama, `master` intacto y fecha correcta en el sitio.
- Datos ausentes o alterados: con tests y en local; no se borra la rama real.

## Evidence To Capture

Enlaces a las ejecuciones por escenario, SHA-256 y fecha de la rama y del sitio, permisos efectivos de cada trabajo, duración, resultados de los gates y dos ejecuciones programadas con su hora real.

## Validator Checklist

Validación independiente obligatoria con `feature-validator`, en otra sesión:

- [ ] Los diez escenarios tienen evidencia; los que dependen de Actions, con ejecuciones reales.
- [ ] Ningún trabajo tiene más permisos de los declarados ni usa secretos.
- [ ] Ninguna ruta de ejecución escribe en `master` ni reescribe otra rama.
- [ ] La captura original no aparece en la rama, los artefactos ni los registros.
- [ ] El despliegue nunca recurre en silencio a la copia de `master`.
- [ ] Las caídas se comparan con la última versión válida.

## Riesgos

- **Publicación de un error válido:** los umbrales no detectan cambios pequeños ni valores erróneos. La fecha de consulta y los recuentos quedan en el resumen del workflow.
- **Datos personales:** se republican a diario sin revisión y la base legal sigue sin verificar. La guía debe explicar cómo retirar un registro con urgencia; un commit sustituido puede seguir accesible en GitHub durante un tiempo.
- **Bloqueo del despliegue:** si los datos no son válidos, tampoco se publica código. La guía debe incluir la recuperación.
- **Cambio de categorías en `master`:** una categoría eliminada hace que `verificar` rechace los datos anteriores hasta la siguiente actualización, que se puede lanzar a mano.
- **Programación:** GitHub puede retrasar u omitir ejecuciones, y desactiva la programación tras 60 días sin actividad en el repositorio. Ninguno de estos casos genera un aviso de fallo.

## Preguntas abiertas

Ninguna.

## Modelo recomendado para la implementación

`sonnet` (`claude-sonnet-5-6`), reasoning effort `medium`, para ambas entregas: el diseño está cerrado y las piezas son pequeñas. Escalar a `opus` (`claude-opus-5-6`) con effort `high` si hay que cambiar permisos, la sustitución de la rama no es segura, el despliegue falla sin causa clara o hay que apartarse del ADR.
