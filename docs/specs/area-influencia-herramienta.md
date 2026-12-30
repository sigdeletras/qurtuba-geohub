# Especificación: Área de influencia, unidad 2 (herramienta)

## Feature de origen

- id: `area-influencia-herramienta`
- Issue: [#225 — Área de influencia](https://github.com/sigdeletras/qurtuba-geohub/issues/225)
- area: `visor`
- depends_on: [`area-influencia-red`, `separacion-tres-aplicaciones`, `visor-capas-catalogo-gestion`, `compartir-vista`]
- status: `not_started`
- nivel: **L2** (mediciones sobre red y módulo nuevo en la composición del ADR 0012). Validación independiente con `feature-validator` en otra sesión.
- estado de especificación: **aprobada por el mantenedor el 2026-12-30**, con las propuestas P1, P2 y P3
- ADR: [0012](../adr/0012-tres-aplicaciones-explorador-gemelo-vista-aerea.md) (propuesto) y [0013](../adr/0013-calculo-de-rutas-en-navegador.md) (aceptado)

La unidad 1 ([`area-influencia-red`](area-influencia-red.md)) entregó la red y el cálculo, con conclusión «apta con limitaciones». La unidad 3 añadirá capas poligonales y lineales.

## Objetivo

En el Explorador o en el Gemelo urbano, el visitante marca un origen, elige una distancia y ve, para cada capa de puntos cargada, cuántos elementos quedan a esa distancia andando por las calles y cuáles son.

## No objetivos

- Capas poligonales, lineales o mixtas (unidad 3).
- Tiempos de recorrido, pendientes, bicicleta, vehículo o transporte público.
- Dictaminar si un lugar «cumple» la ciudad de 15 minutos o asignar una distancia a cada servicio.
- Dibujar una superficie alcanzada, mostrar la ruta hasta un elemento o comparar orígenes.
- OpenStreetMap, servicios externos de rutas y dependencias nuevas.
- Cambiar la red, el umbral de enlace de 50 m o los datos del catálogo.
- La Vista aérea 3D.

## Job story

Cuando valoro una dirección o un barrio, quiero saber qué equipamientos tengo a una distancia razonable andando, para hacerme una idea de la proximidad sin medir uno por uno.

Visitante anónimo, sin cuentas ni almacenamiento.

## Decisiones del mantenedor

Tomadas antes de esta especificación:

1. La distancia es a pie por calles; la línea recta nunca la sustituye.
2. Se cuentan las capas que el usuario tenga cargadas.
3. El origen solo va en la URL si el usuario decide compartirlo.
4. Hay alternativa tabular al mapa y el origen puede indicarse sin ratón.
5. Las distancias se presentan como aproximadas, con enlace a las limitaciones.
6. «0 elementos» y «no alcanzable» no se presentan como prueba de que no haya nada cerca.
7. Se mide en móvil antes de publicar.

Tomadas el 2026-12-30, al preparar este documento:

8. Las distancias siguen el concepto de ciudad de 15 minutos.
9. En el mapa se dibujan las **calles alcanzadas**, no una superficie.
10. Los elementos sin distancia calculable van aparte y no suman; solo se listan los dudosos (criterio 5).
11. Las capas mixtas («Bus» y «Zona Azul») quedan fuera hasta la unidad 3. El autobús se consulta con la capa de paradas.

## Propuestas aprobadas (2026-12-30)

La decisión 8 fija el concepto; estas propuestas, los valores. Cambiarlos requiere nueva aprobación.

**P1. Distancias.** Cinco opciones fijas, sin entrada libre: **300, 500, 800, 1.000 y 1.200 m**. Por defecto, 1.000 m; máximo, 1.200 m.

| Opción | Grupo | Referencia |
|---|---|---|
| 300 y 500 m | Proximidad inmediata | Criterio del mantenedor; 300 y 500 m figuran también entre las distancias de la Agenda Urbana Española, según una [fuente secundaria](https://agenda-salamanca.netlify.app/slmngeopdf/cobertura_servicios_basicos_nota_metodologica.pdf) |
| 800, 1.000 y 1.200 m | Proximidad de barrio | Criterio del mantenedor (15 minutos a 4 o 5 km/h son de 1.000 a 1.250 m). [Zaragoza](https://zaragoza.es/web/espacio-de-datos/portal/historia-datos/zaragoza-15_25) usa de 750 a 1.000 m |

- La «proximidad urbana» (más de 1,5 km) no se ofrece: es un umbral abierto y supera con mucho los recorridos contrastados en la unidad 1 (400 a 1.100 m).
- La interfaz muestra metros, no minutos. Un texto de ayuda explica que 1.000 m es una referencia habitual de la ciudad de 15 minutos y que la herramienta no calcula tiempos.
- No se indica qué distancia corresponde a cada servicio. Las fuentes discrepan: la nota citada sitúa los centros de salud a 500 m y el criterio del mantenedor, entre 800 y 1.000 m.
- No se ha consultado el documento metodológico original de la Agenda Urbana Española. Ningún texto público la citará sin comprobarlo antes.

**P2. Contraste adicional.** Como 1.200 m supera los 1.100 m contrastados, se añaden **3 recorridos de referencia de 1.100 a 1.300 m**, fijados por el mantenedor antes de calcularlos y con el criterio de la unidad 1 (desviación ≤ 10 % o explicada).

**P3. Presupuesto en móvil**: los límites del criterio 12.

## Criterios de aceptación

### 1. Abrir la herramienta

Dado el Explorador o el Gemelo urbano, en 2D o 3D, cuando se pulsa «Área de influencia» en la barra, entonces se abre su panel con origen, distancia y resultados. La red se descarga en ese momento, no al abrir la aplicación. La Vista aérea 3D no tiene el botón ni descarga la red.

### 2. Elegir el origen

- **Clic:** «Elegir en el mapa» activa un modo visible; el siguiente clic fija el origen y termina el modo. Mientras dura, el clic no abre atributos, no selecciona edificios ni añade medidas. Si cae sobre un volumen LOD1, el origen es ese edificio, porque en 3D el punto del suelo queda detrás del volumen.
- **Buscador:** la ficha del resultado ofrece «Usar como origen» si es un portal, un punto kilométrico, una referencia catastral, un punto de interés o unas coordenadas. No se ofrece para vías, municipios ni códigos postales: no identifican un punto.
- **Edificio** (solo Gemelo urbano): el panel del edificio seleccionado ofrece «Usar como origen». Se usa el centro del rectángulo envolvente de su huella y se indica que no es la puerta.

El origen se marca en el mapa y se describe con texto. Se puede cambiar o quitar. Activar el modo de clic cancela la medición en curso, y viceversa.

### 3. Origen sin ratón

Dado un usuario de teclado, cuando busca una dirección o escribe unas coordenadas y pulsa «Usar como origen», entonces obtiene los mismos resultados que con el ratón y el foco pasa al panel de la herramienta.

### 4. Recuento y tabla

Dado un origen, una distancia y capas de puntos cargadas, entonces cada capa muestra su recuento y una tabla con nombre y distancia aproximada, de menor a mayor, con 50 filas por página.

- Cuenta un elemento si su distancia por red, sin redondear y con los accesos incluidos, es menor o igual que la elegida.
- La distancia se muestra redondeada a 10 m y precedida de «≈».
- No hay un total de todas las capas: algunas repiten elementos (por ejemplo, las dos de paradas de taxi).
- Las capas cargadas pero ocultas también cuentan y se marcan como «oculta en el mapa».
- Desde cada fila se puede ir al elemento en el mapa.

### 5. Elementos sin distancia calculable

Dado un elemento a más de 50 m de la red o en una zona no conectada con el origen, entonces no suma. Si su distancia en línea recta al origen no supera la elegida, aparece en «Sin distancia calculable» con el motivo. Si la supera, está fuera con seguridad, porque por calles nunca es menor, y no se menciona.

La línea recta solo sirve de filtro: nunca se muestra como cifra. Los elementos sin geometría (11 en contenedores) se indican como «sin ubicación en los datos».

### 6. Cero elementos

Dado un recuento de cero, entonces se lee: «Ninguno encontrado a 500 m o menos en esta capa. Puede haber alguno: a la red le pueden faltar calles y a la capa, elementos». Se usa la distancia elegida. Nunca se afirma que no haya ninguno cerca.

### 7. Origen sin red o en zona aislada

- A más de 50 m de la red: «No hay calles de la red a 50 m o menos de este punto; no se puede calcular», sin recuentos ni ceros, y se propone elegir un punto en la calle. En Las Quemadas les ocurre a 125 de 442 edificios.
- En una zona aislada, como el suroeste del término: se calcula dentro de ella con un aviso visible de que la red no la conecta con el resto de la ciudad y los resultados son incompletos.

### 8. Capas no admitidas o ausentes

- Sin capas cargadas: se explica qué hacer y se ofrece abrir el Catálogo. Las calles alcanzadas se dibujan igualmente.
- Poligonales, lineales y mixtas: se listan como «todavía no se cuentan», sin cifra.

### 9. Cambios y errores

- Al cambiar origen, distancia o capas, los resultados se actualizan sin mostrar nunca los de una consulta anterior como actuales.
- Al quitar el origen desaparecen marca, calles y resultados, sin afectar a capas, mediciones ni búsqueda.
- Si falla la red o el cálculo, se ve un aviso con opción de reintentar y el resto de la aplicación funciona. No se recurre a la línea recta.

### 10. Mapa y procedencia

Las calles alcanzadas se dibujan como líneas, incluidos los tramos parciales, por debajo de las capas del catálogo; la marca del origen queda por encima. El orden se mantiene al añadir o reordenar capas y al cambiar de mapa base o de vista. Mientras haya resultado, la atribución del mapa cita el CDAU como producto modificado. El panel muestra la fecha de los datos de la red, el texto «Distancias aproximadas» y un enlace a las limitaciones de la ficha.

### 11. Compartir

- La URL de la barra del navegador nunca recibe el origen por sí sola.
- Con un origen activo, el panel Compartir añade la casilla «Incluir el origen del área de influencia», **desmarcada** cada vez que se abre. Al marcarla, el enlace incluye `area=lon,lat,metros` (6 decimales, EPSG:4326).
- Junto a la casilla se avisa de que el encuadre del enlace puede revelar la zona aunque no se marque.
- Al abrir un enlace con `area` válido se abre la herramienta y se calcula cuando cargan las capas; después, `area` se retira de la barra de direcciones.
- Un `area` mal formado, fuera de `CORDOBA_BBOX` o con una distancia no ofrecida se ignora con un aviso visible.
- El origen no se guarda en el navegador ni se envía a ningún servicio para calcular. El buscador sigue consultando CartoCiudad como hoy.

### 12. Rendimiento en móvil

Medido en un teléfono Android real de gama media, con el build de producción servido en la red local **antes de integrar la PR**, porque integrar en `master` despliega. Presupuesto, con la capa de contenedores (5.780 puntos) cargada:

| Medida | Límite |
|---|---|
| Preparar la red, ya descargada | ≤ 1,5 s |
| Cambio de distancia u origen hasta ver resultados, a 1.200 m | ≤ 500 ms |
| Tarea más larga en el hilo principal | ≤ 200 ms |

Si no se cumple, no se publica: se informa y decide el mantenedor. Se anotan modelo, navegador y versión.

### 13. Accesibilidad y responsive

Todo funciona con teclado, con foco visible y controles de al menos 44 × 44 px. Escape cancela primero el modo de clic y después cierra el panel, y devuelve el foco a su botón. El resultado se anuncia una vez por cálculo. Las tablas tienen título y cabeceras. Sin desbordamiento horizontal ni errores propios en consola a 320, 375, 768 y 1280 px. En móvil, el panel deja visible parte del mapa y puede contraerse sin arrastrar.

## Investigación del repositorio

### Inspeccionado

- `src/red-peatonal.ts`: `computeRedReach` devuelve `stretches` con las calles alcanzadas, y `redDistanceTo`, los cuatro estados necesarios. Falta convertir tramos a coordenadas del mapa.
- `src/viewer-apps.ts`: registro de módulos, reglas de composición y fichas.
- `src/viewer.ts`: los clics de LOD1, atributos y mediciones se reparten entre varios manejadores; `sincronizarUrlCatalogo` conserva los parámetros que no conoce.
- `src/viewer-catalog-layers.ts`: `gestor.datos(ref)` da el GeoJSON cargado; `ordenarEnMapa` sube las capas del catálogo en cada cambio.
- `src/viewer-catalog-table.ts`: `paginar` y `crearResalte` son reutilizables.
- `src/viewer-search.ts`, `src/viewer-share.ts`, `src/viewer-share-panel.ts`, `src/geosearch.ts`, `src/viewer-lod1-stats.ts` (`lod1FeatureCenter`), `src/viewer-chrome.ts`, `src/viewer-focus.ts` (`enfocarControl`, para devolver el foco) y `src/ficha.ts` (`#sheet-limitaciones`).

### Mediciones del 2026-12-30

Con la red y el catálogo publicados. «Lejos» es a más de 50 m de la red.

| Capa | Elementos | Lejos | En zona aislada |
|---|---|---|---|
| Farmacias (DERA) | 191 | 0 | 0 |
| Centros de salud (DERA) | 21 | 0 | 0 |
| Colegios municipales | 70 | 4 | 0 |
| Paradas de autobús (DERA) | 197 | 3 | 0 |
| Instalaciones deportivas (DERA) | 252 | 38 | 0 |
| Contenedores y papeleras | 5.780 | 136 | 2 |
| Edificios LOD1 de Noroeste / Santa Cruz / Las Quemadas | 1.370 / 386 / 442 | 13 / 3 / 125 | 0 / 0 / 0 |

- Desde Las Tendillas, a 1.000 m: 1.291 tramos y 53,6 km de calles. Localizar y medir 43.894 portales a 2.000 m tarda 185 ms en Node en escritorio.
- Casi todas las capas DERA son `MultiPoint`; hoy ninguna entidad tiene más de un punto.
- Los 18 puntos de «Bus» rotulan tramos de carril con su longitud: **no son paradas**. En «Zona Azul» ocurre lo mismo con los tramos de aparcamiento.
- Ocho capas de puntos no tienen atributo `nombre`, `name`, `denominacion` ni `razon_soci`; entre ellas, contenedores y paradas de autobús.

### Carencias

- `separacion-tres-aplicaciones` sigue `in_progress`: sus correcciones están integradas (PR #272) y falta la revalidación.
- No hay Web Workers ni E2E persistente en el repositorio.
- `RED_PEATONAL_URL` es relativa: dentro de un worker se resolvería contra el script, no contra la página.

## Enfoque técnico

1. **Módulo** `area-influencia` en `ModuloId`, presente en Explorador y Gemelo urbano. `validarAplicaciones` exige que vaya con `catalogo` y sin `pnoa-3d`.
2. **Worker** (`src/area-influencia.worker.ts`), creado al abrir la herramienta con `new Worker(new URL(...), { type: "module" })`. Recibe la URL absoluta de la red, calculada en la página. Guarda la red y la localización de los puntos de cada capa, que no depende del origen, y la descarta al quitar la capa. Cada petición lleva un número y se ignoran las respuestas antiguas. Las coordenadas se envían como `Float64Array`.
3. **Lógica pura** (`src/area-influencia.ts`), sin DOM: clasifica capas (solo `Point` y `MultiPoint`), clasifica elementos, ordena y redondea. Un `MultiPoint` es un elemento y usa su punto más cercano. Para el filtro recto usa `projectToUtm30` y una tolerancia de 0,5 m, la de la unidad 1.
4. **Nombre del elemento**, primer valor no vacío de: `nombre`, `name`, `denominacion`, `Nombre ZEC`, `razon_soci`, `etiqueta`, `direccion`, `CALLE ubic`; si no hay, «Elemento n.º N». Se compara sin distinguir mayúsculas y se escapa con las utilidades existentes.
5. **Calles**: función nueva en `src/red-peatonal.ts` que recorta la geometría de cada tramo entre `fromM` y `toM`. La conversión a EPSG:4326 reutiliza `utm30ToWgs84`, que pasa a exportarse; ida y vuelta con error menor de 0,1 m. No cambia ningún cálculo de la unidad 1.
6. **Interfaz** (`src/viewer-area-influencia.ts`): panel, modo de clic, marca y capa de calles. El resto de manejadores de clic consultan un único `isPicking()`.
7. **Compartir**: `area` se lee en `leerVista` y se escribe en `serializarVista` solo si se pasa de forma explícita.

## Cambios de ficheros previstos

| Fichero | Cambio |
|---|---|
| `src/area-influencia.ts`, `src/area-influencia.worker.ts`, `src/viewer-area-influencia.ts` y sus tests | nuevos |
| `src/red-peatonal.ts`, `src/geosearch.ts` | geometría de tramos y exportación de la conversión inversa |
| `src/viewer.ts`, `src/viewer-apps.ts`, `src/viewer-chrome.ts` | integración, módulo, botón y fichas |
| `src/viewer-search.ts`, `src/viewer-lod1-chrome.ts`, `src/viewer-lod1.ts` | «Usar como origen» |
| `src/viewer-share.ts`, `src/viewer-share-panel.ts` | parámetro `area` y casilla |
| `src/style.css` | panel, dentro de los tokens de `DESIGN.md` |
| `docs/adr/0012-…md`, `CONTEXT.md`, `docs/research/area-influencia-red.md` | ver «Documentación» |

## Diseño visual

Hay interfaz. Sigue `DESIGN.md` y la guía geoespacial (§4.2, §6.1 y §6.2): un panel cada vez, sin gestos obligatorios y sin depender del color. Las calles usan la señal verde con halo blanco para distinguirse sobre la ortofoto; el burdeos no se usa para interacción. No hace falta una maqueta previa. La composición del Gemelo urbano cambiará con #268; esta unidad usa la barra vigente cuando se implemente.

## Documentación

- **ADR 0012.** Sigue **propuesto** en `master` (comprobado el 2026-12-30). La PR de implementación, no esta, añade la fila siguiente tras «Catálogo de capas», para que la tabla no describa algo sin publicar. Es una ampliación compatible con su criterio de producto (punto 3) y no cambia ninguna decisión.

  | Módulo | Explorador | Gemelo urbano | Vista aérea 3D |
  |---|---|---|---|
  | Área de influencia (distancia a pie, 2D y 3D) | sí | sí | no |

  El mantenedor debe aceptar el ADR 0012 antes de implementar, porque esta unidad se apoya en él.
- **ADR 0013**: sin cambios. No hace falta un ADR nuevo.
- `CONTEXT.md`: «Área de influencia» deja de figurar como no publicada; se añade el módulo.
- Fichas del Explorador y del Gemelo urbano: uso, datos y las limitaciones de la unidad 1 en lenguaje claro.
- `docs/research/area-influencia-red.md`: recorridos adicionales y tiempos en móvil.
- `AGENTS.md`, `DESIGN.md`: sin cambios.

## Tareas

Se pueden entregar en dos PR; la primera no tiene efecto visible.

- [ ] 1. Comprobar que `separacion-tres-aplicaciones` está `accepted` y el ADR 0012, aceptado.
- [ ] 2. **Punto de control:** el mantenedor fija los 3 recorridos adicionales (P2) antes de calcularlos.
- [ ] 3. Lógica pura, geometría de calles y worker, con tests.
- [ ] 4. Panel, tres formas de origen, tablas y calles en el mapa.
- [ ] 5. Compartir, fichas, atribución y documentación.
- [ ] 6. Verificación en navegador y contraste independiente.
- [ ] 7. **Punto de control:** medición en móvil y decisión del mantenedor, antes de integrar.
- [ ] 8. Validación independiente en otra sesión.

## Plan de verificación

- `npm run check`, `npm run build`, pre-commit y `./init.sh`.
- Tests unitarios: límite exacto de la distancia, redondeo, `MultiPoint`, geometría nula, capas mixtas, criterio 5 en sus cuatro casos, respuestas obsoletas, zona aislada, recorte de tramos y lectura y escritura de `area`.
- **Contraste independiente:** un script en Python, basado en la referencia de la unidad 1, recalcula los elementos alcanzados desde 5 orígenes (centro, Noroeste, Las Quemadas, Cerro Muriano y suroeste), a las 5 distancias y con 3 capas (farmacias, colegios municipales e instalaciones deportivas). Deben coincidir los elementos y las distancias, con tolerancia de 1 m.
- Navegador, en las dos aplicaciones: 320, 375, 768 y 1280 px, teclado, 2D y 3D, con LOD1, mediciones y cambio de mapa base.
- Red: abrir las aplicaciones no descarga `cdau-peatonal.json`; calcular no genera peticiones externas. La URL no contiene el origen sin la casilla.
- Fallos simulados: red no disponible, fichero no válido y worker que no arranca.
- Sin E2E persistente: el repositorio no lo tiene. Se cubre con tests de integración en jsdom y la comprobación manual.

## Riesgos

| Riesgo | Tratamiento |
|---|---|
| Un enlace ausente en el CDAU alarga el camino y oculta un elemento cercano (recorrido 5 de la unidad 1: +149 %) | Textos de los criterios 5 y 6, calles visibles y limitaciones enlazadas |
| Las cifras se leen como evaluación oficial de proximidad | Sin veredictos ni minutos; «aproximadas» siempre visible |
| Datos de catálogo antiguos o duplicados | Recuento por capa, sin total; procedencia en el catálogo |
| Conflictos entre manejadores de clic | Un único modo de selección, con tests por aplicación |
| Barra saturada en móvil | Comprobar a 320 px sobre las correcciones ya integradas de #214 (PR #272) |
| Coincidencia con #263 y #268 en `src/viewer.ts` | Una unidad a la vez; rebase antes de empezar |
| Rendimiento desconocido en teléfonos | Criterio 12, previo a la publicación |

## Evidencia a registrar

Salida de los gates, tabla del contraste independiente, recorridos adicionales, tiempos en móvil con modelo y navegador, y capturas a los cuatro anchos en ambas aplicaciones.

## Lista para el validador

- [ ] Ningún resultado muestra la línea recta como distancia ni la usa salvo para el filtro del criterio 5.
- [ ] Recuentos coincidentes con el contraste independiente.
- [ ] El origen no aparece en la URL, el almacenamiento ni peticiones externas sin que el usuario lo comparta.
- [ ] «Cero» y «sin distancia calculable» no se presentan como ausencia.
- [ ] Las capas mixtas no se cuentan y «Bus» no se presenta como paradas.
- [ ] La herramienta funciona sin ratón y con alternativa tabular.
- [ ] Recorridos adicionales fijados antes del cálculo y tiempos en móvil medidos antes de publicar.
- [ ] La tabla del ADR 0012 coincide con `src/viewer-apps.ts`.
- [ ] Sin dependencias ni servicios nuevos; la Vista aérea 3D no cambia.

## Modelo recomendado para la implementación

`opus` (`claude-opus-5-6`), effort medio, para las tareas 3 y 4: concurrencia con el worker, clasificación de elementos y clics compartidos en `src/viewer.ts`. `sonnet` (`claude-sonnet-5-6`), effort medio, para la tarea 5, ya acotada. Subir a effort alto si el contraste independiente no coincide o si el modo de clic en 3D exige cambiar la selección de LOD1.
