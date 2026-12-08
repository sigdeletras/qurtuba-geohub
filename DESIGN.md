# DESIGN: qurtuba-geohub

Estado: provisional. Fecha: 2026-12-06.

## Insumos de diseño

- Identidad propia (logo, colores, tipografía): no existe.
- Referencias de inspiración (otros visores o gemelos digitales): las tiene el autor y las aportará más adelante. Hasta entonces no son fuente de verdad.
- Imágenes de concepto: no se han generado (no había herramienta de imagen disponible en la sesión de discovery).

## Posición inicial y por qué se difiere

La dirección visual no se fija todavía porque depende de las referencias del autor; inventar una identidad ahora obligaría a rehacerla. Mientras tanto, los agentes de código deben:

- No inventar una identidad visual definitiva.
- Centralizar colores, tipografía y espaciado como tokens en un único sitio, con valores neutros provisionales, para que cambiarlos después sea barato.
- Priorizar claridad de datos y legibilidad sobre decoración.

## Superficies principales (según el MVP)

- Visor 3D de la zona piloto: teselas PNOA/LiDAR como contexto y LOD1 de Catastro como capa interactiva.
- Catálogo de datos abiertos: listado descargable con metadatos de procedencia.
- Paneles de datos vivos (por ejemplo, el indicador IoT).
- Laboratorio de ideas: experimentos con su ficha.
- Página de estado pública con la última actualización de cada conjunto de datos y feed.

## Visor inicial implementado

- Entrada pública enlazada desde la portada, con retorno visible a esta.
- La portada y el visor distinguen **aplicaciones** (casos de uso) de **herramientas**. El 2D/3D es una herramienta de vista, no una aplicación.
- **Mediciones** es la primera aplicación disponible. El estado sin aplicación se denomina **Explorar**: mapa navegable en 2D y 3D sin herramientas de operación.
- Cada aplicación declara sus vistas, herramientas, ámbito, cámara y rangos de zoom; el shell solo carga los módulos que necesita y comparte el mismo mapa.
- Menú de aplicaciones en la cabecera y ficha informativa por aplicación con finalidad, uso, alcance, procedencia y limitaciones.
- Vista inicial 2D de Córdoba con controles MapLibre, WMS PNOA y estado accesible.
- Botonera horizontal flotante que reúne el selector 2D/3D y las herramientas de la vista activa; en 2D, coordenadas, distancia, longitud y área; en 3D, consulta de coordenadas PNOA. Las acciones y resultados se muestran en un panel contextual.
- El modo 3D carga el tileset PNOA bajo demanda.
- La cámara parte de la configuración de la aplicación o del shell, pero no impone límites geográficos: la zona piloto sigue pendiente.
- En móvil, la barra de aplicación y la botonera permanecen superpuestas, pueden fluir a varias filas y el mapa ocupa el espacio disponible.

## Restricciones técnicas del visor

Motor MapLibre GL JS + deck.gl (ver `docs/adr/0002-maplibre-deckgl-como-motor-3d.md`).

## Guía de interfaces geoespaciales

Los patrones de interacción, responsive, accesibilidad, rendimiento y criterios para agentes se desarrollan en [Guía de diseño de interfaces geoespaciales web](docs/design/geospatial-viewer-design.md). Esta guía complementa este documento; no fija una identidad visual ni modifica los ADR.

## Accesibilidad

Objetivo de diseño de referencia: WCAG 2.1 AA, pendiente de concretar los requisitos normativos aplicables a cada superficie. La guía geoespacial define criterios de teclado, foco, alternativas textuales y uso del mapa.

## Pendiente

Cuando el autor aporte las referencias: definir paleta, tipografía, tokens, componentes y comportamiento responsive, e indicar qué referencias son fuente de verdad o solo inspiración.
