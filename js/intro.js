/* ==========================================================================
   Peruvian Terminal · Intro = la casita
   La intro es la foto real de la casita (css/scene.css lleva todo el movimiento). Este script:
   - decide el encuadre (la cámara arranca cerca del cartel y se aleja hasta la casita entera)
   - lanza la escena cuando la foto está lista, y la nieve (canvas)
   - mueve la casita muy poco con el ratón (parallax mínimo)
   - balancea las puertas y las abre solo (o con clic / toque / rueda / tecla); la cámara entra a la portada
   - Saltar (botón) y Esc: van directo a la portada en 0,25 s
   - recordar que ya se vio en esta sesión (sessionStorage) y devolver el foco al contenido
   El <head> decide si se muestra (clase "has-intro" en <html>).
   ========================================================================== */
(function () {
  "use strict";

  var SESSION_KEY = "pt-intro";
  var SKIP_MS = 250;                      // Saltar / Esc
  var OPEN_ALLOWED_MS = 1000;             // la cámara termina de alejarse en ~1 s: una acción antes de eso abre justo al terminar
  var NUDGE_MS = 1400;                    // las puertas se mecen un poco
  var AUTO_OPEN_MS = 2200;                // y se abren solas a los 2,2 s (desde que arranca la escena)
  var REVEAL_AFTER_OPEN_MS = 1100;        // la portada arranca cuando las puertas ya están casi abiertas
  var OPEN_TOTAL_MS = 3700;               // puertas (1,4 s) + zoom (hasta 2,4 s) + la casita se desvanece (hasta 3,6 s)
  var RATIO = 1.4267;                     // 1177 / 825
  var DOOR = { x1: 0.37128, x2: 0.69584, y1: 0.37576, y2: 0.84848 };   // hueco de las puertas en la foto
  var SIGN = { cx: 0.488, cy: 0.16 };     // centro del cartel en la foto
  var SIGN_TOP = 0.118, SIGN_W = 0.246;   // arriba del cartel y su ancho, en % de la foto
  var START_SIGN_W = 0.5;                 // el cartel ocupa hasta este % del ancho al empezar (si cabe)
  var PULL_BACK = 0.85;                   // pantallas anchas: un poquito más atrás que "cubrir" la pantalla (1 = más cerca, 0.9 = más lejos)
  var MAX_START_SCALE = 1.4;              // tope del acercamiento inicial (la foto tiene 1177 px)

  var root = document.documentElement;
  var scene = document.getElementById("scene");
  if (!scene) return;

  var page = document.getElementById("page");
  var main = document.getElementById("main");
  var skipBtn = scene.querySelector("[data-scene-skip]");
  var cam = scene.querySelector("[data-cam]");
  var world = scene.querySelector("[data-world]");
  var imgs = [].slice.call(scene.querySelectorAll(".scene__frame, .scene__leaf"));
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var finished = false, revealed = false, opened = false, running = false, skipped = false;
  var runAt = 0;
  var timers = [];
  var snow = null;
  var pointerRaf = 0, tx = 0, ty = 0, cx = 0, cy = 0;
  var EVENTS = ["wheel", "touchstart", "touchmove", "pointerdown", "click", "keydown"];

  function later(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }

  // Arranca las animaciones de la cabecera y la portada
  function reveal() {
    if (revealed) return;
    revealed = true;
    root.classList.add("intro-reveal");
  }

  // Sin la clase del <head> (ya vista) o con "reducir movimiento": no hay escena
  if (!root.classList.contains("has-intro") || reduceMotion) {
    if (reduceMotion && root.classList.contains("has-intro")) {
      try { sessionStorage.setItem(SESSION_KEY, "1"); } catch (e) { /* almacenamiento bloqueado */ }
      root.classList.remove("has-intro");
      root.classList.add("intro-done");
      reveal();
    }
    scene.remove();
    return;
  }

  // Mientras dura la escena el contenido no recibe foco ni clics (sigue en el HTML)
  if (page) page.setAttribute("inert", "");
  if (skipBtn) skipBtn.focus({ preventScroll: true });
  root.classList.add("scene-on");

  /* ------------------------------------------------------------------ nieve */
  function makeSnow(canvas) {
    var ctx = canvas.getContext("2d");
    var flakes = [], w = 0, h = 0, dpr = 1, raf = 0, last = 0, running = false;

    function resize() {
      dpr = 1;                                                    // nieve ligera: no hace falta más resolución
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      var n = Math.round(Math.min(90, Math.max(40, (w * h) / 16000)));
      while (flakes.length < n) flakes.push(spawn(true));
      flakes.length = n;
    }
    function spawn(anywhere) {
      var depth = Math.random();                                  // 0 lejos · 1 cerca
      return {
        x: Math.random() * w, y: anywhere ? Math.random() * h : -10,
        r: 1 + depth * 2.6, vy: 28 + depth * 70, sway: 8 + Math.random() * 18,
        ph: Math.random() * 6.28, sp: 0.4 + Math.random() * 0.8, a: 0.55 + depth * 0.4
      };
    }
    function frame(t) {
      if (!running) return;
      var dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.shadowBlur = 0;
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.vy * dt; f.ph += f.sp * dt;
        var x = f.x + Math.sin(f.ph) * f.sway;
        if (f.y > h + 10) { flakes[i] = f = spawn(false); f.x = Math.random() * w; }
        ctx.globalAlpha = f.a;
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, 6.2832); ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    }
    return {
      start: function () { resize(); window.addEventListener("resize", resize); running = true; last = performance.now(); raf = requestAnimationFrame(frame); },
      stop: function () { running = false; cancelAnimationFrame(raf); window.removeEventListener("resize", resize); }
    };
  }

  /* ------------------------------------------------------------------ encuadre */
  // Acercamiento inicial al cartel para que se lea grande; en pantallas estrechas ya se lee y no hace falta.
  function frame() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var portrait = vw / vh < 0.9;                                  // móvil vertical: la casita se ve entera
    var W, H, left, top;
    if (portrait) {
      W = vw * 1.38; H = W / RATIO;
      left = vw / 2 - 0.51 * W;
      top = vh * 0.46 - H / 2;                                     // centrada, con cielo arriba y nieve abajo
    } else {
      W = Math.max(vw * 1.03, vh * RATIO) * PULL_BACK; H = W / RATIO;   // un poco más atrás que "cubrir" la pantalla
      left = vw / 2 - 0.51 * W;
      // El cartel SIEMPRE entero (con margen arriba) y, si cabe, las puertas hasta abajo
      var margin = Math.max(vh * 0.045, 24);
      var lo = margin - SIGN_TOP * H;                              // más arriba, se corta el cartel
      var hi = vh * 0.97 - DOOR.y2 * H;                            // más abajo, se pierde el pie de las puertas
      top = Math.max(lo, Math.min(hi, 0));
      top = Math.min(0, Math.max(top, vh - H));                    // sin huecos abajo si la foto es más alta que la pantalla
    }
    scene.classList.toggle("scene--fit", portrait);
    scene.classList.toggle("scene--pull", !portrait);
    scene.style.setProperty("--w", W.toFixed(1) + "px");
    scene.style.setProperty("--left", left.toFixed(1) + "px");
    scene.style.setProperty("--top", top.toFixed(1) + "px");

    // La cámara arranca cerca del cartel para que se lea grande
    var signY = top + SIGN.cy * H;
    var signW = SIGN_W * W;
    var maxS = portrait ? 2.6 : MAX_START_SCALE;
    var s0 = Math.min(maxS, Math.max(1, (START_SIGN_W * vw) / signW), (0.9 * vw) / signW);
    var dy0 = 0;
    if (s0 > 1.04) {
      var want = vh * 0.3 - signY;                                 // el cartel, hacia el tercio superior
      if (portrait) {
        dy0 = want;
      } else {
        var maxDown = SIGN.cy * H * (s0 - 1) - top;                // sin dejar un hueco arriba
        dy0 = Math.max(0, Math.min(want, maxDown));
      }
    } else {
      s0 = 1;
    }
    scene.style.setProperty("--s0", s0.toFixed(3));
    scene.style.setProperty("--dy0", dy0.toFixed(1) + "px");
  }
  frame();
  window.addEventListener("resize", frame);

  /* ------------------------------------------------------------------ parallax mínimo */
  function onPointerMove(e) {
    if (e.pointerType && e.pointerType !== "mouse") return;
    tx = (e.clientX / window.innerWidth - 0.5) * 2;
    ty = (e.clientY / window.innerHeight - 0.5) * 2;
    if (!pointerRaf) pointerRaf = requestAnimationFrame(parallax);
  }
  function parallax() {
    pointerRaf = 0;
    cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
    cam.style.transform = "translate3d(" + (-cx * 9).toFixed(2) + "px," + (-cy * 5).toFixed(2) + "px,0)";
    if (!opened && (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002)) pointerRaf = requestAnimationFrame(parallax);
  }
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  snow = makeSnow(scene.querySelector("[data-snow]"));
  snow.start();

  /* ------------------------------------------------------------------ arranque */
  // La escena arranca cuando la foto está lista, para que no se pierda el encendido del cartel
  function run() {
    if (running || finished) return;
    running = true;
    runAt = performance.now();
    root.classList.add("scene-run");
    later(function () { if (!opened) root.classList.add("doors-nudge"); }, NUDGE_MS);
    later(openDoors, AUTO_OPEN_MS);
    EVENTS.forEach(function (ev) { window.addEventListener(ev, onUserOpen, { passive: true }); });
  }
  // Carga limpia: fondo #12100E y las fotos con opacity 0 hasta que cargan (onLoad); nunca se ven cajas grises
  function shown(im) { im.classList.add("is-loaded"); }
  imgs.forEach(function (im) {
    if (im.complete && im.naturalWidth > 0) shown(im);
    else { im.addEventListener("load", function () { shown(im); }); im.addEventListener("error", function () { shown(im); }); }
  });
  var pending = imgs.filter(function (im) { return !(im.complete && im.naturalWidth > 0); });
  if (pending.length) {
    Promise.all(pending.map(function (im) { return im.decode ? im.decode() : Promise.resolve(); })).then(run, run);
    later(function () { imgs.forEach(shown); run(); }, 1500);   // red de seguridad: si una foto tarda, la escena sigue
  } else {
    run();
  }

  /* ------------------------------------------------------------------ abrir */
  function onUserOpen(e) {
    if (e.type === "keydown" && (e.key === "Tab" || e.key === "Escape" || e.key === "Esc")) return;
    if (e.target && e.target.closest && e.target.closest("[data-scene-skip]")) return;
    var wait = OPEN_ALLOWED_MS - (performance.now() - runAt);
    if (wait > 0) later(openDoors, wait); else openDoors();
  }

  function openDoors() {
    if (opened || finished) return;
    opened = true;
    EVENTS.forEach(function (ev) { window.removeEventListener(ev, onUserOpen); });
    window.removeEventListener("pointermove", onPointerMove);

    // Se congela la deriva de la cámara donde esté, para que no pegue un salto
    var cs = getComputedStyle(cam);
    cam.style.scale = cs.scale === "none" ? "1.025" : cs.scale;

    // El zoom lleva el centro de las puertas al centro de la pantalla y las hace cubrirla entera
    root.classList.remove("doors-nudge");
    root.classList.add("scene-opening", "doors-open");
    var r = world.getBoundingClientRect();
    var vw = window.innerWidth, vh = window.innerHeight;
    var dcx = r.left + r.width * (DOOR.x1 + DOOR.x2) / 2, dcy = r.top + r.height * (DOOR.y1 + DOOR.y2) / 2;
    var dw = r.width * (DOOR.x2 - DOOR.x1), dh = r.height * (DOOR.y2 - DOOR.y1);
    scene.style.setProperty("--tx", (vw / 2 - dcx).toFixed(1) + "px");
    scene.style.setProperty("--ty", (vh / 2 - dcy).toFixed(1) + "px");
    // El hueco llega a casi todo el ancho (quedan a los lados las rendijas de las puertas) y cubre el alto
    scene.style.setProperty("--s", Math.max((0.95 * vw) / dw, (1.05 * vh) / dh).toFixed(3));

    later(reveal, REVEAL_AFTER_OPEN_MS);
    later(function () { if (snow) snow.stop(); }, 1200);
    // Termina cuando la casita ya se ha desvanecido de verdad (si el navegador va lento, se espera);
    // el temporizador solo es una red de seguridad
    scene.addEventListener("animationend", function (e) {
      if (e.target === scene && e.animationName === "scene-out") finish();
    });
    later(finish, OPEN_TOTAL_MS + 3000);
  }

  /* ------------------------------------------------------------------ saltar */
  function skip() {
    if (finished || opened || skipped) return;
    skipped = true;
    root.classList.add("scene-skip");
    later(reveal, SKIP_MS * 0.4);
    later(finish, SKIP_MS);
  }
  function onKey(e) { if (e.key === "Escape" || e.key === "Esc") skip(); }
  if (skipBtn) skipBtn.addEventListener("click", skip);
  document.addEventListener("keydown", onKey);

  /* ------------------------------------------------------------------ fin */
  function finish() {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout);
    document.removeEventListener("keydown", onKey);
    window.removeEventListener("resize", frame);
    window.removeEventListener("pointermove", onPointerMove);
    EVENTS.forEach(function (ev) { window.removeEventListener(ev, onUserOpen); });
    if (pointerRaf) cancelAnimationFrame(pointerRaf);
    reveal();
    if (snow) snow.stop();

    try { sessionStorage.setItem(SESSION_KEY, "1"); } catch (e) { /* almacenamiento bloqueado */ }

    var hadFocus = scene.contains(document.activeElement) ||
                   document.activeElement === document.body ||
                   document.activeElement === null;

    root.classList.remove("has-intro", "scene-on", "scene-run", "doors-open", "doors-nudge", "scene-skip");
    root.classList.add("intro-done");
    if (skipped) root.classList.add("intro-skipped");
    if (page) page.removeAttribute("inert");
    if (scene.parentNode) scene.remove();
    // "scene-opening" se queda: fija el retraso del sello de la mascota mientras dura su animación
    later(function () { root.classList.remove("scene-opening"); }, 2500);

    if (hadFocus && main) main.focus({ preventScroll: true });
    window.dispatchEvent(new CustomEvent("intro:done", { detail: { skipped: skipped } }));
  }

  // Red de seguridad
  later(finish, 12000);
})();
