# Imágenes del portafolio

Aquí viven el escudo de la UADY y las primeras diapositivas de cada ADA.

## Cómo usarlas

1. Copia la imagen en `assets/img/adas/`. Ejemplo: `ada4.jpg`.
2. Abre `js/data.js` y busca la ADA correspondiente.
3. Escribe la ruta en el campo `preview`:

```js
preview: "assets/img/adas/ada4.jpg"
```

La imagen se muestra en la tarjeta de la actividad y en la vista de detalle.

## Recomendaciones

- Formatos: `.jpg`, `.png` o `.webp`.
- Tamaño sugerido: 1200 px de ancho y menos de 300 KB por imagen.
- Nombres sin espacios ni acentos: `ada2.jpg`, `participacion.jpg`.
- Los PDF originales se guardan en `assets/adas/` y se enlazan desde el campo `pdf` de cada ADA.

## Escudo de la UADY

El archivo `escudo-uady.svg` es un **marcador de posición**. Reemplázalo por el escudo oficial con el mismo nombre para que la portada lo muestre automáticamente.
