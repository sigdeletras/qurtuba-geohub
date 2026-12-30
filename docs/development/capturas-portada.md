# Capturas de las aplicaciones en la portada

Las tarjetas de «Cada aplicación, para una tarea» (capítulo 04 de la portada) muestran una captura real de cada aplicación disponible. Este procedimiento las regenera. Especificación: [portada-capturas-aplicaciones.md](../specs/portada-capturas-aplicaciones.md).

## Cuándo regenerarlas

- Una PR cambia de forma visible la vista capturada (barra de herramientas, leyenda, paneles, estilos del mapa).
- Se publica una aplicación nueva (pasa a `disponible` en `src/viewer-apps.ts`).
- Cambia la edición de la malla PNOA 3D o de la ortofoto.

Ningún test ni la CI detectan que la interfaz ha cambiado: la fecha visible en el pie de cada captura es la señal para el lector, y esta lista es la del mantenedor. Las capturas no se regeneran en CI, en el build ni en `init.sh`.

## Requisitos

- Node.js 24 o posterior (el script carga `src/app-capturas.ts` directamente y usa el `WebSocket` nativo).
- Chrome o Edge instalado. El script busca en las rutas habituales; si no lo encuentra, indica su ruta en `BROWSER_BIN`.
- Acceso a internet: la ortofoto y la malla son servicios externos del IGN. Solo hacen falta para generar las capturas; la portada sirve ficheros propios.
- Sin paquetes adicionales.

## Pasos

1. Compila y sirve la aplicación en local:

   ```
   npm run build
   npm run preview
   ```

   `npm run preview` sirve en `http://localhost:4173`. Si usas otro puerto, pásalo con `--base`.

2. En otra terminal, genera las capturas:

   ```
   node scripts/capturas-portada.mjs
   node scripts/capturas-portada.mjs --base http://localhost:4180
   ```

   El script abre cada ruta de `CAPTURAS` a 1280 × 800 px (escala 1), espera a que la red quede en reposo (6 s sin peticiones, entre 12 y 90 s; ignora las URL `blob:`), despliega la atribución del mapa, captura, reduce en un canvas del navegador y codifica en WebP con calidad 0,70. Escribe seis ficheros en `public/media/aplicaciones/` (`<id>-960.webp` y `<id>-480.webp`) y muestra su peso.

   Termina con error y sin escribir nada si falla una petición, se agota la espera, aparece el aviso `#viewer-service-error` o una imagen supera su límite (150.000 bytes a 960 px, 45.000 a 480 px). El límite no se sube sin aprobación.

3. Detén `npm run preview`.

4. Revisa las seis imágenes a ojo (ábrelas o consúltalas en el navegador). Deben estar sin huecos blancos en el mapa o la ortofoto, sin avisos ni paneles inesperados, y coincidir con su texto alternativo. Si no es así, repite la captura o corrige la causa.

5. Actualiza `src/app-capturas.ts` si hace falta:
   - `fecha`: mes y año de la captura, como se muestra en el pie.
   - `alt`: que describa lo que se ve ahora.
   - `fuentes`: atribución en texto, solo de lo que aparece en la captura.
   - `ruta`: la vista que se captura.

6. Ejecuta `npm run check` y `npm run build`, y confirma las imágenes con los tests (`src/app-capturas.test.ts` comprueba formato, tamaño y peso).

7. En la PR, declara el peso de cada fichero, el total por tamaño, el navegador y su versión, y la fecha.

## Alternativa manual

Si el script no puede usarse: con la misma ventana de 1280 × 800 px y escala 1, abre cada ruta, espera a que carguen mapa y malla, despliega la atribución del mapa, captura la ventana, reduce a 960 × 600 y 480 × 300 px y exporta a WebP con calidad 0,70 (el formato lleva cabecera `VP8X`; los tests lo comprueban). Mantén los nombres y los límites de peso.

## Notas

- Si se cambia el mapa base a OpenStreetMap, el pie debe incluir `© OpenStreetMap contributors · ODbL 1.0`.
- El control de atribución también queda dentro de la imagen, pero reducido no es legible: la atribución válida es el `figcaption`.
