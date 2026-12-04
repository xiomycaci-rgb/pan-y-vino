/* 💬 Asistente "Ask Pan y Vino" — respuestas por chips y palabras clave; abre el panel Reserve (js/reserve.js) */
(function () {
  var TYPING_MS = 600;
  var R = {
    hours: "We're open Tuesday to Saturday from 16:00 to 00:00 (closed Sun & Mon) at Pikk 34, Old Town Tallinn.",
    menu: 'We pair South American & European wines with traditional Peruvian ceviche, tequeños, chupe de camarones, tapas and grill.',
    book: "I'd love to help you with that! Opening our table reservation panel now...",
    tasting: 'Yes! We host intimate wine nights and private group tastings in our Candlelit Hall or Courtyard.',
    bookBtn: 'Happy to help you book a table — it only takes a moment.',
    fallback: "I'm not sure about that one — try hours, menu, wine or booking, or message us on WhatsApp +372 525 8517."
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
  function action(label) {
    var b = el('button', 'pyv-act', label); b.type = 'button';
    b.addEventListener('click', function () { closeChat(false); openReserve(); });
    log.appendChild(b); scroll();
  }
  function reply(key) {
    busy = true;
    var dots = el('div', 'pyv-msg pyv-msg--bot pyv-typing'); dots.innerHTML = '<i></i><i></i><i></i>'; dots.setAttribute('aria-label', 'typing');
    log.appendChild(dots); scroll();
    setTimeout(function () {
      dots.remove(); say(R[key] || R.fallback, 'bot');
      if (key === 'tasting') action('Reserve for a group →');
      if (key === 'bookBtn') action('Open Reservation Panel →');
      busy = false;
      if (key === 'book') setTimeout(function () { closeChat(false); openReserve(); }, 700);
    }, TYPING_MS);
  }
  function detect(q) {
    q = q.toLowerCase();
    if (/\b(book|reserv\w*|table)\b/.test(q)) return 'bookBtn';
    if (/(hour|open|close|address|where|location|pikk)/.test(q)) return 'hours';
    if (/(courtyard|patio|tasting|private|group|event)/.test(q)) return 'tasting';
    if (/(menu|ceviche|food|dish|eat|tapas|wine|vino)/.test(q)) return q.indexOf('wine') > -1 && !/(menu|ceviche|food|dish)/.test(q) ? 'tasting' : 'menu';
    return 'fallback';
  }

  CHIPS.forEach(function (c) {
    var b = el('button', 'pyv-chip', c.t); b.type = 'button';
    b.addEventListener('click', function () { if (busy) return; say(c.t, 'me'); reply(c.k); });
    chips.appendChild(b);
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault(); var q = input.value.trim(); if (!q || busy) return;
    input.value = ''; say(q, 'me'); reply(detect(q));
  });
  pill.addEventListener('click', function () { if (!pill.hasAttribute('data-reserve')) openChat(); });
  root.querySelector('.pyv-chat__x').addEventListener('click', function () { closeChat(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('is-open') && !document.documentElement.classList.contains('rsv-open')) closeChat(); });
})();
