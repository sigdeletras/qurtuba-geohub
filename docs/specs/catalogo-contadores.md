# Feature Implementation Spec: Contadores del catálogo de datos

## Source Feature

- `id`: catalogo-contadores
- `area`: catalogo
- `depends_on`: ninguna. Las capturas de la portada (#254), que el Issue recomendaba integrar antes, ya están en `master` (PR #280)
- `status`: not_started (al redactar la especificación, 2026-12-31)
- `source`: `feature_list.json`, Issue #283 (`status: approved-for-implementation`)
- Nivel: L1. Sin ADR, dependencias, cambios en CI ni en el formato de `index.json`.

## Goal

La tarjeta «Catálogo de datos» de la portada y la cabecera de `catalogo.html` muestran cuántas temáticas, datasets, recursos y organismos contiene el catálogo. Las cifras se calculan a partir de `public/data/catalogo/index.json`; nadie las escribe a mano.

## Non-Goals

Exclusiones del Issue:

- Gráficos, animación de conteo, buscador o filtros nuevos.
- Cambios en el formato de `index.json` o en el pipeline de datos.
- Cifras escritas a mano y dependencias nuevas.

Tampoco entran: contadores en la ficha de un conjunto, en las aplicaciones o en otros capítulos de la portada; cambios en los textos, filtros o recuentos que el catálogo ya tiene; corregir el nombre de ningún productor.

## Job Story

Cuando descubro el catálogo, quiero saber cuánto contiene, para decidir si merece la pena abrirlo.

## Users And Permissions

- Visitante anónimo: lee y navega. Sin cuentas ni almacenamiento.

## Datos reales

Medidos sobre el índice versionado (`descargado`: 2026-12-29). Son una referencia para revisar, no valores que copiar en el código.

| Dato | Valor |
|---|---|
| Temáticas declaradas / con algún dataset | 14 / 14 |
| Datasets | 28 |
| Recursos | 178, sin referencias repetidas |
| Valores distintos de `productor`, sin normalizar / normalizados | 2 / 2 |
| Peso de `index.json` | 334.744 bytes; 49.396 con gzip |

- Productores: «Ayuntamiento de Córdoba» (13 datasets) e «Instituto de Estadística y Cartografía de Andalucía (Junta de Andalucía)» (15). No hay variantes de un mismo organismo.
- DERA, CDAU y ESPAND son productos del segundo organismo, no organismos. Por eso el contador muestra 2.
- Cada dataset tiene hoy una sola temática y ninguno está vacío.

## Contrato de cálculo

Una sola función, en `src/catalogo-data.ts`, junto a `contarPorTema` y `contarRecursos`, que reutiliza:

```ts
export type CifrasCatalogo = {
  tematicas: number; datasets: number; recursos: number; organismos: number;
};
export function contarCatalogo(catalogo: Catalogo): CifrasCatalogo { … }
```

| Cifra | Definición |
|---|---|
| `tematicas` | Elementos de `temas` con al menos un dataset. Un tema citado por un dataset pero no declarado no cuenta |
| `datasets` | Longitud de `datasets` |
| `recursos` | `contarRecursos(catalogo.datasets)` |
| `organismos` | Valores distintos de `productor` tras `normalizar()` (tildes, mayúsculas y espacios exteriores) y reducir los espacios interiores a uno. Los vacíos no cuentan |

La normalización no reconoce siglas ni nombres alternativos («IECA»). Hoy no hay ninguno, así que no se crea una tabla de equivalencias. En su lugar, un test fija la lista de organismos del índice: al dar de alta uno nuevo falla, y obliga a comprobar que no es una variante.

## Contrato de carga

| Página | De dónde salen las cifras | Si el índice no carga |
|---|---|---|
| `catalogo.html` | Del índice que la página ya descarga; sin peticiones nuevas | Se muestra el mensaje actual «No se pudo cargar el catálogo», sin contadores |
| Portada | De una constante calculada al compilar | La constante vale `null` y la tarjeta queda como hoy |

### Portada: cálculo en el build

`vite.config.ts` lee el índice, llama a `contarCatalogo` e inyecta el resultado con la opción `define` de Vite:

```ts
import { contarCatalogo, type Catalogo, type CifrasCatalogo } from "./src/catalogo-data.ts";

export function leerCifrasCatalogo(ruta: string): CifrasCatalogo | null {
  try {
    return contarCatalogo(JSON.parse(readFileSync(ruta, "utf8")) as Catalogo);
  } catch (error) {
    console.warn("Portada sin cifras del catálogo:", error);
    return null;
  }
}
// en defineConfig: define: { __CIFRAS_CATALOGO__: JSON.stringify(leerCifrasCatalogo(INDICE_CATALOGO)) }
```

`src/app.ts` declara la constante y la recibe como segundo parámetro, para poder probar ambos casos:

```ts
declare const __CIFRAS_CATALOGO__: CifrasCatalogo | null;
export function renderApp(root: HTMLElement, cifras: CifrasCatalogo | null = __CIFRAS_CATALOGO__): void
```

Motivos:

- Leer el índice al abrir la portada costaría unos 49 KB comprimidos para mostrar cuatro números. Con el cálculo en el build se añaden unos 0,4 KB y ninguna petición.
- El índice y la portada se publican en el mismo `npm run build`, así que no pueden divergir. `deploy-pages.yml` ya compila en cada push a `master`: no hace falta un proceso, un fichero generado ni un comando nuevos.
- Las cifras llegan con el primer pintado de la tarjeta. No hay espacio que reservar ni cambio que anunciar.

Límites:

- El import lleva la extensión `.ts`; sin ella, Vite avisa de una incompatibilidad futura.
- En `npm run dev`, un cambio en `index.json` no se refleja hasta reiniciar el servidor.
- Si `index.json` deja de estar accesible después de publicar, la portada sigue mostrando las cifras de su compilación. Son correctas para esa versión (PA-3).

### Consola en `catalogo.html`

`iniciarCatalogo` llama hoy a `console.error` cuando falla la carga, y la condición 3 del Issue pide que no haya errores en consola. Pasa a `console.warn`, que conserva el diagnóstico (PA-5). El mensaje de red que el propio navegador escribe ante una petición fallida no se puede evitar.

## Contrato de marcado

`renderCifrasCatalogo(cifras: CifrasCatalogo | null): string`, también en `src/catalogo-data.ts`. Con `null` devuelve una cadena vacía.

```html
<ul class="cat-figures" role="list" aria-label="Contenido del catálogo">
  <li><strong>14</strong> temáticas</li>
  <li><strong>28</strong> datasets</li>
  <li><strong>178</strong> recursos</li>
  <li><strong>2</strong> organismos</li>
</ul>
```

- Orden fijo. Con valor 1, singular: «temática», «dataset», «recurso», «organismo».
- Cifra y etiqueta son texto seguido, con un espacio real entre ambas, para que se lean como «28 datasets». `role="list"` conserva la semántica de lista en Safari al quitar las viñetas, como en `.principles-list`.
- Cifras con `toLocaleString("es-ES")`, como en el resto del catálogo.
- Sin `aria-live`, `role="status"` ni enlaces.
- Un catálogo cargado pero vacío muestra ceros: son valores calculados, no un fallo.

Posición:

- **Portada:** en la tarjeta «Catálogo de datos», entre el párrafo y «Abrir el catálogo».
- **`catalogo.html`:** en `.cat-hero`, entre `.hero-copy` y el formulario, solo en el listado. Son totales del catálogo y no cambian al filtrar; los resultados filtrados siguen en `#cat-count`.

## Contrato visual

```css
.cat-figures {
  display: grid;
  grid-template-columns: repeat(2, auto);
  justify-content: start;
  gap: var(--space-2) var(--space-4);
  margin: var(--space-4) 0 0;
  padding: 0;
  color: var(--muted);
  font-size: 0.94rem;
  list-style: none;
}
.cat-figures strong {
  color: var(--ink);
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.cat-hero .cat-figures { display: flex; flex-wrap: wrap; margin: 0 0 var(--space-8); }
```

- Portada: dos filas de dos en todos los anchos. Catálogo: una fila, que pasa a dos a 320 px.
- Montserrat, porque el [brief](../design/brand-brief.md) la asigna a las «cifras de portada». Sin verde, que se reserva para interacción y estado.
- Contraste calculado sobre `--paper`: 17,8:1 la cifra y 6,3:1 la etiqueta. Mínimo AA: 4,5:1.

## Acceptance Scenarios

Los números son los de las condiciones del Issue.

### 1. Cálculo y etiquetas (Vitest, `src/catalogo.test.ts`)

- Given un catálogo de ejemplo con tres temas, uno sin datasets, y tres datasets, uno de ellos sin recursos, when se llama a `contarCatalogo`, then devuelve los cuatro valores esperados y el tema vacío no cuenta.
- Given datasets con los productores «Ayuntamiento de Córdoba», «AYUNTAMIENTO  DE CORDOBA » y «Otro organismo», when se cuentan, then hay 2 organismos.
- Given un catálogo vacío (`temas: []`, `datasets: []`), when se cuenta, then los cuatro valores son 0.
- Given cifras con 1 y con más de 1, when se llama a `renderCifrasCatalogo`, then los `li` dicen, en orden, «1 temática», «2 datasets», «1 recurso» y «2 organismos».

### 2. Coincidencia con el índice real (Vitest)

- Given el índice versionado, when se compara `contarCatalogo` con un recuento escrito en el test sin usar las funciones de `catalogo-data.ts`, then coinciden los cuatro valores.
- Given el índice versionado, when se listan los productores distintos, then son exactamente los dos de «Datos reales».
- Given `renderApp(root)` sin segundo parámetro, when se leen los `li` de la tarjeta, then coinciden con `contarCatalogo` del índice versionado (`src/app.test.ts`). Prueba también la constante de `vite.config.ts`, porque Vitest usa ese fichero.
- Given el índice versionado, when se llama a `renderListado`, then `.cat-hero .cat-figures` muestra las mismas cifras, y `actualizarListado` con un filtro no las cambia.

### 3. El índice no carga (Vitest)

- Given `renderApp(root, null)`, when se mira la tarjeta, then no hay `.cat-figures` ni dígitos, conserva estado, título, texto y enlace, y no se llama a `console.error`.
- Given un índice ausente, mal formado o sin `datasets`, when se llama a `leerCifrasCatalogo`, then devuelve `null`, avisa una vez con `console.warn` y no lanza (`scripts/cifras-catalogo.test.ts`, con `// @vitest-environment node`).
- Given `fetch` que responde 503 o que rechaza, when se llama a `iniciarCatalogo`, then aparecen el mensaje actual, la cabecera, el pie y «Ir al catálogo», sin `.cat-figures` y sin `console.error`.

### 4. Accesibilidad y maquetación (Vitest y navegador)

- Given ambas páginas, when se inspecciona la lista, then es un `ul` con `role="list"`, nombre accesible y cuatro `li`, y ni ella ni sus ancestros tienen `aria-live` o `role="status"`.
- Given 320, 768 y 1280 px, when se miden ambas páginas, then `scrollWidth` no supera `clientWidth`.
- Given esos anchos y las fuentes web bloqueadas (`*.woff2`), when se cargan ambas páginas, then el CLS es 0. Se bloquean porque su carga ya produce hoy saltos ajenos a los contadores.

### 5. Peso (Vitest y PR)

- Given `fetch` espiado, when se llama a `renderApp`, then no se hace ninguna petición.
- Given la PR, when se revisa, then declara los bytes añadidos a JS y CSS de la portada, con y sin gzip, y que no carga el índice. La carga diferida no aplica, porque no hay lectura.

### 6. Resto de la portada (Vitest)

- Given la portada, when se cuenta «Cuaderno» en `<main>`, then aparece como máximo 4 veces (test existente; hoy, 4).
- Given `renderApp(root)` y `renderApp(root, null)`, when se quita `.cat-figures` de la primera y se comparan los `innerHTML` sin espacios sobrantes, then son iguales.

### 7. Gates

- Given la rama terminada, when se ejecutan `npm run check`, `npm run build` y `./init.sh`, then acaban en verde.

## Repository Research

### Files Inspected

- `src/app.ts`, `src/app.test.ts`, `src/catalogo-data.ts`, `src/catalogo.ts`, `src/catalogo-main.ts`, `src/catalogo.test.ts`, `src/main.ts`, `index.html`, `catalogo.html`, `vite.config.ts`, `package.json`, `tsconfig*.json`, `init.sh`, `.pre-commit-config.yaml`, `.github/workflows/`.
- `public/data/catalogo/index.json`, `DESIGN.md`, `CONTEXT.md`, `docs/development/autonomous-mode.md`, `docs/specs/portada-tarjeta-catalogo.md`, `docs/specs/portada-capturas-aplicaciones.md`.
- Parciales: `src/style.css`, `src/viewer-lod1.ts`, `docs/design/brand-brief.md`, ADR 0001, 0005, 0007, 0008, 0009 y 0010.

### Hallazgos

- El catálogo y el visor cargan el índice con `cargarCatalogo()`; el LOD1 lee la misma URL por su cuenta. La portada no lo pide.
- La portada ya incluye el módulo `catalogo-data` en su compilación, a través de `viewer-apps`. Poner ahí el cálculo no añade ficheros.
- La portada no da hoy ninguna cantidad del catálogo. El ámbito «Datos» solo dice que está disponible. No hay nada que contradecir.
- `catalogo.html` ya muestra «28 conjuntos de datos · 178 recursos en total» en `#cat-count` y recuentos por temática. Usan las mismas definiciones de dataset y recurso.
- `portada-tarjeta-catalogo` excluía las cifras de la tarjeta. El Issue #283 cambia esa decisión y esta especificación prevalece.

### Tests actuales que se adaptan

| Test de `src/app.test.ts` | Motivo | Adaptación |
|---|---|---|
| «presents the data catalogue as the second capability» | Exige que la tarjeta no tenga dígitos | Aplicar esa aserción a `renderApp(root, null)`; las demás no cambian |

### Comprobado con un prototipo fuera del repositorio

- Tipos, lint y build pasan. De los tests existentes solo falla el de la tabla.
- Peso añadido a la portada: 1.151 bytes, 405 con gzip (JS 731/326 y CSS 420/79).
- Sin desbordamiento a 320, 768 y 1280 px en ambas páginas. CLS 0 con las fuentes bloqueadas, igual que en `master`.
- Sin `index.json`, el build termina, avisa y la portada sale sin cifras.

Esto no sustituye la comprobación sobre la implementación. No hay comando E2E.

## Expected File Changes

- `src/catalogo-data.ts` — modificar; tipo, cálculo y marcado.
- `vite.config.ts` — modificar; lectura del índice y `define`.
- `src/app.ts`, `src/catalogo.ts`, `src/style.css` — modificar.
- `src/app.test.ts`, `src/catalogo.test.ts` — modificar.
- `scripts/cifras-catalogo.test.ts` — crear.
- `DESIGN.md` — modificar.
- `feature_list.json`, `PROGRESS.md` — modificar al cerrar, según el procedimiento.

## Durable Documentation Impact

- `DESIGN.md`, «Portada editorial», punto 7: la tarjeta del catálogo muestra cuatro cifras calculadas en el build.
- `ARCHITECTURE.md`, `CONSTRAINTS.md`, `AGENTS.md`, `CONTEXT.md`, ADR: no necesarios; no cambian límites, reglas ni vocabulario.

## Implementation Tasks

- [ ] Ejecutar `./init.sh` para confirmar la base.
- [ ] Escribir los tests de los escenarios 1 a 6, adaptar el de la tabla y comprobar que fallan.
- [ ] Añadir `contarCatalogo` y `renderCifrasCatalogo` a `src/catalogo-data.ts`.
- [ ] Añadir `leerCifrasCatalogo` y `define` a `vite.config.ts`.
- [ ] Insertar la lista en `src/app.ts` y `src/catalogo.ts`, cambiar `console.error` por `console.warn` y añadir el CSS.
- [ ] Actualizar `DESIGN.md`.
- [ ] Ejecutar los gates, medir en navegador y registrar la evidencia.
- [ ] Copiar en la PR los pesos, la comprobación manual y los puntos abiertos.

## Verification Plan

- `npm run check`, `npm run build` y `./init.sh`.
- `git diff --stat origin/master -- package.json package-lock.json .github public/data data-pipeline`: vacío.
- Peso: compilar `origin/master` y la rama, y comparar los ficheros que carga `dist/index.html`.

### Comprobación manual (mantenedor, se describe en la PR)

1. Ejecutar `npm run build` y `npm run preview`. Abrir la portada en «Capacidades» y `catalogo.html`: ambas muestran las mismas cifras.
2. A 320, 768 y 1280 px, comprobar en las dos que `document.documentElement.scrollWidth <= document.documentElement.clientWidth` devuelve `true`.
3. En la pestaña de red, confirmar que la portada no pide `index.json` y que el catálogo lo pide una vez.
4. Bloquear `index.json` y recargar el catálogo: aparece el mensaje, sin cifras.
5. Con lector de pantalla, comprobar que se lee una lista de cuatro elementos («14 temáticas»…) y que nada se anuncia al cargar.

## Riesgos

- **Portada sin cifras que pase inadvertida.** Si el índice falla al compilar, el build solo avisa. Lo cubren los tests contra el índice versionado, que la CI ejecuta en cada PR.
- **Variantes futuras de un organismo.** La normalización no las une; el test de la lista obliga a revisarlas.

## Preguntas abiertas

Todas tienen un valor propuesto, ya incorporado al contrato. Ninguna impide implementar.

- **PA-1. Dónde van.** Propuesta: portada y `catalogo.html`, como sugiere el Issue.
- **PA-2. Qué temáticas cuentan.** Propuesta: las que tienen al menos un dataset. Alternativa: todas las declaradas. Hoy ambas dan 14.
- **PA-3. Origen de las cifras en la portada.** Propuesta: cálculo en el build. La condición 3 se aplica entonces al momento de compilar: si el índice falla después, la portada conserva sus cifras. Alternativa: leer el índice al acercarse la tarjeta, con unos 49 KB más, una petición, un hueco reservado para evitar saltos y sin cifras si falla.
- **PA-4. Índice ilegible al compilar.** Propuesta: publicar sin cifras y con aviso, como pide el Issue. Alternativa: detener el build, que lo haría más visible.
- **PA-5. Consola del catálogo.** Propuesta: `console.warn` en lugar de `console.error`. Alternativa: dejarlo como está y limitar la condición 3 a la portada.
- **PA-6. Organismos.** Propuesta: valores normalizados de `productor`, sin tabla de equivalencias. El resultado es 2; el mantenedor debe valorar si una cifra tan baja le interesa en la portada.
- **PA-7. Etiqueta «datasets».** Propuesta: la que fija la condición 1 del Issue. El resto del catálogo dice «conjuntos de datos», así que en `catalogo.html` conviven ambos términos. Alternativa: «conjuntos de datos» en los contadores.
- **PA-8. Catálogo vacío.** Propuesta: mostrar ceros. Alternativa: ocultar los contadores.

## Paradas

No se ha detectado ninguna. Hay que parar si:

- La solución acaba necesitando una dependencia, un cambio en `index.json` o en el pipeline, un paso nuevo en CI o en los hooks, o un ADR.
- Hay que cambiar un test distinto del de la tabla.

## Evidence To Capture

- Resultado de los gates, con el número de tests.
- Peso añadido a la portada, con y sin gzip.
- `scrollWidth`, `clientWidth` y CLS a 320, 768 y 1280 px en ambas páginas.
- Cifras mostradas en las dos páginas y resultado con el índice bloqueado.

## Validator Checklist

- [ ] Las siete condiciones del Issue tienen evidencia o una comprobación manual descrita en la PR.
- [ ] Un solo cálculo alimenta las dos páginas y no hay cifras escritas en el código de producción.
- [ ] El recuento del test contra el índice real no usa las funciones que comprueba.
- [ ] La portada no pide `index.json`.
- [ ] Sin contadores en la ficha de un conjunto; `#cat-count` y los recuentos por temática no cambian.
- [ ] `package.json`, workflows, `public/data` y `data-pipeline` no cambian.
- [ ] Solo se ha adaptado el test de la tabla.
- [ ] PA-1 a PA-8 declaradas en la PR, con PA-3 y PA-6 destacadas.
