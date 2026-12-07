/* ════════════════════════════════════════════════════════
   PAN Y VINO · intro del tejido andino + Hero + Historia
   Librería: GSAP + ScrollTrigger + ScrollToPlugin (están en js/vendor, no hace falta internet)
   ✏️ Todo lo que puedes querer cambiar de la intro está en el bloque CONFIG de abajo
   ════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ───────────── ⚙️ CONFIG (tiempos de la intro, en segundos) ───────────── */
  var CONFIG = {
    tejidoIni: 0.0, tejidoFin: 2.2,    // 0,0–2,2 s: la manta se teje franja a franja desde los bordes superior e inferior hacia el centro
    franja: 0.7,                       // cada franja tarda 0,7 s en cruzar (lanzadera, sentido alterno)
    cuadroIni: 1.0, firmaIni: 1.0, firmaFin: 2.2,   // 1,0–2,2 s: emerge el cuadro central y se dibuja la firma blanca
    pausa: 0.6,                        // 2,2–2,8 s: la pieza terminada queda quieta (pausa de respiro)
    aperturaIni: 2.8, aperturaFin: 3.8,// 2,8–3,8 s: las dos mitades se deslizan hacia los lados (1,0 s); la firma se queda fija
    textoIni: 3.1,                     // subtítulo, frase y botones emergen mientras se abre (uno tras otro, 0,1 s de diferencia)
    cuadro: 340,                       // lado mínimo del cuadro verde petróleo (px); crece lo justo si la firma no cabe
    avisoSeg: 5                        // 💧 si no hay scroll en estos segundos, se resalta el indicador
  };
  // 🎨 Franjas de la manta, de arriba hacia el centro (se espeja hacia abajo): [tipo, color 1, color 2, grosor relativo]
  var MANTA = [
    ['liso',      '#E8B84B', null,      0.22],
    ['diamantes', '#E8325A', '#F6B83D', 1.3],
    ['zigzag',    '#E8325A', '#B83A8C', 1],
    ['liso',      '#F6B83D', null,      0.36],
    ['soles',     '#F58220', '#E8325A', 1.7],
    ['triangulos','#F58220', '#F6B83D', 1],
    ['liso',      '#8DA67A', null,      0.36],
    ['damero',    '#6F8F5B', '#3B8EA5', 1],
    ['diamantes', '#B83A8C', '#8DA67A', 1.3],
    ['liso',      '#E8B84B', null,      0.22],
    ['zigzag',    '#3B8EA5', '#8DA67A', 1],
    ['soles',     '#B83A8C', '#F58220', 1.9]      // franja central (queda detrás del cuadro)
  ];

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
     🧶 INTRO · LA MANTA ANDINA (3,8 s)
     0,0–2,2  la manta andina se teje franja a franja (0,7 s cada una) desde los bordes hacia el centro
     1,0–2,2  emerge el cuadro central y se dibuja la firma "Pan y Vino"
     2,2–2,8  pausa de respiro: la pieza terminada queda quieta
     2,8–3,8  las dos mitades se deslizan hacia los lados (1,0 s); la firma queda fija; emergen subtítulo y botones
     ═══════════════════════════════════════════ */
  var yaVisto = html.classList.contains('seen');
  var introTl = null, introFin = false;

  function bezier(x1, y1, x2, y2) {                               // cubic-bezier() de CSS como función de easing
    function f(t, a, b) { return 3 * a * (1 - t) * (1 - t) * t + 3 * b * (1 - t) * t * t + t * t * t; }
    return function (x) {
      if (x <= 0) return 0; if (x >= 1) return 1;
      var lo = 0, hi = 1, t = x;
      for (var i = 0; i < 30; i++) { t = (lo + hi) / 2; if (f(t, x1, x2) < x) lo = t; else hi = t; }
      return f(t, y1, y2);
    };
  }

  function terminarIntro() {
    if (introFin) return; introFin = true;
    if (introTl) { introTl.kill(); introTl = null; }
    try { sessionStorage.setItem('pyv-seen', '1'); } catch (e) {}
    intro.style.visibility = 'hidden';
    skip.style.display = 'none';
    gsap.set([logoWrap, '.tagline', '.support', '.ctas'], { clearProps: 'opacity,transform,visibility' });   // el Hero queda entero (la firma del Hero reemplaza a la de la intro, sin parpadeo)
    html.classList.remove('intro-on', 'is-loading');              // se desbloquea el scroll (solo estuvo bloqueado durante la intro)
    html.classList.add('intro-done');
    heroListo = true;                                             // 🕯️ ya puede vivir el cursor de vela
    prepararAviso();
    ScrollTrigger.refresh();
  }

  /* 🧵 Una franja de la manta: SVG con un motivo que se repite (tile de 48×24, escalado a la altura de la franja) */
  function filaManta(tipo, c1, c2, alto, id) {
    var crema = '#FFF6E4', t = '';
    if (tipo === 'liso') return '<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none"><rect width="100%" height="100%" fill="' + c1 + '"/></svg>';
    if (tipo === 'diamantes') [0, 24].forEach(function (dx) {
      t += '<g transform="translate(' + dx + ' 0)"><path d="M12 1.5L22.5 12 12 22.5 1.5 12Z" fill="' + c1 + '"/><path d="M12 6.5L17.5 12 12 17.5 6.5 12Z" fill="' + crema + '"/><rect x="10.3" y="10.3" width="3.4" height="3.4" fill="' + c2 + '"/></g>';
    });
    else if (tipo === 'zigzag') t = '<path d="M0 16L12 4 24 16 36 4 48 16" stroke="' + c1 + '" stroke-width="4.2" fill="none"/><path d="M0 22L12 10 24 22 36 10 48 22" stroke="' + c2 + '" stroke-width="2.6" fill="none"/>';
    else if (tipo === 'triangulos') t = '<path d="M0 24L12 3 24 24ZM24 24L36 3 48 24Z" fill="' + c1 + '"/><path d="M6 3H18L12 13ZM30 3H42L36 13Z" fill="' + c2 + '"/>';
    else if (tipo === 'soles') [0, 24].forEach(function (dx) {
      t += '<g transform="translate(' + (dx + 12) + ' 12)"><circle r="3.4" fill="' + c1 + '"/><circle r="10.6" fill="none" stroke="' + c1 + '" stroke-width=".9"/>';
      for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4, x1 = Math.cos(a) * 5.4, y1 = Math.sin(a) * 5.4, x2 = Math.cos(a) * 9, y2 = Math.sin(a) * 9; t += '<path d="M' + x1.toFixed(2) + ' ' + y1.toFixed(2) + 'L' + x2.toFixed(2) + ' ' + y2.toFixed(2) + '" stroke="' + c2 + '" stroke-width="2.4" stroke-linecap="round"/>'; }
      t += '</g>';
    });
    else for (var r = 0; r < 4; r++) for (var c = 0; c < 8; c++) t += '<rect x="' + c * 6 + '" y="' + r * 6 + '" width="6" height="6" fill="' + ((r + c) % 2 ? c2 : c1) + '"/>';
    return '<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none"><defs><pattern id="' + id + '" width="48" height="24" patternUnits="userSpaceOnUse" patternTransform="scale(' + (alto / 24) + ')">' + t + '</pattern></defs>' +
           '<rect width="100%" height="100%" fill="' + crema + '"/><rect width="100%" height="100%" fill="url(#' + id + ')"/></svg>';
  }

  function construirManta() {                                     // devuelve las filas de ambas mitades (animan juntas, así la manta se ve continua)
    var lista = MANTA.concat(MANTA.slice(0, -1).reverse());       // espejo: el centro de la pantalla queda en la franja central
    var total = lista.reduce(function (s, f) { return s + f[3]; }, 0), filas = [];
    [].forEach.call(document.querySelectorAll('#intro .manta-in'), function (cont, m) {
      var divs = lista.map(function (f) {                         // 1.º se crean todas las franjas (así cada una mide su altura real)…
        var d = document.createElement('div'); d.className = 'tw-row'; d.style.flex = f[3] + ' 1 0'; cont.appendChild(d); return d;
      });
      lista.forEach(function (f, i) {                             // …2.º se dibuja el motivo de cada una a su escala
        divs[i].innerHTML = filaManta(f[0], f[1], f[2], divs[i].clientHeight, 'mt' + m + '_' + i);
        filas.push({ el: divs[i], i: i, n: lista.length });
      });
    });
    return filas;
  }

  function iniciarIntro() {
    if (yaVisto) { html.classList.add('intro-done'); heroListo = true; prepararAviso(); return; }   // visita repetida: sin intro
    if (reduceMotion) {                                           // ♿ sin animación: el Hero entra con un fundido de 0,3 s
      gsap.fromTo(scene, { opacity: 0 }, { opacity: 1, duration: 0.3, onComplete: terminarIntro });
      intro.style.visibility = 'hidden';
      return;
    }
    var C = CONFIG, suave = bezier(0.76, 0, 0.24, 1), telar = bezier(0.22, 1, 0.36, 1);
    var filas = construirManta();

    // ✍️ firma y cuadro: la firma de la intro queda exactamente sobre la del Hero (que espera invisible y toma el relevo al final);
    //    el cuadro verde petróleo se centra en la firma visible
    var r = logoWrap.getBoundingClientRect(), firma = $('.tw-sign'), cuadro = $('.tw-panel');
    firma.style.left = r.left + 'px'; firma.style.top = r.top + 'px'; firma.style.width = r.width + 'px'; firma.style.height = r.height + 'px';
    var vx = r.left + r.width * (10 + 781) / 2 / 957, vy = r.top + r.height * (27 + 624) / 2 / 660, vw = r.width * 771 / 957;   // centro y ancho de la tinta visible
    var W = window.innerWidth, lado = Math.min(Math.max(C.cuadro, vw + 56), W - 28);
    cuadro.style.width = cuadro.style.height = lado + 'px'; cuadro.style.left = Math.min(Math.max(vx - lado / 2, 14), W - 14 - lado) + 'px'; cuadro.style.top = (vy - lado / 2) + 'px';
    gsap.set(logoWrap, { opacity: 0 });
    gsap.set(['.tagline', '.support', '.ctas'], { opacity: 0, y: 14 });

    var tl = introTl = gsap.timeline({ defaults: { ease: 'none' }, onComplete: terminarIntro });
    // 0,0–2,2 · telar: cada franja se desliza con una máscara; el sentido se alterna como la lanzadera (1.ª de izquierda a derecha, 2.ª de derecha a izquierda…).
    //           Las franjas simétricas (arriba/abajo) salen a la vez y la cascada avanza hacia el centro.
    var n = filas[0].n, pares = Math.ceil(n / 2), dur = C.franja, cascada = (C.tejidoFin - C.tejidoIni - dur) / (pares - 1);
    var turno = function (f) { return Math.min(f.i, n - 1 - f.i); };
    gsap.set(filas.map(function (f) { return f.el; }), { clipPath: function (k) { return turno(filas[k]) % 2 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)'; } });
    filas.forEach(function (f) { tl.to(f.el, { clipPath: 'inset(0% 0% 0% 0%)', duration: dur, ease: telar }, C.tejidoIni + turno(f) * cascada); });
    // 1,0–2,2 · a la vez emerge el cuadro central y se dibuja la firma en tinta blanca
    tl.fromTo(cuadro, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.8, ease: telar }, C.cuadroIni);
    tl.fromTo(firma, { '--p': -14 }, { '--p': 100, duration: C.firmaFin - C.firmaIni, ease: 'power1.inOut' }, C.firmaIni);
    // 2,8 · SOLO ahora se divide la manta en dos mitades (clones pegados, con 1 px de solape: sin costura ni sombra) y se descorren
    var ap = C.aperturaFin - C.aperturaIni, manta = $('#intro .manta'), derecha = null;
    tl.call(function () {
      skip.style.display = 'none';                                // el Skip desaparece apenas empieza a abrirse
      derecha = manta.cloneNode(true);
      manta.parentNode.insertBefore(derecha, manta.nextSibling);
      manta.style.clipPath = 'inset(0 calc(50% - 1px) 0 0)';      // mitad izquierda
      derecha.style.clipPath = 'inset(0 0 0 calc(50% - 1px))';    // mitad derecha
      gsap.set('.tw-bg', { opacity: 0 });
      gsap.fromTo(manta, { xPercent: 0 }, { xPercent: -100, duration: ap, ease: suave });
      gsap.fromTo(derecha, { xPercent: 0 }, { xPercent: 100, duration: ap, ease: suave });
    }, null, C.aperturaIni);
    tl.to({}, { duration: ap }, C.aperturaIni);                  // mantiene la línea de tiempo viva hasta que las mitades salen
    // la firma NO se mueve ni se desvanece; debajo emergen subtítulo, frase y botones
    ['.tagline', '.support', '.ctas'].forEach(function (s, i) {
      tl.to(s, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }, C.textoIni + i * 0.1);
    });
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
