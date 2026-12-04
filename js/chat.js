/* 💬 Asistente "Ask Pan y Vino" — respuestas por chips y palabras clave; abre el panel Reserve (js/reserve.js) */
(function () {
  var TYPING_MS = 600;
  var R = {
    en: {
      hours: "We're open Tuesday to Saturday from 16:00 to 00:00 (closed Sun & Mon) at Pikk 34, Old Town Tallinn.",
      menu: 'We pair South American & European wines with traditional Peruvian ceviche, tequeños, chupe de camarones, tapas and grill.',
      book: "I'd love to help you with that! Opening our table reservation panel now...",
      bookBtn: 'Happy to help you book a table — it only takes a moment.',
      tasting: 'Yes! We host intimate wine nights and private group tastings in our Candlelit Hall or Courtyard.',
      pairing: 'Our house favorite: Traditional Peruvian Ceviche paired with a crisp Sauvignon Blanc, or Peruvian Tequeños with a bold South American Malbec.',
      greet: 'Hola! Great to have you here. Would you like to book a candlelit table, check tonight\'s hours, or explore our Peruvian dishes & wines?',
      fallback: "I'd love to help with that! You can ask me about our opening hours, Peruvian menu, wine tastings, or book your table directly below — or message Tony on Instagram @panyvino_tallinn.",
      aGroup: 'Reserve for a group →', aOpen: 'Open Reservation Panel →', aMenu: 'Explore the Menu ↓', aRes: 'Reserve a table →'
    },
    es: {
      hours: 'Abrimos de martes a sábado de 16:00 a 00:00 (cerrado domingo y lunes) en Pikk 34, casco antiguo de Tallin.',
      menu: 'Maridamos vinos sudamericanos y europeos con ceviche peruano tradicional, tequeños, chupe de camarones, tapas y parrilla.',
      book: '¡Encantado de ayudarte! Abriendo ahora nuestro panel de reservas...',
      bookBtn: 'Con gusto te ayudo a reservar una mesa — solo toma un momento.',
      tasting: '¡Claro! Organizamos noches de vino íntimas y catas privadas para grupos en nuestro Salón a la luz de las velas o en el Patio.',
      pairing: 'Nuestro favorito de la casa: ceviche peruano tradicional con un Sauvignon Blanc fresco, o tequeños peruanos con un Malbec sudamericano con carácter.',
      greet: '¡Hola! Qué alegría tenerte aquí. ¿Quieres reservar una mesa a la luz de las velas, ver el horario de esta noche o explorar nuestros platos peruanos y vinos?',
      fallback: '¡Me encantaría ayudarte! Pregúntame por nuestro horario, la carta peruana, las catas de vino o reserva tu mesa aquí abajo — o escríbele a Tony en Instagram @panyvino_tallinn.',
      aGroup: 'Reservar para un grupo →', aOpen: 'Abrir panel de reservas →', aMenu: 'Ver la carta ↓', aRes: 'Reservar mesa →'
    }
  };
  var CHIPS = [
    { t: 'Opening hours & address', k: 'hours' },
    { t: 'Menu & Peruvian dishes', k: 'menu' },
    { t: 'Book a table now', k: 'book' },
    { t: 'Private wine tastings', k: 'tasting' }
  ];
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }

  var root = el('div', 'pyv-chat');
  root.innerHTML =
    '<button class="pyv-chat__pill" type="button" aria-expanded="false" aria-controls="pyv-win">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h10c0 5-1.5 8-5 8S7 8 7 3z"/><path d="M12 11v8M8.5 21h7"/></svg>' +
      '<span>Ask Pan y Vino</span><span class="pyv-chat__dot" aria-hidden="true"></span></button>' +
    '<section class="pyv-chat__win" id="pyv-win" role="dialog" aria-label="Pan y Vino assistant">' +
      '<div class="pyv-chat__head"><div class="pyv-chat__title">Pan y Vino<small>Virtual assistant · Pikk 34</small></div><button class="pyv-chat__x" type="button" aria-label="Close chat">&times;</button></div>' +
      '<div class="pyv-chat__log" aria-live="polite"></div>' +
      '<div class="pyv-chat__chips"></div>' +
      '<form class="pyv-chat__form"><input type="text" placeholder="Ask about hours, menu, wine…" aria-label="Your question" autocomplete="off" maxlength="120"><button type="submit" aria-label="Send">→</button></form>' +
    '</section>';
  document.body.appendChild(root);

  var pill = root.querySelector('.pyv-chat__pill'), win = root.querySelector('.pyv-chat__win'),
      log = root.querySelector('.pyv-chat__log'), chips = root.querySelector('.pyv-chat__chips'),
      form = root.querySelector('form'), input = form.querySelector('input'), greeted = false, busy = false;

  function scroll() { log.scrollTop = log.scrollHeight; }
  function say(txt, who) { var m = el('div', 'pyv-msg pyv-msg--' + who, txt); log.appendChild(m); scroll(); return m; }
  function openChat() {
    root.classList.add('is-open'); pill.setAttribute('aria-expanded', 'true');
    if (!greeted) { greeted = true; say('Hola! Welcome to Pan y Vino at Pikk 34. How can I help you tonight?', 'bot'); }
    setTimeout(function () { input.focus({ preventScroll: true }); }, 120);
  }
  function closeChat(focusPill) { root.classList.remove('is-open'); pill.setAttribute('aria-expanded', 'false'); if (focusPill !== false) pill.focus({ preventScroll: true }); }
  function openReserve() {                              // reutiliza el binding data-reserve de reserve.js
    pill.setAttribute('data-reserve', ''); pill.click(); pill.removeAttribute('data-reserve');
  }
  function goMenu() {
    closeChat(false);
    var a = document.querySelector('a[href="#menu"]');
    setTimeout(function () { if (a) a.click(); else { var m = document.getElementById('menu'); if (m) m.scrollIntoView({ behavior: 'smooth' }); } }, 250);
  }
  function action(label, fn) {
    var b = el('button', 'pyv-act', label); b.type = 'button';
    b.addEventListener('click', fn || function () { closeChat(false); openReserve(); });
    log.appendChild(b); scroll();
  }
  function reply(key, lang) {
    busy = true; var T = R[lang] || R.en;
    var dots = el('div', 'pyv-msg pyv-msg--bot pyv-typing'); dots.innerHTML = '<i></i><i></i><i></i>'; dots.setAttribute('aria-label', 'typing');
    log.appendChild(dots); scroll();
    setTimeout(function () {
      dots.remove(); say(T[key], 'bot');
      if (key === 'tasting') action(T.aGroup);
      if (key === 'bookBtn') action(T.aOpen);
      if (key === 'pairing') action(T.aMenu, goMenu);
      if (key === 'fallback') action(T.aRes);
      busy = false;
      if (key === 'book') setTimeout(function () { closeChat(false); openReserve(); }, 700);
    }, TYPING_MS);
  }
  function isES(q) { return /[¿¡áéíóúñ]/.test(q) || /\b(hola|buenas|buenos|horarios?|carta|reservar?|reserva|mesa|comer|vino|vinos|hambre|recomienda\w*|d[oó]nde|qu[eé]|c[oó]mo|cata|catas|abren|abierto|gracias|quiero|tienen)\b/.test(q); }
  function detect(raw) {
    var q = raw.toLowerCase(), lang = isES(q) ? 'es' : 'en', key;
    if (/\b(book|reserv\w*|table|mesa|booking)\b/.test(q)) key = 'bookBtn';
    else if (/\b(hours?|open|opening|close|closed|address|where|location|pikk|horarios?|abren|abierto|direcci[oó]n|d[oó]nde)\b/.test(q)) key = 'hours';
    else if (/\b(tastings?|private|group|courtyard|patio|events?|cata|catas|privad\w+|grupo)\b/.test(q)) key = 'tasting';
    else if (/\b(recommend\w*|wines?|vinos?|ceviche|hungry|eat|comer|hambre|recomienda\w*|tequeños|pair\w*|marida\w*)\b/.test(q)) key = 'pairing';
    else if (/\b(menu|food|dish\w*|carta|platos?|tapas|grill|parrilla)\b/.test(q)) key = 'menu';
    else if (/^\W*(hola|buenas|buenos|hi|hello|hey|good (morning|afternoon|evening)|hiya|saludos)\b/.test(q)) key = 'greet';
    else key = 'fallback';
    return { key: key, lang: lang };
  }

  CHIPS.forEach(function (c) {
    var b = el('button', 'pyv-chip', c.t); b.type = 'button';
    b.addEventListener('click', function () { if (busy) return; say(c.t, 'me'); reply(c.k, 'en'); });
    chips.appendChild(b);
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault(); var q = input.value.trim(); if (!q || busy) return;
    input.value = ''; say(q, 'me'); var d = detect(q); reply(d.key, d.lang);
  });
  pill.addEventListener('click', function () { if (!pill.hasAttribute('data-reserve')) openChat(); });
  root.querySelector('.pyv-chat__x').addEventListener('click', function () { closeChat(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('is-open') && !document.documentElement.classList.contains('rsv-open')) closeChat(); });
})();
