# Especificación: ficha de conjunto de datos más clara y búsqueda que señala el recurso

## Feature de origen

- id: `catalogo-ficha-busqueda`
- Origen: `ideas.md`, ID-022 e ID-023, y revisión del catálogo del 2027-01-02. Issue: [#357](https://github.com/sigdeletras/qurtuba-geohub/issues/357)
- area: `catalogo`
- depends_on: [`catalogo-conjuntos-tematicos`, `alta-catalogo-openrta`]
- status: `accepted` (2027-01-02, PR #364)
- nivel: L1 (mejora una página existente; sin cambios de datos, CRS, pipeline, dependencias ni arquitectura)
- estado de especificación: decisiones de alcance confirmadas por el mantenedor el 2027-01-02; la especificación se aprueba con la integración de su PR
- skill: `feature-spec`

## Objetivo

Quien busca un dato llega al recurso concreto, no solo al conjunto que lo contiene. Al abrir la ficha ve primero de quién es, qué fecha tiene y qué significa esa fecha, con qué licencia se usa y qué ámbito cubre.

## No objetivos

- Dar de alta datos, cambiar `public/data/catalogo/` o añadir campos a `index.json`.
- Reescribir descripciones (ID-020), relacionar recursos (ID-028) o inventariar fuentes (ID-007).
- Ficha propia del catálogo (#354) y correspondencias INSPIRE (#160).
- Cambiar qué conjuntos devuelve la búsqueda, su orden o sus filtros.
- Cambiar el panel Catálogo del Explorador y del Gemelo urbano.
- Dar una fecha propia a cada recurso.

**Parada:** si hace falta cambiar `index.json`, sus generadores o la rama `datos/openrta`, detenerse y revisar el nivel.

## Job story

Cuando busco «farmacia», quiero saber qué recurso la contiene y de cuándo son los datos, para decidir si me sirve sin recorrer 34 recursos.

Visitante anónimo, sin cuentas ni almacenamiento.

## Diseño

### 1. Orden de la ficha

1. Volver, título, descripción y temáticas, como hoy.
2. **Datos esenciales** (`<dl>`): Productor, Fecha (con su explicación), Licencia y Ámbito territorial.
3. **Recursos disponibles:** una tarjeta por recurso y, debajo, la tabla actual dentro de un `<details>` cerrado, «Comparar los recursos en una tabla».
4. **Más información:** Atribución, Fuente original, Formato, Referencia INSPIRE y la nota actual sobre ficheros originales o derivados.

La tabla conserva sus seis columnas, incluida la huella SHA-256. Como queda plegada, el enlace a la fuente original, que hoy solo está en ella, se añade también a cada tarjeta: «Origen de <nombre>», junto a las acciones. «Transformaciones aplicadas» y la nota de origen no cambian.

### 2. Qué significa la fecha

`actualizado` tiene un significado distinto en cada fuente, así que un texto único sería falso:

| Conjuntos | De dónde sale | Etiqueta | Explicación en la ficha |
|---|---|---|---|
| 13 municipales | `metadata_modified` de la ficha en el CKAN (`catalogo-geojson-municipal.md`) | Ficha municipal modificada | «Última modificación de la ficha en el portal municipal. Los datos pueden ser anteriores.» |
| 13 de DERA (`dera-*`) | Fecha que indica la fuente para DERA en conjunto (`extraccion-capas-dera-cordoba.md`) | DERA actualizado | «Última actualización de DERA en conjunto. Algunos recursos usan fuentes anteriores: consulta su descripción.» |
| CDAU | `fecha_real` más reciente entre sus capas (`alta-catalogo-cdau.md`) | Registro más reciente | «Fecha del registro más reciente. La fuente no publica una fecha para el conjunto.» |
| ESPAND | Última actualización de la página del producto (`alta-catalogo-espand.md`) | Producto actualizado | «Última actualización que indica la página del producto.» |
| OPEN RTA | `lastUpdateData` de la API (`alta-catalogo-openrta.md`) | Datos actualizados | «Última actualización de los datos que declara la API de OPEN RTA.» |

- El listado muestra la etiqueta y la fecha («DERA actualizado: 18/06/2026»). La ficha añade la explicación como texto visible, no solo en un `title`.
- Sin fecha: «Fecha no disponible», sin explicación.
- Un conjunto sin significado registrado muestra «Actualizado» sin explicación, y un test falla para obligar a registrarlo.
- El filtro «Actualizado desde / hasta» no cambia.

### 3. Recursos que coinciden con la búsqueda

Solo cuando hay texto de búsqueda y el conjunto tiene más de un recurso. Se usa la misma normalización que hoy (sin tildes ni mayúsculas, por fragmento de palabra).

1. Se apartan las palabras que aparecen en el título, el productor o el ámbito del conjunto. Así, «farmacias Córdoba» busca «farmacias» en los recursos.
2. Si quedan palabras, coinciden los recursos que las contienen todas en su **nombre**. Si no hay ninguno, los que las contienen todas entre su nombre y su **descripción**.
3. Si no queda ninguna, coinciden solo los recursos cuyo **nombre** contiene todas las palabras buscadas.
4. Si nada coincide, la tarjeta queda como hoy.

Presentación, bajo la descripción del conjunto: «Recursos que coinciden:» o «Mencionado en la descripción de:», según el caso, y hasta tres enlaces. Si hay más, un `<details>` «Ver otros N» con el resto. Orden del catálogo.

Resultados simulados con el índice del 2027-01-02:

| Búsqueda | Conjuntos con recursos señalados |
|---|---|
| farmacia · farmacias córdoba · farmacias dera | DERA · Servicios: Farmacias |
| museo | Patrimonio y cultura: Museos. DERA · Servicios: Museos |
| paradas de taxi | Movilidad y aparcamiento: Paradas de Taxi |
| parada autobús | DERA · Transportes y comunicaciones: Paradas de autobús. Movilidad y aparcamiento aparece sin recursos señalados |
| agua | DERA · Hidrografía: 4 por nombre (tres y «Ver otro»). DERA · Medio físico: 3 por descripción |
| dera | Ninguno: la palabra está en el título |

### 4. Enlace al recurso

Cada enlace abre la ficha con `&recurso=<id>` y conserva los filtros. La ficha lleva el foco al título de esa tarjeta, la deja a la vista y la marca con borde y el texto «Recurso buscado». Un `recurso` desconocido se ignora. «Volver al catálogo» recupera la búsqueda, sin `recurso`.

## Criterios de aceptación

1. **Orden.** Given la ficha de cualquier conjunto, Then productor, fecha, licencia y ámbito aparecen antes de los recursos, y ningún metadato del conjunto se repite en «Más información».
2. **Recursos.** Then hay una tarjeta por recurso, con todo lo que muestra hoy más el enlace a su origen. La tabla aparece plegada, se abre con teclado y conserva sus seis columnas.
3. **Fecha.** Then cada uno de los 29 conjuntos muestra la etiqueta y la explicación de su fuente; un test falla si un conjunto del índice no tiene significado registrado.
4. **Fecha desconocida.** Given `actualizado: null`, Then el listado y la ficha muestran «Fecha no disponible».
5. **Coincidencias.** Given cada búsqueda de la tabla del apartado 3, Then se señalan los recursos indicados y ningún otro en esos conjuntos.
6. **Sin coincidencia en recursos.** Given «dera», o una búsqueda vacía con filtros, Then no se señala ningún recurso.
7. **Muchos recursos.** Given más de tres coincidencias, Then se ven tres y el resto se despliega con teclado.
8. **Enlace.** When se activa «Farmacias» en «DERA · Servicios», Then se abre la ficha con el foco en esa tarjeta, visible y marcada. Recargar la página da el mismo resultado; «Volver» y el botón Atrás recuperan la búsqueda.
9. **Resultados intactos.** Then los conjuntos devueltos, su orden, los recuentos, los filtros y las direcciones actuales no cambian, tampoco en los paneles de los visores.
10. **Texto seguro.** Nombres, descripciones y parámetros de la URL se muestran escapados.
11. **Accesibilidad y anchos.** Jerarquía `h1`–`h3` sin saltos, foco visible, enlaces con nombre propio y marca que no depende solo del color. Sin desbordamiento horizontal a 320, 375, 768 y 1280 px, ni errores en consola.
12. **Comandos.** `npm run check`, `npm run build` y `./init.sh` terminan bien.

## Investigación del repositorio

Inspeccionado el 2027-01-02:

- `src/catalogo.ts`: `renderTarjetaDataset`, `renderRecurso`, `renderTablaRecursos`, `renderFichaDataset` e `iniciarCatalogo`, que hace `scrollTo(0, 0)` al abrir una ficha.
- `src/catalogo-data.ts`: `filtrarDatasets` y `normalizar`. `viewer-catalog-panels.ts` también usa `filtrarDatasets`: por eso no se toca.
- `src/catalogo.test.ts`: cuatro pruebas esperan `.cat-table`, que se mantiene. Se añade que esté plegada.
- `src/catalogo-presentacion.ts`: precedente de configuración por conjunto fuera del índice.
- `scripts/catalogo-datos.mjs`, `scripts/datos-openrta.mjs` y `data-pipeline/`: generan `actualizado`.
- `docs/domain-model.md`: «La fecha de modificación de la ficha del catálogo no se considera necesariamente fecha de actualización del fichero». Hoy la interfaz no lo aclara.
- No hay E2E persistente: se cubre con Vitest y comprobación manual en navegador.

## Enfoque técnico

1. **`src/catalogo-fechas.ts` (nuevo):** `significadoFecha(datasetId): { etiqueta: string; explicacion: string } | null`. Los `id` municipales se listan uno a uno; DERA se resuelve por el prefijo `dera-`. Así no cambia el índice ni la validación de OPEN RTA.
2. **`recursosCoincidentes(dataset, texto)`** en `catalogo-data.ts`: función pura que devuelve `{ por: "nombre" | "descripcion"; recursos: Recurso[] } | null`.
3. **`urlCatalogo(filtros, datasetId, recursoId?)`:** tercer parámetro opcional; las llamadas actuales no cambian.
4. **Foco:** tras pintar la ficha, `iniciarCatalogo` busca la tarjeta comparando el `id` del recurso con los del conjunto, sin construir un selector con el valor de la URL. El título lleva `tabindex="-1"`.

## Cambios previstos

| Archivo | Cambio |
|---|---|
| `src/catalogo-fechas.ts` y su test | Nuevo: significado de la fecha y cobertura de los 29 conjuntos |
| `src/catalogo-data.ts` | `recursosCoincidentes` y `recursoId` en `urlCatalogo` |
| `src/catalogo.ts` | Ficha, tarjeta de resultado y foco en el recurso |
| `src/catalogo.test.ts` | Criterios 1, 2 y 4 a 10 |
| `src/style.css` | Datos esenciales, tabla plegada, coincidencias y recurso marcado |

## Impacto visual

Hay interfaz, según `DESIGN.md`: se reutilizan `.cat-meta`, `.cat-resource` y los tokens actuales, sin colores nuevos. No hace falta maqueta previa.

## Documentación duradera

- `DESIGN.md`: orden de la ficha y regla de la fecha.
- Capturas enlazadas desde `DESIGN.md`: revisar solo si muestran la ficha.
- `ideas.md`: estado de ID-022 e ID-023 al integrar.
- #354: actualizar su lista «En estudio», que cita ambas ideas.
- `AGENTS.md`, `CONTEXT.md`, `README.md` y ADR: no necesario.
- `PROGRESS.md` y `feature_list.json`: estado y evidencias.

## Tareas de implementación

- [ ] 1. Ejecutar `./init.sh` y comprobar que los 29 conjuntos siguen vigentes.
- [ ] 2. Crear `catalogo-fechas.ts` con su test (criterios 3 y 4).
- [ ] 3. Añadir `recursosCoincidentes` y probar la tabla de búsquedas con el índice real (criterios 5, 6 y 7).
- [ ] 4. Reordenar la ficha, plegar la tabla y añadir el origen a las tarjetas (criterios 1, 2 y 10).
- [ ] 5. Mostrar coincidencias en el listado y enlazar al recurso (criterios 7 y 8).
- [ ] 6. Estilos, navegador y accesibilidad (criterios 9 y 11).
- [ ] 7. Documentación y evidencias (criterio 12).

## Verificación

- Vitest para los criterios 1 a 10.
- Navegador, con `npm run preview`: «DERA · Servicios» (34 recursos), «Ecopuntos» (uno) y OPEN RTA, a los cuatro anchos; búsquedas del apartado 3, recorrido con teclado, recarga, «Volver» y Atrás.
- Panel Catálogo del Explorador y del Gemelo: la misma búsqueda devuelve lo mismo que en `master`.
- `npm run check`, `npm run build` y `./init.sh`.
- Validación independiente: no obligatoria por ser L1.

## Evidencias

Nombres de pruebas por criterio, salida de los comandos y capturas de «DERA · Servicios» y de la búsqueda «farmacia» a 375 y 1280 px.

## Riesgos

- **Explicar mal una fecha (medio).** Los textos salen de las especificaciones de cada alta, no de una nueva consulta a las fuentes. El mantenedor los revisa.
- **Tabla poco visible (bajo).** Plegada, puede pasar inadvertida. Su título dice para qué sirve y las tarjetas contienen todo menos la huella.
- **Coincidencias por fragmento (bajo).** «Red» también aparece dentro de otras palabras. Es el comportamiento actual de la búsqueda; priorizar el nombre reduce el ruido.
- **Coincidencia con #351 (bajo).** Su rama también cambia `src/style.css`, en otro bloque.

## Decisiones del mantenedor

Confirmadas el 2027-01-02 mediante cuestionario:

- **P1. Fecha.** Se explica la actual según la fuente, sin fecha por recurso.
- **P2. Tabla de recursos.** Se conserva plegada. Sustituye a la condición inicial de #357 «cada recurso aparece una sola vez».
- **P3. Coincidencias visibles.** Tres y «Ver otros N».
- **P4. Textos de la fecha.** Aprobadas las cinco etiquetas y explicaciones del apartado 2.
- **P5. Visores.** El panel Catálogo queda fuera: seguirá mostrando «Actualizado» sin explicación.

## Modelo recomendado para implementar

`sonnet` (`claude-sonnet-5-6`), effort `medium`: reglas, textos y casos de prueba están definidos. Subir a `opus` (`claude-opus-5-6`), effort `medium`, si tras una corrección falla el foco con el historial del navegador o cambian los resultados de la búsqueda.

## Lista del validador

- [ ] Los 12 criterios se cumplen y tienen evidencia.
- [ ] La ficha conserva todos los datos que muestra hoy.
- [ ] Cada explicación de fecha coincide con la especificación de su alta.
- [ ] `git diff` no toca `public/data/`, `data-pipeline/`, `scripts/`, `docs/adr/` ni `package*.json`.
- [ ] Sin alcance añadido.
