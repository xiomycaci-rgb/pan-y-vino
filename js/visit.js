/* ==========================================================================
   Peruvian Terminal · Visítanos
   - Resalta la fila de hoy en el horario (día según la hora de Tallin)
   - Entrada al 30 % de visibilidad (clase .is-in; el resto es CSS)
   - Marcador del local: crece al pasar el cursor o al tocar y destaca el cartel de ruta
   ========================================================================== */
(function () {
  "use strict";
  var sec = document.querySelector("[data-visit]");
  if (!sec) return;

  /* Día de hoy en Tallin */
  var DAYS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  function tallinnDay() {
    try {
      var w = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Tallinn", weekday: "short" }).format(new Date());
      return DAYS[w];
    } catch (e) { return new Date().getDay(); }
  }
  var rows = [].slice.call(sec.querySelectorAll("[data-hours] tr"));
  function mark() {
    var d = tallinnDay();
    rows.forEach(function (tr) {
      var on = (tr.getAttribute("data-days") || "").split(",").indexOf(String(d)) !== -1;
      tr.classList.toggle("is-today", on);
      if (on) tr.setAttribute("aria-current", "date"); else tr.removeAttribute("aria-current");
    });
  }
  mark();
  document.addEventListener("visibilitychange", function () { if (!document.hidden) mark(); });

  /* Entrada */
  var entered = false;
  function enter() { if (entered) return; entered = true; sec.classList.add("is-in"); }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        if (x.isIntersecting && (x.intersectionRatio >= 0.3 || x.intersectionRect.height >= window.innerHeight * 0.3)) enter();
      });
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.4] }).observe(sec);
  } else enter();

  /* Marcador: cursor o toque */
  var map = sec.querySelector("[data-map]"), pin = sec.querySelector("[data-pin]");
  if (map && pin) {
    var pinned = false;
    function hot(on) { map.classList.toggle("is-hot", on || pinned); }
    pin.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hot(true); });
    pin.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") hot(false); });
    pin.addEventListener("focus", function () { hot(true); });
    pin.addEventListener("blur", function () { hot(false); });
    pin.addEventListener("click", function () {
      pinned = !pinned;
      pin.setAttribute("aria-pressed", pinned ? "true" : "false");
      map.classList.toggle("is-hot", pinned);
    });
  }
})();
