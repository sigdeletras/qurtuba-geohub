# Especificación: capacidades de consulta y medición sobre PNOA 3D Tiles

## Feature de origen

- id: `visor-mediciones-3d-pnoa`
- Issue: [#41 — Validar y habilitar mediciones sobre geometría 3D PNOA](https://github.com/sigdeletras/qurtuba-geohub/issues/41)
- Spike de picking: [#37 — Validar picking y consulta de coordenadas sobre PNOA 3D Tiles](https://github.com/sigdeletras/qurtuba-geohub/issues/37)
- area: gemelo-digital
- depends_on: [`visor-navegacion-3d`, `pnoa-3d-picking-spike`, `visor-mediciones-2d`]
- status: not_started
- estado de especificación: alcance MVP ajustado por decisión del mantenedor (2026-12-07)

## Objetivo

Ofrecer en la vista 3D únicamente la consulta y las operaciones que puedan obtenerse directamente de la geometría y de los resultados de picking del servicio PNOA 3D Tiles del IGN, sin incorporar fuentes altimétricas externas ni realizar una validación topográfica independiente.

El servicio 3D Tiles proporciona geometría para visualización e intersección; no debe suponerse que ofrece una API de medición ni que la coordenada devuelta es una observación topográfica certificada.

## Decisión de alcance del MVP

- La fuente geométrica será exclusivamente el servicio PNOA 3D Tiles ya integrado.
- No se descargarán ni procesarán WCS, MDT, MDS, LiDAR u otras referencias externas para validar o completar mediciones.
- No se investigarán CRS, datum vertical o precisión mediante contraste independiente como requisito de este MVP.
- La coordenada devuelta por `info.coordinate` se tratará como resultado del servicio. Su componente Z se mostrará, si está disponible, como valor Z devuelto por PNOA, sin etiquetarla como altitud, cota ortométrica ni altura.
- No se derivarán mediciones que requieran interpretar Z como magnitud métrica vertical, muestrear sistemáticamente la malla o reconstruir su topología.
- No se añadirán servicios, backend, base de datos, dependencias ni motores 3D.

## Capacidades incluidas y excluidas

| Operación | Estado MVP | Criterio |
|---|---|---|
| Consulta de coordenada de intersección | `available` | Picking real demostrado; mostrar longitud, latitud y el valor Z bruto cuando el callback lo proporcione. |
| Distancia horizontal entre puntos | `available` en la herramienta 2D existente | Se calcula sobre coordenadas geográficas/proyección local; no se presenta como medición 3D ni como capacidad del servicio. |
| Distancia espacial 3D | `unavailable` | Requeriría unidades y referencia vertical compatibles para combinar XY y Z. |
| Diferencia de Z / desnivel | `unavailable` como magnitud métrica | No interpretar ni etiquetar Z como cota. |
| Perfil longitudinal sobre la malla | `unavailable` | No hay un contrato de muestreo continuo de superficie acreditado por el picking puntual. |
| Superficie 3D de polígonos | `unavailable` | Requeriría acceso y procesamiento reproducible de triángulos/topología. |
| Pendiente | `unavailable` | Requeriría muestreo geométrico y referencia métrica vertical. |
| Altura de edificio, cubierta o volumen | `unavailable` | Las teselas no son entidades semánticas de edificios; respetar ADR 0003. |

Los estados describen el alcance funcional del MVP, no una certificación de precisión. No se mostrarán como herramientas activas las operaciones no disponibles.

## Interfaz y comportamiento

- La consulta de coordenadas se activa exclusivamente en la vista 3D y utiliza la intersección real de `Tile3DLayer`.
- La acción «Consultar» forma parte de la botonera horizontal del visor (`visor-toolbar`) y abre el panel contextual de consulta; usa `aria-expanded` y `aria-controls`. El panel no se abre automáticamente al obtener un resultado.
- Mostrar longitud y latitud en grados decimales y, si existe, el valor Z bruto con la etiqueta «Z devuelta por PNOA 3D»; no asignarle unidad ni datum.
- Si no hay intersección o no se devuelve una coordenada válida, no crear resultados por defecto.
- Ofrecer lectura, copia y presentación accesible del resultado.
- No duplicar las herramientas planimétricas 2D. La distancia horizontal, longitud, perímetro y área siguen siendo responsabilidad de la vista 2D y de su implementación existente.
- Cancelar y limpiar el estado de consulta al cambiar de vista.
- Mantener controles táctiles, teclado, foco visible y alternativa textual al mapa.

## Arquitectura y restricciones

- Respetar ADR 0002: MapLibre GL JS + deck.gl.
- Respetar ADR 0003: PNOA 3D como contexto geométrico visual, no como entidad semántica; no sustituye al LOD1 analítico.
- Mantener arquitectura estática y carga 3D bajo demanda.
- Reutilizar el modelo contextual de herramientas de `visor-mediciones-2d`; no modificar ni degradar sus cálculos.
- No añadir dependencias ni nuevos servicios.
- No serializar ni conservar objetos voluminosos internos de `Tile3DLayer`; extraer solo la coordenada y el mínimo contexto necesario.

## Criterios de aceptación

- [ ] La consulta de coordenadas aparece solo en vista 3D y usa el picking de la geometría PNOA.
- [ ] Se muestran longitud/latitud y el valor Z bruto, si el servicio lo devuelve, sin atribuir unidad o datum vertical.
- [ ] La ausencia de intersección y los errores no producen coordenadas ficticias.
- [ ] Las capacidades que requieren interpretación métrica de Z, muestreo de malla o topología permanecen deshabilitadas.
- [ ] La interfaz permite leer y copiar el resultado y funciona en móvil, teclado y lector de pantalla.
- [ ] El cambio de vista cancela y limpia la consulta 3D.
- [ ] Las herramientas y cálculos 2D existentes no cambian.
- [ ] Tests focalizados, `npm run check`, `npm run build` y `./init.sh` pasan.
- [ ] Se documenta una comprobación manual funcional del flujo de consulta; no se exige una investigación altimétrica externa.

## Evidencia conocida

- Chromium headless, GitHub Actions run [#47866009743](https://github.com/sigdeletras/qurtuba-geohub/actions/runs/47866009743): tileset PNOA HTTP 200, 3D Tiles 1.1 y cinco callbacks de picking con `picked: true`.
- `info.coordinate` devolvió tuplas con forma [longitud, latitud, Z], por ejemplo `[-4.7787594493, 37.8866441240, 127.374683]`.
- El objeto seleccionado aparece como tipo interno `MN`; no se interpreta como edificio ni entidad semántica.
- La evidencia demuestra que puede consultarse una intersección en la malla. No demuestra precisión topográfica ni el significado métrico de Z.

## Fuera del MVP

Quedan expresamente fuera la descarga/decodificación de coberturas WCS, la comparación con MDT/MDS, la determinación independiente de datum vertical o precisión, la reconstrucción de malla, los perfiles, las superficies 3D y los cálculos de pendiente. Podrán plantearse como evolución independiente con nueva aprobación de alcance.
