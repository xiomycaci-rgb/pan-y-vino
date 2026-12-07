# Pan y Vino · Peruvian wine bar · Tallinn

Web estática (sin build). Sube TODO el contenido de esta carpeta a GitHub y conecta el repo con Vercel.

- `index.html` · estructura
- `css/style.css` · estilos y colores (variables al principio)
- `js/main.js` · intro del brindis, Hero y La Historia (bloque CONFIG al principio para los tiempos de la intro)
- `js/reserve.js` · panel lateral de reservas (bloque CONFIG al principio: días abiertos, horas, ambientes, dirección)
- `css/reserve.css` · estilos del panel y del pase de reserva
- `js/menu.js` · La Carta: pinta el menú desde `data/menu.json` y anima la copa
- `data/menu.json` · TODA la carta (platos, precios, maridajes, paella)
- `data/menu.csv` · la misma carta para editar en hoja de cálculo
- `tools/menu_sync.py` · pasa los cambios del CSV al JSON (y al revés)
- `js/vendor/` · GSAP (incluido, no necesita internet)
- `img/` · fotos en WebP, logo y `textil.svg` (patrón andino de la franja)

## Sección 1 · Entrada y Hero: el brindis y el salón
Ya no hay escena de scroll ni arco con la puerta (la puerta con el arco de flores vive ahora en La Historia / El lugar).
- **Intro Pan y Vino (2,9 s)**: overlay `#intro` en `index.html` + bloque "INTRO" de `js/main.js` (tiempos en `CONFIG`). Pan que se parte + vapor (0–1,2 s), hilo de vino que llena la copa (0,6–2,0 s), fundido a 2,1 s y telón en dos hojas 2,3–2,9 s con `cubic-bezier(0.76, 0, 0.24, 1)`. Colores en `--intro-*` de `css/style.css` (#0E1B2A telón, #F5EFE6 trazo, #9E2A2B vino).
- **La onda**: tres círculos con `clip-path` (rojo vino, línea dorada fina, azul noche) más el círculo del Hero, con retrasos de 0 / 80 / 160 / 240 ms (`retrasos` en `CONFIG`). Sin filtros SVG.
- **El Hero ya está cargado debajo** (H1, frase y botones en el HTML, sin `display:none`); la onda solo lo descubre.
- **Skip** abajo a la derecha, desaparece cuando se abre el telón. Visita repetida en la misma sesión: se salta la intro (`sessionStorage`). Con `prefers-reduced-motion`: sin animación, el Hero entra con un fundido de 0,3 s. El scroll solo está bloqueado mientras dura la intro.
- Si la foto del salón no ha cargado a los 2,5 s, la onda ocurre igual y la foto entra con un fundido.
- **Header**: aparece al terminar la intro (con Reserve). El logo pequeño aparece cuando el logo grande del Hero sale de pantalla.
- H1: logo + "Peruvian wine bar in Tallinn". Frase de apoyo (placeholder a validar con el dueño): clase `.support`.
- Fondo: salón con velo azul noche 45 %, Ken Burns 1,05 → 1,12 en 30 s (`@keyframes kenburns`), halos de luz de vela con CSS (`.halo`, posición en `data-x` / `data-y` / `data-s`).
- Cursor de vela (solo escritorio con mouse): bloque "CURSOR DE VELA" en `main.js` (`LERP = 0.12`, `RADIO`). En móvil queda el parpadeo ambiente y la foto se centra en las velas.
- Indicador de scroll: gota de vino que cae por una línea fina.

## Sección 2 · La Historia / El lugar (`#story`)
- Momento 1: SVG propio dibujado a partir de la carta (pan + botella y copa). Se dibuja con `stroke-dashoffset` y la sección se fija mientras dura. Si el cliente tiene los vectores originales, sustituir el `<svg class="m1-art">`.
- Momento 2: mosaico con parallax (`data-travel` en cada `<figure>` = recorrido en px). El patio pasa de atardecer a noche con variables CSS (`--b`, `--dusk`, `--night`, `--lights`) movidas por el scroll.
- Momento 3: solo una línea sobre eventos y noches de vino (a confirmar). La versión completa con foto está comentada en `index.html` (`m3-full`), para activarla cuando haya nombre, origen en Perú y motivo.
- Franja de textil andino de 24 px: se teje una sola vez de izquierda a derecha.
- Con `prefers-reduced-motion` todo aparece ya en su estado final.

## Pendiente de validar con el cliente (Hero e Historia)
Frase de apoyo del Hero · textos de los momentos 1 y 3 · datos y foto del dueño · pies de foto (en inglés: Hall / Courtyard).

## Sección 3 · La Carta & Maridajes (`#menu`)
Tarjeta petróleo `#0B2229` con textos crema `#F5EFE6` / `#D8CFC0`; acentos vino `#9E2A2B` y dorado `#E4B04A`. Los colores son variables (`--papel`, `--crema`, `--crema2`, `--vino`, `--oro`) al principio del bloque "SECCIÓN 3" de `css/style.css`.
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


## v7 · Historia, galería y Hero
- **Texto bajo la ilustración**: párrafo "Tucked inside Tallinn's Old Town at Pikk 34…" (`.m1-text__body` en index.html).
- **Galería**: HALL arriba a la izquierda y COURTYARD más abajo a la derecha, sin marco ni rotación (`border-radius: 14px`, sombra profunda). La frase va en su propio bloque bajo el HALL, sin tocar ninguna foto. Entrada con subida suave + opacidad (`construirHistoria()`); parallax con `data-travel` (HALL 30 · COURTYARD 90).
- **Botones del Hero**: "See the menu" + "Reserve" (`data-reserve`). CTA "Reserve a table" al final de Our story.
- **Luz del cursor**: ahora ágil (`LERP = 0.4`), más pequeña, y se ve el cursor normal. Para quitarla: `CURSOR_VELA = false` en js/main.js.

## v8 · Asistente "Ask Pan y Vino"
- `css/chat.css` + `js/chat.js` (enlazados en index.html). Píldora abajo a la derecha (z-index 60, por debajo del drawer z 200; oculta durante la intro y con el drawer abierto).
- Respuestas, chips y palabras clave se editan arriba en `js/chat.js` (objeto `R`, `CHIPS`, función `detect`). "Escribiendo…" = `TYPING_MS` (600 ms).
- Abre el drawer reutilizando `data-reserve` de reserve.js, sin tocar ese archivo.

## v9 · Cerebro del chatbot
- Bilingüe EN/ES (detección por palabras): saludos, maridaje (botón "Explore the Menu ↓" → #menu), horarios, catas, reservas y respaldo elegante (botón "Reserve a table →"). Textos en el objeto `R` de js/chat.js. Chips en una sola fila con scroll horizontal suave.

## v10 · Chatbot: chips 2×2 y botones
- Chips en 2 filas (2+2). "Book a table now" y las palabras book/reserve/mesa/reservar cierran el chat y abren el drawer. Botón rojo "Reserve a table →" en catas, saludos y respaldo; "Explore the Menu ↓" (scroll suave a #menu) en menú/maridaje.

## v11 · Correcciones visuales
- Hero: velo `rgba(9, 23, 28, .62)` + sombra radial suave tras el bloque central.
- Galería sin marco blanco ni rotación; `Patio` → `Courtyard`.
- Menú: tarjeta petróleo con texto crema; eliminada la etiqueta que duplicaba `FROM THE GRILL`; corregida una llave `}` suelta que anulaba los estilos de `.carta`.

## v12 · Menú editorial
- `#menu`: fondo `var(--noche)` = `#0E1F2F` (idéntico a Story y body) y tarjeta marfil `#F7F3EB` con texto `#13262E`; precios y detalles en vino `#9E2A2B`.
- Copa `sticky` (`top: 120px` en escritorio) cuyo nivel de vino va ligado al scroll: vacía en TAPAS & SNACKS, llena al llegar a DESSERTS, y se vacía al subir (`menu.js`, ScrollTrigger con `scrub`). Ojo: no poner `overflow: hidden` en los ancestros de la copa (rompe el sticky; se usa `overflow: clip`).

## v18 · Intro "La manta andina" cinematográfica (3,8 s)
- 0,0 s: fondo petróleo #0E4D5C (también en el `<html>` antes de cargar el CSS; sin fotograma marrón/blanco).
- 0,0–2,2 s: telar pausado; cada franja tarda 0,7 s en cruzar (sentido alterno) y la cascada avanza desde los bordes superior e inferior hacia el centro. 1,0–2,2 s: emerge el cuadro central (#0E4D5C, filo #E8B84B) y se dibuja la firma.
- 2,2–2,8 s: pausa de respiro (todo quieto).
- 2,8–3,8 s: las dos mitades de la manta (el cuadro central se parte con ellas, sin fundidos) se deslizan 1,0 s con cubic-bezier(0.76,0,0.24,1) mientras la firma queda fija sobre el salón. Subtítulo, frase y botones emergen desde 3,1 s. Skip se oculta a los 2,8 s.
- El seguro CSS (por si falla el JS) pasó a 6,5 s. Tiempos en `CONFIG`, franjas en `MANTA` (js/main.js).
