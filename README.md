# Barro Comedor — Sitio web

Sitio estático (HTML/CSS/JS, sin build) para Barro Comedor, Caseros.

## Estructura

- `index.html` — página principal: hero con fotos rotando, secciones del lugar y la comida, frase, dirección con mapa de Google Maps, footer con redes.
- `menu.html` — menú conectado al Google Sheets publicado (hojas **Opciones** y **Menú**).
- `assets/Lugar/` — fotos del lugar (verticales): `lugar-1.jpg`, `lugar-2.jpg`, `lugar-3.jpg`.
- `assets/Comida/` — fotos de la comida (verticales): `comida-1.jpg`, `comida-2.jpg`, …
  El sitio detecta automáticamente cuántas fotos hay (numeradas desde 1, sin huecos) y las va rotando con crossfade. Para agregar o reemplazar fotos, basta con subir archivos con esos nombres. Las fotos actuales son de muestra: reemplazarlas por las fotos reales del restaurante.

## Cómo funciona el menú

- Se lee el CSV publicado del Google Sheets (hoja *Opciones*: `Nombre, Descripción, Categoría, Precio`; hoja *Menú*: `Tipo de Menú, Nombre`).
- Los nombres y las categorías se comparan sin distinguir mayúsculas, y se muestran con la primera letra en mayúscula.
- El menú **Normal** muestra todo lo que no está reservado al Ejecutivo o Corporativo.
- Menús **Ejecutivo / Corporativo**: muestran el precio fijo ($26.000, constante `PRECIO_FIJO` en `js/menu.js`), lo que incluyen, y solo las opciones de esa hoja, sin precios individuales.

### Modos por URL (para los QR de las mesas)

- `menu.html` o `menu.html?menu=auto` — automático: de lunes a viernes de 12 a 16 hs ofrece elegir entre Ejecutivo y Corporativo; en cualquier otro momento muestra el Normal.
- `menu.html?menu=normal` | `?menu=ejecutivo` | `?menu=corporativo` — fuerza un menú.
- `menu.html?pedido=1` — entra directo al modo pedido (menú Normal con carrito). Los pedidos están habilitados de 20 a 23 hs; el parámetro `pedido=1` también permite probarlo fuera de horario.

## Pedidos

El carrito solo aparece en el menú Normal dentro del horario de pedidos (20–23 hs). Al finalizar, se pide nombre, dirección y una aclaración opcional, y se abre WhatsApp (011 7735-2940) con el mensaje armado — sin precios, solo los productos y los datos. El total lo ve el cliente mientras arma el pedido.

## Publicación

Es un sitio 100% estático: se puede publicar tal cual (GitHub Pages, Netlify, cualquier hosting) o desde la plataforma Kimi con el botón *Publicar*.
