/* ════════════════════════════════════════════════════════
   PAN Y VINO · animación de entrada "La puerta del 34"
   Librería: GSAP + ScrollTrigger + ScrollToPlugin (están en js/vendor, no hace falta internet)
   ✏️ Todo lo que puedes querer cambiar está en el bloque CONFIG de abajo
   ════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ───────────── ⚙️ CONFIG ───────────── */
  var CONFIG = {
    preloaderMin: 1.8,        // ⏱️ segundos mínimos del preloader (el logo tarda ese tiempo en "escribirse")
    preloaderMax: 6,          // 🛟 si las fotos tardan demasiado, entra igualmente a los 6 s
    zoomFinal: 3.2,           // 🔍 cuánto se acerca la cámara a la puerta (1 → 3,2)
    scrollDesktop: 3.0,       // 📏 largo del recorrido en pantallas de alturas (3 = 300vh)
    scrollMobile: 2.5,        // 📱 en móvil (2,5 = 250vh)
    autoAvanceSeg: 4,         // 💧 si no hay scroll en estos segundos, la escena avanza sola
    autoAvanceDuracion: 7,    // 🐢 cuánto dura ese avance automático (segundos)
    // 📍 centro del hueco de la puerta dentro de la foto (en %, debe coincidir con el CSS .door-cam)
    puerta: { x: 46.7, y: 51.5 },
    // 💡 bombillas del arco: [x %, y %, tamaño en % del ancho de la foto]
    bombillas: [
      [13.7, 28.4, 9], [35.0, 17.6, 9], [53.1, 15.1, 8], [75.1, 21.4, 9], [95.2, 31.2, 9],
      [79.3, 28.9, 6], [26.0, 37.6, 7], [16.5, 43.8, 6], [92.8, 54.5, 9], [93.0, 69.1, 6],
      [20.0, 68.1, 6], [12.9, 79.2, 7], [96.1, 81.5, 8]
    ]
  };

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var html = document.documentElement;
  var $ = function (s) { return document.querySelector(s); };

  gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);
  ScrollTrigger.config({ ignoreMobileResize: true });   // 📱 evita saltos cuando la barra del navegador sube/baja

  // Siempre empezamos arriba y bloqueados
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  html.classList.add('is-loading');

  /* ───────────── 🔎 Elementos ───────────── */
  var pre = $('#preloader'), preLogo = $('.pre-logo'), preBar = $('.pre-line span'), preText = $('.pre-text');
  var scene = $('#puerta'), stage = $('.door-stage'), cam = $('.door-cam'), lightsBox = $('.door-lights');
  var dim = $('.door-dim'), salon = $('.salon'), salonImg = $('.salon img'), hint = $('.scroll-hint');
  var header = $('#site-header'), skip = $('#skip');

  /* ───────────── 💡 Bombillas parpadeantes ───────────── */
  CONFIG.bombillas.forEach(function (b) {
    var el = document.createElement('i');
    el.style.left = b[0] + '%'; el.style.top = b[1] + '%';
    el.style.width = b[2] + '%'; el.style.height = (b[2] * 707 / 798) + '%';   // círculo perfecto (la foto no es cuadrada)
    lightsBox.appendChild(el);
    if (!reduceMotion) {
      gsap.fromTo(el, { opacity: gsap.utils.random(0.55, 0.85) }, {
        opacity: gsap.utils.random(0.12, 0.4),
        duration: gsap.utils.random(0.7, 1.7), ease: 'sine.inOut',
        repeat: -1, yoyo: true, delay: gsap.utils.random(0, 1.6)
      });
    } else { el.style.opacity = 0.5; }
  });

  /* ───────────── 🎬 Estados iniciales ───────────── */
  gsap.set(salonImg, { scale: 1.3 });
  gsap.set(preBar, { scaleX: 0 });
  gsap.set(hint.children, { opacity: 0 });

  /* ═══════════════════════════════════════════
     FASE 0 · PRELOADER
     ═══════════════════════════════════════════ */
  var cargadas = 0, totalImgs = 2, tiempo = { v: 0 }, terminado = false;

  ['img/puerta.webp', 'img/salon.webp'].forEach(function (src) {
    var im = new Image();
    var ok = function () { cargadas++; };
    im.onload = ok; im.onerror = ok;     // si una falla, no bloquea la entrada
    im.src = src;
  });

  // el logo se "escribe" de izquierda a derecha (la máscara avanza)
  gsap.to(preLogo, { '--p': 112, duration: reduceMotion ? 0.01 : CONFIG.preloaderMin * 0.8, ease: 'power1.inOut', delay: 0.15 });
  gsap.to(preText, { opacity: 1, duration: 0.8, delay: 0.7 });

  // línea dorada = progreso real de carga (nunca va por delante de las fotos)
  var tTiempo = gsap.to(tiempo, {
    v: 1, duration: CONFIG.preloaderMin, ease: 'none',
    onUpdate: function () {
      var real = cargadas / totalImgs;
      var mostrar = Math.min(tiempo.v, 0.12 + 0.88 * real);
      gsap.set(preBar, { scaleX: mostrar });
      if (tiempo.v >= 1 && real >= 1) terminar();
    }
  });
  // por si las imágenes tardan más que el tiempo mínimo: seguimos mirando
  var vigila = setInterval(function () { if (tiempo.v >= 1 && cargadas >= totalImgs) terminar(); }, 100);
  setTimeout(function () { terminar(true); }, CONFIG.preloaderMax * 1000);

  function terminar(forzado) {
    if (terminado) return;
    terminado = true; clearInterval(vigila);
    gsap.to(preBar, { scaleX: 1, duration: 0.25 });
    // fundido a la escena de la puerta
    gsap.to(pre, {
      opacity: 0, duration: 0.9, delay: 0.3, ease: 'power1.inOut',
      onComplete: function () {
        pre.style.display = 'none';
        html.classList.remove('is-loading');
        iniciarEscena();
      }
    });
  }

  /* ═══════════════════════════════════════════
     FASE 1 · LA PUERTA (pin + scrub)
     ═══════════════════════════════════════════ */
  var st, autoTween = null, autoTimer = null, headerTween;

  function esMovil() { return window.matchMedia('(max-width: 768px)').matches; }

  // cuánto hay que mover la cámara para que el centro de la puerta quede en el centro de la pantalla
  function centrarPuerta() {
    var px = cam.offsetLeft + cam.offsetWidth * CONFIG.puerta.x / 100;
    var py = cam.offsetTop + cam.offsetHeight * CONFIG.puerta.y / 100;
    return { x: stage.clientWidth / 2 - px, y: stage.clientHeight / 2 - py };
  }

  function iniciarEscena() {
    headerTween = gsap.to(header, { autoAlpha: 1, y: 0, duration: 0.6, paused: true });

    var tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: scene,
        start: 'top top',
        end: function () { return '+=' + Math.round(window.innerHeight * (esMovil() ? CONFIG.scrollMobile : CONFIG.scrollDesktop)); },
        pin: true, anticipatePin: 1,
        scrub: 1,                                   // 🧈 suavizado de 1 s
        invalidateOnRefresh: true,
        onUpdate: function (self) {
          var fin = self.progress > 0.965;
          if (fin) { headerTween.play(); } else { headerTween.reverse(); }   // 🏷️ el logo del header aparece al terminar
          gsap.to(skip, { autoAlpha: fin ? 0 : 1, duration: 0.3, overwrite: true });
          // header sólido cuando ya estamos dentro de la web
          header.classList.toggle('is-solid', self.scroll() > self.end + 40);
        }
      }
    });
    st = tl.scrollTrigger;

    // 1) la cámara se acerca a la puerta (escala 1 → 3,2 con origen en el hueco) y se centra
    tl.fromTo(cam, { scale: 1, x: 0, y: 0 }, {
      scale: CONFIG.zoomFinal,
      x: function () { return centrarPuerta().x; },
      y: function () { return centrarPuerta().y; },
      ease: 'power1.in', duration: 0.74
    }, 0);
    // 2) viñeta que oscurece los bordes
    tl.to(dim, { opacity: 1, duration: 0.7 }, 0);
    // 3) el indicador desaparece en cuanto empieza el scroll
    tl.to(hint, { opacity: 0, duration: 0.05 }, 0);
    // 4) hacia el 70 %: el hueco oscuro se vuelve ventana (círculo que crece) y revela el salón
    tl.fromTo(salon, { clipPath: 'circle(0% at 50% 50%)', webkitClipPath: 'circle(0% at 50% 50%)' },
                     { clipPath: 'circle(78% at 50% 50%)', webkitClipPath: 'circle(78% at 50% 50%)', ease: 'power2.inOut', duration: 0.32 }, 0.66);
    tl.to(salonImg, { scale: 1, duration: 0.34 }, 0.66);

    // aparece el indicador "Scroll to enter"
    gsap.to(hint.children, { opacity: 1, duration: 0.9, delay: 0.3 });   // (se anima a los hijos para no chocar con el scroll)
    gsap.set(skip, { visibility: 'visible' });
    gsap.to(skip, { opacity: 1, duration: 0.8, delay: 0.5 });

    prepararAutoAvance();
    ScrollTrigger.refresh();
  }

  /* ───────────── 💧 Si no hay scroll en 4 s, la escena avanza sola ───────────── */
  function cancelarAuto() {
    clearTimeout(autoTimer);
    if (autoTween) { autoTween.kill(); autoTween = null; }
  }
  function prepararAutoAvance() {
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) {
      window.addEventListener(ev, function (e) {
        if (e.target === skip) return;
        cancelarAuto();
      }, { passive: true });
    });
    if (reduceMotion) return;   // ♿ quien prefiere menos movimiento controla el scroll a mano
    autoTimer = setTimeout(function () {
      if (window.scrollY > 4) return;
      autoTween = gsap.to(window, {
        scrollTo: { y: st.end, autoKill: true },
        duration: CONFIG.autoAvanceDuracion, ease: 'power1.inOut'
      });
    }, CONFIG.autoAvanceSeg * 1000);
  }

  /* ───────────── ⏭️ Botón Skip: salta directo al Hero ───────────── */
  skip.addEventListener('click', function () {
    cancelarAuto();
    gsap.to(window, { scrollTo: { y: st ? st.end : 0 }, duration: reduceMotion ? 0.01 : 1.1, ease: 'power2.inOut' });
  });

  // el logo del header lleva arriba (al Hero)
  $('.header-logo').addEventListener('click', function (e) {
    e.preventDefault();
    gsap.to(window, { scrollTo: { y: st ? st.end : 0 }, duration: 0.9, ease: 'power2.inOut' });
  });
})();
