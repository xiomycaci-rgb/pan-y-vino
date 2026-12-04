/* ==========================================================================
   Peruvian Terminal · Reseñas · carrusel de boletos de embarque
   - 0,0 s = el 30 % de la sección entra en pantalla: título, puntuación que cuenta de 0,0 a su valor (0,2–1,0 s),
     estrellas que se rellenan y tarjetas que suben.
   - Ordenador (≥ 640 px): cada 6 s avanza una tarjeta a la izquierda en 0,6 s (transform). Se detiene al pasar el
     cursor, al enfocar con teclado o al pulsar una flecha, y no se reanuda hasta salir de la sección.
   - Móvil (< 640 px): se desliza con el dedo (scroll-snap), sin avance automático.
   - prefers-reduced-motion: sin entrada, sin avance automático y sin transiciones; flechas y enlaces siguen funcionando.
   Las tarjetas "clon" para el bucle se crean aquí (aria-hidden), no están en el HTML.
   ========================================================================== */
(function () {
  "use strict";

  var sec = document.querySelector("[data-reviews]");
  if (!sec) return;
  var car = sec.querySelector("[data-car]"), view = sec.querySelector("[data-view]"), track = sec.querySelector("[data-track]");
  var prev = sec.querySelector("[data-prev]"), next = sec.querySelector("[data-next]");
  var dots = [].slice.call(sec.querySelectorAll("[data-dot]"));
  var cards = [].slice.call(track.children);
  var N = cards.length;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var narrow = window.matchMedia("(max-width: 639px)");
  var num = sec.querySelector("[data-count]");

  var idx = 0, step = 0, clones = [], slide = false, timer = 0, paused = false, inView = false, moving = false;

  function visible() { return Math.max(1, parseInt(getComputedStyle(sec).getPropertyValue("--n"), 10) || 1); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  /* ----------------------------- modo ----------------------------- */
  function setMode() {
    var want = !narrow.matches;
    if (want === slide && track.dataset.n === String(visible())) { measure(); return; }
    teardown();
    slide = want;
    if (slide) {
      var n = visible();
      for (var i = 0; i < n; i++) {                           // clones para que cualquier tarjeta pueda ir la primera
        var c = cards[i % N].cloneNode(true);
        c.setAttribute("aria-hidden", "true"); c.removeAttribute("role"); c.setAttribute("data-clone", "");
        [].forEach.call(c.querySelectorAll("a,button"), function (e) { e.tabIndex = -1; });
        track.appendChild(c); clones.push(c);
      }
      track.dataset.n = String(n);
      sec.classList.add("is-slide");
      view.scrollLeft = 0;
      measure(); place(idx % N, false);
    }
    updateDots();
    schedule();
  }
  function teardown() {
    clones.forEach(function (c) { c.parentNode && c.parentNode.removeChild(c); });
    clones = []; delete track.dataset.n;
    sec.classList.remove("is-slide", "is-moving");
    track.style.transform = "";
  }
  function measure() {
    if (!slide) return;
    var gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 20;
    step = cards[0].getBoundingClientRect().width + gap;
    place(idx, false);
  }
  function place(i, animate) {
    idx = i;
    var anim = animate && !reduce.matches;
    sec.classList.toggle("is-moving", anim);
    track.style.transform = "translate3d(" + (-i * step) + "px,0,0)";
    updateDots();
  }
  function updateDots() {
    var a = slide ? ((idx % N) + N) % N : nearest();
    dots.forEach(function (d, i) { d.classList.toggle("is-active", i === a); });
  }
  function nearest() {
    var vr = view.getBoundingClientRect(), mid = vr.left + vr.width / 2, best = 0, bd = 1e9;
    cards.forEach(function (c, i) { var r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid); if (d < bd) { bd = d; best = i; } });
    return best;
  }

  /* ----------------------------- navegación ----------------------------- */
  function go(i, animate) {
    if (!slide) { var c = cards[((i % N) + N) % N]; view.scrollTo({ left: c.offsetLeft - (view.clientWidth - c.offsetWidth) / 2, behavior: reduce.matches ? "auto" : "smooth" }); return; }
    if (i < 0) { sec.classList.remove("is-moving"); place(N, false); void track.offsetWidth; i = N - 1; }   // hacia atrás desde la primera: salta al clon y retrocede
    place(i, animate !== false);
    if (i >= N) { var done = function () { track.removeEventListener("transitionend", done); clearTimeout(t); sec.classList.remove("is-moving"); place(i - N, false); }; var t = setTimeout(done, reduce.matches ? 0 : 700); track.addEventListener("transitionend", done); }
  }
  function stop() { paused = true; clearInterval(timer); timer = 0; }
  function schedule() {
    clearInterval(timer); timer = 0;
    if (!slide || reduce.matches || paused || !inView || N < 2) return;
    timer = setInterval(function () { go(idx + 1); }, 6000);
  }
  function release() { paused = false; schedule(); }

  prev.addEventListener("click", function () { stop(); go(slide ? idx - 1 : nearest() - 1); });
  next.addEventListener("click", function () { stop(); go(slide ? idx + 1 : nearest() + 1); });
  dots.forEach(function (d) { d.addEventListener("click", function () { stop(); go(parseInt(d.getAttribute("data-dot"), 10)); }); });
  car.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault(); stop();
    go(slide ? idx + (e.key === "ArrowRight" ? 1 : -1) : nearest() + (e.key === "ArrowRight" ? 1 : -1));
  });
  view.addEventListener("scroll", function () { if (!slide) updateDots(); }, { passive: true });

  /* Pausa: cursor encima o foco de teclado; no se reanuda hasta salir de la sección */
  car.addEventListener("mouseenter", stop);
  car.addEventListener("focusin", stop);
  sec.addEventListener("mouseleave", function () { if (!sec.contains(document.activeElement)) release(); });
  sec.addEventListener("focusout", function (e) { if (!sec.contains(e.relatedTarget) && !sec.matches(":hover")) release(); });

  /* ----------------------------- entrada ----------------------------- */
  function countUp() {
    if (!num) return;
    var target = parseFloat(num.getAttribute("data-value")), dec = num.getAttribute("data-dec") || ".";
    var fmt = function (v) { return v.toFixed(1).replace(".", dec); };
    var t0 = null;
    function frame(ts) {
      if (t0 === null) t0 = ts;
      var k = clamp((ts - t0 - 200) / 800, 0, 1), e = 1 - Math.pow(1 - k, 3);   // 0,2 – 1,0 s con entrada suave
      num.textContent = fmt(target * e);
      if (k < 1) requestAnimationFrame(frame); else num.textContent = fmt(target);
    }
    requestAnimationFrame(frame);
  }

  function start() {
    if (!reduce.matches) {
      sec.classList.add("is-ready");
      if (num) num.textContent = (0).toFixed(1).replace(".", num.getAttribute("data-dec") || ".");
    } else { sec.classList.add("is-ready"); }
    cards.forEach(function (c, i) { c.style.setProperty("--k", Math.min(i, visible() - 1)); });
    setMode();

    if (!("IntersectionObserver" in window)) { sec.classList.add("is-in"); if (!reduce.matches) countUp(); inView = true; schedule(); return; }
    new IntersectionObserver(function (es, obs) {              // 0,0 s = 30 % de la sección en pantalla
      if (!es[0].isIntersecting) return;
      obs.disconnect(); sec.classList.add("is-in"); if (!reduce.matches) countUp();
    }, { threshold: 0.3 }).observe(sec);
    new IntersectionObserver(function (es) {                    // el avance automático solo corre con la sección a la vista
      inView = es[0].isIntersecting;
      if (!inView) release(); else schedule();                  // al salir de la sección se vuelve a permitir el avance
      if (!inView) { clearInterval(timer); timer = 0; }
    }, { threshold: 0.2 }).observe(sec);
  }

  window.addEventListener("resize", function () { if (slide && track.dataset.n !== String(visible())) setMode(); else measure(); }, { passive: true });
  [narrow, reduce].forEach(function (q) { (q.addEventListener ? q.addEventListener.bind(q, "change") : q.addListener.bind(q))(function () { setMode(); schedule(); }); });
  start();
})();
