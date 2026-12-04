/* ════════════════════════════════════════════════════════
   PAN Y VINO · intro del brindis + Hero + Historia
   Librería: GSAP + ScrollTrigger + ScrollToPlugin (están en js/vendor, no hace falta internet)
   ✏️ Todo lo que puedes querer cambiar de la intro está en el bloque CONFIG de abajo
   ════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ───────────── ⚙️ CONFIG (tiempos de la intro, en segundos) ───────────── */
  var CONFIG = {
    dibujo: 0.4,              // 0,0–0,4 s: las copas se dibujan solas y aparece PAN Y VINO
    inclinacion: 14,          // grados que se inclina cada copa
    brindisIni: 0.4,          // 0,4–1,4 s: las copas se inclinan una hacia la otra
    brindisFin: 1.4,          // 1,4 s: el clink (sacudida de 80 ms + destello dorado)
    ondaIni: 1.4,             // 1,4–2,5 s: la onda descubre el Hero
    ondaDur: 0.86,            // duración de cada círculo de la onda
    retrasos: { vino: 0, oro: 0.08, noche: 0.16, salon: 0.24 },   // 🌊 retraso de cada círculo (rojo vino, dorado, azul noche, salón)
    origenIzq: '95.9 300',    // 📍 base de cada copa (punto de giro, en unidades del SVG)
    origenDer: '304.1 300',
    anilloOro: 2.5,           // ✨ grosor de la línea dorada de la onda (px)
    avisoSeg: 5               // 💧 si no hay scroll en estos segundos, se resalta el indicador
  };

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var puedeParallax = window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduceMotion;   // (mouse real → cursor de vela)
  var html = document.documentElement;
  var $ = function (s) { return document.querySelector(s); };

  gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);
  ScrollTrigger.config({ ignoreMobileResize: true });   // 📱 evita saltos cuando la barra del navegador sube/baja
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  /* ───────────── 🔎 Elementos ───────────── */
  var intro = $('#intro'), scene = $('#escena'), veil = $('.veil'), hint = $('.scroll-hint'), skip = $('#skip'),
      header = $('#site-header'), headerLogo = $('.header-logo'), logoWrap = $('.logo-wrap');

  var esMovil = function () { return window.matchMedia('(max-width: 768px)').matches; };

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
  var CURSOR_VELA = true;                                         // ✏️ pon false para quitar la luz del cursor
  var LERP = 0.4, RADIO = 140;                                    // ⚡ más ágil: sigue al mouse casi pegada (antes 0,12); radio del círculo que revela la foto
  var luzVela = $('.candle-light');

  function tickVela() {
    vela.x += (vela.tx - vela.x) * LERP; vela.y += (vela.ty - vela.y) * LERP; vela.r += (vela.tr - vela.r) * LERP;
    veil.style.setProperty('--mx', vela.x + 'px'); veil.style.setProperty('--my', vela.y + 'px'); veil.style.setProperty('--r', Math.max(0, vela.r) + 'px');
    luzVela.style.transform = 'translate3d(' + (vela.x - 150) + 'px,' + (vela.y - 150) + 'px,0)';
    var quieto = Math.abs(vela.tx - vela.x) < 0.2 && Math.abs(vela.ty - vela.y) < 0.2 && Math.abs(vela.tr - vela.r) < 0.2;
    vela.raf = quieto ? 0 : requestAnimationFrame(tickVela);              // se duerme cuando alcanza al cursor
  }
  function moverVela() { if (!vela.raf) vela.raf = requestAnimationFrame(tickVela); }
  function apagarVela() {
    if (!vela.viva) return;
    vela.viva = false; vela.tr = 0; scene.classList.remove('is-candle'); moverVela();
  }

  if (puedeParallax && CURSOR_VELA) {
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

  /* ───────────── 🖼️ La foto del salón: si no ha cargado a los 2,5 s, entra con un fundido cuando llegue ───────────── */
  var salonBox = $('.salon');
  function marcarSalon() { salonBox.classList.add('is-loaded'); }
  if (salonImg.complete && salonImg.naturalWidth) marcarSalon();
  else { salonImg.addEventListener('load', marcarSalon); salonImg.addEventListener('error', marcarSalon); }

  /* ═══════════════════════════════════════════
     🥂 INTRO · EL BRINDIS DE DOS COPAS (2,5 s)
     0,0–0,4  copas dibujadas a trazo fino + texto PAN Y VINO
     0,4–1,4  se inclinan ~14° una hacia la otra (ease-in-out)
     1,4      clink: sacudida de 80 ms + destello dorado (solo visual, sin sonido)
     1,4–2,5  onda circular: rojo vino, línea dorada fina, azul noche y por último el Hero (clip-path)
     ═══════════════════════════════════════════ */
  var yaVisto = html.classList.contains('seen');
  var introTl = null, introFin = false, cx = 0, cy = 0, rMax = 0;
  var ondas = { vino: $('.wave--vino'), oro: $('.wave--oro'), noche: $('.wave--noche') };

  function medirContacto() {                                      // 📍 punto donde se tocan los bordes de las copas
    var b = $('.intro-contact').getBoundingClientRect();
    cx = b.left + b.width / 2; cy = b.top + b.height / 2;
    rMax = Math.hypot(Math.max(cx, window.innerWidth - cx), Math.max(cy, window.innerHeight - cy)) + 8;
  }
  function recortar(el, valor) { el.style.clipPath = valor; el.style.webkitClipPath = valor; }
  function disco(r) { return 'circle(' + Math.max(0, r) + 'px at ' + cx + 'px ' + cy + 'px)'; }
  function circulo(r) { return 'M' + (cx - r) + ' ' + cy + 'A' + r + ' ' + r + ' 0 1 0 ' + (cx + r) + ' ' + cy + 'A' + r + ' ' + r + ' 0 1 0 ' + (cx - r) + ' ' + cy + 'Z'; }

  var R = { vino: 0, oro: 0, noche: 0, salon: 0 };
  function pintarOnda() {
    recortar(ondas.vino, disco(R.vino));
    recortar(ondas.noche, disco(R.noche));
    recortar(ondas.oro, R.oro < 1 ? disco(0) : "path(evenodd,'" + circulo(R.oro + CONFIG.anilloOro) + circulo(R.oro) + "')");   // anillo fino, no disco
    recortar(scene, disco(R.salon));                              // el Hero se descubre dentro del último círculo
  }

  function terminarIntro() {
    if (introFin) return; introFin = true;
    if (introTl) { introTl.kill(); introTl = null; }
    try { sessionStorage.setItem('pyv-seen', '1'); } catch (e) {}
    scene.style.clipPath = 'none'; scene.style.webkitClipPath = 'none';
    intro.style.visibility = 'hidden';
    html.classList.remove('intro-on', 'is-loading');              // se desbloquea el scroll (solo estuvo bloqueado 2,5 s)
    html.classList.add('intro-done');
    heroListo = true;                                             // 🕯️ ya puede vivir el cursor de vela
    prepararAviso();
    ScrollTrigger.refresh();
  }

  function iniciarIntro() {
    if (yaVisto) { html.classList.add('intro-done'); heroListo = true; prepararAviso(); return; }   // visita repetida: sin intro
    if (reduceMotion) {                                           // ♿ sin copas: el Hero entra con un fundido de 0,3 s
      scene.style.clipPath = 'none'; scene.style.webkitClipPath = 'none';
      gsap.fromTo(scene, { opacity: 0 }, { opacity: 1, duration: 0.3, onComplete: terminarIntro });
      intro.style.visibility = 'hidden';
      return;
    }
    medirContacto(); pintarOnda();
    var spark = $('.intro-spark');
    spark.style.left = cx + 'px'; spark.style.top = cy + 'px'; spark.style.marginTop = '-110px';

    var tl = introTl = gsap.timeline({ defaults: { ease: 'none' }, onComplete: terminarIntro });
    // 0,0–0,4 · se dibujan las copas y aparece el nombre debajo
    tl.to('.intro-glasses .draw', { strokeDashoffset: 0, duration: 0.3, ease: 'power1.inOut', stagger: 0.009 }, 0);
    tl.to('.intro-name', { opacity: 1, duration: 0.3 }, 0.1);
    // 0,4–1,4 · se inclinan una hacia la otra hasta tocarse
    tl.to('.gl--l', { rotation: CONFIG.inclinacion, svgOrigin: CONFIG.origenIzq, duration: CONFIG.brindisFin - CONFIG.brindisIni, ease: 'power2.inOut' }, CONFIG.brindisIni);
    tl.to('.gl--r', { rotation: -CONFIG.inclinacion, svgOrigin: CONFIG.origenDer, duration: CONFIG.brindisFin - CONFIG.brindisIni, ease: 'power2.inOut' }, CONFIG.brindisIni);
    // 1,4 · el brindis: micro-sacudida de 80 ms y destello dorado en el punto de contacto
    tl.to('.intro-glasses', { x: 4, duration: 0.02, repeat: 3, yoyo: true }, CONFIG.brindisFin);
    tl.fromTo(spark, { opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1.2, duration: 0.12, ease: 'power2.out' }, CONFIG.brindisFin);
    tl.to(spark, { opacity: 0, scale: 2.1, duration: 0.4, ease: 'power1.out' }, CONFIG.brindisFin + 0.12);
    // 1,4–2,5 · la onda: tres círculos + el Hero, con retrasos escalonados
    ['vino', 'oro', 'noche', 'salon'].forEach(function (k) {
      var v = { duration: CONFIG.ondaDur, ease: 'power2.inOut', onUpdate: pintarOnda };
      v[k] = function () { return rMax; };
      tl.to(R, v, CONFIG.ondaIni + CONFIG.retrasos[k]);
    });

    window.addEventListener('resize', function () { if (!introFin) { medirContacto(); pintarOnda(); } });
  }

  skip.addEventListener('click', terminarIntro);                  // ⏭️ Skip: salta directo al Hero
  iniciarIntro();

  /* ═══════════════════════════════════════════
     📄 LA PÁGINA: header, indicador y secciones (se crea al cargar; el scroll solo está bloqueado durante la intro)
     ═══════════════════════════════════════════ */
  function construirPagina() {
    var headerLogoTween = gsap.to(headerLogo, { autoAlpha: 1, duration: 0.5, paused: true });
    // 🏷️ el logo pequeño del header aparece cuando el logo grande del Hero sale de pantalla (así no se duplican)
    ScrollTrigger.create({ trigger: logoWrap, start: 'bottom top+=70', onEnter: function () { headerLogoTween.play(); }, onLeaveBack: function () { headerLogoTween.reverse(); } });
    // azul noche con desenfoque y línea dorada al salir del Hero
    ScrollTrigger.create({ trigger: scene, start: 'bottom top+=80', onEnter: function () { header.classList.add('is-solid'); }, onLeaveBack: function () { header.classList.remove('is-solid'); } });
    // el indicador de scroll se desvanece al empezar a bajar
    gsap.to(hint, { opacity: 0, ease: 'none', scrollTrigger: { trigger: scene, start: 'top top', end: '+=160', scrub: true } });

    construirHistoria();       // 📖 La Historia
    if (window.PYV_menu) window.PYV_menu.init({ reduceMotion: reduceMotion, esMovil: esMovil });   // 🍷 la carta (js/menu.js)
    prepararHeader();
  }

  /* ───────────── 💧 Si no hay scroll en 5 s, solo se resalta el indicador ───────────── */
  var avisoPuesto = false;
  function prepararAviso() {
    if (avisoPuesto) return; avisoPuesto = true;
    var timer = setTimeout(function () { if (window.scrollY < 5) hint.classList.add('is-nudging'); }, CONFIG.avisoSeg * 1000);
    window.addEventListener('scroll', function quitar() {
      if (window.scrollY > 5) { clearTimeout(timer); hint.classList.remove('is-nudging'); window.removeEventListener('scroll', quitar); }
    }, { passive: true });
  }

  /* ═══════════════════════════════════════════
     🧭 HEADER: se oculta al bajar, reaparece al subir, punto dorado en la sección activa
     ═══════════════════════════════════════════ */
  function prepararHeader() {
    ScrollTrigger.create({
      start: function () { return scene.offsetHeight + 140; }, end: 'max',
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
    gsap.utils.toArray('.ph').forEach(function (fig, i) {      // HALL lento · COURTYARD sube un poco más (profundidad)
      var viaje = parseFloat(fig.dataset.travel) * (movil ? 0.45 : 1);
      gsap.fromTo(fig, { y: viaje / 2 }, { y: -viaje / 2, ease: 'none', scrollTrigger: { trigger: grid, start: 'top bottom', end: 'bottom top', scrub: true } });
      var interior = fig.querySelector('.ph-frame > img');
      if (interior) gsap.fromTo(interior, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true } });

      // ✨ entrada suave: foto + pie suben con opacidad gradual (sobre elementos internos, para no chocar con el parallax del <figure>)
      var marco = fig.querySelector('.ph-frame'), pie = fig.querySelector('figcaption');
      gsap.set([marco, pie], { opacity: 0, y: 70 });
      ScrollTrigger.create({ trigger: fig, start: 'top 88%', once: true,
        onEnter: function () { gsap.to([marco, pie], { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out', stagger: 0.08, delay: i * 0.12 }); } });
    });

    // cita: sube suavemente con su propio bloque, debajo del HALL
    var cita = $('.floating-quote');
    gsap.set(cita, { opacity: 0, y: 40 });
    ScrollTrigger.create({ trigger: cita, start: 'top 90%', once: true,
      onEnter: function () { gsap.to(cita, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out' }); } });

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

  construirPagina();
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
