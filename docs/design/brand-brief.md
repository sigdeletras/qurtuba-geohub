# Brief de identidad visual: Qurtuba GeoHub

Estado: propuesta para aprobación del mantenedor. Fecha: 2026-12-08.
Nivel de cambio: L2 (dirección visual transversal). No es una especificación de implementación ni un ADR.

Base: `docs/build-brief.md` (problema, usuarios, no-metas), `CONTEXT.md` (vocabulario) y `DESIGN.md` (posición provisional).
Sustituye la ausencia de referencias del autor por tres rutas visuales propuestas, que no son fuente de verdad hasta que se aprueben.

## 1. Papel de la identidad

La plataforma no vende un producto: publica datos de Córdoba con procedencia verificable. La identidad no compite con el mapa ni con el dato; su función es **orientar, jerarquizar y dar credibilidad**.

Consecuencia práctica: la marca visible ocupa poco y aparece donde aporta contexto (cabecera, ficha, catálogo, página de estado). El protagonista visual es siempre la capa, el edificio o la serie de datos.

## 2. Nombre y escritura

- Marca visible: **Qurtuba GeoHub**.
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

| Anti-referencia                                                                             | Por qué se descarta                                                         |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Startup SaaS (azul corporativo, degradados, ilustraciones isométricas)                      | Promete producto comercial; el proyecto es infraestructura pública de datos |
| Smart city corporativa (antenas, wifi, siluetas de edificios, futurismo azul)               | Repertorio gastado y ajeno a la evidencia del dato                          |
| Turismo patrimonial (caligrafía árabe ornamental, arcos, estrellas de ocho puntas, dorados) | Convierte `Qurtuba` en folclore y compite con la lectura del mapa           |
| Dashboard oscuro "cyber" con neones                                                         | Rompe el contraste sobre ortofoto y perjudica accesibilidad                 |
| Portafolio personal (foto, iniciales, firma del autor)                                      | La marca pública debe sobrevivir al autor                                   |

## 6. Principios visuales

1. **El mapa manda.** La interfaz es marco: cromo neutral y de baja saturación; movimiento solo cuando informa.
2. **Densidad honesta.** Procedencia, fecha, licencia, estado y versión son parte del diseño, no notas al pie.
3. **Un acento con significado.** El color de acento señala interacción (activo, foco, selección) y estado; no decora.
4. **Tipografía de trabajo.** Legibilidad a 12–14 px en paneles; **cifras tabulares obligatorias** en coordenadas, medidas, fechas y estadísticas.
5. **Local sin folclore.** Córdoba se expresa en el nombre, la geometría y la paleta (cal, tierra, pizarra, verde topográfico), no en iconografía ornamental.

## 7. Tres rutas para decidir

Cada ruta incluye concepto, paleta orientativa, tipografía y riesgo. Ninguna está implementada.

### Ruta A — Instrumento

- **Concepto:** instrumental de medida cartográfica. Reticula, escalas, precisión.
- **Paleta:** papel cálido (`#fff`/`#f6f5f1`), tinta pizarra (`#1d2b29`), verde topográfico (`#1c5b4e`), línea fría (`#dce2dc`).
- **Tipografía:** grotesca de trabajo (Inter o IBM Plex Sans) + monoespaciada para datos (IBM Plex Mono).
- **Encaje:** es la dirección **ya presente de facto** en `src/style.css`; coste de cambio mínimo.
- **Riesgo:** se parece a cualquier visor técnico; poca memoria de marca.

### Ruta B — Archivo y estratos

- **Concepto:** capas y estratigrafía. El dato como archivo con niveles, no como capa decorativa.
- **Paleta:** pizarra (`#2f3a3d`), cal (`#f4f1ea`), tierra/ocre medido (`#a9744f`), verde apagado como acento de interacción.
- **Tipografía:** serif de texto para titulares (Source Serif 4 o Literata) + sans para UI + mono para datos.
- **Encaje:** aporta identidad reconocible y ancla `Qurtuba` en archivo y territorio, no en ornamento.
- **Riesgo:** serif + patrimonio deriva a turístico si el acento se vuelve dorado o la textura gana peso.

### Ruta C — Laboratorio abierto

- **Concepto:** cuaderno de laboratorio público: etiquetas de espécimen, estados, versiones.
- **Paleta:** casi papel (`#fbfaf7`), grafito (`#22262a`), bermellón de señal (`#c0392b`) como único acento, gris de línea.
- **Tipografía:** monoespaciada dominante en UI de datos + grotesca para lectura larga.
- **Encaje:** expresa mejor el eje de laboratorio y la declaración de estado.
- **Riesgo:** puede leerse como "proyecto en beta permanente" y restar autoridad institucional.

### Recomendación

**B como marca y A como interfaz.** La ruta B da memoria visual (tipografía, paleta, geometría) en las superficies de marca —cabecera, portada, fichas, catálogo, página de estado— y la ruta A gobierna los paneles densos del visor, donde la prioridad es leer el mapa y las cifras. La C se descarta como base y se conserva como recurso para el laboratorio de ideas.

## 8. Aplicación mínima, por orden

1. **Tokens**: color, tipografía, escala, espaciado, radios, sombras, foco y estados. Revisar los provisionales de `src/style.css`.
2. **Marca textual**: wordmark y favicon. Símbolo/imagotipo solo si se justifica su uso a 16 px.
3. **Superficies del visor**: cabecera, franja de aplicaciones, barra flotante, menús, panel contextual y ficha.
4. **Catálogo, portada y página de estado.**
5. **Fichas del laboratorio de ideas.**

## 9. Requisitos no negociables

- **Contraste:** WCAG 2.1 AA; 4.5:1 en texto y 3:1 en componentes y foco. El estado no puede depender solo del color.
- **Sobre el mapa:** todo color de interfaz debe probarse sobre ortofoto PNOA clara y oscura y sobre el LOD1 de Catastro; nada de halos ni sombras que ensucien la lectura.
- **Fuentes:** licencia OFL o equivalente, autoalojadas y con subset latino. Sin CDN externo: arquitectura estática y privacidad.
- **Tokens únicos:** un solo origen en `:root`; prohibido introducir colores sueltos en componentes.
- **Sin dependencias nuevas por motivos estéticos** (ADR 0006 y 0007). CSS y tipografía no justifican una librería.
- **Responsive y teclado:** la identidad debe sostenerse en móvil, con zoom al 200 % y navegación por teclado.

## 10. Estado actual y deuda visible

Tokens provisionales existentes en `src/style.css`:

| Token             | Valor     | Observación           |
| ----------------- | --------- | --------------------- |
| `--color-ink`     | `#1d2b29` | Tinta pizarra-verdosa |
| `--color-muted`   | `#52615d` | Texto secundario      |
| `--color-accent`  | `#1c5b4e` | Verde de interacción  |
| `--color-line`    | `#dce2dc` | Bordes                |
| `--color-surface` | `#fff`    | Superficie            |

Deuda: no hay wordmark, favicon, escala tipográfica, familia de fuentes declarada, estados de color (hover, foco, deshabilitado, error, correcto) ni criterio de modo oscuro.

## 11. Decisiones que este brief no toma

- Paleta y tipografía definitivas → ADR de identidad visual.
- Modo oscuro sí/no.
- Wordmark solo o con símbolo.
- Voz y tono del microcopy (documento aparte).
- Licencia y condiciones de uso de la marca.

## 12. Criterio de cierre y siguiente paso

Este brief se considera cerrado cuando el mantenedor: confirma el nombre y su escritura, elige una ruta o pide variantes, y acepta o corrige los principios y las anti-referencias.

Después: Issue de funcionalidad → unidad en `feature_list.json` → especificación en `docs/specs/` → ADR de identidad → implementación de tokens y superficies en rama y PR.

## Pendiente

- Referencias del autor: no aportadas. Las tres rutas son propuesta, no fuente de verdad.
- Moodboards: no generados. Pueden producirse como apoyo a la decisión sin valor normativo.
