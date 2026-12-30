# ADR 0012: tres aplicaciones públicas (Explorador, Gemelo urbano y Vista aérea 3D)

- Estado: propuesto. El alcance fue aprobado por el mantenedor el 2026-12-28; la aprobación del ADR se formaliza con la revisión de su PR (Issue #214).
- Fecha: 2026-12-28
- Contexto: ADR 0001, ADR 0002, ADR 0003, ADR 0005, ADR 0008 y ADR 0010
- Alcance: organización pública de la plataforma en aplicaciones con entrada propia. Supera la decisión de visor único de la especificación `visor-unico-capacidades`.

## Contexto

El 2026-12-15 se unificó la navegación entre aplicaciones en un único visor con capacidades y capas independientes (`visor-unico-capacidades`). Desde entonces:

- Las teselas 3D PNOA y la capa LOD1 se declararon **excluyentes** (2026-12-16): usan renderizados y formatos que no coinciden visualmente. El shell mantiene lógica de exclusión, deshabilitación de la consulta PNOA y avisos de datum vertical sin verificar.
- «Mediciones» agrupa dos cosas con garantías distintas: medidas cartográficas en planta (EPSG:25830) y una consulta sobre la malla PNOA cuya Z es un valor bruto sin datum.
- El LOD1 ha crecido (ámbitos, ficha, resumen) y tiene vocación de gemelo urbano que integre más datos.
- La malla PNOA 3D del IGN **no cubre toda Córdoba**. El `tileset.json` es la unión de bloques municipales; el de Córdoba (`AND_2025_14021_COR`) abarca unos 10 × 10 km alrededor de −4,79° / 37,89°. Esa cobertura es una fuente externa y puede cambiar.
- `src/viewer.ts` concentra el shell, la búsqueda, el catálogo, las mediciones y ambas capas 3D en un único módulo grande.

El mantenedor quiere separar el visor en aplicaciones con un propósito claro, también para facilitar su difusión.

## Decisión

1. **Tres aplicaciones públicas, cada una con su página de entrada y su ficha:**

   | Aplicación | Entrada | Tarea del visitante | Vistas |
   |---|---|---|---|
   | **Explorador** | `visor.html` | Consultar los datos abiertos del catálogo y medir en planta. | 2D |
   | **Gemelo urbano** | `gemelo.html` | Analizar edificios LOD1 junto con datos de contexto. | 2D y 3D |
   | **Vista aérea 3D** | `vista-aerea-3d.html` | Ver la ciudad en un modelo fotográfico 3D (PNOA) y, a futuro, medir fachadas. | 3D |

2. **Núcleo compartido con módulos opcionales.** Cada aplicación se declara como una composición de módulos. No hay copias del código.

   | Módulo | Explorador | Gemelo urbano | Vista aérea 3D |
   |---|---|---|---|
   | Buscador (texto y referencia catastral) | sí | sí | sí, limitado a la cobertura |
   | Selector 2D/3D | no | sí | no |
   | Mapas base | sí | sí | no (fondo neutro y `maxBounds`) |
   | Mediciones 2D (planta) | sí | sí | no |
   | Catálogo de capas | sí | sí | no |
   | LOD1, temáticas, Resumen y Catastro | no | sí | no |
   | Malla PNOA 3D y consulta | no | no | sí |
   | Mediciones sobre fachada | no | no | futuro, propias |

   El menú Capas solo existe donde hay una capa opcional: no aparece en el Gemelo urbano (LOD1 siempre activo) ni en la Vista aérea 3D (una sola malla). Con la unidad 3 ninguna aplicación publicada lo tiene.

3. **Criterio de producto.** El Explorador es la entrada ligera a los datos abiertos y no crece hacia el 3D. El Gemelo urbano es la aplicación integradora, donde se suma lo nuevo (edificios, 3D y, más adelante, datos operativos). La Vista aérea 3D es una visualización especializada. Que el Explorador sea un subconjunto funcional del Gemelo urbano es deliberado: son entradas distintas para públicos y mensajes distintos.

4. **Mediciones separadas por garantía.** «Mediciones 2D» es un módulo cartográfico en planta con CRS verificado. Las herramientas sobre la malla PNOA pertenecen a la Vista aérea 3D, con su propio menú y nombre, y declaran su garantía (CRS, datum, precisión). La Z devuelta por PNOA se sigue presentando como valor bruto sin datum. Cada herramienta de fachada futura será un cambio L2.

5. **Fin de la exclusión PNOA/LOD1 en el shell.** Al vivir en aplicaciones distintas, desaparece la lógica de exclusión. El Gemelo urbano muestra volúmenes LOD1 sobre un mapa base, sin co-registro vertical; el aviso de datum vertical sin verificar se mantiene en el panel de edificios.

6. **Compatibilidad de URLs.** `visor.html?capa=lod1`, `?app=edificios-noroeste` y alias equivalentes redirigen a `gemelo.html`; `?app=mediciones` abre el Explorador con Mediciones. Las fichas antiguas siguen resolviendo.

7. **Sin cambios de arquitectura.** Siguen vigentes ADR 0001 (estático), ADR 0002 (MapLibre y deck.gl) y ADR 0007: sin framework, router, backend ni dependencias nuevas. El Vite multipágina añade dos entradas. deck.gl se carga solo en el Gemelo urbano y en la Vista aérea 3D.

## Consecuencias

- Los productos son más claros y difundibles por separado; el visitante elige por tarea.
- Se elimina complejidad de shell (exclusión de capas, estados de herramientas deshabilitadas).
- Hay que extraer un núcleo compartido de `src/viewer.ts` sin cambiar el comportamiento. Es el mayor riesgo técnico.
- Tres entradas, tres fichas y una portada que las distinga exigen más documentación y pruebas.
- La Vista aérea 3D depende de un servicio externo del IGN: requiere estado de error visible, una alternativa textual y una constante de cobertura revisable.
- El vocabulario cambia: «capacidad del visor» y «visor único» quedan superados por «aplicación» (con entrada propia) y «módulo». `CONTEXT.md` debe actualizarse.

## Alternativas consideradas

- **Mantener el visor único.** Es la situación actual. Se descarta porque conserva la exclusión de capas, la mezcla de mediciones y un shell monolítico, y no ayuda a presentar tres propuestas distintas.
- **Dos aplicaciones (Explorador y Gemelo urbano), con la malla PNOA dentro del Explorador.** Se descarta: la malla tiene cobertura limitada, no admite mapas base y tendrá herramientas propias de medición.
- **Copiar el visor por aplicación.** Se descarta por duplicación y deriva.
- **Un único visor con aplicaciones por parámetro de URL.** Es la solución anterior a `visor-unico-capacidades`. Se descarta por la confusión de navegación que motivó su sustitución.

## Cuestiones abiertas

- Resuelta (2026-12-30): las capas del catálogo se dibujan bajo los volúmenes LOD1 en 2D y 3D, con cualquier orden de carga, y conservan popups y selección de edificios. No hace falta limitarlas a 2D.
- Resuelta en cuanto al origen: la cobertura es una constante con fecha en `src/viewer-apps.ts` (bloque `AND_2025_14021_COR`), contrastada con el `tileset.json` del IGN el 2026-12-30. Queda abierta su revisión cuando el IGN publique una edición nueva.
- `visor-unico-capacidades` sigue en `passing` sin validación independiente L2; la spec paraguas indica cómo se cierra.
