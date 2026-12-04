# Peruvian Terminal · Web

Comida peruana tradicional, chifa y street food en Ülemiste, Tallin.
Diseño y animación: Xiomy Cárdenas, Web Designer.

**Estado:** Secciones 1 (intro: la casita), 2 (cabecera), 3 (portada), 4 (la carta · puertas de embarque) 6 (Nuestra historia) y 7 (Boleto Terminal) terminadas.
Reseñas (en MODO DEMO), Visítanos (contacto y mapa ilustrado) y la sección 9 (pie de página y extras globales) también están hechas.

## Cómo está hecho

HTML, CSS y JavaScript puros. Sin framework, sin dependencias y sin paso de compilación en el servidor, así que se puede mover a cualquier alojamiento sin cambiar nada.

```
index.html          Redirige a /en/ o /es/ según el idioma del navegador
en/ es/             Páginas generadas (no se editan a mano, ver "Cambiar textos")
css/base.css        Paleta, fuentes, logo vectorial, reglas generales
css/header.css      Cabecera, insignia de estado, selector de idioma, menú móvil
css/hero.css        Portada, botones, mascota, bloques siguientes
css/scene.css       La intro: la casita (foto real), luces, cámara, puertas que se abren y zoom
css/visa.css        Portada: foto del pollo en sello postal / visa y matasellos con la mascota
css/mascot.css      Mascota acompañante (posición, 9 expresiones, saltito, parpadeo)
css/extras.css      Pie de página, progreso, separadores, revelado, pasaporte, sonido y huevo de Pascua
css/visit.css       Visítanos: ficha, horario con "HOY", botones y mapa SVG de Ülemiste
css/reviews.css     Sección de Reseñas (carrusel de boletos de embarque)
css/story.css       Sección 6 · Nuestra historia (3 modos: ordenador sticky, móvil con línea, lista estática)
css/boleto.css      Sección 7 · Boleto Terminal (boleto 560 × 220 con talón, animación de entrada, talón desprendible y botón flotante)
css/guide.css       Chaski (la mascota como asistente): medallón, globito y ventana de chat de 350 px, esquina inferior derecha
css/carta.css       La carta · puertas de embarque (pestañas, tablero, acordeón, giro de panel)
js/intro.js         La intro: encuadre, nieve, apertura de puertas, Saltar (botón y Esc), recordar la sesión
js/site.js          Estado abierto/cerrado (hora de Tallin), cabecera, menú, scroll de la portada
js/guide.js         Chaski: asistente virtual 100 % en el navegador (palabras clave, "escribiendo…" 0,6 s, botones a la carta / Visítanos / Boleto)
js/carta.js         La carta: pestañas accesibles, acordeón y giro split-flap
js/mascot.js        Mascota acompañante: expresión por sección / Andén, viaje desde el sello del Hero y carrera por la greca
js/extras.js        Extras globales (ver sección 9 abajo); define window.PT (sonido)
js/visit.js         Visítanos: día de hoy (hora de Tallin), entrada al 30 % y marcador del mapa
js/reviews.js       Reseñas: puntuación animada, carrusel (6 s / 0,6 s), pausa, teclado y scroll-snap en móvil
js/story.js         Sección 6: avión ligado al scroll, paradas, clímax, puntos laterales y teclado
js/boleto.js        Sección 7: entrada al 30 % de visibilidad, talón que se arranca, sonido (Web Audio) y botón flotante
assets/mascot.svg   La mascota de la carta, en vectorial
assets/img/         casita.jpg (fachada) y pollo.jpg (pollo a la brasa)
assets/fonts/       Big Shoulders Display y Outfit, alojadas aquí (nada de Google Fonts)
src/strings.json    Todos los textos por idioma
src/extras.json     Textos del pie, pasaporte, sonido y huevo (EN, ES)
src/visit.json      Textos de Visítanos (EN, ES; ET y RU solo título y subtítulo)
src/reviews.json    Reseñas REALES de Google, puntuación, enlaces y textos EN/ES/ET/RU (ver sección Reseñas)
src/story.json      Textos de la Sección 6 y de /story, en EN, ES, ET y RU
src/boleto.json     Textos del Boleto Terminal y de la barra de La Carta, en EN, ES, ET y RU
src/guide.json      Chaski: textos, respuestas, botones y palabras clave (solo español por ahora)
src/carta.json      Los 6 andenes y los 39 platos (nombre, precio, descripción breve y completa, en ES y EN)
tools/mascot-art.mjs  Dibuja la mascota con 9 expresiones a partir de assets/mascot.svg (se inserta inline)
tools/story-map.mjs Mapa mundi vectorial propio (contornos en lon/lat → SVG) y ruta Lima → Tallin
tools/qr.mjs        Generador de códigos QR (sin dependencias) para el boleto
tools/build.mjs     Genera las páginas desde una sola plantilla (Node, sin dependencias)
tools/lockup.json   Letras del logo convertidas a contornos (no hace falta tocarlo)
tools/extract-glyphs.py  Cómo se generó lockup.json (solo si se cambia la tipografía del logo)
vercel.json         Caché de fuentes y URLs limpias (solo lo usa Vercel)
```

## Verla en local

Las rutas empiezan por `/`, así que hay que servir la carpeta desde la raíz (abrir el archivo con doble clic no cargará las fuentes):

```bash
python3 -m http.server 3000
# o:  npx serve .
```

Abrir <http://localhost:3000/en/> o <http://localhost:3000/es/>.

La intro sale **una vez por sesión** (hasta cerrar la pestaña). Para verla otra vez, añadir `?intro` a la dirección, por ejemplo `/en/?intro`.

## Cambiar textos o el marcado

Los textos viven en `src/strings.json`; el marcado, en `tools/build.mjs`. Después de tocar cualquiera de los dos:

```bash
node tools/build.mjs
```

Eso reescribe `en/index.html` y `es/index.html`. Hay que subir el resultado al repositorio: Vercel no ejecuta nada.

## Subir a GitHub

```bash
cd peruvian-terminal
git init
git add .
git commit -m "Secciones 1-4: intro, cabecera, portada y panel de salidas"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/peruvian-terminal.git
git push -u origin main
```

(Crear antes el repositorio vacío en github.com, sin README ni .gitignore.)

## Publicar en Vercel

1. En vercel.com: **Add New → Project** e importar el repositorio.
2. **Framework Preset: Other**. Dejar vacíos *Build Command* y *Output Directory*.
3. **Deploy**. Cada `git push` a `main` publica solo.

## Cuando ella tenga su dominio

```bash
SITE_URL=https://sudominio.ee node tools/build.mjs
```

Con `SITE_URL` el generador añade el `canonical`, las etiquetas `hreflang` y `x-default`, la `url` del esquema Restaurant, crea `sitemap.xml` y `robots.txt` y **quita el `noindex`** de la vista previa. Sin `SITE_URL` las páginas salen con `noindex` y `robots.txt` bloquea todo, para que la vista previa de Vercel no compita con la web real en Google.

## Intro = la casita

La intro es la **foto real de la casita** (`assets/img/casita.jpg`), sin dibujar nada. Solo se anima la luz y la cámara, de forma sutil.

| Tiempo | Qué pasa |
|---|---|
| 0 – 0,5 s | Fundido a la casita, con nieve cayendo (canvas) |
| 0,3 – 1,2 s | El **cartel se enciende** (par de parpadeos y resplandor rojo suave) y las **bombillas** se encienden de izquierda a derecha |
| 0,4 – 2,0 s | La cámara arranca cerca del cartel (se lee grande) y **se aleja despacio** hasta ver la casita entera. El cartel nunca se corta, en ningún tamaño de pantalla |
| 2,0 – 4,0 s | Reposo vivo: bombillas titilando poco, deriva lenta de cámara y parallax mínimo con el ratón. A 3,3 s las puertas se **mecen** un poco |
| 4,0 s **o al hacer clic, tocar, rueda o tecla** (no antes de 2,1 s) | Las dos hojas de vidrio **se abren despacio** (1,4 s) hasta quedar como **rendijas a los lados** y la cámara **entra** por el hueco (2 s) |
| +1,1 s | La portada aparece **entre las rendijas** y empieza a animarse; la mascota se estampa poco después |
| +2,7 – 3,6 s | La casita (rendijas y marco) se desvanece y queda la portada |

- **Saltar** (arriba a la derecha) y **Esc**: van directo a la portada en 0,25 s.
- Sale **una vez por sesión**; `?intro` en la dirección la fuerza (`/en/?intro`).
- **Sin movimiento** (`prefers-reduced-motion`): no hay casita, se ve la portada directamente. **Sin JavaScript**: tampoco hay intro.
- Dónde tocar: `css/scene.css` (todos los movimientos y tiempos, arriba del todo y en los `@keyframes`), `js/intro.js` (encuadre, apertura y constantes al inicio: `OPEN_ALLOWED_MS`, `NUDGE_MS`, `AUTO_OPEN_MS`, `OPEN_TOTAL_MS`, `MAX_START_SCALE`, `PULL_BACK` (qué tan lejos se ve la casita en pantallas anchas: 1 = más cerca, 0.9 = más lejos)).
- **Móvil vertical:** la casita se ve entera (la foto se funde arriba y abajo con el cielo y la nieve) y la cámara también arranca cerca del cartel.
- **Piezas de la intro** (para que abrir las puertas sea ligero y se vea siempre): `assets/img/casita-marco.webp` (fachada con hueco transparente), `puerta-izq.jpg` y `puerta-der.jpg`. Se generan de `casita.jpg` con `python3 tools/make-casita.py` (también aplica un pequeño ajuste de color cálido). Si cambias la foto, vuelve a ejecutarlo.
- Las luces (cartel y bombillas) son realces **sobre la foto**; no hay nada dibujado. Posiciones de las bombillas: `BULBS` en `tools/build.mjs` (en % de la foto de 1177 × 825). Después de tocarlas: `node tools/build.mjs`.
- Coordenadas en la foto (en % de 1177 × 825): cartel x 36,5–61,1 · y 11,8–20,0; hueco de las puertas x 37,1–69,6 · y 37,6–84,8; división entre hojas x 53,4. **Si se cambia la foto hay que ajustarlas** en `css/scene.css` (cartel, interior, recortes de las puertas), `DOOR` y `SIGN` en `js/intro.js` y `BULBS`.
- Una foto de mayor resolución (≥ 2400 px de ancho) hará que el acercamiento inicial al cartel y el zoom a las puertas se vean más nítidos.

## La carta · Puertas de embarque (sección 4)

Sustituye al antiguo panel "Salidas de hoy" (ya no existe: ni `board.css`, ni `board.js`, ni `specials.json`). Va justo debajo de la portada, con `id="menu"`: los botones "Ver la carta" de la portada y "Carta" del menú superior llevan aquí.

- **Datos:** todo en `src/carta.json` (6 andenes y 39 platos, con texto en `es` y `en`). Cada plato tiene `code` (01…26, E1…E7, B1…B7), `name`, `price`, `brief` (1 línea), `full` (descripción completa), `badge` (vacío; si se escribe "Recomendado" o "Nuevo" aparece la etiqueta), `sides` (guarniciones, opcional) e `img`. Después de editar: `node tools/build.mjs` y subir el resultado.
- **Fotos:** se pone la foto en `assets/menu/<código en minúsculas>.jpg` o `.webp` (por ejemplo `assets/menu/02.jpg`, `assets/menu/b3.webp`) y se vuelve a generar; o se escribe la ruta en `img`. Sin foto, la fila desplegada muestra solo el texto, sin imagen rota. Ahora solo el plato 01 tiene foto, y es la del pollo de la portada, como ejemplo.
- **Pestañas:** en escritorio, fila centrada; en móvil, carrusel que se desliza con el dedo, sin barra visible. Flechas, Inicio y Fin cambian de andén con el teclado.
- **Acordeón:** cada fila se abre y se cierra en 300 ms sin ventanas; el + gira 45° y se vuelve × terracota. Se pueden tener varias abiertas; al cambiar de andén se cierran.
- **Animación:** al entrar la sección y al cambiar de andén, las filas giran (rotateX −90° → 0°, 0,5 s, 60 ms entre filas). Con `prefers-reduced-motion` no hay giro ni transiciones: el panel aparece completo al instante.
- **Sin JavaScript:** se ven los 6 andenes con todos los platos abiertos, en texto.
- **Barra al pie del tablero:** cada plato desplegado queda limpio (foto y descripción). Debajo del tablero, una única barra con dos botones: "Cómo llegar · Keevise 10" (terracota `#A62C18`, baja suavemente a `#visit`) y "🎟️ Boleto Terminal" (borde `#F3D878`, baja a `#boleto`). Textos en `src/boleto.json` (`footDirections`, `footPass`).
- **Enlaces:** `TICKET_URL` (destino del Boleto Terminal) y `MAPS_URL` (botón de Visítanos) al inicio de la sección 4 en `tools/build.mjs`.
- **Colores:** variables `--c-*` al inicio de `css/carta.css` (crema `#F3D878`, terracota `#A62C18`, fondo `#12100E`, etc.).

## Reseñas (What our passengers say) · después de Nuestra historia

**Ahora mismo la sección NO se publica**: `src/reviews.json` está vacío a propósito. Regla de publicación: hasta que haya **al menos 3 reseñas reales** copiadas literalmente de Google Maps, `node tools/build.mjs` no genera la sección ni carga su CSS/JS (y avisa por consola).

Para publicarla, rellena `src/reviews.json` y ejecuta `node tools/build.mjs`:
- `rating` (p. ej. `4.9`) y `count` (nº de reseñas en Google): se ven en la puntuación animada. Si faltan, se oculta el bloque de puntuación (no se inventa).
- `mapsUrl`: perfil de Google Maps (botón "Leer todas las reseñas en Google"). Si está vacío usa el enlace de Maps que ya tiene la web.
- `reviewUrl`: enlace oficial de reseñas de tu Google Business Profile (botón "Déjanos tu reseña"). Si está vacío, ese botón no se muestra.
- `reviews`: entre 6 y 8 reseñas `{ "name": "…", "month": "2026-04", "lang": "es", "stars": 5, "text": "texto literal" }`. El texto va en su idioma original y, si pasa de 220 caracteres, se trunca con "…" (nada se reescribe).

Se renderizan como `<figure><blockquote lang="…"><p>…</p></blockquote><figcaption><cite>…</cite> · <time>…</time></figcaption></figure>`. **No hay JSON-LD ni Schema.org** de Review/AggregateRating (directrices de Google).

Comportamiento (`css/reviews.css`, `js/reviews.js`): 3 tarjetas de 320 × 200 en ordenador (2 en tablet, 1 centrada con scroll-snap en móvil, sin avance automático); entrada al 30 % de la sección (título 0–0,5 s, puntuación y estrellas 0,2–1,0 s, tarjetas 0,3–1,0 s con 0,12 s de escalón); cada 6 s avanza una tarjeta en 0,6 s; se detiene con cursor, foco de teclado o flecha y no se reanuda hasta salir de la sección; flechas ← → con el carrusel enfocado; con `prefers-reduced-motion` no hay entrada ni avance automático y la puntuación aparece con su valor final.

## Mascota acompañante

Decoración fija (`aria-hidden="true"`, sin texto ni globos) que recorre Hero → La Carta → Boleto Terminal → Nuestra historia → Reseñas → Visítanos → Footer. Dibujo en `tools/mascot-art.mjs` (a partir de `assets/mascot.svg`: mismo borde de pegatina, tocado y proporciones, con crema `#F3D878` y terracota `#A62C18`; ojos y boca se redibujan por expresión), estilos en `css/mascot.css`, comportamiento en `js/mascot.js`.

- **Posición:** ordenador, esquina inferior derecha (110 px, a 28 px de los bordes) y sube sobre el botón flotante Terminal Pass cuando aparece (y sobre "Volver arriba" en el pie); el Pasaporte 0/4 sigue libre abajo a la izquierda. Móvil, esquina superior derecha bajo la cabecera (68 px).
- **Una expresión por sección** (fundido de 0,25 s + saltito de 8 px; el primer gesto no salta): Hero neutra · Boleto encantada · Reseñas feliz · Visítanos y pie enamorada. En La Carta cambia **solo al pulsar cada pestaña / Andén** (Pollo: hambrienta · Tradición: feliz · Chaufa: sorprendida · Street food: guiño · Extras: saboreando · Bebidas: brindis con la cabeza inclinada 6° y una chispa crema); no cambia en hover, al pasar por las filas ni al abrir platos.
- **Parpadeo** cada 4 s (solo las expresiones con ojos abiertos).
- **Hero:** arranca estampada en el sello del pollo y, al hacer scroll, viaja a su posición guía.
- **Nuestra historia:** se oculta como guía mientras la sección está en pantalla (ahí acompaña al avión) y vuelve al salir.
- **Boleto:** al arrancar el talón da un salto alegre de 10 px (evento `pt:tear`, lanzado por `js/boleto.js`).
- **Pie:** "Volver arriba" lanza el evento `pt:top` y la mascota cruza la banda de greca de izquierda a derecha en 1,2 s mientras sube la página. Sustituye a la mascota que antes había solo en el pie.
- **prefers-reduced-motion:** fija, sin saltos, parpadeo ni viaje desde el sello; cambia de gesto al instante.
- Para cambiar qué gesto va en cada sitio: tabla `CARTA` y `BY_SECTION` al inicio de `js/mascot.js`; para retocar un gesto: `EXPRESSIONS` en `tools/mascot-art.mjs` y `node tools/build.mjs`.

## Sección 6 · Nuestra historia (después del Boleto Terminal)

`id="story"` (el enlace "Nuestra historia" de la cabecera baja aquí). Marcado en `storySection` de `tools/build.mjs`, textos en `src/story.json`, mapa en `tools/story-map.mjs`, estilos en `css/story.css` y comportamiento en `js/story.js`.

- **Ordenador (≥ 768 px):** 500 vh con escenario fijo. Mapa mundi vectorial `#2A140F` sobre `#12100E`, centrado en el Atlántico, con Perú y Estonia en dorado `#F3D878`. Ruta punteada (10/8 px, 3 px) que se dibuja en 0,4 s; un avión crema de 48 px la recorre ligado al scroll y detrás deja una línea sólida terracota de 4 px. Paradas a 0, 25, 50, 75 y 100 % (marcador de 24 px con rebote y anillo, tarjeta que sube 40 px; la anterior baja a 92 % y 40 % de opacidad). Clímax de 90 a 100 %: la mascota salta al marcador final (0,7 s), el marcador pasa a ser el logotipo, una greca de 6 px se dibuja alrededor de la pantalla, el fondo se tiñe de `#A62C18` y aparece el botón "Ven con hambre". El 100 % se alcanza al 90 % del recorrido para dejar una pequeña pausa (`HOLD` en `js/story.js`).
- **Navegación:** 5 puntos laterales y flechas ↑/↓ ←/→ (salto de 0,8 s). En la primera y la última parada las flechas siguen su curso normal para poder salir de la sección.
- **Móvil (< 768 px):** sin mapa ni sticky; línea vertical que se dibuja en terracota con el scroll y entrada de 0,5 s por tarjeta.
- **prefers-reduced-motion / sin JS:** lista limpia de 5 `<article>` con foto 4:3, título y texto separados por una greca fija, y el mapa estático.
- **SEO y accesibilidad:** cada parada es un `<article>` con `<h3>` y texto real; el mapa, el avión y la mascota llevan `aria-hidden="true"`. Enlace discreto a `/<idioma>/story/`, una página con el mismo contenido completo (incluida en el sitemap).
- **Fotos:** `assets/story/01…05` (`.jpg`, `.webp` o `.png`, 4:3). Ahora hay foto real en 01 (pollo), 04 (fachada) y 05; las paradas 02 y 03 usan ilustraciones provisionales `02.svg` y `03.svg`: basta con subir `02.jpg` y `03.jpg` y volver a ejecutar `node tools/build.mjs`.

## Sección 7 · Boleto Terminal (pase de Wallet)

Sección corta de fondo terracota `#A62C18` justo debajo de La Carta (`id="boleto"`), antes de Nuestra historia; el botón "Boleto Terminal" de la cabecera, el del menú móvil, la barra de La Carta y el botón flotante bajan aquí. Marcado en `boletoSection` de `tools/build.mjs`, estilos en `css/boleto.css`, comportamiento en `js/boleto.js`, textos en `src/boleto.json` (EN, ES, ET y RU ya traducidos; ET y RU se usarán cuando existan esas páginas).

- **Boleto:** 560 × 220 en ordenador y ancho completo en móvil. Cuerpo 75 % (cabecera PERUVIAN TERMINAL + sello dorado de la mascota, ruta FROM: PERU → TO: ÜLEMISTE y, solo en ordenador, un **QR real** a `https://trackingtable.com` con "Scan with your phone / Escanea con tu móvil") y talón 25 % con perforación punteada, muescas semicirculares y el texto vertical KEEP ME / GUÁRDAME. El QR lo genera `tools/qr.mjs` al compilar (SVG, sin imágenes ni servicios externos).
- **Bloque de texto:** título, texto y botón "Add to wallet / Añadir a la wallet" son HTML real indexable. El botón y el boleto entero son enlaces `target="_blank" rel="noopener noreferrer"` (sin iframe).
- **Entrada** (0,0 s = 30 % de la sección en pantalla): boleto desde la izquierda (120 px, −4° → 0°) 0–0,6 s · perforación que se dibuja de arriba abajo 0,4–0,7 s · título y texto suben 20 px con fundido 0,5–0,9 s · botón al final.
- **Talón:** hover (solo ratón) lo separa 12 px y lo gira 3° en 0,25 s. Clic o toque: se arranca (40 px a la derecha, 8°, cae 60 px, se desvanece en 0,5 s), el enlace se abre en pestaña nueva y a los 1,5 s vuelve con un fundido. En móvil no hay hover.
- **Sonido:** papel rasgándose de 0,3 s con Web Audio (sin archivos). Se silencia con `localStorage.setItem("pt-sound","off")` o `<html data-sound="off">`.
- **Botón flotante:** píldora terracota con borde `#F3D878`, abajo a la derecha (centrada en móvil). Aparece subiendo 20 px pasados 120 vh de scroll y se oculta mientras la sección 7 está en pantalla. Al pulsarlo baja suavemente a la sección.
- **prefers-reduced-motion:** boleto fijo sin desplazamientos, giros, talón desprendible ni sonido, y botón normal con el mismo enlace.
- **Ruso:** cuando se publique `/ru/` hará falta una fuente con cirílico para los títulos (Big Shoulders no lo incluye).

## Paleta

Medida sobre el archivo del logo (la ficha daba valores aproximados): terracota `#A72607`, crema `#FEE69B`, dorado `#FBB041`, negro `#121212`, hueso `#F4EFE6`.

## Pendiente antes de publicar en el dominio definitivo

- [ ] Ejecutar el generador con `SITE_URL` (ver arriba).
- [ ] Completar el JSON-LD `Restaurant` con coordenadas (`geo`) y `hasMenu`.
- [ ] `/et/` y `/ru/`: ya salen en el selector de idioma, pero atenuados y sin enlace ("Próximamente") hasta que haya traducción nativa. Para ruso hará falta cargar una fuente con cirílico.
- [ ] Secciones siguientes: Carta (`/menu/`), Historia (`/story/`) y el resto de la especificación.
- [ ] Sustituir los bloques provisionales de Carta e Historia.
- [ ] Si se mueve fuera de Vercel, `vercel.json` se puede borrar; lo único que pierde es la caché larga de fuentes y `/en` → `/en/`.

## Visítanos (contacto y cómo llegar) · sección final

`id="visit"`, debajo de Reseñas. Marcado en `visitSection` de `tools/build.mjs`, textos en `src/visit.json`, estilos en `css/visit.css`, comportamiento en `js/visit.js`. Sustituye al bloque provisional anterior.

- **Enlaces provisionales** (arriba de la sección en `tools/build.mjs`): `VISIT_MAPS_URL` (ahora `https://google.com`, como pedía la especificación) e `INSTAGRAM_URL` (ahora `https://www.instagram.com/`). Hay que poner los reales.
- **Horario:** tabla real; JS marca la fila de hoy (hora de Tallin) con fondo terracota al 20 % y la etiqueta HOY/TODAY.
- **Mapa:** SVG propio, sin iframe, `role="img"` con descripción. Estilizado y sin escala; las calles son una rejilla ilustrativa (solo se rotulan Keevise tn y Peterburi tee). Ruta de 4 px que se dibuja, marcador que cae, anillo único y cartel de ruta a pie; con ratón o toque el marcador crece al 115 %.
- **Sin movimiento:** todo aparece ya dibujado y en su sitio.

## Reseñas en MODO DEMO

Mientras `src/reviews.json` tenga menos de 3 reseñas reales, la web muestra 3 tarjetas de ejemplo con el texto `[DEMO REVIEW — REPLACE WITH REAL GOOGLE REVIEW]` y una puntuación falsa marcada `[DEMO RATING …]`. En cuanto haya 3 reseñas reales el demo se apaga solo (o a mano con `"demo": false`). **No publicar en el dominio definitivo con el demo activo** (el build lo avisa por consola).

## Sección 9 · Pie de página y extras globales

Marcado en `footerSection`/`floaters`/`soundButton` de `tools/build.mjs`; textos en `src/extras.json`; estilos en `css/extras.css`; comportamiento en `js/extras.js`.

- **Pie:** franja `#12100E` con greca terracota de 120 px, lema, dirección y horario, enlaces legales, `© 2026 Peruvian Terminal` y "Volver arriba". Al pulsarlo la página sube en 0,8 s (con `requestAnimationFrame`) y la mascota cruza la pantalla de izquierda a derecha en 1,2 s a la altura de la banda. Los **enlaces legales son provisionales** (`LEGAL` en `tools/build.mjs`, ahora `#`): hay que crear esas páginas y poner las direcciones.
- **G2 progreso:** línea dorada de 4 px (`.progress`) en el borde inferior de la cabecera; sube a `top: 0` cuando la cabecera se oculta.
- **G3 separadores:** `greca48()` (48 px) entre La Carta/Boleto, Boleto/Historia e Historia/Reseñas. Entre Reseñas y Visítanos no hay (ambas ya llevan greca).
- **G4 revelado:** cualquier elemento con `data-rv` entra con fundido y 18 px. Ahora: título y subtítulo de La Carta y los textos del pie.
- **G5 pasaporte:** píldora abajo a la izquierda (en móvil, encima del botón del boleto; se aparta al llegar al pie). Cada plato de La Carta que se despliega por primera vez estampa el siguiente sello (LIMA · BRASA, CUSCO · CRIOLLO, CALLAO · CHIFA, TALLINN · TERMINAL). Al llegar a 4 se abre el panel de 360 × 240 con el mensaje final (texto borrador en `src/extras.json`, `pp.done`). Estado en `localStorage` (`pt-passport`).
- **G7 sonido:** apagado por defecto; botón junto al selector de idioma (y en el menú móvil). Guarda `pt-sound` = `on`. Efectos con Web Audio: clic de tablero, golpe de sello y el papel rasgado del boleto (`js/boleto.js` ahora obedece este mismo interruptor). Los otros scripts pueden usar `PT.play("tick" | "thump")`.
- **G8 huevo:** 3 clics en menos de 1 s sobre el logo de la cabecera → 24 ajíes de 24 px durante ~2 s (solo en la portada; en `/story/` el logo sigue llevando a la portada).
- **Sin movimiento:** el revelado, el volteo, la mascota y la caída de ajíes no se animan (los ajíes aparecen y se desvanecen en su sitio).
- El botón flotante del boleto también se aparta al ver el pie para no tapar "Volver arriba".

## Ajustes de la intro y del móvil (v16)

- **Indicación de entrada** (`.scene__cue`, `introCue`: ENTER / ENTRAR): solo texto `#8B2312` 12 px, espaciado .25em, y una línea de 1,5 × 32 px que se desliza; abajo sobre la nieve (`bottom: 32px` ordenador, 48 px móvil). Sin caja ni fondo; las puertas quedan despejadas.
- **Apertura**: clic/toque, rueda, deslizar o tecla abren las puertas al momento (si la cámara aún se está alejando, ~1 s, abre justo al terminar). Sin hacer nada se abren solas a los **2,2 s** (`AUTO_OPEN_MS` en `js/intro.js`).
- **Carga limpia**: fondo `#12100E` y fotos con `opacity: 0` hasta su `onLoad` (clase `is-loaded`); red de seguridad a 1,5 s.
- **Pasaporte 0/4** (`.pp`): `display: none` en `< 768px`; solo en ordenador.
- **Mascota**: ≥ 768 px → 170 px de ancho, `right: 36px; bottom: 96px`, sombra cálida; < 768 px → compacta (68 px) como antes.


## Chaski · Guía de la Terminal (la mascota como asistente virtual)

La mascota (`assets/mascot.svg`) es el asistente de la esquina inferior derecha de la web **en español** (`/es/`). Funciona 100 % en el navegador: no usa APIs ni servidores.

- **Medallón:** círculo oscuro con borde dorado y la mascota, que flota y respira muy suave. A su izquierda (arriba en móvil) aparece un globito crema tipo boleto "¡Hola, pasajero! ✈" que se oculta al abrir el chat y no vuelve a salir en esa sesión.
- **Ventana (350 px):** cabecera con el avatar y "Chaski · Guía de la Terminal / Asistente oficial · LIM → TLL", mini-avatar de la mascota junto a cada respuesta, 4 botones rápidos siempre visibles (2 × 2) y un campo para escribir. En móvil ocupa casi todo el ancho.
- **Respuestas:** tras un "escribiendo…" de 0,6 s. Reconoce palabras clave sin importar tildes ni mayúsculas; si una frase encaja con varios temas gana el que más palabras acierta. Si no entiende, sugiere de qué puede hablar.
- **Botones conectados:** llevan a la carta (y abren el andén que toca: 1 pollo, 5 extras, 6 bebidas), a Visítanos o a la sección del Boleto Terminal. "Abrir Boleto Terminal" baja solo a esa sección a los 1,8 s.
- **Convive con el resto:** si el botón flotante del Boleto Terminal está visible, el medallón se coloca justo encima, y la mascota grande de la web sube para dejarle sitio.
- **Teclado:** Enter envía · Esc cierra y devuelve el foco al medallón. No bloquea la web (no es un modal).
- **Capas (z-index):** medallón 84 · ventana 88. Quedan bajo el menú móvil (90), la cabecera (100) y la intro.

**Cambiar textos, precios o palabras clave:** editar `src/guide.json` y ejecutar `node tools/build.mjs`. Los precios de las respuestas deben coincidir con `src/carta.json`.
**Añadir otro idioma:** añadir su bloque (`"en": {...}`) en `src/guide.json`; la plantilla lo incluye sola en esa página.
