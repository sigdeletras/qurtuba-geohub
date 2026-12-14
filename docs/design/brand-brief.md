# Brief de identidad visual: Qurtuba GeoHub

Estado: propuesta 04 «archivo y estratos» adoptada por el mantenedor el 2026-12-08, con verde de señal y burdeos de dominio. Registrada en el [ADR 0010](../adr/0010-identidad-visual.md), propuesto; implementación global integrada mediante la PR #80. La portada editorial se alinea con esta dirección sin crear marca personal. Fecha: 2026-12-08; actualización: 2026-12-12.
Nivel de cambio: L2 (dirección visual transversal). No es una especificación de implementación ni un ADR.

Base: `docs/build-brief.md` (problema, usuarios, no-metas), `CONTEXT.md` (vocabulario) y `DESIGN.md` (posición provisional).
Sustituye la ausencia de referencias del autor por rutas visuales propias. La dirección vigente es **archivo y estratos**; las rutas A, B y las variantes C se conservan como registro de las alternativas.

## 1. Papel de la identidad

La plataforma no vende un producto: publica datos de Córdoba con procedencia verificable. La identidad no compite con el mapa ni con el dato; su función es **orientar, jerarquizar y dar credibilidad**.

Consecuencia práctica: la marca visible ocupa poco y aparece donde aporta contexto (cabecera, ficha, catálogo, página de estado). El protagonista visual es siempre la capa, el edificio o la serie de datos.

## 2. Nombre y escritura

- Marca visible: **Qurtuba GeoHub**, confirmada por el mantenedor el 2026-12-08.
- `Qurtuba` es el topónimo andalusí de Córdoba; `GeoHub` es el descriptor funcional.
- Escritura correcta: `Qurtuba GeoHub` en cabecera, títulos, metadatos y redes. Sin guion, sin todo junto, sin traducir.
- `qurtuba-geohub` se reserva para identificadores técnicos: repositorio, paquete, slug y nombres de fichero.
- No se acepta `QurtubaGeoHub`, `Qurtuba-GeoHub` ni `GeoHub Qurtuba` como marca.
- Riesgo conocido: el nombre arrastra connotación patrimonial. La identidad debe impedir su lectura turística o decorativa (ver §5).

Pendiente fuera de este brief: dominio público, variantes cortas y uso en redes.

## 3. Audiencias y qué exige cada una

| Audiencia                            | Qué busca                                         | Implicación para la identidad                                                    |
| ------------------------------------ | ------------------------------------------------- | -------------------------------------------------------------------------------- |
| Ciudadanía y visitantes              | Entender qué se está viendo sin lenguaje SIG      | Etiquetas legibles, estados explícitos, nada que exija conocer la jerga          |
| Técnicos y comunidad SIG             | Rigor: procedencia, CRS, fecha, licencia, versión | Densidad admitida en paneles y fichas; cifras tabulares; metadatos a la vista    |
| Periodismo, universidad, institución | Trazabilidad y cita del dato                      | Autoría y fuente siempre identificables; estética sobria, citable, sin efectismo |

El mantenedor es audiencia profesional, pero **la marca no debe ser un portafolio personal**: nada de firma, foto ni logotipo de autor en la cabecera pública.

## 4. Personalidad

Ejes elegidos y su resolución:

1. **Rigor y neutralidad técnica.** El sistema visual no dramatiza: ni alertas de color arbitrarias, ni animaciones decorativas, ni iconografía que insinúe precisión inexistente.
2. **Espíritu de laboratorio abierto.** El producto muestra su estado: versión, fecha de actualización, capacidades pendientes por área, experimentos en curso.

Tensión real: la neutralidad puede volverse anónima y el laboratorio puede volverse juguetón y restar credibilidad.

Resolución: **instrumento de precisión con el cuaderno a la vista**. La estructura es sobria y estable; el color y el detalle expresan apertura y estado (badges de disponibilidad, marcas de versión, procedencia). Lo inacabado se declara, no se disimula.

Atributos derivados, no independientes: local sin costumbrismo, técnico sin jerga visual, accesible sin paternalismo.

## 5. Qué no es

| Anti-referencia                                                                             | Por qué se descarta                                                          |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Startup SaaS (azul corporativo, degradados, ilustraciones isométricas decorativas)          | Promete producto comercial; el proyecto es infraestructura pública de datos  |
| Smart city corporativa (antenas, wifi, siluetas de edificios, futurismo azul)               | Repertorio gastado y ajeno a la evidencia del dato                           |
| Turismo patrimonial (caligrafía árabe ornamental, arcos, estrellas de ocho puntas, dorados) | Convierte `Qurtuba` en folclore y compite con la lectura del mapa            |
| Dashboard oscuro (neones, degradados, halos, mapas nocturnos)                               | El visor adopta papel blanco; este repertorio ensucia la ortofoto y rompe AA |
| Portafolio personal (foto, iniciales, firma del autor)                                      | La marca pública debe sobrevivir al autor                                    |

## 6. Principios visuales

1. **El mapa manda.** La interfaz es marco: cromo neutral y de baja saturación; movimiento solo cuando informa.
2. **Densidad honesta.** Procedencia, fecha, licencia, estado y versión son parte del diseño, no notas al pie.
3. **Un color que actúa y otro que sitúa.** El verde señala interacción y estado; el burdeos marca el ámbito del laboratorio. Ninguno decora.
4. **Tipografía de trabajo.** Legibilidad a 12–14 px en paneles; **cifras tabulares obligatorias** en coordenadas, medidas, fechas y estadísticas.
5. **Local sin folclore.** Córdoba se expresa en el nombre, la geometría y la paleta de plano (blancos, verdes y neutros), no en iconografía ornamental.

## 7. Dirección adoptada: archivo y estratos

Propuesta 04 (2026-12-08). Sustituye la superficie verde grisácea `#E7EDE7` de la propuesta 03, que queda descartada.

Decisión del mantenedor: **fondo blanco puro, cromo mínimo, una señal verde y un burdeos de dominio**. La dirección se llama **archivo y estratos**: papel de archivo, líneas finas y capas apiladas del territorio. La estructura toma lo aprendido de CARTO; el color, el motivo y los componentes son propios.

Motivos:

- El blanco es la página: deja que el mapa, el dato y la tipografía ordenen sin competir.
- El cromo mínimo y la línea de 1 px se sostienen en pantalla, impresión y captura.
- Dos colores con oficios distintos —verde para actuar, burdeos para situar— evitan que un único acento cargue con toda la jerarquía.
- El motivo de estratos se concentra en la trama de curvas de nivel del hero y en la jerarquía editorial, sin iconografía ornamental.

### Inspiración: lectura de CARTO, sin copia

Revisadas la landing, los paneles de mando, las aplicaciones y los mapas de CARTO. Su base es off-white `#F2F6F9`, tinta azul marino `#090E2A` y azul de interacción `#036FE2`, con Montserrat para display e Inter para interfaz. La landing usa titular grande a la izquierda, CTA sólido y tarjetas con mucho aire; Builder mantiene cromo claro y paneles laterales finos alrededor del mapa; las aplicaciones colocan indicadores sobre el mapa; los mapas desaturan la base y reservan el color para los datos.

Lo que se toma:

- **El mapa como contenido.** El cromo se organiza alrededor; los paneles no lo enmarcan con decoración.
- **Cromo claro y plano.** Superficies continuas, bordes finos, radios de 8–12 px y una elevación casi imperceptible.
- **Un acento de interfaz.** El color saturado se reserva a acción, foco, selección y estado.
- **Colores de datos separados.** Las capas y los gráficos no reutilizan los colores de interfaz.
- **Jerarquía por tipografía y espacio**, no por cajas ni degradados.

Lo que **no** se copia:

- El azul marino de marca y el azul vivo de interacción. Aquí la señal es verde.
- Los morados y naranjas de superposición de sus ejemplos.
- Sus tokens, componentes, logotipo, iconografía y composición exacta.
- Sus patrones de producto que no aplican a un sitio estático sin cuentas.

### Superficie y neutros

| Rol            | Token             | Hex       | Uso                                       |
| -------------- | ----------------- | --------- | ----------------------------------------- |
| Papel          | `--paper`         | `#FFFFFF` | Fondo de página y de tarjetas             |
| Niebla         | `--tint`          | `#F6F8F6` | Secciones, fondos suaves y estados vacíos |
| Niebla 2       | `--tint-2`        | `#EFF3EF` | Superficie secundaria y controles         |
| Tinta          | `--ink`           | `#0B1B13` | Texto principal                           |
| Secundario     | `--muted`         | `#52645A` | Texto secundario y metadatos              |
| Línea          | `--line`          | `#DDE5DF` | Bordes de 1 px                            |
| Línea suave    | `--line-soft`     | `#EDF2EE` | Separadores internos                      |
| Señal          | `--signal`        | `#0B7A4B` | Acción, foco, selección y enlaces         |
| Señal profunda | `--signal-strong` | `#075E39` | Hover y superficies oscuras               |
| Señal suave    | `--signal-soft`   | `#E7F3EC` | Fondo de selección y avisos correctos     |
| Señal tinta    | `--signal-ink`    | `#064D2F` | Texto sobre señal suave                   |

Regla: **un solo juego de tokens**. No hay tema oscuro ni paleta paralela para el visor. La jerarquía se construye con superficie, línea y una elevación mínima.

### Paleta núcleo y contrastes

| Rol               | Hex       | Contraste                             |
| ----------------- | --------- | ------------------------------------- |
| Papel             | `#FFFFFF` | —                                     |
| Tinta             | `#0B1B13` | 17,79:1 sobre papel                   |
| Secundario        | `#52645A` | 6,31:1 sobre papel                    |
| Señal             | `#0B7A4B` | 5,39:1 sobre papel; 4,79:1 sobre mapa |
| Texto sobre señal | `#FFFFFF` | 5,39:1 sobre señal                    |
| Señal tinta       | `#064D2F` | 8,73:1 sobre señal suave              |
| Aviso             | `#8A5A12` | 5,91:1 sobre papel; solo estado       |
| Error             | `#B3261E` | 6,54:1 sobre papel; solo estado       |

### Escala verde

| Niveles | Hex                 | Uso                               |
| ------- | ------------------- | --------------------------------- |
| 50–100  | `#F0F7F3` `#E7F3EC` | Fondos suaves, capas del motivo   |
| 200–300 | `#CFE7DA` `#B7D7C6` | Bordes suaves y capas intermedias |
| 400–500 | `#8FC2A8` `#5AA383` | Apoyos y series de datos          |
| 600–700 | `#0B7A4B` `#075E39` | Señal y hover                     |
| 800–900 | `#064D2F` `#043B24` | Tinta verde y superficies oscuras |

En el tablero los pasos se nombran `--green-50` a `--green-900`; la implementación los expone como alias semánticos: `--signal` = `--green-600`, `--signal-strong` = `--green-700`, `--signal-soft` = `--green-100` y `--signal-ink` = `--green-800`.

### Paleta del mapa y del 3D

| Rol                | Token              | Hex       |
| ------------------ | ------------------ | --------- |
| Fondo de mapa      | `--map-bg`         | `#EEF3EE` |
| Huella de edificio | `--bldg-foot`      | `#D8E4DA` |
| Contorno           | `--contour`        | `#B9CBBD` |
| Contorno fuerte    | `--contour-strong` | `#9FB5A4` |
| Rejilla            | `--grid`           | `#D9E3DB` |
| Agua               | `--water`          | `#D3E7ED` |
| Parque             | `--park`           | `#DDEDDD` |
| Cara 3D            | `--bldg`           | `#BFD2C4` |
| Lateral 3D         | `--bldg-side`      | `#D6E3DA` |
| Cubierta 3D        | `--bldg-top`       | `#EFF5F0` |

### Regla de la señal y del dato

- Una sola **señal** verde para **interacción y estado**: activo, foco, selección, medición y disponibilidad. El burdeos no es señal: no se pulsa ni cambia de estado.
- Ámbar y error solo comunican estado; nunca decoran ni sustituyen a la señal.
- Los gráficos usan una paleta categórica propia: `#0B7A4B`, `#4E9A76`, `#93C2A9`, `#C9A227`, `#5D7FA3`, ordenada por contraste visual y no por significado. La señal de interfaz no se usa para estados ni como color semántico de una serie.
- Sobre el mapa claro, la señal se comprueba a 4,79:1; si una capa real reduce ese contraste, se añade borde o halo de superficie, no un segundo acento.

### Segundo color: burdeos de dominio

Añadido el 2026-12-08 a petición del mantenedor. El burdeos no amplía la paleta de interfaz: resuelve otro problema. El verde dice qué se puede hacer; el burdeos, en qué ámbito estamos. Se reserva al **laboratorio, los experimentos y los borradores**: la parte del producto que existe antes de ser dato publicado.

| Rol        | Token           | Hex       | Uso                              |
| ---------- | --------------- | --------- | -------------------------------- |
| Vino suave | `--domain-soft` | `#F5E7EA` | Fondo de etiqueta y ficha        |
| Vino       | `--domain`      | `#8C2340` | Filete de 3 px y relleno puntual |
| Vino tinta | `--domain-ink`  | `#6F1B32` | Texto de ámbito y etiqueta       |
| Vino línea | `--domain-line` | `#DDB4BC` | Borde de insignia                |

Contrastes: vino tinta sobre papel **11,18:1**; blanco sobre vino **8,64:1**; vino tinta sobre vino suave **9,51:1**; vino sobre vino suave **7,35:1**.

Reglas de uso:

- **Dos zonas como máximo por pantalla:** etiqueta de ámbito, borde izquierdo de una ficha de experimento e insignia de borrador. No se reparte por toda la página.
- **Nunca interacción:** botones, enlaces, foco, pestaña activa, selección de capa ni controles del mapa.
- **Nunca estado ni dato:** puntos de estado, cifras de indicador, series de gráfico ni leyenda. La paleta categórica sigue en cinco series y el burdeos no entra en ella.
- **Nunca sobre el mapa**, la ortofoto ni el 3D.
- El cierre de la jerarquía sigue en verde; el burdeos no sustituye a la señal.

Vino y error comparten familia roja. Se separan por uso, no por matiz: el error siempre aparece con icono y texto, y el vino nunca entra en validaciones, avisos ni estados del sistema. Si un componente necesita las dos cosas a la vez, el burdeos se retira.

### Motivo: archivo y estratos

- **Capas del territorio**, como un corte del terreno o las fichas de un archivo.
- Se conserva en la trama de curvas de nivel del hero y en la jerarquía editorial de la portada. No se repite como líneas apiladas en separadores, cabeceras de sección, tarjetas ni estados vacíos.
- **Nunca** sobre el mapa, sobre una tabla, detrás de texto largo ni como textura de fondo.
- Sin degradados, sombras de color ni texturas de papel.
- El símbolo de marca es una **Q blanca con cola y punto verde sobre caja verde redondeada**, legible a 16 px. Se usa en el wordmark, en el visor, en Cuaderno y como favicon.

### Tipografía

- **Montserrat** (600/700) para display: titulares, cifras de portada y marca. Sentence case; tracking negativo a partir de 24 px.
- **Inter** (400/500/600) para interfaz y lectura: navegación, botones, formularios, tablas y párrafos.
- **IBM Plex Mono** (400/500) para cifras, fechas, coordenadas, licencias e identificadores. Siempre con `font-variant-numeric: tabular-nums`.
- Las tres son OFL, se sirven autoalojadas en [`fonts/`](fonts/) con su licencia y no usan CDN. Sin serif.

### Página de origen

El origen profesional y comunitario del proyecto se explica en una página secundaria (`origen.html`), accesible desde la navegación y el pie. La portada solo incluye una referencia breve dentro del texto del proyecto:

- Sin fotografía, firma, iniciales, logotipo personal ni cabecera con el nombre del autor como reclamo.
- Sin currículum cronológico, contadores de seguidores, métricas efímeras ni listas exhaustivas de proyectos.
- Con enlaces verificables integrados en el texto; la condición de cordobés se declara como información del impulsor, no como hecho inferido de fuentes públicas.
- El burdeos no identifica al impulsor: sigue reservado al ámbito de Laboratorio y a la experimentación.
- La trama de curvas de nivel de la portada es una textura topográfica decorativa, teñida con los tokens verde y burdeos; no es un mapa ni una capa de datos, se oculta a tecnologías de asistencia y no compite con el titular.
- La página debe mantenerse comprensible si el proyecto incorpora colaboradores.

### Portada por capítulos

La portada se organiza en seis capítulos numerados —**01 Proyecto**, **02 Modelo**, **03 Laboratorio**, **04 Capacidades**, **05 Cuaderno** y **06 Principios**— y un índice persistente tras el hero. El índice es una franja sticky a todo el ancho de seis columnas en escritorio, con desplazamiento horizontal en móvil y `aria-current="location"` para señalar el capítulo en lectura; adopta el tono del capítulo inferior (papel, burdeos de Laboratorio o verde profundo del cierre) para mantener el contraste. Cada capítulo abre con antetítulo, sin prefijo numeral duplicado; la numeración se mantiene en el índice y como marca de fondo decorativa. Alternan papel y niebla, Laboratorio usa el burdeos de dominio con texto claro y Principios cierra en verde profundo `--green-900`. Los números gigantes de fondo son un recurso tipográfico decorativo generado con pseudoelementos CSS: no son contenido accesible ni representan datos. El pie es un bloque editorial en tinta con misión, estado, enlaces y atribución. Los estados de ámbitos y capacidades se mantienen dentro de su capítulo y siguen coincidiendo con `feature_list.json`.

### Retícula, radios y elevación

- Escala de 4 px: 4, 8, 12, 16, 24, 32, 48.
- Radios: 4 px en chips y casillas; 8 px en campos y botones; 12 px en tarjetas y paneles; 16 px en marcos y visor.
- Una sola elevación de tarjeta (`0 1px 2px` + `0 10px 30px` en tinta al 5 %) y una elevación de menú flotante. Sin sombras profundas ni sombras de color.
- Bordes de 1 px; foco de 2 px en `#0B7A4B` con 2 px de separación.

### Riesgos asumidos

- El papel blanco con líneas finas puede lavarse en proyectores o pantallas mal calibradas; se compensa con la tinta 17,79:1 y la línea, nunca con sombras.
- El verde puede leerse como «temática ecológica». Se evita con geometría catastral, tipografía de trabajo y cero iconografía de hoja o naturaleza.
- El burdeos está a 20° de tono del error y puede confundirse en tamaños pequeños. Se separa por uso, no por matiz: el error siempre lleva icono y texto, y el vino no se usa en estados, avisos ni puntos de 6 px.
- El burdeos puede leerse como marca secundaria o como guiño patrimonial. Se limita al capítulo de Laboratorio y no entra en el cromo del visor.
- Señal verde sobre mapa verde: 4,79:1 sobre el fondo plano del tablero; queda pendiente la prueba sobre PNOA y LOD1 reales encendidos.
- La trama de curvas de nivel puede competir con el titular. Se limita al hero, se enmascara y no se repite en el resto de la página.
- Sin modo oscuro se pierde comodidad nocturna. No se promete un tema oscuro futuro; si se aborda, será una decisión nueva.

### Rutas consideradas y descartadas

- **A — Instrumento.** Instrumental de medida cartográfica: papel cálido, tinta pizarra y verde topográfico. Descartada como base; se conservan su retícula y sus cifras tabulares.
- **B — Archivo y estratos (serif).** Pizarra, cal y ocre con serif para titulares. Descartada: el serif y el ocre acercaban la marca al patrimonio turístico. El nombre se recupera en la propuesta 04 con grotesca y verde.
- **C original — Dos superficies.** Visor oscuro `#1F282D` con señal coral y documento claro con vermellón. Descartada por el mantenedor el 2026-12-08.
- **C revisada — Superficie verde grisácea.** Una sola superficie `#E7EDE7` con verde `#1B6B4D`. Descartada el 2026-12-08: el fondo no era blanco y el cromo pesaba más de lo necesario. Los tableros `ruta-c-visor.*` y `ruta-c-documento.*` quedan como registro.
- **04 — Archivo y estratos.** Papel blanco `#FFFFFF`, señal `#0B7A4B`, burdeos de dominio `#6F1B32`, Montserrat + Inter + IBM Plex Mono y motivo de capas. **Dirección vigente.**

### Tablero de sistema y pantallas de ejemplo

El tablero [`system/sistema-visual.html`](system/sistema-visual.html) ([captura](system/sistema-visual.png)) reúne, en siete secciones, la paleta núcleo, la escala verde, el burdeos de dominio con sus contrastes y reglas, los neutros, estados, datos y mapa, las tres tipografías y su escala, el motivo, los componentes (botones, campos, navegación, menús, títulos, tarjetas, ficha de experimento, panel, tabla, insignias, leyenda, avisos y paginación), una aplicación de portada, las medidas y la lectura de CARTO. Es la referencia para seguir validando; se abre en el navegador y no forma parte del producto.

Capturas de apoyo generadas a 1600×1000 (2×) con Chrome headless desde HTML/CSS estático en [`screens/`](screens/). No son código de producto, no usan teselas reales y los datos son inventados con aspecto plausible.

| Pantalla                                     | Qué comprueba                                                                                                  |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| [`visor-2d.png`](screens/visor-2d.png)       | Medición de área sobre trama parcelaria clara; barra flotante, menú abierto, panel de resultado y exportación. |
| [`visor-3d.png`](screens/visor-3d.png)       | LOD1 isométrico con caras diferenciadas, selección de edificio, leyenda, ficha y escala.                       |
| [`portada.png`](screens/portada.png)         | Hero, estado de publicación, KPIs, tarjetas con fuente y licencia y CTA al visor.                              |
| [`catalogo.png`](screens/catalogo.png)       | Rail de filtros y tabla con procedencia, licencia, fecha y estado; alternativa tabular al mapa.                |
| [`laboratorio.png`](screens/laboratorio.png) | Ficha de experimento: el burdeos sitúa el ámbito y el verde sigue reservado a la acción.                       |
| [`movil.png`](screens/movil.png)             | Visor con hoja inferior y portada en 372 px, con la misma superficie blanca y el mismo CTA sólido.             |

Estas pantallas permiten revisar la dirección en un contexto parecido al de uso: sin halos, translucidez ni degradados, con el verde reservado a acción, selección y estado y el burdeos limitado al ámbito del laboratorio. No sustituyen la prueba pendiente con **PNOA y LOD1 reales** encendidos.

## 8. Aplicación mínima, por orden

1. **Tokens únicos**: un solo juego en `src/style.css` con la paleta de §7, más escala tipográfica, espaciado, radios, foco y estados (hover, foco, deshabilitado, error, correcto). Sustituyen a los provisionales actuales.
2. **Marca textual y símbolo Q**: wordmark, icono Q y favicon. El símbolo debe sostenerse a 16 px.
3. **Visor**: cabecera, franja de aplicaciones, barra flotante, menús, panel contextual, ficha y hoja inferior móvil.
4. **Documento**: portada, catálogo, página de estado y fichas del laboratorio, con el burdeos reservado al ámbito de estas últimas.
5. **Cierre**: revisar contraste real sobre PNOA y LOD1 encendidos, no sobre el fondo plano del tablero.

## 9. Requisitos no negociables

- **Contraste:** WCAG 2.1 AA; 4,5:1 en texto y 3:1 en componentes y foco. El estado no puede depender solo del color.
- **Una señal y un dominio:** verde `#0B7A4B` para interacción y estado; burdeos `#6F1B32` solo para el ámbito del laboratorio, en dos zonas por pantalla como máximo. Ámbar y error se reservan a estados. No se introduce un segundo acento interactivo.
- **Sobre el mapa:** todo color de interfaz se prueba sobre ortofoto PNOA clara y oscura y sobre el LOD1 de Catastro con el visor encendido; nada de halos ni sombras que ensucien la lectura.
- **Fuentes:** OFL, autoalojadas y con subset latino. Sin CDN externo: arquitectura estática y privacidad.
- **Tokens únicos:** un solo origen por rol; prohibido introducir colores sueltos en componentes.
- **Sin dependencias nuevas por motivos estéticos** (ADR 0006 y 0007). CSS y tipografía no justifican una librería.
- **Responsive y teclado:** la identidad debe sostenerse en móvil, con zoom al 200 % y navegación por teclado.
- **Motivo contenido:** la trama de curvas de nivel se limita al hero, no se coloca sobre mapa, tabla ni texto largo y no supera el 20 % del alto de la pantalla.

## 10. Estado actual y deuda visible

La PR #80 integró los tokens semánticos en `src/style.css`, la carga local de Montserrat, Inter e IBM Plex Mono desde los recursos OFL existentes, la jerarquía tipográfica y el símbolo CSS mínimo. Cuaderno consume los mismos tokens mediante la hoja compartida generada por Vite. La portada editorial reutiliza esos tokens y no introduce paletas ni tipografías nuevas; añade el símbolo Q y su favicon, el índice sticky de seis capítulos y un pie editorial compartido. Sus capturas reales están en [`portada-editorial-escritorio.png`](screens/portada-editorial-escritorio.png) y [`portada-editorial-movil.png`](screens/portada-editorial-movil.png).

Pendiente: validación independiente de la portada, revisión del símbolo Q en el ADR 0010, comportamiento de la hoja inferior móvil si se aborda en una tarea específica y contraste real sobre PNOA y LOD1 encendidos. El ADR 0010 continúa propuesto.

## 11. Decisiones que este brief no toma

- Nombres definitivos de los tokens y su estructura en CSS → especificación.
- Wordmark solo o con símbolo.
- Licencia y condiciones de uso de la marca.
- Voz y tono del microcopy (documento aparte).
- Registro formal de la decisión → [ADR 0010](../adr/0010-identidad-visual.md), propuesto; su aprobación acompaña al PR.

## 12. Criterio de cierre y siguiente paso

El brief se considera cerrado con la propuesta 04: nombre y escritura confirmados, papel blanco, señal verde, burdeos de dominio y motivo de archivo y estratos; paletas con contraste verificado, tipografías OFL, tablero de sistema y seis pantallas que aplican la dirección al visor 2D, al 3D, a la portada, al catálogo, al laboratorio y al móvil (2026-12-08).

Siguiente: completar la revisión visual y de accesibilidad de la portada editorial, verificar contraste sobre PNOA y LOD1 reales y formalizar la aprobación del ADR 0010 en la revisión correspondiente.

## Pendiente

- Referencias del autor: no aportadas; se han usado capturas de CARTO como inspiración, no como copia.
- Moodboards: `ruta-c-visor.*` y `ruta-c-documento.*` documentan la variante de dos superficies, descartada. Los de las rutas A y B se conservan como registro de las alternativas.
- Pantallas de ejemplo: `docs/design/screens/` con seis capturas y su HTML/CSS de apoyo. No son código de producto.
- Tablero de sistema: `docs/design/system/` con HTML, CSS y captura. Sirve para validar; no se publica.
- Prueba pendiente: contraste y fatiga visual sobre PNOA y LOD1 reales.
