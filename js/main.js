/* ════════════════════════════════════════════════════════
   PAN Y VINO · escena única "La puerta del 34" (entrada + Hero)
   Librería: GSAP + ScrollTrigger + ScrollToPlugin (están en js/vendor, no hace falta internet)
   ✏️ Todo lo que puedes querer cambiar está en el bloque CONFIG de abajo
   ════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ───────────── ⚙️ CONFIG ───────────── */
  var CONFIG = {
    preloaderEscritura: 0.55, // ⏱️ segundos que tarda el logo en "escribirse" en el preloader
    preloaderMax: 0.75,       // 🛟 el preloader nunca espera más de esto a la foto de la puerta (el fundido añade 0,25 s → total ≤ 1 s)
    scrollDesktop: 1.8,       // 📏 largo del recorrido (1,8 = 180vh)
    scrollMobile: 1.6,        // 📱 en móvil (160vh)
    zoomPuerta: 1.8,          // 🔍 cuánto se acerca la foto a la abertura mientras el arco crece
    parallax: 10,             // 🖱️ píxeles que se mueve la foto con el cursor (solo escritorio)
    avisoSeg: 5,              // 💧 si no hay scroll en estos segundos, solo se resalta el indicador (no avanza sola)
    // 📍 centro de la abertura oscura dentro de la foto de la puerta (en %)
    puerta: { x: 46.7, y: 51.5 },
    // 💡 bombillas del arco: [x %, y %, tamaño en % del ancho de la foto]
    bombillas: [
      [13.7, 28.4, 9], [35.0, 17.6, 9], [53.1, 15.1, 8], [75.1, 21.4, 9], [95.2, 31.2, 9],
      [79.3, 28.9, 6], [26.0, 37.6, 7], [16.5, 43.8, 6], [92.8, 54.5, 9], [93.0, 69.1, 6],
      [20.0, 68.1, 6], [12.9, 79.2, 7], [96.1, 81.5, 8]
    ]
  };

  var FOTO = { w: 707, h: 798 };   // tamaño base de la foto de la puerta (coincide con .door-cam en el CSS)
  var DORADO_LINEA = 2;            // ✨ grosor de la línea dorada del arco (px)

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var puedeParallax = window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduceMotion;
  var html = document.documentElement;
  var $ = function (s) { return document.querySelector(s); };

  gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);
  ScrollTrigger.config({ ignoreMobileResize: true });   // 📱 evita saltos cuando la barra del navegador sube/baja
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  /* ───────────── 🔎 Elementos ───────────── */
  var pre = $('#preloader'), scene = $('#escena'), layer = $('.arch-layer'), cam = $('.door-cam'),
      lightsBox = $('.door-lights'), glow = $('.door-glow'), salon = $('.salon'), veil = $('.veil'),
      ring = $('.arch-ring'), slot = $('.arch-slot'), copy = $('.copy'), ctas = $('.ctas'),
      support = $('.support'), logo = $('.hero-logo'), preBar = $('.pre-line span'), hint = $('.scroll-hint'), skip = $('#skip'),
      header = $('#site-header'), headerLogo = $('.header-logo');

  var esMovil = function () { return window.matchMedia('(max-width: 768px)').matches; };

  /* ═══════════════════════════════════════════
     📐 EL ARCO: se dibuja con clip-path (nunca se anima width/height)
     P.p va de 0 (arco pequeño a la derecha) a 1 (pantalla completa)
     ═══════════════════════════════════════════ */
  var P = { p: 0 }, par = { x: 0, y: 0 }, S0 = { x: 0, y: 0, w: 1, h: 1 }, vw = 1, vh = 1;

  function medir() {
    vw = scene.clientWidth; vh = scene.clientHeight;
    S0 = { x: slot.offsetLeft, y: slot.offsetTop, w: slot.offsetWidth, h: slot.offsetHeight };
  }

  // contorno de un rectángulo con la parte de arriba redondeada (para la línea dorada)
  function contorno(x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h));
    return 'M' + x + ' ' + (y + r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (x + r) + ' ' + y + 'H' + (x + w - r) +
           'A' + r + ' ' + r + ' 0 0 1 ' + (x + w) + ' ' + (y + r) + 'V' + (y + h) + 'H' + x + 'Z';
  }

  function dibujar() {
    var e = P.p;
    var x = S0.x * (1 - e), y = S0.y * (1 - e);
    var w = S0.w + (vw - S0.w) * e, h = S0.h + (vh - S0.h) * e;
    var r = (w / 2) * (1 - e);                                   // la curva de arriba se va aplanando al crecer

    var clip = 'inset(' + y + 'px ' + (vw - x - w) + 'px ' + (vh - y - h) + 'px ' + x + 'px round ' + r + 'px ' + r + 'px 0 0)';
    layer.style.clipPath = clip; layer.style.webkitClipPath = clip;

    if (e < 0.5) {                                               // línea dorada fina (se desvanece pronto)
      var d = contorno(x, y, w, h, r) + contorno(x + DORADO_LINEA, y + DORADO_LINEA, w - 2 * DORADO_LINEA, h - 2 * DORADO_LINEA, r - DORADO_LINEA);
      var cp = "path(evenodd,'" + d + "')";
      ring.style.clipPath = cp; ring.style.webkitClipPath = cp;
    }

    // la foto cubre siempre el arco, se acerca a la abertura y se mueve un pelín con el cursor
    var k = Math.max(w / FOTO.w, h / FOTO.h) * 1.04 * (1 + (CONFIG.zoomPuerta - 1) * e);
    var cx = x + w / 2 + par.x * (1 - e), cy = y + h / 2 + par.y * (1 - e);
    var tx = cx - CONFIG.puerta.x / 100 * FOTO.w * k, ty = cy - CONFIG.puerta.y / 100 * FOTO.h * k;
    tx = Math.min(x, Math.max(x + w - FOTO.w * k, tx));
    ty = Math.min(y, Math.max(y + h - FOTO.h * k, ty));
    cam.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0) scale(' + k + ')';
  }

  medir(); dibujar();                                             // el arco ya está recortado antes de que desaparezca el velo
  window.addEventListener('resize', function () { medir(); dibujar(); });
  window.addEventListener('load', function () { medir(); dibujar(); });

  /* ───────────── 💡 Bombillas parpadeantes (muy suave) ───────────── */
  CONFIG.bombillas.forEach(function (b) {
    var el = document.createElement('i');
    el.style.left = b[0] + '%'; el.style.top = b[1] + '%';
    el.style.width = b[2] + '%'; el.style.height = (b[2] * FOTO.w / FOTO.h) + '%';
    lightsBox.appendChild(el);
    if (reduceMotion) { el.style.opacity = 0.5; return; }
    gsap.fromTo(el, { opacity: gsap.utils.random(0.5, 0.8) }, {
      opacity: gsap.utils.random(0.2, 0.42), duration: gsap.utils.random(1.2, 2.4), ease: 'sine.inOut',
      repeat: -1, yoyo: true, delay: gsap.utils.random(0, 1.6)
    });
  });

  /* ───────────── 🖱️ Parallax con el cursor (escritorio) ───────────── */
  if (puedeParallax) {
    scene.addEventListener('mousemove', function (ev) {
      var nx = (ev.clientX / vw - 0.5) * 2, ny = (ev.clientY / vh - 0.5) * 2;
      gsap.to(par, { x: -nx * CONFIG.parallax, y: -ny * CONFIG.parallax, duration: 0.8, ease: 'power3.out', overwrite: true, onUpdate: dibujar });
    });
  }

  /* ═══════════════════════════════════════════
     🕯️ HALOS de luz de vela: se colocan sobre las velas/lámparas de la foto, sea cual sea el recorte (cover)
     ═══════════════════════════════════════════ */
  var SALON = { w: 2011, h: 1273 };
  var halos = [].slice.call(document.querySelectorAll('.halo')), salonImg = $('.salon-img');

  function colocarHalos() {
    var W = scene.clientWidth, H = scene.clientHeight;
    var op = esMovil() ? { x: 0.02, y: 0.55 } : { x: 0.5, y: 0.55 };      // 📱 en móvil el foco queda en las velas (a la izquierda)
    salonImg.style.objectPosition = (op.x * 100) + '% ' + (op.y * 100) + '%';
    var s = Math.max(W / SALON.w, H / SALON.h), rw = SALON.w * s, rh = SALON.h * s;
    var ox = (W - rw) * op.x, oy = (H - rh) * op.y;
    halos.forEach(function (h) {
      var size = rw * parseFloat(h.dataset.s) / 100;
      h.style.width = size + 'px';
      h.style.left = (ox + rw * parseFloat(h.dataset.x) / 100) + 'px';
      h.style.top = (oy + rh * parseFloat(h.dataset.y) / 100) + 'px';
    });
  }
  colocarHalos();
  window.addEventListener('resize', colocarHalos);

  /* ═══════════════════════════════════════════
     🕯️ CURSOR DE VELA (solo escritorio con mouse): una luz que revela detalle de la foto.
     Sigue al mouse con retraso (lerp 0,12) en requestAnimationFrame; en móvil no existe.
     ═══════════════════════════════════════════ */
  var heroListo = false;
  var vela = { x: -999, y: -999, tx: -999, ty: -999, r: 0, tr: 0, raf: 0, viva: false };
  var LERP = 0.12, RADIO = 190;
  var luzVela = $('.candle-light');

  function tickVela() {
    vela.x += (vela.tx - vela.x) * LERP; vela.y += (vela.ty - vela.y) * LERP; vela.r += (vela.tr - vela.r) * LERP;
    veil.style.setProperty('--mx', vela.x + 'px'); veil.style.setProperty('--my', vela.y + 'px'); veil.style.setProperty('--r', Math.max(0, vela.r) + 'px');
    luzVela.style.transform = 'translate3d(' + (vela.x - 220) + 'px,' + (vela.y - 220) + 'px,0)';
    var quieto = Math.abs(vela.tx - vela.x) < 0.2 && Math.abs(vela.ty - vela.y) < 0.2 && Math.abs(vela.tr - vela.r) < 0.2;
    vela.raf = quieto ? 0 : requestAnimationFrame(tickVela);              // se duerme cuando alcanza al cursor
  }
  function moverVela() { if (!vela.raf) vela.raf = requestAnimationFrame(tickVela); }
  function apagarVela() {
    if (!vela.viva) return;
    vela.viva = false; vela.tr = 0; scene.classList.remove('is-candle'); moverVela();
  }

  if (puedeParallax) {
    html.classList.add('candle-cursor');
    scene.addEventListener('mousemove', function (ev) {
      if (!heroListo) return;
      var b = scene.getBoundingClientRect();
      vela.tx = ev.clientX - b.left; vela.ty = ev.clientY - b.top; vela.tr = RADIO;
      if (!vela.viva) { vela.viva = true; vela.x = vela.tx; vela.y = vela.ty; scene.classList.add('is-candle'); }
      moverVela();
    });
    scene.addEventListener('mouseleave', apagarVela);
  }

  /* ═══════════════════════════════════════════
     🎬 FASE 0 · PRELOADER (máx. 1 s) — solo un velo de opacidad
     El logo del Hero se "escribe" por encima del velo y se queda ahí.
     ═══════════════════════════════════════════ */
  var yaVisto = html.classList.contains('seen');
  var escenaLista = false;

  function terminarPreloader() {
    try { sessionStorage.setItem('pyv-seen', '1'); } catch (e) {}
    html.classList.add('ready');
    html.classList.remove('is-loading');
    pre.style.animation = 'none'; pre.style.visibility = 'hidden';
    construirEscena();
  }

  if (yaVisto) {
    html.classList.add('ready');                                  // visita repetida: sin preloader
    construirEscena();
  } else {
    html.classList.add('is-loading');
    var puertaLista = false, t = { v: 0 }, cerrado = false;
    var imgP = new Image();
    imgP.onload = imgP.onerror = function () { puertaLista = true; };
    imgP.src = 'img/puerta.webp';                                 // solo esperamos a la foto de la puerta

    gsap.to(logo, { '--p': 112, duration: reduceMotion ? 0.01 : CONFIG.preloaderEscritura, ease: 'power1.inOut' });   // se escribe de izquierda a derecha
    gsap.to(t, {
      v: 1, duration: CONFIG.preloaderMax, ease: 'none',
      onUpdate: function () {
        // línea dorada = progreso real (no se llena del todo hasta que la foto llega)
        gsap.set(preBar, { scaleX: puertaLista ? t.v : Math.min(t.v, 0.8) });
        if (!cerrado && t.v >= CONFIG.preloaderEscritura / CONFIG.preloaderMax && puertaLista) cerrar();
      },
      onComplete: cerrar                                          // 🛟 tope: a los 0,75 s se abre aunque la foto no haya llegado
    });
  }

  function cerrar() {
    if (escenaLista) return; escenaLista = true;
    gsap.to(preBar, { scaleX: 1, duration: 0.15 });
    gsap.to(pre, { opacity: 0, duration: 0.25, ease: 'power1.out', onComplete: terminarPreloader });   // fundido (solo opacidad)
    gsap.to('.pre-line', { opacity: 0, duration: 0.3, delay: 0.1 });
  }

  /* ═══════════════════════════════════════════
     🚪 FASE 1 · EL ARCO QUE SE ABRE (pin + scrub)
     ═══════════════════════════════════════════ */
  var st, headerLogoTween;

  // destinos del logo/texto y de los botones: el centro de la pantalla, apilados
  function destinos() {
    var cw = scene.clientWidth, ch = scene.clientHeight;
    var hC = copy.offsetHeight + support.offsetHeight + 18, hK = ctas.offsetHeight, hueco = esMovil() ? 22 : 30;   // + la frase de apoyo (sale del flujo)
    var arriba = (ch - (hC + hueco + hK)) / 2 + 10;
    return {
      cx: cw / 2 - (copy.offsetLeft + copy.offsetWidth / 2),
      cy: arriba - copy.offsetTop,
      kx: cw / 2 - (ctas.offsetLeft + ctas.offsetWidth / 2),
      ky: arriba + hC + hueco - ctas.offsetTop
    };
  }

  function construirEscena() {
    medir(); dibujar();
    headerLogoTween = gsap.to(headerLogo, { autoAlpha: 1, duration: 0.6, paused: true });

    var tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: scene, start: 'top top',
        end: function () { return '+=' + Math.round(window.innerHeight * (esMovil() ? CONFIG.scrollMobile : CONFIG.scrollDesktop)); },
        pin: true, anticipatePin: 1, scrub: 1, invalidateOnRefresh: true,
        onRefresh: function () { medir(); dibujar(); },
        onUpdate: function (self) {
          heroListo = self.progress > 0.8;                                                               // 🕯️ el cursor de vela solo vive en el Hero final
          if (!heroListo) apagarVela();
          if (self.progress > 0.97) { headerLogoTween.play(); } else { headerLogoTween.reverse(); }   // 🏷️ el logo pequeño del header aparece solo al terminar
          header.classList.toggle('is-solid', self.scroll() > self.end + 8);                            // azul noche después del Hero
        }
      }
    });
    st = tl.scrollTrigger;

    // 1) el arco crece desde su sitio hasta ocupar toda la pantalla (la foto se acerca a la abertura)
    tl.to(P, { p: 1, duration: 0.85, ease: 'power2.inOut', onUpdate: dibujar }, 0);
    // 2) el logo, la línea y los botones se desplazan al centro
    tl.to(copy, { x: function () { return destinos().cx; }, y: function () { return destinos().cy; }, duration: 0.85, ease: 'power2.inOut' }, 0);
    tl.to(ctas, { x: function () { return destinos().kx; }, y: function () { return destinos().ky; }, duration: 0.85, ease: 'power2.inOut' }, 0);
    // 3) la línea dorada del arco se desvanece y el indicador desaparece al empezar
    tl.to(ring, { opacity: 0, duration: 0.3 }, 0);
    tl.to(hint, { opacity: 0, duration: 0.04 }, 0);
    // 4) entre el 55 % y el 70 %: la abertura oscura se vuelve luz y aparece el salón (fundido cruzado)
    tl.to(glow, { opacity: 1, duration: 0.07, ease: 'power1.out' }, 0.5);
    tl.to(glow, { opacity: 0, duration: 0.15, ease: 'power1.in' }, 0.6);
    tl.to(salon, { opacity: 1, duration: 0.15 }, 0.55);
    tl.fromTo(salon, { scale: 1.12 }, { scale: 1, duration: 0.45 }, 0.55);
    // 5) velo azul noche suave (45 %) para que el texto se lea sobre el salón
    tl.to(veil, { opacity: 1, duration: 0.55 }, 0.25);
    // 5b) la frase de apoyo aparece cuando el logo ya casi está centrado
    tl.to(support, { opacity: 1, duration: 0.2 }, 0.68);
    // 6) Skip desaparece al final
    tl.to(skip, { autoAlpha: 0, duration: 0.04 }, 0.96);

    construirHistoria();       // 📖 va justo después del pin del Hero (el orden de creación importa para los pins)
    if (window.PYV_menu) window.PYV_menu.init({ reduceMotion: reduceMotion, esMovil: esMovil });   // 🍷 la carta (js/menu.js)
    prepararAviso();
    prepararHeader();
    ScrollTrigger.refresh();
  }

  /* ───────────── 💧 Si no hay scroll en 5 s, solo se resalta el indicador ───────────── */
  function prepararAviso() {
    var timer = setTimeout(function () { if (window.scrollY < 5) hint.classList.add('is-nudging'); }, CONFIG.avisoSeg * 1000);
    window.addEventListener('scroll', function quitar() {
      if (window.scrollY > 5) { clearTimeout(timer); hint.classList.remove('is-nudging'); window.removeEventListener('scroll', quitar); }
    }, { passive: true });
  }

  /* ───────────── ⏭️ Skip: salta al final de la escena ───────────── */
  skip.addEventListener('click', function () {
    gsap.to(window, { scrollTo: { y: st ? st.end : 0 }, duration: reduceMotion ? 0.01 : 1.1, ease: 'power2.inOut' });
  });

  /* ═══════════════════════════════════════════
     🧭 HEADER: se oculta al bajar, reaparece al subir, punto dorado en la sección activa
     ═══════════════════════════════════════════ */
  function prepararHeader() {
    ScrollTrigger.create({
      start: function () { return st.end + 140; }, end: 'max',
      onUpdate: function (self) { if (!html.classList.contains('menu-open')) { header.classList.toggle('is-hidden', self.direction === 1); html.classList.toggle('hdr-off', self.direction === 1); } },
      onLeaveBack: function () { header.classList.remove('is-hidden'); html.classList.remove('hdr-off'); }
    });
    ['story', 'menu'].forEach(function (id) {
      ScrollTrigger.create({
        trigger: '#' + id, start: 'top 55%', end: 'bottom 55%',
        onToggle: function (self) {
          var a = document.querySelector('.nav a[data-sec="' + id + '"]');
          if (a) a.classList.toggle('is-active', self.isActive);
        }
      });
    });
  }

  /* ═══════════════════════════════════════════
     📖 SECCIÓN 2 · LA HISTORIA / EL LUGAR
     ═══════════════════════════════════════════ */
  function construirHistoria() {
    if (reduceMotion) return;                                     // sin movimiento: todo se ve ya en su estado final

    /* Momento 1 · "Pan y vino": los trazos se dibujan con el scroll (stroke-dashoffset) */
    var m1 = $('.m1'), breadG = $('.m1-bread'), wineG = $('.m1-wine');
    var draws = function (g) { return g.querySelectorAll('.draw'); };
    var tl1 = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: m1, start: 'top top', end: '+=' + Math.round(window.innerHeight * 1.5), pin: true, scrub: 0.8, anticipatePin: 1, invalidateOnRefresh: true }
    });
    gsap.set(draws(breadG), { strokeDashoffset: 1 });
    gsap.set(draws(wineG), { strokeDashoffset: 1 });
    gsap.set(breadG, { x: -340 }); gsap.set(wineG, { x: 340 });
    gsap.set('.m1-glow', { opacity: 0 });
    gsap.set('.wine', { attr: { y: 346, height: 2 } });
    gsap.set('.m1-text', { opacity: 0, y: 24 });
    // el pan entra por la izquierda y la botella con la copa por la derecha; los trazos se dibujan mientras avanzan y se encuentran en el centro
    tl1.to(breadG, { x: 0, duration: 0.55, ease: 'power2.out' }, 0)
       .to(draws(breadG), { strokeDashoffset: 0, duration: 0.5, stagger: 0.05 }, 0)
       .to(wineG, { x: 0, duration: 0.55, ease: 'power2.out' }, 0)
       .to(draws(wineG), { strokeDashoffset: 0, duration: 0.5, stagger: 0.05 }, 0)
       // el vino rojo se enciende en la copa
       .to('.wine', { attr: { y: 268, height: 80 }, duration: 0.25 }, 0.68)
       .to('.m1-glow', { opacity: 1, duration: 0.25 }, 0.7)
       .to('.m1-text', { opacity: 1, y: 0, duration: 0.2 }, 0.82)
       .to({}, { duration: 0.12 });                                // pausa final: se queda un instante antes de soltar

    /* Momento 2 · El lugar: tres fotos con parallax de distinta velocidad */
    var movil = esMovil(), grid = $('.m2-grid');
    gsap.utils.toArray('.ph').forEach(function (fig) {
      var viaje = parseFloat(fig.dataset.travel) * (movil ? 0.45 : 1);
      gsap.fromTo(fig, { y: viaje / 2 }, { y: -viaje / 2, ease: 'none', scrollTrigger: { trigger: grid, start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.fromTo(fig.querySelector('.ph-frame > img'), { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    // cita flotante sobre el salón
    gsap.fromTo('.floating-quote', { opacity: 0, y: 28 }, { opacity: 1, y: 0, ease: 'power2.out', scrollTrigger: { trigger: '.ph--salon', start: 'top 55%', end: 'top 20%', scrub: true } });

    // patio: de atardecer a noche; las luces se encienden en la segunda mitad
    var patio = $('.ph--patio');
    var tp = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: patio, start: 'top 85%', end: 'bottom 40%', scrub: true } });
    tp.fromTo(patio, { '--b': 1.18, '--s': 0.62, '--c': 0.78, '--dusk': 1, '--night': 0 }, { '--b': 0.88, '--s': 1, '--c': 1, '--dusk': 0, '--night': 0.45, duration: 1 }, 0)
      .fromTo(patio, { '--lights': 0 }, { '--lights': 1, duration: 0.5 }, 0.5);

    /* Franja de textil: se teje una sola vez, de izquierda a derecha (seis hilos con retraso) */
    var hilos = gsap.utils.toArray('.textile i');
    gsap.set(hilos, { clipPath: 'inset(0 100% 0 0)' });
    ScrollTrigger.create({
      trigger: '.textile', start: 'top 94%', once: true,
      onEnter: function () { gsap.to(hilos, { clipPath: 'inset(0 0% 0 0)', duration: 1.8, ease: 'power2.inOut', stagger: 0.12 }); }
    });
  }

  /* ───────────── 🔗 Enlaces internos con scroll suave ───────────── */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      e.preventDefault();
      closeMenu();
      if (id === '#inicio') { gsap.to(window, { scrollTo: 0, duration: 0.9, ease: 'power2.inOut' }); return; }
      gsap.to(window, { scrollTo: { y: id }, duration: 1, ease: 'power2.inOut' });
    });
  });

  /* ───────────── 📱 Menú móvil a pantalla completa ───────────── */
  var burger = $('#burger'), menu = $('#mobile-menu');
  function closeMenu() {
    html.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Open menu'); menu.setAttribute('aria-hidden', 'true');
  }
  burger.addEventListener('click', function () {
    var open = !html.classList.contains('menu-open');
    html.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open)); burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); menu.setAttribute('aria-hidden', String(!open));
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
  window.addEventListener('resize', function () { if (window.innerWidth > 768) closeMenu(); });
})();
