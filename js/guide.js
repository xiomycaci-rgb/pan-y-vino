/* ==========================================================================
   Peruvian Terminal · Chaski, Guía de la Terminal (la mascota como asistente virtual, solo en español)
   100 % en el navegador: sin APIs ni servidores. Reconoce palabras clave (sin tildes ni mayúsculas),
   responde con un "escribiendo…" de 0,6 s y ofrece botones que llevan a la carta, a Visítanos o al Boleto.
   Los textos y las palabras clave viven en src/guide.json (la plantilla los inserta en la página).
   Teclado: Enter envía · Esc cierra y devuelve el foco al botón · el chat no bloquea la web.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.querySelector("[data-guide]");
  if (!root) return;
  var dataEl = root.querySelector("[data-gd-data]");
  var D;
  try { D = JSON.parse(dataEl.textContent); } catch (e) { return; }

  document.documentElement.classList.add("has-guide");           // la mascota sube para dejar sitio (css/mascot.css)

  var fab = root.querySelector("[data-gd-open]");
  var bubble = root.querySelector("[data-gd-bubble]");
  var win = root.querySelector("[data-gd-win]");
  var log = root.querySelector("[data-gd-log]");
  var form = root.querySelector("[data-gd-form]");
  var input = root.querySelector("[data-gd-input]");
  var closeBtn = root.querySelector("[data-gd-close]");
  var quick = [].slice.call(root.querySelectorAll("[data-gd-intent]"));
  var reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var TYPING_MS = 600;

  var isOpen = false, greeted = false, busy = false, queue = [], autoTimer = 0;

  /* ---------------------------------------------------------- utilidades */
  function norm(s) {
    return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
  }
  function scrollLog() { log.scrollTop = log.scrollHeight; }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------------------------------------------------------- mensajes */
  function avatar() {                                              // mini-avatar de la mascota junto a cada respuesta
    var a = el("span", "gd__ava");
    a.setAttribute("aria-hidden", "true");
    var img = document.createElement("img");
    img.src = D.avatar; img.alt = ""; img.width = 1104; img.height = 992;
    a.appendChild(img);
    return a;
  }
  function botRow(bubbleEl, extra) {                               // [avatar] [burbuja] y, debajo, el botón de acción
    var row = el("div", "gd__row gd__row--bot");
    var line = el("div", "gd__line");
    line.appendChild(avatar());
    line.appendChild(bubbleEl);
    row.appendChild(line);
    if (extra) row.appendChild(extra);
    return row;
  }
  function addUser(text) {
    var row = el("div", "gd__row gd__row--me");
    var b = el("p", "gd__msg gd__msg--me", text);
    var who = el("span", "sr-only", D.youName + ": ");
    b.insertBefore(who, b.firstChild);
    row.appendChild(b);
    log.appendChild(row);
    scrollLog();
  }
  function addTyping() {
    var b = el("p", "gd__msg gd__msg--bot gd__typing");
    b.setAttribute("role", "status");
    b.appendChild(el("span", "sr-only", D.typing + "…"));
    for (var i = 0; i < 3; i++) { var d = el("i", "gd__d"); d.setAttribute("aria-hidden", "true"); b.appendChild(d); }
    var row = botRow(b);
    log.appendChild(row);
    scrollLog();
    return row;
  }
  function botMessage(intent) {
    var b = el("p", "gd__msg gd__msg--bot");
    b.appendChild(el("span", "sr-only", D.botName + ": "));
    b.appendChild(document.createTextNode(intent.reply));
    var a = null;
    if (intent.action) {
      a = el("button", "gd__act", intent.action.label);
      a.type = "button";
      a.addEventListener("click", function () { goTo(intent.action); });
    }
    return botRow(b, a);
  }

  /* ---------------------------------------------------------- navegación */
  function goTo(target) {
    close(false);
    var id = target.go;
    var section = document.getElementById(id);
    if (!section) return;
    if (target.tab) {                                             // abre ese andén en la carta
      var tab = document.getElementById("tab-" + target.tab);
      if (tab && tab.getAttribute("aria-selected") !== "true") tab.click();
    }
    // Un instante después, para que el chat ya se haya cerrado y el panel de la carta ya tenga su alto final
    setTimeout(function () {
      section.scrollIntoView({ behavior: reduceQuery.matches ? "auto" : "smooth", block: "start" });
    }, 60);
  }

  /* ---------------------------------------------------------- respuestas */
  function matchIntent(text) {
    var t = norm(text), best = null, bestScore = 0;
    D.order.forEach(function (id) {
      var score = 0;
      D.intents[id].keys.forEach(function (k) {
        var re = new RegExp("(^|[^a-z0-9])" + norm(k).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
        if (re.test(t)) score++;
      });
      if (score > bestScore) { best = id; bestScore = score; }   // empate: gana el primero de la lista
    });
    return best;
  }

  function reply(id) {
    var intent = id ? D.intents[id] : { reply: D.fallback };
    busy = true;
    var typing = addTyping();
    setTimeout(function () {
      typing.remove();
      log.appendChild(botMessage(intent));
      scrollLog();
      busy = false;
      if (intent.autoGo) {                                         // Boleto Terminal: el chat se cierra y baja solo
        clearTimeout(autoTimer);
        autoTimer = setTimeout(function () { if (isOpen) goTo({ go: intent.autoGo }); }, D.autoCloseMs);
      }
      var next = queue.shift();
      if (next) next();
    }, TYPING_MS);
  }

  function ask(text, id) {
    addUser(text);
    var run = function () { reply(id); };
    if (busy) queue.push(run); else run();
  }

  function greet() {
    if (greeted) return;
    greeted = true;
    busy = true;
    var typing = addTyping();
    setTimeout(function () {
      typing.remove();
      var b = el("p", "gd__msg gd__msg--bot");
      b.appendChild(el("span", "sr-only", D.botName + ": "));
      b.appendChild(document.createTextNode(D.greeting));
      log.appendChild(botRow(b));
      scrollLog();
      busy = false;
      var next = queue.shift();
      if (next) next();
    }, TYPING_MS);
  }

  /* ---------------------------------------------------------- globito "¡Hola, pasajero! ✈" */
  var bubbleTimer = 0;
  function hideBubble() {
    clearTimeout(bubbleTimer);
    if (bubble) bubble.classList.remove("is-on");
    try { sessionStorage.setItem("pt-guide-hi", "1"); } catch (e) { /* sin almacenamiento: no pasa nada */ }
  }
  function startBubble() {
    var seen = false;
    try { seen = sessionStorage.getItem("pt-guide-hi") === "1"; } catch (e) { /* ignorar */ }
    if (!bubble || seen) return;
    bubbleTimer = setTimeout(function () { if (!isOpen) bubble.classList.add("is-on"); }, 1200);
  }
  // Se muestra cuando la intro ya terminó (entonces la web pone "intro-reveal" en <html>) y se retira al abrir el chat
  var htmlEl = document.documentElement;
  if (htmlEl.classList.contains("intro-reveal")) {
    startBubble();
  } else {
    var waitIntro = new MutationObserver(function () {
      if (htmlEl.classList.contains("intro-reveal")) { waitIntro.disconnect(); startBubble(); }
    });
    waitIntro.observe(htmlEl, { attributes: true, attributeFilter: ["class"] });
  }

  /* ---------------------------------------------------------- abrir / cerrar */
  function open() {
    if (isOpen) return;
    isOpen = true;
    win.hidden = false;
    root.classList.add("is-open");
    hideBubble();
    fab.setAttribute("aria-expanded", "true");
    greet();
    setTimeout(function () { input.focus({ preventScroll: true }); }, 30);
  }
  function close(refocus) {
    if (!isOpen) return;
    isOpen = false;
    clearTimeout(autoTimer);
    win.hidden = true;
    root.classList.remove("is-open");
    fab.setAttribute("aria-expanded", "false");
    if (refocus) fab.focus({ preventScroll: true });
  }

  fab.addEventListener("click", function () { isOpen ? close(true) : open(); });
  closeBtn.addEventListener("click", function () { close(true); });
  document.addEventListener("keydown", function (e) {
    if ((e.key === "Escape" || e.key === "Esc") && isOpen) close(true);
  });

  quick.forEach(function (btn) {
    btn.addEventListener("click", function () { ask(btn.getAttribute("data-gd-label"), btn.getAttribute("data-gd-intent")); });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text) return;
    input.value = "";
    ask(text, matchIntent(text));
  });

  /* ---------------------------------------------------------- convivir con el botón del Boleto
     Si el botón flotante del Boleto Terminal está visible, la Guía se coloca justo encima. */
  var bt = document.querySelector("[data-boleto-fab]");
  if (bt) {
    var sync = function () { root.classList.toggle("is-lifted", bt.classList.contains("is-visible")); };
    new MutationObserver(sync).observe(bt, { attributes: true, attributeFilter: ["class"] });
    sync();
  }
})();
