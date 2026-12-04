/* ==========================================================================
   Peruvian Terminal · Sección 6 · Nuestra historia
   Ordenador (≥ 768 px, sin reducir movimiento): 500 vh con escenario fijo. El avión recorre la ruta
   sincronizado con el scroll (0–100 %), las 5 paradas se activan a 0/25/50/75/100 %, y de 90 a 100 %
   llega el clímax (mascota, logotipo, greca alrededor de la pantalla, fondo terracota y botón).
   Móvil (< 768 px): línea vertical terracota que se dibuja con el scroll + entrada suave por tarjeta.
   Reducir movimiento o sin JS: lista estática (no se añade ninguna clase).
   Navegación: puntos laterales y flechas ↑/↓ ←/→ (salto suave de 0,8 s).
   ========================================================================== */
(function () {
  "use strict";

  var sec = document.querySelector("[data-story]");
  if (!sec || sec.hasAttribute("data-static")) return;

  var track = sec.querySelector("[data-track]");
  var stage = sec.querySelector("[data-stage]");
  var map = sec.querySelector("[data-map]");
  var route = sec.querySelector("[data-route]");
  var solid = sec.querySelector("[data-solid]");
  var plane = sec.querySelector("[data-plane]");
  var mascot = sec.querySelector("[data-mascot]");
  var frame = sec.querySelector("[data-frame]");
  var wrap = sec.querySelector("[data-cards]");
  var mks = [].slice.call(sec.querySelectorAll("[data-mk]"));
  var cards = [].slice.call(sec.querySelectorAll("[data-card]"));
  var dots = [].slice.call(sec.querySelectorAll("[data-go]"));
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var wide = window.matchMedia("(min-width: 768px)");

  var MAP_W = 1600, MAP_H = 900, HOLD = 0.9;      // HOLD: el 100 % se alcanza al 90 % del recorrido (queda un tramo final de pausa)
  var mode = "", sc = 1, ox = 0, oy = 0, routeLen = 0, ticking = false;
  var observer = null, tween = null, jumping = false, jumpTimer = 0, climax = false, last = -1;

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  /* ------------------------------ modos ------------------------------ */
  function setMode() {
    var m = reduce.matches ? "" : (wide.matches ? "a" : "b");
    if (m === mode) return;
    mode = m;
    if (observer) { observer.disconnect(); observer = null; }
    sec.classList.remove("is-a", "is-b", "is-in", "is-climax", "is-landed");
    clearInline();
    cards.forEach(function (c) { c.classList.remove("is-in", "is-cur", "is-past"); });
    mks.forEach(function (k) { k.classList.remove("is-on"); });
    climax = false; last = -1;
    if (m === "a") startA();
    else if (m === "b") startB();
  }
  function clearInline() {
    [map, plane, mascot].forEach(function (e) { if (e) e.removeAttribute("style"); });
    mks.forEach(function (e) { e.removeAttribute("style"); });
    cards.forEach(function (e) { e.style.removeProperty("--px"); e.style.removeProperty("--py"); });
    if (solid) solid.style.strokeDashoffset = "";
    if (frame) frame.style.removeProperty("--a");
    if (wrap) wrap.style.removeProperty("--vp");
    stage.style.removeProperty("--s");
  }

  /* ------------------------------ A · ordenador ------------------------------ */
  function startA() {
    sec.classList.add("is-a");
    routeLen = route.getTotalLength();
    layout();
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return;
        sec.classList.add("is-in");               // 0,0 s: título y subtítulo suben, aparece el mapa, se dibuja la línea punteada
        observer.disconnect(); observer = null;
        update();
      }, { rootMargin: "0px 0px -35% 0px" });
      observer.observe(track);
    } else { sec.classList.add("is-in"); }
    update();
  }

  /* El lienzo de 1600 × 900 se escala para cubrir el escenario (y deja ver como mínimo 1250 u. de ancho) */
  function layout() {
    var w = stage.clientWidth, h = stage.clientHeight;
    sc = Math.max(w / MAP_W, h / MAP_H);
    if (w / sc < 1250) sc = w / 1250;
    ox = (w - MAP_W * sc) / 2; oy = (h - MAP_H * sc) / 2;
    stage.style.setProperty("--s", sc.toFixed(4));
    map.style.cssText = "left:" + ox + "px;top:" + oy + "px;width:" + (MAP_W * sc) + "px;height:" + (MAP_H * sc) + "px";
    mks.forEach(function (k) {
      k.style.left = (ox + k.getAttribute("data-x") * sc) + "px";
      k.style.top = (oy + k.getAttribute("data-y") * sc) + "px";
    });
    cards.forEach(function (c) {
      c.style.setProperty("--px", (ox + parseFloat(c.style.getPropertyValue("--cx")) * sc) + "px");
      c.style.setProperty("--py", (oy + parseFloat(c.style.getPropertyValue("--cy")) * sc) + "px");
    });
  }

  function span() { return Math.max(1, (track.offsetHeight - window.innerHeight) * HOLD); }
  function progress() { return clamp(-track.getBoundingClientRect().top / span(), 0, 1); }

  function placeMascot(x, y) { mascot.style.left = x + "px"; mascot.style.top = y + "px"; }

  function update() {
    ticking = false;
    if (mode === "b") return updateB();
    if (mode !== "a") return;
    var p = progress(), inView = sec.classList.contains("is-in");

    /* Avión: sigue la curva y mira siempre hacia delante (tangente) */
    var len = routeLen * p;
    var pt = route.getPointAtLength(len);
    var a = route.getPointAtLength(Math.max(0, len - 2)), b = route.getPointAtLength(Math.min(routeLen, len + 2));
    var ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    var px = ox + pt.x * sc, py = oy + pt.y * sc;
    plane.style.transform = "translate(" + px + "px," + py + "px) rotate(" + ang + "deg)";
    solid.style.strokeDashoffset = String(1 - p);   // detrás del avión, la punteada pasa a línea sólida terracota

    /* Paradas: 0, 25, 50, 75 y 100 % */
    var reached = -1;
    for (var i = 0; i < 5; i++) {
      var on = inView && p >= i / 4 - 0.0005;
      if (on) reached = i;
      if (mks[i].classList.contains("is-on") !== on) mks[i].classList.toggle("is-on", on);
    }
    cards.forEach(function (c, i) {
      c.classList.toggle("is-cur", i === reached);
      c.classList.toggle("is-past", i < reached);
    });
    dots.forEach(function (d, i) { d.classList.toggle("is-active", i === Math.max(0, reached)); });

    /* Clímax: 90 – 100 % */
    var now = p >= 0.9;
    frame.style.setProperty("--a", (clamp((p - 0.9) / 0.1, 0, 1) * 360).toFixed(1) + "deg");   // greca ligada al último 10 %
    sec.classList.toggle("is-landed", p >= 0.985);
    if (now !== climax) { climax = now; sec.classList.toggle("is-climax", now); jump(now, px, py); }
    else if (!jumping) restMascot(px, py);
  }

  /* La mascota viaja junto al avión y, en el clímax, salta al marcador final (0,7 s) */
  function restMascot(px, py) {
    if (climax) { var e = mks[4]; placeMascot(parseFloat(e.style.left), parseFloat(e.style.top) - 74); }
    else placeMascot(px, py - 36);
  }
  function jump(toEnd, px, py) {
    mascot.classList.add("is-jump"); jumping = true;
    var e = mks[4];
    if (toEnd) placeMascot(parseFloat(e.style.left), parseFloat(e.style.top) - 74); else placeMascot(px, py - 36);
    clearTimeout(jumpTimer);
    jumpTimer = setTimeout(function () { mascot.classList.remove("is-jump"); jumping = false; update(); }, 740);
  }

  /* ------------------------------ B · móvil ------------------------------ */
  function startB() {
    sec.classList.add("is-b");
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); observer.unobserve(en.target); } });
      }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
      cards.forEach(function (c) { observer.observe(c); });
    } else { cards.forEach(function (c) { c.classList.add("is-in"); }); }
    updateB();
  }
  function updateB() {
    var r = wrap.getBoundingClientRect();
    wrap.style.setProperty("--vp", clamp(window.innerHeight * 0.65 - r.top, 0, r.height) + "px");
  }

  /* ------------------------------ navegación ------------------------------ */
  function goTo(i) {
    if (mode !== "a") return;
    var top = track.getBoundingClientRect().top + window.pageYOffset;
    var target = Math.round(top + (i / 4) * span() + (i === 0 ? 0 : 2));
    var from = window.pageYOffset, t0 = null, dur = 800;
    cancelTween();
    function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function step(ts) {
      if (t0 === null) t0 = ts;
      var k = clamp((ts - t0) / dur, 0, 1);
      window.scrollTo({ top: from + (target - from) * ease(k), left: 0, behavior: "instant" });   // "instant" evita que el scroll suave global frene el salto
      tween = k < 1 ? requestAnimationFrame(step) : null;
    }
    tween = requestAnimationFrame(step);
  }
  function cancelTween() { if (tween) { cancelAnimationFrame(tween); tween = null; } }

  dots.forEach(function (d) { d.addEventListener("click", function () { goTo(parseInt(d.getAttribute("data-go"), 10)); }); });
  ["wheel", "touchstart"].forEach(function (ev) { window.addEventListener(ev, cancelTween, { passive: true }); });

  document.addEventListener("keydown", function (e) {
    if (mode !== "a" || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var t = e.target;
    if (t && (/^(input|textarea|select)$/i.test(t.tagName) || t.isContentEditable)) return;
    var dir = (e.key === "ArrowDown" || e.key === "ArrowRight") ? 1 : (e.key === "ArrowUp" || e.key === "ArrowLeft") ? -1 : 0;
    if (!dir) return;
    var r = track.getBoundingClientRect();
    if (r.top > 1 || r.bottom < window.innerHeight - 1) return;       // solo con el escenario fijo en pantalla
    var q = progress() * 4;
    var idx = dir > 0 ? Math.floor(q + 0.02) + 1 : Math.ceil(q - 0.02) - 1;
    if (idx < 0 || idx > 4) return;                                   // en los extremos el teclado sigue su curso normal
    e.preventDefault();
    goTo(idx);
  });

  /* ------------------------------ eventos ------------------------------ */
  function request() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", function () { if (mode === "a") layout(); request(); }, { passive: true });
  [reduce, wide].forEach(function (q) { (q.addEventListener ? q.addEventListener.bind(q, "change") : q.addListener.bind(q))(setMode); });

  setMode();
})();
