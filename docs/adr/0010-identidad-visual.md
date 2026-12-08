# ADR 0010: identidad visual de Qurtuba GeoHub

- Estado: propuesto. La dirección visual fue aceptada por el mantenedor el 2026-12-08; la aprobación del ADR se formaliza con la revisión del PR #66.
- Fecha: 2026-12-08
- Contexto: ADR 0001, ADR 0006 y ADR 0007
- Alcance: identidad visual, tokens, tipografía y motivo de todas las superficies públicas

## Contexto

El proyecto publica datos abiertos de Córdoba y necesita una identidad que dé credibilidad sin competir con el mapa ni con el dato. No existía dirección visual aprobada: `src/style.css` mantiene tokens provisionales y la portada y el visor usan estilos heredados.

El mantenedor aportó capturas de la landing, los paneles, las aplicaciones y los mapas de CARTO como referencia de estructura y trato del cromo, no como modelo de marca. La lectura de esas referencias, y las rutas propias que se probaron después, están documentadas en el [brief de identidad visual](../design/brand-brief.md).

Restricciones que condicionan la decisión:

- La arquitectura es estática (ADR 0001): sin servidor propio, sin base de datos y sin dependencias de producto por motivos estéticos (ADR 0006 y ADR 0007).
- La plataforma se desarrolla en buena parte con agentes: la identidad debe ser comprobable de forma objetiva, con tokens y contrastes medibles.
- El nombre `Qurtuba` arrastra lectura patrimonial; la identidad no puede reforzarla con caligrafía, arcos ni dorados.
- El visor debe funcionar sobre ortofoto PNOA clara y sobre el LOD1 de Catastro: un cromo oscuro o saturado ensucia la lectura del dato.
- Accesibilidad objetivo WCAG 2.1 AA: 4,5:1 en texto y 3:1 en componentes y foco; el estado no puede depender solo del color.

## Decisión

1. **Nombre y escritura.** Marca visible `Qurtuba GeoHub`, confirmada el 2026-12-08. `qurtuba-geohub` se reserva a identificadores técnicos.
2. **Dirección «archivo y estratos».** Papel blanco puro, cromo mínimo, línea de 1 px, radios de 4 a 16 px y una sola elevación de tarjeta. Sin degradados, sombras de color ni tema oscuro.
3. **Dos colores con oficios distintos.** El verde `#0B7A4B` es la señal: acción, enlace, foco, selección, medición y disponibilidad. El burdeos `#6F1B32` es el color de dominio: laboratorio, experimentos y borradores. El burdeos no se pulsa, no cambia de estado y se limita a dos zonas por pantalla.
4. **Neutros y escala.** Papel `#FFFFFF`, niebla `#F6F8F6`, tinta `#0B1B13`, secundario `#52645A`, línea `#DDE5DF` y escala verde de 50 a 900. Ámbar `#8A5A12` y error `#B3261E` solo comunican estado.
5. **Mapa y 3D con gama propia.** Base `#EEF3EE`, huella `#D8E4DA`, contorno `#B9CBBD`, agua `#D3E7ED`, parque `#DDEDDD`; caras 3D `#BFD2C4`, laterales `#D6E3DA` y cubiertas `#EFF5F0`.
6. **Datos separados de la interfaz.** Paleta categórica de cinco series (`#0B7A4B`, `#4E9A76`, `#93C2A9`, `#C9A227`, `#5D7FA3`), ordenada por contraste visual y no por significado. El burdeos no entra en ella.
7. **Tipografía.** Montserrat (600/700) para display, Inter (400/500/600) para interfaz y lectura, IBM Plex Mono (400/500) para cifras, fechas, coordenadas y licencias, siempre con cifras tabulares. Las tres son OFL, se autoalojan con su licencia y no usan CDN. Sin serif.
8. **Motivo.** Capas finas apiladas, cerrando en verde 600, en portada, separadores, cabeceras de sección y estados vacíos; nunca sobre mapa, tabla, texto largo ni como textura.
9. **Tokens únicos.** La implementación sustituye los provisionales de `src/style.css` por este juego y prohíbe colores sueltos en componentes.

Los valores completos, las reglas de uso y las mediciones están en el [brief de identidad visual](../design/brand-brief.md) y en el [tablero de sistema](../design/system/sistema-visual.html).

## Alternativas consideradas

- **A — Instrumento.** Papel cálido, tinta pizarra y verde topográfico. Descartada como base; se conservan su retícula y sus cifras tabulares.
- **B — Archivo y estratos con serif.** Pizarra, cal y ocre con serif. Descartada: el serif y el ocre acercaban la marca al patrimonio turístico.
- **C original — Dos superficies.** Visor oscuro con señal coral y documento claro con bermellón. Descartada por el mantenedor el 2026-12-08.
- **C revisada — Superficie verde grisácea.** Una sola superficie `#E7EDE7` con verde `#1B6B4D`. Descartada el 2026-12-08: el fondo no era blanco y el cromo pesaba más de lo necesario.
- **Un único acento verde.** Descartada tras la prueba del tablero: un solo color cargaba con toda la jerarquía y no distinguía el ámbito del laboratorio de la acción.
- **Segundo acento azul o naranja.** Descartada: el azul repite la referencia de CARTO y el naranja compite con el aviso y envejece la paleta.

## Restricciones

- No se introducen dependencias, servicios ni tipografías de CDN por motivos estéticos.
- Todo color de interfaz se prueba sobre ortofoto PNOA clara y oscura y sobre el LOD1 con el visor encendido.
- El burdeos y el error comparten familia roja: se separan por uso, nunca por matiz, y el error siempre lleva icono y texto.
- El motivo no puede convertirse en decoración ni superar el 20 % del alto de la pantalla.
- Un color nuevo fuera de los tokens obliga a revisar esta decisión.

## Consecuencias

### Positivas

- La identidad queda verificable: contrastes calculados, tokens únicos y artefactos de validación (tablero y seis pantallas).
- Separa acción, dato y ámbito sin cargar todo en un solo acento, y da al laboratorio un lenguaje propio sin inventar una segunda marca.
- El papel blanco protege la lectura de la ortofoto y del dato.

### Costes y riesgos

- Deuda pendiente: wordmark, símbolo, favicon, implementación de tokens y prueba de contraste sobre PNOA y LOD1 reales.
- El papel blanco con líneas finas exige pantallas bien calibradas; se compensa con la tinta 17,79:1, no con sombras.
- El verde puede leerse como temática ecológica y el burdeos como guiño patrimonial; ambos se contienen con geometría catastral, tipografía de trabajo y uso restringido.
- El burdeos está a unos 20° de tono del error `#B3261E`: en tamaños pequeños se confunden. Se separa por uso.
- Un segundo color amplía la superficie de gobernanza: si se extiende fuera del laboratorio, deja de ser dominio y hay que revisar esta decisión.

## Criterios de aceptación

- `src/style.css` implementa los tokens y no queda ningún color suelto en componentes.
- Contraste verificado sobre PNOA y LOD1 reales encendidos, no solo sobre el fondo plano del tablero.
- Tablero de sistema y pantallas de ejemplo coherentes con los tokens implementados.
- `npm run check`, `npm run build` y `./init.sh` en verde.
- Revisión humana del PR que integra el ADR.

## No decidido todavía

- Wordmark solo o con símbolo, y licencia de uso de la marca.
- Voz y tono del microcopy.
- Modo oscuro: no previsto; si se aborda, será una decisión nueva.
- Publicación del tablero de sistema como página interna o su retirada tras la implementación.

## Referencias

- [Brief de identidad visual](../design/brand-brief.md)
- [Tablero de sistema](../design/system/sistema-visual.html) · [captura](../design/system/sistema-visual.png)
- [Pantallas de ejemplo](../design/screens/) · [laboratorio](../design/screens/laboratorio.png)
- [DESIGN.md](../../DESIGN.md)
- ADR 0001: arquitectura estática sin base de datos.
- ADR 0006: calidad desde el inicio con pre-commit y CI.
- ADR 0007: pila inicial frontend y procesamiento.
