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
      logo = $('.hero-logo'), preBar = $('.pre-line span'), hint = $('.scroll-hint'), skip = $('#skip'),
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
    var hC = copy.offsetHeight, hK = ctas.offsetHeight, hueco = esMovil() ? 22 : 30;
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
    // 6) Skip desaparece al final
    tl.to(skip, { autoAlpha: 0, duration: 0.04 }, 0.96);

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
      onUpdate: function (self) { if (!html.classList.contains('menu-open')) header.classList.toggle('is-hidden', self.direction === 1); },
      onLeaveBack: function () { header.classList.remove('is-hidden'); }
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
