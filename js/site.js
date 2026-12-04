/* ==========================================================================
   Peruvian Terminal · Secciones 2 y 3
   - Insignia de estado con la hora de Tallin (se actualiza cada minuto)
   - Cabecera: se oculta al bajar más de 80 px y vuelve al subir 1 px
   - Selector de idioma: las letras giran 0,25 s antes de cambiar de página
   - Menú móvil accesible (foco atrapado, Esc, bloqueo de scroll)
   - Portada: efectos ligados al scroll e inclinación de la mascota
   Sin JavaScript todo el contenido sigue ahí como texto.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var lang = (root.lang || "en").slice(0, 2);
  var reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  function reduced() { return reduceQuery.matches; }

  /* ------------------------------------------------------------------
     1 · Insignia de estado (hora de Tallin)
     Horario: lunes a viernes 11:00–17:00 · sábados 12:00–17:00 · domingo cerrado
     ------------------------------------------------------------------ */
  var HOURS = { 1: [11, 17], 2: [11, 17], 3: [11, 17], 4: [11, 17], 5: [11, 17], 6: [12, 17] };
  var DAYS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  var TEXT = {
    en: {
      open: "Open now · closes at {t}",
      today: "Opens today at {t}",
      tomorrow: "Closed · opens tomorrow at {t}",
      monday: "Closed · opens Monday at {t}"
    },
    es: {
      open: "Abierto ahora · cerramos a las {t}",
      today: "Abrimos hoy a las {t}",
      tomorrow: "Cerrado · abrimos mañana a las {t}",
      monday: "Cerrado · abrimos el lunes a las {t}"
    }
  };

  var tallinnFmt = null;
  try {
    tallinnFmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Tallinn", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
    });
  } catch (e) { /* navegador sin Intl con zonas horarias: la insignia queda oculta */ }

  function tallinnNow(date) {
    var out = {};
    tallinnFmt.formatToParts(date).forEach(function (p) { out[p.type] = p.value; });
    return { dow: DAYS[out.weekday], mins: parseInt(out.hour, 10) * 60 + parseInt(out.minute, 10) };
  }
  function hhmm(h) { return (h < 10 ? "0" : "") + h + ":00"; }

  function statusFor(date) {
    var n = tallinnNow(date);
    var h = HOURS[n.dow];
    if (h) {
      if (n.mins >= h[0] * 60 && n.mins < h[1] * 60) return { state: "open", key: "open", t: hhmm(h[1]) };
      if (n.mins < h[0] * 60) return { state: "soon", key: "today", t: hhmm(h[0]) };
    }
    // Cerrado: sábado tarde y domingo → el lunes; lunes a viernes tarde → mañana
    if (n.dow === 0 || n.dow === 6) return { state: "closed", key: "monday", t: hhmm(HOURS[1][0]) };
    return { state: "closed", key: "tomorrow", t: hhmm(HOURS[n.dow + 1][0]) };
  }

  var statusEl = document.getElementById("status");
  function renderStatus() {
    if (!statusEl || !tallinnFmt) return;
    var s = statusFor(new Date());
    var dict = TEXT[lang] || TEXT.en;
    statusEl.dataset.state = s.state;
    statusEl.querySelector(".status__text").textContent = dict[s.key].replace("{t}", s.t);
    statusEl.hidden = false;
  }
  if (statusEl && tallinnFmt) {
    renderStatus();
    // Se actualiza solo cada minuto, alineado con el cambio de minuto
    setTimeout(function tick() {
      renderStatus();
      setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
    }, 60000 - (Date.now() % 60000) + 50);
  }

  /* ------------------------------------------------------------------
     2 · Cabecera: ocultar al bajar, mostrar al subir
     ------------------------------------------------------------------ */
  var header = document.getElementById("site-header");
  var lastY = window.pageYOffset || 0;
  var menuOpen = false;

  function updateHeader(y) {
    if (!header) return;
    if (reduced() || menuOpen) { header.classList.remove("is-hidden"); lastY = y; return; }
    if (y > 80 && y > lastY) header.classList.add("is-hidden");
    else if (y < lastY) header.classList.remove("is-hidden");
    lastY = y;
  }

  /* ------------------------------------------------------------------
     3 · Portada: efectos ligados al scroll + inclinación de la mascota
     ------------------------------------------------------------------ */
  var hero = document.querySelector("[data-hero]");
  var heroCopy = document.querySelector("[data-hero-copy]");
  var heroGreca = document.querySelector("[data-hero-greca]");
  var mascotScroll = document.querySelector("[data-mascot-scroll]");
  var mascotTilt = document.querySelector("[data-mascot-tilt]");

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  function updateHero(y) {
    if (!hero) return;
    if (reduced()) {
      if (heroCopy) heroCopy.style.opacity = "";
      if (heroGreca) heroGreca.style.transform = "";
      if (mascotScroll) mascotScroll.style.transform = "";
      return;
    }
    var vh = window.innerHeight || 800;
    if (y > vh * 1.5) return;                       // ya no se ve: no hace falta seguir calculando
    // La greca inferior va a la mitad de la velocidad del scroll
    if (heroGreca) heroGreca.style.transform = "translate3d(0," + (y * 0.5).toFixed(1) + "px,0)";
    // La mascota sube a un 30 %
    if (mascotScroll) mascotScroll.style.transform = "translate3d(0," + (-y * 0.3).toFixed(1) + "px,0)";
    // El titular se desvanece entre 0 y 60 vh de scroll
    if (heroCopy) heroCopy.style.opacity = (1 - clamp(y / (vh * 0.6), 0, 1)).toFixed(3);
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.pageYOffset || 0;
      updateHeader(y);
      updateHero(y);
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  updateHero(window.pageYOffset || 0);

  // Inclinación de la mascota: hasta 6° hacia el cursor, con retardo de 0,2 s (transición en CSS)
  if (mascotTilt && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    hero.addEventListener("pointermove", function (e) {
      if (reduced()) return;
      var r = mascotTilt.getBoundingClientRect();
      var dx = (e.clientX - (r.left + r.width / 2)) / Math.max(r.width, 1);
      mascotTilt.style.transform = "rotate(" + clamp(dx * 6, -6, 6).toFixed(2) + "deg)";
    });
    hero.addEventListener("pointerleave", function () { mascotTilt.style.transform = ""; });
  }

  /* ------------------------------------------------------------------
     4 · Selector de idioma: las letras giran 0,25 s y se carga la página
     ------------------------------------------------------------------ */
  document.querySelectorAll("a.lang__opt[href]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (a.getAttribute("aria-current") === "true") { e.preventDefault(); return; }
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      if (reduced()) return;
      e.preventDefault();
      a.classList.add("is-flipping");
      setTimeout(function () { window.location.href = a.href; }, 250 + 30);
    });
  });
  document.querySelectorAll(".lang__opt.is-soon").forEach(function (el) {
    el.addEventListener("click", function (e) { e.preventDefault(); });
  });

  /* ------------------------------------------------------------------
     5 · Menú móvil (accesible)
     ------------------------------------------------------------------ */
  var burger = document.getElementById("menu-toggle");
  var panel = document.getElementById("mobile-menu");
  var desktopQuery = window.matchMedia("(min-width: 1100px)");

  function setMenu(open) {
    if (!burger || !panel || open === menuOpen) return;
    menuOpen = open;
    root.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", open ? burger.dataset.labelClose : burger.dataset.labelOpen);
    if (open) {
      panel.removeAttribute("inert");
      panel.setAttribute("aria-hidden", "false");
      header.classList.remove("is-hidden");
      var first = panel.querySelector("a[href]");
      if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 60);
    } else {
      panel.setAttribute("inert", "");
      panel.setAttribute("aria-hidden", "true");
    }
  }

  if (burger && panel) {
    panel.setAttribute("inert", "");
    panel.setAttribute("aria-hidden", "true");

    burger.addEventListener("click", function () {
      setMenu(!menuOpen);
      if (!menuOpen) burger.focus();
    });

    // Al elegir un enlace del panel, se cierra
    panel.addEventListener("click", function (e) {
      if (e.target.closest("a[href^='#']")) setMenu(false);
    });

    document.addEventListener("keydown", function (e) {
      if (!menuOpen) return;
      if (e.key === "Escape") { setMenu(false); burger.focus(); return; }
      if (e.key !== "Tab") return;
      // Foco atrapado entre el botón y el panel
      var items = [burger].concat([].slice.call(panel.querySelectorAll("a[href]:not(.is-soon)")));
      var i = items.indexOf(document.activeElement);
      if (e.shiftKey && (i <= 0)) { e.preventDefault(); items[items.length - 1].focus(); }
      else if (!e.shiftKey && (i === items.length - 1)) { e.preventDefault(); items[0].focus(); }
    });

    var onDesktop = function () { if (desktopQuery.matches) setMenu(false); };
    if (desktopQuery.addEventListener) desktopQuery.addEventListener("change", onDesktop);
    else if (desktopQuery.addListener) desktopQuery.addListener(onDesktop);
  }
})();
