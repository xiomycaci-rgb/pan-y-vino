# Pan y Vino · Peruvian wine bar · Tallinn

Web estática (sin build). Sube TODO el contenido de esta carpeta a GitHub y conecta el repo con Vercel.

- `index.html` · estructura
- `css/style.css` · estilos y colores (variables al principio)
- `js/main.js` · animaciones del Hero y La Historia (bloque CONFIG al principio para tiempos, zoom y bombillas)
- `js/reserve.js` · panel lateral de reservas (bloque CONFIG al principio: días abiertos, horas, ambientes, dirección)
- `css/reserve.css` · estilos del panel y del pase de reserva
- `js/menu.js` · La Carta: pinta el menú desde `data/menu.json` y anima la copa
- `data/menu.json` · TODA la carta (platos, precios, maridajes, paella)
- `data/menu.csv` · la misma carta para editar en hoja de cálculo
- `tools/menu_sync.py` · pasa los cambios del CSV al JSON (y al revés)
- `js/vendor/` · GSAP (incluido, no necesita internet)
- `img/` · fotos en WebP, logo y `textil.svg` (patrón andino de la franja)

## Sección 1 · Hero
Es el estado final de la escena de entrada (el arco que se abre).
- H1: logo + "Peruvian wine bar in Tallinn" (texto visible y para SEO).
- Frase de apoyo (placeholder a validar con el dueño): clase `.support` en `index.html`.
- Fondo: salón con velo azul noche 45 %, Ken Burns 1,05 → 1,12 en 30 s (`@keyframes kenburns`), halos de luz de vela con CSS (`.halo`, posición en `data-x` / `data-y` / `data-s`).
- Cursor de vela (solo escritorio con mouse): bloque "CURSOR DE VELA" en `main.js` (`LERP = 0.12`, `RADIO`). En móvil se desactiva y queda el parpadeo ambiente; la foto se centra en las velas.
- Indicador de scroll: gota de vino que cae por una línea fina.

## Sección 2 · La Historia / El lugar (`#story`)
- Momento 1: SVG propio dibujado a partir de la carta (pan + botella y copa). Se dibuja con `stroke-dashoffset` y la sección se fija mientras dura. Si el cliente tiene los vectores originales, sustituir el `<svg class="m1-art">`.
- Momento 2: mosaico con parallax (`data-travel` en cada `<figure>` = recorrido en px). El patio pasa de atardecer a noche con variables CSS (`--b`, `--dusk`, `--night`, `--lights`) movidas por el scroll.
- Momento 3: solo una línea sobre eventos y noches de vino (a confirmar). La versión completa con foto está comentada en `index.html` (`m3-full`), para activarla cuando haya nombre, origen en Perú y motivo.
- Franja de textil andino de 24 px: se teje una sola vez de izquierda a derecha.
- Con `prefers-reduced-motion` todo aparece ya en su estado final.

## Pendiente de validar con el cliente (Hero e Historia)
Frase de apoyo del Hero · textos de los momentos 1 y 3 · datos y foto del dueño · pies de foto (ahora en inglés: Hall / Patio / Entrance).

## Sección 3 · La Carta & Maridajes (`#menu`)
Papel crema (#F6EBD7) con franjas mostaza. Para el papel mostaza completo de la carta impresa, cambiar `--papel` y `--franja` al principio del bloque "SECCIÓN 3" de `css/style.css`.
- Escritorio: copa fija a la izquierda y categorías a la derecha. El nivel de vino sube con el scroll (`clip-path`). En móvil la copa queda pequeña y fija arriba.
- Cada categoría entra con fundido y su filete rojo se dibuja de izquierda a derecha.
- Maridajes: cada plato con punto de color (blanco, tinto, rosado, espumoso, dulce). Al tocarlo, o al pasar el mouse en escritorio, se despliega la nota. **Hasta tener la carta de vinos** se usa la línea general de cada categoría (ceviche y ensaladas con blancos, parrilla con tintos, postres con dulces o espumosos); tapas y sandwiches no llevan punto. No hay etiquetas inventadas.
- Paella: tarjeta con vapor en bucle y botón "Pre-order paella" que abre el WhatsApp del local con un mensaje prellenado (tipo y número de personas).

### Cómo se editan los precios y platos (sin tocar el código)
Opción A, hoja de cálculo:
1. Abrir `data/menu.csv` en Excel, Numbers o Google Sheets y cambiar precios, platos o notas. El orden de las filas es el orden en la web.
2. Guardarlo como CSV (UTF-8) y ejecutar `python3 tools/menu_sync.py to-json` (necesita Python 3, sin instalar nada más).
3. Subir `data/menu.json` y `data/menu.csv` a GitHub.

Opción B: editar `data/menu.json` directamente.

Cuando llegue la carta de vinos: en el CSV rellenar `pairing_wine` (nombre del vino), `serve` (`glass` o `bottle`) y `note` en cada plato. Con `wine` se cambia el color del punto de un plato (`none` = sin punto). La moneda se pone en `"currency"` de `menu.json`.

### Ojo al probar en local
La carta se carga con `fetch`, así que no funciona abriendo `index.html` con doble clic. En local usar `python3 -m http.server` dentro de la carpeta y abrir http://localhost:8000. En Vercel o GitHub Pages funciona sin hacer nada.

## Pendiente de confirmar con el cliente
Moneda (€) · precio del Grilled Entrecote (26.00, corregido a mano en la carta) · textos generales de maridaje por categoría · carta de vinos.

## Reservas (panel lateral, demo)
- El botón `Reserve` del header y del menú móvil (los que llevan `data-reserve`) abren un panel de 4 pasos: personas · fecha · hora y ambiente · nombre y teléfono. Al confirmar se muestra un pase de reserva.
- Para que otro botón abra el panel, añade el atributo `data-reserve` a ese enlace o botón.
- Días abiertos: martes a sábado (`openDays` en `js/reserve.js`). Domingos, lunes y fechas pasadas salen deshabilitados; las horas ya pasadas de hoy también (hora de Tallinn).
- Es una **demo**: no envía nada. Para conectarlo (TableOnline, DinnerBooking o WhatsApp), la función `submit()` de `js/reserve.js` es el punto donde ya están todos los datos (`state`).
- Sin JavaScript, el botón Reserve sigue abriendo el WhatsApp del local.
- El botón "Pre-order paella" de La Carta no cambia: sigue abriendo WhatsApp.
