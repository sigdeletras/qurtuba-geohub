# Especificación: ficha propia del catálogo de datos

## Feature de origen

- id: `ficha-catalogo`
- Issue: [#354](https://github.com/sigdeletras/qurtuba-geohub/issues/354)
- area: `catalogo`
- depends_on: [`fichas-aplicaciones`]
- status: `not_started`
- nivel: L1 (página informativa nueva con componentes existentes; sin cambios de datos, metadatos, pipeline, dependencias ni arquitectura)
- estado de especificación: decisiones de alcance confirmadas por el mantenedor el 2027-01-02; la especificación se aprueba con la integración de su PR
- skill: `feature-spec`

Reutiliza [`fichas-aplicaciones`](fichas-aplicaciones.md) (#351), que está en implementación al escribir este documento. Aquí solo se especifica lo propio del catálogo.

## Objetivo

Quien abre `ficha.html?app=catalogo` entiende qué datos encontrará en el catálogo, cómo usarlos y con qué límites. También ve qué se ha añadido y qué está previsto o en estudio.

## No objetivos

- Presentar el catálogo como cuarta aplicación. El ADR 0012 fija tres y `APLICACIONES` no cambia.
- Rediseñar `catalogo.html`, su buscador o sus filtros. Solo se añade el enlace a la ficha.
- Cambiar las fichas de los conjuntos de datos, sus descripciones o metadatos.
- Dar de alta datos.
- Anotar en el historial cada actualización diaria de OPEN RTA.
- Inventario de fuentes y comprobación de su disponibilidad (ID-007).

**Parada:** si hace falta añadir el catálogo a `APLICACIONES`, cambiar un ADR, tocar `public/data/` o añadir una dependencia, detenerse y consultar.

## Job story

Cuando busco un dato de Córdoba, quiero saber qué ofrece el catálogo y en qué condiciones, para decidir si me sirve y cómo citarlo.

Visitante anónimo, sin cuentas ni almacenamiento.

## Diseño

### 1. Estructura

La misma que las fichas de aplicación, con los ocho apartados en el mismo orden, versión, «Detalle técnico» plegado y las mismas reglas de redacción. Cambia lo siguiente:

- Antetítulo «Datos abiertos» en lugar de «Aplicación»; `h1` «Catálogo de datos».
- Acciones: «Abrir el catálogo» y «Volver a la portada».
- «Vistas y herramientas»: vistas, «Listado del catálogo» y «Ficha de cada conjunto de datos»; herramientas, «Buscador», «Búsqueda avanzada» y «Temáticas».

### 2. Tareas

Los pasos usan los nombres de los controles actuales de `catalogo.html`:

| Tarea | Controles |
|---|---|
| Buscar un conjunto de datos | «Buscar»; «Recursos que coinciden», que lleva al recurso dentro de la ficha del conjunto |
| Filtrar los resultados | «Búsqueda avanzada»: ubicación, temática, productor, licencia y fechas; «Limpiar filtros» |
| Explorar por temática | Tarjetas de «Temáticas» |
| Ver los datos en el mapa | «Ver en el mapa», para un tema completo; «Visualizar en el visor», para un recurso |
| Descargar los datos | «Descargar GeoJSON» |
| Citar la fuente | «Licencia», en «Datos esenciales», y «Atribución», en «Más información» |

### 3. Alcance, datos y limitaciones

**Alcance.** Conjuntos de datos del municipio de Córdoba, con sus cifras actuales. Las cifras salen de `contarCatalogo`, como en la portada: no se escriben a mano. No es un listado completo de los datos públicos de la ciudad.

**Datos y procedencia.** Tres productores, comprobados en `index.json`:

| Productor | Qué aporta | Licencia |
|---|---|---|
| Ayuntamiento de Córdoba | Cartografía y servicios municipales | CC BY 3.0 |
| Instituto de Estadística y Cartografía de Andalucía | Cartografía de referencia (DERA), callejero (CDAU) y espacios productivos (ESPAND) | CC BY 4.0 |
| Junta de Andalucía | Oferta turística (OPEN RTA) | CC BY 4.0 |

Un test comprueba que los productores y las licencias de la ficha coinciden con los de `index.json`.

**Limitaciones visibles:**

- La fecha de cada conjunto no siempre es la de sus datos: conviene leer en su ficha qué significa.
- Muchos recursos están recortados al municipio o adaptados. Cada recurso indica los cambios; para usos oficiales vale la fuente original.
- El catálogo depende de lo que publica cada organismo, y puede tener errores u omisiones.
- Algunos ficheros son grandes: el mayor ocupa unos 30 MB.

**En «Detalle técnico»:** formato GeoJSON, comprobación SHA-256 y referencia INSPIRE orientativa.

### 4. Historial

Empieza el 2026-12-17. Fechas de integración comprobadas en GitHub:

| Fecha | Cambio | PR |
|---|---|---|
| 2027-01-02 | Novedad: la búsqueda señala qué recurso coincide y enlaza a él | #364 |
| 2027-01-02 | Mejora: la ficha de cada conjunto muestra primero los datos esenciales y explica su fecha | #364 |
| 2027-01-01 | Novedad: oferta turística de Andalucía (OPEN RTA), en nueve categorías | #313 |
| 2026-12-31 | Novedad: abrir un tema completo en el mapa | #297 |
| 2026-12-31 | Mejora: cifras de temáticas, conjuntos, recursos y organismos | #291 |
| 2026-12-30 | Novedad: contenedores y papeleras; zonas verdes en su propia temática | #258 |
| 2026-12-29 | Novedad: más datos del portal municipal | #248 |
| 2026-12-29 | Mejora: datos municipales repartidos en conjuntos por tema | #252 |
| 2026-12-28 | Novedad: parcelas y establecimientos de suelo productivo (ESPAND) | #222 |
| 2026-12-28 | Mejora: el buscador muestra antes las coincidencias por nombre | #220 |
| 2026-12-26 | Novedad: cartografía de referencia de Andalucía (DERA) | #183, #188 |
| 2026-12-26 | Novedad: callejero con portales, tramos y vías (CDAU) | #192 |
| 2026-12-26 | Mejora: textos más claros y descripciones desplegables | #186 |
| 2026-12-17 | Novedad: primera versión del catálogo, con temáticas, fichas y descarga | #164 |

#167 no entra: cargó recursos en el visor, pero no cambió la página del catálogo. Quien implemente añade lo que se integre antes de su rama.

### 5. Próximos pasos

**Planificado:** vacío, con el texto común «Nada planificado por ahora.». No se publican:

- `observatorio-catalogo`: tiene alcance aprobado, pero depende de tres features sin empezar.
- `captura-programada-openrta` (actualización diaria de OPEN RTA): está integrada (#322 y #326), pero le faltan dos ejecuciones programadas y la validación. Cuando esté `accepted`, entra directamente en el historial. Si ya lo está al implementar, se añade.

**En estudio**, en dos grupos con encabezado para que la lista se lea bien:

| Grupo | Ideas |
|---|---|
| Datos | Líneas, horarios y datos en tiempo real del transporte (ID-002) · Desplazamientos en la ciudad a partir de datos masivos (ID-003) · Imágenes de satélite de Copernicus (ID-004) · Población por barrios (ID-014) · Población en cuadrícula (ID-029) · Conexión directa a servicios de datos, WFS (ID-030) |
| Mejoras | Descripciones con más contexto (ID-020) · Propuestas de uso y recursos relacionados (ID-028) |

Las ideas enlazan a `ideas.md`, salvo que tengan Issue propio. Si alguna se aprueba, implementa o descarta antes, se actualiza.

### 6. Enlaces a la ficha

| Lugar | Cambio |
|---|---|
| `catalogo.html` | «Ficha del catálogo», bajo la introducción. El nombre la distingue de las fichas de los conjuntos |
| Portada | «Ficha» en la tarjeta «Catálogo de datos», con el estilo de las tarjetas de aplicación |
| `ficha.html` | Apartado «Datos abiertos», después de «Aplicaciones disponibles», con enlace al catálogo, su ficha y su versión |

## Criterios de aceptación

1. **Ficha.** Given `ficha.html?app=catalogo`, Then aparecen los ocho apartados en el orden común, el título de la página es «Catálogo de datos · Qurtuba GeoHub» y «Abrir el catálogo» lleva a `catalogo.html`.
2. **Tareas.** Then «Qué permite» y «Cómo se usa» recogen las seis tareas, con los nombres de los controles de la página.
3. **Redacción.** El texto visible pasa la misma prueba de extensión y términos excluidos que las demás fichas. «GeoJSON» se admite solo dentro del nombre del botón, explicado al lado como formato abierto de datos geográficos.
4. **Cifras.** Given un alta de datos en `index.json`, When se compila, Then las cifras de la ficha cambian sin editarla. Si no están disponibles, la ficha se muestra sin ellas.
5. **Fuentes.** Given un productor o una licencia nuevos en `index.json`, Then falla un test que indica que hay que actualizar la ficha.
6. **Versión e historial.** La versión es la fecha más reciente del historial, y cada cambio enlaza a su PR.
7. **Próximos pasos.** «Planificado» muestra «Nada planificado por ahora.» y, si más adelante tiene entradas, cumple la comprobación contra `feature_list.json`. «En estudio» contiene solo las ocho entradas del diseño, en dos grupos; no aparecen ID-001 ni ID-007.
8. **Sin cuarta aplicación.** `APLICACIONES` mantiene tres entradas, y la portada sigue mostrando tres tarjetas de aplicación.
9. **Enlaces.** Los tres enlaces del apartado 6 llevan a la ficha. Los de las fichas existentes, los alias antiguos y el identificador desconocido se comportan igual.
10. **Accesibilidad y anchos.** Jerarquía de encabezados sin saltos, teclado y foco visible. Sin desbordamiento horizontal a 320, 375, 768 y 1280 px en las cuatro páginas afectadas, ni errores en consola.
11. **Red.** La ficha no descarga `index.json` ni llama a servicios externos.
12. **Comandos.** `npm run check`, `npm run build` y `./init.sh` terminan bien.

## Investigación del repositorio

Inspeccionado en `master` (`3018f9e`) y revisado tras integrar #357 (`4c5b230`):

- `src/catalogo.ts`: listado, tarjetas de temática, ficha de conjunto y nombres de los controles.
- `src/catalogo-data.ts`: `contarCatalogo` y `renderCifrasCatalogo`. `vite.config.ts` calcula `__CIFRAS_CATALOGO__` al compilar y `src/app.ts` lo usa en la portada.
- `public/data/catalogo/index.json`: 29 conjuntos, 187 recursos, 15 temáticas y 3 productores. 151 recursos declaran transformaciones y todos son GeoJSON. Son cifras de referencia, no texto para la ficha.
- `src/ficha.ts` y `src/app.ts`: ficha general y tarjeta del catálogo.
- `docs/specs/fichas-aplicaciones.md`, ADR 0012, `ideas.md` y las PR del historial.

Carencias:

- El código definitivo de #351 no está integrado: los nombres de tipos y funciones de esta especificación son provisionales.
- Los componentes de #351 parten de una `Aplicacion`, con módulos y vistas que el catálogo no tiene.
- No hay E2E persistente: se cubre con Vitest y comprobación manual en navegador.

## Enfoque técnico

1. **Separar ficha y aplicación.** El renderizado recibe lo que necesita (antetítulo, nombre, lema, entrada, vistas, herramientas y contenido) en lugar de una `Aplicacion`. Las tres aplicaciones lo obtienen del registro; el catálogo, de su propio contenido. Un solo renderizado, sin ramas por identificador.
2. **Contenido.** Nuevo `src/ficha-catalogo.ts`, con los tipos de #351. La comprobación de módulos por tarea sigue siendo solo de las aplicaciones.
3. **Resolución.** `ficha.ts` resuelve `catalogo` antes de buscar en las aplicaciones.
4. **Grupos en «En estudio».** Campo `grupo` opcional: sin él, la lista se muestra como hoy.
5. **Cifras.** Se reutiliza `__CIFRAS_CATALOGO__`, con el mismo tratamiento de `null` que la portada.

## Cambios previstos

| Archivo | Cambio |
|---|---|
| `src/ficha-catalogo.ts` y prueba | Nuevo: contenido y criterios 2 a 7 |
| `src/ficha.ts`, `src/ficha.test.ts` | Renderizado independiente de `Aplicacion`, catálogo y ficha general |
| `src/fichas-aplicaciones.ts` | Tipos compartidos y `grupo` opcional |
| `src/catalogo.ts`, `src/app.ts` y pruebas | Enlaces a la ficha |
| `src/style.css` | Solo si los grupos o el enlace lo necesitan |

## Impacto visual

Hay interfaz, según `DESIGN.md`: se usan los estilos de las fichas y los tokens actuales, sin colores nuevos ni maqueta previa. En `catalogo.html`, el enlace no debe empujar el buscador fuera de la primera pantalla a 375 × 667 px si hoy está dentro.

## Documentación duradera

- `DESIGN.md`: la ficha del catálogo y sus enlaces.
- `CONTEXT.md`: en «Ficha», distinguir la del catálogo de la de cada conjunto de datos.
- `README.md`: solo si enumera las fichas.
- `AGENTS.md` y ADR: no necesario.
- `PROGRESS.md` y `feature_list.json`: estado y evidencias.

## Tareas de implementación

- [ ] 1. Comprobar que `fichas-aplicaciones` está `accepted`, revisar su código y ejecutar `./init.sh`.
- [ ] 2. Separar el renderizado de `Aplicacion`, sin cambiar el resultado de las tres fichas.
- [ ] 3. Escribir el contenido del catálogo y sus pruebas (criterios 2 a 7).
- [ ] 4. Añadir la resolución, la ficha general y los enlaces (criterios 1, 8 y 9).
- [ ] 5. Documentación, navegador y evidencias (criterios 10, 11 y 12).

## Verificación

- Vitest para los criterios 1 a 9. Las pruebas de las tres fichas existentes pasan sin cambiar sus textos.
- Navegador, con `npm run preview`: ficha del catálogo, ficha general, `catalogo.html` y portada, a los cuatro anchos; teclado, consola y red.
- Seguir los pasos de cada tarea en `catalogo.html`.
- El mantenedor lee la ficha en la PR y confirma que se entiende.
- Validación independiente: no obligatoria por ser L1, salvo en modo autónomo.

## Evidencias

Nombres de pruebas por criterio, salida de los comandos y capturas de la ficha a 375 y 1280 px.

## Riesgos

- **Cambios en #351 (medio).** Si su código final difiere, se ajusta el enfoque técnico, no el diseño. La tarea 1 lo comprueba.
- **Expectativas (medio).** Son ocho entradas en estudio, frente a las pocas de cada aplicación. Lo mitigan los dos grupos y el aviso «Ideas sin aprobar: pueden cambiar o no hacerse».
- **Dos tipos de ficha (bajo).** Un visitante puede confundir la del catálogo con la de un conjunto. Lo mitigan el nombre del enlace y el antetítulo.
- **Datos personales en OPEN RTA (ajeno).** `PROGRESS.md` registra un riesgo abierto sobre nombres y titulares. Esta ficha no lo resuelve ni publica datos nuevos.

## Decisiones del mantenedor

Confirmadas el 2027-01-02:

- El catálogo tiene ficha propia, en lugar de un apartado en `catalogo.html`.
- El historial empieza el 2026-12-17.
- Ideas en estudio: ID-002, ID-003, ID-004, ID-014, ID-020, ID-028, ID-029 e ID-030. No se publican ID-001 ni ID-007. ID-022 e ID-023 también se confirmaron, pero pasan al historial: #357 las implementó el mismo día (PR #364).

- **P1.** El observatorio del catálogo no se publica como planificado.
- **P2.** La actualización diaria de OPEN RTA no se menciona hasta que esté aceptada.

## Modelo recomendado para implementar

`sonnet` (`claude-sonnet-5-6`), effort `medium`: reutiliza componentes y el contenido está definido. Subir a `opus` (`claude-opus-5-6`), effort `medium`, si separar el renderizado altera las fichas existentes o los textos siguen sin entenderse tras una corrección.

## Lista del validador

- [ ] Los 12 criterios se cumplen y tienen evidencia.
- [ ] Un solo renderizado de fichas, sin ramas para el catálogo.
- [ ] Las tres fichas de aplicación no cambian de contenido.
- [ ] Ninguna cifra del catálogo está escrita a mano.
- [ ] `git diff` no toca `public/data/`, `data-pipeline/`, `docs/adr/`, `AGENTS.md` ni `package*.json`.
- [ ] Sin alcance añadido.
