/* ==========================================================================
   Peruvian Terminal · Sección 4 · La carta · Puertas de embarque
   - Pestañas (andenes) accesibles: flechas, Inicio/Fin, foco itinerante. En móvil la fila se
     desliza con el dedo y la pestaña activa se centra sola.
   - Acordeón: cada fila se abre/cierra al pulsarla (aria-expanded), sin ventanas ni modales.
   - Split-flap: al entrar la sección en pantalla y al cambiar de andén, las filas giran
     (el movimiento vive en css/carta.css; aquí solo se lanza). Con prefers-reduced-motion
     no hay giro: el panel aparece completo al instante.
   Todo el texto ya está en el HTML: si este script no cargara, la carta se lee igual.
   ========================================================================== */
(function () {
  "use strict";

  var carta = document.querySelector("[data-carta]");
  if (!carta) return;

  var tabsBox = carta.querySelector("[data-tabs]");
  var tabs = [].slice.call(carta.querySelectorAll('[role="tab"]'));
  var panels = [].slice.call(carta.querySelectorAll('[role="tabpanel"]'));
  var reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  function reduced() { return reduceQuery.matches; }

  /* Las filas empiezan "de canto" hasta que les toca girar (sin esto, nada se oculta) */
  carta.classList.add("is-ready");

  /* ------------------------------------------------------------------
     Split-flap
     ------------------------------------------------------------------ */
  function flip(panel) {
    if (!panel) return;
    panel.classList.remove("is-flip");
    if (reduced()) { panel.classList.add("is-flip"); return; }    // el CSS ya no anima: todo visible
    void panel.offsetWidth;                                       // reinicia la animación
    panel.classList.add("is-flip");
  }

  var board = carta.querySelector("[data-board]");
  var entered = false;
  function activePanel() { return carta.querySelector(".carta__panel.is-active"); }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries, obs) {
      if (!entries[0].isIntersecting || entered) return;
      entered = true; obs.disconnect();
      flip(activePanel());
    }, { threshold: 0.12 }).observe(board);
  } else {
    entered = true; flip(activePanel());
  }

  /* ------------------------------------------------------------------
     Acordeón
     ------------------------------------------------------------------ */
  function setRow(row, open) {
    var btn = row.querySelector(".row__btn");
    row.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) warmImage(row);
  }
  function warmImage(row) {                                       // la foto empieza a cargar antes de abrir del todo
    var img = row.querySelector(".row__photo img");
    if (img && img.loading === "lazy") img.loading = "eager";
  }
  function dropBrokenPhoto(img) {                                 // sin imagen rota: se queda solo el texto
    var fig = img.closest(".row__photo");
    var body = img.closest(".row__body");
    if (fig) fig.remove();
    if (body) body.classList.remove("row__body--img");
  }
  [].forEach.call(carta.querySelectorAll(".row__photo img"), function (img) {
    img.addEventListener("error", function () { dropBrokenPhoto(img); });
    if (img.complete && img.naturalWidth === 0 && img.currentSrc) dropBrokenPhoto(img);
  });

  carta.addEventListener("click", function (e) {
    var btn = e.target.closest(".row__btn");
    if (!btn || !carta.contains(btn)) return;
    var row = btn.closest(".row");
    setRow(row, btn.getAttribute("aria-expanded") !== "true");
  });
  carta.addEventListener("pointerover", function (e) {
    var btn = e.target.closest && e.target.closest(".row__btn");
    if (btn) warmImage(btn.closest(".row"));
  });
  carta.addEventListener("focusin", function (e) {
    var btn = e.target.closest && e.target.closest(".row__btn");
    if (btn) warmImage(btn.closest(".row"));
  });

  /* ------------------------------------------------------------------
     Pestañas
     ------------------------------------------------------------------ */
  function centerTab(tab) {                                       // desplaza solo la fila de pestañas, no la página
    if (!tabsBox || tabsBox.scrollWidth <= tabsBox.clientWidth + 1) return;
    var left = tab.offsetLeft - (tabsBox.clientWidth - tab.offsetWidth) / 2;
    tabsBox.scrollTo({ left: left, behavior: reduced() ? "auto" : "smooth" });
  }

  function select(i, opts) {
    opts = opts || {};
    var tab = tabs[i];
    if (!tab) return;
    var same = tab.getAttribute("aria-selected") === "true";
    tabs.forEach(function (t, k) {
      var on = k === i;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach(function (p, k) {
      var on = k === i;
      p.classList.toggle("is-active", on);
      if (!on) {
        p.classList.remove("is-flip");
        [].forEach.call(p.querySelectorAll(".row.is-open"), function (r) { setRow(r, false); });
      }
    });
    centerTab(tab);
    if (opts.focus) tab.focus({ preventScroll: true });
    if (!same) { flip(panels[i]); document.dispatchEvent(new CustomEvent("pt:carta-tab", { detail: { index: i } })); }   // la mascota cambia de gesto solo aquí
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () { select(i); });
    tab.addEventListener("keydown", function (e) {
      var n = tabs.length, to = -1;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") to = (i + 1) % n;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") to = (i - 1 + n) % n;
      else if (e.key === "Home") to = 0;
      else if (e.key === "End") to = n - 1;
      if (to < 0) return;
      e.preventDefault();
      select(to, { focus: true });
    });
  });
})();
