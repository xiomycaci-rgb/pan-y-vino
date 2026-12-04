/* ==========================================================================
   Peruvian Terminal · Mascota acompañante
   - Una única expresión por sección; en La Carta cambia SOLO al cambiar de pestaña / Andén (no al pasar por
     las filas, ni en hover, ni al abrir platos). Cada cambio: fundido de 0,25 s + saltito de 8 px.
   - Hero: arranca "estampada" en el sello del pollo y, al hacer scroll, viaja a su posición guía.
   - Nuestra historia: se oculta como guía (en esa sección acompaña al avión) y vuelve al salir.
   - Boleto: salto alegre de 10 px cuando se arranca el talón (evento pt:tear).
   - Pie: al pulsar "Volver arriba" cruza la banda de greca de izquierda a derecha en 1,2 s (evento pt:top).
   - prefers-reduced-motion: fija, sin saltos ni parpadeo (el gesto cambia al instante).
   Es decoración: el contenedor lleva aria-hidden="true".
   ========================================================================== */
(function () {
  "use strict";

  var root = document.querySelector("[data-ptm]");
  if (!root) return;
  var doc = document.documentElement;
  var fly = root.querySelector(".ptm__fly");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var CARTA = ["hungry", "happy", "surprised", "wink", "savor", "toast"];   // Pollo · Tradición · Chaufa · Street food · Extras · Bebidas
  var BY_SECTION = { hero: "neutral", boleto: "charmed", reviews: "happy", visit: "love", footer: "love" };
  var SECTIONS = [
    ["hero", ".hero"], ["menu", "#menu"], ["boleto", "#boleto"], ["story", "#story"],
    ["reviews", "#reviews"], ["visit", "#visit"], ["footer", "#footer"]
  ].map(function (s) { return { id: s[0], sel: s[1] }; });

  var mood = "neutral", at = "hero", tab = 0, ready = false, running = false, hopTimer = 0, rafId = 0, runG = null;
  var stamp = document.querySelector(".postmark__mascot");

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  /* ----------------------------- expresión ----------------------------- */
  function hop(cls) {
    if (reduce.matches) return;
    root.classList.remove("is-hop", "is-hop10"); void root.offsetWidth;
    root.classList.add(cls || "is-hop");
    clearTimeout(hopTimer);
    hopTimer = setTimeout(function () { root.classList.remove("is-hop", "is-hop10"); }, 520);
  }
  function setMood(m) {
    if (m === mood) return;
    mood = m;
    root.setAttribute("data-mood", m);
    if (ready) hop("is-hop");
  }

  /* ----------------------------- sección actual ----------------------------- */
  function currentSection() {
    var line = window.innerHeight * 0.4, found = at;
    var ft = document.querySelector("#footer");
    if (ft && ft.getBoundingClientRect().top < window.innerHeight * 0.8) return "footer";     // el pie es corto: manda en cuanto asoma
    for (var i = 0; i < SECTIONS.length; i++) {
      var el = document.querySelector(SECTIONS[i].sel);
      if (!el) continue;
      var r = el.getBoundingClientRect();
      if (r.top <= line && r.bottom > line) { found = SECTIONS[i].id; break; }
    }
    return found;
  }
  function activeTab() {
    var t = document.querySelector('#menu [role="tab"][aria-selected="true"]');
    var all = t ? [].slice.call(t.parentNode.querySelectorAll('[role="tab"]')) : [];
    return t ? Math.max(0, all.indexOf(t)) : tab;
  }
  function sync() {
    at = currentSection();
    root.setAttribute("data-at", at);
    if (at === "story") root.setAttribute("data-hidden", ""); else root.removeAttribute("data-hidden");
    if (at === "menu") { tab = activeTab(); setMood(CARTA[tab] || "hungry"); }
    else if (at !== "story") setMood(BY_SECTION[at] || "neutral");
  }

  /* ----------------------------- Hero: de la estampa a su posición guía ----------------------------- */
  function morph() {
    if (running) return false;
    var t = clamp((window.pageYOffset || 0) / (window.innerHeight * 0.55), 0, 1);
    if (reduce.matches || !stamp || t >= 1) { fly.style.transform = ""; return false; }
    var G = root.getBoundingClientRect(), S = stamp.getBoundingClientRect();
    if (!G.width || !S.width) { fly.style.transform = ""; return false; }
    var e = 1 - Math.pow(1 - t, 3), k = 1 - e;
    var dx = (S.left + S.width / 2) - (G.left + G.width / 2), dy = (S.top + S.height / 2) - (G.top + G.height / 2);
    var sc = (S.width / G.width) * k + e;
    fly.style.transform = "translate(" + (dx * k).toFixed(1) + "px," + (dy * k).toFixed(1) + "px) scale(" + sc.toFixed(3) + ")";
    return true;
  }
  function loop() {
    rafId = 0;
    if (morph()) rafId = requestAnimationFrame(loop);        // solo corre mientras la mascota está en el Hero
  }
  function kick() { if (!rafId) rafId = requestAnimationFrame(loop); }

  /* ----------------------------- botón flotante Terminal Pass ----------------------------- */
  var fab = document.querySelector("[data-boleto-fab]");
  function syncFab() { root.classList.toggle("has-fab", !!(fab && fab.classList.contains("is-visible"))); }
  if (fab && "MutationObserver" in window) new MutationObserver(syncFab).observe(fab, { attributes: true, attributeFilter: ["class"] });

  /* ----------------------------- eventos de otras secciones ----------------------------- */
  document.addEventListener("pt:carta-tab", function (e) {
    tab = (e.detail && e.detail.index) || 0;
    if (at === "menu") setMood(CARTA[tab] || "hungry");
  });
  document.addEventListener("pt:tear", function () { hop("is-hop10"); });          // el talón del boleto se arranca
  document.addEventListener("pt:top", function () {                                   // "Volver arriba": cruza la greca en 1,2 s
    if (reduce.matches || !root.animate || running) return;
    var band = document.querySelector(".ft__band");
    if (!band) return;
    var G = root.getBoundingClientRect(), b = band.getBoundingClientRect();
    runG = G; running = true; fly.style.transform = "";
    var y = clamp(b.top + (b.height - G.height) / 2, 60, window.innerHeight - G.height - 8) - G.top;
    var x0 = -G.left - G.width - 24, x1 = window.innerWidth - G.left + 24;
    root.classList.add("is-running");
    var a = root.animate([{ transform: "translate(" + x0 + "px," + y + "px)" }, { transform: "translate(" + x1 + "px," + y + "px)" }], { duration: 1200, easing: "linear" });
    a.onfinish = a.oncancel = function () {
      running = false; root.classList.remove("is-running");
      root.classList.add("is-return"); setTimeout(function () { root.classList.remove("is-return"); }, 400);
      sync(); kick();
    };
  });

  /* ----------------------------- arranque ----------------------------- */
  var tick = false;
  function onScroll() { if (tick) return; tick = true; requestAnimationFrame(function () { tick = false; sync(); kick(); }); }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () { sync(); kick(); }, { passive: true });
  reduce.addEventListener ? reduce.addEventListener("change", function () { setStamp(); kick(); }) : reduce.addListener(function () { setStamp(); kick(); });

  function setStamp() { doc.classList.toggle("ptm-stamp", !!stamp && !reduce.matches); }

  function start() {
    syncFab(); sync(); setStamp();
    root.setAttribute("data-mood", mood);
    root.classList.add("is-on");
    morph(); kick();
    setTimeout(function () { ready = true; }, 400);       // el primer gesto no hace saltito
  }
  if (doc.classList.contains("intro-reveal")) start();
  else {
    var mo = new MutationObserver(function () { if (doc.classList.contains("intro-reveal")) { mo.disconnect(); start(); } });
    mo.observe(doc, { attributes: true, attributeFilter: ["class"] });
  }
})();
