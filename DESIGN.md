# DESIGN: qurtuba-geohub

Estado: dirección visual adoptada (propuesta 04, archivo y estratos) e implementación global integrada mediante la PR #80 (Issue #79). El ADR 0010 continúa propuesto. Fecha de decisión: 2026-12-08; actualización: 2026-12-12.

## Insumos de diseño

- Identidad propia (logo, colores, tipografía): dirección **archivo y estratos** en [brief de identidad visual](docs/design/brand-brief.md) y [ADR 0010](docs/adr/0010-identidad-visual.md), propuesto. La PR #80 integró los tokens globales, las fuentes autoalojadas y el símbolo mínimo; la portada editorial adopta el símbolo Q y su favicon.
- Referencias de inspiración: landing, paneles de mando, aplicaciones y mapas de CARTO aportados por el autor (2026-12-08). Se usan como inspiración de estructura y trato del cromo; no se copian marca, azul corporativo, tokens ni componentes.
- Sistema visual: [tablero de paleta, tipografía, motivo y componentes](docs/design/system/sistema-visual.html) ([captura](docs/design/system/sistema-visual.png)). Es la referencia para validar la dirección.
- Moodboards: [Ruta C · visor](docs/design/moodboards/ruta-c-visor.png) y [Ruta C · documento](docs/design/moodboards/ruta-c-documento.png) documentan la variante de dos superficies, descartada. Las rutas A y B se conservan como registro de alternativas.
- Pantallas de ejemplo: [visor 2D](docs/design/screens/visor-2d.png), [visor 3D](docs/design/screens/visor-3d.png), [portada](docs/design/screens/portada.png), [catálogo](docs/design/screens/catalogo.png), [laboratorio](docs/design/screens/laboratorio.png) y [móvil](docs/design/screens/movil.png). Son maquetas estáticas de apoyo, no código de producto.

## Dirección visual adoptada

Papel blanco, cromo mínimo, una señal verde y un burdeos de dominio, decidida por el mantenedor el 2026-12-08. Se abandona el visor oscuro y la superficie verde grisácea anterior:

- **Fondo** `#FFFFFF`; **niebla** `#F6F8F6`; **tinta** `#0B1B13`; **señal** verde `#0B7A4B`; **señal tinta** `#064D2F`.
- **Burdeos de dominio** `#6F1B32` (texto) y `#8C2340` (filete) sobre `#F5E7EA`: marca el ámbito del laboratorio y de los experimentos, nunca la interacción.
- El mapa y el 3D usan su propia gama: base `#EEF3EE`, huella `#D8E4DA`, contorno `#B9CBBD`, agua `#D3E7ED` y parque `#DDEDDD`.
- Una sola señal verde para interacción y estado; el burdeos no se pulsa ni cambia de estado. Ámbar y error solo para estados; paleta categórica separada para gráficos.
- **Montserrat** para display, **Inter** para interfaz y lectura, **IBM Plex Mono** para cifras, fechas e identificadores. Sin serif.
- Motivo **archivo y estratos**: retícula editorial, numeración de capítulos y trama de curvas de nivel en el hero; se retiran las líneas apiladas repetidas en separadores, tarjetas y cabeceras.
- Radios de 4/8/12/16 px y una sola elevación de tarjeta. Sin degradados ni sombras de color.

Paletas, contrastes y reglas de uso en el brief. Durante la implementación, los agentes de código deben:

- No introducir colores ni tipografías fuera de los tokens, ni crear un tema oscuro paralelo.
- La especificación global está en `docs/specs/identidad-visual-global.md`; durante su implementación, los tokens semánticos sustituyen a los provisionales en `src/style.css`.
- Priorizar claridad de datos y legibilidad sobre decoración.

## Portada editorial

La portada presenta la iniciativa, no un producto comercial ni un portafolio. Su jerarquía es:

1. Cabecera y navegación con acceso a las tres aplicaciones (Explorador, Gemelo urbano y Vista aérea 3D), al catálogo, a Cuaderno y a Origen.
2. Hero con el propósito territorial y tres accesos con nombre propio: Explorador (único CTA principal, relleno), Gemelo urbano y Cuaderno (con borde), más el enlace de lectura «Cómo se organiza», sin borde ni fondo. No hay dos enlaces al visor en el hero.
3. Índice de capítulos persistente que permite saltar a cualquier bloque sin volver al hero y señala el capítulo en lectura.
4. **01 Proyecto**: enfoque de datos abiertos, conocimiento territorial y gemelo digital como horizonte transversal, con una cita destacada.
5. **02 Modelo**: ámbitos Datos, Explorar, Analizar, Laboratorio y Cuaderno, sin leyenda ni distintivos de estado.
6. **03 Laboratorio**: resumen de «IA en Qurtuba» en un párrafo y un enlace a «Cómo se construye Qurtuba», en burdeos y texto claro. El detalle de las tres líneas de IA está en el apartado `#lineas-ia` de esa página.
7. **04 Capacidades**: capacidades disponibles o en desarrollo, cada una con su estado, y aplicaciones publicadas. Cada tarjeta de aplicación incluye una captura real (WebP en `public/media/aplicaciones/`, con texto alternativo, `width`/`height`, carga diferida y sin pie de foto) a la izquierda desde 701 px y sobre el texto en una columna hasta 700 px; los enlaces quedan bajo la descripción. Procedimiento de regeneración: [docs/development/capturas-portada.md](docs/development/capturas-portada.md). No hay subcapítulo con lo que falta. La tarjeta «Catálogo de datos» muestra, entre el texto y el enlace, cuatro cifras (temáticas, datasets, recursos y organismos) calculadas en el build a partir de `public/data/catalogo/index.json` (sin petición en el navegador; si el índice no se puede leer al compilar, la tarjeta sale sin cifras). Las mismas cifras aparecen en la cabecera del listado de `catalogo.html`; Montserrat para el número, color `--ink`, etiqueta en `--muted`.
8. **05 Cuaderno**: método y aprendizaje en un párrafo y un enlace a la sección editorial. En el texto de la portada (`<main>`), «Cuaderno» aparece como máximo cuatro veces.
9. **06 Principios**: apartado editorial en un cierre oscuro, con titular, introducción de dos párrafos, cuatro principios numerados (apertura y reutilización, transparencia y trazabilidad, interoperabilidad, calidad y reproducibilidad) cada uno con un icono lineal decorativo, y un cierre sobre los límites de la información con filete vertical. Dos columnas desde 701 px y una hasta 700 px; sin tarjetas, fondos ni fotografías.
10. Pie editorial con misión, estado, fuentes, licencias y referencias. La columna «Proyecto» no enlaza directamente al repositorio; la columna «Recursos» sí.

La portada no incluye un bloque biográfico. Por decisión del mantenedor (2027-01-01, #321), nombra al autor una sola vez en el texto del proyecto, en una frase con enlace a Origen y sin foto. El pie lo nombra también con enlace a Origen, y Origen se escribe en primera persona e incluye su foto en un círculo. El autor no tiene sección propia, currículum, firma ni logotipo personal; no hay foto en la cabecera ni en la portada, y Geoinnova solo se menciona en Origen.

Reglas de la portada:

- Voz (#334): la portada se escribe en impersonal y trata de «tú» a quien lee; solo Origen usa la primera persona del singular. No se usa «nosotros», porque es una iniciativa personal. La plataforma no «declara», «apuesta» ni «aporta valor»: se dice qué hay y qué falta. Se evitan «no es solo…», los titulares en dos mitades contrapuestas y las aclaraciones sobre lo que algo no es, salvo que informen de un límite real.
- El gemelo digital no se presenta como capítulo propio ni como sinónimo de visor 3D.
- La línea de IA aplicada a SIG se describe como experimentación y transferencia, nunca como funcionalidad desplegada.
- La página `origen.html` es una ficha editorial sobria, escrita en primera persona, con enlaces integrados en el texto; incluye una única foto circular del autor en Trayectoria, integrada en el párrafo de presentación, que la rodea; no incluye firma, logotipo personal, currículum exhaustivo ni métricas efímeras.
- La portada incorpora una trama de curvas de nivel como textura territorial, teñida con el verde de señal y un acento burdeos. Es decorativa, se marca `aria-hidden`, usa los tokens existentes y no se presenta como un mapa ni como datos reales.
- Los capítulos alternan papel y niebla, salvo Laboratorio en burdeos y el cierre de Principios en verde profundo; cada uno abre con antetítulo, sin prefijo numeral duplicado, y la numeración se mantiene en el índice y como marca de fondo decorativa. Los números gigantes son decorativos y se generan con pseudoelementos CSS, fuera del contenido accesible.
- El índice de capítulos es una franja sticky de seis columnas en escritorio que pasa a desplazamiento horizontal en móvil. Usa `aria-current="location"` para señalar la lectura y no repite el motivo de líneas.
- La franja del índice ocupa todo el ancho del viewport y adopta el tono del capítulo que queda debajo: papel en los capítulos claros, burdeos en Laboratorio y verde profundo en el cierre oscuro, invirtiendo texto, numeración, separadores y foco. Cuaderno y Origen reutilizan el mismo comportamiento para no dejar una banda clara sobre superficies de contraste.
- El burdeos se limita al capítulo de Laboratorio, al apartado `#lineas-ia` de «Cómo se construye Qurtuba» y a la línea de experimentación; no identifica al impulsor.
- Los estados de cada capacidad y aplicación deben coincidir con la implementación y con `feature_list.json`. Solo hay tres: **Disponible**, **En desarrollo** y **Planificado**, definidos una vez en `src/app.ts`. Se muestran en «Capacidades» y en las aplicaciones; los ámbitos del capítulo Modelo no llevan estado ni leyenda.

Capturas de la implementación (2026-12-12): [escritorio, página completa](docs/design/screens/portada-editorial-escritorio.png) y [móvil, página completa](docs/design/screens/portada-editorial-movil.png). No son maquetas: muestran la portada real construida a 1440 y 375 px.

## Cuaderno y Origen

Cuaderno y Origen comparten el cromo editorial de la portada: la misma cabecera con Proyecto, Explorador, Gemelo urbano, Vista aérea 3D, Catálogo, Cuaderno y Origen, el indicador de estado y el pie con misión, tres columnas de enlaces, atribución y vuelta al inicio. La cabecera y el pie se generan desde `src/site-chrome.ts` para que las páginas de la aplicación y las páginas estáticas de Cuaderno utilicen una única fuente.

- **Cuaderno**: hero editorial, índice local sticky (Artículos, Etiquetas y Criterio), listado de artículos en franja de niebla, nube de etiquetas y cierre oscuro de criterio editorial. La ficha de artículo usa hero de papel, banda de lectura en niebla, prosa y ficha lateral sticky con fecha, autoría y acciones de compartir, además de navegación anterior y siguiente.
- **Origen**: hero editorial, índice local de dos apartados (Trayectoria y Criterio), capítulo de trayectoria en niebla con la prosa profesional y cierre oscuro con acciones.
- Se reutilizan los tokens, las tipografías, las bandas de capítulo y el pie existentes. No se introduce una identidad paralela ni nuevas dependencias.
- Los objetivos táctiles de la navegación compartida mantienen al menos 44 px de alto y la navegación se reorganiza en una fila propia hasta 1100 px de ancho. Hasta 700 px la cabecera se reduce a la marca y un botón «Menú» que despliega la navegación debajo, empujando el contenido, con las tres aplicaciones agrupadas bajo el rótulo «Aplicaciones»; sin JavaScript se muestran todos los enlaces.

## Superficies principales (según el MVP)

- Visor único 2D/3D: teselas PNOA/LiDAR como contexto y LOD1 de Catastro del piloto Noroeste como capa interactiva independiente, con Mediciones y búsqueda.
- Catálogo de datos abiertos: listado descargable con metadatos de procedencia.
- Paneles de datos vivos (por ejemplo, el indicador IoT).
- Laboratorio de ideas: experimentos con su ficha.
- Página de estado pública con la última actualización de cada conjunto de datos y feed.

## Visor único implementado

- Entrada pública enlazada desde la portada, con la marca como retorno visible a esta.
- Un único visor estático con **Explorar** como estado inicial limpio: mapa navegable en 2D y 3D sin navegación entre aplicaciones ni recarga de página. La cabecera muestra solo la marca.
- La barra única reúne buscador, selector 2D/3D, selector de mapa base, menú desplegable **Mediciones**, menú desplegable **Capas** y enlace **Ficha**. El menú Mediciones agrupa coordenadas, distancia, longitud y área en 2D y la consulta PNOA 3D; solo muestra las herramientas de la vista activa. Las acciones y resultados se muestran en un panel contextual independiente.
- **Capacidades del visor**: Mediciones y Edificios 3D. El menú Capas ofrece controles independientes para las teselas 3D PNOA (activas por defecto en 3D, deshabilitadas con explicación en 2D) y para la capa de edificios LOD1 del piloto Noroeste (2D/3D, inactiva por defecto y bajo demanda). Ambas capas pueden convivir en 3D como contexto visual, sin co-registro vertical ni mediciones combinadas; el datum vertical permanece sin verificar.
- `ficha.html` sin parámetro muestra la ficha general, con las tres aplicaciones y la versión de cada una, y `ficha.html?app=<id>` la ficha de una aplicación (`docs/specs/fichas-aplicaciones.md`). Los identificadores antiguos `?app=mediciones` y `?app=edificios-noroeste` siguen abriendo su ficha.
- Estructura de la ficha: cabecera con la versión (fecha del último cambio), «Qué permite», «Cómo se usa», «Vistas y herramientas», «Alcance», «Datos y procedencia», «Limitaciones», «Historial de cambios» y «Próximos pasos» («Planificado» y «En estudio»). Las tareas, el historial y los próximos pasos ocupan todo el ancho. El texto visible no usa jerga; lo técnico queda en «Detalle técnico», un `<details>` cerrado. El tipo de cada cambio se escribe, no se codifica por color.
- Vista inicial 2D de Córdoba con controles MapLibre, mapa base PNOA por defecto y estado accesible.
- El modo 3D carga las teselas PNOA bajo demanda.
- La cámara parte de la configuración de Explorar o del piloto LOD1 cuando se abre con `capa=lod1`, pero no impone límites geográficos: la delimitación de áreas demostrativas sigue pendiente.
- En móvil, la cabecera y la barra se reorganizan sin franja de aplicaciones; los menús y paneles se apilan sobre el mapa, los controles táctiles mantienen al menos 44 px y la ficha pasa a icono.

## Gemelo urbano como dashboard

Composición propia (`docs/specs/gemelo-dashboard.md`, #268), implementada en tres anchos. Capturas: [escritorio](docs/design/screens/gemelo-dashboard-real-escritorio.png), [escritorio con ficha](docs/design/screens/gemelo-dashboard-real-escritorio-ficha.png) y [móvil](docs/design/screens/gemelo-dashboard-real-movil.png) (ortofoto PNOA · IGN, CC BY 4.0 SCNE).

- **Cabecera:** marca, `h1` «Gemelo urbano», selector de ámbito y enlaces al Explorador, la Vista aérea 3D y la ficha.
- **Indicadores:** edificios, inmuebles residenciales, altura mediana y año mediano del ámbito elegido. No cambian al mover el mapa. Con filtros describen los edificios que cumplen y lo dicen.
- **Filtros activos:** entre los indicadores y el mapa, «N de M edificios», una etiqueta por filtro con su botón para quitarlo y «Quitar filtros». Sin filtros no ocupa espacio.
- **Mapa:** barra de herramientas en su propia fila, encima del mapa; paneles y ficha del edificio sobre el mapa, sin tapar indicadores ni gráficos. Mide al menos 420 px de alto.
- **Gráficos:** uso prioritario, inmuebles residenciales y década de construcción. Solo uno da color al mapa («En el mapa»); los otros usan `--contour-strong`. El gráfico activo es la leyenda; en construcción, las siete clases del mapa agrupan décadas completas y solo «Sin dato» va aparte. Las barras marcadas se distinguen por borde y negrita, no solo por color. Las décadas se eligen también con las listas «Desde» y «Hasta», único control en la composición estrecha.
- **Zona dibujada:** «Filtrar por zona», en la barra, abre un panel compacto con «Añadir vértice en el centro», «Terminar», «Deshacer» y «Cancelar», y una cruz en el centro del mapa. Mientras se dibuja, el panel baja al pie del mapa para dejar libre el centro. El contorno es una línea oscura con halo claro, visible sobre PNOA y OpenStreetMap en 2D y 3D. En 3D no se dibuja: se ofrece «Cambiar a vista 2D». Capturas: [escritorio](docs/design/screens/gemelo-filtros-zona-escritorio.png) y [móvil](docs/design/screens/gemelo-filtros-zona-movil.png) (ortofoto PNOA · IGN, CC BY 4.0 SCNE).
- **Edificios que no cumplen los filtros:** gris neutro translúcido, sin color de temática. Los que cumplen se dibujan encima, con el borde más marcado.
- **Calidad y cobertura:** siempre a la vista, sin desplegar.
- **Más de 1.100 px:** gráficos en una columna a la derecha. **De 741 a 1.100 px:** gráficos debajo.
- **740 px o menos, o pantalla táctil de 500 px de alto o menos:** la aplicación ocupa la pantalla y solo se desplaza el contenido del panel inferior. El panel tiene dos vistas, «Resumen» y «Edificio», y dos estados, plegado (los cuatro indicadores o la cabecera de la ficha) y ampliado. Con 500 px de alto o menos es lateral. Ampliado deja al mapa al menos el 40 % del alto, o del ancho si es lateral.
  - Sobre el mapa: «Buscar» y «Herramientas» (agrupa el resto) a la izquierda; zoom y «Centrar en el ámbito» a la derecha. Abrir una herramienta pliega el panel y ampliarlo la cierra.
  - Un selector (Uso, Residenciales, Construcción) cambia a la vez el gráfico visible y el mapa. Los enlaces de la cabecera pasan a «Menú».
- Los edificios de los demás ámbitos se ven atenuados. Noroeste se rotula «Noroeste (zona piloto)».

## Ficha de conjunto de datos y búsqueda del catálogo

Especificación: `docs/specs/catalogo-ficha-busqueda.md` (#357).

- **Orden de la ficha:** título, descripción y temáticas; «Datos esenciales» (productor, fecha, licencia y ámbito); «Recursos disponibles», con una tarjeta por recurso y la tabla comparativa plegada; y «Más información» (atribución, fuente, formato e INSPIRE).
- **Fecha:** significa algo distinto según la fuente. Se muestra siempre con su etiqueta, y en la ficha con su explicación (`src/catalogo-fechas.ts`). Un conjunto nuevo registra ahí el significado. Sin dato: «Fecha no disponible». El panel Catálogo de los visores todavía muestra «Actualizado».
- **Recurso buscado:** la búsqueda enlaza hasta tres recursos coincidentes y pliega el resto. La ficha lleva el foco a la tarjeta enlazada y la marca con borde y el texto «Recurso buscado», sin depender solo del color.

### Descripciones del catálogo

Las descripciones de conjuntos y recursos municipales están en `src/catalogo-textos.ts`, no en el índice (spec `catalogo-descripciones`); cada alta necesita su texto y un test lo exige.

- Una idea por frase, 25 palabras como máximo y sin siglas sin explicar.
- Describen lo que hay en los datos, sin afirmar vigencia, cobertura ni calidad, y sin cifras que cambien al actualizar.
- El uso empieza por infinitivo en minúscula, es una posibilidad y solo se ve en la ficha («Puede servir para…»). No cuenta en la búsqueda.
- Las advertencias o la procedencia del texto del índice no se pierden: se muestran completas debajo.

## Paleta cartográfica

Colores de las capas del catálogo sobre el mapa. Son independientes de los colores de la interfaz y no se usan como tokens de ella. Se definen en `src/catalogo-presentacion.ts`.

| Distinguibles | Hex | | Resto | Hex |
|---|---|---|---|---|
| `azul` | `#235ccd` | | `oliva` | `#748d41` |
| `celeste` | `#0f94d1` | | `ocre` | `#967d18` |
| `turquesa` | `#0e6060` | | `violeta` | `#8b2f94` |
| `verde` | `#058a5c` | | `marron` | `#503023` |
| `naranja` | `#e94c01` | | | |
| `rojo` | `#be0b26` | | | |
| `rosa` | `#bf5e91` | | | |
| `grafito` | `#202d30` | | | |

**Asignación.** Cada recurso tiene un estilo fijo (color y, según la geometría, forma de punto o trama). Dentro de un tema no se repite color + forma entre puntos, color entre líneas ni color + trama entre polígonos, y un color no se repite mientras quede otro sin usar. Las capas principales de cada tema usan colores distintos entre los ocho distinguibles. Una capa de más de 30.000 puntos usa el círculo. Un recurso nuevo toma, en su tema y tipo, el color menos usado y la forma o trama libre menos usada con él, sin reasignar los existentes.

**Límites conocidos.** El color no basta por sí solo; la forma y la trama lo acompañan:

- Con los doce colores, en deuteranopia y protanopia se confunden `ocre`/`oliva`, `ocre`/`naranja`, `violeta`/`azul`, `oliva`/`verde` y `marron`/`rojo`.
- Sobre el fondo de OpenStreetMap, `celeste` queda algo por debajo de 3:1 (2,96).
- Sobre ortofoto, los colores medios tienen poco contraste de luminancia y se separan por tono; el peor caso es `verde` en deuteranopia, por lo que ninguna línea principal lo usa.

## Restricciones técnicas del visor

Motor MapLibre GL JS + deck.gl (ver `docs/adr/0002-maplibre-deckgl-como-motor-3d.md`).

## Guía de interfaces geoespaciales

Los patrones de interacción, responsive, accesibilidad, rendimiento y criterios para agentes se desarrollan en [Guía de diseño de interfaces geoespaciales web](docs/design/geospatial-viewer-design.md). Esta guía complementa este documento; no fija una identidad visual ni modifica los ADR.

## Accesibilidad

Objetivo de diseño de referencia: WCAG 2.1 AA, pendiente de concretar los requisitos normativos aplicables a cada superficie. La guía geoespacial define criterios de teclado, foco, alternativas textuales y uso del mapa.

## Pendiente

- Aprobación del [ADR 0010](docs/adr/0010-identidad-visual.md), propuesto, que registra la decisión y sus reglas.
- Revisión del símbolo Q y del favicon en el ADR 0010 y el brief de marca; el símbolo debe sostenerse a 16 px y sobre fondo verde.
- Prueba de contraste sobre PNOA y LOD1 reales encendidos.
- Validación independiente de la portada editorial antes de su integración.
