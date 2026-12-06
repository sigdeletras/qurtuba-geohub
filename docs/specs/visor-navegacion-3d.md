# Especificación: visor inicial de Córdoba en 2D y 3D

## Feature de origen

- `id`: `visor-navegacion-3d`
- `area`: `gemelo-digital`
- `depends_on`: `bootstrap-tecnico`
- `status`: `in_progress`
- `source`: `feature_list.json`

## Objetivo

Dar acceso desde la portada a un visor estático centrado inicialmente en Córdoba. La vista 2D muestra la ortofotografía PNOA mediante WMS; la vista 3D carga el tileset PNOA indicado por el mantenedor. La cámara se puede desplazar, acercar y alejar.

La posición inicial de la cámara no define ni limita la zona piloto. Sus límites siguen pendientes de decisión.

## Fuera de alcance

- Delimitar la zona piloto o restringir la navegación a un polígono.
- Generar/mostrar edificios LOD1, LiDAR, datasets abiertos o indicadores IoT.
- Añadir servidor, API o base de datos.
- Crear una identidad visual definitiva.
- Afirmar una licencia del servicio 3D que no esté documentada por su proveedor.

## Historia de usuario

Como visitante de la portada, quiero abrir un mapa de Córdoba y alternar entre ortofotografía 2D y contexto 3D, para explorar la ciudad con fuentes públicas.

## Escenarios de aceptación

### Acceso desde portada

Dado que una persona visita la portada,
cuando activa «Abrir visor de Córdoba»,
entonces llega a una página estática del visor y puede volver a la portada.

### Vista 2D inicial

Dado que se abre el visor,
cuando termina la carga,
entonces se muestra la capa `OI.OrthoimageCoverage` del WMS PNOA sobre una cámara centrada en Córdoba, en vista cenital y navegable.

### Vista 3D

Dado que el visor está abierto,
cuando la persona activa «3D»,
entonces la cámara adopta perspectiva y se carga `https://servicios3d.idee.es/pnoa-ma/json/tileset.json` como teselas 3D.

### Atribución y fallos

Dado que se muestran datos externos,
entonces el visor presenta atribución para la ortofotografía y enlaces a los servicios. Si una carga falla, mantiene controles y navegación y muestra un estado comprensible.

## Investigación del repositorio

- `src/app.ts` y `src/app.test.ts`: portada existente y test DOM; se amplía con el acceso directo al visor.
- `src/main.ts` y `index.html`: entrada Vite de la portada.
- `src/style.css`: estilos compartidos, tokens neutros y breakpoint móvil.
- `vite.config.ts`: build Vite inicialmente de una sola página.
- `package.json`: gates existentes (`npm run check`, `npm run build`) y dependencias del frontend.
- `docs/adr/0002-maplibre-deckgl-como-motor-3d.md`: motor aceptado.
- `docs/adr/0003-fuentes-3d-contexto-y-lod1.md`: separación entre contexto visual y LOD1 analítico.
- `DESIGN.md`: no inventar identidad visual definitiva.
- `feature_list.json`: zona piloto pendiente; por eso esta primera entrega usa un centro inicial y no fija límites.

## Enfoque técnico

- Mantener Vite + TypeScript sin framework y publicar dos entradas estáticas: portada y `visor.html`.
- Usar MapLibre GL JS con un raster source WMS en EPSG:3857, `OI.OrthoimageCoverage` y bbox sustituible por MapLibre.
- Centrar la cámara inicial aproximadamente en `[-4.7794, 37.8882]`; permitir navegación estándar y controles de zoom/orientación.
- Usar deck.gl `Tile3DLayer` y `MapboxOverlay` para el tileset 3D. Cargar el código 3D bajo demanda al activar el modo 3D para mantener ligera la entrada 2D.
- Conservar la atribución WMS indicada por GetCapabilities (CC BY 4.0, SCNE) y no inferir licencia del servicio 3D.
- Mantener el comportamiento de error visible para fallos de red, WMS o teselas; no presentar una carga fallida como éxito.
- No guardar contenido externo ni introducir API keys.

## Archivos esperados

- `visor.html`: entrada estática del visor.
- `src/viewer-main.ts`, `src/viewer.ts`, `src/viewer-3d.ts`, `src/viewer-sources.ts`: inicialización, interfaz, capa 3D y fuentes.
- `src/app.ts`, `src/app.test.ts`: enlace y estado actualizado en portada.
- `src/viewer.test.ts`: comprobación focalizada de controles y atribuciones.
- `src/style.css`: estilos del visor y modo responsive.
- `vite.config.ts`: entradas estáticas múltiples.
- `package.json`, `package-lock.json`: dependencias y formato de `visor.html`.
- `README.md`, `DESIGN.md`, `docs/technical-discovery.md`, `docs/risks-and-open-questions.md`, `feature_list.json` y `PROGRESS.md`: estado y alcance verificables.

## Impacto visual y documentación

- Usar los tokens y colores neutros provisionales de `DESIGN.md`; no definir marca nueva.
- El mapa ocupa el área principal, con cabecera, panel compacto de controles y créditos. En móvil el panel se mantiene dentro del viewport.
- `ARCHITECTURE.md` y `CONSTRAINTS.md`: no necesarios; los ADR vigentes definen arquitectura y motores.
- `DESIGN.md`: actualizar con la pantalla inicial real, sin sustituir el futuro proceso de identidad visual.
- Documentación de producto y progreso: distinguir claramente este visor inicial del gemelo digital completo y de la futura zona piloto.

## Plan de implementación

1. Añadir la entrada Vite del visor y la navegación desde portada.
2. Implementar mapa 2D PNOA con centro de Córdoba, navegación, atribución y estados.
3. Implementar carga bajo demanda de Tile3DLayer con el tileset indicado y controles 2D/3D.
4. Añadir tests focalizados, actualizar documentación y mantener la feature `in_progress` hasta validar disponibilidad real y resolver la zona piloto.

## Verificación

- `npm run check`
- `npm run build`; comprobar que `dist/index.html` y `dist/visor.html` existen.
- `npm audit --omit=dev` sin vulnerabilidades conocidas.
- `./init.sh` desde Git Bash, con lint, formato, tipos, tests y build pasando.
- Abrir portada y visor en navegador; comprobar que los recursos remotos cargan, cambiar 2D/3D, navegar y verificar retorno a portada.
- Comprobar el layout del visor en escritorio y viewport móvil, y revisar errores de red/console.

## Evidencias para capturar

- Resultados de checks, build, auditoría de dependencias e inicialización estándar.
- Verificación de navegador de acceso desde portada, WMS, cambio a 3D, navegación, créditos y viewport móvil.
- Confirmar qué cobertura real entrega el servicio 3D sobre Córdoba; no asumir que todo el municipio queda cubierto.

## Lista de validación

- [ ] El visitante llega al visor desde la portada y puede volver.
- [ ] El WMS PNOA se usa como mapa 2D y el tileset indicado se carga al activar 3D.
- [ ] El visor inicia centrado en Córdoba y permite navegar sin límites inventados.
- [ ] La atribución y los errores se muestran de forma clara.
- [ ] La carga 3D es bajo demanda; el build estático genera ambas páginas.
- [ ] Pasan los gates estándar y la auditoría de runtime no informa vulnerabilidades conocidas.
- [ ] No se afirma que la zona piloto esté delimitada ni que el gemelo digital completo esté terminado.
