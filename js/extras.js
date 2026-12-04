/* ==========================================================================
   Peruvian Terminal · extras globales (js/extras.js)
   - G2 barra de progreso (0 → 100 % con el scroll)
   - G4 revelado suave de títulos y párrafos ([data-rv])
   - Sección 9: "Volver arriba" (0,8 s) con la mascota cruzando en 1,2 s
   - G5 pasaporte de sellos (0/4): un sello por cada plato de La Carta que se despliega por primera vez
   - G7 sonido opcional (apagado por defecto) con Web Audio: clic de tablero y golpe de sello
       · el papel rasgado del boleto vive en js/boleto.js y obedece el mismo interruptor
   - G8 huevo de Pascua: 3 clics en menos de 1 s sobre el logo → 24 ajíes durante 2 s
   Todo respeta prefers-reduced-motion. localStorage siempre dentro de try/catch.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  function reduced() { return reduceQuery.matches; }

  /* ------------------------------------------------------------------
     G7 · Sonido (window.PT: lo usan también otros scripts)
     ------------------------------------------------------------------ */
  var PT = window.PT = window.PT || {};
  var soundMem = false;
  PT.soundOn = function () {
    try { return localStorage.getItem("pt-sound") === "on"; } catch (e) { return soundMem; }
  };
  var ctx = null;
  function audio() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = ctx || new AC(); if (ctx.state === "suspended") ctx.resume(); return ctx; } catch (e) { return null; }
  }
  PT.play = function (name) {
    if (!PT.soundOn()) return;
    var a = audio(); if (!a) return;
    try {
      var t = a.currentTime, o, g;
      if (name === "tick") {                               // clic de tablero
        o = a.createOscillator(); g = a.createGain();
        o.type = "square"; o.frequency.value = 1700;
        g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
        o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.04);
      } else if (name === "thump") {                       // golpe de sello: golpe grave + soplido corto
        o = a.createOscillator(); g = a.createGain();
        o.type = "sine"; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.14);
        g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.2);
        var n = Math.floor(a.sampleRate * 0.06), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
        for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
        var s = a.createBufferSource(), lp = a.createBiquadFilter(), g2 = a.createGain();
        s.buffer = buf; lp.type = "lowpass"; lp.frequency.value = 900; g2.gain.value = 0.25;
        s.connect(lp); lp.connect(g2); g2.connect(a.destination); s.start(t);
      }
    } catch (e) { /* sin sonido: no pasa nada */ }
  };
  var sndBtns = [].slice.call(document.querySelectorAll("[data-sound-toggle]"));
  function paintSound() {
    var on = PT.soundOn();
    sndBtns.forEach(function (b) {
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.title = on ? b.getAttribute("data-on") : b.getAttribute("data-off");
    });
  }
  PT.setSound = function (on) {
    soundMem = !!on;
    try { localStorage.setItem("pt-sound", on ? "on" : "off"); } catch (e) { /* sin almacenamiento */ }
    paintSound();
    if (on) PT.play("tick");
  };
  sndBtns.forEach(function (b) { b.addEventListener("click", function () { PT.setSound(!PT.soundOn()); }); });
  paintSound();

  // Clic de tablero al pulsar filas y pestañas de La Carta
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest(".row__btn, .carta__tab")) PT.play("tick");
  });

  /* ------------------------------------------------------------------
     G2 · Progreso de lectura
     ------------------------------------------------------------------ */
  var bar = document.querySelector("[data-progress]");
  var pTick = false;
  function progress() {
    pTick = false;
    if (!bar) return;
    var max = Math.max(1, root.scrollHeight - window.innerHeight);
    bar.style.setProperty("--p", Math.min(1, Math.max(0, (window.pageYOffset || 0) / max)).toFixed(4));
  }
  window.addEventListener("scroll", function () { if (!pTick) { pTick = true; requestAnimationFrame(progress); } }, { passive: true });
  window.addEventListener("resize", progress, { passive: true });
  progress();

  /* ------------------------------------------------------------------
     G4 · Revelado de textos
     ------------------------------------------------------------------ */
  var rv = [].slice.call(document.querySelectorAll("[data-rv]"));
  if ("IntersectionObserver" in window && !reduced()) {
    var rvo = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("is-seen"); rvo.unobserve(x.target); } });
    }, { threshold: 0.2 });
    rv.forEach(function (el) { rvo.observe(el); });
  } else rv.forEach(function (el) { el.classList.add("is-seen"); });

  /* Enlaces legales todavía sin página */
  [].forEach.call(document.querySelectorAll("a[data-pending]"), function (a) {
    a.addEventListener("click", function (e) { e.preventDefault(); });
  });

  /* ------------------------------------------------------------------
     Sección 9 · Volver arriba: la página sube en 0,8 s; la mascota acompañante (js/mascot.js) cruza en 1,2 s
     ------------------------------------------------------------------ */
  var topBtn = document.querySelector("[data-top]");
  var scrolling = false;
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function goTop() {
    if (reduced()) { window.scrollTo(0, 0); return; }
    if (scrolling) return;
    scrolling = true;
    var y0 = window.pageYOffset || 0, t0 = performance.now();
    var prev = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";                          // sin el suavizado del navegador
    (function step(now) {
      var k = Math.min(1, (now - t0) / 800);
      window.scrollTo(0, Math.round(y0 * (1 - ease(k))));
      if (k < 1) requestAnimationFrame(step);
      else { root.style.scrollBehavior = prev; scrolling = false; }
    })(t0);
    document.dispatchEvent(new CustomEvent("pt:top"));          // la mascota acompañante cruza la banda de greca en 1,2 s
  }
  if (topBtn) topBtn.addEventListener("click", goTop);

  /* ------------------------------------------------------------------
     G5 · Pasaporte de sellos
     ------------------------------------------------------------------ */
  var pp = document.querySelector("[data-pp]");
  if (pp) {
    var pill = pp.querySelector("[data-pp-pill]"), panel = pp.querySelector("[data-pp-panel]");
    var nEl = pp.querySelector("[data-pp-n]"), msg = pp.querySelector("[data-pp-msg]"), toast = pp.querySelector("[data-pp-toast]");
    var slots = [].slice.call(pp.querySelectorAll("[data-slot]"));
    var stamps = []; try { stamps = JSON.parse(pp.getAttribute("data-stamps")); } catch (e) {}
    var tpl = pp.getAttribute("data-count") || "{n}/4";
    var hintHtml = pp.querySelector("[data-pp-hint]").innerHTML, doneHtml = pp.querySelector("[data-pp-done]").innerHTML;
    var state = { dishes: [] };
    try { var raw = JSON.parse(localStorage.getItem("pt-passport") || "null"); if (raw && Array.isArray(raw.dishes)) state.dishes = raw.dishes.slice(0, 4); } catch (e) {}
    var timer = 0;

    function save() { try { localStorage.setItem("pt-passport", JSON.stringify(state)); } catch (e) {} }
    function paint(newIdx) {
      var n = state.dishes.length;
      nEl.textContent = n + "/4";
      pill.setAttribute("title", tpl.replace("{n}", n));
      slots.forEach(function (s, i) {
        s.classList.toggle("is-on", i < n);
        s.style.setProperty("--r", ((i % 2 ? 6 : -8) + i) + "deg");
        s.classList.toggle("is-new", i === newIdx);
      });
      msg.innerHTML = n >= 4 ? doneHtml : hintHtml;
    }
    function setPanel(open) {
      panel.hidden = !open;
      pill.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) toast.classList.remove("is-on");
    }
    pill.addEventListener("click", function () { setPanel(panel.hidden); });
    pp.querySelector("[data-pp-close]").addEventListener("click", function () { setPanel(false); pill.focus(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) { setPanel(false); pill.focus(); } });

    function award(idx) {
      paint(idx);
      PT.play("thump");
      if (!reduced()) { pill.classList.remove("is-pulse"); void pill.offsetWidth; pill.classList.add("is-pulse"); }
      var parts = (stamps[idx] || "").split(" · ");
      toast.innerHTML = '<span class="pp__fly" aria-hidden="true">' + parts.join("<br>") + "</span><span>" + pp.getAttribute("data-stamped") + "</span>";
      if (panel.hidden) { toast.classList.add("is-on"); }
      clearTimeout(timer);
      timer = setTimeout(function () {
        toast.classList.remove("is-on");
        if (state.dishes.length >= 4 && idx === 3) setPanel(true);    // al completar los 4: mensaje final
      }, 2200);
    }

    document.addEventListener("click", function (e) {
      var btn = e.target.closest && e.target.closest(".carta .row__btn");
      if (!btn || btn.getAttribute("aria-expanded") !== "true") return;      // solo cuando se despliega
      if (state.dishes.length >= 4 || state.dishes.indexOf(btn.id) !== -1) return;
      state.dishes.push(btn.id); save();
      award(state.dishes.length - 1);
    });

    paint(-1);

    // Se aparta cuando se ve el pie de página (para no tapar sus botones)
    var ft0 = document.querySelector("[data-footer]");
    if (ft0 && "IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        var hide = en[0].isIntersecting;
        pp.classList.toggle("is-hidden", hide);
        if (hide) setPanel(false);
      }, { threshold: 0.35 }).observe(ft0);
    }
  }

  // El botón flotante del boleto también se aparta en el pie (si no, taparía "Volver arriba")
  var ft = document.querySelector("[data-footer]");
  if (ft && "IntersectionObserver" in window) {
    new IntersectionObserver(function (en) { root.classList.toggle("at-footer", en[0].isIntersecting); }, { threshold: 0.2 }).observe(ft);
  }

  /* ------------------------------------------------------------------
     G8 · Huevo de Pascua: 3 clics en menos de 1 s sobre el logo
     ------------------------------------------------------------------ */
  var egg = document.querySelector("[data-egg]");
  var brand = document.querySelector(".site-header .brand");
  var clicks = [], raining = false;
  var AJI = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 18C5 8 14 4 20 9c-4-1-7 1-8 5-1.5 4-5 5-9 4z" fill="#f08a1c"/><path d="M3 18C5 8 14 4 20 9c-3 0-5 .8-6.5 2.5C11 14 8 17 3 18z" fill="#fbb041"/><path d="M19 8.5c.5-3 2.6-4.6 4.2-4.7" stroke="#4fb36b" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>';
  function rain() {
    if (!egg || raining) return;
    raining = true;
    var html = "";
    for (var i = 0; i < 24; i++) {
      var d = (Math.random() * 0.6).toFixed(2);
      html += '<span class="egg__aji" style="left:' + (2 + Math.random() * 94).toFixed(1) + "%;--d:" + d + "s;--y:" + (8 + Math.random() * 78).toFixed(0) + "%;--spin:" + ((Math.random() < 0.5 ? -1 : 1) * (180 + Math.random() * 360)).toFixed(0) + 'deg;--r:' + ((Math.random() * 60 - 30) | 0) + 'deg">' + AJI + "</span>";
    }
    egg.classList.toggle("is-still", reduced());          // sin movimiento: aparecen y se desvanecen en su sitio
    egg.innerHTML = html;
    setTimeout(function () { egg.innerHTML = ""; raining = false; }, 2100);   // 0,6 s de escalón + 1,4 s de caída ≈ 2 s
  }
  if (brand && /^\/(en|es)\/?(index\.html)?$/.test(location.pathname)) {   // solo en la portada (en /story/ el logo sigue siendo un enlace)
    brand.addEventListener("click", function (e) {
      e.preventDefault();                                  // ya estamos en la portada: no recargar
      var now = Date.now();
      clicks = clicks.filter(function (t) { return now - t < 1000; });
      clicks.push(now);
      if (clicks.length >= 3) { clicks = []; rain(); return; }
      if (clicks.length === 1) window.scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" });
    });
  }
})();
