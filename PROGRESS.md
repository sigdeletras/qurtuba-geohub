# Registro de progreso

## Estado verificable actual

- Fichas de aplicación (Issue #351, L1, `docs/specs/fichas-aplicaciones.md`): `fichas-aplicaciones` en `accepted` desde el 2027-01-02, integrada mediante la PR #373 (merge `6a64cd4`). Las tres fichas explican tareas con frases breves, pliegan el detalle técnico y muestran versión, historial de cambios y próximos pasos (planificado y en estudio). Validación independiente `accept` en la tercera pasada. Pendiente: lectura de las fichas por el mantenedor (criterio 4), móvil real, lector de pantalla, Firefox y Safari.
- Cronología por componente (Issue #361, L1, `docs/specs/cronologia.md`): `cronologia` en `accepted` desde el 2027-01-02, por decisión del mantenedor. Especificación integrada (PR #363). Entrega A (datos en JSON y Markdown) integrada mediante la PR #368 (merge `70beae0`). Entrega B (cronograma HTML), mediante la PR #372 (merge `0f7a810`). Issue #361 cerrado. Sin probar con lector de pantalla, Firefox ni Safari.
- Ficha de conjunto de datos y búsqueda por recurso (Issue #357, L1, `docs/specs/catalogo-ficha-busqueda.md`): `catalogo-ficha-busqueda` en `accepted` desde el 2027-01-02, por decisión del mantenedor; integrada mediante la PR #364 (merge `4c5b230`). La ficha muestra primero productor, fecha explicada según la fuente (`src/catalogo-fechas.ts`), licencia y ámbito, y pliega la tabla; la búsqueda señala los recursos coincidentes y enlaza a su tarjeta con foco. Sin cambios en datos, pipeline ni visores. `./init.sh`, `npm run check` (956 pruebas) y `npm run build` en verde, y comprobación en Chromium a 320, 375, 768 y 1280 px. Sin validación independiente, no obligatoria en L1. Sin comprobar: lector de pantalla, Firefox, Safari y móvil real.
- Filtros del Gemelo urbano (Issue #269, L2, `docs/specs/gemelo-filtros.md`): `gemelo-filtros` en `accepted` desde el 2027-01-02, tras la validación independiente L2 (`accept`) sobre `171383b`, confirmada por el mantenedor. Entrega A (gráficos) integrada mediante la PR #348 (merge `41c623a`, 2027-01-02) y entrega B (zona dibujada), mediante la PR #355 (merge `171383b`, 2027-01-02). Pendiente: móvil real, lector de pantalla y Safari.
- Actualización diaria de OPEN RTA (Issue #308, unidad 2, L2, ADR 0014, `docs/specs/captura-programada-openrta.md`, rama `fix/308-reintento-captura`): `captura-programada-openrta` en `in_progress`. Entrega A integrada (PR #322) y rama `datos/openrta` creada y comprobada en Actions. Entrega B integrada (PR #326) y sitio publicado comprobado; `forzar` y las pruebas desde otra rama, hechas. Reintento de respuestas no válidas añadido después, sin probar en Actions. Faltan dos ejecuciones programadas y la validación independiente.
- OPEN RTA en el catálogo (Issue #308, unidad 1, L2, `docs/specs/alta-catalogo-openrta.md`, rama `feat/308-catalogo-openrta`): `accepted` el 2027-01-01, confirmada por el mantenedor tras la validación independiente L2 (`accept`, sin hallazgos bloqueantes); integrada en `master` mediante la PR #313 (merge `53915f8`). Comandos `capture-openrta` y `publish-openrta`; temática «Turismo»; dataset `openrta-cordoba` con 9 categorías y 3.468 registros (187 recursos en el catálogo). Evidencias en `feature_list.json`. Riesgo abierto: se publican nombres, titulares y direcciones (un `url` contiene un correo) y la base legal de la republicación no está verificada. Unidad 2 `captura-programada-openrta`: ver la entrada anterior.
- Explorar un tema completo en el visor (Issue #293, L1, `docs/specs/explorar-tema-visor.md`, rama `feat/293-explorar-tema`, modo autónomo): `accepted` el 2026-12-31 e integrada en `master` mediante la PR #297 (merge `687e60d`, 2026-12-31).
- Gemelo urbano por ámbito (Issue #263, L2, `docs/specs/gemelo-ambito-analisis.md`, rama `docs/spec-gemelo-ambito-analisis`), especificación integrada mediante la PR #265 (merge `b249714`): unidad 1 aprobada por el mantenedor el 2026-12-30; feature `gemelo-ambito-analisis` integrada en `master` mediante la PR #300 (merge `15f5108`, 2026-12-31) y `accepted` desde el 2026-12-31 tras la validación independiente (sesión 130). Unidad 2 `gemelo-dashboard` (Issue #268, `docs/specs/gemelo-dashboard.md`): especificación aprobada el 2026-12-30 e integrada mediante la PR #277 (merge `db3aa36`); #211 y #234 cerrados como absorbidos; `accepted` desde el 2027-01-01: entrega A (anchos ancho y medio) integrada mediante la PR #310 (merge `0609eb0`, 2027-01-01); entrega B (estrecha) integrada mediante la PR #312 (merge `b05fa6a`, 2027-01-01). Unidad 3 `gemelo-filtros` (Issue #269, `docs/specs/gemelo-filtros.md`): especificación aprobada por el mantenedor el 2026-12-30 e integrada mediante la PR #282; `not_started`, sin código y sin bloqueo por dependencias. La implementación sigue el orden de las unidades. Tres validaciones independientes el 2027-01-01. Las dos primeras, `revise`: la primera (`42d946f`), por el lienzo que no llenaba su contenedor con `cam`, corregido en la PR #324 junto con el móvil apaisado (#323); la segunda (`2b03e3c`), porque el toque que selecciona un edificio también lo deseleccionaba, corregido en la PR #327 (merge `72a848a`). La tercera (`9fd9626`), `accept`, confirmada por el mantenedor. Siguiente tarea: unidad 3, `gemelo-filtros` (#269), cuando el mantenedor autorice implementarla.
- Área de influencia (L2, `docs/specs/area-influencia-red.md`, rama `feat/area-influencia-red-impl`): especificación aprobada por el mantenedor el 2026-12-28 e integrada en `master` mediante la PR #236 (merge `1c22807`, 2026-12-28); Issue #225. Unidad 1 `area-influencia-red` en `accepted`: tareas 1 a 4 implementadas (ADR 0013, aceptado por el mantenedor el 2026-12-30, generador, red de 451 kB con gzip, `src/red-peatonal.ts`; informe en `docs/research/area-influencia-red.md`) y `./init.sh` superado. Punto de control superado el 2026-12-29: 11 de los 12 recorridos de referencia quedan dentro del 10 %; el recorrido 5 (Villarrubia, +149 %) se explica por enlaces de 12 a 17 m que faltan en el CDAU en el sector PP-V.1. El mantenedor confirmó que hay paso real en los cruces de vía de los recorridos 4, 5, 6 y 10. El 2026-12-29 el mantenedor aprobó, antes de fijar ningún recorrido, la regla general de conexión (114 nodos junto a línea y 17 vértices interiores compartidos): la red pasa de 29 a 21 componentes y el principal, del 95,07 % al 95,29 %. También decidió mantener por ahora la exclusión de autovías y enlaces, que deja aislados 80 km en el suroeste (limitación aceptada). El mantenedor revisó las 5 conexiones con puentes o túneles y decidió mantenerlas. Conectar los 203 cruces sin vértice común se aprobó y se revirtió el mismo 2026-12-29, al ver que acortaba el 19 % de los pares aleatorios (hasta 12 km) y unía puentes y túneles con las vías que cruzan; siguen sin conectarse. Conclusión aprobada por el mantenedor el 2026-12-29: **apta con limitaciones**. La PR #256 se integró en `master` (merge `c4efd84`, 2026-12-30) antes de la validación independiente. Por decisión del mantenedor no se revisa la muestra de 50 cruces ni se mide en móvil. Tiempos en escritorio: cálculo a 1.000 m, máximo 4,4 ms. Validación independiente con `feature-validator` el 2026-12-30: `accept` (registrada en la PR #260). Se repitieron `./init.sh`, las pruebas y la generación (idéntica byte a byte), se comprobó la topología con un script propio y se recalcularon los 12 recorridos. Revalidada el mismo día sobre `master` (`bbe7ad8`), a petición del mantenedor y en otra sesión: `accept`, con los mismos resultados. Unidad 2 `area-influencia-herramienta` (`docs/specs/area-influencia-herramienta.md`): especificación aprobada por el mantenedor el 2026-12-30 e integrada mediante la PR #274 (merge `5837bb8`, 2026-12-30); en `not_started`, sin código. Sin bloqueo por dependencias: `separacion-tres-aplicaciones` está `accepted` desde el 2026-12-31. Pendiente durante la implementación: fijar 3 recorridos de referencia de 1.100 a 1.300 m antes de calcularlos y medir en un móvil real antes de integrar. La unidad 3 (capas poligonales, lineales y mixtas) está sin especificar.
- Zonas verdes DERA y contenedores (Issue #255, L1, `docs/specs/catalogo-zonas-verdes-contenedores.md`, rama `feat/255-zonas-verdes-contenedores`, modo autónomo): `accepted`, integrada en `master` mediante la PR #258 (merge `b0a9b2f`, 2026-12-30). El recurso `t07-06-zonaverde` pasa sin cambiar bytes a `dera-zonas-verdes` (tema «Medio ambiente y zonas verdes») y su enlace antiguo sigue funcionando; se publica `contenedores-papeleras` sin modificar, con 5 puntos fuera del término y 11 entidades sin geometría indicados en la ficha (decisión del mantenedor, sustituye la exclusión de #246). 28 conjuntos y 178 recursos. `publish` de DERA conserva ahora la posición del bloque en el índice; solo se puede repetir en local, con la salida de `extract`. Validación independiente `accept`. Pendiente del mantenedor: ver los contenedores en el visor, decidir el color naranja de las zonas verdes y el nombre «Contenedores / papeleras» (los atributos no identifican papeleras).
- Reparto de «Recursos cartográficos» (Issue #250, L1, `docs/specs/catalogo-conjuntos-tematicos.md`, rama `feat/250-repartir-recursos-cartograficos`, modo autónomo): `accepted`, integrada en `master` mediante la PR #252 (merge `3c4f366`, 2026-12-29). El conjunto `movilidad-cartografia` desaparece y sus 27 recursos pasan, sin cambiar sus bytes, a cuatro conjuntos nuevos y a `ecoparques`, con un tema por conjunto (26 conjuntos y 177 recursos; 12 y 35 municipales). Las referencias antiguas en `?catalogo=` y `ocultas` se resuelven al leer. Validación independiente `accept`. Pendiente del mantenedor: revisar el reparto (Teatros, Museos, Fuentes y jardines), abrir un enlace antiguo y confirmar que `ecoparques-puntos` quede con la fecha y fuente de `ecoparques` y que el filtro «Ubicación: Distritos» ya no incluya los otros recursos.
- GeoJSON municipales en el catálogo (Issue #246, L1, `docs/specs/catalogo-geojson-municipal.md`, rama `feat/246-geojson-municipales`, modo autónomo): 29 recursos más, copiados sin modificar (9 conjuntos y 35 recursos municipales; 23 conjuntos y 177 recursos en total). Excluidos `centros-deportivos-municipales` (correos no institucionales; registrado como referencia externa) y `contenedores-papeleras` (resolución B1: 5 puntos fuera del término; no se registra). Estado `accepted` propuesto en la PR #248 (validación independiente `accept`), efectivo al integrarla. Verificado: pipeline real, coordenadas de los 29 recursos dentro del término, `npm run check`, `npm run build`, gates Python, `./init.sh` y recorrido en Edge headless (29 capas cargadas sin errores de consola; ficha a 375 y 1280 px). Pendiente de confirmar por el mantenedor: la plaza PMR descrita como «próximo a su centro de trabajo» (sin nombre ni matrícula), los móviles de los ecoparques, la Casa del Agua y C3A (tratados como teléfonos de servicio), las direcciones de los patios, y las referencias a `todotaxi.org` e imágenes de Google en las paradas de taxi (ADR 0009, punto 6). Sin probar en móvil real, lector de pantalla, Firefox ni Safari. Siguiente tarea: revisar la PR.
- Coherencia de la portada con el estado actual (Issue #235, L1, `docs/specs/portada-coherencia-estado.md`, rama `feat/235-coherencia-portada`, modo autónomo): estado `accepted` propuesto en la PR #237 (validación independiente `accept`), efectivo al integrarla. Estados con tres etiquetas (Disponible, En desarrollo, Planificado) definidas en una sola constante de `src/app.ts`, leyenda única en «Modelo», titular «Comprender Córdoba a través de sus (geo)datos.» y sin línea de estado en el hero (enmiendas del mantenedor tras la validación, que no cubre esos cambios), nota de áreas demostrativas actualizada, sin la tarjeta combinada ni el singular «el visor», y cabecera compartida con el Explorador, el Gemelo urbano y la Vista aérea 3D. Decisión pendiente de confirmar por el mantenedor: los estados que el Issue no nombra uno a uno (Laboratorio y Buscador en desarrollo; Analizar, Observatorio e IoT planificados).
- Etiquetado de Issues (L1, sin Issue propio, `docs/development/issue-labels.md`, skill `crear-issue`): integrado en `master` mediante la PR #346 (merge `202882d`, 2027-01-02). Las 27 etiquetas de `.github/labels.json` existen en GitHub y los 89 Issues se clasificaron antes del merge. Los agentes crean los Issues solo con la skill, que no admite aprobación, prioridad ni otros estados. Las PR no llevan etiquetas, por decisión del mantenedor. Sin probar: la creación real de un Issue con la skill. Riesgo abierto: nada impide técnicamente usar `gh issue create`; `--auditar` detecta los Issues que incumplen las reglas.
- Modo autónomo («factoría») para Issues L0/L1 (Issue #231, `docs/development/autonomous-mode.md`, skills `factoria` y `factoria-cierre`): integrado en `master` mediante la PR #232 (merge `07288a5`, 2026-12-28). Ruleset `proteger-master` activo (PR obligatoria, check `quality`, sin force push ni borrado; sin aprobaciones exigidas) y etiqueta `status: approved-for-implementation` creada. Las skills no se han ejecutado aún: siguiente tarea, piloto con una L1 pequeña. Riesgo abierto: el agente usa la cuenta administradora, así que puede técnicamente mergear o desactivar el ruleset.
- Simbología de capas del catálogo (Issue #228, L1, `docs/specs/visor-capas-catalogo-simbologia.md`, rama `feat/capas-simbologia`): `accepted` al integrar su PR. Etiquetas por atributo con tamaño (siguen el trazado en líneas; una por polígono, en punto interior), formas y tamaño de punto, seis tramas de polígono y «Restablecer simbología»; sin dependencias nuevas. En capas de puntos de más de 30.000 entidades, formas desde zoom 13 y etiquetas desde 14 (límite de 32.768 símbolos por tesela de MapLibre). Revisión de código y validación independientes (agentes en sesiones separadas): veredicto `accept` tras corregir repintado de iconos, errores WebGL al cambiar tamaño, coste del punto interior y JSON crudo en etiquetas. Medido en escritorio (Intel UHD 630): primera etiqueta de usos del suelo ≈ 0,6 s (se han visto hasta 1,8 s), zonas verdes ≈ 0,3 s, cambios de campo posteriores < 15 ms. Pendiente: a 320 px el panel «Capas cargadas» desborda (no lo causan los controles nuevos); sin probar en móvil real, gama media ni lector de pantalla; umbrales de zoom 13/14 sin comprobación visual; la tabla de atributos sigue mostrando como JSON los valores HTML guardados como objeto (anterior a este cambio).
- ESPAND en el catálogo (Issue #218, L1, `docs/specs/alta-catalogo-espand.md`): `accepted`. Integrada en `master` mediante la PR #222 (merge `cb9afa8`, 2026-12-28). Dataset `espand-cordoba` con 2.269 parcelas y 2.363 establecimientos (7 decimales; razones sociales tal cual, por decisión del mantenedor). Riesgo abierto: esas razones sociales incluyen personas físicas y la base legal de la republicación no está verificada.
- Raíz del repositorio: raíz de `qurtuba-geohub`.
- Feature implementada e integrada: `ia-en-qurtuba` (Issue #113, PR #114, merge `398ed571`), con el apartado 03 «IA en Qurtuba» reorganizado en tres líneas y Desarrollo agéntico como bloque principal. La página «Cómo se construye Qurtuba» queda dedicada al desarrollo agéntico. CI de la PR en verde (`npm run check` y `npm run build`); pendiente revisión manual responsive y de accesibilidad.
- Modelo 3D: feature L2 `lod1-buildingpart` registrada y especificada en `docs/specs/lod1-buildingpart.md` (Issue #118, PR #119, rama `docs/lod1-buildingpart`), pendiente de aprobación humana y validación independiente. No se ha generado geometría ni modificado el insumo; `lod1-catastral` queda como publicación en la zona piloto y depende de la nueva feature.
- Piloto LOD1: rama `feat/lod1-noroeste-piloto` (Issue #126, especificación `docs/specs/lod1-noroeste-piloto.md`) con el pipeline reproducible y la aplicación «Edificios 3D» que publica **un volumen por Building** del 05 Distrito NOROESTE sobre un polígono manual de trabajo: 1.370 edificios con volumen de 1.377 candidatos, temáticas por uso catastral, por nº de viviendas y por fecha de construcción (`beginning`, solo año; sustituyó a la fecha de edición `beginLifespanVersion` en el Issue #205, PR #206) en 7 clases por cuantiles con rampas diferenciadas, ficha de 11 campos (tras #201 y #205) con enlace único a la Sede del Catastro en la referencia catastral y enlace a la imagen de fachada, deselección con clic fuera o botón «Limpiar selección», capa LOD1 también en vista cenital 2D (plana, sin extrusión, seleccionable) y paneles «Edificios» y «Resumen» plegables y desplegables de forma independiente desde la barra de herramientas (sin desplegable duplicado). El panel «Resumen» de la zona visible muestra KPIs, gráficos y tablas accesibles calculados en el navegador y actualizados al mover o acercar el mapa. Estado `accepted` tras la validación independiente L2 y la confirmación visual del mantenedor el 2026-12-14. Datum vertical `unverified` y licencias `pending`; como capa independiente puede convivir visualmente con PNOA 3D en el visor único sin co-registro vertical ni mediciones combinadas (decisión del mantenedor del 2026-12-15).
- Selector de mapas base: integrado en `master` mediante la PR #129 (merge `887f554`, 2026-12-14; Issue #128, especificación `docs/specs/selector-mapas-base-visor.md`), con un selector global en la barra de herramientas de Explorar, Mediciones y Edificios 3D, en vistas 2D y 3D, para alternar entre PNOA (por defecto), OpenStreetMap y Mapa Base IGN/CNIG conservando cámara, capas superpuestas, selección LOD1 y mediciones en curso, con atribución dinámica por fuente activa y panel apilado sin superposiciones con buscador, menús, paneles contextuales ni Resumen LOD1. Feature `selector-mapas-base-visor` en estado `accepted` tras la validación independiente L2 aceptada por el mantenedor el 2026-12-14.
- Visor único: `visor-unico-capacidades` (Issue #139, nivel L2, especificación `docs/specs/visor-unico-capacidades.md` aprobada e integrada mediante PR #141) en estado `passing`, integrada en `master` mediante la PR #152 (merge `0b4391a`, 2026-12-15), pendiente de validación independiente L2 en sesión distinta y aceptación del mantenedor. Correcciones de interacción en rama `fix/visor-unico-ajustes` (Issue #154, PR #155), pendientes de revisión e integración. Sustituye la navegación entre aplicaciones por un único visor con Explorar como estado inicial limpio, registro `src/viewer-capabilities.ts` con capacidades/capas y URLs canónicas/alias `?app=`, menú Capas con PNOA 3D y LOD1 independientes, paneles LOD1 condicionados a la capa, overlay interleaved único con LOD1 encima de PNOA sin co-registro vertical, picking según Consulta PNOA, atribución dinámica, portada con capacidades del visor y ficha general/por capacidad. `npm run check` en verde (183 tests Vitest en 18 ficheros y 9 tests Node), `npm run build`, gates Python (`pytest` 193 tests) y `./init.sh` completos en verde; verificación en Chrome headful real con GPU a 320, 375, 768 y 1280 px sin errores de consola propios.
- Catálogo municipal (Issue #158, rama `feat/catalogo-municipal`, PR pendiente de revisión): primera entrega simplificada de `publicar-dataset-estatico` con 4 datasets y 6 GeoJSON originales sin modificar en `public/data/catalogo/` (CC BY 3.0, atribución y URL original conservadas; generados una sola vez con `scripts/catalogo-datos.mjs`, sin descargas en CI). Nueva página `catalogo.html` con temáticas, búsqueda por texto y avanzada (ubicación, temática, productor, licencia, fechas), ficha con metadatos, tabla alternativa y acciones «Visualizar en el visor» y «Descargar GeoJSON»; el visor admite `?catalogo=dataset/recurso` y añade la capa con simbología por geometría, encuadre y enlaces de retorno. Temáticas municipales con referencia INSPIRE orientativa. `npm run check` y `npm run build` en verde; recorrido completo verificado en Chrome. Pendiente: revisión humana, responsive y accesibilidad manual; sin `qurtuba-publish` ni releases (fuera de alcance por decisión del mantenedor).
- Capas del catálogo en el visor (Issue #165, L1, `docs/specs/visor-capas-catalogo.md`, rama `feat/visor-capas-catalogo`, PR pendiente de revisión): nuevas herramientas «Catálogo» (búsqueda, filtros y «Cargar capa») y «Cargadas» (mostrar/ocultar, orden, info con simbología, ficha completa, descarga, centrar y quitar) en el visor; varias capas simultáneas, `?catalogo=a/b,c/d` multi-capa y atribución dinámica. En 3D las capas se ven fuera de la zona cubierta por las teselas PNOA 3D. `./init.sh`, `npm run check` y `npm run build` en verde; verificación en Chrome a 1280 y 375 px. Estado `passing`; sin validación independiente (L1).\n- Gestión de capas del catálogo (Issue #168, nivel L1, rama `feat/capas-catalogo-gestion`, especificación `docs/specs/visor-capas-catalogo-gestion.md`): `accepted`: integrada en `master` mediante la PR #172 (merge `1cfc0b1`, 2026-12-18) tras la validación visual del mantenedor. Panel «Capas cargadas» con una línea por capa (visibilidad, muestra, nº de elementos, info, quitar, asa de arrastre con alternativa de teclado), color de relleno y contorno/línea por capa con su transparencia tabla de atributos por capa en un panel inferior (buscador genérico, orden y selector de columnas, filtro «solo lo visible en el mapa», zoom a la entidad con resalte y popup, ancho de columna ajustable y popup con el texto completo de la celda o del registro) y popup de atributos al clic con secciones desplegables por capa; el popup oculta las propiedades de estilo KML y lista todos los atributos con scroll, y la antigua simbología pasa a «Leyenda» con el nombre de la capa. `npm run check` (232 tests) y `npm run build` en verde; verificado en Chrome a 1280 y 375 px sin errores de consola. Sin verificar aún: popup en 3D y coordinación con LOD1/PNOA 3D. La botonera sin solape se integró aparte (PR #170).
- Extracción territorial de capas DERA (Issue #174, L2, `docs/specs/extraccion-capas-dera-cordoba.md`, ADR 0011 aceptado el 2026-12-18, rama `feat/dera-recorte-cordoba`): especificación y ADR aprobados por el mantenedor; implementación completada con `qurtuba-extract-territory` (gates de Python y ejecución real verificados, 145 capas con salida y 34.687 entidades tras excluir 25 capas T13), en estado `accepted` desde el 2026-12-26 (`./init.sh` completo en verde el 2026-12-19; validación independiente L2 con accept el 2026-12-21 y umbral de longitud de 1 m confirmado por el mantenedor).
- Alta de las capas DERA en el catálogo y el visor (Issue #176, L1, `docs/specs/alta-catalogo-visor-dera.md`, rama `feat/dera-catalogo-visor`): primera tanda de 21 capas publicadas como GeoJSON WGS84 (4,7 MB) con `qurtuba-extract-territory publish`; estado `accepted` desde el 2026-12-26 (revisión visual del mantenedor y `./init.sh` en verde); quedan para tandas posteriores el resto de capas, las 14 `review_required` y las 2 pesadas.
- Segunda tanda de capas DERA (Issue #187, L1, `docs/specs/alta-catalogo-visor-dera-tanda-2.md`, rama `docs/dera-tanda-2`): estado `passing`; 116 capas más (137 DERA en total, 143 recursos en el catálogo), `accepted` desde el 2026-12-26 (revisión visual del mantenedor y `./init.sh` en verde); quedan sin publicar 8 capas con entidades (3 pesadas y 5 cuadrículas y mallas).
- Alta de las capas CDAU en el catálogo y el visor (Issue #189, L1, `docs/specs/alta-catalogo-cdau.md`, rama `feat/cdau-catalogo-visor`): estado `accepted` (PR #192 integrada y revisión del mantenedor el 2026-12-26); `qurtuba-extract-territory publish-cdau` publica portalpk (43.894), tramo (15.486) y vial (3.671 de 3.672; una sin geometría excluida) como GeoJSON WGS84 (43,8 MB en total) en el dataset `cdau-callejero` (CC BY 4.0, 17 conjuntos de datos y 146 recursos en el catálogo). Siguiente tarea: `enriquecimiento-lod1-portales` (L2, spec aprobada, Issue #193).
- Enriquecimiento del LOD1 con portal, barrio y distrito (Issue #193, L2, `docs/specs/enriquecimiento-lod1-portales.md`, PR #196 y corrección PR #199): estado `accepted` (validación independiente L2 `revise` y, tras corregir, `accept`; confirmado por el mantenedor el 2026-12-27). Al cargar el LOD1 el visor descarga `portalpk` y los barrios DERA (rutas resueltas desde `index.json` con `?v=<sha256>`), une cada edificio con los portales de su parcela (`refcatparc` = `building_id`) y con barrio y distrito por punto en polígono, sin regenerar el GeoJSON y sin bloquear el dibujo de la capa; la ficha añade «Dirección y ámbito» (Barrio y Distrito con origen DERA, código postal, sección censal y tabla de portales). En el piloto: 1.336 edificios con portal, 34 sin él, 2.066 portales enlazados (todos con barrio) y 2 edificios con barrio múltiple; coincide con la referencia geopandas. Siguiente tarea: sin unidad definida; coloreado o filtros por barrio y distrito, búsqueda por dirección y ampliación del LOD1 quedaron fuera de alcance y requerirían una unidad nueva.
- Ámbitos del LOD1, fase 1 (Issue #209, L2, `docs/specs/lod1-ambitos-fase1.md`): integrada en `master` mediante la PR #210 (merge `b8419f7`, 2026-12-27) y la PR #212 (merge `554e0a0`, 2026-12-28). Capa LOD1 única con Distrito Noroeste, Santa Cruz y Pol. Ind. Las Quemadas (2.198 edificios), fila «Ámbito» en la ficha, evidencia de licencia de Catastro y MDT02 en los manifiestos y ficha por secciones. Validación independiente del 2026-12-31 sobre `34510b1` con veredicto `revise` (sesión 126) porque la fila «Ámbito» no mostraba su fuente (A1). Corregido en la PR #294 (merge `ae6348c`) y revalidado el mismo día con veredicto `accept` (sesión 127): la feature pasa a `accepted`. La confirmación de la condición de transformación del Catastro queda en manos del mantenedor. El Issue #209 está cerrado. Rediseño móvil del panel y del resumen: Issue #211 (L1, sin especificación).
- Separación del visor en tres aplicaciones (Issue #214, L2, ADR 0012 aceptado por el mantenedor el 2026-12-30, `docs/specs/separacion-tres-aplicaciones.md`): las tres unidades están integradas en `master` (especificación y núcleo, PR #215, merge `f5011cb`; Gemelo urbano y Explorador, PR #221, merge `bd7ba01`; Vista aérea 3D y Explorador solo 2D, PR #224, merge `b00274f`). Historial: validación independiente L2 del 2026-12-30 con veredicto `revise` (hallazgos H1 a H5 en la sesión 117). Comprobados los cuatro anchos, el teclado y el orden del catálogo con LOD1 en 3D (correcto: LOD1 siempre encima). H1 a H5 están corregidos e integrados mediante la PR #272 (merge `69d88cb`, 2026-12-30; sesión 118). Revalidación del 2026-12-30 con veredicto `revise` (sesión 120): H2, H3 y H4 corregidos, H1 y H5 en parte, y una regresión bloqueante (N1: con una medición que ya se puede terminar, Intro no acciona el control enfocado). N1, N2, N3 y N5 están corregidos e integrados mediante la PR #284 (merge `299f1bd`, 2026-12-30; sesión 121) y confirmados en la validación siguiente. Esa validación, del 2026-12-30 y sobre `299f1bd`, dio `revise` (sesión 123): R1 bloqueante (Intro en el buscador recargaba la página y borraba capas, cámara y mediciones), R2 y R3. Otra sesión validó el mismo commit con `revise` por V1 (foco del mapa sin indicador visible; PR #285, cerrada sin integrar). V1 se corrigió en la PR #287 (merge `22c24b8`) y R1, R2, R3, N4 y N6 en la PR #288 (merge `409ba9a`), ambas del 2026-12-31. Validación final del 2026-12-31 sobre `409ba9a` con veredicto `accept` (sesión 124): `separacion-tres-aplicaciones` pasa a `accepted`. El seguimiento no bloqueante está en la sesión 124. `gemelo-ambito-analisis` (#263) queda desbloqueada al pasar `lod1-ambitos-fase1` a `accepted` (sesión 127). `visor-unico-capacidades` sigue `passing` sin validación independiente.
- Compartir vista (Issue #227, L1, `docs/specs/compartir-vista.md`, rama `feat/compartir-vista`): botón «Compartir» en las tres aplicaciones que genera un enlace con cámara (`cam`), mapa base, capas y su visibilidad, temática y ámbito, solo en cliente (ADR 0001); corrige la pérdida de `catalogo` al cambiar 2D/3D. `npm run check` (453 tests), `npm run build` y `./init.sh` en verde; validación independiente `accept` tras una corrección (55f5a56); estado `accepted` al integrar la PR. Siguiente tarea: prueba en móvil real y lector de pantalla. Pendiente: Firefox, Safari, móvil real y lector de pantalla. Fuera de alcance: colores de capa y acortador.
- Ruta de arranque estándar: `./init.sh`.
- Ruta de verificación estándar: `./init.sh`.
- Feature activa: `buscador-geolocalizador-transversal` en estado `in_progress` (Issue #81; corrección catastral Issue #93), con la búsqueda por referencia catastral corregida y pendiente de validación independiente L2. `licencia-ckan-municipal` fue aceptada por el mantenedor el 2026-12-14 (PR #67, Issue #58 cerrado). `recolector-dataset` pasa a `accepted` tras la validación independiente L2 aceptada y la confirmación del mantenedor el 2026-12-14; integrada en `master` mediante PR #134 (merge `f522663`, Issue #133 cerrado). `visor-navegacion-compacta` y su dependencia `aplicaciones-visor` fueron aceptadas por el mantenedor el 2026-12-08; ambas están integradas en `master` (merges `a239c71` y `50ea8eb`).
- Planificación L1: `buscador-usabilidad-ui` registrada en `feature_list.json` y `docs/specs/buscador-usabilidad-ui.md` (Issue #95), integrada mediante PR #96 (merge `296a44b`). La implementación sigue pendiente de que la feature matriz pase a `accepted` o de autorización explícita; no hay cambios de código.
- Estado de bootstrap: `accepted`; validación independiente aceptada, PR #4 integrado en `master` y CI remota en verde.
- Decisión operativa: GitHub Pages como hosting inicial revisable para la plataforma estática.
- URL pública canónica: `https://sigdeletras.com/qurtuba-geohub/`, confirmada por el mantenedor el 2026-12-09. Puede sobrescribirse mediante `SITE_URL` si cambia el dominio.
- Identidad visual: dirección 04 «archivo y estratos» aceptada por el mantenedor el 2026-12-08, con verde de señal y burdeos de dominio. ADR 0010 propuesto, pendiente de aprobación con su PR. El rediseño, el tablero, las pantallas, las fuentes y el ADR se portan a la rama `docs/identidad-visual-04` porque el merge del PR #66 solo integró el brief inicial.
- Decisión de licencia: ADR 0009 aceptado el 2026-12-08 (PR #59, merge `aa7aeee`); los recursos del CKAN municipal se catalogan bajo CC BY 3.0 del aviso legal, con atribución, copia local curada y exclusiones.
- Feature implementada y aceptada: `licencia-ckan-municipal` (PR #67, Issue #58 cerrado) con `license_policy.mode: general_terms`, estado `verified_by_general_terms`, exclusiones, resolución de licencia efectiva y registro municipal migrado. Aceptada por el mantenedor el 2026-12-14 asumiendo el riesgo documentado por la ausencia de página específica de términos y autorizando el uso de los datos municipales bajo la licencia general CC BY 3.0 del aviso legal.
- Recolector: `recolector-dataset` (Issue #133, nivel L2, especificación `docs/specs/recolector-dataset.md`) integrado en `master` mediante la PR #134 (merge `f522663`, 2026-12-14) e implementado en `collector.py` con la entrada CLI `qurtuba-collect`, manifiesto con SHA-256, escritura atómica y preservación de la última captura válida. Conjunto curado inicial de 6 recursos GeoJSON en 4 datasets municipales, capturados en `data-pipeline/out/collector` (4.310.371 bytes, ignorado por Git) y segunda ejecución sin cambios. Estado `accepted` tras la validación independiente L2 aceptada (octava validación, en sesión distinta) y confirmada por el mantenedor el 2026-12-14; las siete validaciones anteriores devolvieron `revise`, con todos sus hallazgos corregidos y cubiertos con pruebas. No publica ni transforma.
- Catálogo: `metadatos-procedencia` (Issue #136 cerrado, nivel L2, especificación `docs/specs/metadatos-procedencia.md`) aprobada por el mantenedor e implementada en la rama `feat/metadatos-procedencia`; integrada en `master` mediante la PR #142 (merge `7c52265`, 2026-12-15), con la documentación de integración incorporada mediante la PR #144 (merge `cfa0ea1`, 2026-12-15), la PR #145 (merge `a797f25`, 2026-12-15), las correcciones de la primera validación mediante la PR #149 (merge `f2c43c3`, 2026-12-15) y las correcciones de la segunda validación mediante la PR #151 (merge `66e82e2`, 2026-12-15). Estado `accepted` tras tres validaciones independientes L2 en sesión distinta (la tercera con veredicto `accept`), la confirmación del mantenedor el 2026-12-15 y el cierre del Issue #136. Añade `data-pipeline/src/qurtuba_geohub_data/provenance.py` y la CLI `qurtuba-provenance`, que generan procedencia JSON 1.0 por dataset en `data-pipeline/out/provenance` a partir del registro y del manifiesto del recolector, verifican integridad, soportan referencias externas, rechazan derivados locales y no publican en `public/` ni transforman datos. Ejecución real: 4 JSON, 6 recursos, 4.310.371 bytes y segunda ejecución sin cambios.
- Dependencias aceptadas por el mantenedor el 2026-12-08: `visor-toolbar`, `visor-mediciones-2d`, `visor-mediciones-3d-pnoa` y `portada-publica-inicial`.
- Cuaderno: implementación inicial integrada mediante PR #72 (`62f8367ba1b6b86b1246befc17df5a8c421c08ab)); sincronización post-merge integrada mediante PR #73 (`86b74043847fdd6497273c21f0d5f0a19c489146`). URL canónica confirmada. La feature sigue `in_progress` hasta completar la revisión manual responsive y de accesibilidad; no hay artículos publicados.
- Cuaderno y Origen: alineación con el diseño editorial de la portada integrada mediante la PR #107 (merge 2026-12-12). Cabecera y pie compartidos mediante `src/site-chrome.ts`; Cuaderno incorpora índice local, listado, etiquetas, criterio editorial y ficha de artículo con aside; Origen adopta los capítulos Trayectoria y Criterio. El índice sticky compartido ocupa todo el ancho y adopta el tono del capítulo inferior (papel, burdeos de Laboratorio o verde profundo del cierre) para no dejar bandas claras sobre superficies de contraste; esta corrección se integró mediante la PR #120 (merge `2b3a663`, 2026-12-14).
- Desarrollo de «Cómo se construye Qurtuba»: el flujo animado de seis etapas se integró mediante la PR #117 (merge `920a37b`, 2026-12-14) y está desplegado en GitHub Pages.
- Bootstrap y flujo de trabajo: `init.sh` instala el hook de pre-commit desde el worktree principal, aunque se ejecute en uno enlazado, y el diagnóstico y corrección de PR queda documentado en `docs/development/review-and-fix-flow.md` (Issue #123, PR #124, merge `4025cf6`, 2026-12-14).
- Skill `feature-flow`: dashboard HTML interactivo y bloque Mermaid para PR integrados en `master` mediante la PR #143 (merge `c638c9b`, 2026-12-15; Issue #140, especificación `docs/specs/feature-flow.md`, nivel L1) e incorporados a la rama `feat/metadatos-procedencia` al integrar `origin/master`; feature en estado `accepted` desde el 2026-12-15 tras la integración de la PR #143 (merge `c638c9b`), el cierre del Issue #140 y la verificación con CI en verde, con el cierre documental integrado mediante la PR #146 (merge `0a2b573`, 2026-12-15); disponible en `.agents/skills/feature-flow/` y con pruebas del colector (9 tests) en `npm test`.
- Verificación de código (2026-12-15, rama `feat/visor-unico-capacidades`): `npm run check` en verde (lint, formato, tipos, 183 tests Vitest en 18 ficheros y 9 tests Node de la skill), `npm run build` correcto con `dist/index.html`, `dist/visor.html` y `dist/ficha.html` (warning preexistente de chunks >500 kB), gates Python en verde (`ruff check src tests`, `ruff format --check src tests`, `mypy src` y `pytest` con 193 tests) y `./init.sh` completo en verde con pre-commit; verificación en navegador con Chrome headful real y Playwright temporal (fuera del repositorio) de Explorar 2D/3D, LOD1 y PNOA 3D independientes y simultáneos, picking y ficha de 14 campos, consulta PNOA sin alterar selección, cambio 2D↔3D, error de carga LOD1, aviso de encuadre, URLs/alias/fallbacks, portada y fichas, responsive a 320/375/768/1280 px, teclado y Escape, mediciones 2D, búsqueda y mapas base; consola sin errores propios ni assertions de deck.gl.
- Verificación de código (2026-12-15, rama `fix/visor-unico-ajustes`, Issue #154): `npm run check` en verde (lint, formato, tipos, 185 tests Vitest en 18 ficheros y 9 tests Node de la skill), `npm run build` correcto y `./init.sh` completo en verde con pre-commit; verificación en Chrome headful real con GPU mediante Playwright temporal de atribución contraída y desplegable, reapertura del panel Edificios al seleccionar un edificio, conservación de encuadre y zoom al alternar 2D↔3D con LOD1 activo y coexistencia PNOA 3D/LOD1, responsive a 1280 y 375 px y consola sin errores.
- Verificación anterior: 2026-12-14, en la rama `fix/visor-responsive-movil` pasaron `npm run check` (166 tests en 18 ficheros), `./init.sh` (pre-commit completo y build) y `npm run build`; verificación visual en Chrome headless/CDP de 320 a 1280 px en Edificios 3D (2D/3D), Explorar y Mediciones, con buscador, menús, mapa base, panel de edificio con atributos, Resumen y tablas abiertos, sin desbordamiento horizontal ni solapamiento de cabecera, barra y paneles. Verificación anterior: 2026-12-14, en la rama `feat/mapas-base-visor` pasaron `ruff check`, `ruff format --check`, `mypy`, `pytest` (56 tests), `npm run check` (166 tests en 18 ficheros), `npm run build` y `./init.sh`; verificación en navegador del selector de mapas base con PNOA, OpenStreetMap y Mapa Base IGN/CNIG en 2D y 3D, atribución dinámica, apilado sin superposiciones, teclado y responsive de 320 a 1280 px. Verificación anterior: 2026-12-14, en la rama `feat/lod1-noroeste-piloto` pasaron `ruff check`, `ruff format --check`, `mypy`, `pytest` (56 tests), `npm run check` (156 tests en 17 ficheros), `npm run build` y `./init.sh`; los paneles plegables independientes, la capa LOD1 plana en vista cenital 2D y el apilado sin superposición de buscador, menús y paneles añaden 4 pruebas frontend (total 156) sobre el resumen estadístico local de la zona visible, que se calcula sobre el GeoJSON publicado. El pipeline real (versión 0.3.0) generó 1.370 edificios con volumen, 7 excluidos, 5.689 partes elegibles, 1.370 fechas de edición válidas y 1.370 enlaces de Sede y de fachada, con `buildings_sha256` `4d36738293d15dd4defe8a15989153e4f3c83bea8219af4c5a55c581d8bc13e7` y `content_sha256` `f32862264f769a9e7c0c919c512572a8c92bb37006febbe73ceb81e370f7abe7`. Verificación anterior: en la misma rama, temáticas de uso y viviendas con 54 tests Python y 144 frontend. Verificación anterior: en la misma rama, modelo BuildingPart con 5.684 edificios elegibles y 1.031 excluidos. Verificación anterior: CI en verde sobre `master` (`4025cf6`) y despliegue correcto en GitHub Pages; `npm run check` (123 tests), `npm run build` y `pre-commit run --all-files` pasaron en la rama `docs/flujo-revision-y-hook`. Verificación anterior: `npm run check` (123 tests), `npm run build` y `./init.sh` pasaron en la rama `fix/indice-sticky-contraste`, con revisión visual del índice sticky sobre los capítulos de contraste. Verificación anterior: 2026-12-11, `npm run check` (105 tests) y `npm run build` pasaron en la rama `feat/buscador-copia-catastro`; comprobación manual en navegador del panel, la ayuda, los metadatos de candidato, la ficha del resultado, la copia al portapapeles y el enlace real a la Sede del Catastro. Las comprobaciones visuales del popup y de anchos móviles quedan para la revisión de la PR #99. Verificación anterior: 2026-12-08, `npm run check` (37 tests), `npm run build` y `./init.sh` pasaron; verificación con CDP en Chromium a 320, 375, 768 y 1280 px; medición 2D y consulta PNOA 3D comprobadas; Lighthouse de accesibilidad 1.0 en portada, visor y ficha. La implementación de `licencia-ckan-municipal` añadió 46 tests Python y dejó en verde `ruff`, `mypy`, `npm run check` (37 tests), `npm run build` y `./init.sh`.

- Verificación de código (2026-12-15, rama `feat/metadatos-procedencia`): `pytest` (181 tests), `ruff check src tests`, `ruff format --check src tests`, `mypy src`, `qurtuba-validate-registry` y `./init.sh` completo en verde; ejecución real de `qurtuba-provenance` con 4 JSON, 6 recursos, 4.310.371 bytes y segunda ejecución con 0 escritos y 4 sin cambios.
- Verificación de código (2026-12-15, rama `fix/metadatos-procedencia-validacion`): `pytest` (193 tests, 65 de `test_provenance.py`), `ruff check src tests`, `ruff format --check src tests`, `mypy src`, `qurtuba-validate-registry` y `./init.sh` completo en verde; ejecución real de `qurtuba-provenance` con 0 escritos y 4 sin cambios.
- Verificación de código (2026-12-15, rama `fix/metadatos-procedencia-recursion`): `pytest` (198 tests, 70 de `test_provenance.py`), `ruff check src tests`, `ruff format --check src tests`, `mypy src`, `qurtuba-validate-registry` y `./init.sh` completo en verde; ejecución real de `qurtuba-provenance` con 0 escritos y 4 sin cambios.

## Registro de sesiones

### Sesión 153

- Fecha: 2027-01-02
- Agente/proveedor: Claude Code (Anthropic), en modo autónomo. Coordinación: claude-opus-5-6. Implementación y correcciones: subagente claude-sonnet-5-6, effort medium. Validaciones: tres subagentes claude-opus-5-6 distintos, effort high.
- Objetivo: fichas de aplicación más claras, con versión, historial y próximos pasos (Issue #351, L1).
- Completado: contenido en `src/fichas-aplicaciones.ts`, presentación en `src/ficha.ts`, textos antiguos retirados de los registros de aplicaciones y capacidades, y `DESIGN.md`, `CONTEXT.md` e `ideas.md` (ID-031 en curso, ID-037 nueva) actualizados.
- Verificación: `./init.sh` en verde tras integrar `master`; 975 pruebas de Vitest y 40 de Node; comprobación en Chromium a 320, 375, 768 y 1280 px. Dos vueltas de corrección: textos inexactos sobre patios y pasos en móvil, y sobre lo que incluye el enlace compartido. Veredictos: `revise`, `revise` y `accept`.
- Riesgos o bloqueos: sin comprobar en móvil real, lector de pantalla, Firefox ni Safari. Quedan observaciones de redacción no bloqueantes, recogidas en la PR.
- Cierre: PR #373 integrada (merge `6a64cd4`) y #351 cerrado el 2027-01-02.
- Siguiente paso: la regla de `AGENTS.md` para mantener las fichas al día y la ficha del catálogo (#354).

### Sesión 152

- Fecha: 2027-01-02
- Proveedor de IA: Anthropic (Claude Code).
- Modelos: implementación con Claude Sonnet 5.6 (`claude-sonnet-5-6`), delegada por el agente coordinador.
- Objetivo: `catalogo-descripciones` (Issue #371, L1). Rama `feat/371-descripciones`.
- Resultado: los 29 conjuntos y los 36 recursos municipales tienen texto llano; la ficha añade el posible uso, conserva las tres advertencias y avisa del ámbito en las 13 fichas de DERA. La búsqueda suma los textos nuevos a los del índice, sin los usos. `catalogo-descripciones` pasa a `passing`; ID-020 queda en «Parcial».
- Evidencia: `./init.sh`, `npm run check` y `npm run build` en verde; Chromium de 320 a 1280 px sin errores ni desbordamiento. Detalle en `feature_list.json`.
- Limitación: sin lector de pantalla, Firefox ni Safari.
- Siguiente tarea: revisión e integración de la PR; el mantenedor lee los textos.

### Sesión 151

- Fecha: 2027-01-02
- Proveedor de IA: Anthropic (Claude Code).
- Modelos: implementación con Claude Sonnet 5.6 (`claude-sonnet-5-6`, effort medium); coordinación, revisión y pruebas con Claude Opus 5.6 (`claude-opus-5-6`). Sin escalado.
- Objetivo: entrega B de `cronologia` (Issue #361, L1). Rama `feat/361-cronologia-html`.
- Resultado: cronograma HTML autocontenido con selector de componente, filtro por estado, detalle de cada trabajo con sus relaciones y tabla equivalente. Es la salida por defecto de la skill. `cronologia` pasa a `passing`.
- Evidencia: 24 pruebas propias y `./init.sh` en verde. Comprobado en Chromium con datos reales de 320 a 1280 px: gráfico, tabla y modelo coinciden, sin errores ni peticiones, con teclado y contraste correctos. Detalle en `feature_list.json`.
- Limitación: sin lector de pantalla, Firefox ni Safari. A 320 px la tabla se desplaza dentro de su contenedor.
- Cierre: PR #372 integrada, #361 cerrado y `cronologia` aceptada por el mantenedor el 2027-01-02.
- Siguiente tarea: ninguna en esta feature; continuar con el backlog.

### Sesión 150

- Fecha: 2027-01-02
- Proveedor de IA: Anthropic (Claude Code).
- Modelos: implementación con Claude Sonnet 5.6 (`claude-sonnet-5-6`, effort medium); especificación, coordinación, revisión y una corrección con Claude Opus 5.6 (`claude-opus-5-6`). Sin escalado.
- Objetivo: entrega A de `cronologia` (Issue #361, L1). Rama `feat/361-cronologia-datos`.
- Resultado: skill interna de solo lectura que ordena en el tiempo los Issues, especificaciones y PR de cada componente, con sus relaciones e incoherencias, en JSON o Markdown. En la revisión se añadió un aviso cuando `feature_list.json` no coincide con `origin/master`: ese desfase producía una incoherencia falsa.
- Evidencia: 20 pruebas propias y `./init.sh` en verde. Las 260 PR integradas cuadran con GitHub: 205 en trabajos, 2 en grupos de componente y 53 sin asociar. De las 45 asociadas por cita o por rama, una es errónea (#83).
- Limitación: las asociaciones inferidas pueden fallar cuando una feature cita la PR de otra. Sin GitHub no se conocen las áreas de los Issues.
- Siguiente tarea: revisión e integración de la PR y, después, entrega B (cronograma HTML).

### Sesión 149

- Fecha: 2027-01-02
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Opus 5.6 (`claude-opus-5-6`), sin delegación. Esta sesión no escribió el código validado.
- Objetivo: validación independiente de `gemelo-filtros` (Issue #269, L2), entregas A y B, sobre `171383b`. Registro en la rama `docs/269-aceptar-gemelo-filtros`.
- Resultado: `accept`, sin hallazgos bloqueantes, confirmado por el mantenedor; la feature pasa a `accepted`.
- Evidencia: `./init.sh` y 932 tests de Vitest en verde. Valores de referencia recalculados con un script propio y comprobados en Chromium con GPU, en 2D y 3D. Enlaces, teclado, toque emulado, reparto de clics, composición estrecha y comparación con `202882d`, en `feature_list.json`.
- Observado, sin bloquear: un primer filtro de 1,9 s en un arranque y un cierre de página con tres navegadores a la vez, ninguno repetido. Con una ficha abierta en anchura grande, parte del mapa queda tapada al dibujar.
- Limitación: la PR #356 (toques) se integró después de `171383b` y no entra en esta validación. Sin móvil real, lector de pantalla ni Safari; en Firefox solo se probaron un enlace y el dibujo con ratón.
- Siguiente tarea: el mantenedor integra la PR documental y cierra #269.

### Sesión 148

- Fecha: 2027-01-02
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Opus 5.6 (`claude-opus-5-6`), sin delegación.
- Objetivo: corregir dos fallos al tocar edificios en el Gemelo urbano: el doble toque en móvil (Issue #341) y la pulsación larga (Issue #343), L0. Rama `fix/341-343-toques`.
- Resultado: en la composición estrecha se descarta el segundo toque de un doble toque que acaba de seleccionar un edificio (menos de 500 ms y 30 px, los márgenes de MapLibre). Una pulsación de hasta 1 s selecciona, con toque o ratón; antes, deck.gl descartaba las de más de 250 ms.
- Evidencia: Chromium con GPU y emulación táctil. Doble toque a 375 × 667, 393 × 852 y 844 × 390, en 2D y 3D: 24 de 24 conservan el edificio (antes, 4 de 24), y 4 de 4 a 768 × 1024, como antes. Pulsaciones de 100 a 800 ms a 375 × 667 con toque y a 1280 × 720 con ratón, en 2D y 3D: 24 de 24 seleccionan (antes, 7 de 24). Arrastrar, tocar un hueco y dibujar una zona no cambian.
- Limitación: al medir, una pulsación lenta sobre un edificio abre también su ficha, como ya hacía una rápida. En la composición estrecha, un arrastre que empieza justo después de seleccionar y en el mismo punto también se descarta. Sin móvil real, Firefox ni Safari.
- Siguiente tarea: revisión e integración de la PR y, después, validación independiente L2 de `gemelo-filtros` (#269).

### Sesión 147

- Fecha: 2027-01-02
- Proveedor de IA: Anthropic (Claude Code).
- Modelos: implementación con Claude Sonnet 5.6 (`claude-sonnet-5-6`, effort high); coordinación, revisión, correcciones y pruebas con Claude Opus 5.6 (`claude-opus-5-6`). Sin escalado.
- Objetivo: entrega B (zona dibujada) de `gemelo-filtros` (Issue #269, L2). Rama `feat/gemelo-filtros-zona`.
- Resultado: «Filtrar por zona» dibuja un polígono de 3 a 20 vértices en 2D con ratón, toque o teclado. Cuentan los edificios con el centroide dentro, y la zona se combina con los filtros de los gráficos y viaja en el enlace.
- Correcciones del coordinador: el doble clic que cierra la zona ampliaba el mapa o seleccionaba un edificio, deck.gl cambiaba el cursor de dibujo, una franja junto al panel no dejaba poner vértices, los dos primeros vértices detenían el mapa entre 0,5 y 1 s y, en la composición estrecha, el panel tapaba la cruz con «Ampliar» y el aviso de filtros en 3D.
- Evidencia: `./init.sh` en verde antes y después. Contraste con Python, recuento de destacados, tamaños de pantalla, comparación con `master` y tiempos, en `feature_list.json`.
- Limitaciones: a 1280 px, la barra de herramientas del Gemelo urbano ocupa dos filas por el botón nuevo. El primer resultado tras dibujar tarda algo más de 100 ms. Los Issues #341 y #343 siguen abiertos.
- Sin comprobar: móvil real, lector de pantalla, Firefox y Safari.
- Siguiente tarea: cuando se integre la PR, validación independiente L2 de las dos entregas con `feature-validator`, en otra sesión.

### Sesión 145

- Fecha: 2027-01-02
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Opus 5.6 (`claude-opus-5-6`), sin delegación.
- Objetivo: que los Issues creados por agentes nazcan etiquetados y clasificar los existentes (petición directa del mantenedor, L1 propuesto). Rama `chore/etiquetado-issues`.
- Resultado: taxonomía en `.github/labels.json`, reglas en `docs/development/issue-labels.md`, skill `crear-issue` y formularios con tipo y `status: needs-triage`. En GitHub, 26 etiquetas creadas y 89 Issues clasificados (14 abiertos y 75 cerrados), solo añadiendo etiquetas. Workflow de GitHub Actions evaluado y descartado por ahora. Integrado mediante la PR #346 (merge `202882d`).
- Evidencia: CI en verde; 11 tests de la skill. Comparación con una copia previa de los 89 Issues, sin cambios fuera de las etiquetas. `--auditar` sin incumplimientos antes del merge; después, solo el #157, resuelto con `area: plataforma` por decisión del mantenedor.
- Limitación: `./init.sh` completo no ejecutado; sus comprobaciones se pasaron por separado. Ningún Issue creado todavía con la skill.
- Siguiente tarea: el mantenedor decide los estados y prioridades de los Issues abiertos. Comprobar la skill con el primer Issue que se cree.

### Sesión 146

- Fecha: 2027-01-02
- Proveedor de IA: Anthropic (Claude Code).
- Modelos: implementación con Claude Sonnet 5.6 (`claude-sonnet-5-6`, effort high); coordinación, revisión y pruebas con Claude Opus 5.6 (`claude-opus-5-6`). Sin escalado.
- Objetivo: entrega A (gráficos) de `gemelo-filtros` (Issue #269, L2). Rama `feat/gemelo-filtros-a`.
- Resultado: las barras de uso, inmuebles residenciales y décadas filtran los edificios; indicadores, gráficos, mapa, ficha y enlace comparten los filtros. Los colores de construcción siguen las décadas.
- Correcciones del coordinador: el borde de los edificios que cumplen tapaba su color visto de lejos, los atenuados apenas se veían sobre PNOA, el aviso de la composición estrecha tocaba la barra de herramientas y, sin resultados, los inmuebles decían «Sin datos» en vez de 0.
- Evidencia: `./init.sh` en verde antes y después (885 tests de frontend). Contraste con Python, recuento de destacados, seis tamaños de pantalla y tiempos, en `feature_list.json`.
- Decisiones que la especificación no fija: elegir una sola década en «Desde» o «Hasta» extiende el rango hasta el extremo del gráfico; «Todas» en cualquiera de las dos quita el filtro; las listas permiten elegir décadas sin edificios.
- Limitaciones: en 3D, deck.gl no aplica el grosor del borde, solo su color. El edificio seleccionado que no cumple puede quedar tapado en parte por un vecino que cumple.
- Sin comprobar: móvil real, lector de pantalla, Firefox y Safari.
- Siguiente tarea: entrega B (zona dibujada) en otra PR, cuando se integre la A. Incluye las capturas de `README.md` y `DESIGN.md`.

### Sesión 144

- Fecha: 2027-01-01
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Opus 5.6 (`claude-opus-5-6`), sin delegación.
- Objetivo: que la tabla de atributos muestre filas con el móvil en horizontal (Issue #333, L0 confirmado por el mantenedor). Rama `fix/333-tabla-movil-apaisado`.
- Resultado: «Ampliar» se ofrece también en pantallas táctiles de 500 px de alto o menos, con la misma condición en `src/viewer-catalog-table.ts` y `src/style.css`. En esas pantallas, la tabla ampliada oculta el tirador y el buscador comparte fila con el título.
- Evidencia: Chromium con GPU y emulación táctil, filas completas visibles con la tabla ampliada (antes, 0 y sin «Ampliar»): Gemelo urbano 3, 5 y 3, y Explorador 4, 5 y 4, a 844 × 390, 932 × 430 y 667 × 375. Sin cambios a 375 × 667, 768 × 1024 y 1280 × 720. La prueba nueva falla sin el cambio de CSS.
- Limitación: al abrirse, la tabla sigue sin mostrar filas en horizontal hasta pulsar «Ampliar»; lo mismo ocurre en el Gemelo urbano a 375 × 667. Sin móvil real, Firefox ni Safari.
- Siguiente tarea: revisión e integración de la PR por el mantenedor.

### Sesión 143

- Fecha: 2027-01-01
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Opus 5.6 (`claude-opus-5-6`), sin delegación. Esta sesión no escribió el código validado.
- Objetivo: completar la tercera validación independiente de `gemelo-dashboard` (Issue #268, L2) en lo que la sesión 142 no detallaba, sobre `d9e252a`. Sin cambios de código.
- Resultado: `accept`, sin hallazgos bloqueantes.
- Evidencia: `./init.sh` en verde. Chromium con GPU y emulación táctil a 375 × 667, 393 × 852 y 844 × 390, en 2D y 3D: 57 de 59 toques seleccionan y amplían el panel. Los otros dos son el primer toque con el navegador recién abierto, que repetido funcionó, y un punto de prueba situado sobre el botón de zoom. 12 de 12 toques en un hueco deseleccionan. Distancia, área y coordenadas funcionan con el panel plegado. El lienzo es igual a su contenedor en 8 tamaños (H1) y el móvil apaisado usa el panel lateral (#323). Con ratón, la ficha abre en menos de 50 ms a 768, 1000 y 1280 px. Buscador, teclado, cambio de composición, carga parcial, error y reintento correctos. Cifras del criterio 4 iguales a las recalculadas con Python.
- Hallazgos sin bloquear: en móvil, el doble toque cambia o pierde la selección en 12 de 12 pruebas (Issue #341); una pulsación de 220 ms no selecciona y una de 150 ms sí; al medir en vertical, el mapa cambia entre 20 y 25 px de alto si se toca un edificio, sin alterar la medida.
- Por confirmar por el mantenedor: el texto de la atribución está plegado tras su botón, que siempre se ve. El criterio 8 pide que la atribución sea «siempre visible». Ya era así desde la PR #155.
- Sin comprobar: lector de pantalla, móvil real, Firefox, Safari, zoom del 200 %, movimiento reducido y anuncio único de los cambios.
- Siguiente tarea: `gemelo-filtros` (#269), cuando el mantenedor autorice implementarla.

### Sesión 142

- Fecha: 2027-01-01
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Opus 5.6 (`claude-opus-5-6`), sin delegación.
- Objetivo: quitar construcciones propias de IA de «Cómo se construye» y Origen (Issue #337, L0 pedido por el mantenedor). Rama `feat/estilo-construye-origen`.
- Resultado: «Cómo se construye» en impersonal y Origen en primera persona del singular, con frases directas; sin cambios en enlaces ni en los límites declarados sobre la IA.
- Evidencia: lint, formato, tipos, tests y build en verde. Chromium a 375 y 1280 px, sin desbordamientos ni errores.
- Limitación: sin lector de pantalla, móvil real, Firefox ni Safari.
- Siguiente tarea: revisión e integración de la PR por el mantenedor.

### Sesión 143

- Fecha: 2027-01-01
- Proveedor de IA: Anthropic (Claude Code)
- Modelo: Claude Opus 5.6 (`claude-opus-5-6`), sin delegación. Esta sesión no escribió el código validado.
- Objetivo: tercera validación independiente de `gemelo-dashboard` (Issue #268, L2), de alcance reducido, sobre `9fd9626`. Registro en la rama `docs/268-aceptar-gemelo-dashboard`.
- Resultado: `accept`, confirmado por el mantenedor; la feature pasa a `accepted`. El criterio 8 queda parcial solo por la tabla de atributos sin filas en móvil apaisado (#333), que el mantenedor trata aparte.
- Evidencia: `./init.sh` en verde (832 tests de Vitest). Chromium con GPU y emulación táctil: 56 de 56 toques conservan la selección y abren la ficha (375 × 667, 844 × 390 y 768 × 1024 en 2D; 393 × 852 en 3D) y 12 de 12 clics de ratón a 1280 × 720. Tabla del criterio 4 recalculada con Python. Iconos sin regresiones a 320, 375, 768 y 1280 px. Explorador y Vista aérea 3D cargan sin errores.
- Foco a 320 y 375 px: al cerrar un panel va a «Herramientas», el botón visible que agrupa al original; no incumple la especificación.
- Observado, sin bloquear y ya presente en `2b03e3c`: una pulsación de más de unos 250 ms no selecciona; el primer toque nada más cargar puede perderse; en móvil, el doble toque puede acabar en otro edificio o sin selección; a 568 × 320 px con el panel ampliado, «Herramientas» tapa el botón de acercar.
- Limitación: sin lector de pantalla, móvil real, Firefox ni Safari.
- Siguiente tarea: `gemelo-filtros` (#269), cuando el mantenedor autorice implementarla; decidir si las observaciones pasan a Issues.

### Sesión 141

- Fecha: 2027-01-01
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Opus 5.6 (`claude-opus-5-6`), sin delegación.
- Objetivo: unificar la voz de la portada en impersonal y quitar construcciones propias de IA, tras una revisión externa (Issue #334, L0). Rama `feat/portada-voz-impersonal`.
- Resultado: textos de la portada y una frase de «Cómo se construye» reescritos; regla de voz en `DESIGN.md`; nota en `docs/specs/portada-principios.md`; test que impide la primera persona del plural en la portada.
- Evidencia: `npm run build` en verde. En la primera pasada de `npm run check`, 831 de 833 tests; los 2 restantes (`lod1-ambitos`, `viewer`) agotaron el tiempo y pasan al ejecutar sus archivos aparte. Chromium a 375 y 1280 px, sin desbordamientos ni errores.
- Limitación: sin lector de pantalla, móvil real, Firefox ni Safari.
- Siguiente tarea: revisión e integración de la PR por el mantenedor; valorar la misma revisión de estilo en «Cómo se construye» y Origen.

### Sesión 140

- Fecha: 2027-01-01
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Opus 5.6 (`claude-opus-5-6`), sin delegación.
- Objetivo: publicar el primer artículo del Cuaderno (Issue #329, L0 pedido por el mantenedor). Rama `feat/cuaderno-primer-articulo`.
- Resultado: «Por qué he construido Qurtuba GeoHub» queda como único artículo publicado; «Córdoba en capas» pasa a `draft`. Portada, «Cómo se construye Qurtuba» y README dejan de citar una pieza de demostración.
- Decisión del mantenedor: el artículo cita a Geoinnova y DevExpert, y declara que Qurtuba es una iniciativa personal, no oficial.
- Evidencia: lint, formato, tipos, tests y build en verde. Chromium sobre la compilación: artículo, índice del Cuaderno, portada y «Cómo se construye» a 375 y 1280 px, sin desbordamientos ni imágenes rotas.
- Limitación: la captura del Gemelo urbano es la de la portada y puede ser anterior al panel actual. Sin lector de pantalla, móvil real, Firefox ni Safari.
- Siguiente tarea: revisión e integración de la PR por el mantenedor, ajustando fecha y cifras si el lanzamiento se retrasa.

### Sesión 139

- Fecha: 2027-01-01
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: implementación delegada en `sonnet` (`claude-sonnet-5-6`), sin escalado.
- Objetivo: reintentar las respuestas no válidas en la captura de OPEN RTA (Issue #308, L2). Rama `fix/308-reintento-captura`, desde `master` con la PR #326.
- Resultado: una respuesta que no es UTF-8 o JSON válido se descarga de nuevo (tres como máximo por petición, límite global de 300 s), con diagnóstico sin contenido; tests, guía y especificación actualizados. `collector.py` no cambia.
- Entrega B, comprobada por el coordinador: PR #326 integrada (`206660f`); despliegue 53184442419 correcto (datos `97b255f`, 9 recursos del 2026-12-28); los 9 GeoJSON publicados idénticos a los de la rama y la entrada del índice igual; ficha con fecha 28/12/2026 y `?tematica=turismo` (9 recursos, 2 visibles) sin errores en Chromium a 1280 y 375 px (ficha y catálogo solo a 1280).
- `forzar` desde `master` (53184890824): rama en `f4e4d746bf795a9604b26f740d8362f03a53eef5` con un solo commit; despliegue 53185008357 correcto e índice web igual al de la rama.
- Desde `prueba/308-openrta` (ya borrada), sin cambiar `datos/openrta` y sin guardar ni desplegar: 53185023972 falló por una respuesta no JSON de la API (fallo real, origen de este cambio); 53185402331, mismo commit, correcta; 53185557851, URL errónea, HTTP 400. El artefacto de 53185402331 solo contiene datos publicables y supera `verificar`.
- Sin comprobar: el reintento en Actions, el correo de fallo, las ejecuciones programadas, móvil real, Firefox, Safari y la validación independiente.
- Siguiente tarea: PR del reintento; observar dos ejecuciones programadas y validar con `feature-validator` en otra sesión.

### Sesión 138

- Fecha: 2027-01-01
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Opus 5.6 (`claude-opus-5-6`), sin delegación.
- Objetivo: corregir el hallazgo bloqueante de la segunda validación de `gemelo-dashboard` (Issue #268, criterio 9). Rama `fix/268-toque-movil`.
- Causa: el edificio se selecciona al soltar. El panel se ampliaba y el mapa se movía antes del `click` de ese mismo toque, que caía en un hueco (deseleccionaba) o en «Centrar».
- Resultado: la selección hecha en el mapa espera a ese `click`, o 500 ms si no llega. Se aplica en todas las composiciones; el buscador y el teclado no esperan.
- Evidencia: Chromium con GPU y emulación táctil, 12 toques por caso. Sin la corrección se pierden 3 a 375 × 667 (2D), 7 a 844 × 390 (2D) y 11 a 393 × 852 (3D); con ella, ninguno. Tocar un hueco, el doble toque, medir y el ratón a 700 × 720 y 1280 × 720 funcionan. Cuatro pruebas nuevas; dos fallan sin la corrección.
- Pendiente, fuera de alcance: el primer toque recién abierto el navegador puede no seleccionar (ocurre igual sin este cambio) y la tabla de atributos no muestra filas en móvil apaisado.
- Limitación: sin móvil real, Firefox ni Safari.
- Siguiente tarea: integrar la PR y repetir la validación en otra sesión.

### Sesión 139

- Fecha: 2027-01-01
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: especificación y revisión con Claude Opus 5.6 (`claude-opus-5-6`); implementación delegada en `sonnet` (`claude-sonnet-5-6`, effort `medium`), sin escalado.
- Objetivo: `iconografia-visor` (Issue #304, L1, `docs/specs/iconografia-visor.md`, aprobada por el mantenedor). Rama `feat/304-iconos-visor`, integrada en `master` mediante la PR #328 (merge `0b787b9`, 2027-01-01).
- Resultado: catálogo único `src/viewer-icons.ts` con 26 iconos y tests de convención. Consulta tiene dibujo propio, y los «×» del buscador y la lupa de la tabla usan los iconos comunes. El Gemelo urbano y la Vista aérea 3D heredan los iconos. Estado `accepted`, confirmado por el mantenedor el 2027-01-01 sin validación independiente (no obligatoria en L1).
- Evidencia: `./init.sh` en verde (828 tests de Vitest). Chromium en las tres aplicaciones a 320, 375, 768 y 1280 px, comparado con `206660f`: sin diferencias de atributos, texto, tamaño, posición, foco ni conducta fuera de lo previsto.
- Limitación: sin lector de pantalla, móvil real, Firefox ni Safari. El mantenedor aprobó el icono de Consulta y confirmó que el glifo «⌖» de las sugerencias del buscador quede como texto (2027-01-01).
- Observado, sin cambios: en el Gemelo a 320 y 375 px, al cerrar un panel el foco no vuelve al botón que lo abrió. Ya ocurría en `206660f`.
- Orden de integración: la PR se integró antes de que `gemelo-dashboard` (#268) quedase `accepted`, al contrario de lo previsto en la especificación.
- Siguiente tarea: revalidar `gemelo-dashboard` (#268) en otra sesión sobre `master`, que ya reúne su corrección (PR #327, merge `72a848a`) y los iconos nuevos.

### Sesión 137

- Fecha: 2027-01-01
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: implementación delegada en `sonnet` (`claude-sonnet-5-6`), sin escalado.
- Objetivo: entrega B de `captura-programada-openrta` (Issue #308, L2). Rama `feat/308-captura-diaria-b`, desde `master` con la PR #322.
- Resultado: `deploy-pages.yml` aplica `datos/openrta` antes de construir y registra fecha, commit y SHA-256; excepción de la rama de datos en `AGENTS.md`; guía de operación actualizada. Sin cambios en el script ni en el pipeline.
- Primera ejecución en Actions, comprobada por el coordinador: 53178605986 con éxito (18:12:09 a 18:13:14 UTC); rama creada en `97b255fed6317e6deff44195e336fc8a583ecd60`, un solo commit, `verificar` correcto (9 recursos), GeoJSON idénticos a los de `master`, sin captura original en la rama y ninguno de los 6.861 nombres, titulares y direcciones buscados en el log; despliegue 53178741407 correcto. Segunda ejecución 53178797660 sin cambios: `guardar` y `desplegar` omitidos, rama intacta.
- Comprobado en local (entrega B): pasos `run` del trabajo `build` en un clon temporal, con `npm ci` omitido: rama simulada (`dist/` con sus datos), rama ausente y GeoJSON alterado (fallan antes de construir) y rama real en solo lectura.
- Sin comprobar: el paso nuevo en GitHub Actions, el sitio publicado tras integrar, el contenido del artefacto, `forzar`, una ejecución desde rama de prueba, el correo de fallo y las ejecuciones programadas.
- Pendiente, fuera de alcance: las acciones de los workflows usan Node 20, obsoleto; actualizar sus versiones requiere un cambio aparte.
- Siguiente tarea: PR de la entrega B; tras integrarla, comprobar el sitio publicado, observar dos ejecuciones programadas y validar con `feature-validator` en otra sesión.

### Sesión 136

- Fecha: 2027-01-01
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: primera versión delegada en `sonnet` (`claude-sonnet-5-6`), effort `low`, sin escalado; coordinación, revisión y ajustes posteriores con Claude Opus 5.6 (`claude-opus-5-6`).
- Objetivo: nombrar al autor en la portada y el pie, y pasar Origen a primera persona (Issue #321, L0 pedido por el mantenedor). Rama `feat/autoria-portada-pie`.
- Resultado: «El proyecto» nombra a Patricio Soriano Castro con enlace a Origen; el pie compartido, también. Origen está en primera persona, incorpora datos de su perfil de LinkedIn aportados por el mantenedor y muestra su foto en un círculo, rodeada por el párrafo de presentación.
- Decisión del mantenedor: la foto va solo en Origen. `DESIGN.md` y `docs/specs/vision-modelo-plataforma.md` la recogen.
- Evidencia: `npm run check` y `npm run build` en verde. Chromium sobre la compilación: Origen a 320, 375, 768 y 1280 px; portada, pie y pie del Cuaderno a 375 y 1280 px, sin desbordamientos ni errores de carga.
- Limitación: sin lector de pantalla, móvil real, Firefox ni Safari.
- Siguiente tarea: revisión e integración de la PR por el mantenedor.

### Sesión 135

- Fecha: 2027-01-01
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: implementación delegada en `sonnet` (`claude-sonnet-5-6`), sin escalado.
- Objetivo: entrega A de `captura-programada-openrta` (Issue #308, L2). Rama `feat/308-captura-diaria-a`, desde `master`.
- Resultado: correcciones H1 a H4, `--known-update`, retirada de categorías vacías pequeñas, `scripts/datos-openrta.mjs`, workflow `actualizar-openrta.yml` y `docs/development/actualizacion-openrta.md`.
- Comprobado en local: `publish-openrta` con la captura real reproduce byte a byte los datos versionados; los bloques `run:` del workflow, contra un remoto Git local; catálogo, temática «Turismo» y enlaces directos sin dos categorías, en Chromium y sin errores (no hizo falta cambiar el frontend).
- Gates: `ruff check`, `ruff format --check`, `mypy src`, `pytest` (426), `npm run check` (790 tests de Vitest y 9 de Node), `npm run build` y `./init.sh` en verde. Con las cinco comprobaciones en paralelo, `npm run check` falló una vez por tiempos de espera en 3 pruebas; se amplió el de las pruebas con Git y, en solitario, pasó entero.
- Decisiones: la rama incluye `.gitattributes` (`* -text`) para conservar los SHA-256; la rama se lee sin checkout; al aplicar la versión anterior se toleran categorías retiradas de la lista curada.
- Incidencia corregida en la revisión: lanzados desde el hook de pre-commit, los tests con Git heredaban `GIT_DIR` y dejaron `core.bare = true` en el repositorio real. Se restauró; script y tests ignoran ahora esas variables, con una prueba de regresión.
- Limitación: nada probado en GitHub Actions.
- Siguiente tarea: PR de la entrega A y, tras integrarla, primera ejecución manual de «Actualizar OPEN RTA» y comprobación de la rama.

### Sesión 134

- Fecha: 2027-01-01
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: implementación delegada en `sonnet` (`claude-sonnet-5-6`), effort `high`, sin escalado; coordinación, revisión y ajustes con Claude Opus 5.6 (`claude-opus-5-6`).
- Objetivo: entrega B de `gemelo-dashboard` (Issue #268, L2): composición estrecha. Rama `feat/gemelo-dashboard-b`, desde `master` con la PR #310.
- Resultado: con 740 px o menos, mapa y panel con «Resumen» y «Edificio», plegado o ampliado, lateral si la altura es de 500 px o menos. Menú «Herramientas», que se excluye con el panel; selector de temática; enlaces en «Menú». Un solo DOM: indicadores, calidad y enlaces cambian de sitio, sin duplicarse.
- Mapa con el panel ampliado: 41,8 % del alto a 375 × 667 y 420 × 667 px; 44,2 % a 320 × 568 px. Panel lateral: 48,9 % del ancho a 667 × 375, 46,7 % a 640 × 360 y 41,8 % a 568 × 320 px.
- Navegador (Chromium con GPU): sin desplazamiento de página, controles de 44 px y sin errores propios en consola. Comprobados foco y Escape en cada herramienta, orden de tabulación, toque en 2D y 3D, movimiento reducido, medición, tabla de atributos, fallo total con reintento, carga parcial y cruce entre composiciones.
- Sin cambios fuera del ancho estrecho: el Gemelo a 768, 1100 y 1280 px conserva la geometría de `master`; Explorador, Vista aérea 3D, catálogo y portada son idénticos en geometría y píxeles a 320, 768 y 1280 px.
- Ajustes del coordinador: indicadores más compactos al ampliar, para que asome el gráfico; menú «Herramientas» más ancho a 320 px; 44 px en la tarjeta del buscador; foco visible en los paneles.
- Decisiones: se conserva el zoom con botones, que la maqueta no muestra, como alternativa al gesto; midiendo, tocar un edificio no amplía el panel; con la ficha ampliada se oculta la tarjeta del buscador, que taparía el edificio.
- Observaciones previas a este cambio: «Avenida Mediterraneo 1» no da resultados porque el buscador la toma por una referencia catastral de 20 caracteres (`src/geosearch.ts`). Además, durante las pruebas CartoCiudad no respondió a las búsquedas por referencia catastral.
- Limitación: sin lector de pantalla, móvil real, Firefox ni Safari.
- Siguiente tarea: validación independiente L2 de `gemelo-dashboard` con `feature-validator`, en otra sesión. La PR #312 está integrada (merge `b05fa6a`, 2027-01-01).

### Sesión 133

- Fecha: 2027-01-01
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: implementación delegada en `sonnet` (`claude-sonnet-5-6`), effort `high`, sin escalado; coordinación, revisión y correcciones con Claude Opus 5.6 (`claude-opus-5-6`).
- Objetivo: entrega A de `gemelo-dashboard` (Issue #268, L2): composiciones ancha y media. Rama `feat/gemelo-dashboard-a`, con la PR #307 incorporada.
- Resultado: el Gemelo urbano tiene shell propio (`src/viewer-gemelo-dashboard.ts`). Selector de ámbito en la cabecera, cuatro indicadores, mapa, calidad y tres gráficos en la página; desaparecen los paneles «Edificios» y «Resumen». La temática se elige en los gráficos, la ficha se abre sobre el mapa con la fuente de cada grupo y se alcanza desde el buscador. Con 740 px o menos, una columna que se desplaza y la ficha debajo del mapa, hasta la entrega B.
- Hallazgos de #263 resueltos: la barra salta de línea y a 768 px no recorta ningún botón; el centrado descuenta la ficha y los paneles abiertos.
- Correcciones del coordinador: gráficos de tramos y décadas en columnas, como la maqueta; separador de millares en cifras de cuatro dígitos; filas de la ficha alineadas; «Año de construcción»; el edificio ya no queda bajo la tarjeta del buscador.
- Datos: la tabla del criterio 4 y la concentración de Noroeste (137 edificios, 9.454 inmuebles, 59 %) coinciden con un script de Python sin código compartido. GeoJSON y manifiestos conservan su sha256.
- Navegador (Chromium con GPU, compilación de producción): 320 × 568, 375 × 667, 667 × 375, 640 × 360 (equivale al zoom del 200 % a 1280 × 720), 768 × 1024, 1100 × 800, 1280 × 720 y 1440 × 900 px, en 2D y 3D. Sin desplazamiento horizontal, sin controles menores de 44 px y sin errores propios en consola. A 1280 × 720 px el mapa termina en el píxel 655: cabecera, indicadores y mapa caben sin desplazar. Teclado, Escape, cambio de composición, fallo total con reintento y carga parcial comprobados.
- Explorador y Vista aérea 3D: marcado igual al de `master` en una instantánea de test; capturas idénticas a las de `master` a 320, 768 y 1280 px, con y sin paneles. Sus tests no se modifican.
- Observación preexistente: con el visor recién abierto, el primer clic sobre un edificio puede no seleccionarlo. Ocurre igual en `master`.
- Limitación: sin lector de pantalla, móvil real, Firefox ni Safari.
- Siguiente tarea: entrega B de `gemelo-dashboard` (composición estrecha, criterio 9) tras integrar esta PR. Después, validación independiente L2.

### Sesión 132

- Fecha: 2027-01-01
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: implementación delegada en `sonnet` (`claude-sonnet-5-6`), effort `low`, sin escalado; coordinación, revisión y retoques con Claude Opus 5.6 (`claude-opus-5-6`).
- Objetivo: llamar «recurso» en las aplicaciones a los datos del catálogo (Issue #306, L0 aprobado por el mantenedor).
- Resultado: el botón «Cargados», el panel «Recursos cargados», los mensajes, los avisos y las fichas usan «recurso». «Capa» queda para lo que no procede del catálogo (LOD1 y PNOA 3D) y para el código. `CONTEXT.md` define los dos términos. Los parámetros de enlace no cambian.
- Desviación: el botón de carga muestra «Cargar» y conserva «Cargar recurso» en su nombre accesible. Con el texto completo, a 320 px el nombre del recurso se reducía a 16 px de ancho.
- Evidencia: `./init.sh` en verde; en los tests solo cambian los literales esperados. Chromium en `visor.html` y `gemelo.html` a 320, 375, 768 y 1280 px: sin desbordamientos ni errores de página, y sin «capa» visible fuera de la temática LOD1.
- Limitación: sin lector de pantalla real, Firefox ni Safari.
- Siguiente tarea: `gemelo-dashboard` (#268).

### Sesión 131

- Fecha: 2027-01-01
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Opus 5.6 (`claude-opus-5-6`), sin delegar.
- Objetivo: corregir el foco perdido al cerrar la tabla de atributos con su botón (Issue #290, L0 confirmado por el mantenedor; hallazgo S2 de la sesión 124).
- Resultado: al cerrar la tabla con Intro, Espacio o clic, el panel «Capas cargadas» queda abierto y el foco vuelve al botón de tabla de la capa. El clic del botón ya no cuenta como clic exterior en `src/viewer-catalog-panels.ts`. Escape y el clic exterior no cambian.
- Evidencia: test nuevo en `src/viewer-catalog-panels.test.ts`, que falla sin la corrección; `./init.sh` en verde; Chromium en `visor.html` (320, 375, 768 y 1280 px) y `gemelo.html` (320 y 1280 px), sin errores de página. La web publicada, sin la corrección, reproduce el fallo.
- Limitación: sin lector de pantalla real, Firefox ni Safari.
- También: el Issue #295 (rutas locales en los manifiestos LOD1) quedó cerrado con la PR #299 (merge `ac2aa1e`, 2026-12-31).
- Siguiente tarea: `gemelo-dashboard` (#268). Por decisión del mantenedor (2027-01-01), va antes que la normalización de iconos (#304).

### Sesión 130

- Fecha: 2026-12-31
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Opus 5.6 (`claude-opus-5-6`), sin delegar y sin haber participado en la implementación.
- Objetivo: validar `gemelo-ambito-analisis` (Issue #263, L2) con `feature-validator` sobre `15f5108`, merge de la PR #300 (2026-12-31).
- Veredicto: `accept`, sin bloqueantes. Los 11 criterios y la lista del validador se cumplen. La feature pasa a `accepted`.
- Datos: las 30 cifras del criterio 2 coinciden con un script propio de Python, y las tablas de la interfaz suman 1.370, 386 y 442 edificios. Frente a su base (`ac2aa1e`), la PR #300 solo cambia `ambitos.json` en `public/data`.
- Gates: `./init.sh` y pre-commit en verde; 732 tests de Vitest y 370 de pytest.
- Navegador (Chromium con GPU, compilación de producción; 320, 375, 768 y 1280 px, en 2D y 3D):
  - Mover, ampliar, girar, inclinar y alternar la vista no producen ningún cambio en el DOM del Resumen.
  - Cambio de ámbito: un solo anuncio, foco en el selector, ficha vacía, y temática, mapa base y capa del catálogo conservados. La cámara llega a su destino también a 320 y 768 px; con movimiento reducido, sin animación.
  - 14 casos de enlace y carga parcial a 1280 px, ocho de ellos repetidos a 375 px. Sin errores propios en consola, salvo los esperados al simular la caída de ficheros.
  - Atenuación: con el 50 % en 2D y el 25 % en 3D se distingue el ámbito activo y se siguen viendo los demás, con PNOA y OSM. El edificio seleccionado no se atenúa.
  - Aviso de fuera de ámbito: visible con el panel Edificios abierto o cerrado a 320, 375 y 768 px, y tras una búsqueda.
- 768 px: con el Resumen abierto, la barra muestra 386 de 514 px y quedan fuera Resumen, Compartir y Ficha; con 600 px de alto quedan fuera seis botones. Se alcanzan con desplazamiento o teclado. El recorte es idéntico en la base al abrir el Resumen a mano, pero ahora aparece desde el inicio. El 41 % del mapa sigue libre. Se acepta hasta la unidad 2.
- Seguridad: sin hallazgos. Sin dependencias, servicios ni entradas nuevas; los textos se insertan con `textContent`.
- Seguimiento, no bloquea (todo de severidad baja):
  - Si se elige otro ámbito mientras el mapa aún vuela, el aviso de fuera de ámbito puede aparecer hasta que la cámara llega: el `moveend` del vuelo interrumpido lo evalúa antes de tiempo (`cambiarAmbito` en `src/viewer.ts`).
  - El centrado no descuenta los paneles: a 320 px el panel Edificios tapa casi todo Santa Cruz, y a 768 px los dos paneles tapan parte. Conviene resolverlo en la unidad 2 (#268).
  - Escape con el foco en el mapa no cierra el Resumen, como pide el criterio 11, pero tampoco deselecciona el edificio; solo lo hace con el foco en el panel. El texto de ayuda dice «pulsa Escape» sin precisarlo.
- Limitación: sin lector de pantalla real, Firefox, Safari ni móvil real. No se ha medido el tiempo de cálculo en móvil (umbral orientativo de 50 ms).
- Siguiente tarea: unidad 2, `gemelo-dashboard` (#268).

### Sesión 129

- Fecha: 2026-12-31
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: coordinación, revisión y correcciones con Claude Opus 5.6 (`claude-opus-5-6`); implementación delegada en `sonnet` (`claude-sonnet-5-6`) con effort `medium`, sin escalado.
- Objetivo: implementar `gemelo-ambito-analisis` (Issue #263, L2).
- Estado: `passing`, pendiente de integración y de validación independiente.
- Resultado: el Resumen del Gemelo urbano describe el ámbito elegido y no cambia al mover el mapa. Al elegir otro ámbito se centra el mapa, se atenúan los edificios de los demás y se limpia la selección. «Distrito Noroeste» pasa a «Noroeste (zona piloto)».
- Evidencia, con detalle en `feature_list.json`: tabla de referencia recalculada en Python, 732 tests y revisión en navegador a 320, 375, 768 y 1280 px.
- Limitación: a 768 px el Resumen y el panel Edificios se abren juntos y la barra lateral de iconos queda recortada, con desplazamiento. El recorte ya ocurría al abrir el Resumen a mano; la recomposición corresponde a la unidad 2 (#268). Sin lector de pantalla real, Firefox, Safari ni móvil real.
- Siguiente tarea: validación independiente L2 en otra sesión. Después, unidad 2 `gemelo-dashboard` (#268).

### Sesión 128

- Fecha: 2026-12-31
- Proveedor de IA: Anthropic (Claude Code), modo autónomo (`factoria`).
- Modelo: coordinación con Claude Opus 5.6 (`claude-opus-5-6`). Subagentes: especificación, `opus` con effort `high`; implementación y corrección, `sonnet` con effort `medium`; dos validaciones, `opus` con effort `high`, cada una con un agente nuevo.
- Objetivo: abrir desde el catálogo el Explorador con las capas de un tema y dar a cada recurso una simbología propia (Issue #293, L1, feature `explorar-tema-visor`).
- Estado: `accepted`; probada en local e integrada por el mantenedor mediante la PR #297 (merge `687e60d`, 2026-12-31). Issue #293 cerrado.
- Resultado: cada temática tiene el enlace «Ver en el mapa» (`visor.html?tematica=<id>`). Las capas principales se abren visibles; el resto queda en la lista, apagado y sin descargar hasta que se activa. Tabla de estilos para los 178 recursos en `src/catalogo-presentacion.ts`.
- Validación: `revise` sobre `da7244d` (el botón de la vista activa del Gemelo urbano perdía su fondo), corregido en `479b389`; `accept` sobre `479b389`. Una vuelta de corrección de dos.
- Evidencia: `./init.sh` en verde sobre `479b389`; detalle en `feature_list.json`.
- Seguimiento, no bloquea (todo de severidad baja):
  - `?tematica=…&cap=mediciones` no deja abierto el menú Mediciones; la interfaz no genera ese enlace.
  - `DESIGN.md` no recoge que, con daltonismo simulado, las líneas rojas se pierden sobre la ortofoto y las fracturas se distinguen mal sobre la litología.
  - `?tematica=` vacía permanece en la barra de direcciones, sin efecto.
  - Si termina una descarga mientras se arrastra un deslizador del panel de capas, el arrastre se interrumpe.
  - Un intento de commit falló con 1 de 708 tests, sin identificar cuál; las ejecuciones posteriores pasan. Posible inestabilidad con la CPU saturada.
- Limitación: sin lector de pantalla real, Firefox, Safari ni móvil real.
- Siguiente tarea: implementar `gemelo-ambito-analisis` (#263), unidad 1 del Gemelo urbano por ámbito.

### Sesión 127

- Fecha: 2026-12-31
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Opus 5.6 (`claude-opus-5-6`). Corrección de A1 por el coordinador, sin delegar; revalidación con `feature-validator` en un subagente nuevo, de solo lectura y sin el contexto de la corrección.
- Objetivo: corregir A1 de `lod1-ambitos-fase1` (Issue #209, L2) y revalidarlo.
- Corrección (PR #294, merge `ae6348c`): la fila «Ámbito» muestra debajo del nombre y el tipo la línea «Fuente: …» con el campo `fuente` de `ambitos.json`. Santa Cruz y Las Quemadas indican su capa DERA; Noroeste, su delimitación manual. Test nuevo de la ficha con los tres ámbitos del registro real.
- Veredicto: `accept` sobre `69ac7c6`, acotado a A1 y a las regresiones de la PR #294. Los demás escenarios se apoyan en la sesión 126. `lod1-ambitos-fase1` pasa a `accepted`.
- Evidencia del validador: fuente visible en los tres ámbitos a 375 y 1280 px (Chrome), sin desbordes, con contraste de 6,31:1; en Noroeste se comprobó además que sigue tras cargar las direcciones y cuando falla `ambitos.json`. `npm run check` (654 tests Vitest y 9 Node), build y pytest (361) en verde. Al quitar la fuente en una copia del código, los tests fallan.
- Seguridad: sin hallazgos.
- Seguimiento, no bloquea (todo de severidad baja):
  - Los identificadores DERA se parten a mitad de palabra en la ficha («T07_01_Poblacione/s»).
  - La fuente de reserva de Noroeste en `src/lod1-ambitos.ts` omite «(no es el límite oficial del distrito)», que sí consta en el registro.
  - El escenario 3 y `user_visible_behavior` dicen «fuente DERA» también para Noroeste, que no procede de DERA.
  - Ningún test comprueba que la fuente siga tras la carga de direcciones.
  - Siguen abiertos los puntos de seguimiento de la sesión 126, incluida la confirmación del mantenedor sobre la condición de transformación del Catastro.
- Limitación: sin lector de pantalla real, Firefox, Safari ni móvil real.
- Siguiente tarea: implementar `gemelo-ambito-analisis` (#263), unidad 1 del Gemelo urbano por ámbito.

### Sesión 126

- Fecha: 2026-12-31
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Opus 5.6 (`claude-opus-5-6`), validación con `feature-validator`, sin delegar y sin cambios de código.
- Objetivo: validar `lod1-ambitos-fase1` (Issue #209, L2) sobre `master` (`34510b1`).
- Veredicto: `revise`, por un solo criterio incumplido. La feature sigue en `passing`.
- A1 (media, bloquea; previo, PR #210): el escenario 3 pide que la fila «Ámbito» muestre el nombre, el tipo «y su fuente («DERA»)». La ficha solo muestra «Santa Cruz · núcleo secundario». El dato llega al edificio (`ambito.fuente`), pero `formatAmbito` y `formatLod1Sections` no lo usan y ningún test lo comprueba. Comprobado en el DOM del Gemelo urbano con edificios de los tres ámbitos.
  - Corrección: mostrar la fuente en la fila «Ámbito» o junto a ella. Santa Cruz y Las Quemadas proceden de DERA; Noroeste, no: debe indicar «Delimitación manual del piloto». Añadir un test con un ámbito DERA y otro con Noroeste, y revisar la ficha a 375 y 1280 px.
  - Alternativa: si el mantenedor prefiere no mostrar la fuente, enmendar el escenario 3 y `user_visible_behavior`, que también la promete.
- Escenarios:
  - 1 y 6 (datos), cumplidos. Un cálculo propio (sqlite3, shapely y pyproj, sin `pilot.py` ni `ambitos_reference.py`) da 0 diferencias en `floors`, `height_m`, `base_z` y `top_z`, y correspondencia correcta de `use`, en los 1.370, 386 y 442 edificios. Recuentos y sha256 de los manifiestos correctos; fronteras idénticas a las del catálogo DERA; huellas a menos de 0,1 m del original en EPSG:25830; sin edificios repetidos entre ámbitos. El pipeline regenera los tres GeoJSON byte a byte y Noroeste conserva el sha256 anterior a la PR #210.
  - 2 (carga combinada), cumplido: 2.198 edificios, temáticas, Resumen con «Agrícola», selección en 2D y 3D y direcciones del CDAU.
  - 3 (ficha), incumplido solo en la fuente. Conserva los 11 campos y no desborda a 375 ni a 1280 px.
  - 4 (centrado), cumplido: los tres ámbitos con teclado y aviso cuando no hay edificios en el encuadre.
  - 5 (degradación), cumplido: caída de uno o dos ficheros, GeoJSON inválido, registro con error 500 o ilegible y caída total, sin excepciones sin capturar.
- Evidencia: `./init.sh` con salida 0; Chrome con la compilación de producción a 375 y 1280 px. Carga completa del LOD1 en unos 2,2 s en local.
- Seguridad: sin hallazgos bloqueantes (datos estáticos públicos, sin secretos ni dependencias nuevas).
- Seguimiento, no bloquea:
  - Los manifiestos publicados incluyen rutas absolutas del equipo local (`files.gpkg.path` y `sources.*.file`).
  - Si falla `ambitos.json`, se carga solo Noroeste, como pide la especificación, pero ningún aviso dice que faltan ámbitos. El mensaje queda en «1 ámbitos».
  - El selector recorta el nombre del ámbito a los dos anchos.
  - Siguen pendientes el reintento de un ámbito fallido, la definición de «ámbito» LOD1 en `CONTEXT.md` y que el mantenedor confirme la condición de transformación del Catastro.
- Limitación: sin lector de pantalla real, Firefox, Safari ni móvil real. El tiempo de carga es local; no se midió la memoria.
- Siguiente tarea: corregir A1 y revalidar solo ese punto. `gemelo-ambito-analisis` (#263) sigue bloqueada hasta entonces.

### Sesión 125

- Fecha: 2026-12-31
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`), coordinador de la factoría. Especificación: subagente `opus`, effort `high`. Implementación: subagente `sonnet`, effort `medium`. Validación independiente: subagente `opus`, effort `high`.
- Objetivo: Issue #283 (L1), contadores de temáticas, datasets, recursos y organismos del catálogo. Pendiente de integración.
- Resultado: la tarjeta «Catálogo de datos» de la portada y la cabecera del listado de `catalogo.html` muestran cuatro cifras en una lista accesible (14 temáticas, 28 datasets, 178 recursos y 2 organismos), calculadas con una función única, `contarCatalogo`, de `src/catalogo-data.ts`. La portada las calcula al compilar (`define` en `vite.config.ts`, sin peticiones); el listado usa el índice que ya descarga. Peso añadido a la portada: 1.224 bytes sin comprimir y 416 con gzip. `./init.sh` en verde ejecutado por el coordinador y validación independiente `accept`, sin hallazgos altos ni medios.
- Decisiones tomadas sin consultar: PA-1 a PA-8 de la especificación, en especial PA-3 (cálculo en el build: las cifras de la portada no cambian sin recompilar) y PA-6 (organismos: 2, por `productor` normalizado sin tabla de equivalencias).
- Limitación: sin lector de pantalla real, Firefox ni Safari. Hallazgos bajos del validador sin corregir: `render()` de `src/app.test.ts` pasa `null` a todos los tests de la portada (la especificación lo pedía solo para la aserción de los dígitos), `src/catalogo.test.ts` fija las cifras 14, 28 y 178 en vez de compararlas con `contarCatalogo`, y el CLS del catálogo con fuentes web sube ligeramente a 700 px o más (siempre por debajo de 0,1).

### Sesión 124

- Fecha: 2026-12-31
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Opus 5.6 (`claude-opus-5-6`), validación con `feature-validator`, sin delegar y sin cambios de código.
- Independencia: la sesión no escribió código del Issue #214, pero había leído los diffs y los veredictos anteriores al resumir el estado de los trabajos.
- Objetivo: validar `separacion-tres-aplicaciones` (Issue #214, L2) sobre `master` (`409ba9a`): V1 (PR #287), R1, R2, R3, N4 y N6 (PR #288), y regresiones de ambas PR.
- Veredicto: `accept`. Los seis puntos están corregidos, no se incumple ningún escenario de la especificación y no hay regresiones de las dos PR.
- Comprobado en Chrome sin interfaz sobre el build:
  - V1: anillo visible al llegar al mapa con Tab en las tres aplicaciones (320 y 1280 px; también en 2D y 3D en el Gemelo urbano). No aparece al hacer clic.
  - R1: once entradas con Intro en las tres aplicaciones (vacía, corta, varias sugerencias, una sola, texto cambiado, coordenadas válidas, no válidas y fuera de cobertura, sin resultados), sin recargar la página.
  - R2: el foco queda en un control visible en los cinco casos y al cerrar un popup con su botón.
  - R3: aviso a los 20 s de abrirse la vista si PNOA retiene las peticiones, y se retira si la malla carga después. Aviso inmediato con 503, red cortada y `tileset.json` no válido. Sin aviso falso con el servicio normal ni con 3 s de retardo por petición.
  - N4: el botón de cerrar del popup queda accesible a 320, 375, 768 y 1280 px.
  - N6: tiradores de 44 px o más a 320, 375 y 768 px; cambian el alto y el ancho con puntero y teclado.
  - Resto: redirecciones, Explorador sin peticiones 3D, Gemelo urbano sin PNOA 3D, selección y temática del LOD1 conservadas al alternar 2D/3D, clic en un edificio con una capa del catálogo cargada, atajos de medición (N1) y sin desbordamiento horizontal.
- Decisiones del mantenedor: la prueba con lector de pantalla real no es requisito para aceptar y se hará con `gemelo-dashboard` (#268); se aceptan los 44 px en los controles de MapLibre y los márgenes de 5 s y 20 s de PNOA.
- Seguimiento, no bloquea (todo previo a las PR #287 y #288):
  - S2 (media, nuevo): al cerrar la tabla de atributos con su botón y el teclado, se cierra también el panel de capas y el foco se pierde. Con Escape vuelve bien. Causa: el clic llega al cierre por clic exterior de `src/viewer-catalog-panels.ts` después de devolver el foco. Ocurre igual en `299f1bd`.
  - R5 (baja): si `tileset.json` responde `{}`, el aviso se muestra, pero queda un error sin capturar en consola. No se considera incumplido el escenario 7 porque es una respuesta anómala, no una caída del servicio.
  - Un clic de medición sobre un edificio del Gemelo urbano abre también su ficha, que a 375 px tapa el mapa.
  - S1 (baja, de la PR #285, sin volver a probar): una coordenada sin dirección próxima muestra «Unexpected end of JSON input».
  - Siguen sin tratar N7, R6 y R7.
- Evidencia: `./init.sh` con salida 0 (635 tests Vitest, 9 Node y 361 pytest).
- Limitación: sin lector de pantalla real, Firefox, Safari ni móvil real.
- Seguridad: sin hallazgos en las dos PR (sin dependencias, secretos ni destinos externos nuevos; los textos de CartoCiudad se escapan).
- Siguiente tarea: validar `lod1-ambitos-fase1`, que desbloquea `gemelo-ambito-analisis` (#263).

### Sesión 123

- Fecha: 2026-12-30
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Opus 5.6 (`claude-opus-5-6`). Validación independiente con `feature-validator` en un subagente nuevo, lanzado desde el chat del implementador; correcciones del coordinador, sin delegar.
- Objetivo: validar `separacion-tres-aplicaciones` (Issue #214, L2) sobre `master` (`299f1bd`) y corregir R1, R2, R3, N4 y N6 en la rama `fix/214-validacion-r1-r3`.
- Veredicto: `revise`. N1, N2, N3 y N5 confirmados, sin regresiones graves de la PR #284. Hallazgos:
  - R1 (alta, bloquea; previo, PR #83): Intro en el buscador, sin sugerencia elegida, enviaba el formulario y recargaba la página en las tres aplicaciones.
  - R2 (media): el foco del teclado se perdía en «Cambiar a vista 2D», «Quitar resultado del mapa», «Cargar capa», «Quitar» capa y al fallar una sugerencia.
  - R3 (media): sin aviso si el servicio PNOA dejaba la petición sin responder.
  - N4 sube a media. N6 incumple el escenario 10 en sentido literal. N7 no bloquea.
  - Bajas: R4 (estado desfasado tras recuperarse la malla), R5 (error sin capturar si `tileset.json` es `{}`), R6 (comentario desfasado en `src/viewer-apps.ts`) y R7 (los vértices de una medición solo se añaden con puntero).
- Correcciones:
  - R1: el formulario nunca se envía. Intro consulta al momento; con una sola sugerencia la localiza y con varias pide elegir. Una sugerencia obtenida con un texto anterior ya no se localiza.
  - R2: el foco pasa a un control visible en los cinco casos y al cerrar un popup con su botón. «Cargar capa» usa `aria-disabled` en lugar de `disabled`, para conservar el foco mientras carga.
  - R3 y R4: aviso a los 20 s sin ninguna tesela visible. Si la malla carga después, se retiran el aviso y el mensaje de estado.
  - N4: los popups se apilan sobre el zoom y, con la botonera lateral, son más estrechos y el mapa se desplaza lo justo para que no queden tapados al abrirse.
  - N6: con pantalla táctil o hasta 768 px, los tiradores de la tabla miden al menos 44 px; la columna mínima pasa de 56 a 100 px y la altura mínima de la tabla, de 120 a 190 px.
- Decisiones del mantenedor: 20 s para R3 y ampliar la zona táctil en N6.
- Evidencia: `./init.sh` con salida 0 (635 tests Vitest, 9 Node y 361 pytest). Chrome sin interfaz: seis entradas con Intro en las tres aplicaciones; los cinco casos de foco (Explorador y Gemelo urbano, a 320 y 1280 px); PNOA con tres peticiones retenidas, con 3 s de retardo por petición, normal y con cinco tipos de error; popups y tabla a 320, 375 y 1280 px (tabla también a 768 px); N1 y N3 repetidos sin regresiones.
- Limitación: sin lector de pantalla real, Firefox, Safari ni móvil real. Sin tratar: N7, R5, R6 y R7.
- Siguiente tarea: revalidar R1, R2, R3, N4 y N6, junto con V1, en una sesión distinta.

### Sesión 121

- Fecha: 2026-12-30
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Opus 5.6 (`claude-opus-5-6`), implementación sin delegar.
- Objetivo: corregir N1, N2, N3 y N5 de la revalidación de `separacion-tres-aplicaciones` (Issue #214), en la rama `fix/214-revalidacion-n1`.
- Resultado:
  - N1: durante una medición, Intro y Retroceso actúan sobre el control enfocado. Siguen siendo atajos con el foco en el mapa o en el botón del menú Mediciones, que lo retiene al elegir herramienta. «Terminar» devuelve el foco también con Intro, y Retroceso borra texto en el buscador.
  - N2: los subtilesets JSON ya no cuentan como teselas cargadas. El aviso de servicio aparece con tres errores o, si hay menos, cuando pasan 5 s sin ninguna tesela visible, y también si `tileset.json` responde algo que no es un tileset. Se retira si después carga una tesela.
  - N3: al elegir un resultado del buscador, también fuera de cobertura, el foco vuelve al botón del buscador.
  - N5: retirado «visor único» de los textos de las fichas, con un test que lo comprueba.
- Decisión tomada sin consultar: el margen de 5 s de N2. Con una red muy lenta y algún error, el aviso puede mostrarse antes de que cargue la malla.
- Evidencia: `./init.sh` completo en verde (610 tests Vitest, 9 Node y 361 pytest). Chrome sin interfaz: nueve controles con Intro y Espacio a 1280 px (Explorador) y 375 px (Gemelo urbano), seis búsquedas con teclado y PNOA normal y con cinco tipos de fallo, sin rechazos sin capturar ni avisos falsos.
- Limitación: sin lector de pantalla real, Firefox, Safari ni móvil real. N4, N6 y N7 no se han tratado.
- Observación previa, sin corregir: en el Gemelo urbano, un clic de medición sobre un edificio abre también su ficha, que a 375 px tapa parte del mapa.
- Siguiente tarea: revalidar N1, N2, N3 y N5 con `feature-validator` en una sesión distinta.

### Sesión 120

- Fecha: 2026-12-30
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: subagente nuevo con `feature-validator`, sin modelo fijado (hereda el del coordinador, Claude Opus 5.6, `claude-opus-5-6`). Se lanzó desde el chat que implementó las correcciones, sin acceso a esa conversación; no es una sesión distinta en sentido estricto.
- Objetivo: revalidar `separacion-tres-aplicaciones` (Issue #214, L2) sobre `master` (`fed26ed`) tras la PR #272.
- Veredicto: `revise`. H2, H3 y H4 corregidos; H1 y H5 en parte. El resto de la especificación se cumple en el muestreo: redirecciones, recursos solicitados por cada aplicación y orden del catálogo con LOD1.
- Hallazgo bloqueante:
  - N1 (alta, escenario 10, regresión de `69d88cb`): `handleKeyDown` de `src/viewer-measurements-2d.ts` captura Intro en todo el documento. Con una medición que ya se puede terminar, Intro sobre «Cancelar» o «Limpiar» guarda la medida, y Buscar, Mapa base, Catálogo y Compartir no se abren. Sobre «Terminar», el foco acaba en `BODY` (residuo de H1). Defecto previo del mismo manejador: Retroceso en el buscador no borra texto y elimina un vértice.
- Hallazgos no bloqueantes:
  - N2 (media, previo, escenario 7): los fallos parciales de PNOA (subtileset, contenido de las teselas o `tileset.json` que no es JSON) no muestran aviso.
  - N3 (media, previo, escenario 10): al elegir con el teclado un resultado del buscador, el foco cae en `BODY`.
  - N4 (baja, regresión): a 320 px, el zoom tapa unos 15 px del botón de cerrar del popup del catálogo.
  - N5 (baja, resto de H5): «visor único» sigue en `src/viewer-capabilities.ts` y se publica en la ficha del Gemelo urbano.
  - N6 (baja): los tiradores de la tabla de atributos miden menos de 44 px en táctil; no se declaró en la sesión 118.
  - N7 (baja, previos): punto más cercano de la cobertura sin malla, icono de «Consulta» recortado a 320 px, mensaje de estado obsoleto tras una búsqueda válida y Escape del buscador que también cancela la medición.
- Rectificación de la sesión 118: «foco correcto» y la vuelta del foco al terminar no se cumplen con Intro.
- Evidencia: `./init.sh` con salida 0; Chrome sin interfaz a 320, 375, 768 y 1280 px con sondas propias y comparación con el build anterior a la PR #272. El coordinador confirmó la causa de N1 en el código, sin repetir las pruebas.
- Limitación: sin lector de pantalla real, Firefox, Safari ni móvil real.
- Seguridad: sin hallazgos relevantes.
- Siguiente tarea: en `handleKeyDown`, ignorar Intro y Retroceso cuando el foco esté en otro control interactivo, salvo Intro en el botón del menú Mediciones; añadir tests que despachen el evento desde el elemento enfocado. Conviene incluir N2 y N3. Después, revalidar N1 y lo que se modifique.

### Sesión 119

- Fecha: 2026-12-30
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Opus 5.6 (`claude-opus-5-6`), especificación con `feature-spec`, sin delegar y sin código.
- Objetivo: especificar la unidad 2 de «Área de influencia» (Issue #225, L2). Integrada en `master` mediante la PR #274 (merge `5837bb8`, 2026-12-30).
- Decisiones del mantenedor: distancias de 300, 500, 800, 1.000 y 1.200 m, a partir de la ciudad de 15 minutos; se dibujan las calles alcanzadas, no una superficie; los elementos sin distancia calculable van aparte; las capas mixtas quedan para la unidad 3; 3 recorridos de referencia más y límites de rendimiento en móvil.
- Hallazgos sobre los datos publicados: los 18 puntos de «Bus» rotulan tramos de carril y no son paradas; a más de 50 m de la red están 125 de 442 edificios de Las Quemadas, 38 de 252 instalaciones deportivas y 4 de 70 colegios municipales.
- Evidencia: `./init.sh`, pre-commit y CI en verde. Las mediciones se hicieron con un script temporal, no versionado.
- Limitación: las distancias de la Agenda Urbana Española proceden de una fuente secundaria; no se ha consultado el documento original.
- Siguiente tarea: revalidar `separacion-tres-aplicaciones` (H1 a H5) con `feature-validator` en una sesión distinta. El ADR 0012 quedó aceptado el mismo día.

### Sesión 118

- Fecha: 2026-12-30
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Opus 5.6 (`claude-opus-5-6`), implementación sin delegar.
- Objetivo: corregir los hallazgos H1 a H5 de la validación de `separacion-tres-aplicaciones` (Issue #214), en la rama `fix/214-hallazgos-validacion`. Integrada en `master` mediante la PR #272 (merge `69d88cb`, 2026-12-30).
- Resultado:
  - H1: al elegir una herramienta, pulsar Escape o cerrar, cancelar, limpiar o terminar, el foco vuelve al botón del menú (`src/viewer-focus.ts`). Intro termina la medida sin reabrir el menú.
  - H2: 44 × 44 px en zoom, brújula, atribución, buscador, catálogo, «Filtros» y leyenda. Las temáticas se apilan por debajo de 420 px y el campo de búsqueda ocupa su propia fila hasta 480 px. Capas cargadas, popups y tabla de atributos llegan a 44 px con pantalla táctil o hasta 768 px.
  - H3: la respuesta de error del IGN se reconoce por su origen y no queda como rechazo sin capturar.
  - H4: el fallo de carga del LOD1 y la búsqueda fuera de cobertura se muestran en `#viewer-notice`; el segundo desaparece con la siguiente búsqueda.
  - H5: textos actualizados en la ficha del Gemelo urbano, `CONTEXT.md`, la especificación y las cuestiones abiertas del ADR 0012, que sigue propuesto.
- Decisión tomada sin consultar: los 44 px se aplican también a MapLibre y a la atribución, porque el escenario 10 no contempla excepciones. Con ratón y más de 768 px se mantiene la densidad de las capas cargadas, los popups y la tabla.
- Evidencia: `./init.sh` en verde antes de los cambios; después, lint, formato, tipos, build, 598 tests Vitest y 361 pytest en verde. Chrome sin interfaz a 320, 375, 768 y 1280 px en las tres aplicaciones: sin desbordamiento, sin controles menores de 44 px hasta 768 px, foco correcto y sin rechazos sin capturar con PNOA caído o con 503.
- Limitación: sin lector de pantalla real, Firefox, Safari ni móvil real. Los enlaces de texto de la atribución quedan por debajo de 44 px. No se han tratado los hallazgos menores de la sesión 117.
- Siguiente tarea: revalidar H1 a H5 con `feature-validator` en una sesión distinta.

### Sesión 117

- Fecha: 2026-12-30
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Opus 5.6 (`claude-opus-5-6`), validación independiente con `feature-validator`, sin delegación y sin cambios de código.
- Objetivo: validar `separacion-tres-aplicaciones` (Issue #214, L2, ADR 0012) sobre `master` (`b249714`), con las tres unidades integradas.
- Veredicto: `revise`. Se cumplen la separación por módulos, las redirecciones, la cobertura PNOA (coincide con el `tileset.json` del IGN) y la ausencia de recursos 3D en el Explorador. No se cumplen por completo los escenarios 7 y 10.
- Hallazgos:
  - H1 (alta, escenario 10): al activar una herramienta de Mediciones o Consulta con el teclado, el foco cae en `BODY` y Escape no lo devuelve; ocurre en las tres aplicaciones.
  - H2 (alta, escenario 10): controles de menos de 44 × 44 px (zoom y brújula 29 × 29, atribución 24 × 24, botones del buscador 40 × 40, «Cargar capa» 94 × 32, «Filtros» y leyenda) y, a 320 px, textos de temática solapados en el Gemelo urbano.
  - H3 (media, escenario 7): con una respuesta 503 del IGN se muestra el aviso, pero queda un rechazo sin capturar en la consola; el filtro de `src/viewer.ts` solo acepta `TypeError`.
  - H4 (media, escenarios 3 y 6): el fallo de carga del LOD1 y la búsqueda fuera de cobertura solo se anuncian en `#viewer-status`, que está oculto visualmente.
  - H5 (media): textos desfasados en la ficha del Gemelo urbano (`src/viewer-apps.ts`), `CONTEXT.md` («visor único»), la cabecera de la especificación y las cuestiones abiertas del ADR 0012.
  - Menores, no bloquean: Escape no cierra el panel Edificios sin selección, controles de MapLibre en inglés y aplicaciones sin `h1`.
- Evidencia: `./init.sh` completo en verde (580 tests Vitest, 9 Node y 361 pytest); Chrome sin interfaz sobre el build a 320, 375, 768 y 1280 px, sin desbordamiento horizontal. Orden del catálogo comprobado con carga anterior y posterior al LOD1, al alternar 2D/3D, reordenar y ocultar, con popups y selección de edificios.
- Limitación: sin lector de pantalla real (solo nombres accesibles y regiones de estado), Firefox, Safari ni móvil real. En Windows, Vitest falla al cargar todos los archivos si el directorio de trabajo usa la unidad en minúscula (`d:`); con `D:` pasa.
- Dependencias en `passing`: no impiden por sí solas aceptar la feature. `visor-unico-capacidades` describe un comportamiento sustituido por el ADR 0012 y requiere que el mantenedor decida cómo cerrarla; `visor-capas-catalogo` es L1; `lod1-ambitos-fase1` bloquea además #263.
- Siguiente tarea: corregir H1 a H5 en una rama propia, sin tocar cálculos, CRS, datos LOD1 ni el alcance de #263, #211 y #234, y revalidar esos puntos.

### Sesión 116

- Fecha: 2026-12-30
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Opus 5.6 (`claude-opus-5-6`), coordinador de la factoría. Especificación: subagente `opus`, effort `high`. Implementación: subagente `sonnet`, effort `medium`. Validación independiente: subagente `opus`, effort `high`.
- Objetivo: Issue #244 (L1, `docs/specs/cabecera-menu-movil.md`, rama `feat/244-cabecera-movil`), acortar la cabecera compartida en móvil. `accepted`, integrada en `master` mediante la PR #266 (merge `0fab5aa`, 2026-12-30).
- Resultado: hasta 700 px la cabecera ocupa una fila de 61 px (antes 135 px a 390 px y 183 px a 320 px) con la marca y un botón «Menú» que despliega las siete entradas, con las tres aplicaciones bajo el rótulo «Aplicaciones»; desde 701 px no cambia. El Cuaderno serializa la misma función del menú. `./init.sh` en verde ejecutado por el coordinador y validación independiente `accept`, sin vueltas de corrección.
- Decisiones tomadas sin consultar: PA-1 a PA-6 de la especificación (botón «Menú» y «Aplicaciones» como rótulo del grupo; corte en 700 px; siete enlaces a la vista sin JavaScript; el menú empuja el contenido; foco tras Escape; «Proyecto» se conserva).
- Limitación: medidas y eventos emulados en Chrome headless; sin verificar en móvil real, lector de pantalla, Firefox y Safari. El mantenedor hizo la comprobación manual descrita en la PR el 2026-12-30, sin incidencias. Ningún test avisa si una página deja de llamar a `activarMenuCabecera`. En local, el Cuaderno solo se ve con estilos si se genera con `SITE_URL` (anterior a este cambio).
- Siguiente tarea: ninguna para esta feature.

### Sesión 115

- Fecha: 2026-12-30
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`), coordinador de la factoría. Especificación: subagente `opus`, effort `high`. Implementación: subagente `sonnet`, effort `medium`. Validación independiente: subagente `opus`, effort `high`.
- Objetivo: Issue #259 (L1), rediseñar el capítulo 06 «Principios» de la portada. Pendiente de integración.
- Resultado: etiqueta «06 — PRINCIPIOS», titular «Datos abiertos, conocimiento compartido.», dos párrafos de introducción, cuatro principios 01–04 con icono SVG en línea (dos columnas desde 701 px, una por debajo), bloque de cierre sobre los límites de la información y sin el gráfico de #253. `./init.sh` en verde ejecutado por el coordinador (580 tests) y validación independiente `accept`, sin vueltas de corrección; un fallo propio del implementador (corte de columnas en 900 px en lugar de 700 px) lo detectó su medición y se corrigió.
- Decisiones tomadas sin consultar: PA-1 a PA-6 de la especificación (etiqueta numerada solo en el capítulo 06, con la excepción registrada en `DESIGN.md`; mayúsculas por CSS; fondo verde profundo; dos columnas desde 701 px; coincidencias temáticas con otros capítulos aceptadas).
- Enmiendas del mantenedor posteriores a la validación independiente (2026-12-30): se elimina la etiqueta numerada (el antetítulo queda «Principios», sin la excepción en `DESIGN.md`) y se retira la repetición de «limitaciones» (principio 04 sin «Identificamos las limitaciones de los datos» y la introducción con «los límites de los datos»). Cubiertas por tests y `./init.sh` en verde, pero no por la validación independiente.
- Limitación: pendiente la revisión visual del mantenedor, que el Issue exige antes de dar el cambio por finalizado; sin lector de pantalla real, móvil real, Firefox ni Safari. Hallazgo previo no resuelto: a 320 y 700 px el índice de capítulos no marca «Principios» al llegar por clic o por ancla (umbral de 76 px de `src/chapter-index.ts` igual al `scroll-margin-top`); ocurre igual en `master` y en otros capítulos. Seguimiento sugerido (sin Issue): L0 propio para el índice.

### Sesión 114

- Fecha: 2026-12-29
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`), coordinador de la factoría. Especificación: subagente `opus`, effort `high`. Implementación: subagente `sonnet`, effort `medium`. Validación independiente: subagente `opus`, effort `high`.
- Objetivo: Issue #253 (L1), simplificar la portada: estados, buscador, pendientes, términos técnicos, capítulo 06 y pie. Pendiente de integración.
- Resultado: sin leyenda ni distintivos de estado en el capítulo 02; sin la tarjeta del buscador ni el subcapítulo «Estado del proyecto»; cuatro paréntesis explicativos en el texto; capítulo 06 con un gráfico SVG accesible (texto de 675 a 310 caracteres); pie sin «Visión» ni «Repositorio» en «Proyecto». Rama actualizada con `master` (conflicto en `feature_list.json` resuelto conservando ambas entradas). Validación independiente `accept`, sin vueltas de corrección.
- Decisiones tomadas sin consultar: PA-1 a PA-6 de la especificación (sin sustituto para «Áreas demostrativas», descripciones de ámbito sin tocar, CRS y CartoCiudad dejan de aparecer, tipo `Estado` con tres valores, gráfico con criterios alrededor del dato, título del capítulo 06 mantenido).
- Limitación: sin distintivo, «Analizar» (planificado) no indica que no está disponible; se pierde la lista pública de lo pendiente, como pidió el mantenedor. Medidas en Chrome headless de escritorio; sin lector de pantalla real, móvil real, Firefox ni Safari. La rama `feat/243-jerga-glosario` (PR #251 cerrada) se conserva hasta integrar esta.

### Sesión 113

- Fecha: 2026-12-29
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`), coordinador de la factoría. Especificación: subagente `opus`, effort `high`. Implementación: subagente `sonnet`, effort `medium`. Validación independiente: subagente `opus`, effort `high`.
- Objetivo: Issue #242 (L1), accesos rápidos en el hero y resumen de IA y Cuaderno en la portada. Pendiente de integración.
- Resultado: hero con tres accesos (Explorador, Gemelo urbano, Cuaderno) más «Cómo se organiza»; capítulos 03 y 05 reducidos a un párrafo y un enlace; detalle de IA en el nuevo apartado `#lineas-ia` de «Cómo se construye»; «Cuaderno» aparece 4 veces en `<main>`. `./init.sh` en verde ejecutado por el coordinador (485 tests) y validación independiente `accept`, sin vueltas de corrección.
- Decisiones tomadas sin consultar: PA-1 a PA-6 de la especificación (Explorador sustituye a «Explorar Córdoba», recuento de «Cuaderno» sobre `<main>`, `#lineas-ia` como primer apartado, tarjeta «Sección editorial», sin Vista aérea 3D en el hero); se revierte la decisión de #113 que prohibía las líneas de IA en «Cómo se construye».
- Limitación: anchuras y teclado del hero medidos en Chrome headless de escritorio; no en móvil real, Firefox, Safari ni con lector de pantalla. Hallazgos bajos del validador sin resolver: el índice de «Cómo se construye» no llama a `initChapterIndex` (franja blanca sobre el burdeos), los tests del traslado usan fragmentos y no párrafos completos, y hay un hueco sobre el `h2` de los capítulos 03 y 05 a 1280 px.

### Sesión 112

- Fecha: 2026-12-29
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`), coordinador de la factoría. Especificación: subagente `opus`, effort `high`. Implementación: subagente `sonnet`, effort `medium`. Validación independiente: subagente `opus`, effort `high`.
- Objetivo: Issue #241 (L1), tarjeta «Catálogo de datos» en «Lo que ya puedes hacer» de la portada. Pendiente de integración.
- Resultado: tarjeta con estado tomado de `ESTADO_ELEMENTOS.catalogo` («Disponible»), enlace a `catalogo.html`, sin cifras; rejilla de tres columnas por encima de 900 px. `./init.sh` en verde ejecutado por el coordinador (480 tests en 34 ficheros) y validación independiente `accept`, sin vueltas de corrección.
- Decisiones tomadas sin consultar: estado «Disponible» (PA-1), tarjeta la última (PA-2) y rejilla de tres columnas (PA-3).
- Limitación: anchuras medidas en Chrome headless de escritorio; no en móvil real, Firefox, Safari ni con lector de pantalla. Previo y fuera de alcance: `catalogo-listado`, `catalogo-descarga` y `catalogo-metadatos` siguen `not_started` en `feature_list.json` aunque el catálogo funciona.

### Sesión 111

- Fecha: 2026-12-29
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`), coordinador de la factoría. Implementación: subagente `sonnet`, effort `medium`. Sin especificación ni validación independiente (L0).
- Objetivo: Issue #240 (L0), arreglos rápidos de la portada: contraste, separación y coherencia documental. Pendiente de integración.
- Resultado: contraste corregido con tokens existentes (eyebrow de IA 1,79 → 7,40:1; «Ver IA en Qurtuba» 4,49 → 9,32:1; nota de IA 4,36 → 8,08:1, calculados con la fórmula WCAG); margen de `.apps-intro` restituido (lo anulaba `.section-intro`); `README.md` sin «Visor único» ni «en preparación» (test `src/readme.test.ts`); dos specs actualizadas. `./init.sh` en verde ejecutado por el coordinador.
- Limitación: contraste y separación no medidos en navegador; los ratios son calculados y la separación se razona sobre la cascada CSS.

### Sesión 110

- Fecha: 2026-12-28
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`), coordinador de la factoría. Especificación: subagente `opus`, effort `high`. Implementación: subagente `sonnet`, effort `medium`. Validación independiente: subagente nuevo `opus`, effort `high`.
- Objetivo: Issue #235 (L1), coherencia de la portada con el estado actual del proyecto, ejecutado con `/factoria` tras la aprobación del alcance por el mantenedor.
- Resultado: especificación, implementación, gates (`./init.sh` en verde ejecutado por el coordinador, 477 tests en 33 ficheros) y validación `accept`, sin vueltas de corrección. Rama actualizada con `master` (merge; conflicto en `feature_list.json` resuelto conservando ambas entradas). Pendiente de integración y de revisión del mantenedor.
- Decisiones tomadas sin consultar: estados de Laboratorio, Buscador, Analizar, Observatorio e IoT (PA-1 de la especificación); regla de 1100 px de la cabecera limitada a `.site-header:has(.site-nav)` para no alterar `ficha.html`.
- Limitación: las anchuras y los enlaces se comprobaron en Chrome headless de escritorio por el implementador y el validador, no en móvil real ni con lector de pantalla; de la Vista aérea 3D solo se vio el arranque («Cargando teselas»).
- Seguimiento sugerido (sin Issue): separación visual entre la introducción y la primera tarjeta de «Cada aplicación, para una tarea»; el `README.md` sigue hablando de «Visor único 2D/3D» y de catálogo e IA «en preparación».

### Sesión 109

- Fecha: 2026-12-28
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.6 (`claude-sonnet-5-6`), coordinador; revisión del borrador por un subagente sin contexto.
- Objetivo: modo autónomo para Issues L0/L1 (Issue #231), propuesto como L2 por cambiar permisos y aprobaciones de agentes.
- Resultado: PR #232 integrada (merge `07288a5`); 14 hallazgos de la revisión corregidos antes del merge.
- Configuración del repositorio, por petición del mantenedor: ruleset `proteger-master` y etiqueta `status: approved-for-implementation`.
- Limitación: las correcciones no se volvieron a revisar de forma independiente antes del merge y las skills siguen sin probar.

### Sesión 108

- Fecha: 2026-12-28
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`), effort high, implementación directa del coordinador; sin delegación.
- Objetivo: unidad 3 de `separacion-tres-aplicaciones` (Issue #214, L2, ADR 0012): Vista aérea 3D y retirada de PNOA 3D del Explorador.
- Rama: `feat/vista-aerea-3d`, desde `master` tras integrar la PR #221 (unidad 2).
- Implementado: `vista-aerea-3d.html` y `vista-aerea-main.ts`; el visor gatea buscador, mapas base, catálogo y mediciones por módulo; fondo neutro y `maxBounds` con la cobertura PNOA de Córdoba (zoom 12–19); buscador limitado a la cobertura (anuncio en la región de estado y punto más cercano, sin marcador); menú «Consulta» con la «Z devuelta por PNOA 3D»; estado de error del servicio con enlace a la ficha (petición al `tileset.json`, errores de tesela y rechazo de red de deck.gl); fichas del Explorador (solo 2D) y de la Vista aérea 3D; portada y pie con las tres aplicaciones; redirección de `visor.html?capa=pnoa-3d` y `?view=3d` a la Vista aérea 3D. Se retiran `COMPOSICION_COMPLETA`, `EXPLORADOR_TRANSITORIO`, el menú Capas y la exclusión PNOA/LOD1 del shell.
- Evidencia: `./init.sh` en verde antes de tocar código; `npm run check` (415 tests) y `npm run build` en verde; comprobación en navegador a 1280 y 375 px (Vista aérea 3D: malla cargada, 0 errores de consola, sin desbordamiento; Explorador solo 2D; redirección de `?view=3d`; estado de error con el servicio del IGN bloqueado).
- Cambios de verificación: los tests que cubrían el menú Capas (visibilidad de PNOA en 2D, exclusión, sincronización de controles) se eliminan porque la función se retira por decisión del mantenedor; el resto de tests del visor, buscador, LOD1 y catálogo pasan con la misma aserción y solo cambian en que declaran la aplicación con la que se compone el visor. `vista-aerea-3d.html` se añade a `format:check`.
- Ajustes pedidos por el mantenedor tras la revisión local: Mediciones con el resultado primero y un dato por línea, iconos en las acciones, menú Mediciones visible en el Gemelo en 3D con aviso, y coordenadas y vértices también en ETRS89 / UTM 30N (EPSG:25830) con la proyección existente, comprobadas contra un punto de referencia (cambio pequeño autorizado dentro de esta PR; no altera cálculos).
- Estado: `separacion-tres-aplicaciones` sigue en `in_progress`. La PR #224 (merge `b00274f`) integró esta unidad; los pendientes están en «Estado verificable actual».
- Pendiente: comprobación a 320 y 768 px, teclado y lector de pantalla, clic en un edificio y dibujo de una medición, orden del catálogo con LOD1 en 3D (riesgo del escenario 4), `./init.sh` final, validación independiente L2 (`feature-validator`) en una sesión distinta, y cierre de `visor-unico-capacidades` (sigue `passing` sin validación independiente). Tras la integración de la PR, registrar la implantación en este archivo.
- Riesgos abiertos: la cobertura PNOA procede de un servicio externo y puede cambiar (revisar `COBERTURA_PNOA_CORDOBA`); el menú «Consulta» contiene una única herramienta también llamada «Consulta».

### Sesión 109

- Fecha: 2026-12-28
- Proveedor de IA: Anthropic (Claude Code).
- Proveedor de IA: Anthropic (Claude Code), Claude Sonnet 5.6 (`claude-sonnet-5-6`), sin delegación.
- Rama: `fix/catalogo-busqueda-relevancia`, desde `master`.
- Implementado: `filtrarDatasets` antepone los conjuntos que coinciden en el título o en el nombre de un recurso; no cambian los resultados ni los contadores.
- Evidencia: `npm run check` (397 tests Vitest y 9 tests Node) y `npm run build` en verde. `./init.sh` no ejecutado; sin prueba en navegador.

### Sesión 107

- Fecha: 2026-12-28
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`), effort high, implementación directa del coordinador; sin delegación.
- Objetivo: unidad 2 de `separacion-tres-aplicaciones` (Issue #214, L2, ADR 0012): Gemelo urbano y Explorador.
- Rama: `feat/gemelo-explorador`, desde `master` tras integrar la PR #215 (merge `f5011cb`).
- Implementado: `renderViewer` y `renderViewerLayout` parametrizados por composición (`ComposicionVisor`); `gemelo.html` y `gemelo-main.ts`; `visor.html` como Explorador (transitorio, con 3D y PNOA) y redirección de los enlaces antiguos con LOD1; estado, URL canónica y ficha por aplicación en `viewer-apps.ts`; `ficha.ts` por aplicación con alias de los identificadores antiguos; portada y pie con las dos aplicaciones; `gemelo.html` en el build y en `format:check`.
- Evidencia: `./init.sh` en verde antes de tocar código; `npm run check` (410 tests) y `npm run build` en verde; comprobación en navegador a 1280 y 375 px (detalle en `feature_list.json`). Los tests previos del visor, buscador y LOD1 pasan sin modificar; solo se adaptaron los de portada, fichas y URL de capacidades.
- Cambios de verificación: se añade `gemelo.html` a `format:check` (ampliación, no relajación).
- Estado: `separacion-tres-aplicaciones` sigue en `in_progress`; falta la unidad 3 (Vista aérea 3D), que retira de `visor.html` las teselas PNOA y el selector 2D/3D.
- Riesgos abiertos: `COMPOSICION_COMPLETA` y `EXPLORADOR_TRANSITORIO` son transitorios y se retiran en la unidad 3; orden de dibujado del catálogo con LOD1 en 3D sin probar a fondo (las capas del catálogo no se activaron en la comprobación de navegador); sin probar teclado, lector de pantalla, clic sobre un edificio ni dibujo de una medición; el WMS PNOA del IGN falla de forma intermitente.
- Árbol de trabajo: había cambios ajenos sin commit en `src/catalogo-data.ts` y `src/catalogo.test.ts` (orden de búsqueda del catálogo); no se tocaron ni se incluyen en esta unidad.
- Revisión independiente local (cavecrew-reviewer) de `15dc5cc`: Explorador transitorio frente a la especificación (decisión del mantenedor: se mantiene y se enmienda la especificación); ficha del Explorador contradictoria (corregida: usa la composición publicada); Gemelo ignoraba en silencio `capa` y `app` ajenos (ahora avisa); mensaje engañoso al fallar la vista 3D (corregido).
- Decisión del mantenedor: se elimina el menú Capas del Gemelo urbano (LOD1 siempre activo); el Explorador lo conserva solo mientras mantenga PNOA. Especificación y ADR 0012 enmendados; `npm run check` (412 tests) en verde.
- Siguiente tarea: unidad 3 (Vista aérea 3D): `vista-aerea-3d.html`, cobertura con `maxBounds`, buscador limitado, fondo neutro, consulta renombrada, estado de error del servicio y ficha.

### Sesión 106

- Fecha: 2026-12-28
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`), effort high, implementación directa del coordinador; sin delegación.
- Objetivo: unidad 1 de `separacion-tres-aplicaciones` (Issue #214, L2, ADR 0012): extraer el núcleo del visor y crear el registro de aplicaciones, sin cambio visible.
- Rama: `feat/separacion-nucleo`, desde `docs/separacion-tres-apps` (PR de especificación #215, aún sin integrar).
- Implementado: `viewer-chrome.ts`, `viewer-lod1-chrome.ts` y `viewer-camera.ts` extraídos de `viewer.ts` y reexportados; `viewer-apps.ts` con Explorador, Gemelo urbano y Vista aérea 3D, cobertura PNOA de Córdoba (envolvente `[-4,867; 37,8289; -4,7149; 37,943]` del bloque `AND_2025_14021_COR`, verificada el 2026-12-28) y validación de composición.
- Evidencia: `./init.sh` en verde antes de tocar código; `npm run check` (396 tests Vitest, de ellos 10 nuevos; los 386 previos sin modificar) y `npm run build` en verde tras los cambios.
- Entorno: `npm ci` falló una vez porque un servidor de Vite del mantenedor mantenía abierto un binario de rolldown; se cerraron por indicación expresa los procesos 17112 y 2748 y se reinstaló.
- Estado: `separacion-tres-aplicaciones` en `in_progress`; unidades 2 y 3 sin empezar. `viewer.ts` aún contiene `renderViewer` (~1.120 líneas) que se reparte entre aplicaciones en las unidades siguientes.
- Riesgos abiertos: sin verificar en navegador (la extracción mueve plantillas y comportamiento sin cambios, cubierta por los tests); orden de dibujado del catálogo con LOD1 en 3D sin probar; la PR #215 de especificación debe integrarse antes de esta.
- Siguiente tarea: unidad 2 (Gemelo urbano y Explorador): crear `gemelo.html`, dejar `visor.html` como Explorador 2D, redirecciones y fichas.

### Sesión 105

- Fecha: 2026-12-28
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`), implementación directa del coordinador; validaciones con agentes nuevos de solo lectura.
- Objetivo: registrar la integración de la fase 1 de ámbitos del LOD1 (`lod1-ambitos-fase1`, Issue #209).
- Integración: PR #210 (merge `b8419f7`, 2026-12-27) y PR #212 (merge `554e0a0`, 2026-12-28). La #210 se integró antes de terminar la revisión visual del mantenedor, por lo que los cambios posteriores (licencia, interacción del visor, ficha, panel compacto, catálogo y paneles) se entregaron en la #212 con las mismas condiciones de CI y validación acotada.
- Evidencia: `npm run check` en verde (386 tests Vitest y 9 Node), CI `quality` en verde, pytest 317; validaciones acotadas `accept` de la evidencia de licencia, de la ficha y la temática, y del panel compacto, el catálogo y los botones de cierre. Sin validación independiente: la leyenda «Ver leyenda» y los commits documentales finales.
- Estado: `lod1-ambitos-fase1` permanece en `passing`; la aceptación es decisión del mantenedor. El Issue #209 sigue abierto y la rama `feat/lod1-ambitos-fase1` ya no hace falta.
- Riesgos abiertos: condición de transformación de la licencia del Catastro sin confirmar; sin verificar en navegador a 375 px, con teclado ni lector de pantalla (recorte de tooltips de ayuda, foco con Escape y ×, `<details>` en móvil, conservación de la vista 3D con `fitBounds`); sin aviso cuando una capa del catálogo queda fuera del encuadre; doble scroll con Catálogo y Edificios abiertos.
- Siguiente tarea: especificación L1 del Issue #211 (panel de edificios y resumen en pantallas pequeñas) y revisión del mantenedor; después, la fase 2 (capa completa del municipio) con ADR.

### Sesión 104

- Fecha: 2026-12-27
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`), implementación directa del coordinador (el modelo recomendado coincide con el de la sesión; sin delegación).
- Objetivo: fase 1 de ámbitos del LOD1 (`lod1-ambitos-fase1`, Issue #209, L2): Santa Cruz (núcleo secundario) y Pol. Ind. Las Quemadas (polígono industrial).
- Rama: `feat/lod1-ambitos-fase1`, desde `master` tras integrar la spec (PR #208).
- Implementado: fronteras DERA versionadas; pipeline con `--feature`, `--issue` y `--license-status`; `santa-cruz.geojson` (386 edificios) y `las-quemadas.geojson` (442) con sus manifiestos; registro `ambitos.json`; carga combinada de 2.198 edificios, fila «Ámbito» en la ficha, selector «Centrar en el ámbito» y degradación; script de referencia `ambitos_reference.py`.
- Evidencia: referencia independiente con 0 diferencias; `noroeste.geojson` regenerado con sha256 idéntico; ruff, mypy, pytest (314), `npm run check` (380 tests Vitest) y `npm run build` en verde; ver `feature_list.json`.
- Validación independiente (`feature-validator`, agente nuevo): `revise` sin bloqueantes; corregidos los textos con cifras de Noroeste o «piloto», `bearing`, la atribución de ámbito, y añadidos el test del script de referencia (fixture sintético) y el de persistencia de `ambito`; pytest 317 y Vitest 382 en verde.
- Licencias: evidencia oficial registrada (2026-12-27) en el bloque `license` de los tres manifiestos y en la atribución del mapa: Catastro INSPIRE v1.0 (licencia propia, no CC BY; sin fórmula de atribución; solo información transformada; sin fehaciencia) y CNIG (CC-BY 4.0; «Obra derivada de MDT02-cob2 2015-2021 CC-BY 4.0 scne.es»). Pendiente: confirmación del mantenedor sobre la condición de transformación del Catastro.
- Riesgos: sin verificar en navegador (375 y 1280 px, teclado) ni medido el rendimiento de carga. Deuda: reintento de un ámbito fallido, anuncio accesible del aviso, definición de «ámbito» en `CONTEXT.md`.
- Revalidación acotada con `feature-validator` (agente nuevo): `accept` sin bloqueantes; observaciones menores corregidas.
- Revisión visual del mantenedor: dos fallos de interacción corregidos. `.viewer-tools`, `.viewer-tool-dock` y `.viewer-tool-stack` capturaban el puntero en la zona vacía bajo la barra (ahora `pointer-events: none` con `auto` en barra y paneles; confirmado en navegador), y se evitó que la selección de texto del panel LOD1 bloquee el mapa (`user-select`). Revalidación acotada de esos commits y de la evidencia de licencia: `accept`; observación del popup del catálogo (texto no seleccionable) corregida.
- Ficha del edificio reordenada por petición del mantenedor: cinco secciones con título (Identificación, Localización, Uso y construcción, Volumen, Fuente y comprobación); la dirección entra en Identificación y barrio, distrito, código postal y sección censal en Localización tras la carga diferida; la ficha sube sobre la temática y la leyenda. Sin cambios de datos. También: botones de temática «Uso / Residenciales / Construcción» (nombre completo en `aria-label`), leyenda sin número de clases ni método, y columna de paneles ajustada a su ancho (su scroll queda junto a los paneles y recibe el puntero). Revalidación acotada con `feature-validator` (agente nuevo, solo lectura): `accept`, sin bloqueantes; menores de documentación y CSS huérfano corregidos. Sin verificar en navegador: anchos reales de texto de los botones, scroll de la columna y teclado.
- Panel de edificios más compacto por petición del mantenedor: «Centrar en el ámbito» pasa a botón de icono en la misma fila que el selector y se retira «Limpiar selección»; se deselecciona con clic en otro edificio o en un espacio sin edificio, con `Escape` en el panel o al cerrar el panel (cambia lo que decía la spec del piloto sobre plegar sin borrar la selección). Sin revalidación independiente de este cambio.
- Capas del catálogo: cargar una capa desde el panel ya no mueve la cámara (se conservan el encuadre y la vista 2D/3D); el botón «Centrar» de una capa y la carga por URL conservan la inclinación y el giro actuales, porque `fitBounds` de MapLibre 5 los reinicia.
- Botón «Cerrar» (icono ×) en los paneles que no lo tenían: mapa base, catálogo, capas cargadas, menús de Mediciones y Capas, y consulta PNOA 3D (módulo `src/panel-close.ts`). El panel de medición 2D no lo lleva: su visibilidad depende de las medidas dibujadas y cerrarlo equivaldría a borrarlas.
- Revalidación acotada final con `feature-validator` (agente nuevo, solo lectura) de los commits posteriores a `6f96999` (panel compacto sin «Limpiar selección», leyenda plegable, botones de centrar y cerrar, catálogo sin mover la cámara, × en paneles): `accept`, sin bloqueantes; menores de documentación corregidos. Sin verificar en navegador: recorte de tooltips de ayuda a 375 px, foco con Escape y ×, `<details>` en móvil y que `fitBounds` conserve realmente la vista 3D.
- Siguiente tarea: confirmación del mantenedor sobre la condición de transformación del Catastro y revisión en navegador a 375 px y con teclado; después, la fase 2 (capa completa) con ADR.

### Sesión 103

- Fecha: 2026-12-27
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`).
- Objetivo: registrar la integración y la aceptación de `lod1-fecha-construccion` (Issue #205, L2).
- Integración: PR #206 integrada en `master` (merge `0ffd840`, 2026-12-27) con la especificación y la implementación; Issue #205 cerrado. Validación independiente con `feature-validator` (agente nuevo, solo lectura): accept. Feature en `accepted` por decisión del mantenedor tras su revisión.
- Riesgos abiertos: sin contraste con la Sede Electrónica del Catastro; sin verificar en navegador real a 375 px ni con lector de pantalla; causa de la omisión de `beginning` en `Building_INSPIRE.gpkg` sin verificar; semántica de `end` no verificada y no usada; años anteriores a 1800 del municipio (1199, 1328, 1500) se conservarían por tener 4 dígitos.
- Siguiente tarea: seleccionar la siguiente feature pendiente cuyas dependencias estén `accepted`.

### Sesión 102

- Fecha: 2026-12-27
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`), implementación delegada.
- Objetivo: implementar `lod1-fecha-construccion` (Issue #205, L2, `docs/specs/lod1-fecha-construccion.md`, spec aprobada por el mantenedor), en la misma PR que la documentación. Estado `passing`; pendiente de integración y de validación independiente con `feature-validator` en sesión distinta.
- Rama: `docs/lod1-fecha-construccion`.
- Implementado (pipeline 0.4.0): `--buildings-gml` (por defecto `qurtuba-data/14900/A.ES.SDGC.BU.14900.building.gml`); `read_construction_years` lee `localId` y `beginning` de la capa `Building` con pyogrio (sin geometría; error claro si el GML no existe, no se lee, no declara `beginning` o no está en EPSG:25830) y `resolve_construction_years` los une por `localId`; `construction_year_outcome` acepta solo año de 4 dígitos entre 1000 y el año de la ejecución. Nulos con motivo (`no_match`, `ambiguous` por `localId` repetido, `malformed`, `out_of_range`) contados en el manifiesto junto con el `sha256` del GML y la nota de precisión de año. Umbral de fallo `MAX_UNMATCHED_FRACTION` = 1 % de los edificios candidatos sin correspondencia (con test). `edit_date` y `beginLifespanVersion` salen del GeoJSON y de las columnas obligatorias.
- Implementado (visor): `construction_year` (entero o `null`, validado en la carga) sustituye a `edit_date`; ficha «Fecha de construcción» (solo año o «Sin dato»); temática «Construcción» (modo `construction`) con leyenda «Fecha de construcción (7 clases por cuantiles)» y «Sin dato»; resumen con histograma por décadas, nota de que Catastro informa solo el año con el nº de edificios sin dato y tabla accesible por década; textos de la ficha de la capacidad.
- Datos regenerados con `qurtuba-build-lod1-pilot`: 1.370 edificios, 1.368 años válidos (1900–2026) y 2 nulos (`malformed`), 0 sin correspondencia; GeoJSON 1.614.445 bytes, regeneración determinista, resto de propiedades y geometrías idéntico al anterior; cortes de cuantiles 1957, 1969, 1973, 1994, 2001 y 2005.
- Evidencia: `ruff check`, `ruff format --check`, `mypy src`, `pytest` (312 tests), `npm run check` (361 tests Vitest y 9 Node) y `npm run build` en verde; `./init.sh` previo a los cambios en verde. Contraste de 20 edificios al azar con `beginning` del GML por regex independiente: 20 de 20 (y 0 discrepancias en los 1.370).
- Riesgos: sin contraste con la Sede Electrónica del Catastro (no consultable desde la sesión); sin verificar en navegador a 375 y 1280 px (ficha, botón «Construcción», leyenda e histograma por décadas); años antiguos (1199, 1328, 1500 en el municipio) se conservarían por ser de 4 dígitos; semántica de `end` no verificada y no usada; la causa de que `beginning` falte en `Building_INSPIRE.gpkg` no está verificada.
- Validación independiente (`feature-validator`, agente nuevo y solo lectura, 2026-12-27): **accept**, sin hallazgos bloqueantes. Reprodujo los gates (312 pytest, 361 tests Vitest, build), regeneró el piloto con GeoJSON idéntico bit a bit (`sha256` `b830cb26…aa30`) y contrastó los 1.370 edificios con el GML mediante un parser propio: 0 discrepancias. Observaciones menores: el color de cada barra de década usa el año central y es aproximado; el año no valida mes ni día; los `ambiguous` no cuentan para el umbral del 1 %. No verificado por el validador: Sede del Catastro, navegador y CI de GitHub.
- Siguiente tarea: revisión del mantenedor en la PR (navegador a 375 y 1280 px, teclado y lector de pantalla), contraste manual con la Sede del Catastro y decisión sobre `accepted`.

### Sesión 101

- Fecha: 2026-12-27
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`), implementación delegada con effort `medium`.
- Objetivo: implementar `lod1-ficha-simplificada` (Issue #201, L1, `docs/specs/lod1-ficha-simplificada.md`, spec aprobada por el mantenedor).
- Aceptación (2026-12-27): PR #203 integrada en `master` (`f81d47c`); el mantenedor confirma `accepted` tras revisar el servidor local (L1, sin validación independiente). Pendiente fuera de la unidad: verificar a 375 px y con lector de pantalla.
- Rama: `feat/lod1-ficha-simplificada`.
- Implementado: la ficha pierde «Cota base» y «Cota superior» (12 campos visibles; `base_z` y `top_z` intactos); el texto visible «Edificio … seleccionado.» se sustituye por una región `role="status"` visualmente oculta (`#lod1-selection-announcement`) y el mensaje de orientación (`#lod1-selection-status`, ya sin rol live) se oculta al seleccionar y reaparece al limpiar; se elimina `.lod1-note`; la advertencia pasa a una ayuda contextual en «Altura» (botón «?» con `aria-label` «Ayuda sobre la altura», `aria-expanded`, `aria-controls`, Escape que devuelve el foco) con el texto de `LOD1_HEIGHT_HELP`, compuesto a partir de `LOD1_DATUM_NOTE`. `update` solo reconstruye la dirección: la ayuda y el foco se conservan. Notas de vigencia en `lod1-noroeste-piloto.md` y `visor-unico-capacidades.md`.
- Ajustes del mantenedor (2026-12-27, tras revisar la PR #203): la ayuda de «Altura» pasa de botón «?» a tooltip sobre el propio rótulo (botón de texto, `aria-describedby`, `role="tooltip"`, hover/foco/toque/Escape) y se elimina la línea de fuentes de la ficha de dirección; la atribución de CDAU y DERA se conserva en el control de atribuciones del mapa.
- Ajuste del mantenedor (2026-12-27, PR #203): se retira «Ver los portales (N)» y su tabla de la ficha (el modelo `portales[]` y `src/lod1-enrichment.ts` no cambian) y se añade la fila «Información adicional» (`txt_app` de los portales, sin duplicados, tras la dirección y antes del barrio, solo si existe).
- Ajuste del mantenedor (2026-12-27, PR #203, terminología): «Uso prioritario» e «Inmuebles residenciales» pasan también a botones de temática, leyenda (`N inmuebles residenciales`) y panel de resumen; ids de datos y modos intactos. `npm run check` (355 tests) y build en verde. Riesgo nuevo: botones de temática más largos a 375 px, sin verificar.
- Ajuste del mantenedor (2026-12-27, PR #203, etiquetas): la ficha pasa a 11 campos con «Inmuebles» (antes «Unidades del edificio») antes de «Inmuebles residenciales» (antes «Viviendas»), «Uso prioritario» (antes «Uso») con tooltip «Uso prioritario según Catastro» (mismo patrón que «Altura») y sin «Calidad de altura» (`height_quality` intacto en los datos). Temáticas, leyenda, resumen y buscador conservan sus nombres.
- Evidencia: `npm run check` y `npm run build` en verde; ver `feature_list.json`. No se tocó Python ni `./init.sh`.
- Riesgos: sin verificar en navegador (ficha y ayuda a 375 y 1280 px, foco real, lector de pantalla); la advertencia del datum deja de ser permanente (asumido por el mantenedor).
- Siguiente tarea: revisión del mantenedor en la PR; después, aceptar la unidad.

### Sesión 100

- Fecha: 2026-12-27
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`).
- Objetivo: corregir los hallazgos del `feature-validator` (veredicto `revise`) sobre `enriquecimiento-lod1-portales` (Issue #193, L2).
- Rama: `fix/lod1-portales-atribucion`.
- Implementado: atribución de CDAU y DERA (leída del índice, formato de `atribucionesCatalogo`, sin duplicados) en la atribución del mapa y en una línea de fuente de la ficha, solo con el enriquecimiento `ready`; controlador a prueba de fallos en `onResult`/`onStateChange`; `update` solo reconstruye el bloque de dirección (foco preservado); recuento y `console.warn` de barrios descartados; trazabilidad de spec y `feature_list.json`. Sin cambios en la unión, los datos, el catálogo ni H4 (rendimiento/Worker).
- Evidencia: `npm run check` (346 tests Vitest en 26 ficheros) y `npm run build` en verde; ver `feature_list.json`. No se tocó Python.
- Riesgos: sin verificar en navegador (foco, línea de fuente y atribución a 375 y 1280 px); rendimiento real sin medir (H4 sin cambios).
- Siguiente tarea: revalidación acotada con `feature-validator` y revisión del mantenedor en navegador; después, aceptar la unidad.

### Sesión 099

- Fecha: 2026-12-26
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`), implementación delegada con effort `high`; el coordinador repitió los gates y contrastó la unión con un cruce propio en geopandas (0 diferencias en 1.370 edificios).
- Objetivo: implementar `enriquecimiento-lod1-portales` (Issue #193, L2, `docs/specs/enriquecimiento-lod1-portales.md`).
- Rama: `feat/lod1-portales`.
- Implementado: `src/lod1-enrichment.ts` (módulo puro: índice de portales por `refcatparc`, barrios con punto en polígono con huecos, `MultiPolygon` y prefiltro por bbox, agregación por edificio, `direccion_resumen` y formato de visualización); `src/viewer-lod1.ts` (resolución de fuentes por identificador desde `index.json`, carga diferida, controlador de estado, ficha «Dirección y ámbito» con `details` y tabla accesible); `src/viewer.ts` (la capa se dibuja sin esperar y el enriquecimiento llega después; aviso «Datos de dirección no disponibles» si falla); estilos mínimos en `src/style.css`; referencia independiente `data-pipeline/src/qurtuba_geohub_data/lod1/enrichment_reference.py` con fixture y resultado esperado en `data-pipeline/tests/fixtures/lod1-enrichment/`; notas de vigencia en `docs/specs/lod1-noroeste-piloto.md` y decisiones de implementación en la spec.
- Evidencia: ver `feature_list.json`. Unión en el piloto: 1.370 edificios, 1.336 con portal, 34 sin portal, 2.066 portales (0 sin barrio), 2 con barrio múltiple, 0 con más de un distrito; 0 diferencias frente a la referencia geopandas. Node v26 (proxy): `JSON.parse` de portalpk 122-124 ms, indexado 13,7 ms, unión 20,7 ms, heap +45 MB. Gates: `npm run check` (339 tests Vitest), `npm run build`, `ruff check`, `ruff format --check`, `mypy src` y `pytest` (300 tests) en verde.
- Riesgos: rendimiento y memoria no medidos en navegador ni en gama media (descarga de 31 MB sin comprimir en el servidor local; ≈ 1,3 MB con gzip en producción); el distrito DERA no es el municipal; `num_por_de` = 0 se interpreta como «sin número» (etiqueta «S/N» del CDAU); sin verificar la ficha en navegador a 375 y 1280 px, teclado ni lector de pantalla.
- Siguiente tarea: validación independiente L2 con `feature-validator` en otra sesión y revisión visual del mantenedor; después, aceptar la unidad.

### Sesión 098

- Fecha: 2026-12-26
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`), implementación delegada con effort `medium`; el coordinador revisa el resultado.
- Objetivo: implementar `alta-catalogo-cdau` (Issue #189, L1, `docs/specs/alta-catalogo-cdau.md`).
- Rama: `feat/cdau-catalogo-visor`.
- Implementado: módulo `territorial/cdau.py` y subcomando `publish-cdau` (reutiliza las funciones auxiliares de `publish.py` sin cambiarlas); lista curada `data-pipeline/sources/cdau/catalogo.json` con SHA-256 de `.shp` y `.dbf`; validaciones de CRS, recuentos, `ine_mun`, clave única, geometrías, licencia `verified` y SHA-256, con fallo sin escribir nada; fusión idempotente en `index.json` (reemplaza en su posición o añade al final); `scripts/catalogo-dera.mjs` conserva también `cdau-*`; icono `callejero`; 20 tests Python nuevos y tests Vitest actualizados (17 conjuntos de datos, 14 temáticas, 146 recursos).
- Evidencia: ver `feature_list.json` (recuentos, bytes y SHA-256 por capa, gates en verde).
- Riesgos: peso de portalpk (31,4 MB, excepción aceptada); rendimiento en el navegador sin medir; los GeoJSON no son aptos para mediciones (ETRS89 a WGS84 submétrico).
- Siguiente tarea: tras la revisión de la PR, `enriquecimiento-lod1-portales` (L2, por redactar).

### Sesión 097

- Fecha: 2026-12-26
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`).
- Trabajo: la PR #188 se integró (`c78a0bb`); el mantenedor revisó el visor y el catálogo en local y aprobó; `./init.sh` completo en verde en `master`; `alta-catalogo-visor-dera-tanda-2` pasa a `accepted` (L1, sin `feature-validator`) y se cierra el Issue #187.
- Pendiente: opcional, publicar las 8 capas restantes (`T02_08_Malla250m`, `T01_05_IntervaloAltimetrico`, `T08_09_TerrenosCinegeticos` y las 5 cuadrículas y mallas) con un Issue nuevo; sustitución no atómica de las salidas de la extracción (riesgo bajo).

### Sesión 096

- Fecha: 2026-12-26
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`), implementación delegada con effort `medium`; el coordinador revisa el resultado.
- Objetivo: implementar `alta-catalogo-visor-dera-tanda-2` (Issue #187, L1, `docs/specs/alta-catalogo-visor-dera-tanda-2.md`): segunda tanda de capas DERA en el catálogo y el visor.
- Rama: `docs/dera-tanda-2`.
- Decisiones del mantenedor (2026-12-26): alcance ampliado a 116 capas (las 100 aprobadas más las 14 `review_required` con entidades y `T06_01_UsoSuelo` y `T09_14_RedCarreteras`), aprobación explícita de las `review_required` en `catalogo.json` (`revision_mantenedor`) sin tocar el manifiesto, reparación con `make_valid` tras el redondeo con umbrales de seguridad (0,1 % de área, 1 m de longitud) y descarte documentado de entidades degeneradas, y descripciones generales de los conjuntos de datos.
- Implementado: `publish.py` acepta `review_required` solo con aprobación explícita y `general_terms_with_third_party_notice` solo con `source_note`; campo opcional `nota_origen` (6 capas con OSM) mostrado en la ficha; reparación y descarte por `dera_fid` con su registro en `transformaciones` y en la salida del subcomando; 5 conjuntos de datos y 4 temas nuevos con sus iconos; descripciones generales de los 12 conjuntos de datos.
- Datos publicados: 116 GeoJSON nuevos (14.995.954 bytes; 19.708.306 bytes en total con la primera tanda); 16 conjuntos de datos y 143 recursos en el índice; 11 geometrías reparadas (cambio máximo de área 0,019 %) y 2 líneas degeneradas descartadas (`T09_15_ViarioUrbano`, `dera_fid` 3287 y 13142). La mayor es `T06_01_UsoSuelo` (6,1 MB, 275.576 vértices).
- Verificación: `ruff check`, `ruff format --check`, `mypy src` y `pytest` (275 tests) en verde; `npm run check` (278 tests Vitest) y `npm run build` en verde. Comprobación independiente con script propio: recuentos, SHA-256, validez, contención, CRS, `nota_origen` y datasets municipales y primera tanda sin cambios.
- Pendiente: revisión del mantenedor en la PR (visor y ficha, en especial `T06_01_UsoSuelo`), `./init.sh` y paso a `accepted`.

### Sesión 095

- Fecha: 2026-12-26
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`).
- Trabajo: la PR #183 se integró (`9a0095f`); el mantenedor revisó el visor y el catálogo en local y aprobó; `./init.sh` completo en verde en `master`; `alta-catalogo-visor-dera` pasa a `accepted` (L1, sin `feature-validator`).
- Pendiente: tandas posteriores de DERA (resto de capas con salida, 14 `review_required` y las 2 pesadas) y sustitución no atómica de las salidas (riesgo bajo).

### Sesión 094

- Fecha: 2026-12-26
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`), implementación delegada con effort `medium` según la spec; el coordinador revisa el resultado.
- Objetivo: implementar `alta-catalogo-visor-dera` (unidad 2 de DERA, Issue #176, L1, `docs/specs/alta-catalogo-visor-dera.md`): publicar la primera tanda de 21 capas recortadas en el catálogo y el visor.
- Rama: `feat/dera-catalogo-visor`.
- Implementado: subcomando `publish` de `qurtuba-extract-territory` (`territorial/publish.py`) con lista curada `data-pipeline/sources/dera/catalogo.json`; reproyección EPSG:25830 a EPSG:4326 con pyproj, 6 decimales, orientación RFC 7946, salida determinista (entidades por `dera_fid`, claves ordenadas) y escritura atómica tras validar todo; validaciones de estado del informe, licencia, inclusión, CRS, recuentos, validez y contención (0,001 m en origen, territorio leído de `T13_01_TerminoMunicipal` en la salida de la extracción); fusión idempotente en `index.json` (7 datasets `dera-*`, 5 temas nuevos) conservando CRLF y los datasets municipales; `scripts/catalogo-datos.mjs` conserva `dera-*` (`scripts/catalogo-dera.mjs`, no se ejecutó); campo opcional `transformaciones`, iconos de 4 temas nuevos, ficha con transformaciones y nota de «derivados».
- Datos publicados: 21 GeoJSON en `public/data/catalogo/dera/` (4.712.352 bytes en total, la mayor es `t03-01-rio` con 1,3 MB).
- Verificación: `ruff check`, `ruff format --check`, `mypy src` y `pytest` (264 tests) en verde; `npm run check` (271 tests Vitest) y `npm run build` en verde. Comprobación independiente con un script propio: recuentos, validez, CRS (ida y vuelta, Hausdorff máximo 0,071 m), contención, atributos y SHA-256 correctos; datasets municipales y sus GeoJSON sin cambios.
- Pendiente: revisión manual del mantenedor en la PR (visor y ficha a 375 y 1280 px), `./init.sh`, aprobación de los temas nuevos (campo `inspire` propuesto) y paso a `accepted`.

### Sesión 093

- Fecha: 2026-12-26
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`).
- Trabajo: validación independiente de `extraccion-capas-dera-cordoba` con `feature-validator` en un subagente de la sesión (2026-12-21, accept); corrección de los hallazgos 1 y 2 (PR #179, `eol=lf` en el manifiesto DERA y documentación); el mantenedor confirma el umbral de longitud de 1 m y acepta la unidad 1 (`accepted`).
- Pendiente: unidad 2 (`alta-catalogo-visor-dera`, #176): aprobar la spec y resolver las decisiones de su sección 14; hallazgo 3 (sustitución no atómica entre ficheros de `out/`, riesgo bajo).

### Sesión 092

- Fecha: 2026-12-18
- Proveedor de IA: Anthropic (Claude Code).
- Modelo: Claude Sonnet 5.5 (`claude-sonnet-5-5`). Implementación delegada a un subagente `sonnet` (`claude-sonnet-5-5`) con effort `medium`, tal como fija la especificación; el coordinador revisó el resultado y repitió los gates y la verificación de los datos de salida.
- Objetivo: seleccionar y recortar al término municipal de Córdoba las capas vectoriales de DERA (Junta de Andalucía) descargadas en local, con validaciones, manifiesto de capas e informe reproducible, como primera unidad de un flujo reutilizable para fuentes de mayor cobertura.
- Rama: `feat/dera-recorte-cordoba`, creada desde `master` (`8cc3e2a`). Issue #174. Nivel L2: corrección geoespacial, topología, datos y licencia.
- Decisiones del mantenedor: licencia general CC BY 4.0 del aviso legal del IECA aceptada para DERA (aunque el aviso lista DERA como excepción y no se localizó aviso específico; riesgo asumido); recorte de geometrías; selección por intersección; capas OSM incluidas nombrando el origen como DERA (riesgo ODbL asumido); excluidos rasters y `T07_04_Manzana`; publicación de derivados diferida; alcance en dos unidades (extracción y validación; alta en catálogo y visor).
- Implementado: ADR 0011, especificación, spike de solo lectura sobre 228 capas, paquete `territorial/` (recorte, territorio, comprobación cruzada, manifiesto, extracción, CLI), `data-pipeline/sources/dera/manifest.json` y 47 pruebas sintéticas de la extracción territorial (245 pruebas de Python en total).
- Verificación: `ruff check`, `ruff format --check`, `mypy src` y `pytest` (243 tests) en verde. Ejecución real sobre los 13 paquetes (unos 2 minutos): 228 capas sin errores, 170 con salida, 58 sin entidades, 34.754 entidades (2.430 recortadas), todas dentro del término, válidas y en EPSG:25830; dos ejecuciones dan el mismo contenido normalizado. Detalle y desviaciones respecto al spike en la sección 17 de la especificación.
- Incidencia resuelta: el primer `./init.sh` falló en `npm ci` con `EPERM` al borrar `rolldown-binding.win32-x64-msvc.node`, bloqueado por un servidor Vite en el puerto 5173 que no se inició desde esta sesión, y dejó `node_modules` incompleto. No se detuvo el servidor; el 2026-12-19 ya no estaba en ejecución, se reinstaló con `npm ci` y `./init.sh` completó en verde (checks, 243 tests de Python y build), con el hook de commit en verde.
- Riesgos de datos: el umbral de astilla de línea (1 m) descarta entidades en `T09_14_RedCarreteras` y `T09_19_Camino` y es provisional; 15 capas quedan en `review_required` y 83 con terceros anotados por palabra clave; el aviso legal del IECA nombra DERA como excepción y el PDF «Información básica de los datos» no se pudo leer.
- Ajuste del 2026-12-21 (PR #175): el mantenedor excluye 25 capas de límites administrativos (listadas en la spec). Se conservan en el manifiesto con `inclusion: excluded`; 203 capas incluidas. Nueva ejecución real: 145 capas con salida y 34.687 entidades; 245 tests de Python en verde. El directorio `data-pipeline/out/dera/` se regeneró con éxito el 2026-12-21 tras cerrar el programa externo que tenía abierto uno de sus GeoPackage (el primer intento falló con `PermissionError` y conservó la salida anterior); su `sha256_contenido_informe` coincide con el de la ejecución de verificación en un directorio temporal.
- Estado: `extraccion-capas-dera-cordoba` en `passing` tras las verificaciones del implementador; no pasa a `accepted` sin validación independiente L2 en otra sesión y aceptación del mantenedor.
- Siguiente paso: revisar `informe.md`; validación independiente L2 con `feature-validator` en otra sesión; después, especificar la unidad 2 (alta en catálogo y visor, formato y almacenamiento de derivados).

### Sesión 091

- Fecha: 2026-12-15
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: corregir errores de interacción detectados por el mantenedor en el visor único ya integrado: reapertura del panel Edificios al seleccionar un edificio, conservación del encuadre y zoom al alternar 2D↔3D y atribución siempre contraída por defecto; aclarar la observación ambigua sobre la coexistencia de capas.
- Rama: `fix/visor-unico-ajustes`, creada desde `origin/master` (`0b4391a`). Issue #154. Nivel L0: correcciones localizadas de interfaz, conocidas, reversibles y de bajo riesgo; sin cambios de arquitectura, contratos públicos, CRS, datum, cálculos ni pipeline.
- Implementado: `src/viewer-lod1.ts` reabre el panel al mostrar la ficha de un edificio (`show()` activa `openState` y sincroniza visibilidad); `src/viewer.ts` añade `calcularCamaraVista()` para conservar centro, zoom y orientación en el cambio interactivo 2D↔3D ajustando solo la inclinación y aplicando los límites de zoom antes del movimiento, y `colapsarControlAtribucion()` para retirar `maplibregl-compact-show` y `open` tras añadir o recrear el control de atribución. Pruebas nuevas en `src/viewer-lod1.test.ts` y `src/viewer.test.ts`; actualizados `docs/specs/visor-unico-capacidades.md`, `feature_list.json` y `PROGRESS.md`.
- Verificación: `./init.sh` ejecutado antes de implementar; `npm run check` en verde (185 tests Vitest en 18 ficheros y 9 tests Node), `npm run build` correcto y `./init.sh` completo en verde con pre-commit. Comprobación en Chrome headful real con GPU (Playwright temporal fuera del repositorio): atribución contraída y desplegable tras recrear control, panel Edificios reabierto con ficha de 14 campos tras plegarlo y seleccionar edificio, zoom/escala y encuadre conservados en 2D→3D→2D con LOD1 activo, PNOA 3D y LOD1 activos simultáneamente y consola sin errores; móvil a 375 px sin desbordamiento.
- Observación pendiente de aclaración: la primera nota del mantenedor sobre PNOA 3D y LOD1 es ambigua. No se cambia la coexistencia aprobada; la verificación confirma que ambas capas pueden estar activas y visibles a la vez. Si el mantenedor quiere que sean excluyentes, deberá confirmarlo y revisarse la especificación.
- PR: [#155](https://github.com/sigdeletras/qurtuba-geohub/pull/155), abierta hacia `master` enlazando el Issue #154; no se integra ni se aprueba desde esta sesión.
- Estado: `visor-unico-capacidades` permanece en `passing`; no se marca `accepted` sin validación independiente L2 en sesión distinta y aceptación del mantenedor.
- Siguiente paso: revisión humana e integración de la PR #155, aclaración de la coexistencia de capas y validación independiente L2.

### Sesión 090

- Fecha: 2026-12-15
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: registrar el cierre y la aceptación de `metadatos-procedencia` con evidencia tras la integración de la PR #151 y la confirmación del mantenedor.
- Rama: `docs/metadatos-procedencia-aceptacion`, creada desde `origin/master` (`0b4391a`). Issue #136 cerrado. Nivel L0 documental acotado: solo actualiza `PROGRESS.md`, `feature_list.json` y `docs/specs/metadatos-procedencia.md`; no modifica código, datos, capturas ni `public/`.
- Integración: PR #151 (`fix(datos): controlar RecursionError en la CLI de procedencia (#136)`) integrada en `master` mediante merge `66e82e2c88d7fd6142fd72f94cf295d971359677` (`66e82e2`) el `2026-12-15T13:39:39Z` con CI en verde (2 checks); el registro documental previo de la PR #149 se integró mediante la PR #150 (merge `13f7965`, 2026-12-15T13:42:26Z).
- Validación: tercera validación independiente L2 en sesión distinta con veredicto `accept`, sin hallazgos críticos, altos, medios ni bajos; 198 tests y `./init.sh` en verde.
- Aceptación: a petición y confirmación del mantenedor el 2026-12-15, `metadatos-procedencia` pasa de `passing` a `accepted` en `feature_list.json` y en `docs/specs/metadatos-procedencia.md`; se cierra el Issue #136 y se marca completada la lista de comprobación de la especificación.
- Verificación: `feature_list.json` válido como JSON, `git diff --check` sin errores y `./init.sh` en verde.
- Pendiente: seleccionar la siguiente unidad dependency-ready del backlog (`publicar-dataset-estatico`, que depende de `recolector-dataset` y `metadatos-procedencia`, ambas en `accepted`).
- PR: [#153](https://github.com/sigdeletras/qurtuba-geohub/pull/153), abierta hacia `master` referenciando el Issue #136 ya cerrado; no se integra ni se aprueba desde esta sesión.
- Siguiente paso: revisar e integrar la PR #153 y continuar con la siguiente unidad autorizada del backlog (`publicar-dataset-estatico`).

### Sesión 089

- Fecha: 2026-12-15
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: implementar la feature L2 `visor-unico-capacidades` conforme a la especificación aprobada y verificarla en navegador antes de la validación independiente.
- Rama: `feat/visor-unico-capacidades`, creada desde `origin/master` (`f2c43c3`). Issue #139. Nivel L2 por refactor del shell del visor, convivencia de capas 3D PNOA/LOD1, cambio normativo del vocabulario de aplicaciones y riesgo de regresión de interacción; sin cambios de cálculo, CRS, datum ni pipeline. Especificación aprobada por el mantenedor el 2026-12-15 e integrada en `master` mediante PR #141.
- Implementado: `src/viewer-capabilities.ts` con registro de capacidades y capas, estado sin aplicación activa, resolución de URL canónica/alias y construcción de URLs; sustituidos `src/apps.ts` y `src/apps.test.ts`. Reescrito `src/viewer.ts` con cabecera solo de marca, barra única (buscador, 2D/3D, mapa base, Mediciones, Capas y Ficha), menú Capas con PNOA 3D y LOD1 independientes, paneles Edificios/Resumen condicionados a LOD1, overlay interleaved único con LOD1 encima de PNOA, carga perezosa de LOD1 con error controlado, centrado y aviso de encuadre, picking según Consulta PNOA y atribución dinámica. Añadido aviso persistente `#viewer-notice` para fallbacks de URL; PNOA 3D se crea como capa deck.gl fresca en cada actualización y sus callbacks de teselas no sobrescriben estados ajenos. Actualizados `src/viewer-3d.ts`, `src/viewer-lod1.ts`, `src/viewer-lod1-stats.ts`, `src/app.ts`, `src/ficha.ts`, `src/ficha-main.ts`, `src/style.css` y pruebas (183 tests Vitest). Documentación durable actualizada: `CONTEXT.md`, `DESIGN.md`, `docs/design/geospatial-viewer-design.md`, `README.md`, notas de vigencia en `lod1-noroeste-piloto`, `lod1-buildingpart`, `aplicaciones-visor` y `visor-navegacion-compacta`, y corrección de ejemplos canónicos en la especificación.
- Verificación: `npm run check` (lint, formato, tipos, Vitest 183 tests en 18 ficheros y 9 tests Node), `npm run build`, `ruff check src tests`, `ruff format --check src tests`, `mypy src`, `pytest` (193 tests) y `./init.sh` completo en verde. Validación en Chrome headful real con GPU mediante Playwright temporal: Explorar 2D/3D sin franja de aplicaciones; capas y atribución correctas en cada combinación; LOD1 visible y seleccionable sobre PNOA con ficha de 14 campos, enlaces, temáticas, leyenda y Resumen; clic fuera y consulta PNOA sin alterar selección; 2D↔3D con capas, selección y temática; sin peticiones LOD1 con capa apagada; error simulado de LOD1; aviso de encuadre y centrado en 2D/3D; URLs y alias normalizados con fallback accesible visible; portada y fichas; responsive a 320/375/768/1280 px sin desbordamiento ni controles menores de 44 px; teclado/Escape con foco, mediciones 2D, búsqueda y mapas base; consola sin errores propios ni assertions de deck.gl. Corregido contraste de botones activos en hover en Capas y mapa base.
- PR: #152 abierta hacia `master` enlazando el Issue #139; no se integra ni se aprueba desde esta sesión.
- Estado: `visor-unico-capacidades` en `passing`; no se marca `accepted` sin validación independiente L2 en sesión distinta y aceptación del mantenedor. El Issue #139 sigue abierto.
- Pendiente: revisión humana, validación independiente L2 y aceptación; registro de licencias de Catastro/MDT02/PNOA y puerta de datum vertical para cualquier co-registro futuro.
- Siguiente paso: someter la PR a revisión y validación independiente L2 en sesión distinta antes de `accepted`.

### Sesión 088

- Fecha: 2026-12-15
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: corregir el hallazgo de la segunda validación independiente L2 de `metadatos-procedencia` y mantener la feature en `passing` hasta una nueva validación.
- Rama: `fix/metadatos-procedencia-recursion`, creada desde `origin/master` (`08dfc95`). Issue #136 abierto. Nivel L2 por afectar a procedencia, integridad y manejo de errores de entrada.
- Integración previa: PR #149 (merge `f2c43c3be62f9027b65c3a8a86b6d4a44dded7ad`, `f2c43c3`, 2026-12-15T11:45:11Z) integrada en `master` con las correcciones de la primera validación; PR #147 (merge `08dfc95`, 2026-12-15T12:34:48Z) integró su registro documental.
- Segunda validación independiente: sesión validadora distinta (2026-12-15) con veredicto `revise`. Confirmó resueltas las correcciones de la PR #149, pero detectó que un registro JSON profundamente anidado en `qurtuba-provenance` escapa como `RecursionError` con traceback en lugar de error controlado.
- Corregido: `main()` de `provenance.py` captura `RecursionError` al cargar el registro; sin modificar `registry.py`. Añadidas 5 pruebas de regresión en `test_provenance.py` para registro, manifiesto y salida existente con JSON profundamente anidado, en generación y CLI, sin traceback ni escrituras parciales; total 70 casos en el módulo.
- Verificación: `uv run --directory data-pipeline pytest` (198 tests), `ruff check src tests`, `ruff format --check src tests`, `mypy src`, `qurtuba-validate-registry sources/ayuntamiento-cordoba/source.json` y `./init.sh` completo en verde; ejecución real de `qurtuba-provenance` con 0 escritos y 4 sin cambios.
- Ajuste CI: en Linux con Python 3.12.16 el JSON profundamente anidado del manifiesto se parsea como lista y se rechaza como «no es un objeto JSON» en lugar de agotar la recursión; la prueba acepta ambos errores controlados de `ProvenanceError` y mantiene la comprobación de que no se crea el directorio de salida.
- Tercera validación independiente L2 en sesión distinta (2026-12-15): veredicto `accept`, sin hallazgos críticos, altos, medios ni bajos. Confirmó la corrección de `RecursionError` en CLI y API, la ausencia de traceback y escrituras parciales, el contrato completo, la seguridad y la coherencia documental; `pytest` (198 tests), gates y `./init.sh` en verde.
- Estado: `metadatos-procedencia` permanece en `passing` hasta la integración de la PR #151 y la confirmación del mantenedor; con esos dos pasos podrá pasar a `accepted` y cerrarse el Issue #136.
- PR: [#151](https://github.com/sigdeletras/qurtuba-geohub/pull/151), abierta hacia `master` enlazando el Issue #136 sin cerrarlo, con CI en verde; no se integra ni se aprueba desde esta sesión.
- Siguiente paso: revisión humana e integración de la PR #151 y confirmación del mantenedor para pasar la feature a `accepted` y cerrar el Issue #136.

### Sesión 087

- Fecha: 2026-12-15
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: corregir los hallazgos de la primera validación independiente L2 de `metadatos-procedencia` y mantener la feature en `passing` hasta una nueva validación.
- Rama: `fix/metadatos-procedencia-validacion`, creada desde `origin/master`. Issue #136 abierto. Nivel L2 por afectar a procedencia, integridad y manejo de errores de entrada.
- Validación independiente: sesión validadora distinta (2026-12-15) con veredicto `revise`: dos hallazgos medios y uno bajo. Medio 1: una salida existente inválida (`generated_at` nulo, `bytes` flotante, `integrity_verified` entero o `check_interval_days` flotante) podía conservarse como «sin cambios». Medio 2: un manifiesto con entero enorme o cadena con surrogado suelto podía escapar como traceback de la CLI, y un entero enorme en salida existente también. Bajo: pregunta abierta desactualizada sobre el modelo de procedencia.
- Corregido: `_existing_output_matches` valida la salida existente con `validate_provenance()` y compara tipos JSON estrictos mediante serialización canónica ignorando solo `generated_at`; `_load_manifest` y la lectura de salida existente capturan `ValueError`/`RecursionError` de `json.loads`; los payloads se serializan y validan en UTF-8 estricto en memoria antes de crear directorios o escribir, convirtiendo errores en `ProvenanceError`; actualizada `docs/risks-and-open-questions.md`. Sin cambios en `collector.py`, `registry.py`, `licenses.py`, `source.json`, capturas ni `public/`.
- Pruebas: `data-pipeline/tests/test_provenance.py` pasa de 53 a 65 casos con pruebas de regresión para salidas existentes inválidas por tipo o `generated_at`, enteros enormes en manifiesto y salida existente, surrogados sueltos en manifiesto y CLI controlada sin traceback ni JSON parcial.
- Verificación: `uv run --directory data-pipeline pytest` (193 tests), `ruff check src tests`, `ruff format --check src tests`, `mypy src`, `qurtuba-validate-registry sources/ayuntamiento-cordoba/source.json` y `./init.sh` completo en verde; ejecución real de `qurtuba-provenance` con 0 escritos y 4 sin cambios.
- Estado: `metadatos-procedencia` permanece en `passing`; no se marca `accepted` sin nueva validación independiente L2 en sesión distinta y aceptación del mantenedor. El Issue #136 sigue abierto.
- PR: [#149](https://github.com/sigdeletras/qurtuba-geohub/pull/149), integrada en `master` mediante merge `f2c43c3be62f9027b65c3a8a86b6d4a44dded7ad` (`f2c43c3`) el `2026-12-15T11:45:11Z`, enlazando el Issue #136 sin cerrarlo.
- Siguiente paso: revisión humana, integración de la PR de corrección y nueva validación independiente L2 en sesión distinta antes de `accepted`.

### Sesión 086

- Fecha: 2026-12-15
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: registrar el cierre y la aceptación de `feature-flow` con evidencia tras la integración de la PR #143 y el cierre del Issue #140.
- Rama: `docs/cierre-feature-flow`, creada desde `origin/master` (`cfa0ea1`). Issue #140 cerrado. Nivel L0 documental acotado: solo actualiza `PROGRESS.md`, `feature_list.json` y `docs/specs/feature-flow.md`; no modifica código, skill, pruebas, datos ni `public/`.
- Integración: PR #143 (`feat(skill): añadir feature-flow con dashboard HTML y bloque Mermaid para PR (#140)`) integrada en `master` mediante merge `c638c9b` (`2026-12-15T07:22:51Z`) con CI en verde (2 checks); Issue #140 cerrado el `2026-12-15T07:22:52Z`.
- Aceptación: `feature-flow` pasa de `passing` a `accepted` en `feature_list.json` y en `docs/specs/feature-flow.md`, a petición del mantenedor el 2026-12-15. Al ser L1 no requiere validación independiente L2 obligatoria; la implementación, pruebas del colector (9 tests), CI en verde y documentación del flujo quedaron integradas en `master`. No se modifica la skill ni su comportamiento.
- Verificación: `feature_list.json` válido como JSON, `git diff --check` sin errores, `./init.sh` en verde y ejecución de `feature-flow` sobre `feature-flow` sin discrepancias de cierre ni de integración.
- Integración documental: PR #146 (`docs(skill): registrar cierre y aceptacion de feature-flow (#140)`) integrada en `master` mediante merge `0a2b573` (`2026-12-15T10:59:37Z`) con CI en verde (2 checks), enlazando el Issue #140 sin reabrirlo.
- Pendiente: seleccionar la siguiente unidad autorizada del backlog.
- PR: [#146](https://github.com/sigdeletras/qurtuba-geohub/pull/146), integrada en `master` mediante merge `0a2b573` (`2026-12-15T10:59:37Z`).
- Siguiente paso: continuar con la siguiente unidad autorizada del backlog.

### Sesión 085

- Fecha: 2026-12-15
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: registrar la integración en `master` de `metadatos-procedencia` tras el merge de la PR #142 y documentar el estado pendiente de validación independiente L2 y aceptación.
- Rama: `docs/metadatos-procedencia-integracion`, creada desde `origin/master` (`7c52265`). Issue #136 abierto. Nivel L0 documental acotado: solo actualiza `PROGRESS.md`, `feature_list.json` y `docs/specs/metadatos-procedencia.md`; no modifica código, datos, capturas ni `public/`.
- Integración: PR #142 (`feat(datos): implementar metadatos de procedencia (#136)`) integrada en `master` mediante merge `7c5226586c9cd567729feaad2cfcc5a06b0d7970` (`7c52265`) el `2026-12-15T07:37:03Z`, según confirmación del mantenedor.
- Estado: `metadatos-procedencia` permanece en `passing`; no se marca `accepted` porque falta la validación independiente L2 en sesión distinta y la aceptación del mantenedor. El Issue #136 no se cierra desde esta sesión.
- Documentación actualizada: estado verificable de `metadatos-procedencia`, evidencia de integración en `feature_list.json`, estado y evidencias en la especificación, y checklist final sin marcar hasta la validación independiente.
- Verificación: `feature_list.json` válido como JSON, `git diff --check` sin errores y `./init.sh` en verde.
- Pendiente: validación independiente L2 en sesión distinta y aceptación del mantenedor; cierre del Issue #136 tras la aceptación.
- PR: [#144](https://github.com/sigdeletras/qurtuba-geohub/pull/144), integrada en `master` mediante merge `cfa0ea1427221ac893a21856efedaa3f01100475` (`cfa0ea1`) el `2026-12-15T10:51:20Z`, enlazando el Issue #136 sin cerrarlo.
- Integración documental: la actualización de `PROGRESS.md`, `feature_list.json` y `docs/specs/metadatos-procedencia.md` está en `master` desde `cfa0ea1` y su registro de integración mediante la PR #145 (merge `a797f25`, 2026-12-15). La feature sigue en `passing` y el Issue #136 abierto hasta completar la validación independiente L2 y la aceptación del mantenedor.
- Siguiente paso: validación independiente L2 de `metadatos-procedencia` en sesión distinta y, tras la aceptación del mantenedor, cierre del Issue #136 y selección de la siguiente unidad dependency-ready (`publicar-dataset-estatico`).

### Sesión 084

- Fecha: 2026-12-15
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: incorporar la skill `feature-flow` en la rama abierta `feat/metadatos-procedencia` (PR #142) para que pueda usarse en su worktree.
- Integración: merge de `origin/master` (`331aa08`, que incluye `feature-flow` de la PR #143 y la especificación `visor-unico-capacidades` de la PR #141) en `feat/metadatos-procedencia` (`dcb6c94`). Conflicto único en `PROGRESS.md`: se conservaron las sesiones 081 (`feature-flow`) y 082 (`visor-unico-capacidades`) de `master`, se renumeró a 083 la sesión de implementación de `metadatos-procedencia` y se mantuvieron sin cambios el código y las evidencias de la PR #142. `feature_list.json` se fusionó sin conflictos (51 entradas, incluidas `metadatos-procedencia` y `feature-flow`).
- Skill disponible: `.agents/skills/feature-flow/` presente en la rama con `SKILL.md`, `references/flow-model.md`, `scripts/collect.mjs`, `scripts/collect.test.mjs` y `assets/dashboard.html`; `npm test` incluye sus 9 pruebas. Ejecución real del colector en el worktree: detecta `metadatos-procedencia`, Issue #136, nivel L2, fase inferida `revisar` y PR #142, sin avisos.
- Verificación: `npm run check` (lint, formato, tipos, Vitest 166 tests en 18 ficheros y 9 tests de la skill), `npm run build`, `ruff check src tests`, `ruff format --check src tests`, `mypy src` y `pytest` (181 tests) en verde.
- Pendiente: revisión humana de la PR #142 y validación independiente L2 de `metadatos-procedencia`; no se integra ni aprueba la PR desde esta sesión.
- PR: #142, abierta hacia `master`; el merge no altera su alcance funcional.
- Siguiente paso: revisión humana de la PR #142, validación independiente L2 de `metadatos-procedencia` y uso de `feature-flow` en las ramas abiertas.

### Sesión 083

- Fecha: 2026-12-15
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: implementar la feature L2 `metadatos-procedencia` y generar la procedencia JSON por dataset conforme a la especificación aprobada.
- Rama: `feat/metadatos-procedencia`, creada desde `origin/master` (`be7341b`). Issue #136. Nivel L2 por afectar a procedencia, licencias y redistribución. Aprobación humana de la especificación y autorización de implementación recibidas el 2026-12-15.
- Implementado: `data-pipeline/src/qurtuba_geohub_data/provenance.py` con `generate_provenance()`, `ProvenanceSummary`, `ProvenanceError`, `validate_provenance()` y la CLI `qurtuba-provenance` en `data-pipeline/pyproject.toml`. Contrato JSON 1.0 por dataset en `data-pipeline/out/provenance/<source_id>/<dataset_id>.json`; combina origen, dataset, licencia resuelta, atribución, permisos y modalidad vigentes del registro con los hechos de captura del manifiesto; valida esquema, versión, duplicados, coincidencia de identidad, licencia local verificada sin exclusión, rutas POSIX seguras, tamaño, SHA-256 y `captured_at` UTC; soporta `external_reference` con `capture: null` y rechaza `local_derivative`; escritura atómica con temporal y `os.replace`, validación y construcción completas en memoria antes de escribir, errores `ProvenanceError` controlados y reproducibilidad conservando `generated_at` sin reescribir salidas semánticamente iguales. Sin dependencias nuevas ni cambios en `collector.py`, `registry.py`, `licenses.py`, `source.json`, capturas o `public/`.
- Pruebas: `data-pipeline/tests/test_provenance.py` con 53 casos; suite Python completa con 181 tests en verde. Cubren generación completa, referencia externa, refresco de metadatos, errores de registro/manifiesto/licencia/integridad/ruta, derivados, atomicidad sin temporales ni sustitución previa, reproducibilidad y CLI controlada sin traceback.
- Evidencias reales: `qurtuba-collect` sin cambios en las 6 capturas; `qurtuba-provenance` generó 4 JSON en `data-pipeline/out/provenance/ayuntamiento-cordoba-ckan` con 6 recursos `captured`, 4.310.371 bytes verificados, licencia `CC-BY-3.0` y atribución literal; segunda ejecución: 0 escritos y 4 sin cambios. Salidas ignoradas por Git.
- Verificación: `pytest` (181 tests), `ruff check src tests`, `ruff format --check src tests`, `mypy src`, `qurtuba-validate-registry sources/ayuntamiento-cordoba/source.json` y `./init.sh` completo en verde.
- Pendiente: validación independiente L2 en sesión distinta y paso a `accepted`; no se integra ni aprueba la PR desde esta sesión.
- PR: abierta hacia `master` enlazando el Issue #136; no se integra ni se aprueba desde esta sesión.
- Siguiente paso: validación independiente L2 de `metadatos-procedencia` y, tras su aceptación, seleccionar la siguiente unidad dependency-ready (`publicar-dataset-estatico`).

### Sesión 082

- Fecha: 2026-12-15
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: registrar el Issue y especificar la feature L2 `visor-unico-capacidades` sin implementar código ni modificar datos.
- Rama: `docs/visor-unico-capacidades`, creada desde `origin/master` (`e99f37c`). Issue #139. Nivel L2 por refactor del shell del visor, convivencia de capas 3D PNOA/LOD1, cambio normativo del vocabulario de aplicaciones y riesgo de regresión de interacción; sin cambios de cálculo, CRS, datum ni pipeline.
- Decisión del mantenedor (2026-12-15): PNOA 3D y LOD1 serán dos capas independientes en un único visor; se descarta por ahora la investigación de co-registro vertical, `vertical_datum_status` permanece `unverified` y no se habilitan mediciones combinadas ni se presenta la escena conjunta como co-registrada.
- Completado: especificación `docs/specs/visor-unico-capacidades.md` con objetivo, no objetivos, escenarios de aceptación, investigación del repositorio, registro de capacidades y capas, URLs canónicas y alias `?app=`, menú Capas con controles independientes PNOA 3D/LOD1, orden y picking con ambas capas, preservación de Mediciones/buscador/mapas base/2D-3D, portada y fichas, plan de verificación y checklist de validación. Registrada `visor-unico-capacidades` en `feature_list.json` en estado `not_started`. Sin cambios de código, dependencias ni `public/`.
- Verificación: `feature_list.json` valida como JSON, `git diff --check` sin errores y `./init.sh` en verde.
- Pendiente: aprobación humana del alcance y de la especificación (L2) antes de implementar; después, implementación en rama propia, validación independiente L2 en sesión distinta y paso a `accepted`.
- PR: abierta hacia `master` enlazando el Issue #139; no se integra ni se aprueba desde esta sesión.
- Siguiente paso: revisar y aprobar Issue #139 y la especificación; no implementar hasta la autorización humana.

### Sesión 081

- Fecha: 2026-12-15
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: implementar la skill `feature-flow` para visualizar la fase del flujo de la unidad de trabajo como dashboard HTML interactivo y generar un bloque Mermaid reducido para la PR.
- Rama: `feat/feature-flow`, creada desde `origin/master` (`be7341b`). Issue #140. Especificación: `docs/specs/feature-flow.md`. Nivel L1 por capacidad nueva de tooling interno, reversible, sin impacto arquitectónico, de datos ni geoespacial; alcance aprobado por el mantenedor en la conversación de sesión el 2026-12-15.
- Implementado: skill en `.agents/skills/feature-flow/` con `SKILL.md`, `references/flow-model.md`, `scripts/collect.mjs` (ESM Node sin dependencias; funciones exportadas `deriveFlow`, `renderMermaid`, `renderDashboard`, `parseArgs` y `collectEvidence`), `scripts/collect.test.mjs` y `assets/dashboard.html` (HTML autocontenido sin CDN ni `fetch`, tokens de `DESIGN.md`, stepper de seis fases, detalle por fase, pestañas Flujo/Artefactos/Niveles/Referencias, selector de nivel, alternativa tabular, `aria-current`, foco visible y `prefers-reduced-motion`). El colector es de solo lectura: detecta la unidad por argumento, rama, sesión, Issue o PR; consulta `gh` en solo lectura con degradación local; distingue nivel, estado de backlog y fase inferida; muestra artefactos por nivel, discrepancias, avisos y bucles de corrección de PR o escalado; `--pr` genera el bloque entre `<!-- feature-flow:start -->` y `<!-- feature-flow:end -->` con Mermaid, alternativa textual e instantánea.
- Documentación y pruebas: fila de `feature-flow` y subsección «Estado del flujo en la PR» en `docs/development/github-issue-workflow.md` §7; `package.json` encadena `node --test .agents/skills/feature-flow/scripts/collect.test.mjs` en `npm test`; `feature_list.json` actualizado a `passing` con evidencia.
- Verificación: `node --test .agents/skills/feature-flow/scripts/collect.test.mjs` (9 tests en verde); `npm run check` (lint, formato, tipos, Vitest 166 tests en 18 ficheros y 9 tests de la skill); `npm run build` correcto; `./init.sh` en verde con pre-commit completo; CI de la PR #143 en verde (2 checks); bloque Mermaid publicado en la descripción de la PR #143 y reconocido por GitHub como diagrama (`mermaid`). Ejecución real en la rama: `--json` detecta `feature-flow`, Issue #140, nivel L1, fase `revisar` y checks de CI en verde; `--pr` genera el bloque con instantánea `da8fa70`; HTML abierto y comprobado sin errores de consola ni peticiones externas, interacción de pestañas, fases y selector de nivel, y layout responsive sin desbordamiento horizontal a 320, 375, 768 y 1280 px.
- Pendiente: revisión humana e integración de la PR #143; no se ha integrado ni aprobado la PR desde esta sesión.
- PR: [#143](https://github.com/sigdeletras/qurtuba-geohub/pull/143), abierta hacia `master` enlazando el Issue #140; no se integra ni se aprueba desde esta sesión.
- Siguiente paso: revisión humana e integración de la PR #143 y continuación con la siguiente unidad del backlog.

### Sesión 080

- Fecha: 2026-12-14
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: registrar el Issue y especificar la feature L2 `metadatos-procedencia` sin implementar código ni modificar datos.
- Rama: `docs/metadatos-procedencia`, creada desde `origin/master` (`6fed0ed`). Issue #136. Nivel L2 por afectar a procedencia, licencias y redistribución.
- Completado: especificación `docs/specs/metadatos-procedencia.md` con objetivo, no objetivos, escenarios de aceptación, hallazgos, contrato JSON 1.0 por dataset en `data-pipeline/out/provenance/<source_id>/<dataset_id>.json`, combinación de licencia y atribución vigentes del registro con hechos de captura del manifiesto, verificación de integridad (tamaño y SHA-256), soporte de referencias externas sin captura inventada, rechazo explícito de derivados locales, escritura atómica y reproducibilidad, plan de verificación y checklist de validación. Actualizado `feature_list.json` con evidencia de planificación; la feature permanece `not_started`. Sin cambios de código, dependencias, registro, capturas ni `public/`.
- Verificación: `feature_list.json` valida como JSON, `git diff --check` sin errores y `./init.sh` en verde.
- Pendiente: aprobación humana del alcance y de la especificación (L2) antes de implementar; después, implementación en rama propia, validación independiente L2 en sesión distinta y paso a `accepted`.
- PR: [#137](https://github.com/sigdeletras/qurtuba-geohub/pull/137), integrada en `master` mediante merge `e99f37c` del 2026-12-15.
- Integración: la especificación, la unidad de backlog y este registro están en `master` desde `e99f37c`. `metadatos-procedencia` permanece `not_started` porque no hay implementación ni autorización explícita; la validación independiente L2 se aplicará sobre el código cuando exista.
- Siguiente paso: decisión humana sobre el alcance y la especificación y autorización explícita para iniciar la implementación de `qurtuba-provenance`. No implementar hasta entonces.

### Sesión 079

- Fecha: 2026-12-14
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: registrar la validación independiente L2 aceptada, la aceptación y la integración en `master` de `recolector-dataset`.
- Resultado: octava validación independiente L2 en sesión distinta con veredicto `accept`, sin hallazgos bloqueantes (128 tests, gates Python, `qurtuba-validate-registry` y `./init.sh` en verde; verificaciones adversariales del plazo tras respaldo, reconciliación, limpieza, URL malformada, HTML en streaming y manifiesto real de 6 recursos / 4.310.371 bytes correctas). El mantenedor confirmó la aceptación y la PR #134 se integró en `master` como `f522663` (2026-12-14); Issue #133 cerrado. `recolector-dataset` pasa a `accepted` en `feature_list.json` y se actualiza `docs/specs/recolector-dataset.md`.
- Pendiente: seleccionar la siguiente unidad del backlog; `metadatos-procedencia` es la siguiente feature dependency-ready del área de datos.
- Siguiente paso: continuar con `metadatos-procedencia` u otra unidad authorized por el mantenedor.

### Sesión 078

- Fecha: 2026-12-14
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: cerrar la licencia del CKAN municipal aceptando el riesgo documentado e implementar el recolector reproducible de un subconjunto limitado de recursos curados para desarrollar el catálogo.
- Rama: `feat/recolector-dataset`, creada desde `origin/master` (`8ec4883`) en un worktree enlazado. Issue #133 (recolector); Issue #58 cerrado con la decisión de aceptación de la licencia. Nivel L2 por afectar a licencias, permisos y redistribución.
- Licencia: `licencia-ckan-municipal` pasa a `accepted` en `feature_list.json` y `docs/specs/licencia-ckan-municipal.md` por decisión del mantenedor del 2026-12-14, asumiendo la ausencia de evidencia específica de términos del catálogo y autorizando el uso bajo la licencia general CC BY 3.0 del aviso legal. Issue #58 comentado y cerrado.
- Implementado: `data-pipeline/src/qurtuba_geohub_data/collector.py` con `collect_registry()`, `CollectionSummary` y `CollectorError`; descarga streaming con límites de tamaño/tiempo, timeout, reintentos con backoff para errores transitorios, rechazo de HTML y validación JSON/GeoJSON antes de sustituir el destino, rutas seguras, manifiesto atómico y preservación de la última captura válida. Entrada CLI `qurtuba-collect` en `data-pipeline/pyproject.toml` con `--registry`, `--output-dir`, `--source`, `--resource`, `--max-bytes`, `--timeout`, `--max-attempts`, `--retry-backoff` y `--max-seconds`. Sin dependencias nuevas (biblioteca estándar).
- Registro curado: `data-pipeline/sources/ayuntamiento-cordoba/source.json` ampliado a 4 datasets y 6 recursos GeoJSON en `local_copy` con `verified_by_general_terms` y permisos activos (movilidad-cartografia: zonas-carga-descarga-geojson, distritos, paradas-de-taxi; zonas-verdes-por-distritos: zonas-verdes-visualizacion; fuentes-de-agua-para-beber: fuentes-de-agua-visualizacion; ecoparques: ecoparques-visualizacion). El dataset `zonas-carga-descarga-cordoba` se renombró a `movilidad-cartografia` («Recursos Cartográficos») para agrupar los recursos del mismo paquete CKAN.
- Pruebas: 71 casos recolectados en `data-pipeline/tests/test_collector.py` y 39 casos (34 funciones) en `data-pipeline/tests/test_registry.py`; suite Python completa con 128 tests en verde.
- Evidencias reales: `qurtuba-collect` capturó los 6 recursos (4.310.371 bytes) con SHA-256 registrados en `docs/specs/recolector-dataset.md` y `feature_list.json`; segunda ejecución: 0 capturados, 6 sin cambios; `qurtuba-validate-registry` válido. Capturas en `data-pipeline/out/collector` (ignorado por Git; no se versionan binarios).
- Verificación inicial: `pytest` (68 tests), `ruff check`, `ruff format --check`, `mypy src`, `qurtuba-validate-registry` y `./init.sh` completo en verde; CI de la PR #134 en verde.
- Validación independiente L2 (subagente en sesión distinta, 2026-12-14): veredicto `revise` con dos hallazgos altos (una fuente inactiva no bloqueaba descargas de otras fuentes activas; `max_total_seconds` no acotaba descargas en curso ni reintentos) y uno medio de cobertura. Corregidos el preflight de autorización antes de cargar manifiesto o descargar y el presupuesto real de tiempo con timeout acotado, comprobación durante el streaming y parada limpia; añadidas pruebas de registro mixto inactivo+activo, selección por `--source`, fuente inexistente, tiempo máximo y reintentos, identificadores de ruta inseguros y preservación de captura previa ante HTTP 404/503, HTML, exceso de tamaño y HTML sin `Content-Type`.
- Segunda validación independiente L2 (subagente en sesión distinta, 2026-12-14): veredicto `revise` con dos hallazgos altos (`http.client.HTTPException` y errores de lectura sin control con posible inconsistencia manifiesto-ficheros; parámetros temporales `max_total_seconds`/`timeout_seconds`/`retry_backoff_seconds` inválidos no rechazados) y tres medios (selección combinada `--source`/`--resource` y fuentes aplicables; detección de HTML en formatos no JSON con BOM UTF-8/UTF-16; caracteres corruptos en la evidencia de `feature_list.json`). Corregidos: captura de `HTTPException` al abrir y leer como error reintentable, `OSError` de lectura/validación/manifiesto como error controlado, validación finita estricta de parámetros temporales, selección por intersección `--source`/`--resource` con errores para selección vacía, recurso inexistente, recurso fuera de fuentes seleccionadas y fuentes inactivas aplicables, detección de HTML ignorando BOM UTF-8/UTF-16, y persistencia del manifiesto antes de relanzar una excepción inesperada. Añadidas pruebas de regresión de protocolo, CLI sin traceback, parámetros inválidos, selección combinada, BOM y consistencia de manifiesto.
- Tercera validación independiente L2 (subagente en sesión distinta, 2026-12-14): veredicto `revise` con un hallazgo alto (excepción inesperada tras `os.replace` podía dejar fichero sustituido y manifiesto desincronizado), dos medios (error en `__exit__` de la respuesta escapaba y dejaba `.part-*`; detección HTML omitida con comentario/proólogo inicial) y uno bajo (registro con codificación UTF-8 inválida provocaba traceback en la CLI). Corregidos: entrada y registro de captura precalculados antes de `os.replace` y actualización en memoria después; ciclo de vida completo de la respuesta (`open`, `__enter__`, lectura, `__exit__`/cierre) bajo política de error reintentable con limpieza garantizada de temporales; detección de HTML tras BOM, espacios, comentarios y prólogo XML para `doctype`/`html`/`head`/`body`/`script`/`meta`; `UnicodeDecodeError`/`OSError` del registro convertidos en error controlado de la CLI. Añadidas pruebas de regresión de excepción antes de sustituir, error de cierre con reintento/agotamiento/CLI, HTML con comentario/BOM/prólogo y registro no UTF-8.
- Cuarta validación independiente L2 (subagente en sesión distinta, 2026-12-14): veredicto `revise` con tres hallazgos medios (detección HTML limitada a 2048 bytes, plazo no revalidado justo antes de `os.replace`, validación de rutas seguras fuera del preflight con capturas parciales) y uno bajo (`UnicodeDecodeError` de `manifest.json` con traceback en la CLI). Corregidos: escáner HTML en streaming por bloques con BOM/espacios/comentarios/prólogo XML sin prefijo fijo ni falsos positivos por comentarios largos; comprobación del plazo inmediatamente antes de `os.replace`; validación preflight de identificadores de ruta de todos los recursos locales aplicables a la selección; captura de `UnicodeDecodeError` al leer el manifiesto. Añadidas pruebas de regresión con espacios/prólogo largos, comentario XML largo válido, reloj que cruza el plazo antes de sustituir, registro mixto válido/inseguro sin peticiones y manifiesto no UTF-8 en CLI.
- Quinta validación independiente L2 (subagente en sesión distinta, 2026-12-14): veredicto `revise` con un hallazgo alto (una excepción después de un `os.replace` efectivo podía dejar el fichero nuevo con el manifiesto anterior) y uno medio (`OSError` al limpiar `.part-*` escapaba sin control y podía mostrar traceback en la CLI). Corregidos: la entrada del manifiesto se registra en memoria antes de `os.replace` y, ante excepción, se reconcilia por SHA-256 del destino conservando la entrada nueva si el reemplazo se aplicó o restaurando la anterior si no; todas las limpiezas de temporales usan un helper que captura `OSError`, conserva el error original y lo reporta como error controlado. También se construye el resultado de descarga antes de marcar el temporal como completado, se documenta la lista exacta de códigos HTTP reintentables y se marcan las casillas verificadas de la especificación. Añadidas pruebas de regresión de excepción tras reemplazo efectivo, fallo antes de reemplazar y `PermissionError` al limpiar temporales en validación fallida, descarga fallida y recurso sin cambios a través de la CLI.
- Sexta validación independiente L2 (subagente en sesión distinta, 2026-12-14): veredicto `revise` con tres hallazgos medios: (1) la reconciliación tras `os.replace` revertía a ciegas el manifiesto si fallaba la verificación SHA-256 del destino por `OSError`; (2) los fallos de limpieza devueltos por `_remove_temp()` se silenciaban en descarga fallida, error de cierre y escritura de manifiesto; (3) una URL malformada (`http://[::1`) hacía fallar `urlparse` con `ValueError` no controlado y traceback en la CLI. Corregidos: respaldo temporal `.backup-*` de la captura previa antes de `os.replace`, restauración de la captura y entrada anteriores si la verificación no puede completarse (y retirada del destino si no existía), limpieza de respaldos en todas las rutas; avisos de limpieza adjuntados a la excepción original y propagados al mensaje que muestra la CLI en descarga, cierre y manifiesto; `_is_http_url` captura `ValueError` y la frontera del recolector/CLI trata la URL malformada como error de registro controlado sin HTTP ni escrituras. Añadidas pruebas de regresión de doble fallo con/sin captura previa, URL malformada por API/CLI y limpieza bloqueada en descarga, cierre y manifiesto.
- Séptima validación independiente L2 (subagente en sesión distinta, 2026-12-14): veredicto `revise` con un hallazgo medio: el plazo no se revalidaba entre la creación del respaldo `.backup-*` y `os.replace`, por lo que agotar el presupuesto durante la copia de respaldo podía publicar la captura nueva. Corregido: nueva comprobación de plazo dentro del try con limpieza de respaldo, inmediatamente después de crear el respaldo y antes de modificar el manifiesto o reemplazar el destino; prueba de regresión con reloj que cruza el plazo durante `_create_backup`, verificando error controlado, captura y manifiesto previos intactos y ausencia de `.part-*`/`.backup-*`. Aclarado el recuento documental de `test_registry.py` (39 casos, 34 funciones).
- Verificación tras correcciones: `pytest` (128 tests), `ruff check`, `ruff format --check`, `mypy src` y `qurtuba-validate-registry` en verde; `./init.sh` completo en verde.
- Pendiente: nueva revalidación independiente L2 de `recolector-dataset` tras las correcciones y paso a `accepted`; la PR no se integra ni aprueba desde esta sesión.
- PR: #134 abierta hacia `master` enlazando el Issue #133; no se integra ni se aprueba desde esta sesión.
- Siguiente paso: validar la PR del recolector y continuar con `metadatos-procedencia`, siguiente feature dependency-ready del área de datos.

### Sesión 077

- Fecha: 2026-12-14
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: corregir el desbordamiento horizontal, el recorte de cabecera y barra de herramientas y el solapamiento de los paneles «Edificio seleccionado» y «Resumen» del visor en móvil.
- Rama: `fix/visor-responsive-movil`, creada desde `origin/master`. Issue #131. Nivel L0 por ser una corrección localizada de CSS/layout, reversible y sin cambios funcionales ni de datos.
- Implementado: en `src/style.css`, `.viewer-shell` fija la columna con `grid-template-columns: minmax(0, 1fr)` y `min-width: 0` en `.viewer-header`, `.viewer-map-area` y `.viewer-tools` para que la cabecera no ensanche el layout; en `<=700px` la barra de herramientas envuelve en varias filas en lugar de recortarse; en `<=480px` se ocultan las etiquetas `.viewer-toolbar .tool-label` (los botones conservan `aria-label` y `title`), se compactan paddings y gaps y se ajusta el margen lateral para mantener los iconos visibles; «Resumen» pasa a hoja inferior hasta `740px` con `max-height: min(56dvh, 560px)` y `.viewer-tools` se limita con `:has(.lod1-stats:not([hidden]))` para no superponerse al panel de edificios; las cabeceras de botón de temática y el cierre de «Resumen» alcanzan 44 px de objetivo táctil.
- Verificación: `npm run check` (166 tests en 18 ficheros), `./init.sh` con pre-commit completo y `npm run build` en verde. Comprobación visual y de métricas con Chrome headless/CDP a 320, 375, 390, 500, 700, 741, 768 y 1280 px sin desbordamiento horizontal (`innerWidth === documentElement.scrollWidth === body.scrollWidth`); barra completa a 375/390, dos filas a 320; paneles «Edificio seleccionado» y «Resumen» sin solaparse a 320, 390, 500, 700, 741, 768 y 1280 px; revisados Explorar, Mediciones y Edificios 3D en vistas 2D/3D, buscador y ayuda, menú de Mediciones, selector de mapa base, tabla del Resumen y selección de edificio con atributos.
- Pendiente: revisión humana de la PR y confirmación visual del mantenedor; no se ha integrado ni aprobado la PR desde esta sesión.
- PR: se abrirá hacia `master` enlazando el Issue #131; no se integra ni se aprueba desde esta sesión.
- Siguiente paso: revisar visualmente la PR #131 y continuar con el siguiente Issue o unidad del backlog.

### Sesión 076

- Fecha: 2026-12-14
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: registrar la validación independiente L2 y la aceptación de `selector-mapas-base-visor`.
- Resultado: el mantenedor confirma la validación independiente L2 de la PR #129 (integrada en `master` como `887f554`); `selector-mapas-base-visor` pasa a `accepted` en `feature_list.json` y se actualiza `docs/specs/selector-mapas-base-visor.md`. Issue #128 cerrado.
- Pendiente: registro de licencias de Catastro, MDT02 y PNOA; decisión sobre la dirección postal vía CartoCiudad; selección de la siguiente unidad del backlog.
- Siguiente paso: continuar con la siguiente feature dependency-ready del backlog o los pendientes de licencias.

### Sesión 075

- Fecha: 2026-12-14
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: registrar la integración de la PR #129 del selector de mapas base en `master`.
- Resultado: PR #129 integrada por el mantenedor en `master` como `887f554` (2026-12-14). La feature `selector-mapas-base-visor` permanece en estado `passing` en `feature_list.json`; la validación independiente L2 en sesión distinta y el paso a `accepted` siguen pendientes. Issue #128 abierto con la validación como tarea pendiente.
- Pendiente: validación independiente L2 y `accepted`; registro de licencias de Catastro, MDT02 y PNOA; decisión sobre la dirección postal vía CartoCiudad.
- Siguiente paso: validación independiente L2 del selector de mapas base.

### Sesión 074

- Fecha: 2026-12-14
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: añadir en el visor un selector de mapa base disponible en Explorar y en todas las aplicaciones, en vistas 2D y 3D, con PNOA, OpenStreetMap y Mapa Base IGN/CNIG.
- Rama: `feat/mapas-base-visor`, creada desde `origin/master` (`a58ce0d`). Issue #128. Especificación: `docs/specs/selector-mapas-base-visor.md`. Nivel L2 por integrar servicios externos y documentar licencias y atribuciones; sin `build-brief` por alcance claro y solicitud directa del mantenedor.
- Implementado: `src/viewer-basemaps.ts` centraliza `BASEMAPS`, `BASEMAP_IDS`, `DEFAULT_BASEMAP_ID`, `getBasemap`, `getBasemapSource`, `applyBasemap`, `renderBasemapToggle`, `renderBasemapPanel` y `setupBasemapSelector`; `src/viewer-sources.ts` añade `OSM_TILES_URL` e `IGN_BASE_WMTS_URL`; `src/viewer.ts` crea la capa/fuente `base-map` con PNOA por defecto, inserta el botón `#basemap-toggle` en la barra y el panel `#basemap-panel` en `.viewer-tool-stack`, coordina la apertura y cierre con buscador, menús y Resumen LOD1, mantiene la selección al cambiar de vista y difiere la aplicación de la fuente elegida a `style.load`/`load` si el estilo aún no está cargado. La atribución visible pasa a ser dinámica por fuente activa: se retira PNOA del `customAttribution` LOD1 y Teselas 3D PNOA solo se muestra en vista 3D; `src/style.css` añade estilos responsive y de foco; `src/apps.ts` actualiza las fichas de Mediciones y Edificios 3D con fuentes, licencias y atribuciones.
- Fuentes verificadas: PNOA WMS (`OI.OrthoimageCoverage`, CC BY 4.0 IGN/SCNE), OpenStreetMap Standard Tile Layer (`tile.openstreetmap.org`, ODbL 1.0, © OpenStreetMap contributors, política de uso de teselas OSM) y WMTS `ign-base` del IGN/CNIG (`IGNBaseTodo`, `GoogleMapsCompatible`, CC BY 4.0). Teselas OSM e IGN devolvieron HTTP 200 `image/png` e `image/jpeg`; PNOA WMS carga teselas 200.
- Pruebas: nuevo `src/viewer-basemaps.test.ts` y ampliaciones en `src/viewer.test.ts` y `src/viewer-lod1.test.ts`; `npm run check` con 166 tests en verde en 18 ficheros (antes 156 en 17). Gates Python: `ruff check`, `ruff format --check`, `mypy src` y `pytest` (56 tests) en verde; `npm run build` y `./init.sh` correctos.
- Verificación en navegador: Explorar 2D con PNOA por defecto y atribución PNOA; Mediciones 2D con herramienta de distancia activa conserva herramienta, contexto y vértice al cambiar a Mapa Base IGN; OSM carga teselas de `tile.openstreetmap.org`; en 3D se carga el WMTS `ign-base` y la atribución muestra Teselas 3D PNOA solo en 3D; en Edificios 3D (LOD1) se conservan edificios, paneles y temática con OSM e IGN y la atribución muestra LOD1 + fuente activa sin PNOA residual; paneles apilados sin superposición (barra 68–120, panel de mapa base 127–319, panel Edificios desde 327; en Mediciones el contexto desde 334) y coordinación con buscador, menús y Resumen; teclado Enter/Espacio/Escape con foco visible y retorno al botón, clic exterior cierra; responsive comprobado a 320, 375, 700 y 1280 px sin desbordamiento horizontal y con opciones de 49 px de alto; consola sin errores. Se corrigió el error «Style is not done loading» al elegir mapa base antes de cargar el estilo, verificando después que la selección temprana de IGN carga sus teselas sin errores.
- Pendiente: validación independiente L2 en sesión distinta antes de `accepted`; registro de licencias de Catastro, MDT02 y PNOA; decisión sobre la dirección postal vía CartoCiudad.
- PR: se abrirá hacia `master` con el Issue #128; no se integra ni se aprueba desde esta sesión.
- Siguiente paso: revisión visual y validación independiente L2 de la PR del selector de mapas base.

### Sesión 073

- Fecha: 2026-12-14
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: registrar la validación aceptada del piloto LOD1 del Noroeste.
- Rama: `feat/lod1-noroeste-piloto` (PR #127 abierta, sin integrar). Issue #126.
- Resultado: el mantenedor confirma la validación independiente L2 y la revisión visual; `lod1-noroeste-piloto` pasa a `accepted` en `feature_list.json`, con la especificación `docs/specs/lod1-noroeste-piloto.md` actualizada.
- Pendiente: registro de licencias de Catastro, MDT02 y PNOA; decisión sobre la dirección postal vía CartoCiudad; integración de la PR #127 por el mantenedor.
- PR: [#127](https://github.com/sigdeletras/qurtuba-geohub/pull/127), abierta hacia `master`; no se integra ni se aprueba desde esta sesión.
- Siguiente paso: revisión e integración de la PR #127 por el mantenedor y planificación de las licencias pendientes.

### Sesión 072

- Fecha: 2026-12-14
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: corregir la superposición del buscador y de los menús desplegables de herramientas sobre los paneles contextuales (por ejemplo, el panel «Edificios»), detectada en revisión visual del mantenedor.
- Rama: `feat/lod1-noroeste-piloto` (PR #127 abierta, sin integrar). Issue #126. Especificación actualizada: `docs/specs/lod1-noroeste-piloto.md`.
- Implementado: `src/viewer.ts` agrupa buscador, menús desplegables, resultado seleccionado y paneles contextuales (mediciones, consulta y `#lod1-selection`) en `.viewer-tool-stack`, dentro de `.viewer-tool-dock` y bajo la barra de herramientas. En `src/style.css` se elimina el posicionamiento absoluto de `.viewer-search` y `.viewer-menu-panels` y pasan a fluir en la pila con separación vertical; `.viewer-tools` y `.viewer-tool-stack` limitan su alto al mapa con desplazamiento vertical interno si el contenido no cabe. Así las opciones de las herramientas no tapan el panel de edificios ni los paneles de mediciones o consulta en ninguna aplicación.
- Pruebas: nueva prueba de estructura de la pila en `src/viewer.test.ts` y ampliación de la prueba de layout 2D en `src/viewer-lod1.test.ts`; `npm run check` con 156 tests en verde en 17 ficheros. Gates Python sin cambios (56 tests).
- Verificación: `ruff check`, `ruff format --check`, `mypy` strict, `pytest` (56 tests), `npm run check` (156 tests), `npm run build` y `./init.sh` correctos.
- Pendiente: confirmación visual del mantenedor del nuevo apilado sin superposiciones; validación independiente L2 en sesión distinta antes de `accepted`; registro de licencias de Catastro, MDT02 y PNOA.
- PR: [#127](https://github.com/sigdeletras/qurtuba-geohub/pull/127), abierta hacia `master`; no se integra ni se aprueba desde esta sesión.
- Siguiente paso: revisar visualmente el buscador y los menús con los paneles abiertos y completar la validación independiente L2.

### Sesión 071

- Fecha: 2026-12-14
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: hacer que los paneles «Edificios» y «Resumen» se plieguen y desplieguen de forma independiente desde la barra de herramientas, eliminar el desplegable «Edificios» que se superponía al panel «Edificio seleccionado» y mostrar la capa LOD1 también en la vista 2D como capa plana en vista cenital.
- Rama: `feat/lod1-noroeste-piloto` (PR #127 abierta, sin integrar). Issue #126. Especificación actualizada: `docs/specs/lod1-noroeste-piloto.md`.
- Paneles independientes: `src/viewer.ts` sustituye el grupo desplegable de «Edificios» por un botón de barra `#lod1-panel-toggle` (icono de edificio, `aria-controls="lod1-selection"`, `aria-expanded` sincronizado) y deja de renderizar `#menu-edificios`; se elimina `#lod1-select-toggle` y la herramienta «Seleccionar» del menú. `createLod1SelectionPanel` (`src/viewer-lod1.ts`) gestiona `enabled` y `openState` con `setOpen`/`isOpen`, de modo que `show()` ya no fuerza la apertura, plegar no borra la selección ni la temática y el estado se conserva al cambiar de vista. Abrir o cerrar «Resumen» ya no cierra «Edificios» y ambos pueden mostrarse a la vez; se mantiene la coordinación con el buscador y el cierre con Escape/foco.
- Capa LOD1 en 2D: `createLod1Layer` admite la opción `extruded` (verdadero por defecto) y en 2D se pasa `false`, de modo que se dibuja plano en vista cenital con las mismas temáticas, leyenda y colores. La aplicación `edificios-noroeste` carga el LOD1 también al abrir o cambiar a 2D (incluida la apertura directa con `view=2d`), mantiene la selección por clic y la deselección por clic fuera en 2D y 3D, reconstruye la capa al alternar 2D/3D con guardas de carrera y muestra el botón «Edificios» y «Resumen» en ambas vistas. `src/apps.ts` actualiza la ficha y el estado informa de la vista cenital.
- Pruebas: 3 pruebas frontend nuevas (capa plana con `extruded: false`, layout 2D con Edificios/Resumen y sin desplegable de selección, y plegado/desplegado independiente de ambos paneles); `npm run check` con 155 tests en verde en 17 ficheros. Gates Python sin cambios (56 tests).
- Documentación: actualizados `docs/specs/lod1-noroeste-piloto.md` (escenarios 5, 7, 8 y 9, sección del visor, verificación y checklist) y `feature_list.json`.
- Verificación: `ruff check`, `ruff format --check`, `mypy` strict, `pytest` (56 tests), `npm run check` (155 tests), `npm run build` y `./init.sh` correctos.
- Sustituye comportamiento anterior: la vista 2D ocultaba la capa LOD1 y el panel «Resumen» cerraba los menús abiertos; ahora la capa 2D es cenital y los paneles son independientes.
- Pendiente: confirmación visual del mantenedor de los paneles plegables y de la capa LOD1 en vista cenital 2D; validación independiente L2 en sesión distinta antes de `accepted`; registro de licencias de Catastro, MDT02 y PNOA.
- PR: [#127](https://github.com/sigdeletras/qurtuba-geohub/pull/127), abierta hacia `master`; no se integra ni se aprueba desde esta sesión.
- Siguiente paso: revisar visualmente los paneles y la vista 2D cenital, y completar la validación independiente L2.

### Sesión 070

- Fecha: 2026-12-14
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: añadir al piloto LOD1 del Noroeste un panel de resumen estadístico de los edificios visibles en el mapa que se actualiza al hacer zoom o desplazar la vista, sin dependencias nuevas ni peticiones al servidor.
- Rama: `feat/lod1-noroeste-piloto` (PR #127 abierta, sin integrar). Issue #126. Especificación actualizada: `docs/specs/lod1-noroeste-piloto.md`.
- Implementado: `src/viewer-lod1-stats.ts` calcula el centro de la envolvente de la huella por edificio, filtra los edificios publicados dentro de `map.getBounds()`, obtiene KPIs (edificios visibles y % del piloto, viviendas totales y mediana, altura mediana y máxima) y reutiliza los tramos cuantílicos del mapa para viviendas y la rampa BuPu para la fecha de edición. El panel flotante independiente se abre con el botón «Resumen» de la barra, se presenta a la derecha en escritorio y como hoja inferior en móvil, se cierra con botón o Escape devolviendo el foco y se coordina con menús y buscador.
- Gráficos y accesibilidad: barras horizontales CSS de uso ordenadas por recuento con los colores del mapa; barras verticales SVG de viviendas con los tramos del mapa incluida «0 viviendas» y «Sin dato»; histograma anual SVG de fecha de edición del rango publicado (2001–2026) con aviso de fecha administrativa del Catastro y no de construcción; tablas de datos equivalentes en `<details>`, estado vacío, mensajes de carga/error y nota que excluye los 7 edificios sin altimetría y aclara que no es una estadística oficial.
- Integración en `src/viewer.ts`: carga perezosa compartida del GeoJSON también desde 2D, actualización en `moveend`/`zoomend` solo con el panel abierto y sin peticiones adicionales; `src/style.css` con estilos responsive y `src/apps.ts` con la ficha actualizada. Las funciones puras de escalas y color de edición se extraen a `src/viewer-lod1-scale.ts` (reexportadas por `viewer-lod1.ts`) para que el resumen no arrastre deck.gl al bundle inicial y la vista 3D mantenga su carga bajo demanda. Sin dependencias nuevas.
- Pruebas: nuevo `src/viewer-lod1-stats.test.ts` con 6 tests (centro de huella, filtrado, KPIs/medianas, tramos, edición, estados, interacción y ausencia del control fuera de LOD1); `npm run check` con 152 tests en verde. Gates Python sin cambios funcionales (56 tests).
- Documentación: actualizados esta sesión, `feature_list.json` y `docs/specs/lod1-noroeste-piloto.md`.
- Verificación: `ruff check`, `ruff format --check`, `mypy` strict, `pytest` (56 tests), `npm run check` (152 tests), `npm run build` y `./init.sh` correctos.
- Pendiente: confirmación visual del mantenedor del panel «Resumen» en escritorio y móvil y de su actualización al mover o acercar el mapa; validación independiente L2 en sesión distinta antes de `accepted`; registro de licencias de Catastro, MDT02 y PNOA.
- PR: [#127](https://github.com/sigdeletras/qurtuba-geohub/pull/127), abierta hacia `master`; no se integra ni se aprueba desde esta sesión.
- Siguiente paso: revisar visualmente el resumen y el resto del piloto y completar la validación independiente L2.

### Sesión 069

- Fecha: 2026-12-14
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: añadir tres mejoras solicitadas al piloto LOD1 del Noroeste: deseleccionar haciendo clic fuera de los edificios o con botón de limpiar, enlazar la referencia catastral y la imagen de fachada, y una temática por fecha de edición con cuantiles y rampa distinta.
- Rama: `feat/lod1-noroeste-piloto` (PR #127 abierta, sin integrar). Issue #126. Especificación actualizada: `docs/specs/lod1-noroeste-piloto.md`.
- Fecha de edición: se usa `beginLifespanVersion` del `Building` del GML oficial `A.ES.SDGC.BU.14900.building.gml` (fecha administrativa de edición; no se usa `dateOfConstruction` por años incompletos o anómalos).
- Insumo `Building_INSPIRE.gpkg` enriquecido desde el GML por `localId` con tres columnas nuevas: `beginLifespanVersion` (fecha ISO), `sedecatastro_url` (`externalReference` → `informationSystem`) y `facade_image_url` (`documentLink`, normalizado de `http://` a `https://`); 37.850 edificios emparejados, 0 valores ausentes. Nuevo sha256 `4d36738293d15dd4defe8a15989153e4f3c83bea8219af4c5a55c581d8bc13e7`, 35.274.752 bytes (sustituye al anterior `957e4394…0738`).
- Pipeline versión `0.3.0`: nuevas columnas obligatorias en `BUILDING_REQUIRED_COLUMNS`, propiedades publicadas `edit_date`, `cadastre_url` y `facade_image_url`; fechas fuera de formato ISO y URLs no `http(s)` se publican como `null`. Pruebas añadidas para columnas ausentes y valores inválidos.
- Resultado sobre los insumos reales: 1.377 candidatos, 1.370 edificios con volumen, 7 excluidos; 6.722 partes enlazadas, 5.689 elegibles y 1.033 excluidas (`missing_height` 945, `missing_base_z` 88); `parts_sha256` `34b32167…cff4` sin cambios y `buildings_sha256` `4d367382…13e7`. GeoJSON de 1.614.445 bytes con 1.370 features y `content_sha256` `f32862264f769a9e7c0c919c512572a8c92bb37006febbe73ceb81e370f7abe7`; manifiesto con `pipeline_version` `0.3.0`.
- Fecha de edición en el piloto: 1.370 fechas válidas, 397 fechas distintas, años 2001–2026, 0 nulos; 1.370 enlaces de Sede y 1.370 de fachada. Cuantiles brutos `2001, 2001, 2003, 2007, 2012, 2015`, elevados a enteros estrictamente crecientes `2001, 2002, 2003, 2007, 2012, 2015`; tramos `2001` (558), `2002` (9), `2003` (43), `2004–2007` (213), `2008–2012` (176), `2013–2015` (178), `2016–2026` (193). Rampa secuencial fría BuPu (`EDITION_COLORS`) distinta de la rampa cálida de viviendas; color neutro para sin dato.
- Visor: tercera temática «Edición» con leyenda; ficha ampliada a 14 campos (fecha de edición en `DD/MM/YYYY` y «Imagen de fachada»); «Referencia catastral» convertida en enlace a la Sede del Catastro usando `cadastre_url` o, en su defecto, `cadastralParcelUrl()`; fila de fachada enlazada a `facade_image_url`; enlaces con `target="_blank"` y `rel="noopener noreferrer"`. Ajuste posterior tras revisión del mantenedor: eliminado el botón independiente «Abrir en la Sede Electrónica del Catastro» para no duplicar el enlace, que queda solo en «Referencia catastral». Botón renombrado a «Limpiar selección» y deselección al hacer clic en zona sin edificio mediante `map.on("click")` + `overlay.pickObject({ x, y, radius: 0, layerIds: ["lod1-noroeste"] })`.
- Fachada: endpoint `RecuperarFotoFachadaGet` comprobado con respuesta GET 200 `image/jpeg` (96.842 bytes para la referencia de ejemplo) usando User-Agent de navegador; no se descarga, copia ni incrusta en el piloto, solo se enlaza. Riesgo anotado en la especificación junto con la revisión de licencias.
- Dirección postal (evaluación, no integrada): CartoCiudad sigue pendiente de decidir licencia/atribución y caché offline; se documenta en la especificación.
- Verificación: `ruff check`, `ruff format --check`, `mypy` strict y `pytest` (56 tests) en verde; `npm run check` (146 tests), `npm run build` y `./init.sh` correctos.
- Pendiente: confirmación visual del mantenedor (temáticas de viviendas y edición, enlaces a referencia y fachada, clic fuera y botón de limpieza); validación independiente L2 en sesión distinta antes de `accepted`; registro de licencias de Catastro, MDT02 y PNOA, incluida la revisión del enlace externo de fachada.
- PR: [#127](https://github.com/sigdeletras/qurtuba-geohub/pull/127), abierta hacia `master`; no se integra ni se aprueba desde esta sesión.
- Siguiente paso: revisar visualmente los cambios y completar la validación independiente L2.

### Sesión 068

- Fecha: 2026-12-14
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: corregir la unidad del piloto LOD1 del Noroeste para que represente el **Building** catastral y no el BuildingPart, y colorear los volúmenes por uso del edificio.
- Rama: `feat/lod1-noroeste-piloto` (PR #127 abierta, sin integrar). Issue #126. Especificación actualizada: `docs/specs/lod1-noroeste-piloto.md`.
- Motivo: el mantenedor indicó que la información de interés para el usuario final es la del Building y que los colores deben distinguir el uso.
- Insumo nuevo: `Building` no existía en `qurtuba-data` y `BuildingPart` no trae uso. Se descargó el ATOM oficial `A.ES.SDGC.BU.14900.zip` (24 MB; `building.gml` 176 MB; actualizado 2026-08-21; municipio 14900, no 14021) y se convirtió a `qurtuba-data/Building_INSPIRE.gpkg`, capa `building`: 37.850 edificios, EPSG:25830, sha256 `957e43946324c8675c83bc9b6f55c2c50a80cb9da79851e7e249f3f81ced0738`. Reutilización gratuita citando a la D.G. del Catastro.
- Modelo: un volumen por edificio. Huella y atributos de `Building`; altura agregada de sus `BuildingPart` enlazadas por `catastro_ref = localId`: `base_z` mínimo, `top_z` máximo, `height_m = top_z − base_z`, plantas máximas y calidad `baja` si alguna parte elegible lo es. Los edificios sin ninguna parte elegible salen con `no_eligible_part` (o `no_parts`) a la capa de excluidos.
- Colores: solo por uso (`residential`, `retail`, `office`, `public_services`, `industrial`, `agriculture`, `unknown`), con leyenda de 7 categorías en el panel. La calidad de altura se conserva únicamente en la ficha.
- Resultado sobre los insumos reales: 1.377 edificios candidatos, 1.370 con volumen y 7 excluidos (`no_eligible_part` 7); 6.722 partes enlazadas, 5.689 elegibles y 1.033 excluidas (`missing_height` 945, `missing_base_z` 88). Usos: residencial 1.286, servicios públicos 39, industrial 19, comercio 16, oficinas 5, sin uso 5. GeoJSON de 1.222.625 bytes con 1.370 features; `content_sha256` `924dd2d1e9ac10856c2c70e85b7cd2b7d68ad0ec2f761947e342065cbbca117b`. GeoPackage derivado de 6,8 MB con capas `lod1_buildings`, `lod1_buildings_excluded` y `lod1_parts`.
- Geometría: todas las huellas de `Building` llegan como `MultiPolygon`; los de un solo polígono se normalizan a `Polygon` en el GeoJSON y el resto se publica como `MultiPolygon`.
- Corrección tras la prueba visual del mantenedor: deck.gl `SolidPolygonLayer` fallaba al recibir un `MultiPolygon` anidado en `getPolygon`; `createLod1Layer` descompone cada `MultiPolygon` en polígonos de render que comparten `building_id`, manteniendo color, selección y ficha por edificio. Prueba añadida.
- Ajustes solicitados por el mantenedor: color de selección cian (`SELECTED_FILL = [0, 229, 255, 245]`) para distinguirlo del comercio naranja; eliminados de la ficha «Identificador INSPIRE» y «Estado de conservación» (quedan 12 campos); temática conmutable «Uso» / «Viviendas» con 7 clases por cuantiles sobre `dwellings`; ajuste posterior: los edificios con 0 viviendas se separan en su propia clase y color, y los cuantiles se calculan sobre los edificios con al menos una vivienda (publicación actual: cortes `1, 2, 3, 4, 13, 20`; tramos `1, 2, 3, 4, 5–13, 14–20, 21–319`, más `0 viviendas`; color neutro para sin dato); enlace a la Sede Electrónica del Catastro para la parcela seleccionada con `cadastralParcelUrl()`.
- Dirección postal (evaluación, no integrada): CartoCiudad responde en `https://cartociudad.es/geocoder/api/geocoder/reverseGeocode?lon=…&lat=…` y `…/find?q=<RC>&type=refcatastral` con dirección, CP y referencia catastral (probado con RC `1249401UG4914N`: calle Isla Graciosa 1, 14011 Córdoba); `api.cartociudad.es` no resuelve y `Consulta_DNPRC` del Catastro devolvió `LA PROVINCIA NO EXISTE`. No se integra sin decidir licencia/atribución y una caché versionada que mantenga el build offline y determinista; se propone enriquecimiento en pipeline con fuente cacheada, no peticiones desde el navegador.
- Visor: `src/viewer-lod1.ts` con ficha de 12 campos, temática y enlace al Catastro; `src/viewer-lod1-legend.ts` con paleta de selección, uso y viviendas; `src/viewer.ts` con botones de temática y leyenda dinámica; `src/style.css` y textos de `src/apps.ts` actualizados.
- Verificación: `ruff check`, `ruff format --check`, `mypy` strict y `pytest` (54 tests) en verde; `npm run check` (144 tests) y `npm run build` correctos; `./init.sh` completo.
- Pendiente: confirmar en local la temática de viviendas y el enlace al Catastro; validación independiente L2 en sesión distinta antes de `accepted`; registro de licencias de Catastro, MDT02 y PNOA; decidir sobre la integración de direcciones postales con CartoCiudad.
- PR: [#127](https://github.com/sigdeletras/qurtuba-geohub/pull/127), abierta hacia `master`; no se integra ni se aprueba desde esta sesión.
- Siguiente paso: revisar visualmente el piloto y completar la validación independiente L2.

### Sesión 067

- Fecha: 2026-12-14
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: generar y publicar un piloto LOD1 del 05 Distrito NOROESTE desde `BuildingPart_MDT02.gpkg`, con volúmenes extruidos y consulta de atributos en el visor estático, como rebanada vertical del flujo completo.
- Rama: `feat/lod1-noroeste-piloto`, creada desde `master` (`ed8df4f`) con `./init.sh` ejecutado antes de los cambios funcionales. Issue #126. Especificación: `docs/specs/lod1-noroeste-piloto.md`.
- Nivel y alcance: L2. La unidad `lod1-noroeste-piloto` no cierra `lod1-buildingpart`, `lod1-catastral` ni `lod1-interactivo`; mantiene `vertical_datum_status: unverified` y `license_status: pending`.
- Delimitación: polígono manual de trabajo en `data-pipeline/sources/lod1/noroeste-boundary.geojson` (EPSG:4326, 10 vértices, 2.088.720,5 m²), simplificado a partir del contorno consultado del distrito; no es el límite administrativo oficial y el recurso consultado no se redistribuye porque no declaraba licencia. Recorte determinista por centroide de la huella en EPSG:25830.
- Pipeline: módulo `data-pipeline/src/qurtuba_geohub_data/lod1/` con comando `qurtuba-build-lod1-pilot`; dependencias `geopandas`, `pyogrio`, `pyproj` y `shapely` fijadas en `uv.lock`; GeoPackage derivado en `data-pipeline/out/lod1/` (ignorado por Git) y publicación estática en `public/data/lod1/`.
- Resultado sobre el insumo real: 6.715 candidatos, 5.684 elegibles y 1.031 excluidos (`missing_height` 943, `missing_base_z` 88); `source_sha256` 34b321673542a494f4519a07996fc2597b8439d2d751dea73e5a5f149114cff4 sin cambios antes y después. GeoJSON de 3.009.567 bytes con 5.684 features, 356 con patios y coordenadas de 6 decimales; `content_sha256` 44199616ed4daf042fd7da34d3b85b4c245484e5cbdd4d9648ec439193f245e3.
- Visor: nueva aplicación `edificios-noroeste` («Edificios 3D») con vista inicial 3D y menú «Edificios»; `src/viewer-lod1.ts` carga el GeoJSON, crea una `PolygonLayer` extruida por `height_m` y gestiona selección, resaltado y panel de ocho atributos. Esa aplicación no instancia el `Tile3DLayer` del PNOA 3D y la escena combinada sigue bloqueada. La inicialización 3D pasa de `load` a `style.load` con guarda para no depender de las teselas ráster externas.
- Verificación: gates Python (`ruff check`, `ruff format --check`, `mypy` strict y 49 tests), `npm run check` (138 tests), `npm run build` y `./init.sh` en verde. Comprobación en navegador embebido: el GeoJSON y el manifiesto se sirven con 200 y los recuentos esperados, sin peticiones a `servicios3d.idee.es` y con la consola limpia.
- Comprobación visual (mantenedor, 2026-12-14): el navegador embebido no generaba frames con la ventana no visible (`requestAnimationFrame` detenido), de modo que MapLibre no disparaba `style.load` ni deck.gl pintaba; el mantenedor verificó la escena en el panel con la ventana visible. Volúmenes visibles sobre la ortofoto en dos tonos por calidad, selección con resaltado y panel de ocho atributos, limpieza y reinicio de la selección, cambio a 2D sin volúmenes y recarga al volver a 3D, sin escena PNOA 3D.
- Pendiente: completar la validación independiente L2 en sesión distinta y registrar la reutilización de Catastro, MDT02 y PNOA antes de presentar el piloto como publicación municipal.
- PR: [#127](https://github.com/sigdeletras/qurtuba-geohub/pull/127), abierta hacia `master` sobre el commit `c752d77`; no se integra ni se aprueba desde esta sesión.
- Siguiente paso: esperar la revisión humana y la validación independiente L2; tras ella, pasar la unidad a `accepted`.

### Sesión 066

- Fecha: 2026-12-14
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: registrar la integración de las PR #117 y #124, verificar la publicación en GitHub Pages y depurar ramas, worktrees y caches del repositorio.
- Integración: PR #117 «visualizar el flujo de desarrollo animado» mergeada en `master` (`920a37b`, 12:00); PR #124 «blindar el hook de pre-commit y documentar el flujo de revisión» mergeada en `master` (`4025cf6`, 12:25), con Issue #123 y el procedimiento `docs/development/review-and-fix-flow.md`. Sin dependencias nuevas ni cambios de arquitectura.
- Producción: el workflow «Deploy to GitHub Pages» finalizó correctamente sobre `4025cf6`; `https://sigdeletras.com/qurtuba-geohub/` responde 200 y «Cómo se construye» carga `buildProcess-BinvQMwf.js`, que incluye el flujo animado.
- Verificación: CI en verde en ambas PR; `npm run check` (123 tests), `npm run build` y `uv run --directory data-pipeline pre-commit run --all-files` en local; prueba del hook desde un worktree enlazado comprobando que `INSTALL_PYTHON` apunta al repositorio principal.
- Depuración: 44 ramas remotas reducidas a 4 y 20 locales a 1, conservando solo `master` y las ramas de PR abiertas; 3 worktrees temporales retirados; 2 stashes exportados a parches y descartados; caches de Actions reducidas de 1,04 GB a 88,8 MB; `git gc` dejó los objetos sueltos a cero.
- Pendiente: revisar e integrar, en su caso, #122 (documentación de continuidad) y #112 (ideas), ambas con CI en verde; activar «delete branch on merge» para evitar la reacumulación de ramas; completar la revisión visual responsive y de accesibilidad de #117 si no se ha registrado.
- Siguiente paso: cerrar la revisión humana de las PR abiertas y seleccionar la siguiente unidad de `feature_list.json`.

### Sesión 062

- Fecha: 2026-12-12
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: analizar la capa `BuildingPart` enriquecida y especificar el LOD1 volumétrico con cotas absolutas `base_z`/`top_z`, sin generar geometría ni alterar los datos de origen.
- Rama: `docs/lod1-buildingpart`, creada desde `origin/master` (`f3dc3cd`). Sin cambios de código de producto, datos ni dependencias.
- Insumo verificado: `qurtuba-data/BuildingPart_MDT02.gpkg`, capa `buildingpart_mdt02`, 155.670 polígonos 2D en EPSG:25830, todos válidos, sin Z, 1.357.265 vértices y 4.568 polígonos con patios. Altimetría completa en 136.039 elementos (87,4 %); 19.631 sin `height_m` o `base_z`; `top_z` coherente con `base_z + height_m` (máximo 0,001 m). Se identificaron 7 pares de huellas exactamente duplicadas, 23 polígonos menores de 0,01 m² y un máximo de 121.399,7 m².
- Completado: alta de la feature L2 `lod1-buildingpart` en `feature_list.json`; especificación `docs/specs/lod1-buildingpart.md` con contrato de entrada, elegibilidad, extrusión, patios, duplicados, salidas GeoPackage/GLB/3D Tiles, puerta de datum vertical, licencias, QA y criterios de aceptación. `lod1-catastral` se reorienta a la publicación en la zona piloto y pasa a depender de `lod1-buildingpart`.
- Decisiones propuestas: unidad geométrica `BuildingPart`; exigir `height_m`, `base_z` y `top_z` válidos y `top_z > base_z`; no inventar alturas; incluir calidad `baja` con banderas y no aplicar umbral por defecto; conservar todos los registros y resolver duplicados solo en la malla; GeoPackage como intermedio de validación y 3D Tiles 1.1 como publicación; bloqueo de la escena combinada con PNOA mientras el datum vertical no se valide empíricamente.
- Verificación: `feature_list.json` valida como JSON; `git diff --check` sin errores; no se ejecutan tests de código porque no hay cambios funcionales. La comprobación de enlaces y la revisión humana de la especificación quedan pendientes.
- Riesgos conocidos: el datum vertical de MDT02 frente a PNOA 3D Tiles sigue sin verificar; las licencias de Catastro, MDT02 y PNOA deben registrarse antes de publicar; no hay áreas demostrativas definidas; las nuevas dependencias geoespaciales y el volumen de teselas requieren aprobación y control de tamaño.
- Actualización: la rama se fusiona con `origin/master` (`a9f8152`) para incorporar los cambios de IA, «Cómo se construye» y la integración de Cuaderno y Origen; el conflicto de este registro se resuelve renumerando esta sesión como 064. Issue de trazabilidad: #118.
- PR: [#119](https://github.com/sigdeletras/qurtuba-geohub/pull/119), integrada en `master` mediante merge `f7e11df` del 2026-12-14; CI `quality` en verde.
- Integración: la especificación, la unidad de backlog y este registro están en `master` desde `f7e11df`. `lod1-buildingpart` permanece `not_started` porque no hay implementación; la validación independiente L2 se aplicará sobre el código cuando exista.
- Siguiente paso: decisión humana sobre el alcance y la especificación, valoración de un ADR para el formato de publicación y la puerta de datum vertical, y autorización explícita para iniciar la implementación por fases. No implementar hasta entonces.

### Sesión 063

- Fecha: 2026-12-13
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Objetivo: reorganizar el apartado 03 — Laboratorio para presentar las tres líneas de IA de Qurtuba, con Desarrollo agéntico como línea principal, y centrar «Cómo se construye Qurtuba» exclusivamente en el desarrollo agéntico.
- Rama de implementación: `feat/ia-en-qurtuba`. Issue #113. Especificación: `docs/specs/ia-en-qurtuba.md`.
- Implementación integrada mediante PR #114, merge `398ed571e519311da8e71f9b292d52e641676f55`. El apartado 03 pasa a titularse «IA en Qurtuba» y distingue desarrollo agéntico, IA aplicada a SIG y análisis geográfico, e IA integrada en la plataforma como línea exploratoria. Se retiró «Otras líneas de IA» de la página secundaria.
- Documentación y pruebas actualizadas: especificación de la página secundaria, `CONTEXT.md`, `docs/build-brief.md`, `README.md`, `feature_list.json` y pruebas de ambas páginas. Sin cambios en ADR, arquitectura ni dependencias.
- Validación: CI de GitHub Actions en verde; `npm run check` y `npm run build` completados correctamente.
- Pendiente: revisión manual responsive y de accesibilidad (teclado, foco, contraste y desbordamientos). La feature `ia-en-qurtuba` permanece en estado `passing` según el quality gate automatizado; no considerar cerrada la revisión visual/manual hasta completarla.

### Sesión 064

- Fecha: 2026-12-13
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Objetivo: implementar la página secundaria «Cómo se construye Qurtuba» conforme a la especificación aprobada en la PR #110.
- Rama: `feat/como-se-construye-qurtuba`, creada desde `master` (`098ea6b`). Issue #109. Feature `como-se-construye-qurtuba`.
- Implementación: página estática `como-se-construye.html`, módulo de renderizado y estilos editoriales reutilizando cabecera y pie compartidos; enlace discreto desde la columna Proyecto del pie. La página explica el ciclo SDD, el entorno de trabajo de agentes, la supervisión humana y la separación entre desarrollo agéntico, IA aplicada a SIG e IA exploratoria en la plataforma.
- Landing y Origen: el Laboratorio se mantiene como espacio de experimentación geoespacial y de IA aplicada a SIG, sin explicaciones de agentes, harness o SDD. Origen deja de mezclar el desarrollo de Qurtuba con la línea profesional de IA aplicada a SIG.
- Pruebas: añadidas pruebas de contenido, navegación y jerarquía editorial; actualizadas las expectativas de portada y Origen. No se pudieron ejecutar comandos locales en este entorno por falta de resolución DNS hacia GitHub. CI remota: `npm run check` y build estático completados correctamente en el run 49080598144 (commit `adae354`).
- Documentación: README enlaza la página pública; `feature_list.json` pasa a `in_progress`. No se modifican ADR, dependencias ni arquitectura.
- Siguiente paso: completar comprobaciones responsive, teclado, foco, contraste y accesibilidad antes de considerar la feature `passing`.

### Sesión 065

- Fecha: 2026-12-12
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: aplicar a Cuaderno y Origen el diseño editorial integrado en la portada, manteniendo contenido, URLs y funcionalidad.
- Rama: `feat/cuaderno-origen-diseno-editorial`, creada desde `master` (`f3dc3cd`). Issue de trazabilidad: #103, como seguimiento L0 de la feature `vision-modelo-plataforma`.
- Implementado: cromo compartido en `src/site-chrome.ts` para cabecera y pie, reutilizado por la portada, Origen y el generador estático de Cuaderno; `src/footer.ts` pasa a reexportar el pie compartido. Cuaderno adopta hero editorial, índice local sticky (Artículos, Etiquetas y Criterio), listado de artículos, nube de etiquetas y cierre oscuro de criterio; la ficha incorpora hero, prosa, ficha lateral con fecha y autoría, acciones de compartir y navegación anterior/siguiente. Origen se reorganiza en hero, índice Trayectoria/Criterio, capítulo de trayectoria en niebla y cierre oscuro con acciones.
- Código: `src/site-chrome.ts`, `src/footer.ts`, `src/app.ts`, `src/origen.ts`, `src/style.css`, `scripts/cuaderno.mjs` y `public/cuaderno.css`. Sin dependencias nuevas ni cambios de arquitectura.
- Pruebas: `npm run check` pasó con 119 tests; `npm run build` y `./init.sh` completaron correctamente. Se actualizaron `src/origen.test.ts` y `scripts/cuaderno.test.ts` para cubrir el cromo compartido, los capítulos de Origen y la nueva estructura de Cuaderno.
- Comprobación en navegador: sin errores de consola ni desbordamiento horizontal en 320, 375 y 768 px; la navegación compartida mantiene objetivos de 44 px y pasa a una fila propia en móvil. Lighthouse de accesibilidad, buenas prácticas y SEO con puntuación 1.0 en el índice de Cuaderno, la ficha de artículo y Origen.
- Corrección posterior (2026-12-14, PR #120): el índice sticky de portada, Cuaderno y Origen ocupa todo el ancho del viewport y adapta fondo, texto, numeración, separadores y anillo de foco al tono del capítulo inferior —papel, burdeos de Laboratorio o verde profundo del cierre—. La lógica compartida vive en `src/chapter-index.ts`; el generador estático del Cuaderno emite un script equivalente. `src/chapter-index.test.ts` cubre la derivación de tono y el scroll-spy. Revisión visual validada por el mantenedor. `npm run check` pasó con 123 tests; `npm run build` y `./init.sh` completaron correctamente.
- Documentación: `DESIGN.md` recoge la composición de Cuaderno y Origen y el cromo compartido; `feature_list.json` registra la evidencia del seguimiento y este archivo resume la sesión.
- PR: la alineación se integró con la PR #107 (merge del 2026-12-12). La corrección del índice sticky se integró mediante la PR [#120](https://github.com/sigdeletras/qurtuba-geohub/pull/120), merge `2b3a663` del 2026-12-14.
- Siguiente paso: ninguna acción pendiente en esta unidad; seleccionar la siguiente feature pendiente del backlog de `feature_list.json`.


### Sesión 059

- Fecha: 2026-12-11
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: implementar la evolución de usabilidad del buscador transversal autorizada por el mantenedor.
- Rama: `feat/buscador-usabilidad-ui`, creada desde `origin/master` (`296a44b`). Issue de trazabilidad: #95. Feature: `buscador-usabilidad-ui`.
- Implementado: buscador como herramienta del toolbar con panel oculto bajo demanda, apertura con foco, cierre con Escape o botón, retorno de foco y coordinación con los menús; ayuda contextual con ejemplos de dirección, portal, referencia catastral, WGS84 y UTM 30N; segunda línea de candidato con tipología legible, CP, contexto territorial y referencia catastral, sin repetir Córdoba ni tratar la etiqueta de dirección de un refcatastral como referencia; ficha compacta del resultado fuera del panel; popup con los datos de CartoCiudad formateados sobre las capas del resultado, con guardas para 3D, mediciones, geometrías nulas, coordenadas 0,0 y punto de consulta.
- Código: `src/geosearch.ts` amplía el contrato con campos opcionales, `meta`, propiedades saneadas y `cartoTypeLabel`/`formatCandidateMeta`; `src/viewer-search.ts` añade apertura/cierre, ayuda, ficha y popup; `src/viewer.ts` reubica el buscador en el toolbar y coordina menús y vista; `src/style.css` incorpora panel, ayuda, botón, ficha y popup responsive.
- Pruebas: `npm run check` pasó con 88 tests; `npm run build` y `./init.sh` completaron correctamente. Se añadieron pruebas de etiquetas, metadatos, prioridad de datos del candidato, filas del popup, handlers de mapa, apertura/cierre del panel y ayuda.
- Comprobación manual en navegador: apertura con foco, cierre con Escape y retorno de foco, ayuda bajo demanda, búsqueda real `calle plata 2` con siete sugerencias y segunda línea enriquecida, selección con cierre del panel y ficha compacta. Quedan para la revisión de la PR la validación visual del popup, los anchos móviles, el lector de pantalla y la no regresión en 3D/mediciones.
- Documentación: actualizados `feature_list.json` (estado `passing` y evidencias) y este registro. La especificación `docs/specs/buscador-usabilidad-ui.md` permanece como contrato.
- PR: pendiente de abrir en esta sesión, hacia `master`. No se integra ni se acepta la feature.
- Siguiente paso: revisar la PR, completar las comprobaciones manuales pendientes y decidir la validación independiente.

### Sesión 058

- Fecha: 2026-12-11
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: planificar la evolución de usabilidad del buscador transversal tras la revisión de la ubicación, la ayuda, los datos de candidato y el popup de resultado.
- Rama: `docs/buscador-usabilidad-ui`, creada desde `origin/master` (`bd02953`). Issue de trazabilidad: #95.
- Decisión de producto: opción B, buscador como herramienta del shell con panel bajo demanda, ayuda contextual, segunda línea de candidato enriquecida y popup con datos formateados de CartoCiudad sobre la geometría.
- Completado: alta de la feature `buscador-usabilidad-ui` en `feature_list.json` (`not_started`, dependiente de `buscador-geolocalizador-transversal`); especificación L1 en `docs/specs/buscador-usabilidad-ui.md` con alcance, escenarios, enfoque técnico, archivos previstos, pruebas, riesgos y checklist; Issue #95 creado con la propuesta y las condiciones de aceptación. Sin cambios de código ni de reglas de geocodificación.
- Verificación: `./init.sh` pasó completo; `npm run check` pasó (78 tests), `npm run build` pasó y `feature_list.json` valida como JSON.
- Integración: PR #96 fusionada en `master` el 2026-12-11 (merge `296a44b`); el Issue #95 permanece abierto para la implementación.
- Dependencia: la feature matriz sigue `in_progress`; la implementación de esta unidad no debe comenzar hasta que pase a `accepted` o el mantenedor autorice explícitamente el solapamiento.
- Siguiente paso: resolver la dependencia de `buscador-geolocalizador-transversal` o autorizar el solapamiento, y después implementar `buscador-usabilidad-ui` en una rama propia con la especificación ya integrada.

### Sesión 057

- Fecha: 2026-12-11
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: corregir la búsqueda por referencia catastral `6250102UG4965S`, que devolvía cero candidatos en el visor.
- Rama: `fix/geosearch-cadastral-resolution-2`, creada desde `origin/master` (`9080ee2`). Issue de trazabilidad: #93.
- Diagnóstico: la consulta `candidates?q=6250102UG4965S&municipio_filter=Córdoba` devuelve un único candidato `type=refcatastral`, `id=6250102UG4965S`, `muni=null`, `muniCode=null`, `refCatastral=CL PLATA 2 CORDOBA (CÓRDOBA)` y coordenadas dentro de la BBOX. La normalización lo descartaba por no poder acreditar municipio. La evidencia previa de la especificación, que atribuía `type=portal` a esta consulta, era incorrecta: ese portal aparece con la consulta textual `calle plata 2`.
- Implementado: aceptación del refcatastral exacto sin municipio solo si su coordenada está en la BBOX; segunda consulta a `candidates` usando la etiqueta de dirección para localizar el portal exacto y preferirlo, con el refcatastral como alternativa; en los candidatos `refcatastral`, la referencia se toma del `id` y `refCatastral` se conserva como etiqueta de dirección. Corregida además la prioridad de coordenadas: una coordenada de propiedad inválida o exterior ya no oculta una geometría `Point` válida, y se mantiene el rechazo de geometrías exteriores. El resultado conserva la etiqueta más completa y no expone la etiqueta de dirección como referencia catastral.
- Evidencia externa: `find?q=6250102UG4965S&id=01.14.MUN_140210037585&type=portal&outputformat=geojson` devuelve `FeatureCollection` con `Point [-4.7503, 37.8879]`; `find` con `type=refcatastral` también devuelve un punto válido. Verificado con peticiones reales desde el entorno de desarrollo: la búsqueda devuelve el portal y su resolución obtiene la geometría.
- Pruebas: `src/geosearch-cadastral.test.ts` ampliado con el flujo de dos pasos, la alternativa refcatastral, el rechazo fuera de la BBOX, la prioridad de la geometría válida y la conservación de etiqueta y referencia. `./init.sh` pasó completo: pre-commit, lint/formato/tipos/tests frontend, gates Python y build estático.
- Documentación: corregida la sección 13 de `docs/specs/buscador-geolocalizador-transversal.md` con las peticiones y respuestas reales y el flujo implementado; actualizados requisito, evidencia y notas de la feature.
- PR abierta: [#94](https://github.com/sigdeletras/qurtuba-geohub/pull/94), única PR de esta corrección, hacia `master`.
- Pendiente: validación independiente L2 en una sesión distinta, comprobación desde el origen publicado y resaltado en el visor 2D/3D. No se marca `accepted`.
- Siguiente paso: revisar la PR #94, ejecutar la validación independiente y, si procede, completar la verificación visual.

### Sesión 056

- Fecha: 2026-12-09
- Objetivo: registrar la confirmación de la URL pública canónica de Cuaderno y la integración de PR #73.
- Completado: confirmada `https://sigdeletras.com/qurtuba-geohub/`, que sustituido `DEFAULT_SITE_URL` en `scripts/cuaderno.mjs`; actualizada la evidencia y las notas de `cuaderno`; registrada la integración de PR #73.
- Estado: `cuaderno` permanece `in_progress`; queda pendiente la revisión manual responsive y de accesibilidad. No se han añadido artículos publicados.
- Siguiente paso: revisar el índice vacío y las vistas de artículo/etiqueta en distintos viewports, además de teclado, foco, contraste y lector de pantalla; después actualizar el estado de aceptación según los resultados.

### Sesión 055

- Fecha: 2026-12-08
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: portar a una rama nueva desde `origin/master` el rediseño de identidad visual, porque el merge del PR #66 solo integró el brief inicial (`a04bdb2`) y `master` había avanzado con #67.
- Completado: rama `docs/identidad-visual-04` creada desde `origin/master` (`10274ac`) con el trabajo recuperado del stash: tablero `docs/design/system/`, seis pantallas en `docs/design/screens/`, fuentes OFL en `docs/design/fonts/`, moodboards `ruta-c-visor.*` y `ruta-c-documento.*`, ADR 0010 propuesto, `brand-brief.md`, `DESIGN.md` y `docs/design/geospatial-viewer-design.md`. Eliminados `ruta-c-laboratorio-abierto.*`, ya sustituidos. `PROGRESS.md` fusionado con la versión de `master`: se conservan sus sesiones 051 y 050 y las nuevas se renumeran como 052 (rediseño), 053 (burdeos) y 054 (ADR). Sin commit.
- Verificación: `npm run check` (37 tests) y `npm run build` en verde; `git diff --check` sin errores; Prettier en los documentos tocados (los avisos de `geospatial-viewer-design.md` y de los moodboards `ruta-a`/`ruta-b` son preexistentes en `master` y no se tocan aquí); inventario de archivos portados comprobado.
- Riesgo conocido: el contenido de #67 (`data-pipeline`, `feature_list.json`, especificación de licencia) se mantiene intacto porque la rama parte de `origin/master`; el ADR 0010 sigue propuesto y pendiente de aprobación con su PR.
- Siguiente paso: revisión del mantenedor, commit y push de `docs/identidad-visual-04`, apertura del PR y, al integrarse, marcar el ADR 0010 como aceptado con su número de PR y merge.

### Sesión 054

- Fecha: 2026-12-08
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: registrar en un ADR la identidad visual aceptada por el mantenedor el 2026-12-08 y cerrar su trazabilidad con el brief y `DESIGN.md`.
- Completado: `docs/adr/0010-identidad-visual.md` redactado como **propuesto** (nombre y escritura, dirección archivo y estratos, verde de señal y burdeos de dominio con sus reglas, neutros, mapa y 3D, paleta de datos, tipografía OFL, motivo y tokens únicos; alternativas A, B, C, 03, un solo acento y segundo acento azul o naranja; restricciones, consecuencias, criterios de aceptación y decisiones no tomadas). `brand-brief.md` (§ encabezado, §11 y §12) y `DESIGN.md` (insumos y pendiente) enlazan al ADR. `PROGRESS.md` actualizado. No se ha modificado código ni se ha hecho commit.
- Verificación: Prettier sobre el ADR y los documentos afectados; `git diff --check` sin errores; enlaces relativos comprobados; `npm run check` (37 tests) y `npm run build` siguen en verde sin cambios de código.
- Riesgo conocido: el ADR queda en estado propuesto; la aprobación formal corresponde al mantenedor con la revisión del PR. Sigue pendiente el contraste sobre PNOA y LOD1 reales.
- Siguiente paso: revisión y aprobación del ADR junto con el PR, y después Issue de implementación de tokens, unidad en `feature_list.json` y especificación en `docs/specs/`.

### Sesión 053

- Fecha: 2026-12-08
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: añadir un segundo color a la identidad visual —un burdeos de dominio— y regenerar los documentos de identidad para validarlo.
- Completado: tokens `--domain`, `--domain-ink`, `--domain-soft` y `--domain-line` (`#8C2340`, `#6F1B32`, `#F5E7EA`, `#DDB4BC`) en el tablero y en `screens.css`. Nueva sección «Segundo eje» en la sección 01 del tablero, con función de cada color, muestras, contrastes (11,18:1, 8,64:1, 9,51:1 y 7,35:1), reglas de uso y separación respecto al error. Dos componentes de ejemplo: marca de dominio y ficha de experimento. Sexta pantalla `screens/laboratorio.html` y su captura, donde el burdeos sitúa el ámbito y el verde sigue en los botones. `brand-brief.md` (§3, §6, §7 con el apartado «Segundo color», §8, §9, §12), `DESIGN.md` y la captura del tablero (1600×7171) actualizados. No se ha modificado código de producto ni se ha hecho commit.
- Verificación: `npm run check` (37 tests) y `npm run build`; Prettier sobre HTML, CSS y Markdown; `git diff --check` sin errores; contrastes recalculados con la fórmula WCAG sobre los pares del brief.
- Riesgo conocido: el burdeos está a 20° de tono del error `#B3261E` y se confunde con él en tamaños pequeños; se separa por uso (el error lleva icono y texto, el vino nunca aparece en estados). Sigue pendiente el contraste sobre PNOA y LOD1 reales.
- Siguiente paso: revisión del mantenedor, commit y push de la rama y decisión sobre el ADR de identidad visual.

### Sesión 052

- Fecha: 2026-12-08
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Objetivo: rehacer la identidad visual con fondo blanco, gama verde propia y un tablero de sistema completo, tras la devolución del mantenedor de que la propuesta anterior no se parecía a las capturas de CARTO.
- Completado: nueva dirección **archivo y estratos** con papel `#FFFFFF`, señal `#0B7A4B`, escala verde 50–900 y motivo de capas finas. Añadido `docs/design/system/` con tablero HTML/CSS y captura (paleta, neutros, estados, datos, mapa, contrastes, tipografías, motivo, componentes, aplicación, medidas y referencias de CARTO). Fuentes OFL autoalojadas en `docs/design/fonts/` (Montserrat, Inter e IBM Plex Mono) con sus licencias. `screens.css` migrado a los tokens blancos y verdes, con radios 4–16 px, sombras suaves, símbolo de marca de tres líneas y recaptura de las cinco pantallas (1600×1000 a 2×). `brand-brief.md` (§7–§12) y `DESIGN.md` reescritos. No se ha modificado código de producto ni se ha hecho commit.
- Verificación: `npm run check` pasa (37 tests) y `npm run build` compila; Prettier aplicado a HTML, CSS y Markdown; `git diff --check` sin errores. Capturas con Chrome headless y fuentes locales.
- Riesgo conocido: el contraste de la señal verde sobre PNOA y LOD1 reales sigue pendiente; el papel blanco con líneas finas exige pantallas bien calibradas; el motivo de estratos debe limitarse a portada, separadores y estados vacíos.
- Siguiente paso: revisión del mantenedor, commit y push de la rama y decisión sobre el ADR de identidad visual.

### Sesión 051

- Fecha: 2026-12-08
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Tipo de esfuerzo: no disponible.
- Objetivo: implementar la feature L2 `licencia-ckan-municipal` tras la aprobación de su especificación.
- Completado: ampliado `registry.py` con los modos `per_resource` y `general_terms`, la validación de `general_license`, el estado `verified_by_general_terms`, las exclusiones y la atribución literal; creado `licenses.py` con `resolve_license()`; migrada la fuente municipal a CC BY 3.0 con evidencia del aviso legal y el recurso «Zonas de carga y descarga» a `verified_by_general_terms` con permisos activados; añadidas 17 pruebas de registro y 7 de resolución; actualizadas las especificaciones de validación y de licencia. Abierta la PR #67.
- Verificación: `./init.sh` completado; 46 tests Python; `ruff check`, `ruff format --check` y `mypy` en verde; `npm run check` (37 tests) y `npm run build` en verde; `qurtuba-validate-registry` valida el registro migrado; pre-commit completo sin errores.
- Riesgo conocido: persiste la revisión jurídica sobre la extensión del aviso legal a todos los ficheros; no se ha localizado la página específica de términos del catálogo. La ficha pública y las 2.028 entradas quedan fuera de esta implementación.
- Siguiente paso: revisar y fusionar la PR #67 y ejecutar la validación independiente L2 en una sesión distinta con `feature-validator` antes de marcar `accepted`.

### Sesión 050

- Fecha: 2026-12-08
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Tipo de esfuerzo: no disponible.
- Objetivo: registrar la feature L2 `licencia-ckan-municipal` y especificar la aplicación de la licencia general CC BY 3.0 del CKAN municipal.
- Completado: añadida la feature a `feature_list.json` con dependencias `registro-fuentes` y `validar-registro-fuentes`; redactada `docs/specs/licencia-ckan-municipal.md` con el contrato `general_terms`, el estado `verified_by_general_terms`, los campos de evidencia, las exclusiones, la resolución de la licencia efectiva, la migración del registro, las pruebas y los riesgos; añadida la excepción de la fuente municipal a `docs/specs/registro-fuentes.md`. No se ha modificado código, registro ni validador.
- Decisión del mantenedor: aprobadas la declaración única de la evidencia en la fuente y el aplazamiento de la representación pública de la licencia a `catalogo-metadatos`.
- Verificación: `feature_list.json` es JSON válido; `git diff --check` sin errores; hooks de pre-commit completos en verde; rama rebasada sobre `master` (`e6ba99d`) con el conflicto de `PROGRESS.md` resuelto y la sesión renumerada para no chocar con las sesiones 047 a 049 del visor.
- Riesgo conocido: la extensión del aviso legal a todos los ficheros del catálogo requiere revisión jurídica; no se ha localizado la página específica de términos del catálogo. La representación pública de la licencia queda para `catalogo-metadatos`.
- Siguiente paso: integrar el PR #62 y después implementar en una rama propia el registro, el validador, la resolución de licencia y las pruebas, con validación independiente L2 antes de marcar `accepted`.

### Sesión 049

- Fecha: 2026-12-08
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Tipo de esfuerzo: no disponible.
- Objetivo: registrar la aceptación formal de `visor-navegacion-compacta` y de su dependencia `aplicaciones-visor`.
- Completado: ambas features pasan a `accepted` en `feature_list.json` con la fecha y la decisión del mantenedor. Actualizados el estado del proyecto, la evidencia y el estado de implementación de las especificaciones. No se ha modificado código.
- Verificación: `feature_list.json` es JSON válido y `git diff --check` no informa de errores. Las implementaciones ya estaban integradas en `master` con CI en verde.
- Riesgo conocido: ninguno nuevo. Se mantiene la limitación documentada sobre el 404 preexistente de `favicon.ico`, fuera del alcance de las features aceptadas.
- Siguiente paso: seleccionar la siguiente feature pendiente cuyas dependencias estén `accepted` según `feature_list.json`.

### Sesión 048

- Fecha: 2026-12-08
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Tipo de esfuerzo: no disponible.
- Objetivo: registrar la integración de la implementación de `visor-navegacion-compacta` en `master`.
- Completado: PR #61 integrada en `master` (merge `a239c71`) con CI `quality` en verde. Actualizados el estado verificable, la evidencia de `feature_list.json` y el estado de implementación de la especificación. No se ha modificado código ni se ha marcado la feature como `accepted`.
- Verificación: `npm run check` (37 tests), `npm run build` y `./init.sh` ya ejecutados en la rama de implementación; CI de la PR #61 en verde; `git diff --check` sin errores.
- Riesgo conocido: la dependencia `aplicaciones-visor` sigue en estado formal `passing` y la validación independiente de esta feature no se ha ejecutado.
- Siguiente paso: confirmar la aceptación de `aplicaciones-visor` y decidir si se ejecuta `feature-validator` o se acepta la feature con la revisión y el merge del mantenedor.

### Sesión 047

- Fecha: 2026-12-08
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Tipo de esfuerzo: no disponible.
- Objetivo: registrar la aceptación del ADR 0009 sobre la licencia de los datos abiertos del CKAN municipal y cerrar su trazabilidad documental.
- Completado: ADR 0009 marcado como aceptado; documentada la licencia CC BY 3.0 del aviso legal, el alcance de 135 datasets y 2.028 recursos del Ayuntamiento, la copia local curada y las exclusiones por datos personales, derechos de terceros y logotipos/escudos. La especificación del catálogo remite ahora al ADR 0009 para la fuente municipal. No se ha modificado código, registro ni validador.
- Verificación: PR #59 integrada en `master` (merge `aa7aeee`) con CI `quality` en verde; `feature_list.json` sin cambios y JSON válido; `git diff --check` sin errores.
- Riesgo conocido: el aviso legal se refiere a «textos» y a derechos del Ayuntamiento; la extensión a todos los ficheros requiere revisión jurídica. No se ha localizado la página específica de términos del catálogo.
- Siguiente paso: registrar la feature de implementación de la política de licencia y su especificación (`verified_by_general_terms`, exclusiones, fichas y pruebas) antes de modificar el registro y el validador.

### Sesión 046

- Fecha: 2026-12-08
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Tipo de esfuerzo: no disponible.
- Objetivo: implementar la feature L1 `visor-navegacion-compacta` en la rama `feat/visor-navegacion-compacta` a partir de la especificación integrada en `master`.
- Completado: modelo de menús en `src/apps.ts` (`MenuHerramientas`, `MENUS`, `Herramienta.menu`, filtrado por vista y validación). Cabecera con marca y franja horizontal de aplicaciones con `aria-current`, scroll y desplazamiento de la activa. Barra única con selector 2D/3D, botones de grupo, paneles desplegables y enlace a la ficha, oculto en Explorar. Controlador de menús con un panel abierto, cierre al elegir herramienta, `Escape` con retorno de foco y clic fuera. Filtrado por vista sin re-renderizar los botones de medición ni tocar los módulos 2D/3D. Retirados la barra de aplicación, el desplegable de aplicaciones y el enlace «Portada» duplicado. Actualizados `src/style.css`, `src/apps.test.ts`, `src/viewer.test.ts`, `CONTEXT.md`, `DESIGN.md` y `docs/design/geospatial-viewer-design.md`.
- Verificación: `npm run check` con lint, formato, tipos y 37 tests correctos; `npm run build` y `./init.sh` completados. CDP en Chromium a 320, 375, 768 y 1280 px sin desbordamiento horizontal, cabecera y barra en una fila, objetivos de 44 px, menús dentro del viewport y sin tapar los controles de MapLibre. Franja estrechada con desplazamiento horizontal y foco sobre la activa. Medición 2D con resultado WGS84, consulta PNOA 3D con coordenada y Z, cambio 2D/3D y cierre con `Escape` y retorno de foco. Lighthouse de accesibilidad 1.0 en portada, visor y ficha; buenas prácticas 0.96 por el 404 preexistente de `favicon.ico`.
- Riesgo conocido: la dependencia `aplicaciones-visor` sigue en estado formal `passing`; el mantenedor debe confirmar su aceptación. La validación independiente de esta feature y el paso a `accepted` quedan pendientes del procedimiento.
- Siguiente paso: revisar la PR de implementación, ejecutar la validación independiente si el mantenedor la considera necesaria y confirmar la aceptación de `aplicaciones-visor`.

### Sesión 045

- Fecha: 2026-12-08
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Tipo de esfuerzo: no disponible.
- Objetivo: analizar y especificar la feature L1 `visor-navegacion-compacta` para reducir la superficie de controles del visor y escalar aplicaciones y herramientas.
- Completado: análisis de la cabecera, la barra de aplicación, la botonera y el comportamiento responsive con la implementación vigente. Creado el Issue #56 con el formulario de mejora. Registrada la feature `visor-navegacion-compacta` en `feature_list.json` y redactada `docs/specs/visor-navegacion-compacta.md` con modelo de menús, escenarios, enfoque técnico, archivos esperados, verificación y riesgos. No se ha modificado código de aplicación.
- Decisiones aceptadas por el mantenedor el 2026-12-08: un solo menú «Mediciones» filtrado por vista; franja de aplicaciones con scroll horizontal y sin botón «Más»; marca como enlace a la portada y retirada del enlace «Portada»; ficha oculta en Explorar. «Capas» y «Ayuda» quedan como ejemplos no implementados.
- Verificación: `feature_list.json` es JSON válido y la especificación respeta la estructura de las specs existentes. La validación funcional queda para la implementación autorizada.
- Riesgo conocido: la dependencia `aplicaciones-visor` está integrada en `master` pero su estado formal es `passing`; el mantenedor debe confirmar su aceptación o autorizar la implementación con ese estado. El desplegable puede tapar el punto de medición; se mitiga cerrando al elegir herramienta y manteniendo el panel contextual fuera del menú.
- Siguiente paso: revisar y aprobar la especificación; después implementar en una rama específica y verificar responsive, teclado y regresiones de medición.

### Sesión 044

- Fecha: 2026-12-08
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Tipo de esfuerzo: no disponible.
- Objetivo: implementar la feature `aplicaciones-visor` tras la aprobación de la especificación y la aceptación de sus dependencias.
- Completado: creado `src/apps.ts` con tipos, herramientas de vista y de operación, registro de Mediciones, configuración de cámara y zoom, validaciones y resolución de la URL. Refactorizado `src/viewer.ts` para recibir la aplicación activa, mostrar el menú de aplicaciones, la barra de contexto, el selector condicional y solo los módulos declarados. Añadidos el estado Explorar y la URL `visor.html?app=mediciones&view=2d|3d`. Creados `ficha.html`, `src/ficha.ts` y `src/ficha-main.ts`; añadida la sección de aplicaciones a la portada. Actualizados `src/style.css`, `vite.config.ts`, `package.json`, `CONTEXT.md`, `DESIGN.md`, `docs/design/geospatial-viewer-design.md` y `docs/specs/aplicaciones-visor.md`. Abierta la PR #55 hacia `master`.
- Decisión: `visor.html` abre Explorar sin herramientas; Mediciones se abre desde la portada, el menú o una URL directa. Cambiar de aplicación recarga la página para evitar estados residuales de mediciones o capas. El ámbito sigue siendo municipal y Planeamiento no se registra.
- Verificación: `npm run check` pasó con 33 tests; `npm run build` y `./init.sh` completos. Comprobación en Chromium con CDP a 320, 375 y 768 px: `scrollWidth` igual a `clientWidth` en portada, Explorar, Mediciones y ficha. Flujo manual: Explorar sin herramientas, Mediciones 2D y 3D, conmutación 2D/3D con ocultación de grupos, aplicación inexistente con retorno a Explorar y mensaje, ficha válida y ficha no encontrada. Lighthouse: accesibilidad 1.0 y buenas prácticas 1.0 en portada y ficha; SEO 0.8 por el `robots.txt` existente, fuera del alcance. Los tests de cálculo 2D y de parsing/formato PNOA siguen pasando sin cambios. CI de la PR #55 en verde.
- Riesgo conocido: no se validaron límites geográficos por área o caja porque dependen de las áreas demostrativas. Ejecutar `./init.sh` requirió Git Bash porque el `bash` de WSL está mal configurado en el entorno local.
- Siguiente paso: revisar la PR #55 y solicitar revisión humana; no fusionar ni marcar `accepted` desde esta sesión.

### Sesión 043

- Fecha: 2026-12-08
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Tipo de esfuerzo: no disponible.
- Objetivo: preparar la entrada y la especificación L1 de la feature `aplicaciones-visor` a partir del Issue #53.
- Completado: creado el Issue #53 y la PR #54 en borrador; registrada la feature `aplicaciones-visor` en `feature_list.json` como `not_started`, dependiente de `visor-toolbar`, `visor-mediciones-2d`, `visor-mediciones-3d-pnoa` y `portada-publica-inicial`; creada `docs/specs/aplicaciones-visor.md` con el modelo de aplicación, herramienta de vista, herramienta de operación, configuración de cámara y zoom, ficha, portada, URL, escenarios, verificación y riesgos. Se confirma que Planeamiento es solo un ejemplo y no se publica. No se ha modificado código de aplicación.
- Verificación: JSON de `feature_list.json` validado; revisión documental contra el Issue #53, `visor-toolbar` (PR #52 integrada), las especificaciones de mediciones, `CONTEXT.md`, `DESIGN.md`, la guía de diseño geoespacial y los ADR 0001/0002/0007. Pendiente la aprobación humana del alcance y los gates de CI.
- Riesgo conocido: las dependencias tienen código integrado pero no están `accepted`; el cambio de `visor.html` a un estado Explorar sin herramientas por defecto requiere confirmación. La especificación no autoriza por sí sola la implementación.
- Siguiente paso: revisar la PR #54 y aprobar `docs/specs/aplicaciones-visor.md`; después implementar en una rama específica cuando las dependencias estén resueltas y el alcance esté autorizado.

### Sesión 042

- Fecha: 2026-12-08
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Tipo de esfuerzo: no disponible.
- Objetivo: implementar la feature `visor-toolbar` según la especificación aprobada.
- Completado: sustituida la presentación por una botonera única con registro explícito de herramientas por vista (`src/viewer.ts`); coordenadas, distancia, longitud y área se activan directamente en 2D y la consulta PNOA en 3D; panel contextual compartido para acciones y resultados. Refactorizado el acoplamiento de interfaz en `src/viewer-measurements-2d.ts` (sin tocar cálculos) y `src/viewer-3d.ts` (sin tocar picking ni formato). Actualizados `src/style.css`, `src/viewer.test.ts` y `src/viewer-3d.test.ts`. Documentadas las especificaciones de medición 2D/3D, selector 2D/3D y `DESIGN.md`; `visor-toolbar` queda `passing`.
- Verificación: `npm run check` pasó con 14 tests; `npm run build` y `./init.sh` completos. Comprobación en Chromium a 320, 375 y 768 px sin desbordamiento ni solapamiento con MapLibre, con objetivos de 44 × 44; activación/cancelación 2D, conservación de resultados al volver de 3D, consulta 3D con `aria-expanded` y cierre con Escape con foco restaurado. Los tests de cálculo 2D y de parsing/formato PNOA siguen pasando sin cambios. CI push #48016432902 y pull_request #48016468640 en verde.
- Riesgo conocido: las dependencias tienen código integrado pero no están `accepted`; `visor-mediciones-3d-pnoa` cambia de presentación y debe revalidarse en la revisión independiente. `npm ci` mostró aviso de versión de Node (v26 local frente a Node 24 declarado), sin fallo de gates.
- Siguiente paso: revisar la PR #52 y, si procede, ejecutar validación independiente; no fusionar ni marcar `accepted` desde esta sesión.

### Sesión 041

- Fecha: 2026-12-08
- Proveedor de IA: DevExpert (OpenCode).
- Modelo: DevExpert Chat.
- Tipo de esfuerzo: no disponible.
- Objetivo: preparar la especificación de la feature `visor-toolbar` a partir del Issue #51.
- Completado: registrada la feature `visor-toolbar` en `feature_list.json` como `not_started`, con dependencias `visor-selector-2d-3d`, `visor-mediciones-2d` y `visor-mediciones-3d-pnoa`; creada `docs/specs/visor-toolbar.md` con alcance L1, modelo explícito de herramientas por vista, estructura de botonera y panel contextual, escenarios, verificación y riesgos. No se ha modificado código de aplicación.
- Verificación: JSON de `feature_list.json` validado; `npm run check` pasó con 13 tests; revisión documental contra el Issue #51, las especificaciones del selector y de mediciones, la guía de diseño y los ADR 0002/0003. Pendiente `./init.sh`/CI y aprobación humana del alcance.
- Riesgo conocido: las dependencias tienen código integrado pero no están `accepted`; `visor-mediciones-3d-pnoa` está `passing` y requerirá revalidación al cambiar su control. La especificación no autoriza por sí sola la implementación.
- Siguiente paso: revisar y aprobar `docs/specs/visor-toolbar.md`; después implementar en una rama específica y entregar una PR.

### Sesión 040

- Fecha: 2026-12-07
- Proveedor de IA: GitHub Copilot (Copilot SDK en VS Code).
- Modelo: no disponible en los metadatos de esta sesión.
- Tipo de esfuerzo: no disponible.
- Objetivo: Implementar la consulta puntual de coordenadas PNOA 3D.
- Completado: se añadió un control exclusivo de vista 3D que lee `info.coordinate`, muestra longitud, latitud y el Z bruto devuelto por PNOA sin unidad ni datum, permite copiar y limpiar, y cancela el estado al volver a 2D.
- Verificación: `npm run check` pasó con 12 tests; `npm run build` pasó; `./init.sh` pasó; comprobación manual local en Chromium confirmó carga 3D, aparición del control y ocultación al volver a 2D.
- Riesgo conocido: la validación independiente inicial pidió endurecer el estado sin intersección; se corrigió y añadió cobertura focalizada. Falta la revalidación independiente final y la aceptación humana/PR.
- Siguiente paso: ejecutar la revalidación independiente, mantener la feature en `passing` hasta el veredicto independiente y preparar la PR hacia `master`.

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

### Sesión 012

- Fecha: 2026-12-06
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: Incorporar un registro interno de proyectos de gemelos digitales urbanos como referencias funcionales y de diseño.
- Completado: se ha preparado la especificación de la feature y el documento Markdown de registro. El recurso será documentación interna, no una página pública de la plataforma.
- Verificación: pendiente de ejecutar tras implementar; los cambios se proponen mediante PR.
- Riesgo conocido: las observaciones sobre proyectos externos deben distinguirse de hipótesis y propuestas; ninguna mejora pasa a ser decisión aprobada automáticamente.
- Siguiente paso: revisar e integrar el PR y comenzar a incorporar referencias concretas.

### Sesión 009

- Fecha: 2026-12-06
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: Incorporar cinco referencias iniciales de gemelos digitales y visores urbanos al registro interno.
- Completado: añadidas las cinco URL facilitadas; documentado el caso de Getafe con información de la publicación de Esri y creadas fichas preliminares para Fuengirola, LVSC, la experiencia mcode y Barcelona Digital Twin.
- Verificación: se consultó la publicación de Getafe; las otras cuatro URL no pudieron inspeccionarse mediante la herramienta de consulta en esta sesión y permanecen pendientes, sin atribuirles capacidades no verificadas.
- Riesgo conocido: completar las fichas pendientes requiere inspección directa de los visores y contraste de documentación técnica.
- Siguiente paso: revisar e integrar el PR; posteriormente realizar una revisión funcional comparativa de los cinco proyectos.

### Sesión 010

- Fecha: 2026-12-06
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: Incorporar el artículo de datos.gob.es sobre gemelos digitales urbanos y datos abiertos como referencia conceptual y técnica.
- Completado: añadido al índice y documentado como recurso transversal, diferenciándolo de los casos de implementación y visores. Se han extraído conceptos sobre CityGML, CityJSON, 3D Tiles, OGC APIs, gobierno del dato, interoperabilidad y reutilización.
- Verificación: contenido revisado en la publicación original de datos.gob.es, publicada el 26-01-2026 y actualizada el 27-01-2026.
- Riesgo conocido: las propuestas derivadas son líneas de estudio, no decisiones aprobadas ni compromisos de implementación.
- Siguiente paso: revisión e integración del PR #8.

### Sesión 011

- Fecha: 2026-12-06
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: Incorporar el Gemelo Digital de Madrid como referencia municipal.
- Completado: añadida la referencia al índice y una ficha documental con capacidades, aplicaciones, arquitectura declarada, interoperabilidad y posibles líneas de estudio para Qurtuba Geohub.
- Verificación: revisada la página institucional del Ayuntamiento de Madrid. No se han auditado los demostradores enlazados ni verificado endpoints o arquitectura desplegada.
- Riesgo conocido: las capacidades y características técnicas se describen según la información institucional publicada; no deben interpretarse como auditoría independiente ni como decisiones aprobadas para Qurtuba.
- Siguiente paso: revisar e integrar el PR de incorporación.

### Sesión 012

- Fecha: 2026-12-06
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: Incorporar Málaga Pulse como referencia de integración y visualización de datos urbanos operativos.
- Completado: añadida la referencia al índice y una ficha documental. Se registran 134 cámaras de tráfico, 10 aparcamientos municipales con plazas disponibles en tiempo real, líneas EMT, puntos de recarga y paradas de taxi, según la página del proyecto.
- Verificación: revisado el contenido indexado de Málaga Pulse, que atribuye las fuentes a datos abiertos municipales. No se han inspeccionado APIs ni licencias dataset por dataset.
- Riesgo conocido: no confundir un mapa de datos operativos con un gemelo digital urbano integral; la frecuencia de actualización debe verificarse por fuente.
- Siguiente paso: revisar e integrar el PR de incorporación.

### Sesión 013

- Fecha: 2026-12-06
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: Incorporar el Gemelo Digital 3D de Vigo como referencia de visor urbano 3D y catálogo de aplicaciones temáticas.
- Completado: añadida la referencia al índice y una ficha documental con las siete temáticas, los datos de partida, las capacidades de interacción y posibles líneas de estudio para Qurtuba Geohub.
- Verificación: contrastada la información con el portal municipal de datos abiertos, el portal de mapas y la presentación institucional del Concello de Vigo. No se ha realizado auditoría técnica de los visores, APIs, formatos ni licencias.
- Riesgo conocido: las capacidades y cifras se atribuyen a la documentación institucional; no se deben inferir tecnologías de visualización o formatos de distribución no documentados.
- Siguiente paso: revisar e integrar el PR de incorporación.

### Sesión 014

- Fecha: 2026-12-06
- Proveedor de IA: GitHub Copilot (Copilot SDK en VS Code).
- Modelo: no disponible en los metadatos de esta sesión.
- Tipo de esfuerzo: no disponible en los metadatos de esta sesión.
- Objetivo: Corregir la ausencia de ortofotografía PNOA y teselas 3D en el visor publicado.
- Completado: se identificó que el contenedor de MapLibre colapsaba a altura cero; se establecieron dimensiones explícitas para que ocupe el área del mapa.
- Verificación: `./init.sh` pasó antes del ajuste; después, `npm run check` y `npm run build` pasaron. En el preview de producción se observaron la ortofoto 2D y las teselas 3D.
- Riesgo conocido: el arreglo aún debe integrarse en `master` para actualizar GitHub Pages.
- Siguiente paso: proponer la corrección mediante PR y confirmar la vista pública después del despliegue.

### Sesión 015

- Fecha: 2026-12-06
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: iniciar la implementación del catálogo municipal híbrido, comenzando por el registro curado de fuentes.
- Completado: creada la rama `feat/registro-fuentes-municipales`; añadido el registro JSON del portal CKAN del Ayuntamiento de Córdoba, el validador estructural Python, el comando `qurtuba-validate-registry`, siete pruebas automatizadas y la especificación de la feature. El descubrimiento queda limitado a inventario GeoJSON con selección curada y publicación automática desactivada.
- Verificación: siete pruebas pytest aisladas pasaron en un entorno temporal. No fue posible clonar el repositorio ni ejecutar `./init.sh` en el entorno de trabajo por falta de resolución de red hacia GitHub; la verificación completa queda pendiente de CI en el PR.
- Riesgo conocido: aún no se han incorporado identificadores concretos de datasets/recursos ni se han verificado licencias individuales. No se descargan ni publican datos en esta feature.
- Siguiente paso: ejecutar CI y revisar el PR; después implementar la validación del registro y el descubrimiento CKAN como features dependientes.

### Sesión 016

- Fecha: 2026-12-07
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: investigar y corregir el fallo de CI del PR #16.
- Completado: identificada la causa en la ejecución CI #73: el hook `python-format` de Ruff rechazó el formato de `data-pipeline/tests/test_registry.py`. Se ha creado la rama `fix/pr16-ci-python-format` desde `master` y aplicado el formato esperado, sin modificar la lógica de los tests.
- Verificación: PR #17 integrado en `master` mediante el merge commit `45c6323df1e1ca038692a0358cece88705821b6d`. CI #81 finalizó correctamente y el workflow Deploy to GitHub Pages #12 también terminó correctamente. La corrección fue exclusivamente de formato y no alteró la lógica de los tests.
- Riesgo conocido: ninguno pendiente asociado a este fallo de CI. La sesión 015 del registro de fuentes continúa siendo el punto de partida para la siguiente fase del catálogo híbrido.
- Siguiente paso: continuar la feature `registro-fuentes` con la consulta de descubrimiento CKAN, manteniendo la selección curada y sin habilitar descargas ni publicación automática.

### Sesión 017

- Fecha: 2026-12-07
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: cerrar formalmente la feature `registro-fuentes` tras integrar el PR #16 y corregir el gate de CI.
- Completado: verificado que el PR #16 está integrado en `master`; actualizados el estado y las evidencias de `registro-fuentes`, y la especificación para reflejar su aceptación. Se mantiene explícitamente fuera de alcance el descubrimiento efectivo de CKAN, la selección de recursos concretos, las descargas y la publicación.
- Verificación: PR #17 integrado; CI #81 y Deploy to GitHub Pages #12 finalizaron correctamente. La CI #81 valida el estado integrado del repositorio con los gates configurados.
- Riesgo conocido: no se han seleccionado datasets ni recursos concretos del portal; sus licencias y permisos siguen pendientes de comprobación individual. La consulta `package_search` está declarada en el registro, pero todavía no está implementada.
- Siguiente paso: abordar `validar-registro-fuentes`, revisando el contrato para asegurar que la estructura del registro impide configuraciones inseguras o incompletas sin confundir la declaración de política con una verificación legal de licencias.

### Sesión 018

- Fecha: 2026-12-07
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: implementar la feature `validar-registro-fuentes`, priorizada expresamente frente a `definir-zona-piloto`.
- Completado: creada la rama `feat/validar-registro-fuentes` desde el `master` que contiene el merge del PR #19. Ampliado el validador para comprobar datasets y recursos, sus identificadores originales y estables, URLs, modalidad de integración, atribución, estado de licencia, evidencia y permisos. Añadidas pruebas automatizadas para escenarios válidos e inválidos y una especificación propia de la feature.
- Criterio de licencia: las referencias externas solo se admiten cuando se permite publicar metadatos y enlaces; pueden tener licencia pendiente, desconocida o restringida. Las copias locales requieren licencia verificada, evidencia, permiso de descarga y redistribución. Los derivados requieren además permiso de transformación.
- Verificación: no se pudo ejecutar `./init.sh` porque el entorno no pudo resolver `github.com` al intentar clonar el repositorio. El código y los tests se han preparado en la rama; la ejecución de los gates queda pendiente de CI. No se afirma que la feature esté validada todavía.
- Riesgo conocido: la comprobación es estructural y de coherencia de las declaraciones; no verifica remotamente la evidencia ni sustituye la revisión jurídica de cada licencia. El registro municipal continúa sin datasets seleccionados, lo cual sigue siendo válido.
- Siguiente paso: revisar los resultados de CI del PR y corregir cualquier fallo antes de solicitar revisión funcional.

### Sesión 019

- Fecha: 2026-12-07
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: corregir el fallo del gate Python en CI del PR #20 (job 146408180571).
- Completado: corregidos los cinco avisos E501 de Ruff en `registry.py` y `test_registry.py`; aplicado el formato esperado por Ruff en los dos archivos. No se ha modificado la lógica del validador ni de sus pruebas.
- Verificación: el log del job identificó cuatro líneas demasiado largas en `registry.py` y una en `test_registry.py`; el hook `python-format` rechazó ambos archivos. La nueva ejecución de CI queda pendiente tras actualizar el PR.
- Riesgo conocido: ninguno funcional asociado a esta corrección de estilo.
- Siguiente paso: comprobar que todos los gates de CI del PR #20 finalizan correctamente antes de su revisión funcional.

### Sesión 020

- Fecha: 2026-12-07
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: cerrar formalmente la feature `validar-registro-fuentes` tras integrar el PR #20.
- Completado: verificado que el PR #20 está integrado en `master` mediante el merge commit `f232339d14daaa47f20b0837051c80f09f3dacbe`. Actualizados el estado de la feature y su especificación para reflejar su aceptación.
- Verificación: los checks `quality`, `build` y `deploy` finalizaron correctamente sobre el commit integrado (ejecución 47752898378; despliegue 47752898553).
- Riesgo conocido: la validación comprueba la estructura y coherencia de las declaraciones; no verifica remotamente la evidencia ni sustituye la revisión jurídica de cada licencia. El registro municipal sigue sin datasets seleccionados.
- Siguiente paso: abordar `definir-zona-piloto`, respetando la preferencia del proyecto por avanzar mediante áreas o barrios diferenciados sin asumir que toda la plataforma debe limitarse a una única zona.

### Sesión 021

- Fecha: 2026-12-07
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: revisar el modelo territorial antes de implementar la delimitación geográfica.
- Completado: sustituido el planteamiento de zona piloto única por áreas demostrativas independientes; documentadas las entidades Área demostrativa, Geometría, Capacidad funcional y Asignación de capacidad; actualizado el build brief y el backlog para permitir combinaciones funcionales distintas por área. Se desacoplaron la selección de fuentes de datos y feeds de la delimitación territorial, y se eliminaron dependencias innecesarias de LOD1 para mostrar datasets e indicadores IoT.
- Verificación: revisión cruzada de build brief, modelo de dominio, ADR 0001-0003, descubrimiento técnico, riesgos y dependencias del backlog; validación sintáctica del JSON y consistencia de identificadores/dependencias comprobadas en esta sesión.
- Riesgo conocido: las áreas iniciales, sus geometrías y la matriz concreta de capacidades siguen pendientes de selección. Este cambio documental no crea delimitaciones ni implementa capas.
- Siguiente paso: revisar e integrar este PR; después concretar la especificación de definir-areas-demostrativas y seleccionar las primeras áreas.

### Sesión 022

- Fecha: 2026-12-07
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: adaptar e incorporar una guía de diseño de interfaces geoespaciales web para Qurtuba Geohub.
- Completado: creada `docs/design/geospatial-viewer-design.md` con patrones de interfaz, criterios responsive, accesibilidad, rendimiento y límites tecnológicos contextualizados al proyecto. Enlazada desde `README.md` y `DESIGN.md`; añadidas instrucciones de consulta en `AGENTS.md`; registrada la feature `guia-diseno-visores-geoespaciales` en el backlog.
- Verificación: revisión documental contra `docs/build-brief.md`, `docs/domain-model.md`, `docs/technical-discovery.md`, `DESIGN.md`, especificación del visor y ADR 0001-0007. Pendiente validar enlaces, JSON y CI en la rama/PR.
- Riesgo conocido: la guía define criterios y patrones, pero no implementa componentes ni cambia decisiones de arquitectura. Los requisitos normativos de accesibilidad y las necesidades de cada feature deben concretarse en sus especificaciones.
- Siguiente paso: revisar el PR y ejecutar los gates documentales y de CI antes de integrar.

### Sesión 023

- Fecha: 2026-12-07
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: incorporar a la guía de diseño el patrón de dashboard territorial 3D con indicadores y dimensión temporal, a partir de la referencia visual analizada.
- Completado: ampliada la sección de patrones con una composición 3D especializada que combina mapa dominante, panel de indicadores, navegación temática y controles temporales. Se distingue explícitamente el tiempo del dato del tiempo de escena; se documentan sincronización de estado, adaptación móvil, accesibilidad, procedencia y restricciones de cobertura por área. Actualizados los criterios de verificación de la feature documental.
- Verificación: cambios aplicados en la rama del PR #23; JSON de `feature_list.json` parseado correctamente. Pendiente revisión del diff, validación de enlaces y CI.
- Riesgo conocido: el patrón es una propuesta de diseño, no una funcionalidad implementada ni una decisión arquitectónica. Los dashboards de la v1 deben usar agregados estáticos; la disponibilidad depende de capacidades asignadas y datos publicados por área.
- Siguiente paso: revisar el diff actualizado y comprobar los gates de CI del PR #23 antes de integrar.

### Sesión 024

- Fecha: 2026-12-07
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: documentar la decisión de ampliar el catálogo municipal con caracterización técnica y semántica, evaluación de calidad y un observatorio con productos analíticos descargables.
- Completado: creado el ADR 0008 y la especificación `docs/specs/catalogo-enriquecido-observatorio.md`; incorporado el alcance al `docs/build-brief.md`; ampliado `docs/domain-model.md` con Perfil de recurso, Asignación semántica y Producto analítico; añadidas al backlog las features `caracterizacion-recursos`, `productos-analiticos-catalogo` y `observatorio-catalogo` con dependencias y criterios de aceptación.
- Decisión: clasificación híbrida INSPIRE + GEMET + vocabulario Qurtuba; caracterización progresiva por formato; panel y productos analíticos descargables. Se mantiene la arquitectura estática y las restricciones de licencia del ADR 0005.
- Evaluación temporal: después del primer flujo completo de selección, recolección autorizada, procedencia y publicación estática. La caracterización vectorial/tabular será la primera ampliación; los productos analíticos vendrán después y el observatorio se implementará cuando exista inventario caracterizado suficiente. No bloquea el primer dataset ni el primer listado público del catálogo.
- Verificación: JSON del backlog parseado y nuevas dependencias referencian features existentes. Documentación pendiente de revisión y CI en PR. No se ha implementado código funcional del pipeline ni del dashboard.
- Riesgo conocido: vocabulario Qurtuba, perfiles por formato, métricas/umbrales de calidad y frecuencia de actualización analítica requieren especificaciones posteriores.
- Siguiente paso: revisar e integrar este PR; continuar el flujo base del catálogo y, cuando haya un primer recurso publicado, abordar la caracterización inicial.

### Sesión 025

- Fecha: 2026-12-07
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: revisar el estado real del repositorio, contrastar el backlog de features con los PR integrados y actualizar este registro de progreso.
- Completado: verificado que los PR #23, #24 y #25 están integrados en `master`. El PR #23 incorpora la guía de diseño de visores; el PR #24 documenta GEO-SEARCH-001 (CartoCiudad como proveedor textual prioritario, búsquedas restringidas al término municipal de Córdoba y entrada de coordenadas, sin búsqueda por referencia catastral); el PR #25 incorpora ADR 0008 y la especificación del catálogo enriquecido, caracterización, productos analíticos y observatorio. No hay PR abiertos en el repositorio en el momento de la revisión.
- Estado del backlog: `feature_list.json` contiene 32 features: 3 `accepted`, 3 `in_progress` y 26 `not_started`. Aceptadas: `bootstrap-tecnico`, `registro-fuentes` y `validar-registro-fuentes`. En curso: `portada-publica-inicial`, `visor-navegacion-3d` y `guia-diseno-visores-geoespaciales`. El resto permanecen pendientes; la documentación de una feature no equivale a su implementación ni cambia por sí sola su estado.
- Observaciones: el visor ya tiene evidencias de navegación 2D/3D y corrección de visibilidad integradas (PR #14), pero conserva estado `in_progress` hasta completar su verificación independiente. La guía de diseño está integrada como documentación, pero su feature también sigue `in_progress` según el backlog. El buscador transversal está documentado como requisito, pero aún no tiene especificación SDD ni implementación. Las tres features nuevas del catálogo enriquecido (`caracterizacion-recursos`, `productos-analiticos-catalogo` y `observatorio-catalogo`) siguen `not_started`, de acuerdo con su secuencia de implantación. `flujo-issues-sdd` figura en el backlog como pendiente y no se ha implantado el flujo de trabajo mediante GitHub Issues.
- Verificación: contrastados los metadatos de los PR #23, #24 y #25 (todos integrados), el estado de PR abiertos (ninguno) y los 32 identificadores/estados de `feature_list.json`. Se mantienen sin cambios los estados del backlog porque no se ha encontrado evidencia suficiente para aceptar o iniciar otras features. Esta actualización modifica únicamente el registro de progreso.
- Riesgo conocido: el backlog contiene algunas features documentales con estado `in_progress` pese a que sus documentos ya están integrados; conviene decidir si sus criterios de aceptación exigen tareas adicionales o si procede cerrarlas formalmente en una actualización específica de `feature_list.json`. No se ha inferido el cierre automático.
- Siguiente paso: priorizar el siguiente corte vertical del catálogo (selección de un dataset municipal con licencia y permisos comprobados, seguido de recolección, procedencia y publicación estática); en paralelo, especificar mediante SDD el buscador transversal y concretar si la guía de diseño y la portada pueden aceptarse con la evidencia actual.

### Sesión 027

- Fecha: 2026-12-07
- Proveedor de IA: GitHub Copilot (Copilot SDK en VS Code).
- Modelo: no disponible en los metadatos de esta sesión.
- Tipo de esfuerzo: no disponible en los metadatos de esta sesión.
- Objetivo: implementar la selección documental del Issue #28 para `seleccionar-fuente-dataset`.
- Completado: creada la rama `feat/seleccionar-fuente-dataset`; incorporado al registro municipal el recurso CKAN “Zonas de carga y descarga” (package ID `26295d6b-02a8-4a77-93a0-8e8f45bd36fb`, resource ID `2acd72b7-f921-4cd6-a54a-dd716283c0d6`) como referencia externa. La selección conserva IDs, URL, formato, atribución y modalidad.
- Criterio de licencia: CKAN declara `license_id=notspecified` y `license_url=null`. El recurso se registra con licencia `unknown` y permisos de descarga, redistribución y transformación en `false`; no se afirma redistribución autorizada ni se habilitan copias locales o derivados.
- Verificación: `uv run --directory data-pipeline python -m qurtuba_geohub_data.registry` pasó; `uv run --directory data-pipeline pytest` pasó con 17 pruebas; `./init.sh` finalizó correctamente.
- Riesgo conocido: falta una revisión humana de licencia/reutilización para habilitar descarga o redistribución. La implementación no crea binarios, cambios frontend ni publicaciones.
- Siguiente paso: ejecutar validación y gates, revisar el diff en PR y solicitar validación independiente antes de pasar la feature de `passing` a `accepted`.

### Sesión 027

- Fecha: 2026-12-07
- Proveedor de IA: GitHub Copilot (Copilot SDK en VS Code).
- Modelo: no disponible en los metadatos de esta sesión.
- Tipo de esfuerzo: no disponible.
- Objetivo: persistir la aceptación independiente de `seleccionar-fuente-dataset`.
- Completado: revisada la especificación, el diff integrado, el registro JSON y el progreso; rerun de `./init.sh`, del validador del registro y de pytest. El veredicto independiente fue `accept`.
- Verificación: `./init.sh` pasó; el registro municipal pasó la validación; pytest pasó con 17 pruebas. La PR #32 está integrada en `master` y sus checks quality finalizaron con SUCCESS.
- Estado: `seleccionar-fuente-dataset` pasa de `passing` a `accepted`.
- Riesgo conocido: la licencia de CKAN sigue `unknown` por `notspecified`; no se autoriza descarga, redistribución ni transformación hasta disponer de evidencia verificable.
- Siguiente paso: abordar la siguiente feature dependency-ready del catálogo o continuar con el recolector solo cuando exista una fuente local autorizada.

### Sesión 026

- Fecha: 2026-12-07
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: implementar la mejora aprobada del selector compacto 2D/3D (Issue #29, feature `visor-selector-2d-3d`).
- Completado: creada la rama `feat/visor-selector-2d-3d`; agrupados el título y el selector en `.viewer-panel-heading`; aplicado un control segmentado de ancho intrínseco con adaptación mediante wrapping y botones de al menos 44 × 44 CSS px; ampliada la prueba DOM para comprobar la estructura y el grupo accesible. Se mantiene intacta la lógica de cambio de vista y la carga 3D bajo demanda.
- Verificación: revisión estática de los cambios y actualización del backlog a `in_progress`. No se pudieron ejecutar `./init.sh`, `npm run check` ni `npm run build`: el entorno no pudo clonar el repositorio por fallo DNS (`Could not resolve host: github.com`). La inspección visual en escritorio, tablet y móvil también queda pendiente.
- Riesgo conocido: el código todavía no dispone de evidencia de ejecución local ni de comprobación visual. No marcar como `passing` hasta que CI y la inspección responsive confirmen los criterios de aceptación.
- Siguiente paso: revisar la PR y comprobar los gates de CI; completar la inspección visual en los tamaños previstos antes de solicitar validación independiente mediante `feature-validator`.

### Sesión 028

- Fecha: 2026-12-07
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: revisar el alcance de la feature `visor-selector-2d-3d` tras comprobar que la tarjeta seguía ocupando demasiado espacio y no respondía al objetivo de reutilización minimalista.
- Decisión de diseño revisada: sustituir la tarjeta informativa por dos botones flotantes 2D/3D sobre el mapa; retirar título, eyebrow, ayuda y créditos propios; mantener el estado accesible visualmente oculto; mostrar las atribuciones de PNOA 2D y teselas 3D mediante un único control nativo de atribución de MapLibre. El control se posiciona arriba a la izquierda y se adapta a safe areas; los controles de navegación de MapLibre permanecen arriba a la derecha.
- Cambios preparados en `feat/visor-selector-2d-3d`: `src/viewer.ts`, `src/style.css` y `src/viewer.test.ts`. Especificación y backlog actualizados al nuevo alcance.
- Verificación pendiente: CI, build, init.sh, inspección visual en 320, 375, 768 px y escritorio, atribuciones 2D/3D, teclado y áreas táctiles. No se marca la feature como `passing` y no se integra en master.

### Sesión 029

- Fecha: 2026-12-07
- Proveedor de IA: GitHub Copilot (Copilot SDK en VS Code).
- Modelo: no disponible en los metadatos de esta sesión.
- Tipo de esfuerzo: no disponible en los metadatos de esta sesión.
- Objetivo: prevenir fallos de formato frontend aplicando Prettier automáticamente antes del gate local.
- Completado: añadido `frontend-format` para archivos frontend preparados para commit, antes de `frontend-quality`; CI omite solo el hook autofix para mantener sus comprobaciones no mutantes. Actualizada la documentación de calidad.
- Verificación: `./init.sh` pasó; `pre-commit validate-config` pasó; el gate completo pasó con `SKIP=frontend-format`; una prueba con un archivo TypeScript temporal confirmó que Prettier lo corrige automáticamente y el hook detecta la modificación. El archivo temporal se eliminó.
- Riesgo conocido: cuando el hook modifica un archivo, el commit se detiene; hay que volver a preparar el archivo y repetir el commit. Si se omite el hook, CI sigue rechazando formato incorrecto.
- Siguiente paso: revisar los cambios y proponerlos mediante Pull Request.

### Sesión 030

- Fecha: 2026-12-07
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: preparar el contrato SDD del spike de picking y consulta de coordenadas sobre PNOA 3D Tiles (Issue #37).
- Completado: creada la especificación docs/specs/pnoa-3d-picking-spike.md y registrada la feature pnoa-3d-picking-spike en feature_list.json, dependiente de visor-navegacion-3d. Se mantiene en not_started mientras la especificación espera revisión y aprobación.
- Decisiones y límites: el experimento se limita a diagnóstico de picking en Tile3DLayer; no incorpora interfaz ni herramientas de medición. Se mantiene la distinción del ADR 0003 entre teselas de contexto visual y LOD1 semántico/analítico.
- Verificación: revisión de ADR 0002 y 0003, de la implementación actual de src/viewer-3d.ts, de la integración desde src/viewer.ts y de las dependencias declaradas. No se ha ejecutado código ni se afirma que el servicio PNOA real haya sido validado.
- Riesgo conocido: CRS, unidades, datum vertical, precisión y rendimiento del picking siguen sin comprobarse sobre el servicio efectivo. La skill feature-spec no está disponible en esta sesión; se ha preparado un borrador manual y se declara expresamente para revisión, sin presentarlo como salida de esa skill.
- Siguiente paso: revisión y aprobación del mantenedor de la especificación; después implementar el diagnóstico en la rama spike/pnoa-3d-picking y ejecutar los gates estándar.

### Sesión 031

- Fecha: 2026-12-07
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: implementar el diagnóstico de picking 3D de las teselas PNOA según la especificación del Issue #37.
- Completado: en src/viewer-3d.ts se ha activado pickable: '3d' en Tile3DLayer y añadido un callback onClick que registra picked, coordinate, un resumen del objeto seleccionado y los identificadores de viewport/capa. El estado accesible informa de que el diagnóstico se ha registrado. Añadida src/viewer-3d.test.ts para comprobar la configuración de picking y el callback.
- Restricciones: no se han añadido controles ni interfaz visual; no se han implementado mediciones. La lógica 2D y la carga 3D bajo demanda permanecen sin cambios. No se interpreta el objeto seleccionado como edificio.
- Verificación: CI push #247 (run 47851240757) y CI pull_request #248 (run 47851260611) pasaron quality gate y build, incluyendo lint, formato, tipos, tests frontend y gates Python. Prettier detectó formato pendiente en viewer-3d.ts y en un test preexistente del visor; se corrigieron ambos antes de obtener CI verde. ./init.sh y la prueba real en navegador contra el tileset PNOA siguen pendientes.
- Riesgo conocido: aún no se ha comprobado si el servicio entrega picking sobre geometría en las zonas cubiertas, ni el CRS, unidades, datum vertical, precisión o impacto de rendimiento. No se afirma que la consulta de cotas sea válida.
- Siguiente paso: abrir PR en borrador, comprobar CI y ejecutar la prueba real en navegador; documentar resultados y limitaciones antes de cerrar el spike.

### Sesión 032

- Fecha: 2026-12-07
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: preparar las especificaciones SDD de las herramientas de medición 2D y 3D del visor, tras autorización expresa del mantenedor.
- Completado: creadas `docs/specs/visor-mediciones-2d.md` (Issue #40) y `docs/specs/visor-mediciones-3d-pnoa.md` (Issue #41); registradas las features `visor-mediciones-2d` y `visor-mediciones-3d-pnoa` en `feature_list.json`. Rama documental: `docs/visor-measurement-specs`.
- Alcance 2D: consulta de coordenadas WGS84, distancia entre puntos, longitud de líneas, perímetro y superficie planimétrica; dibujo con finalizar/cancelar/deshacer/limpiar; cálculo geodésico o proyección local adecuada, sin tratar Web Mercator como plano métrico.
- Alcance 3D: coordenadas de intersección, distancia 3D, desnivel, perfil longitudinal, superficie sobre malla y pendiente. Cada operación declara `available`, `limited` o `unavailable`; no se habilita ninguna medición métrica sin verificar CRS, unidades, datum vertical, método y contraste independiente.
- Decisiones respetadas: ADR 0002 (MapLibre + deck.gl) y ADR 0003 (PNOA como contexto visual; LOD1 como objeto analítico). No se propone backend, base de datos, motor alternativo ni nuevas dependencias aprobadas.
- Verificación documental: consultados AGENTS.md, CONTEXT.md, build brief, modelo de dominio, riesgos, descubrimiento técnico, guía de diseño geoespacial, flujo SDD, DESIGN.md, especificación del visor, ADR 0002/0003, código actual y Issues #37, #40 y #41.
- Limitación del proceso: la skill `feature-spec` requerida por el repositorio no estaba disponible en esta sesión. Los documentos se han preparado manualmente por autorización expresa del mantenedor y se identifican como borradores pendientes de revisión; no se presentan como salida de la skill.
- Estado: ambas features quedan `not_started`; no se ha implementado código ni se ha autorizado su implementación. PR documental pendiente de revisión.
- Siguiente paso: revisar los dos contratos SDD, confirmar especialmente el método geodésico y el soporte de huecos en polígonos 2D, y aprobar cada Issue/feature para implementación. La feature 3D no puede habilitar mediciones hasta completar la evidencia empírica del Issue #37.

### Sesión 033

- Fecha: 2026-12-07
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: implementar las herramientas de medición planimétrica 2D aprobadas en el SDD de la feature `visor-mediciones-2d` (Issue #40).
- Completado: módulo `src/viewer-measurements-2d.ts`; consulta de coordenadas WGS84 y copia; distancia entre dos puntos; longitud de polilínea; perímetro y superficie de polígono simple; finalizar, cancelar, deshacer último vértice, limpiar y atajos Enter/Escape/Backspace. El panel es contextual y solo aparece en vista 2D.
- Método: proyección Transversa de Mercator zona 30N sobre GRS80 (referencia de trabajo EPSG:25830); distancias/perímetros euclídeos en plano UTM y áreas mediante fórmula de Gauss. La entrada WGS84 se asume equivalente a ETRS89 a escala de visor; no es una transformación topográfica. Se limita la medición a UTM zona 30N.
- Validación: tests de control UTM Córdoba, distancia, longitud, perímetro, área y polígonos degenerados/autointersectados. CI push #47869280915 y pull_request #47869429980 pasaron quality gate y build estático sobre el head 15631b0. Prueba automatizada Chromium #47869948621: distancia, longitud, deshacer, área, copia, contexto 2D/3D y panel expandido a 375×812 sin overflow. Pendiente revisión visual/manual del mantenedor.
- Limitaciones: polígonos simples de un anillo, sin huecos. La medición es planimétrica y depende de la precisión de la fuente; no es un levantamiento topográfico/catastral.
- Siguiente paso: ejecutar gates sobre el último commit y revisión visual en móvil/escritorio; mantener la feature `in_progress` hasta aceptación independiente.

### Sesión 034

- Fecha: 2026-12-07
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: validar el picking PNOA sobre el servicio real, según Issue #37.
- Completado: prueba temporal en Chromium headless, GitHub Actions run #47866009743. El tileset respondió HTTP 200 y declara 3D Tiles 1.1. Cinco callbacks individuales registraron `picked: true` sobre `pnoa-3d-tiles` en Córdoba. `info.coordinate` devolvió longitud/latitud/Z y el objeto interno apareció como tipo `MN`.
- Conclusión: picking real demostrado, no precisión ni semántica. El objeto `MN` no se interpreta como edificio ni como entidad semántica.
- Riesgo: el resumen de contadores del script temporal tuvo una condición de carrera asíncrona; se consideran evidencia los cinco registros individuales de consola.
- Siguiente paso: contrastar Z con referencias oficiales y medir rendimiento/ausencia de intersección.

### Sesión 035

- Fecha: 2026-12-07
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: investigar referencias oficiales para validar la componente Z del picking.
- Completado: consultados los WCS 2.0.1 del IGN/SCNE. MDT `Elevacion25830_5` y MDS `mds05` declaran EPSG:25830, ejes x/y en metros, resoluciones de 5 m y ~5,004 m y extensiones que cubren Córdoba. GetCoverage WCS 2.0.1 devolvió GeoTIFF HTTP 200.
- Hallazgo: el metadato `rangeType/swe:Quantity` de ambas coberturas declara `W.m-2.Sr-1` (radiancia), incoherente con elevación. El GeoTIFF no se decodificó ni contrastó. Un intento WCS 1.0 devolvió una rejilla cuyo origen y tamaño de celda no correspondían al BBOX; sus valores se descartan.
- Decisión: no atribuir datum vertical ni unidad a `info.coordinate[2]`; mantener Issue #37 abierto y no habilitar mediciones métricas 3D. Las mediciones 3D permanecen bloqueadas hasta resolver referencia vertical, precisión y rendimiento.

### Sesión 036

- Fecha: 2026-12-07
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: reconciliar la implementación con la PR #42 integrada, que establece los contratos SDD oficiales de mediciones 2D/3D.
- Completado: se adoptan los IDs aprobados `visor-mediciones-2d` y `visor-mediciones-3d-pnoa`; se reutilizan `docs/specs/visor-mediciones-2d.md` y `docs/specs/visor-mediciones-3d-pnoa.md` en lugar de mantener especificaciones duplicadas. La feature 2D pasa a `in_progress`; la 3D continúa `not_started`.
- Decisión: la implementación 2D se ajusta al contrato aprobado: proyección local EPSG:25830/GRS80, distancia y longitud, perímetro/superficie, copiar, deshacer y validación de polígonos simples. No se usa Haversine ni área esférica.
- Estado: PR #44 se creó directamente sobre master tras reconciliar la rama con la PR #42 integrada; PR #39 y #43 quedaron cerradas como supersedidas. No se realizan commits directos a master ni merges.

### Sesión 037

- Fecha: 2026-12-07
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: verificar la interacción real de las herramientas 2D y la adaptación responsive del panel.
- Completado: prueba temporal Chromium headless sobre build estático, GitHub Actions run #47869948621. Superadas distancia de dos puntos, longitud de polilínea, deshacer vértice, superficie de polígono, consulta/copia de coordenadas, ocultación en vista 3D y reaparición en 2D. En viewport 375×812, el panel expandido ocupa 292 px, queda dentro del viewport y documentElement.scrollWidth permanece en 375 px.
- Conclusión: flujo funcional y adaptación responsive básica verificados automáticamente; queda revisión visual/manual del mantenedor. El script y workflow temporales se retiraron de la rama.

### Sesión 038

- Fecha: 2026-12-07
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: cerrar la verificación CI de la implementación 2D en la rama basada en master.
- Completado: CI push #47870296278 y pull_request #47870311973 completados con quality gate y build estático correctos sobre el head f45358f. La prueba Chromium #47869948621 también pasó con el panel expandido en móvil 375×812 y sin overflow.
- Estado: PR #44 abierta contra master, mergeable y sin conflictos. PR #39 y PR #43 cerradas como supersedidas tras integrar la base SDD de PR #42.
- Pendiente: revisión visual/manual del mantenedor y decisión de merge. La feature 2D permanece in_progress hasta aceptación; las mediciones métricas 3D permanecen bloqueadas por la referencia vertical no verificada.

### Sesión 039

- Fecha: 2026-12-07
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Tipo de esfuerzo: no disponible.
- Objetivo: registrar la integración de la PR #47 y consolidar el alcance aprobado del MVP PNOA 3D.
- Completado: PR #47 integrada en master (merge commit 99e939854b84e0344e920775f22ad27d48bc450d). La especificación de mediciones 3D queda limitada a la consulta puntual de coordenadas devueltas por el picking de PNOA 3D Tiles. El valor Z se presenta como valor bruto del servicio, sin unidad, datum ni interpretación como altitud.
- Decisión: no ejecutar investigaciones WCS/MDT/MDS/LiDAR, contraste altimétrico independiente, validación de datum vertical/precisión ni reconstrucción o muestreo de malla para este MVP. Distancia 3D, desnivel métrico, perfil, superficie 3D, pendiente, altura y volumen quedan fuera. Las herramientas 2D no se modifican.
- Estado: Issue #37 queda resuelto como spike de picking; Issue #41 pasa a ser la tarea de implementación de la consulta de coordenadas en interfaz. La implementación todavía no está realizada.
- Siguiente paso: implementar la consulta de coordenadas en vista 3D conforme a docs/specs/visor-mediciones-3d-pnoa.md, con tests focalizados y PR independiente.


### Sesión 042

- Fecha: 2026-12-09
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Objetivo: iniciar la implantación de Cuaderno y separar la publicación web del flujo editorial asistido por IA.
- Completado: creados los Issues #69 (sección web Cuaderno, nivel L1 propuesto) y #70 (flujo editorial asistido por IA, nivel L2 propuesto). En la rama `docs/cuaderno-spec` se prepara la especificación inicial `docs/specs/cuaderno.md` y se registra la feature `cuaderno` en `feature_list.json`.
- Restricciones: no introducir CMS, servidor, base de datos ni framework nuevo; mantener Markdown como fuente versionada y HTML estático como salida. No habilitar autopublicación ni permisos de merge para agentes.
- Estado: especificación y backlog en revisión; no se ha implementado todavía el generador ni la interfaz pública. La feature permanece `not_started`.
- Siguiente paso: revisión y aprobación humana de Issue #69 y de la especificación antes de iniciar la implementación funcional. El Issue #70 requiere análisis L2 separado.


### Sesión 043

- Fecha: 2026-12-09
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Objetivo: iniciar la implementación funcional de Cuaderno tras la integración de PR #71.
- Completado en rama `feat/cuaderno-static-publishing`: generador estático basado en Marked 15.0.12; validación del frontmatter y slugs; filtrado de borradores; comprobación de portadas e imágenes locales; generación de índice, fichas, páginas por etiqueta, sitemap y RSS; metadatos canonical, Open Graph, Twitter Cards y JSON-LD; enlaces para compartir y copiar URL; estilos de lectura y enlace desde la portada.
- Decisiones técnicas aplicadas: Marked es dependencia de desarrollo fijada en lockfile; el HTML raw del Markdown se escapa y se validan esquemas de URL. El sitio usa como valor por defecto la URL convencional de GitHub Pages `https://sigdeletras.com/qurtuba-geohub/`, sobrescribible mediante `SITE_URL`; confirmar que coincide con la URL pública definitiva.
- Estado: CI push #48387359288 completada con SUCCESS sobre el commit 5a1a1be; quality gate y build estático pasaron. El build generó índice vacío, sitemap, RSS y robots.txt sin publicar borradores. No se ha ejecutado localmente en este entorno. Pendiente CI del evento pull_request y revisión manual responsive/accesibilidad. No se ha añadido ningún artículo publicable.
- Siguiente paso: cerrar la validación de CI, revisar el HTML y la URL canónica pública, y solicitar la aceptación del mantenedor.


### Sesión 044

- Fecha: 2026-12-09
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Objetivo: registrar la integración de la implementación inicial de Cuaderno.
- Completado: PR #72 integrada en master mediante merge commit 62f8367ba1b6b86b1246befc17df5a8c421c08ab. El generador estático, índice, fichas, páginas por etiqueta, sitemap, RSS, robots.txt, metadatos SEO/JSON-LD y acciones de compartir quedan incorporados.
- Verificación: CI push #48387692452 y CI pull_request #48387707692 finalizaron con SUCCESS sobre el head 206e773d. El build no publica borradores y no hay artículos publicables en el repositorio.
- Estado: la feature `cuaderno` permanece `in_progress`; no se cierra Issue #69 hasta completar la revisión manual responsive/accesibilidad y confirmar la URL canónica definitiva. El valor por defecto configurado es `https://sigdeletras.com/qurtuba-geohub/` y puede sobrescribirse mediante `SITE_URL`.
- Siguiente paso: confirmar el dominio público y realizar la revisión visual y de accesibilidad del índice vacío y de una página de artículo de prueba antes de aceptar la feature. El flujo editorial asistido por IA de Issue #70 sigue siendo un trabajo L2 independiente.


### Sesión 045

- Fecha: 2026-12-09
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Objetivo: implementar la identidad visual global a partir del Issue #79 y la especificación SDD aprobada para continuar.
- Completado en la rama `feat/identidad-visual-global`: creada `docs/specs/identidad-visual-global.md`; definidos tokens semánticos de interfaz, señal, dominio, estados, cartografía, series de datos, tipografía, espaciado, radios, foco y elevación en `src/style.css`; configuradas las fuentes OFL ya versionadas en `docs/design/fonts/`; portada, ficha y visor consumen la hoja compartida; Cuaderno sustituye los fallbacks locales por alias a los tokens globales; incorporado símbolo CSS mínimo y jerarquía tipográfica de marca.
- Documentación: feature `identidad-visual-global` añadida a `feature_list.json` como `in_progress`; `DESIGN.md` actualizado para reflejar el estado real de la implementación en rama.
- Restricciones: no se han modificado modelos, navegación, herramientas, cálculos, fuentes de datos ni arquitectura. ADR 0010 continúa marcado como propuesto.
- Verificación: CI de la PR #80, run pull_request #48414715214, completó con SUCCESS el quality gate (`npm run check`) y el build estático (`npm run build`). `./init.sh` no se ha ejecutado. Siguen pendientes la revisión responsive/teclado/contraste y la comprobación visual sobre PNOA y LOD1 reales; no se declara validada la lectura de controles sobre teselas reales.
- Estado: cambios en rama, no integrados. Se preparará una única PR tras completar la inspección y las verificaciones posibles.
- Siguiente paso: completar la revisión visual manual responsive/accesibilidad y comprobar los controles sobre PNOA y LOD1 reales antes de retirar el estado draft de la PR.


### Sesión 046

- Fecha: 2026-12-10
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Objetivo: iniciar la implementación del buscador transversal tras la integración de la especificación SDD en PR #82.
- Completado en `feat/buscador-geolocalizador-v1`: cliente inicial CartoCiudad para candidates/find/reverseGeocode; normalización de candidatos y resultados; validación municipal por atributos disponibles; interpretación de coordenadas longitud/latitud WGS84; control de búsqueda en el shell compartido del visor; sugerencias accesibles, teclado, estados y ficha de resultado; representación temporal GeoJSON y encuadre en MapLibre; estilos basados en tokens globales.
- Tests añadidos: clasificación de coordenadas/referencia catastral, filtrado municipal de candidatos, resolución GeoJSON y separación entre coordenada consultada y resultado inverso.
- Trazabilidad: requisito y especificación actualizados a aprobados/en implementación; feature `buscador-geolocalizador-transversal` pasa a `in_progress`.
- Restricciones: sin dependencias nuevas, backend, proxy ni base de datos. No se ha modificado ningún ADR.
- Pendiente: ejecutar quality gate, build e `./init.sh`; verificar CORS/HTTPS y respuestas reales desde navegador, comprobar atributos y filtros de CartoCiudad con casos reales, validar geometría catastral, y revisar visualmente responsive/accesibilidad y convivencia 2D/3D. No se declara completada la feature ni se consideran cerradas D1–D8.
- Siguiente paso: abrir PR de implementación, obtener CI y corregir los fallos detectados; mantener las pruebas empíricas como bloqueo para cerrar la feature.

### Sesión 047

- Fecha: 2026-12-10
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Objetivo: iniciar la iteración de estabilización del buscador transversal integrada en PR #83.
- Rama: `fix/geosearch-stabilization`, creada desde `master` (base `da596f1`).
- Completado: corregida la normalización de coordenadas de CartoCiudad para contemplar el atributo de respuesta `lng`; actualizado el test de geocodificación inversa con una respuesta representativa que incluye `lng`, `lat` y `geom`; documentados los campos oficiales y las variantes JSONP observadas en la documentación CNIG; actualizada la evidencia de la feature.
- Evidencia externa: la guía oficial CNIG de CartoCiudad (11-12-2024) documenta `lat`/`lng` en la respuesta y `lon`/`lat` como parámetros de reverseGeocode. El plugin oficial utiliza `candidatesJsonp` y `findJsonp`; esto no demuestra ausencia de CORS en los endpoints JSON ni autoriza a adoptar JSONP automáticamente.
- Pendiente/bloqueante: no se ha podido ejecutar una prueba de navegador desde el origen publicado para verificar CORS/HTTPS; no se ha descargado la geometría municipal oficial ni calculado/versionado su bounding box. No se han implementado aún EPSG:25830 ni la validación territorial de coordenadas. D1 y D2 siguen abiertas.
- Restricciones: sin dependencias, JSONP, proxy, backend ni base de datos. No se han modificado ADR.
- Verificación: tests y build pendientes de CI de la PR; no se ha ejecutado `npm run check`, `npm run build` ni `./init.sh` en este entorno. No se declara completada la feature.
- Siguiente paso: obtener CI de esta rama y completar la validación empírica de proveedor y fuente oficial de límites antes de implementar transformación CRS y filtro territorial.


### Sesión 048

- Fecha: 2026-12-10
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Objetivo: estabilizar coordenadas, adscripción municipal y fuente de límites de GEO-SEARCH-001 en la PR #84.
- Rama: `fix/geosearch-stabilization`. La PR #84 se ha mantenido abierta y se ha convertido a borrador al detectar que estaba abierta como PR lista para revisión.
- Completado: implementada la transformación inversa EPSG:25830 (ETRS89 / UTM 30N) a EPSG:4326 con parámetros GRS80 y sin nuevas dependencias; se han añadido casos de prueba para un punto de Córdoba, rangos inválidos y orden de ejes. La detección conserva longitud/latitud para EPSG:4326 y acepta coordenadas UTM solo en rangos plausibles de la zona 30N peninsular.
- Completado: endurecida la comprobación de adscripción municipal para rechazar contradicciones entre el nombre del municipio y el código INE; cuando existe código municipal, debe ser 14021 y el nombre, si está presente, no puede contradecirlo. Añadidas pruebas de falsos positivos y casos de referencia catastral.
- Fuente oficial: identificados el producto CNIG «Límites municipales, provinciales y autonómicos» y la colección OGC API-Features `administrativeunit` del IGN. Se ha documentado la versión de descarga actual consultada y el identificador INSPIRE de Córdoba. No se ha recuperado todavía la geometría del objeto municipal ni calculado la envolvente; no se usan los valores aproximados como constantes.
- CI: el head anterior `a87331d` tenía quality gate y build estático en SUCCESS (run #48506916774). Los cambios posteriores han disparado nuevos workflows push y pull_request; sus resultados quedan pendientes de finalización. No se ha ejecutado localmente `npm run check` ni `npm run build` en este entorno.
- Pendiente/bloqueante: obtener el GeoJSON/recinto municipal oficial y calcular la bounding box EPSG:4326; implementar y probar el rechazo local previo a reverseGeocode; verificar CORS/HTTPS/Content-Type y respuestas reales desde el origen publicado; completar casos empíricos de CartoCiudad/Catastro y adscripción fronteriza. D1 y D2 siguen abiertas.
- Restricciones: sin JSONP, backend, proxy, base de datos ni dependencias nuevas. No se han modificado ADR.
- Siguiente paso: recuperar la geometría oficial del municipio desde IGN/CNIG, calcular y documentar su envolvente y completar el filtro territorial con pruebas.


### Sesión 049

- Fecha: 2026-12-10
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Objetivo: corregir la clasificación del candidato CartoCiudad «CALLE PLATA 2».
- Rama: `fix/geosearch-portal-candidate-type`.
- Diagnóstico confirmado: `candidates` devuelve el portal `01.14.MUN_140210037585` con `type=portal` y referencia catastral `6250102UG4965S`. La normalización anterior sobrescribía erróneamente el tipo explícito y lo convertía en `refcatastral` por la mera presencia de `refCatastral`. La petición `find` observada con ese tipo inferido devolvió una FeatureCollection vacía, con propiedades nulas y geometría nula.
- Implementado: preservar el tipo explícito del proveedor; inferir `refcatastral` únicamente si el candidato no declara tipología y sí aporta referencia catastral. Añadida prueba de regresión con el registro real de candidates que verifica `find?type=portal`.
- Documentación: actualizada la sección 11 de la especificación SDD con la evidencia, causa raíz y validación aún pendiente.
- Pendiente: ejecutar CI, comprobar `npm run check` y `npm run build` en GitHub Actions y validar desde el navegador la respuesta real de `find` con `type=portal`. No se declara resuelta la incidencia hasta completar esa comprobación.
- Restricciones: sin dependencias, backend, proxy, base de datos ni cambios de ADR. No se modifica `master` directamente.


### Sesión 050

- Fecha: 2026-12-10
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Objetivo: ampliar la auditoría de CartoCiudad y concretar la cobertura de tipologías de GEO-SEARCH-001 antes de nuevas modificaciones funcionales.
- Rama: docs/geosearch-cartociudad-audit, creada desde master.
- Completado: contrastado el README oficial de IDEESpain/Cartociudad; documentada la lógica de candidates según presencia de números, tipologías devueltas y atributos disponibles; añadida matriz reproducible para códigos postales, topónimos/equipamientos, carreteras, puntos kilométricos y portales; fijadas reglas de normalización, resolución mediante find y presentación cuando falte geometría.
- Pruebas empíricas intentadas: 14001, Hospital Reina Sofía y N-432 km 273. No se pudieron obtener respuestas por fallo de resolución DNS en el entorno de esta sesión. No se interpreta como fallo ni falta de cobertura de CartoCiudad. La consulta real de find&type=portal para «CALLE PLATA 2» sigue pendiente desde el origen publicado.
- Documentación: ampliadas la especificación SDD y el requisito GEO-SEARCH-001; actualizada la feature para incorporar la matriz empírica y los controles de tipología/geometría.
- Restricciones: solo documentación y backlog; sin cambios de código funcional, dependencias, ADR, arquitectura ni reglas territoriales. No se declara cerrada ninguna puerta D1–D8.
- Verificación: JSON de feature_list.json parseado correctamente. No se ejecutó ./init.sh porque la rama contiene únicamente documentación.
- Siguiente paso: ejecutar la matriz desde el navegador publicado, adjuntar las respuestas reales de candidates/find y actualizar la especificación con los resultados antes de autorizar cambios funcionales.


### Sesión 051

- Fecha: 2026-12-10
- Proveedor de IA: ChatGPT.
- Modelo: GPT-6.
- Objetivo: incorporar a la especificación los resultados de la matriz empírica de CartoCiudad ejecutada desde el origen publicado.
- Rama: `docs/geosearch-empirical-results`, creada desde `master`.
- Resultados registrados: 15 respuestas `candidates` HTTP 200 sin errores de transporte; `14001` devuelve `Codpost` con coordenadas 0,0; `Hospital Reina Sofía` devuelve `toponimo`; `Iglesia de San Fernando` no devuelve candidatos; `N-432` devuelve `callejero`, `portal` y `toponimo`; la consulta probada `PK 273 N-432` no devuelve candidatos. `calle plata 2` se resuelve con `find` como GeoJSON Point y `reverseGeocode` confirma Córdoba (`muniCode=14021`).
- Conclusión: la matriz empírica queda cerrada para los casos ejecutados. No se extrapola a variantes no probadas ni se declara cerrada GEO-SEARCH-001.
- Documentación: actualizadas la sección 12.3–12.5 de la especificación SDD, la evidencia y notas de la feature en `feature_list.json`.
- Restricciones: cambios documentales; sin cambios de código, dependencias, arquitectura ni ADR. No se modifica `master` directamente.
- Verificación: estructura JSON de `feature_list.json` serializada desde un objeto parseado. CI pendiente en PR.
- Siguiente paso: revisar e integrar esta actualización documental; después abordar el bloqueo territorial con geometría municipal oficial de INE 14021, bounding box versionado y validación de la geocodificación inversa antes de continuar con el cierre L2.
