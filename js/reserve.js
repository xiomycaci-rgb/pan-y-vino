/* ════════════════════════════════════════════════════════
   PAN Y VINO · panel de reservas (demo)
   Se abre con cualquier elemento que tenga el atributo  data-reserve
   (botón Reserve del header y del menú móvil). Sin JavaScript, esos
   botones siguen abriendo WhatsApp porque conservan su href.
   ════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ⚙️ CONFIG · lo único que necesitas tocar */
  var CONFIG = {
    openDays: [2, 3, 4, 5, 6],                 // 0 = domingo … 6 = sábado  →  martes a sábado
    times: ['16:30', '18:00', '19:30', '21:00', '22:00'],
    guests: ['2', '3', '4', '6+'],
    ambiences: [
      { id: 'Candlelit Hall', desc: 'Stone walls, red candles and blue windows.' },
      { id: 'Courtyard',      desc: 'Garland lights under the trees.' }
    ],
    daysAhead: 90,                             // hasta cuántos días vista se puede reservar
    timeZone: 'Europe/Tallinn',                // para saber qué es "hoy" y qué horas ya pasaron
    address: 'Pikk 34, Old Town Tallinn',
    demoNote: 'Demo preview \u00b7 Connectable to TableOnline, DinnerBooking or WhatsApp'
  };

  var html = document.documentElement;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DOW = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
  var STEP_Q = ['How many of you?', 'Which day?', 'What time and where?', 'Who\u2019s the table for?'];
  var STEP_HINT = [
    'Tap the size of your group.',
    'We open Tuesday to Saturday.',
    'Pick a time and the ambience you prefer.',
    'Just two quick details and you\u2019re done.'
  ];

  /* ───────── fechas (todo en "día de Tallinn", sin líos de zona horaria) ───────── */
  function nowTz() {
    var p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: CONFIG.timeZone, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(function (x) { p[x.type] = +x.value; });
    return { y: p.year, m: p.month - 1, d: p.day, mins: p.hour * 60 + p.minute };
  }
  function utc(y, m, d) { return Date.UTC(y, m, d); }
  function dow(y, m, d) { return new Date(utc(y, m, d)).getUTCDay(); }
  function sameDay(a, b) { return a && b && a.y === b.y && a.m === b.m && a.d === b.d; }
  function toMins(t) { var s = t.split(':'); return +s[0] * 60 + +s[1]; }
  function longDate(dt) {
    return new Date(utc(dt.y, dt.m, dt.d)).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(',', '');
  }
  function shortDate(dt) {
    return new Date(utc(dt.y, dt.m, dt.d)).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).replace(',', '');
  }

  /* ───────── estado ───────── */
  var today = nowTz();
  var lastMins = toMins(CONFIG.times[CONFIG.times.length - 1]);
  var state, view, opener = null, lastStep = -1;

  function fresh() {
    today = nowTz();
    state = { step: 0, guests: null, date: null, time: null, amb: null, name: '', phone: '' };
    view = { y: today.y, m: today.m };
  }
  fresh();

  function isDayOpen(y, m, d) {
    if (CONFIG.openDays.indexOf(dow(y, m, d)) === -1) return false;
    var diff = Math.round((utc(y, m, d) - utc(today.y, today.m, today.d)) / 864e5);
    if (diff < 0 || diff > CONFIG.daysAhead) return false;
    if (diff === 0 && today.mins >= lastMins) return false;   // hoy ya no queda ninguna hora
    return true;
  }
  function isTimeOpen(t) {
    return !(state.date && sameDay(state.date, today) && toMins(t) <= today.mins);
  }

  /* ───────── DOM ───────── */
  var root = document.createElement('div');
  root.className = 'rsv';
  root.innerHTML =
    '<div class="rsv__backdrop" data-rsv-close></div>' +
    '<aside class="rsv__panel" role="dialog" aria-modal="true" aria-labelledby="rsv-title" tabindex="-1">' +
      '<div class="rsv__wizard" id="rsv-wizard">' +
        '<header class="rsv__head">' +
          '<p class="rsv__eyebrow">Pan y Vino \u00b7 Tallinn</p>' +
          '<h2 class="rsv__title" id="rsv-title">Reserve <em>your table</em></h2>' +
          '<ol class="rsv__steps" aria-hidden="true"><li></li><li></li><li></li><li></li></ol>' +
          '<button class="rsv__close" type="button" data-rsv-close aria-label="Close reservations"><svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M1 1l12 12M13 1L1 13"/></svg></button>' +
        '</header>' +
        '<div class="rsv__body">' +
          '<section class="rsv__step" data-step="0"><h3 class="rsv__q" tabindex="-1"></h3><p class="rsv__hint"></p><div class="rsv__chips" id="rsv-guests" role="group" aria-label="Number of guests"></div></section>' +
          '<section class="rsv__step" data-step="1" hidden><h3 class="rsv__q" tabindex="-1"></h3><p class="rsv__hint"></p><div class="rsv__cal"></div></section>' +
          '<section class="rsv__step" data-step="2" hidden><h3 class="rsv__q" tabindex="-1"></h3><p class="rsv__hint"></p>' +
            '<span class="rsv__label">Time</span><div class="rsv__chips rsv__chips--time" id="rsv-times" role="group" aria-label="Time"></div>' +
            '<span class="rsv__label">Ambience</span><div class="rsv__amb" id="rsv-amb" role="group" aria-label="Ambience"></div></section>' +
          '<section class="rsv__step" data-step="3" hidden><h3 class="rsv__q" tabindex="-1"></h3><p class="rsv__hint"></p>' +
            '<label class="rsv__field"><span>Name</span><input id="rsv-name" type="text" autocomplete="name" placeholder="Your name" maxlength="60"></label>' +
            '<label class="rsv__field"><span>Phone / WhatsApp</span><input id="rsv-phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+372 5xxx xxxx" maxlength="24"></label>' +
            '<p class="rsv__err" id="rsv-err" role="alert"></p></section>' +
        '</div>' +
        '<footer class="rsv__foot">' +
          '<p class="rsv__sum" id="rsv-sum" aria-live="polite"></p>' +
          '<div class="rsv__actions">' +
            '<button class="rsv__btn rsv__btn--ghost" type="button" id="rsv-back" hidden>Back</button>' +
            '<button class="rsv__btn rsv__btn--main" type="button" id="rsv-next">Continue</button>' +
          '</div>' +
        '</footer>' +
      '</div>' +
      '<div class="rsv__done" id="rsv-done" hidden>' +
        '<button class="rsv__close" type="button" data-rsv-close aria-label="Close"><svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M1 1l12 12M13 1L1 13"/></svg></button>' +
        '<p class="rsv__thanks">Reservation confirmed</p>' +
        '<h2 class="rsv__thanks-t" id="rsv-done-t" tabindex="-1">See you soon, <span id="p-first"></span></h2>' +
        '<article class="pass" aria-label="Reservation pass">' +
          '<div class="pass__band" aria-hidden="true"></div>' +
          '<div class="pass__top"><p class="pass__brand">Pan y Vino</p><p class="pass__sub">Peruvian wine bar</p><span class="pass__stamp" aria-hidden="true">Reserved</span></div>' +
          '<dl class="pass__rows">' +
            '<div class="is-wide"><dt>Guest</dt><dd id="p-name"></dd></div>' +
            '<div class="is-wide"><dt>Date</dt><dd id="p-date"></dd></div>' +
            '<div><dt>Time</dt><dd id="p-time"></dd></div>' +
            '<div><dt>Party</dt><dd id="p-guests"></dd></div>' +
            '<div class="is-wide"><dt>Ambience</dt><dd id="p-amb"></dd></div>' +
          '</dl>' +
          '<div class="pass__cut" aria-hidden="true"></div>' +
          '<div class="pass__addr"><p><small>Find us at</small>' + CONFIG.address.replace(', ', ',<br>') + '</p><span class="pass__code" aria-hidden="true"></span></div>' +
        '</article>' +
        '<p class="rsv__ref">Ref. <span id="p-ref"></span></p>' +
        '<div class="rsv__done-actions"><button class="rsv__btn rsv__btn--main" type="button" data-rsv-close>Done</button><button class="rsv__link" type="button" id="rsv-again">Make another reservation</button></div>' +
        '<p class="rsv__demo">' + CONFIG.demoNote + '</p>' +
      '</div>' +
    '</aside>';
  document.body.appendChild(root);

  var panel = root.querySelector('.rsv__panel');
  var $ = function (s) { return root.querySelector(s); };
  var steps = [].slice.call(root.querySelectorAll('.rsv__step'));
  var dots = [].slice.call(root.querySelectorAll('.rsv__steps li'));
  var btnNext = $('#rsv-next'), btnBack = $('#rsv-back'), sum = $('#rsv-sum');
  var inName = $('#rsv-name'), inPhone = $('#rsv-phone'), err = $('#rsv-err');

  steps.forEach(function (s, i) { s.querySelector('.rsv__q').textContent = STEP_Q[i]; s.querySelector('.rsv__hint').textContent = STEP_HINT[i]; });

  function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  /* ───────── pintado de cada paso ───────── */
  function renderGuests() {
    var box = $('#rsv-guests'); box.innerHTML = '';
    CONFIG.guests.forEach(function (g) {
      var b = mk('button', 'rsv__chip', g); b.type = 'button';
      b.setAttribute('aria-pressed', String(state.guests === g));
      b.setAttribute('aria-label', g === '6+' ? '6 or more guests' : g + ' guests');
      b.addEventListener('click', function () { state.guests = g; renderGuests(); update(); });
      box.appendChild(b);
    });
  }

  function renderCal() {
    var cal = $('.rsv__cal'); cal.innerHTML = '';
    var minM = today.y * 12 + today.m;
    var end = new Date(utc(today.y, today.m, today.d) + CONFIG.daysAhead * 864e5);
    var maxM = end.getUTCFullYear() * 12 + end.getUTCMonth();
    var cur = view.y * 12 + view.m;

    var head = mk('div', 'rsv__calhead');
    var prev = mk('button', 'rsv__nav'); prev.type = 'button'; prev.setAttribute('aria-label', 'Previous month'); prev.disabled = cur <= minM;
    prev.innerHTML = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 1L3 6l5 5"/></svg>';
    var next = mk('button', 'rsv__nav'); next.type = 'button'; next.setAttribute('aria-label', 'Next month'); next.disabled = cur >= maxM;
    next.innerHTML = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 1l5 5-5 5"/></svg>';
    prev.addEventListener('click', function () { view.m--; if (view.m < 0) { view.m = 11; view.y--; } renderCal(); focusNav(0); });
    next.addEventListener('click', function () { view.m++; if (view.m > 11) { view.m = 0; view.y++; } renderCal(); focusNav(1); });
    var h3 = mk('h3', null, MONTHS[view.m] + ' ' + view.y); h3.setAttribute('aria-live', 'polite');
    head.appendChild(prev); head.appendChild(h3); head.appendChild(next);
    cal.appendChild(head);

    var grid = mk('div', 'rsv__grid');
    DOW.forEach(function (d) { grid.appendChild(mk('div', 'rsv__dow', d)); });
    var offset = (dow(view.y, view.m, 1) + 6) % 7;                 // semana que empieza en lunes
    for (var i = 0; i < offset; i++) grid.appendChild(mk('span'));
    var total = new Date(utc(view.y, view.m + 1, 0)).getUTCDate();
    for (var d = 1; d <= total; d++) (function (d) {
      var dt = { y: view.y, m: view.m, d: d };
      var b = mk('button', 'rsv__day' + (sameDay(dt, today) ? ' rsv__day--today' : ''), String(d)); b.type = 'button';
      b.disabled = !isDayOpen(view.y, view.m, d);
      b.setAttribute('aria-pressed', String(sameDay(state.date, dt)));
      b.setAttribute('aria-label', longDate(dt) + (b.disabled ? ', not available' : ''));
      b.addEventListener('click', function () {
        state.date = dt;
        if (state.time && !isTimeOpen(state.time)) state.time = null;
        renderCal(); update();
      });
      grid.appendChild(b);
    })(d);
    cal.appendChild(grid);
    cal.appendChild(mk('p', 'rsv__calnote', 'Closed on Sundays and Mondays'));
  }
  function focusNav(i) {                                          // devuelve el foco a la flecha del mes
    var n = root.querySelectorAll('.rsv__nav'), t = n[i].disabled ? n[1 - i] : n[i];
    if (t && !t.disabled) t.focus();
  }

  function renderTimes() {
    var box = $('#rsv-times'); box.innerHTML = '';
    CONFIG.times.forEach(function (t) {
      var b = mk('button', 'rsv__chip', t); b.type = 'button';
      b.disabled = !isTimeOpen(t);
      b.setAttribute('aria-pressed', String(state.time === t));
      b.addEventListener('click', function () { state.time = t; renderTimes(); update(); });
      box.appendChild(b);
    });
    var amb = $('#rsv-amb'); amb.innerHTML = '';
    CONFIG.ambiences.forEach(function (a) {
      var b = mk('button', 'rsv__card'); b.type = 'button';
      b.appendChild(mk('strong', null, a.id)); b.appendChild(mk('span', null, a.desc));
      b.setAttribute('aria-pressed', String(state.amb === a.id));
      b.addEventListener('click', function () { state.amb = a.id; renderTimes(); update(); });
      amb.appendChild(b);
    });
  }

  /* ───────── navegación entre pasos ───────── */
  function stepValid(i) {
    if (i === 0) return !!state.guests;
    if (i === 1) return !!state.date;
    if (i === 2) return !!state.time && !!state.amb;
    return true;
  }
  function update() {
    steps.forEach(function (s, i) { s.hidden = i !== state.step; });
    dots.forEach(function (d, i) { d.className = i < state.step ? 'is-done' : i === state.step ? 'is-now' : ''; });
    btnBack.hidden = state.step === 0;
    var last = state.step === 3;
    btnNext.textContent = last ? 'Confirm Reservation' : 'Continue';
    btnNext.disabled = !stepValid(state.step);
    var bits = [];
    if (state.guests) bits.push('<b>' + (state.guests === '6+' ? '6+ guests' : state.guests + ' guests') + '</b>');
    if (state.date) bits.push('<b>' + shortDate(state.date) + '</b>');
    if (state.time) bits.push('<b>' + state.time + '</b>');
    if (state.amb) bits.push('<b>' + state.amb + '</b>');
    sum.innerHTML = bits.length ? bits.join(' \u00b7 ') : '&nbsp;';
    if (state.step !== lastStep) {
      if (state.step === 1) renderCal();
      if (state.step === 2) renderTimes();
      var q = steps[state.step].querySelector('.rsv__q');
      $('.rsv__body').scrollTop = 0;
      if (lastStep !== -1) q.focus({ preventScroll: true });
      lastStep = state.step;
    }
  }
  function go(n) { state.step = n; update(); }

  btnBack.addEventListener('click', function () { if (state.step > 0) go(state.step - 1); });
  btnNext.addEventListener('click', function () {
    if (!stepValid(state.step)) return;
    if (state.step < 3) { go(state.step + 1); return; }
    submit();
  });

  /* ───────── confirmación ───────── */
  function phoneOk(v) { return /^[+()\d\s\-]+$/.test(v) && v.replace(/\D/g, '').length >= 7; }
  function setErr(msg, field) {
    err.textContent = msg || '';
    inName.removeAttribute('aria-invalid'); inPhone.removeAttribute('aria-invalid');
    if (field) { field.setAttribute('aria-invalid', 'true'); field.focus(); }
  }
  function submit() {
    var name = inName.value.trim(), phone = inPhone.value.trim();
    if (name.length < 2) return setErr('Please tell us your name.', inName);
    if (!phoneOk(phone)) return setErr('Please enter a valid phone or WhatsApp number.', inPhone);
    setErr('');
    state.name = name; state.phone = phone;

    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', ref = 'PYV-';
    for (var i = 0; i < 4; i++) ref += chars.charAt(Math.floor(Math.random() * chars.length));

    $('#p-first').textContent = name.split(/\s+/)[0];
    $('#p-name').textContent = name;
    $('#p-date').textContent = longDate(state.date);
    $('#p-time').textContent = state.time;
    $('#p-guests').textContent = state.guests === '6+' ? '6 or more' : state.guests + ' guests';
    $('#p-amb').textContent = state.amb;
    $('#p-ref').textContent = ref;

    $('#rsv-wizard').hidden = true;
    $('#rsv-done').hidden = false;
    $('#rsv-done').scrollTop = 0;
    $('#rsv-done-t').focus({ preventScroll: true });
  }

  $('#rsv-again').addEventListener('click', function () {
    fresh(); lastStep = -1;
    inName.value = ''; inPhone.value = ''; setErr('');
    $('#rsv-done').hidden = true; $('#rsv-wizard').hidden = false;
    renderGuests(); update();
    var q = steps[0].querySelector('.rsv__q'); q.focus({ preventScroll: true });
  });
  [inName, inPhone].forEach(function (el) {
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); btnNext.click(); } });
    el.addEventListener('input', function () { if (err.textContent) setErr(''); });
  });

  /* ───────── abrir / cerrar ───────── */
  function open(from) {
    opener = from || document.activeElement;
    // si venimos del menú móvil, lo cerramos primero
    if (html.classList.contains('menu-open')) { var bg = document.getElementById('burger'); if (bg) bg.click(); }
    if (!state.guests && !state.date) { fresh(); lastStep = -1; }   // si el día cambió mientras tanto
    renderGuests(); update();
    html.classList.add('rsv-open');
    root.setAttribute('aria-hidden', 'false');
    setTimeout(function () { var done = !$('#rsv-done').hidden; (done ? $('#rsv-done-t') : steps[state.step].querySelector('.rsv__q')).focus({ preventScroll: true }); }, 60);
  }
  function close() {
    if (!html.classList.contains('rsv-open')) return;
    html.classList.remove('rsv-open');
    root.setAttribute('aria-hidden', 'true');
    // tras confirmar, la próxima vez empieza de cero
    if (!$('#rsv-done').hidden) {
      fresh(); lastStep = -1; inName.value = ''; inPhone.value = '';
      setTimeout(function () { $('#rsv-done').hidden = true; $('#rsv-wizard').hidden = false; }, 500);
    }
    if (opener && opener.focus) opener.focus();
  }
  root.setAttribute('aria-hidden', 'true');

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-reserve]');
    if (t) { e.preventDefault(); open(t); return; }
    if (e.target.closest('[data-rsv-close]')) close();
  });
  document.addEventListener('keydown', function (e) {
    if (!html.classList.contains('rsv-open')) return;
    if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
    if (e.key !== 'Tab') return;                                    // 🔒 el foco se queda dentro del panel
    var f = [].slice.call(panel.querySelectorAll('button, input, [tabindex="0"]')).filter(function (el) { return !el.disabled && el.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }, true);
})();
