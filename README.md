# Portafolio & Co. · Comercialización y servicio al cliente

Portafolio virtual de evidencias presentado como una **tienda en línea**. Cada ADA es un producto; al agregarla al carrito te llevas su aprendizaje y, al finalizar la compra, se genera un ticket.

## Qué hay en cada pestaña

- **Inicio:** tabla de contenido por unidades, carrusel del curso, banners laterales y actividades destacadas.
- **Portada:** credencial del autor con los datos del proyecto, del curso y un código de barras decorativo.
- **Resumen:** una cuartilla sobre el propósito del portafolio y los logros, con indicadores calculados.
- **ADAs:** la tienda. Filtra por unidad, busca, abre el detalle, agrega actividades al carrito y descarga el PDF original. Cada tarjeta muestra la primera diapositiva de su ADA.
- **Conclusión:** una cuartilla de cierre y las referencias en APA.

## Cómo editar el contenido

Todo el contenido vive en **`js/data.js`**. No necesitas tocar el HTML ni el JavaScript de la interfaz.

1. Abre `js/data.js` con cualquier editor de texto.
2. Reemplaza cada texto que empiece con `[COMPLETAR: ...]`. En la página esos textos se ven con **fondo amarillo**.
3. Cada ADA tiene cuatro apartados: `consistio`, `dificultades`, `aprendizaje` y `conclusion`. Escribe el texto entre las comillas o los acentos graves de cada campo.
4. Para cambiar la imagen de una ADA, guarda la primera diapositiva en `assets/img/adas/` y actualiza su ruta:

   ```js
   preview: "assets/img/adas/ada4.jpg"
   ```

5. Para cambiar el PDF descargable, guarda el archivo en `assets/adas/` y actualiza su ruta:

   ```js
   pdf: "assets/adas/ada4.pdf"
   ```

   El botón **Descargar PDF** aparece en la tarjeta y en el detalle de cada actividad.
6. El campo `marca` de `portada` es el nombre corto del logotipo. Cámbialo si quieres que diga otra cosa en el encabezado y el pie.
7. Para usar el escudo oficial de la UADY, reemplaza el archivo `assets/img/escudo-uady.svg` por tu imagen (conserva el mismo nombre).
8. Ajusta la agrupación de `unidades` al temario real del curso si es necesario.
9. Verifica que haya **mínimo 5 referencias** en formato APA.

> Nota: la numeración oficial salta de la ADA 5 a la 7. Confirma con tu profesor si falta la ADA 6.

## Cómo verlo en tu computadora

Haz **doble clic en `index.html`**. No necesitas servidor, npm ni compilación. La página funciona con `file://`.

Si tu navegador bloquea algo, abre una terminal en esta carpeta y ejecuta:

```bash
python -m http.server 8080
```

Luego visita `http://localhost:8080`.

## Cómo publicarlo en GitHub Pages

1. Crea un repositorio en GitHub.
2. Sube **todo el contenido de esta carpeta** (no la carpeta contenedora).
3. Entra a **Settings → Pages**.
4. En *Build and deployment*, elige **Deploy from a branch**, rama **`main`** y carpeta **`/ (root)`**.
5. Guarda y espera unos minutos. Tu sitio estará en:

   `https://TU-USUARIO.github.io/NOMBRE-DEL-REPOSITORIO/`

El archivo `.nojekyll` ya está incluido para evitar el procesamiento de Jekyll.

## Cómo publicarlo en Netlify

1. Entra a <https://app.netlify.com/drop>.
2. Arrastra esta carpeta completa a la zona de carga.
3. Netlify te dará una URL pública al instante. No necesitas cuenta de Git.

## Cómo generar la versión de un solo archivo

La versión de un solo archivo sirve para entregar por correo o subir a un aula virtual que solo acepta un archivo.

```bash
python build/build_single.py
```

Se genera **`dist/portafolio-single.html`** con el CSS, el JavaScript, el favicon y las imágenes incrustados. Los PDF de las ADAs **no** se incrustan porque pesarían más de 100 MB: se enlazan a `../assets/adas/`, así que conserva la carpeta `dist/` dentro del proyecto para que las descargas funcionen. Si necesitas entregar también los PDF, comparte la carpeta completa.

## Lista de verificación antes de entregar

- [ ] Las 5 pestañas funcionan: Inicio, Portada, Resumen, ADAs y Conclusión.
- [ ] Las 10 actividades están como productos: 1, 2, 3, 4, 5, 7, 8, 9, Participación y 10.
- [ ] Cada ADA tiene descripción, dificultades, aprendizaje y conclusión.
- [ ] Cada tarjeta muestra la primera diapositiva de su ADA.
- [ ] Cada ADA permite descargar su PDF desde la tarjeta y desde el detalle.
- [ ] El carrito muestra el aprendizaje obtenido y permite abrir los otros apartados.
- [ ] “Finalizar compra” genera el ticket.
- [ ] La portada tiene nombre, matrícula, profesor, curso, módulo, actividad, fecha y título.
- [ ] El resumen y la conclusión tienen una cuartilla cada uno.
- [ ] Hay mínimo 5 referencias en APA.
- [ ] Se ve bien en celular (desde 360 px) y en computadora, en modo claro y oscuro.
- [ ] No hay `alert`, `confirm`, `prompt`, imágenes remotas ni errores en consola.
- [ ] Ya reemplazaste todos los campos marcados en amarillo.
- [ ] Ejecutaste `python build/build_single.py` y existe `dist/portafolio-single.html`.
