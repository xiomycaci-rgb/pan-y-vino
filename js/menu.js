/* ════════════════════════════════════════════════════════
   PAN Y VINO · Sección 3 · La Carta & Maridajes
   - Pinta la carta desde data/menu.json (para cambiar precios o platos NO hay que tocar este archivo)
   - Maridajes: punto de color por plato + nota desplegable (toque, o mouse encima en escritorio)
   - Copa sticky: el nivel de vino sube con el scroll (clip-path)
   main.js llama a PYV_menu.init() cuando la escena del Hero ya está creada.
   ════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var DATA_URL = 'data/menu.json';
  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* 🍷 Nivel de vino: la copa mide 520 unidades; el cuenco va de y=40 (borde) a y=246 (fondo) */
  var NIVEL_VACIO = 47.3;   // % desde arriba cuando la copa está vacía (fondo del cuenco)
  var NIVEL_LLENO = 9.8;    // % desde arriba cuando está llena (casi hasta el borde)

  /* ✏️ Dibujos de línea de cada categoría (como los de la carta impresa) */
  var ICONS = {
    sprig: '<path d="M4 26 C12 20 20 14 30 6"/><path d="M12 20 C6 18 5 11 9 7 C14 10 15 16 12 20Z"/><path d="M20 14 C16 8 19 3 24 2 C27 7 25 11 20 14Z"/><path d="M17 17 C23 18 28 16 31 12 C28 8 21 10 17 17Z"/>',
    sandwich: '<path d="M4 14 C4 8 10 5 18 5 C26 5 32 8 32 14Z"/><path d="M3 18 H33"/><path d="M5 22 C9 25 13 21 17 24 C21 21 25 25 31 22"/><path d="M5 28 H31 C31 31 28 32 18 32 C8 32 5 31 5 28Z"/>',
    flame: '<path d="M18 3 C18 10 26 14 26 23 C26 29 22 33 18 33 C13 33 10 29 10 24 C10 20 12 18 14 15 C14 19 16 20 17 20 C19 15 17 9 18 3Z"/><path d="M18 33 C15 33 14 30 15 27 C16 29 18 29 18 26 C20 28 21 31 18 33Z"/>',
    cake: '<path d="M4 28 L30 28 L30 16 L4 22Z"/><path d="M4 22 L30 16"/><path d="M12 19.5 V13 C12 9 16 8 18 11 C20 8 24 9 24 13 V17"/><circle cx="18" cy="6" r="2"/>'
  };

  var state = { data: null, ok: false, ready: null, inited: false };

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function precio(p, cur) { var t = Number(p).toFixed(2); return cur ? t + ' ' + esc(cur) : t; }
  function lista(w) { return !w || w === 'none' ? [] : (Array.isArray(w) ? w : String(w).split('|')); }

  /* tipo(s) de vino de un plato: el suyo, o el de su categoría; 'none' = sin punto */
  function tiposPlato(it, cat) {
    if (it.wine !== undefined && it.wine !== null && it.wine !== '') return lista(it.wine);
    return lista(cat.pairing && cat.pairing.wine);
  }
  function puntos(tipos, wt) {
    return tipos.map(function (t) {
      var w = wt[t]; if (!w) return '';
      return '<i class="wdot" style="--c:' + w.color + '" title="' + esc(w.label) + '"></i>';
    }).join('');
  }
  function etiquetas(tipos, wt) { return tipos.map(function (t) { return wt[t] ? wt[t].label : t; }).join(' / '); }

  /* ───────────────── 🖋️ Pintar la carta ───────────────── */
  function platoHTML(it, cat, ci, ii, data) {
    var wt = data.wine_types, tipos = tiposPlato(it, cat), pr = precio(it.price, data.currency);
    var row = '<span class="dish-name">' + esc(it.name) + '</span>' +
              (tipos.length ? '<span class="dish-dots" aria-hidden="true">' + puntos(tipos, wt) + '</span>' : '') +
              '<span class="dish-lead" aria-hidden="true"></span><span class="dish-price">' + pr + '</span>';
    if (!tipos.length) return '<li class="dish"><div class="dish-row">' + row + '</div></li>';

    var p = it.pairing || {}, id = 'dn-' + ci + '-' + ii, nota;
    if (p.wine) {                                              // 🍷 maridaje real (cuando exista la carta de vinos)
      nota = '<strong>' + esc(p.wine) + '</strong>' + (p.serve ? ' <span class="serve">· by the ' + esc(p.serve) + '</span>' : '') + (p.note ? '<br>' + esc(p.note) : '');
    } else {                                                   // línea general de la categoría (hasta tener la carta de vinos)
      nota = '<strong>' + esc(etiquetas(tipos, wt)) + '</strong><br>' + esc((cat.pairing && cat.pairing.text) || '');
    }
    return '<li class="dish has-wine">' +
      '<button type="button" class="dish-row" aria-expanded="false" aria-controls="' + id + '">' + row + '</button>' +
      '<div class="dish-note" id="' + id + '"><div><p>' + puntos(tipos, wt) + '<span>' + nota + '</span></p></div></div></li>';
  }

  function categoriaHTML(cat, ci, data) {
    var h = '<article class="cat" data-cat="' + esc(cat.title) + '" id="cat-' + esc(cat.id) + '">' +
      '<header class="cat-head"><h3>' + esc(cat.title) + '</h3>' +
      (cat.icon && ICONS[cat.icon] ? '<svg class="cat-icon" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[cat.icon] + '</svg>' : '') +
      '</header><div class="cat-rule" aria-hidden="true"></div>';
    if (cat.note) h += '<p class="cat-note">' + esc(cat.note) + '</p>';
    if (cat.pairing && cat.pairing.wine && cat.pairing.text) {
      h += '<p class="cat-pair">' + puntos(lista(cat.pairing.wine), data.wine_types) + '<span>' + esc(cat.pairing.text) + '</span></p>';
    }
    h += '<ul class="dishes">' + cat.items.map(function (it, ii) { return platoHTML(it, cat, ci, ii, data); }).join('') + '</ul></article>';
    return h;
  }

  function paellaHTML(data) {
    var pa = data.paella, msg = encodeURIComponent(pa.whatsapp_message), url = 'https://wa.me/' + data.whatsapp + '?text=' + msg;
    return '<aside class="paella reveal" id="paella" aria-labelledby="paella-title">' +
      '<svg class="paella-art" viewBox="0 0 160 124" fill="none" stroke="#12263F" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<g class="steam" stroke="#B3262E" stroke-width="2"><path d="M60 52 C54 44 66 38 60 28"/><path d="M80 50 C74 42 86 34 80 22"/><path d="M100 52 C94 44 106 38 100 28"/></g>' +
        '<ellipse cx="80" cy="80" rx="60" ry="17"/><ellipse cx="80" cy="80" rx="49" ry="11"/>' +
        '<path d="M20 82 C23 103 50 113 80 113 C110 113 137 103 140 82"/><path d="M20 78 H5 M140 78 H155"/>' +
        '<g fill="#B3262E" stroke="none"><circle cx="62" cy="78" r="2.6"/><circle cx="96" cy="82" r="2.6"/><circle cx="80" cy="84" r="2.2"/><circle cx="108" cy="77" r="2"/></g>' +
        '<g stroke-width="1.6"><path d="M52 83 l5 -2 M70 76 l5 2 M86 77 l5 -2 M115 83 l-5 -1"/></g>' +
      '</svg>' +
      '<div class="paella-copy"><h3 id="paella-title">' + esc(pa.title) + '</h3>' +
        '<p class="paella-lead">' + esc(pa.lead) + '</p>' +
        '<p class="paella-types">' + pa.types.map(esc).join(' · ') + '</p>' +
        '<p class="paella-min">Minimum order of ' + esc(pa.min_people) + ' persons</p>' +
        '<a class="btn-reserve paella-btn" href="' + url + '" target="_blank" rel="noopener">' + esc(pa.button) + '</a></div></aside>';
  }

  function pintar(data) {
    var wt = data.wine_types;
    $('#legend').innerHTML = '<span class="legend-t">Wine pairing</span>' + Object.keys(wt).map(function (k) {
      return '<span class="legend-i"><i class="wdot" style="--c:' + wt[k].color + '"></i>' + esc(wt[k].label) + '</span>';
    }).join('') + '<span class="legend-hint">Tap a dish</span>';

    var h = '';
    data.categories.forEach(function (cat, ci) {
      h += categoriaHTML(cat, ci, data);
      if (data.paella && data.paella.after === cat.id) h += paellaHTML(data);
    });
    if (data.allergy_notice) {
      h += '<p class="allergy reveal"><svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS.sprig + '</svg><span>' + esc(data.allergy_notice) + '</span></p>';
    }
    $('#carta-cats').innerHTML = h;
    activarPlatos();
  }

  /* ───────────────── 👆 Platos desplegables: toque, o mouse encima en escritorio ───────────────── */
  function activarPlatos() {
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var cont = $('#carta-cats');

    function refrescar(li) {
      var abierto = li.classList.contains('is-pinned') || li.classList.contains('is-hover');
      li.classList.toggle('is-open', abierto);
      li.querySelector('.dish-row').setAttribute('aria-expanded', String(abierto));
    }
    cont.addEventListener('click', function (e) {
      var b = e.target.closest('button.dish-row'); if (!b) return;
      var li = b.parentNode;
      li.classList.toggle('is-pinned');                              // el toque (o clic) lo deja abierto/cerrado
      if (!finePointer) li.classList.remove('is-hover');
      refrescar(li);
    });
    if (finePointer) {
      [].forEach.call(cont.querySelectorAll('.dish.has-wine'), function (li) {
        li.addEventListener('mouseenter', function () { li.classList.add('is-hover'); refrescar(li); });
        li.addEventListener('mouseleave', function () { li.classList.remove('is-hover'); refrescar(li); });
      });
    }
  }

  /* ───────────────── 📥 Carga de datos ───────────────── */
  function cargar() {
    state.ready = fetch(DATA_URL, { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) { state.data = data; pintar(data); state.ok = true; })
      .catch(function (err) {
        // 📎 Pasa si se abre index.html con doble clic (file://): hay que servirlo (Vercel/GitHub Pages lo hacen solo)
        console.error('[Pan y Vino] No se pudo cargar ' + DATA_URL + ':', err);
        $('#carta-cats').innerHTML = '<p class="carta-loading">The menu could not be loaded right now. Please ask us at the bar.</p>';
      });
  }

  /* ───────────────── 🎞️ Animaciones (las llama main.js) ───────────────── */
  function nivel(p) {
    var top = NIVEL_VACIO - p * (NIVEL_VACIO - NIVEL_LLENO);
    $('.glass-fill').style.clipPath = 'inset(' + top.toFixed(2) + '% 0 0 0)';
  }

  function animar(opts) {
    var cats = $('#carta-cats');
    if (opts.reduceMotion) { nivel(1); return; }                   // sin movimiento: copa llena y todo visible
    nivel(0);

    // 📜 el papel sube desde abajo
    gsap.fromTo('.carta-paper', { y: 120, opacity: 0 }, { y: 0, opacity: 1, ease: 'power2.out', scrollTrigger: { trigger: '#menu', start: 'top 88%', end: 'top 38%', scrub: true } });

    // 🍷 el nivel de vino sube de 0 a 100 % mientras se baja por las categorías;
    //    la misma pasada decide qué categoría está activa (se calcula por posición, así un scroll muy rápido no la desincroniza)
    var etiqueta = $('#glass-cat'), lista = gsap.utils.toArray('.cat'), actual = '';
    function categoriaActiva() {
      var linea = window.innerHeight * 0.55, nombre = lista[0].dataset.cat;
      lista.forEach(function (c) { if (c.getBoundingClientRect().top < linea) nombre = c.dataset.cat; });
      if (nombre !== actual) { actual = nombre; etiqueta.textContent = nombre; }
    }
    ScrollTrigger.create({
      trigger: cats, start: 'top 65%', end: 'bottom 80%', scrub: 0.6,
      onUpdate: function (self) { nivel(self.progress); }
    });
    ScrollTrigger.create({ trigger: cats, start: 'top bottom', end: 'bottom top', onUpdate: categoriaActiva, onRefresh: categoriaActiva });

    // ✨ cada categoría entra con un fundido suave y su filete rojo se dibuja de izquierda a derecha
    gsap.utils.toArray('.cat').forEach(function (cat) {
      var rule = cat.querySelector('.cat-rule');
      gsap.set(rule, { scaleX: 0 });
      var tl = gsap.timeline({ paused: true });
      tl.fromTo(cat, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out' }, 0)
        .to(rule, { scaleX: 1, duration: 1.1, ease: 'power2.inOut' }, 0.15);
      ScrollTrigger.create({ trigger: cat, start: 'top 86%', once: true, onEnter: function () { tl.play(); } });
    });
    gsap.utils.toArray('.reveal').forEach(function (el) {
      gsap.set(el, { opacity: 0, y: 26 });
      ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: function () { gsap.to(el, { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out' }); } });
    });
  }

  window.PYV_menu = {
    init: function (opts) {
      if (state.inited) return; state.inited = true;
      state.ready.then(function () {
        if (!state.ok) return;
        animar(opts || {});
        ScrollTrigger.refresh();
      });
    }
  };

  cargar();
})();
