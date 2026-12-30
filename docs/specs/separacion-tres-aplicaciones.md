# Especificación: separar el visor en tres aplicaciones (Explorador, Gemelo urbano y Vista aérea 3D)

## Feature de origen

- id: `separacion-tres-aplicaciones`
- Issue: [#214 — Separar el visor en tres aplicaciones](https://github.com/sigdeletras/qurtuba-geohub/issues/214)
- ADR: [0012 — Tres aplicaciones públicas](../adr/0012-tres-aplicaciones-explorador-gemelo-vista-aerea.md) (aceptado el 2026-12-30)
- area: `gemelo-digital`
- depends_on: [`visor-unico-capacidades`, `lod1-ambitos-fase1`, `visor-capas-catalogo`, `visor-mediciones-3d-pnoa`]
- status: `in_progress` (las tres unidades están integradas; validación independiente del 2026-12-30 con veredicto `revise`)
- nivel: L2 (cambio arquitectónico del shell público, extracción de un núcleo compartido, redefinición de las mediciones 3D y nuevas dependencias de cobertura geoespacial; sin cambios de cálculo, CRS, datum ni pipeline)
- estado de especificación: aprobada por el mantenedor el 2026-12-28 e integrada mediante la PR #215
- skill: `feature-spec`
- sesión de planificación: 2026-12-28

Esta especificación es **paraguas** y se implementa en tres unidades de trabajo secuenciales (ver «Plan de implementación»). Cada unidad se registrará en `feature_list.json` con su rama y PR. Sustituye parcialmente a `visor-unico-capacidades` en cuanto al modelo de «visor único con capacidades y capas excluyentes».

## Objetivo

Publicar tres aplicaciones con entrada, ficha y alcance propios, compuestas con módulos de un núcleo compartido:

- **Explorador** (`visor.html`): datos abiertos del catálogo y mediciones en planta, solo 2D.
- **Gemelo urbano** (`gemelo.html`): edificios LOD1 con temáticas, Resumen, ficha y Catastro, junto con catálogo y mediciones 2D, en 2D y 3D.
- **Vista aérea 3D** (`vista-aerea-3d.html`): modelo fotográfico 3D del IGN (PNOA) limitado a su cobertura, con buscador y consulta de coordenada, sin mapas base. Reserva el espacio de mediciones propias sobre fachada (no implementadas).

## No objetivos

- Implementar mediciones sobre fachada u otras herramientas de medición 3D.
- Cambiar cálculos 2D, la transformación EPSG:4326/25830, CRS, datum, unidades, topología o el contrato de picking/consulta PNOA.
- Modificar el pipeline LOD1, sus GeoJSON, `ambitos.json` ni las licencias.
- Introducir co-registro vertical entre PNOA y LOD1 ni mediciones combinadas.
- Añadir framework, router, backend, base de datos o dependencias.
- Rediseñar la identidad visual ni los tokens de `src/style.css`.
- Añadir capas nuevas, IoT o movilidad al Gemelo urbano.
- Alternar 3D en el Explorador.

## Job stories

- Cuando quiero consultar datos abiertos de Córdoba, quiero un mapa 2D ligero con el catálogo y medidas en planta, para encontrar y medir sin ruido de 3D.
- Cuando quiero analizar los edificios de Córdoba, quiero un gemelo urbano con temáticas, estadísticas y capas de contexto, para entender el parque edificado.
- Cuando quiero ver la ciudad tal como es desde el aire, quiero un modelo fotográfico 3D acotado a su cobertura, para mirar fachadas y tejados sin controles que no aplican.

## Usuarios y permisos

- Visitante público: usa las tres aplicaciones sin autenticación.
- Mantenedor: mantiene el registro declarativo de aplicaciones y módulos, la constante de cobertura PNOA y las evidencias.

## Escenarios de aceptación

### 1. Tres entradas y portada

Dada la portada, cuando se revisa la sección de acceso, entonces aparecen Explorador, Gemelo urbano y Vista aérea 3D, cada una con una frase que la distingue («lo que se consulta», «lo que se analiza» y «lo que se ve»), enlace para abrir y enlace a su ficha. Ninguna se presenta con funciones no implementadas.

### 2. Explorador

Dado `visor.html`, cuando carga, entonces el mapa es 2D sin selector 2D/3D; hay buscador, mapas base, Mediciones 2D y catálogo; no se carga deck.gl, LOD1 ni PNOA 3D; no se solicita ningún recurso 3D.

*Historial:* durante la unidad 2 `visor.html` conservó de forma transitoria el selector 2D/3D, la malla PNOA y el menú Capas; la unidad 3 los retira y el escenario se cumple por completo.

### 3. Gemelo urbano

Dado `gemelo.html`, cuando carga, entonces hay buscador, selector 2D/3D, mapas base, Mediciones 2D, catálogo, y la capa LOD1 con sus temáticas, panel Edificios, Resumen, leyenda y enlaces al Catastro. No existen PNOA 3D, su consulta ni su atribución, ni lógica de exclusión. LOD1 está siempre activo: el Gemelo urbano no tiene menú Capas (no hay capas opcionales); si LOD1 no puede cargarse, el aviso invita a recargar la página. Los parámetros `capa` distintos de `lod1` y `app` desconocidos se ignoran con aviso accesible. El panel Edificios mantiene el aviso de datum vertical sin verificar y de ausencia de mediciones combinadas. El LOD1 se carga bajo demanda y conserva su selección y temática al alternar 2D/3D.

### 4. Catálogo en el Gemelo urbano

Dada una capa del catálogo activa en el Gemelo urbano, cuando se alterna 2D/3D o se activa LOD1, entonces la capa del catálogo permanece visible con un orden de dibujado definido respecto a los volúmenes LOD1, sus popups funcionan y el picking de edificios no se degrada. Si el encaje con el overlay deck.gl no puede verificarse, las capas del catálogo se limitan a 2D con aviso accesible y se documenta (eleva el riesgo, ver Riesgos).

### 5. Vista aérea 3D

Dado `vista-aerea-3d.html`, cuando carga, entonces el mapa es 3D con la malla PNOA, fondo neutro y sin selector de mapas base ni menú Capas; la cámara queda limitada a la cobertura de Córdoba (`maxBounds`) con zoom mínimo y máximo definidos; hay buscador y la consulta de coordenada sobre la malla, con la Z presentada como «Z devuelta por PNOA 3D» sin unidad ni datum. No hay catálogo, LOD1 ni Mediciones 2D. El menú de consulta se llama «Consulta», no «Mediciones».

### 6. Búsqueda en la Vista aérea 3D

Dado un resultado de búsqueda fuera de la cobertura, cuando se selecciona, entonces se anuncia en la región de estado que queda fuera de la zona 3D disponible, la cámara va al punto de cobertura más cercano y no se muestra un marcador engañoso. Un resultado dentro de la cobertura vuela hasta él y lo resalta como hasta ahora.

### 7. Fallo del servicio PNOA

Dado un fallo o indisponibilidad del tileset, cuando se abre la Vista aérea 3D, entonces se muestra un estado de error visible y accesible con la ficha de la aplicación como alternativa textual (cobertura, fuente y limitaciones) y el resto de la interfaz permanece operativa sin errores de consola no controlados.

### 8. Compatibilidad de URLs

Dadas `visor.html?capa=lod1`, `?app=edificios-noroeste`, `?app=mediciones`, `?capa=pnoa-3d`, `?view=3d` y `ficha.html?app=…`, cuando se abren, entonces redirigen al estado equivalente: Gemelo urbano con LOD1 y cámara correspondiente, Explorador con Mediciones abierta, y Vista aérea 3D para los enlaces que pedían la malla PNOA o la vista 3D. Una URL no reconocida cae a la aplicación por defecto con mensaje accesible.

### 9. Núcleo compartido sin regresiones

Dados los contratos de buscador, mapas base, Mediciones 2D, catálogo, LOD1 y consulta PNOA, cuando se extraen del shell, entonces los cálculos, textos de estado, atribuciones y popups no cambian y las pruebas existentes pasan sin relajarse. La búsqueda, los mapas base y Mediciones 2D se implementan una sola vez.

### 10. Responsive y accesibilidad

Dados 320, 375, 768 y 1280 px, cuando se usa cada aplicación, entonces no hay desbordamiento horizontal, los controles táctiles miden al menos 44 × 44 CSS px, el teclado opera todos los controles con foco visible y Escape devuelve el foco, los cambios de estado se anuncian en `role="status"` y cada aplicación ofrece una alternativa textual o tabular al mapa (ficha, tabla de resultados del catálogo y datos del edificio).

## Investigación del repositorio

### Hallazgos verificados

- `src/viewer.ts` (1.741 líneas) concentra shell, buscador, catálogo, mediciones y las dos capas 3D; los módulos `viewer-search*`, `viewer-catalog-*` y `viewer-basemaps` no mencionan LOD1, por lo que se pueden compartir tal cual.
- La exclusión PNOA/LOD1 vive en `src/viewer-capabilities.ts` (`crearEstadoVisor`, `activarCapaExclusiva`) y desaparece con la separación.
- La malla PNOA es la unión de bloques municipales (`tileset.json` del IGN, 31 bloques). Córdoba es `AND_2025_14021_COR`, con centro aproximado −4,79° / 37,89° y semiejes de unos 4,8 × 5,4 km. La cobertura procede de un servicio externo y debe fijarse como constante revisable con su fecha de verificación (2026-12-28).
- Las capas del catálogo ya se dibujan en 3D (spec `visor-capas-catalogo`); su orden respecto a LOD1 se verificó el 2026-12-30: LOD1 siempre queda encima.

### Pendiente de verificar en la implementación

- Límites exactos del bloque `COR` y margen de `maxBounds` (se leerán del `boundingVolume` del subtileset `COR`).
- Orden de dibujado y picking del catálogo con LOD1 en deck.gl interleaved.
- Peso inicial de cada aplicación tras separar (medir antes y después).

## Enfoque técnico

### Registro de aplicaciones y módulos

Un registro declarativo con funciones puras y tests (sucesor de `viewer-capabilities.ts`):

```ts
type ModuloId =
  | "buscador" | "selector-vista" | "mapas-base" | "mediciones-2d"
  | "catalogo" | "lod1" | "pnoa-3d" | "consulta-pnoa";

type AplicacionId = "explorador" | "gemelo-urbano" | "vista-aerea-3d";

type Aplicacion = {
  id: AplicacionId;
  nombre: string;
  entrada: string;            // visor.html, gemelo.html, vista-aerea-3d.html
  vistas: ("2d" | "3d")[];
  vistaInicial: "2d" | "3d";
  modulos: ModuloId[];
  ambito?: { bbox: [number, number, number, number]; verificado: string };
  contenidoFicha: ContenidoFicha;
};
```

Cada aplicación tiene un punto de entrada TypeScript pequeño que compone el núcleo y sus módulos. Los módulos se importan de forma diferida cuando requieren deck.gl.

### Núcleo compartido

Se extrae de `src/viewer.ts`, sin cambiar su comportamiento: creación del mapa, cámara y estado de vista, cabecera y barra, región de estado, atribución dinámica y la composición de módulos. El buscador, los mapas base, Mediciones 2D y el catálogo se reutilizan como módulos opcionales.

### Vista aérea 3D

Fondo neutro; `maxBounds` y zoom derivados de la cobertura; buscador con la regla del escenario 6; consulta de coordenada de `viewer-3d.ts` renombrada a «Consulta» con la advertencia de Z bruta. El menú reserva un grupo para futuras herramientas de fachada sin mostrar herramientas no implementadas.

### Redirecciones

Resolución en cliente (sin servidor): `visor.html` interpreta los parámetros antiguos y redirige con `location.replace` a la aplicación correspondiente, conservando `view`, `cap` y la cámara.

### Documentación y vocabulario

`CONTEXT.md` (aplicación, módulo, Explorador, Gemelo urbano, Vista aérea 3D; retirar «visor único» y «capacidad del visor» donde proceda), `README.md`, fichas, portada y `PROGRESS.md`. `visor-unico-capacidades` recibe una nota de vigencia.

## Plan de implementación

1. **Unidad 1 — Núcleo y registro (sin cambio visible).** Extraer el núcleo de `viewer.ts` y crear el registro de aplicaciones; el visor actual se mantiene funcionando como composición completa. Todos los tests existentes siguen verdes.
2. **Unidad 2 — Gemelo urbano y Explorador.** Crear `gemelo.html`; dejar `visor.html` como Explorador sin LOD1 (todavía con selector 2D/3D y PNOA, que retira la unidad 3); separar LOD1 del Explorador; resolver el orden del catálogo con LOD1; redirecciones; portada y fichas de ambas.
3. **Unidad 3 — Vista aérea 3D.** Crear `vista-aerea-3d.html` con cobertura, buscador limitado, fondo neutro, consulta renombrada, error de servicio y ficha; retirar PNOA 3D y su exclusión del resto.

Cada unidad se entrega en su propia rama y PR, con validación independiente al final de la última (`feature-validator`, sesión distinta).

## Riesgos

- **Regresión al extraer el núcleo (alto).** Mitigación: unidad 1 sin cambios de comportamiento; no relajar tests; comparar la salida de estado y atribución.
- **Catálogo con LOD1 en 3D (medio).** Mitigación: probar en la unidad 2; alternativa documentada de limitar el catálogo a 2D en el gemelo.
- **Servicio PNOA externo y cobertura cambiante (medio).** Mitigación: constante con fecha, estado de error accesible, ficha como alternativa.
- **Solapamiento percibido entre Gemelo urbano y Vista aérea 3D (bajo).** Mitigación: textos de portada y fichas distintos («analizar» frente a «ver»).
- **Vaivén de decisión (bajo).** Mitigación: ADR 0012 con el criterio de producto.

## Verificación prevista

- `npm run check`, `npm run build`, `./init.sh` y los gates de Python en verde.
- Navegador (Chromium) a 320, 375, 768 y 1280 px con teclado en las tres aplicaciones y consola sin errores.
- Comprobación de que el Explorador no solicita recursos 3D (red) y de que PNOA 3D no se solicita fuera de la Vista aérea 3D.
- Redirecciones de las URLs antiguas probadas.
- Validación independiente L2 en sesión distinta.

## Decisiones tomadas por el mantenedor (2026-12-28)

- Tres aplicaciones; nombres Explorador, Gemelo urbano y Vista aérea 3D.
- Gemelo urbano: con catálogo, Mediciones 2D y sin PNOA 3D (volúmenes sobre mapa base).
- Explorador solo 2D; se mantiene la separación aunque sea un subconjunto del Gemelo urbano.
- Vista aérea 3D: solo 3D, sin mapas base, con buscador limitado a la cobertura.
- Unidad 2 (revisión, 2026-12-28): el Explorador fue transitorio y conservó 3D y PNOA hasta la unidad 3 (ya retirados); el Gemelo urbano no tiene menú Capas (LOD1 siempre activo); el Explorador solo lo conserva mientras mantenga PNOA.

## Recomendación de modelo para la implementación

- Unidad 1 (extracción del núcleo): `sonnet` (`claude-sonnet-5-5`), effort `high`. Escalar a un modelo más potente o a mayor effort si la extracción rompe tests de forma no trivial o aparecen decisiones de diseño sin resolver.
- Unidades 2 y 3: `sonnet`, effort `medium`, con el contrato del núcleo ya fijado. Escalar si el orden de dibujado del catálogo con LOD1 exige rediseñar el overlay.
- Validación independiente: sesión distinta con `feature-validator`.
- Unidad 3 (2026-12-28): la Vista aérea 3D abre siempre en 3D con la malla, sin menú Capas ni selector de vista; su menú se llama «Consulta». La cámara se limita con `maxBounds` a la cobertura (zoom 12–19) y la búsqueda fuera de ella se anuncia y lleva al punto más cercano sin marcador. El fallo del servicio PNOA se detecta con una petición al `tileset.json`, tres errores de tesela sin ninguna cargada o un rechazo de red no capturado, y muestra un estado de error con enlace a la ficha.
- Mediciones 2D (2026-12-28, cambio pequeño autorizado por el mantenedor en la PR de la unidad 3): el resultado de coordenada y los vértices de distancia, longitud y área se muestran también en ETRS89 / UTM 30N (EPSG:25830), en metros con dos decimales, con la misma proyección `projectToUtm30` que ya usan las medidas; «Copiar coord.» copia ambas. Fuera de la zona UTM 30N se omiten las coordenadas EPSG:25830 con aviso. Se verifica contra un punto de referencia (343583,35 / 4194729,38). No cambia cálculos, CRS ni datum.
