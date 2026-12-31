# Feature Implementation Spec: Abrir un tema completo en el visor con simbología propia por recurso

## Source Feature

- `id`: `explorar-tema-visor`
- `area`: `catalogo`
- `depends_on`: ninguna
- `status`: `in_progress` (al redactar la especificación, 2026-12-31)
- `source`: `feature_list.json`, [Issue #293](https://github.com/sigdeletras/qurtuba-geohub/issues/293) (`status: approved-for-implementation`)
- Nivel: L1, modo autónomo. Sin ADR, dependencias, servicios ni cambios en datos.

## Goal

1. Cada temática de `catalogo.html` abre el Explorador con sus capas principales visibles y el resto en la lista, apagadas y sin descargar.
2. Cada recurso tiene una simbología propia y estable, distinta de las demás de su tema, también cuando se carga suelto.

## Non-Goals

- Colorear por atributo, rangos o categorías; líneas discontinuas, formas o tramas nuevas; agrupar puntos.
- Indicadores, gráficos o cálculos por tema (#197).
- Guardar en la URL la simbología que cambie la persona usuaria.
- Fusionar o retirar recursos parecidos de distintas fuentes.
- Cambios en `index.json`, GeoJSON, pipeline, mapas base, LOD1, Vista aérea 3D o capturas de la portada.

**Parada:** si hace falta tocar `public/data/catalogo/`, el pipeline, un ADR o una dependencia, detenerse.

## Job Story

Cuando quiero ver qué hay en Córdoba sobre un tema, quiero abrirlo entero en el mapa con capas que se distingan, para explorarlo sin cargarlas una a una.

## Users And Permissions

- Visitante anónimo. Sin cuentas ni almacenamiento: el estado vive en la sesión y en la URL.

## Decisiones de diseño

### 1. Paleta cartográfica

| Nombre | Hex | Contraste con blanco | | Nombre | Hex | Contraste con blanco |
|---|---|---|---|---|---|---|
| `azul` | `#235ccd` | 6,0 | | `rosa` | `#bf5e91` | 4,0 |
| `celeste` | `#0f94d1` | 3,4 | | `grafito` | `#202d30` | 14,2 |
| `turquesa` | `#0e6060` | 7,3 | | `oliva` | `#748d41` | 3,7 |
| `verde` | `#058a5c` | 4,4 | | `ocre` | `#967d18` | 4,0 |
| `naranja` | `#e94c01` | 3,8 | | `violeta` | `#8b2f94` | 7,2 |
| `rojo` | `#be0b26` | 6,4 | | `marron` | `#503023` | 11,7 |

- **Los ocho primeros (`azul`…`grafito`) son los distinguibles**; las capas principales solo usan esos. Los otros cuatro son para el resto.
- **Daltonismo** (cálculo, simulación Machado 2009 al 100 %, ΔE2000 mínimo entre pares): los ocho, 13,6 en protanopia, 13,8 en deuteranopia y 11,4 en tritanopia. Los doce, 16,0 en visión normal, pero 5,7 en deuteranopia y 5,9 en protanopia: se confunden `ocre`/`oliva`, `ocre`/`naranja`, `violeta`/`azul`, `oliva`/`verde` y `marron`/`rojo`. Por eso forma y trama acompañan al color.
- **Callejero:** los doce superan 3:1 sobre blanco; sobre el fondo de OpenStreetMap (`#f2efe9`), `celeste` queda en 2,96 y el resto por encima de 3.
- **Ortofoto** (ocho teselas PNOA de Córdoba): los colores medios tienen poco contraste de luminancia con la imagen (1,0–1,6 frente a la mediana). Se separan por tono; el punto ayuda con su borde blanco. El peor caso es `verde` en deuteranopia (ΔE mediano 8), por lo que ninguna línea principal lo usa. Es un límite conocido: la revisión visual (condición 10) lo confirma y lo anota.

### 2. Tabla recurso → estilo

Es la tabla que se versiona en `src/`. Formato: `conjunto: recurso=color[/forma o trama]`. Los puntos llevan forma, los polígonos trama y las líneas solo color. `*` marca las capas principales. En `bus` y `zona-azul` (líneas y puntos) el color vale para ambos y la forma para los puntos.

```text
movilidad-aparcamiento: zonas-carga-descarga-geojson=marron/circulo; paradas-de-taxi=violeta/triangulo; bicicletas=ocre/rombo; *bus=azul/circulo; motos=oliva/circulo; *parking=turquesa/cuadrado; puntos-de-recarga=rojo/triangulo; zonas-pmr=verde/rombo; zona-azul=celeste/cuadrado
patrimonio-cultura: banos-arabes=celeste/rombo; *casas-y-palacios=naranja/triangulo; esculturas=marron/triangulo; *iglesias-fernandinas=grafito/rombo; *monumentos=rojo/circulo; puertas-y-murallas=ocre/cuadrado; *museos=azul/cuadrado; teatros=violeta/triangulo; *patios-2023=verde/circulo; fuentes-y-jardines=turquesa/rombo
equipamientos-municipales: colegios=marron/circulo; oficinas-de-atencion=violeta/cuadrado; dependencias-municipales=ocre/triangulo; cpa-mayores=oliva/rombo; *centros-servicios-sociales=celeste/circulo; ayuntamiento=marron/cuadrado
distritos-municipales: *distritos=azul/diagonal-derecha
zonas-verdes-por-distritos: *zonas-verdes-visualizacion=verde/solido
fuentes-de-agua-para-beber: *fuentes-de-agua-visualizacion=celeste/circulo
ecoparques: ecoparques-visualizacion=azul/solido; *ecoparques-puntos=azul/cuadrado
red-municipal-de-bibliotecas: *bibliotecas-visualizacion=rosa/rombo
ecopuntos: *ecopuntos-visualizacion=naranja/rombo
contenedores-papeleras: *contenedores-papeleras-visualizacion=verde/circulo
zonas-esparcimiento-canino-zec: zec-visualizacion=violeta/circulo
camaras-de-trafico: camaras-de-trafico-visualizacion=marron/cuadrado
transporte-taxi: *paradas-de-taxi-visualizacion=rosa/triangulo
dera-relieve: *t01-02-puertomontana=grafito/triangulo; *t01-03-curvanivel=naranja
dera-infraestructura-geografica: *t02-01-rednacional=rojo/triangulo; *t02-02-gnss=azul/cuadrado
dera-hidrografia: *t03-01-rio=azul; *t03-02-masaagua=celeste/solido; t03-03-cuenca=oliva/diagonal-derecha; *t03-04-manantial=turquesa/circulo; *t03-06-embalse=azul/horizontal; t03-07-captacion=violeta/triangulo; t03-08-conduccion=violeta; t03-09-deposito=ocre/cuadrado; t03-10-balsa=turquesa/puntos; t03-11-canalizacion=turquesa; *t03-12-presa=grafito/cuadrado; *t03-13-canalartificial=celeste; t03-14-estacionaforo=rosa/rombo; t03-15-colector=marron
dera-medio-fisico: *t04-01-fracturageologica=rojo; t04-02-unidadestructural=marron/diagonal-izquierda; t04-03-unidadbiogeografica=verde/puntos; t04-05-unidadclimatica=celeste/horizontal; t04-06-cronologiageologica=violeta/vertical; t04-07-precipitaciones=turquesa/horizontal; t04-08-temperatura=rojo/vertical; *t04-09-estacionmeteorologica=grafito/triangulo; t04-10-dominioterritorial=grafito/cruzada; *t04-11-unidadlitologica=naranja/solido; *t04-12-acuifero=azul/diagonal-derecha; t04-13-fisiograficoterrestre=ocre/puntos
dera-usos-suelo: t06-01-usosuelo=oliva/diagonal-izquierda; t06-02-paisaje=rosa/cruzada
dera-sistema-urbano: t07-01-poblaciones=violeta/vertical; t07-02-entidadsingular=ocre/horizontal; t07-05-edificacion=marron/solido; *t07-07-nucleosurbanos-pol=rosa/solido; t07-07-nucleosurbanos-pun=rosa/circulo
dera-zonas-verdes: t07-06-zonaverde=oliva/diagonal-derecha
dera-tejido-economico-productivo: *t08-01-espacioproductivo=azul/solido; *t08-02-arealogistica=naranja/diagonal-derecha; t08-03-cade=marron/cuadrado; t08-04-guadalinfo-puntosvuela=violeta/rombo; *t08-05-espaciotecnologico=rosa/rombo; *t08-06-industriaagroalimentaria=verde/triangulo; *t08-07-actividadextractiva=grafito/cruzada; t08-08-balsaminera=turquesa/puntos; t08-10-cotospesca=celeste/horizontal; t08-11-marcapnatural=oliva/triangulo
dera-transportes-comunicaciones: t09-02-aeropuerto-pol=violeta/solido; t09-02-aeropuerto-pun=violeta/circulo; t09-03-helipuerto=ocre/triangulo; t09-04-itv=oliva/rombo; t09-06-areaservicio=grafito/circulo; t09-07-gasolinera=rosa/cuadrado; *t09-08-estacionautobus=naranja/cuadrado; t09-09-paradaautobus=rojo/rombo; *t09-10-estaciontren=grafito/rombo; *t09-14-redcarreteras=rojo; t09-15-viariourbano=violeta; t09-17-puntokilometrico=naranja/triangulo; t09-18-redaforos=verde/circulo; t09-19-camino=marron; t09-20-sendero=ocre; *t09-21-ferrocarril=grafito; t09-22-viaspecuarias=naranja; *t09-23-carrilbici=rosa; t09-24-viaverde=oliva; t09-26-antena=turquesa/triangulo; t09-28-ccverdes=turquesa; t09-29-centrosconservacioncarreteras=celeste/rombo
dera-infraestructuras-energeticas-medioambientales: *t10-01-centralhidroelectrica=azul/triangulo; *t10-03-plantasolar=naranja/circulo; t10-05-biogas=oliva/triangulo; *t10-13-subestacionelectrica=rojo/cuadrado; *t10-14-lineaelectrica=rojo; *t10-18-gasoducto=azul; t10-19-oleoducto=marron; t10-21-almacenpetrolifero=marron/cuadrado; t10-25-equipamientonaturaleza=verde/triangulo; t10-26-infoca=ocre/rombo; *t10-27-edar=turquesa/rombo; t10-28-tratamientorsu=violeta/cuadrado; *t10-29-etap=celeste/circulo; t10-30-puntoslimpios=rosa/circulo
dera-patrimonio: t11-03-reca-pol=rosa/vertical; t11-03-reca-pun=rosa/cuadrado; t11-04-inventarioandaluzgeorrecursos=marron/cruzada; t11-05-cavidad=oliva/triangulo; t11-07-enp-figuraproteccion=turquesa/diagonal-izquierda; *t11-09-rednatura-zec=verde/puntos; t11-09-rednatura-zepa=celeste/horizontal; t11-10-reservabiosfera=oliva/puntos; t11-11-especialproteccion=naranja/diagonal-izquierda; t11-15-montes=ocre/horizontal; *t11-18-bienesprotegidos-pol=azul/diagonal-derecha; t11-19-entornosproteccionbic=violeta/vertical; *t11-21-patrimoniomundialbienes-pol=rojo/solido; t11-22-patrimoniomundialamortiguamiento=grafito/diagonal-derecha
dera-servicios: *t12-01-centrosalud=turquesa/cuadrado; *t12-02-hospital-cae=rojo/cuadrado; t12-03-sededistritosanidad=ocre/rombo; *t12-04-farmacia=verde/circulo; *t12-05-centroeducativo=azul/triangulo; t12-06-universidad=oliva/triangulo; t12-07-facultad=grafito/circulo; t12-08-campus=azul/solido; t12-09-archivobiblioteca=rosa/cuadrado; t12-10-juzgado=rojo/triangulo; t12-11-ayuntamiento=naranja/circulo; t12-12-cementerio=verde/rombo; t12-13-edificioreligioso=turquesa/triangulo; t12-14-grancomercio=celeste/cuadrado; t12-15-comercioabierto=azul/rombo; t12-16-abasto=marron/triangulo; t12-17-sae=violeta/rombo; t12-18-fpe=ocre/circulo; t12-20-museo=oliva/cuadrado; t12-21-alojamiento=grafito/cuadrado; t12-22-establecimientoocio=rosa/circulo; t12-23-oficinaturismo=rojo/rombo; *t12-24-instalacionesdeportivas=naranja/rombo; t12-25-campogolf=verde/puntos; *t12-26-policia=grafito/triangulo; t12-27-prision=naranja/triangulo; t12-28-correos=verde/cuadrado; t12-29-parquebomberos=turquesa/circulo; t12-30-palaciocongresos=celeste/triangulo; t12-31-zonamilitar=grafito/diagonal-derecha; t12-32-centrosjuntaandalucia=azul/circulo; t12-34-guardiacivil=marron/rombo; t12-35-gestionemergencias=violeta/triangulo; t12-36-organizacioneshumanitarias=ocre/cuadrado
dera-limites-administrativos: *t13-01-terminomunicipal=grafito/solido; *t13-24-barriourbano=naranja/puntos; t13-27-seccioncensal=turquesa/diagonal-izquierda; t13-31-demarcacionzbss=verde/cruzada; t13-45-areascinegeticas=oliva/vertical
cdau-callejero: portalpk=violeta/circulo; tramo=azul; *vial=rojo
espand-cordoba: parcelas-catastrales=ocre/vertical; *directorio-establecimientos=rojo/circulo
```

Reglas que cumple y que el test debe comprobar, por tema y tipo de geometría (un recurso mixto cuenta en cada tipo que contiene):

- Puntos: no se repite color + forma. Líneas: no se repite color. Polígonos: no se repite color + trama.
- Reparto: un color no se repite mientras quede otro sin usar (diferencia máxima de 1 entre el color más y el menos usado).
- Principales: color distinto entre sí y dentro de los ocho distinguibles.
- Una capa de más de 30.000 puntos usa `circulo` (hoy, `cdau-callejero/portalpk`).

**Procedimiento para recursos futuros:** se añade la entrada a mano eligiendo, en su tema y tipo, el color menos usado y, para ese color, la forma o trama libre menos usada. No se reasignan las entradas existentes. El test falla hasta que se añada.

### 3. Dónde vive y qué sustituye a `dataset.color`

- Módulo nuevo y puro `src/catalogo-presentacion.ts`: paleta, estilos por referencia, principales por tema (`Record` de id de tema a referencias) y funciones para consultar el estilo, las principales y las capas ordenadas de un tema. No importa MapLibre.
- `estiloPorDefecto(dataset, recurso)` conserva su firma y consulta la tabla con `dataset.id/recurso.id`. Devuelve `relleno` y `contorno` con el color (borde blanco si solo tiene puntos, como hoy) y añade `forma` o `trama`; omite `circulo` y `solido`, que son los valores implícitos. Sin entrada, usa `dataset.color` y, si no es válido, `COLOR_BASE`.
- `renderResultados` (panel Catálogo) deja de pintar un cuadrado con `dataset.color` y usa `renderSimbolos`, con el estilo actual si la capa está en la lista y el predeterminado si no.
- `anadirAlMapa` solo dibuja círculo y relleno liso: tras añadir la capa hay que llamar a `aplicarEstilo` para que salgan forma y trama.
- Leyenda, fila y «Restablecer simbología» ya parten de `estiloPorDefecto` y no necesitan otra fuente.

### 4. Orden de un tema

Grupos: puntos, líneas, polígonos. Un recurso mixto va en el primer grupo que le corresponda (`bus` y `zona-azul`, en puntos). Dentro del grupo, primero las principales y después el resto; en ambos casos, en el orden de `index.json`. La primera de la lista se dibuja encima. Un tema sin principales declaradas usa como tales sus 8 primeros recursos en el orden de `index.json`.

### 5. Capa apagada y sin descargar

`CapaCatalogo` no cambia: `visible` expresa lo que la persona ha pedido. El gestor conoce además los datos en caché, las descargas en curso y las fallidas, y expone un estado de descarga por capa: `pendiente`, `cargando`, `fallida` o `lista`.

| Situación | Comportamiento |
|---|---|
| Abrir un enlace o un tema | Todas las capas entran a la vez en la lista, en su orden final. Solo se descargan las visibles, en paralelo. |
| Activar una apagada sin datos | La casilla queda marcada y la fila muestra «Cargando…». Al llegar los datos se dibuja con el estilo **actual**, se reordena y se anuncia. |
| Descarga única | Una promesa compartida por referencia: activar, abrir la tabla o repetir el clic no lanzan otra petición. Lo descargado queda en caché, también al quitar la capa. |
| Apagar o quitar mientras carga | No se cancela la petición. Al llegar, los datos van a la caché y no se dibuja nada; la capa quitada no reaparece. |
| Fallo | `visible` vuelve a `false`, la fila muestra «No se pudo cargar. Actívala para reintentar.», se anuncia y no se guarda la promesa. Activarla o abrir su tabla lo reintenta. Las demás siguen. |
| Tabla de atributos | Sin datos, se descargan primero (la fila muestra «Cargando…») y luego se abre; la capa sigue apagada y no se añade al mapa. Si se piden varias tablas, solo se abre la última pedida; si la capa se quita o falla, no se abre. |
| Simbología | Color, transparencia, forma, tamaño y trama se pueden cambiar sin datos: se guardan y se aplican al dibujar. `aplicarEstilo` no debe tocar el mapa si la fuente no existe (hoy `aplicarForma` crearía una capa sin fuente). |
| Etiquetas | Los controles necesitan los atributos. Sin datos, en su lugar: «Las etiquetas estarán disponibles cuando se descarguen los datos de la capa.» |
| Centrar | Usa el `bbox` del índice; no descarga. |
| Reordenar, quitar | Sin datos solo cambian la lista. |
| Popup y atribuciones | Sin cambios: solo capas visibles y dibujadas para el popup; solo visibles para la atribución. |

Se aplica igual a `ocultas` en `?catalogo=`, en el Explorador y en el Gemelo urbano. «Cargar capa» del panel Catálogo se mantiene: descarga y, si va bien, añade la capa visible encima; si falla, no la añade. Una capa que ya está en la lista sigue mostrándose como «Cargada» en ese panel, aunque no se haya descargado.

El estado de carga y el fallo son texto visible, sin la opacidad de fila oculta, y se asocian a la casilla con `aria-describedby`.

### 6. Contrato de URL

| Caso | Resultado |
|---|---|
| `?tematica=<id>` en el Explorador | Abre el tema. La barra conserva `tematica` y no añade `catalogo` ni `ocultas`. |
| Añadir, quitar, reordenar o cambiar la visibilidad | Se retira `tematica` y se escriben `catalogo` y `ocultas`. No vuelve a `tematica` aunque se deshaga el cambio. Sin capas no se escribe ninguno de los dos; sin apagadas, no se escribe `ocultas`. |
| Cambiar simbología, abrir la tabla, mover el mapa, terminar o fallar una descarga inicial | No cuentan como cambio: se conserva `tematica`. |
| `tematica` y `catalogo` no vacío | Prevalece `catalogo`; `tematica` se ignora sin aviso y se retira de la barra. |
| `tematica` y `ocultas` sin `catalogo` | `ocultas` se ignora con el aviso existente y se retira de la barra. |
| `tematica` inexistente | El visor se abre sin capas, con el aviso visible y anunciado «La temática del enlace no existe.», y se retira de la barra. |
| `tematica` vacía | Como si no estuviera. |
| `tematica` con `cam` | Se abre el tema y `cam` fija la cámara, sin encuadre automático. Al cambiar las capas, `cam` se conserva como hoy. |
| `tematica` en el Gemelo urbano o la Vista aérea 3D | Se ignora sin aviso, como cualquier parámetro desconocido. |
| «Compartir» | Siempre `cam`, `catalogo` y, si hay apagadas, `ocultas`; nunca `tematica`. Las capas sin descargar van en `ocultas`; las que se están cargando, como visibles; las fallidas, en `ocultas`. |
| «Compartir» con `tematica` antes de cargar el índice | El botón está deshabilitado hasta que el índice cargue o falle, porque aún no se conocen las capas. Con `catalogo`, el enlace usa las referencias recibidas, como hoy. |
| Falla el índice | Mensaje actual; la barra conserva `tematica` para poder recargar. |

Para distinguir un fallo inicial de un cambio de la persona, se compara la lista con la abierta (referencias, orden y visibilidad), contando una capa fallida como visible. La primera diferencia retira `tematica` definitivamente.

Con el registro inmediato sobran `capasPendientes`, `capasParaEnlace` e `insertarSegunOrden`: la barra y el enlace salen de `gestor.capas()`.

**Encuadre:** unión de los `bbox` de las capas visibles (todas si no hay ninguna visible), una sola vez, al registrar las capas y sin esperar a las descargas. Sirve para `tematica` y para `catalogo` sin `cam`. Único cambio en enlaces existentes: hoy el encuadre incluye también las capas de `ocultas`.

### 7. Anuncio, panel y foco

- Durante la apertura las capas no emiten mensajes. Al terminar todas las descargas se escribe **un** mensaje en `#viewer-status`: «Temática «Hidrografía» abierta: 6 capas visibles y 8 apagadas.» y, si procede, «No se pudieron cargar: <nombres>.»; las fallidas cuentan como apagadas.
- Con `tematica` no se escribe el mensaje inicial «Mapa base: …», y los avisos del enlace se anteponen a ese resumen en lugar de anunciarse aparte. Siguen visibles en `#viewer-notice`.
- `?catalogo=` usa el mismo mecanismo: un único resumen («2 capas visibles y 1 apagada.»), con el aviso de capas inexistentes incluido.
- «Capas cargadas» se despliega al abrir un tema, salvo con `(max-width: 740px)`, donde taparía el mapa; es el corte que ya usa la leyenda LOD1. Allí el contador del botón indica cuántas hay. `?catalogo=` no despliega el panel, como hoy.
- Abrir el panel no mueve el foco. Los repintados por descargas conservan el foco en el mismo control, como hace `pintarCapas`.

### 8. Tarjeta de temática

El `<li>` pasa a ser la tarjeta, con dos enlaces hermanos: el actual `a.cat-theme` (filtro, `data-nav`, `aria-current`) y «Ver en el mapa», a `./visor.html?tematica=<id>`, sin `data-nav` y con nombre accesible «Ver en el mapa: <nombre del tema>». Orden de tabulación: filtro y mapa. Foco visible en ambos y altura mínima de 44 px en el nuevo. Un tema sin recursos no lo muestra.

## Acceptance Scenarios

Cada escenario corresponde a la condición del Issue con el mismo número.

1. **Estilo para todos.** Given el `index.json` versionado, When se recorren sus recursos, Then todos tienen entrada y se cumplen las reglas del apartado 2; no hay entradas sobrantes. Given una copia en memoria con un recurso nuevo, Then la comprobación lo señala.
2. **Principales.** Given la lista de principales, Then coincide con la del Issue (61 referencias en 14 temas), existen, pertenecen a su tema y no repiten color por tipo de geometría.
3. **Mismo aspecto.** Given un recurso, When se carga suelto, desde su tema o desde un enlace compartido, Then tiene el mismo estilo; When cambio su simbología y pulso «Restablecer simbología», Then vuelve a él; And el panel Catálogo, la fila y la leyenda muestran el símbolo del mapa.
4. **Dos acciones.** Given una tarjeta de temática, When la recorro con el teclado, Then encuentro el filtro y «Ver en el mapa», con nombres distintos; el filtro funciona como antes y ningún enlace contiene a otro.
5. **Abrir los 14 temas.** Given `?tematica=<id>`, When se abre, Then las principales están visibles, el resto apagadas, en el orden del apartado 4 y con el encuadre de las visibles; el panel sigue el apartado 7.
6. **Carga diferida.** Given un tema abierto, Then solo se han pedido los GeoJSON visibles; con `callejero-direcciones` no se piden `portalpk` ni `tramo`. When activo una apagada y abro su tabla a la vez, Then hay una sola petición. When falla, Then queda apagada con aviso y activarla de nuevo la pide otra vez; las demás se cargan. When abro la tabla de una apagada, Then se descarga y sigue apagada.
7. **Contrato de URL.** Se cumple cada fila del apartado 6.
8. **Enlaces existentes.** Given `?catalogo=`, `ocultas`, `cam` o una referencia antigua, Then se abren las mismas capas, con el mismo orden y visibilidad, y `cam` fija la cámara.
9. **Un anuncio.** Given un tema con varias visibles, incluida una que falla, Then `#viewer-status` recibe un único mensaje durante la apertura.
10. **Paleta.** Given Equipamientos, Hidrografía, Medio físico y Movilidad sobre ortofoto y OpenStreetMap, When se revisan con simulación de protanopia y deuteranopia, Then resultado y límites quedan en la PR.
11. **Navegador.** Given Equipamientos, Hidrografía, Medio físico y Callejero a 320, 375, 768 y 1280 px, Then no hay errores propios en consola ni desbordamiento horizontal; con capturas en la PR.
12. **Comandos.** `npm run check`, `npm run build` y `./init.sh` terminan bien.

## Repository Research

### Files Inspected

- `src/viewer-catalog-layers.ts`, `viewer-catalog-symbols.ts`, `viewer-catalog-panels.ts`: completos. `viewer-catalog-table.ts` y `viewer-catalog-popup.ts`: apertura, cierre y sincronización.
- `src/viewer.ts`: arranque, estado inicial, sincronización de URL y montaje del catálogo. `viewer-share.ts`, `viewer-apps.ts`, `viewer-share-panel.ts`, `viewer-chrome.ts` (`setupToolbarLayout`).
- `src/catalogo.ts`, `src/catalogo-data.ts`, reglas `.cat-theme*` y `.catalog-*` de `src/style.css`, y los tests de estos módulos.
- `public/data/catalogo/index.json`: 28 conjuntos, 178 recursos, 14 temas; cada conjunto tiene hoy un solo tema.
- Specs `visor-capas-catalogo-simbologia` y `compartir-vista` (parcial), ADR 0012, `DESIGN.md`.

### Existing Patterns To Follow

- Estado puro separado del mapa; textos escapados antes de ir a HTML; mensajes con `onMensaje`.
- Tests con el `index.json` real, `mapaFalso()` y `fetch` simulado (`abrirConCapaPendiente` en `viewer.test.ts`).

### Current Gaps

- `cargarVarias` descarga también las ocultas y emite un mensaje por capa; la fila no refleja carga ni fallo.
- No hay E2E persistente: el flujo se cubre con Vitest y jsdom, y con la comprobación manual en navegador.

### Tests actuales que cambian

- `viewer-catalog-layers.test.ts`: «deriva estilo por defecto…» deja de esperar `dataset.color` y cubre también el recurso sin entrada. Los casos que usan `paradas-de-taxi` como círculo (estilo, transparencia, icono) pasan a un recurso con `circulo`, como `patrimonio-cultura/patios-2023`. «restaura capas ocultas…» comprueba que no se descarga ni se dibuja. «no deshace lo que el usuario añade…» parte de la lista completa. `zona-azul` usa icono en lugar de círculo.
- `viewer.test.ts`, «enlace mientras cargan las capas»: una capa oculta ya no se pide, y una visible que falla queda en la lista y en `ocultas`. Se reescriben con ese contrato, sin perder la comprobación de referencias antiguas.
- `viewer-catalog-panels.test.ts`: el gestor simulado necesita los métodos nuevos.
- `catalogo.test.ts`: se añade la segunda acción; el recuento de 14 `.cat-theme` se mantiene.

Cambiar estas expectativas es consecuencia del alcance aprobado, no una relajación de la verificación.

## Expected File Changes

- `src/catalogo-presentacion.ts` y su test — crear: paleta, tabla, principales y orden.
- `src/viewer-catalog-layers.ts` — estilo por defecto, descarga diferida, registro conjunto, estado de descarga.
- `src/viewer-catalog-panels.ts` — símbolos en resultados, estado de fila, tabla con descarga previa, nota de etiquetas.
- `src/viewer-share.ts` — leer `tematica` (solo Explorador). `serializarVista` no cambia.
- `src/viewer.ts` — apertura del tema, barra, «Compartir», anuncio y panel.
- `src/catalogo.ts`, `src/catalogo-data.ts` — segunda acción y `urlVisorTema`.
- `src/viewer-apps.ts` — ficha del Explorador: abrir un tema completo y que las capas apagadas se descargan al activarlas.
- `src/style.css` — tarjeta con dos acciones, símbolos en resultados y estado de fila.
- Tests de los módulos anteriores.

## Visual Design Impact

- UI: sí. Fuente: `DESIGN.md`. Sin artefacto de diseño nuevo.
- Pantallas: listado del catálogo, panel Catálogo, panel «Capas cargadas» y mapa.
- Estados: capa pendiente, cargando, fallida y lista; tarjeta con el filtro activo.
- La paleta es solo cartográfica: no se crean tokens de interfaz con ella.

## Durable Documentation Impact

- `DESIGN.md`: actualizar — paleta cartográfica (hex, los ocho distinguibles, límites y regla de asignación), separada de los colores de la interfaz.
- `docs/specs/compartir-vista.md`: actualizar — fila `tematica` en el contrato de URL y capas de `ocultas` sin descargar.
- `AGENTS.md`, `ARCHITECTURE.md`, `CONSTRAINTS.md`, ADR: no necesario — no cambian reglas ni arquitectura.
- `PROGRESS.md` y `feature_list.json`: estado y evidencias, según el procedimiento.

## Implementation Tasks

- [ ] 1. Crear `catalogo-presentacion.ts` con la tabla literal del apartado 2 y sus tests (condiciones 1 y 2).
- [ ] 2. Conectar `estiloPorDefecto`, el dibujo inicial y el panel Catálogo (condición 3).
- [ ] 3. Implementar en el gestor el registro conjunto, la descarga única y diferida, el fallo y el reintento (condición 6).
- [ ] 4. Adaptar el panel de capas y la tabla de atributos (condición 6).
- [ ] 5. Leer `tematica`, abrir el tema y simplificar barra y «Compartir» (condiciones 5, 7 y 8).
- [ ] 6. Resumen único, despliegue del panel y foco (condiciones 5 y 9).
- [ ] 7. Tarjeta de temática con dos acciones (condición 4).
- [ ] 8. Documentación, comprobación en navegador y comandos (condiciones 10, 11 y 12).

**Modelo recomendado:** `sonnet` (`claude-sonnet-5-6`), effort `medium` para las tareas 1, 2, 7 y 8; la tabla y los contratos ya están decididos. `opus` (`claude-opus-5-6`), effort `medium`, para las tareas 3 a 6, por la concurrencia entre descargas, lista y URL; si se implementa todo en una sesión, usar este. Subir a `high` si tras una vuelta de corrección persisten carreras entre descarga, apagado y URL.

## Verification Plan

| Condición | Método |
|---|---|
| 1, 2 | Vitest en `catalogo-presentacion.test.ts` contra `index.json`; el caso del recurso nuevo usa una copia en memoria. La lista de principales se contrasta con la del Issue. |
| 3 | Vitest: mismo `estilo` por `cargar`, por tema y por enlace; restablecer; símbolos de resultados, fila y leyenda para un punto con forma, una línea y un polígono con trama; `addLayer`/`fill-pattern`/`icon-image` en `mapaFalso()`. |
| 4 | Vitest: dos enlaces por tarjeta, nombres accesibles distintos, sin `a a`, `href` correctos. Manual: Tab y Enter en ambos. |
| 5 | Vitest parametrizado con los 14 temas: visibles, apagadas, orden y límites pasados a `fitBounds`; panel abierto y, con `matchMedia` móvil, cerrado; foco sin mover. |
| 6 | Vitest con `fetch` simulado: URL pedidas al abrir cada tema, petición única con activación y tabla simultáneas, fallo y reintento, apagar o quitar durante la carga, simbología editada sin datos. |
| 7, 8 | Vitest en `viewer-share.test.ts` y `viewer.test.ts`: una prueba por fila del apartado 6, y las existentes de `cam`, `ocultas` y referencias antiguas. |
| 9 | Vitest: `MutationObserver` sobre `#viewer-status` desde el arranque hasta el final de las descargas; un solo mensaje, también con un fallo. |
| 10 | Manual: simulación de deficiencias de visión de las herramientas del navegador sobre ortofoto y OpenStreetMap; anotar pares confusos y capas poco visibles. |
| 11 | Manual con `npm run preview`: los cuatro temas y anchos, consola, `scrollWidth` igual a `clientWidth`, red sin GeoJSON de capas apagadas, y capturas. |
| 12 | `npm run check`, `npm run build` y `./init.sh` (no inicia servidores). |

Sin E2E nuevo: el repositorio no tiene arnés y añadirlo exigiría una dependencia.

## Risks

- **Superposición:** en `ciudad-limites` y `medio-fisico-territorio` hay polígonos que cubren todo el municipio. Tramas y colores reducen la mancha, pero no la eliminan si se activan todas.
- **Longitud del enlace:** con todas las capas de Movilidad o Equipamientos, las referencias de `catalogo` suman unos 1.550 caracteres y el enlace completo ronda los 3.000. Algunas aplicaciones de mensajería podrían recortarlo; no se ha comprobado.
- **Panel sobre el mapa:** en escritorio, «Capas cargadas» tapa parte del encuadre; no se compensa.
- **Capas pesadas:** activar `portalpk` descarga 31 MB; el tamaño ya figura en la información de la capa.

## Evidence To Capture

- Nombres de los tests por condición y salida de los comandos.
- Resultado de la revisión de paleta y sus límites, capturas por tema y ancho, y peticiones de red al abrir `callejero-direcciones`.

## Validator Checklist

- [ ] Los 12 escenarios se cumplen y tienen evidencia.
- [ ] La tabla de `src/` coincide con la de esta especificación.
- [ ] `git diff` no toca `public/data/`, `data-pipeline/`, `docs/adr/` ni `package*.json`.
- [ ] Las capas apagadas no generan peticiones en el Explorador ni en el Gemelo urbano.
- [ ] Los tests modificados se limitan a los enumerados y no pierden cobertura.
- [ ] La comprobación en navegador justifica la ausencia de E2E.
- [ ] Documentación, `feature_list.json` y `PROGRESS.md` actualizados.
- [ ] Sin alcance añadido.
