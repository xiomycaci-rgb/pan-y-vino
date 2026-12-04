/* ==========================================================================
   Peruvian Terminal · Sección 7 · Boleto Terminal
   - Lanza la secuencia de entrada cuando el 30 % de la sección entra en pantalla.
   - Clic/toque sobre el boleto: el talón se arranca (el enlace se abre solo, es un <a target="_blank">)
     y a los 1,5 s vuelve a su sitio. Sonido de papel rasgándose de 0,3 s con Web Audio (sin archivos).
   - Botón flotante: aparece pasados 120 vh de scroll y se esconde mientras se ve la sección.
   - Con prefers-reduced-motion no se añade .is-ready: boleto fijo, sin talón que se arranque ni sonido.
   Todo el texto ya está en el HTML: sin este script la sección se lee y el enlace funciona igual.

   Sonido: apagado por defecto; se enciende con el botón junto al selector de idioma (localStorage "pt-sound" = "on").
   ========================================================================== */
(function () {
  "use strict";

  var section = document.querySelector("[data-boleto]");
  if (!section) return;

  var ticket = section.querySelector("[data-ticket]");
  var fab = document.querySelector("[data-boleto-fab]");
  var reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  function reduced() { return reduceQuery.matches; }

  /* ------------------------------------------------------------------
     Entrada: 0,0 s = cuando el 30 % de la sección entra en el viewport
     ------------------------------------------------------------------ */
  if (!reduced()) {
    section.classList.add("is-ready");
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries, obs) {
        if (!entries[0].isIntersecting) return;
        obs.disconnect();
        section.classList.add("is-in");
      }, { threshold: 0.3 }).observe(section);
    } else {
      section.classList.add("is-in");
    }
  }

  /* ------------------------------------------------------------------
     Sonido: papel rasgándose, 0,3 s (ruido filtrado con ráfagas rápidas)
     ------------------------------------------------------------------ */
  var audio;
  function soundOn() {                                    // apagado por defecto; lo enciende el botón de sonido (js/extras.js)
    if (document.documentElement.getAttribute("data-sound") === "off") return false;
    return !!(window.PT && window.PT.soundOn && window.PT.soundOn());
  }
  function playTear() {
    if (!soundOn()) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      audio = audio || new AC();
      if (audio.state === "suspended") audio.resume();
      var rate = audio.sampleRate, n = Math.floor(rate * 0.3);
      var buf = audio.createBuffer(1, n, rate), d = buf.getChannelData(0);
      var burst = 1, left = 0;
      for (var i = 0; i < n; i++) {
        if (left <= 0) {                                   // cada pocos ms cambia la "fibra" que se rompe
          burst = 0.2 + Math.random() * 0.8;
          left = Math.floor(rate * (0.002 + Math.random() * 0.007));
        }
        left--;
        var t = i / n;
        var env = Math.min(1, t / 0.04) * Math.pow(1 - t, 1.3);
        d[i] = (Math.random() * 2 - 1) * burst * env;
      }
      var src = audio.createBufferSource(); src.buffer = buf;
      var hp = audio.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 1400;
      var lp = audio.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 7500;
      var g = audio.createGain(); g.gain.value = 0.35;
      src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(audio.destination);
      src.start();
    } catch (e) { /* sin sonido: no pasa nada */ }
  }

  /* ------------------------------------------------------------------
     Talón: se arranca al hacer clic o tocar (el <a> abre trackingtable.com en pestaña nueva)
     ------------------------------------------------------------------ */
  var busy = false;
  function tearOff() {
    if (busy || reduced()) return;
    busy = true;
    ticket.classList.remove("is-back");
    ticket.classList.add("is-torn");
    playTear();
    document.dispatchEvent(new CustomEvent("pt:tear"));          // la mascota acompañante da un saltito alegre
    setTimeout(function () {                              // 1,5 s después: vuelve con un fundido
      ticket.classList.add("is-back");
      ticket.classList.remove("is-torn");
      setTimeout(function () { ticket.classList.remove("is-back"); busy = false; }, 560);
    }, 1500);
  }
  if (ticket) ticket.addEventListener("click", tearOff);

  /* ------------------------------------------------------------------
     Botón flotante
     ------------------------------------------------------------------ */
  if (fab) {
    var inView = false;
    function updateFab() {
      var past = (window.pageYOffset || document.documentElement.scrollTop || 0) > window.innerHeight * 1.2;
      fab.classList.toggle("is-visible", past && !inView);
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        updateFab();
      }, { threshold: 0 }).observe(section);
    }
    window.addEventListener("scroll", updateFab, { passive: true });
    window.addEventListener("resize", updateFab, { passive: true });
    updateFab();
  }
})();
