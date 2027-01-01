# ADR 0014: actualización programada de datos fuera de `master`

- Estado: aceptado por el mantenedor el 2027-01-01 (Issue #308)
- Fecha: 2027-01-01
- Contexto: ADR 0001, ADR 0004, ADR 0005 y ADR 0011
- Alcance: cómo se publican los datos que una tarea programada actualiza sin intervención. Primer caso: OPEN RTA. No cubre los datos IoT.

## Contexto

El mantenedor ha decidido que la oferta turística de OPEN RTA se actualice a diario. Los ADR 0001 y 0005 ya prevén tareas programadas y un recolector, pero no dicen cómo llegan sus resultados al sitio publicado.

Situación al 2027-01-01:

- El sitio se construye y despliega en GitHub Pages con cada cambio en `master`. Los datos del catálogo están versionados en esa rama.
- `master` solo admite cambios mediante PR con el check `quality` superado. Ningún actor puede saltarse la regla.
- Los nueve GeoJSON de OPEN RTA ocupan unos 6 MB. Contienen nombres, titulares y direcciones que pueden identificar a personas físicas.
- `capture-openrta` y `publish-openrta` ya funcionan sin intervención y no cambian los datos si falla una validación.

Por tanto, una tarea diaria no puede escribir en `master`. Aunque pudiera, cada actualización aumentaría el historial y fijaría en él datos que la fuente puede retirar después.

## Decisión

1. **Rama de datos.** La última versión válida se guarda en una rama dedicada, `datos/openrta`, que nunca se integra en `master`. Contiene los GeoJSON publicables, su entrada del índice y los metadatos de la captura. No contiene la respuesta original de la API.
2. **Un único commit.** Cada actualización sustituye el contenido de la rama con un commit sin historial. Es la única rama en la que se permite reescribir el historial de forma automática.
3. **Tarea diaria.** Un workflow de GitHub Actions consulta `lastUpdateData`. Si la fecha ha cambiado, captura, valida y genera los datos con el código de `master`. Si el resultado difiere del guardado, actualiza la rama y lanza el despliegue.
4. **Despliegue combinado.** Todo despliegue, también el causado por un cambio en `master`, toma el código de `master` y los datos de OPEN RTA de la rama de datos. Antes de construir el sitio comprueba los SHA-256 y la estructura. Si los datos no están o no son válidos, el despliegue falla y el sitio anterior sigue en línea.
5. **Publicación sin revisión previa.** Las actualizaciones de datos se publican sin revisión humana. La sustituyen las validaciones y umbrales de la especificación, comparados con la última versión válida. Los cambios de código, umbrales, campos, categorías y licencia siguen exigiendo PR.
6. **Copia en `master`.** Los GeoJSON versionados quedan como muestra para desarrollo y pruebas. No son la versión publicada ni sustituyen a la rama de datos si esta falla.
7. **Permisos mínimos.** Se usa el `GITHUB_TOKEN` del workflow, sin secretos ni tokens personales. Solo el trabajo que actualiza la rama puede escribir en el repositorio, y no ejecuta código procedente de la captura.
8. **Fallos visibles.** Una captura o validación fallida termina el workflow con error, conserva los datos publicados y genera el aviso de GitHub Actions. La ficha muestra la fecha de los datos.

La decisión 5 es una excepción, limitada a los datos de la rama dedicada, a la norma de que todo cambio pase por PR. El mantenedor la aprobó al aceptar este ADR. Extender el mecanismo a otra fuente requiere su propia especificación y aprobación.

El ADR 0005 establece que las retiradas del origen no causan borrado automático. Se interpreta que se refiere a **recursos** completos. Los **registros** que desaparecen de la fuente sí dejan de publicarse en la siguiente actualización.

## Consecuencias

### Positivas

- Los datos se actualizan sin intervención, servidor, base de datos ni coste de almacenamiento externo.
- El historial de `master` no crece cada día ni acumula versiones con datos personales.
- Un cambio de código no devuelve el sitio a datos antiguos, porque todos los despliegues usan la misma rama de datos.
- Siempre existe una última versión válida, independiente de la disponibilidad de la API.

### Costes y riesgos

- El sitio publicado ya no se reproduce solo con un commit de `master`: hace falta también el estado de la rama de datos. El despliegue debe registrar la fecha y los SHA-256 usados.
- Sin historial no se puede volver a una versión anterior ni analizar la evolución.
- Un error que cumpla todas las validaciones se publica sin que nadie lo revise.
- El despliegue de `master` pasa a depender de la rama de datos. Si se borra, no se puede desplegar hasta ejecutar de nuevo la tarea.
- **Retirada de datos personales:** sustituir el commit retira el registro del sitio y de la rama. El commit anterior puede seguir accesible en GitHub por su identificador durante un tiempo, y la copia de `master` lo conserva en su historial.
- **Puntualidad:** GitHub puede retrasar u omitir ejecuciones programadas. «Diaria» es un objetivo, no una garantía.
- **Desactivación:** en repositorios públicos, GitHub desactiva los workflows programados tras 60 días sin actividad. No se ha comprobado si los commits de la propia tarea cuentan como actividad.
- **Avisos:** los recibe quien modificó por última vez la programación. Una ejecución omitida o un workflow desactivado no generan un fallo, así que la fecha visible es la única señal.

## Alternativas consideradas

- **Una PR diaria con revisión humana.** Conserva el control actual, pero no es automática: los datos quedan pendientes de cada aprobación. Además, el historial crece con cada cambio.
- **Una PR diaria con merge automático.** Mantiene el check `quality`, pero no aporta revisión real. Las PR creadas con `GITHUB_TOKEN` dejan sus checks pendientes de aprobación, por lo que exigiría una GitHub App o un token personal. También aumenta el historial.
- **Capturar durante cada despliegue, sin guardar los datos.** Es lo más simple, pero una caída de la API impediría publicar cualquier cambio de código o devolvería el sitio a datos antiguos.
- **Guardar la última versión en la caché o en artefactos de Actions.** Evita la rama, pero ambos caducan: la caché, tras 7 días sin uso; los artefactos, a los 90 días por defecto.
- **Almacenamiento externo o adjuntos de una release.** Es viable y conviene reconsiderarlo si aumentan las fuentes o el volumen. Para 6 MB añade piezas sin una ventaja clara.
- **Consulta directa desde el navegador.** Ofrece el dato más reciente, pero depende de la API en cada visita y omite la validación y corrección de coordenadas.

## Cuestiones para la especificación

- Hora de ejecución. Conviene evitar el inicio de cada hora, cuando GitHub declara más carga.
- Categorías que se quedan sin registros. Dos tienen una sola entidad, y hoy su desaparición detiene toda la publicación.
- Cómo acepta el mantenedor una caída que supere el umbral.
- Cómo se combina la entrada de OPEN RTA con el índice, y qué ocurre si cambian las categorías en `master`.
- Si la alerta de GitHub basta o se abre un Issue cuando los datos llevan varios días sin comprobarse.
- Comprobación real: fallo de la API, datos sin cambios, despliegue desde `master` y ausencia de la rama.

## Referencias

Documentación de GitHub consultada el 2027-01-01:

- [Evento `schedule`](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows): rama, retrasos y desactivación.
- [`GITHUB_TOKEN`](https://docs.github.com/en/actions/concepts/security/github_token): puede lanzar `workflow_dispatch`; las PR que crea requieren aprobar sus checks.
- [Notificaciones de workflows](https://docs.github.com/en/actions/concepts/workflows-and-actions/notifications-for-workflow-runs).
- [Caché de Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching) y [artefactos](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts).
- [Límites de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits): 1 GB por sitio y 10 minutos por despliegue.
