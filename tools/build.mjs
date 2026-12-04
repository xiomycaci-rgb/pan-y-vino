#!/usr/bin/env node
/* ==========================================================================
   Peruvian Terminal · generador de páginas
   Una sola plantilla → /en/index.html y /es/index.html (y las que se añadan).
   El HTML resultante ya está en el repositorio: Vercel NO necesita ejecutar esto.
   Solo hace falta cuando se cambia un texto (src/strings.json) o el marcado.

     node tools/build.mjs                              vista previa (noindex, robots: disallow)
     SITE_URL=https://midominio.ee node tools/build.mjs  producción: canonical, hreflang,
                                                         sitemap.xml, robots.txt y sin noindex
   ========================================================================== */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { qr } from "./qr.mjs";
import { companionSvg } from "./mascot-art.mjs";
import { MAP, ROUTE_D, STOPS, W as MAP_W, H as MAP_H } from "./story-map.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");
// Versión de los CSS/JS: súbela cuando cambies uno, para que los navegadores no usen una copia vieja
const ASSET_V = "19";   // subir el número en cada cambio de intro: evita que se vea un CSS/JS viejo en el navegador
const bust = (html) => html.replace(/(href|src)="(\/(?:css|js)\/[\w-]+\.(?:css|js))"/g, `$1="$2?v=${ASSET_V}"`);
const write = (p, s) => { if (p.endsWith(".html")) s = bust(s); mkdirSync(dirname(join(ROOT, p)), { recursive: true }); writeFileSync(join(ROOT, p), s); };

const STR = JSON.parse(read("src/strings.json"));
const GLYPHS = JSON.parse(read("tools/lockup.json"));
const STORY = JSON.parse(read("src/story.json"));        // Sección 6 · Nuestra historia (en, es, et, ru)
const REV = JSON.parse(read("src/reviews.json"));        // Reseñas reales de Google (ver src/reviews.json)
const BOLETO = JSON.parse(read("src/boleto.json"));      // textos del Boleto Terminal y de la barra de La Carta (en, es, et, ru)
const GUIDE = JSON.parse(read("src/guide.json"));        // Guía de Terminal (asistente virtual): hoy solo en español
const SITE_URL = (process.env.SITE_URL || "").replace(/\/+$/, "");
const LANGS = Object.keys(STR);                         // en, es
const SOON = ["et", "ru"];                              // pendientes de traducción nativa
const ORDER = ["en", "et", "ru", "es"];                 // EN · ET · RU · ES

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const n2 = (v) => +v.toFixed(2);

/* ==========================================================================
   LOGO — medidas tomadas del archivo original (1 unidad = 1 px del logo)
   texto 124 × 48 por palabra · línea de 3 px en medio · greca 27 × 107,5 a la derecha
   ========================================================================== */
const CAP = 48, TEXT_W = 124, TRACK = 1.8, GRECA_X = 127, LW = 154, LH = 107.5;
const WORD_Y = [0, LH - CAP];
const RULE_Y = (CAP + (LH - CAP)) / 2 - 1.5;            // centrada entre las dos palabras
const WORDS = ["PERUVIAN", "TERMINAL"];

function layout(word) {
  const sum = [...word].reduce((a, c) => a + GLYPHS.glyphs[c].w, 0);
  const sx = (TEXT_W - TRACK * (word.length - 1)) / sum;
  let x = 0;
  return [...word].map((ch) => {
    const w = GLYPHS.glyphs[ch].w * sx;
    const slot = { ch, x: x, w };
    x += w + TRACK;
    return slot;
  });
}
const LAYOUT = WORDS.map(layout);

// Greca: 2 listones, 2 remates y 4 ganchos en espiral (calcada del logo, trazo de 3)
const GRECA = {
  rails: ["M1.5 0V" + LH, "M25.5 0V" + LH],
  capTop: "M6 1.5H25.5",
  capBottom: "M1.5 106.1H18",
  keys: [0, 1, 2, 3].map((k) => {
    const L = 8.1 + 24.67 * k, I = L + 5.25, Hk = L + 12.4, E = L + 17.75;
    return `M1.5 ${n2(L)}H19.5V${n2(Hk)}H13.5V${n2(I)}H7.5V${n2(E)}H25.5`;
  }),
};

const glyphPath = (ch, x, y, w, extra = "") =>
  `<path${extra} transform="translate(${n2(x)} ${n2(y)}) scale(${n2(w)} 1)" d="${GLYPHS.glyphs[ch].d}"/>`;

/** Logo estático (cabecera) */
function lockupStatic(cls = "") {
  const word = (w, wi) =>
    `<g class="lockup__word">${w.map((s) => glyphPath(s.ch, s.x, WORD_Y[wi], s.w)).join("")}</g>`;
  const rule = `<rect class="lockup__rule" x="0" y="${RULE_Y}" width="${TEXT_W}" height="3"/>`;
  return `<svg class="lockup ${cls}" viewBox="0 0 ${LW} ${LH}" width="${LW}" height="${LH}" aria-hidden="true" focusable="false">` +
    `<g class="lockup__text">${word(LAYOUT[0], 0)}${rule}${word(LAYOUT[1], 1)}</g>` +
    `<g class="lockup__greca" transform="translate(${GRECA_X} 0)">` +
      GRECA.rails.map((d) => `<path d="${d}"/>`).join("") +
      `<path d="${GRECA.capTop}"/><path d="${GRECA.capBottom}"/>` +
      GRECA.keys.map((d) => `<path d="${d}"/>`).join("") +
    `</g></svg>`;
}

/** Logo animado (intro): la greca se dibuja primero; cada letra llega rodando como en un panel de salidas */
// Posición de cada bombilla de la guirnalda en la foto (% de 1177 × 825), de izquierda a derecha
const BULBS = [
  [7.73, 35.64], [14.53, 35.88], [22.60, 36.00], [28.21, 36.61], [35.34, 36.61], [37.30, 33.82],
  [44.43, 35.15], [52.59, 34.91], [60.75, 35.15], [68.99, 35.15], [71.97, 37.33], [74.60, 36.73],
  [77.74, 37.21], [85.39, 37.21], [92.48, 36.97], [97.12, 36.73],
];

function lockupIntro() {
  const FILL = "PERUVIANTML", P = 64, STEPS = 6;           // P = paso entre letras del carrete
  let seed = 7;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

  const words = LAYOUT.map((w, wi) => {
    const slots = w.map((s, i) => {
      const strip = [];
      let prev = "";
      for (let j = 1; j < STEPS; j++) {                    // j = 0 es el hueco vacío
        let c; do { c = FILL[Math.floor(rnd() * FILL.length)]; } while (c === s.ch || c === prev);
        prev = c;
        strip.push(glyphPath(c, 0, j * P, s.w));
      }
      strip.push(glyphPath(s.ch, 0, STEPS * P, s.w));      // la letra definitiva
      return `<svg class="slot" x="${n2(s.x)}" y="${n2(WORD_Y[wi])}" width="${n2(s.w)}" height="${CAP}" viewBox="0 0 ${n2(s.w)} ${CAP}">` +
        `<g class="reel" style="--n:${STEPS};--i:${i}">${strip.join("")}</g></svg>`;
    });
    return `<g class="lockup__word lockup__word--${wi + 1}">${slots.join("")}</g>`;
  });

  const keys = GRECA.keys.map((d, k) => `<path class="g-key" pathLength="1" style="--k:${k}" d="${d}"/>`).join("");
  return `<svg class="lockup lockup--intro" viewBox="0 0 ${LW} ${LH}" width="${LW}" height="${LH}" aria-hidden="true" focusable="false">` +
    `<g class="lockup__greca" transform="translate(${GRECA_X} 0)">` +
      GRECA.rails.map((d) => `<path class="g-rail" pathLength="1" d="${d}"/>`).join("") +
      `<path class="g-cap g-cap--top" pathLength="1" d="${GRECA.capTop}"/>` +
      `<path class="g-cap g-cap--bottom" pathLength="1" d="${GRECA.capBottom}"/>` + keys +
    `</g>` +
    `<rect class="lockup__rule" x="0" y="${RULE_Y}" width="${TEXT_W}" height="3"/>` +
    `<g class="lockup__text">${words.join("")}</g></svg>`;
}

/* ==========================================================================
   PÁGINA
   ========================================================================== */
function langSwitch(lang, t, path = "") {
  const opts = ORDER.map((l) => {
    const letters = [...l.toUpperCase()].map((c, i) => `<span class="fl" style="--i:${i}">${c}</span>`).join("");
    if (SOON.includes(l)) return `<span class="lang__opt is-soon" lang="${l}" aria-disabled="true" title="${esc(t.comingSoon)}">${letters}</span>`;
    const cur = l === lang ? ' aria-current="true"' : "";
    return `<a class="lang__opt" href="/${l}/${path}" hreflang="${l}" lang="${l}"${cur}>${letters}</a>`;
  });
  return `<div class="lang" role="group" aria-label="${esc(t.langLabel)}">${opts.join('<span class="lang__sep" aria-hidden="true">·</span>')}</div>`;
}

function jsonLd(lang, t) {
  const o = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: "Peruvian Terminal",
    servesCuisine: ["Peruvian", "Chifa"],
    telephone: "+372 8127 1115",
    inLanguage: lang,
    address: { "@type": "PostalAddress", streetAddress: "Keevise tn 10", postalCode: "11415", addressLocality: "Tallinn", addressCountry: "EE" },
    openingHoursSpecification: [
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "11:00", closes: "17:00" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: "Saturday", opens: "12:00", closes: "17:00" },
    ],
  };
  if (SITE_URL) o.url = `${SITE_URL}/${lang}/`;
  return JSON.stringify(o, null, 2).replace(/^/gm, "  ");
}

/* ==========================================================================
   SECCIÓN 4 · LA CARTA · PUERTAS DE EMBARQUE  (datos en src/carta.json)
   Seis "andenes" (pestañas) y, en cada uno, un tablero de filas que se despliegan como
   acordeón. Todo el texto (nombre, descripción breve y completa, precio) está en el HTML,
   se vea o no en pantalla: lo lee Google y quien no tenga JavaScript. js/carta.js solo
   añade las pestañas, el acordeón y el giro de panel de aeropuerto.
   ========================================================================== */
const CARTA = JSON.parse(read("src/carta.json"));
/* Enlaces: TICKET_URL = destino del Boleto Terminal (botón, boleto, talón y QR) · MAPS_URL = botón "Abrir en Google Maps" de Visítanos */
const TICKET_URL = "https://trackingtable.com";
const MAPS_URL = "https://www.google.com/maps/search/?api=1&query=Keevise+tn+10+11415+Tallinn";

/** Foto del plato: el campo "img" del JSON o, si no, assets/menu/<código>.webp|jpg. Sin foto → "" (solo texto) */
function dishPhoto(it) {
  const cands = [it.img, ...["webp", "jpg", "jpeg", "png"].map((e) => `/assets/menu/${it.code.toLowerCase()}.${e}`)].filter(Boolean);
  return cands.find((p) => existsSync(join(ROOT, p))) || "";
}

function cartaRow(g, it, i, lang, c) {
  const id = `${g.id}-${it.code.toLowerCase()}`;
  const name = it.name[lang], img = dishPhoto(it);
  const badge = it.badge[lang] ? `<span class="row__badge">${esc(it.badge[lang])}</span>` : "";
  const sides = it.sides[lang] ? `\n                  <p class="row__sides"><strong>${esc(c.sides)}:</strong> ${esc(it.sides[lang])}</p>` : "";
  const photo = img ? `<figure class="row__photo"><img src="${img}" alt="${esc(name)}" loading="lazy" decoding="async"></figure>\n                ` : "";
  return `            <li class="row" style="--r:${i}">
              <h4 class="row__h">
                <button class="row__btn" type="button" id="b-${id}" aria-expanded="false" aria-controls="p-${id}">
                  <span class="row__num">${esc(it.code)}</span>
                  <span class="row__name">${esc(name)}${badge}</span>
                  <span class="row__brief">${esc(it.brief[lang])}</span>
                  <span class="row__price">${esc(it.price[lang])}</span>
                  <span class="row__plus" aria-hidden="true"></span>
                </button>
              </h4>
              <div class="row__panel" id="p-${id}" role="region" aria-labelledby="b-${id}">
                <div class="row__clip"><div class="row__body${img ? " row__body--img" : ""}">
                ${photo}<div class="row__text">
                  <p class="row__title">${esc(name)}</p>
                  <p class="row__full">${esc(it.full[lang])}</p>${sides}
                </div>
                </div></div>
              </div>
            </li>`;
}

function cartaSection(lang, t) {
  const c = t.carta, b = BOLETO[lang];
  const tabs = CARTA.gates.map((g, k) =>
    `<button class="carta__tab" type="button" role="tab" id="tab-${g.id}" aria-selected="${k === 0}" aria-controls="gate-${g.id}"${k === 0 ? "" : ' tabindex="-1"'}>${esc(g.tab[lang])}</button>`).join("\n            ");
  const panels = CARTA.gates.map((g, k) => `        <div class="carta__panel${k === 0 ? " is-active" : ""}" id="gate-${g.id}" role="tabpanel" aria-labelledby="tab-${g.id}">
          <h3 class="carta__gate"><span class="carta__gate-no">${esc(c.gate)} ${g.n ?? k + 1}</span> ${esc(g.tab[lang])}</h3>
          <p class="carta__gate-desc">${esc(g.desc[lang])}</p>
          <ul class="rows">
${g.items.map((it, i) => cartaRow(g, it, i, lang, c)).join("\n")}
          </ul>
        </div>`).join("\n");
  return `<!-- ============ SECCIÓN 4 · LA CARTA · PUERTAS DE EMBARQUE ============ -->
      <section class="carta" id="menu" aria-labelledby="carta-title" data-carta>
        <div class="carta__wrap">
          <header class="carta__head">
            <h2 class="carta__title" id="carta-title" data-rv>${esc(c.title)}</h2>
            <p class="carta__sub" data-rv style="--d:.08s">${esc(c.sub)}</p>
          </header>
          <div class="carta__tabs" role="tablist" aria-label="${esc(c.tabsLabel)}" data-tabs>
            ${tabs}
          </div>
          <div class="carta__board" data-board>
${panels}
          </div>
          <div class="carta__foot" role="group" aria-label="${esc(b.footLabel)}">
            <a class="act act--primary" href="#visit">${esc(b.footDirections)}</a>
            <a class="act act--ghost" href="#boleto">${esc(b.footPass)}</a>
          </div>
        </div>
      </section>
`;
}

/* ==========================================================================
   SECCIÓN 7 · BOLETO TERMINAL (pase de Wallet)
   Boleto de 560 × 220 con cuerpo (75 %) + talón (25 %), QR real (se genera aquí, sin librerías)
   y bloque de texto con botón. Todo es HTML real e indexable; el boleto entero es un enlace
   (target="_blank", sin iframe). Animación y talón desprendible: css/boleto.css y js/boleto.js.
   Textos en src/boleto.json (en, es, et, ru).
   ========================================================================== */
function qrSvg() {
  const q = qr(TICKET_URL), Q = 3, v = q.size + 2 * Q;     // 3 módulos de margen claro
  return `<svg class="bt__qrsvg" viewBox="${-Q} ${-Q} ${v} ${v}" width="${v * 3}" height="${v * 3}" shape-rendering="crispEdges" aria-hidden="true" focusable="false">` +
    `<rect x="${-Q}" y="${-Q}" width="${v}" height="${v}" fill="#FAF6F0"/><path d="${q.path}" fill="#12100E"/></svg>`;
}

function boletoSection(lang) {
  const b = BOLETO[lang];
  return `<!-- ============ SECCIÓN 7 · BOLETO TERMINAL (PASE DE WALLET) ============ -->
      <section class="bt" id="boleto" aria-labelledby="bt-title" data-boleto>
        <div class="bt__wrap">
          <a class="bt__ticket" href="${TICKET_URL}" target="_blank" rel="noopener noreferrer" aria-label="${esc(b.ticketLabel)}" data-ticket>
            <span class="bt__part bt__part--main">
              <span class="bt__main">
                <span class="bt__strip">
                  <span class="bt__brand">${esc(b.brand)}</span>
                  <span class="bt__seal"><img src="/assets/mascot.svg" width="1104" height="992" alt="${esc(b.mascotAlt)}" loading="lazy" decoding="async"></span>
                </span>
                <span class="bt__body">
                  <span class="bt__route">
                    <span class="bt__leg"><span class="bt__lbl">${esc(b.from)}:</span><span class="bt__city">${esc(b.fromVal)}</span></span>
                    <span class="bt__arrow" aria-hidden="true">→</span>
                    <span class="bt__leg"><span class="bt__lbl">${esc(b.to)}:</span><span class="bt__city">${esc(b.toVal)}</span></span>
                  </span>
                  <span class="bt__qr">
                    ${qrSvg()}
                    <span class="bt__scan">${esc(b.scan)}</span>
                  </span>
                </span>
              </span>
            </span>
            <span class="bt__perf" aria-hidden="true"></span>
            <span class="bt__part bt__part--stub">
              <span class="bt__stub"><span class="bt__keep">${esc(b.keep)}</span></span>
            </span>
          </a>
          <div class="bt__copy">
            <h2 class="bt__title" id="bt-title">${esc(b.title)}</h2>
            <p class="bt__text">${esc(b.text)}</p>
            <a class="bt__cta" href="${TICKET_URL}" target="_blank" rel="noopener noreferrer">${esc(b.cta)}</a>
          </div>
        </div>
      </section>
`;
}

/* ==========================================================================
   SECCIÓN 6 · NUESTRA HISTORIA (después del Boleto Terminal)
   Un solo marcado para tres modos (css/story.css + js/story.js):
     · ordenador (≥ 768 px): 500 vh con escenario fijo, avión ligado al scroll, 5 paradas y clímax final
     · móvil (< 768 px): lista vertical con línea terracota que se dibuja al hacer scroll
     · prefers-reduced-motion / sin JS: lista limpia de 5 artículos con greca fija y mapa estático
   Las 5 paradas son <article> con <h3> y texto real. Textos: src/story.json · mapa: tools/story-map.mjs
   Fotos: assets/story/01…05 (.jpg/.webp/.png); si falta alguna se usa 0N.svg (ilustración provisional).
   ========================================================================== */
const CARDS = [                       // posición de cada tarjeta en el lienzo de 1600 × 900 (esquina sup. izq.; ay = -100 → ancla abajo)
  { x: 8,    y: 592, ay: -100, w: 420 },
  { x: 520,  y: 560, ay: 0,    w: 430 },
  { x: 215,  y: 345, ay: -100, w: 440 },
  { x: 855,  y: 325, ay: 0,    w: 430 },
  { x: 1110, y: 70,  ay: 0,    w: 420 },
];

function storyPhoto(n) {
  for (const ext of ["jpg", "webp", "png", "svg"]) if (existsSync(join(ROOT, `assets/story/0${n}.${ext}`))) return { src: `/assets/story/0${n}.${ext}`, svg: ext === "svg" };
  return null;
}

function storyCards(lang) {
  const st = STORY[lang];
  return st.stops.map((s, i) => {
    const ph = storyPhoto(i + 1), c = CARDS[i];
    const img = ph ? `<img class="st__img" src="${ph.src}" width="800" height="600" alt="${ph.svg ? "" : esc(s.alt)}" loading="lazy" decoding="async">` : "";
    return `<article class="st__card" data-card style="--cx:${c.x};--cy:${c.y};--ay:${c.ay}%;--w:${c.w}" aria-labelledby="st-h-${i + 1}">
            <div class="st__ph">${img}</div>
            <p class="st__kick">${esc(st.stopWord)} ${i + 1}</p>
            <h3 class="st__h" id="st-h-${i + 1}">${esc(s.name)}</h3>
            <p class="st__txt">${esc(s.text)}</p>
          </article>`;
  }).join("\n          ");
}

const PLANE = "M44 24L36 20L30 19L18 5L13 5L20 19L10 19L6 13L3 13L6 24L3 35L6 35L10 29L20 29L13 43L18 43L30 29L36 28Z";

function storySection(lang, { page = false } = {}) {
  const st = STORY[lang], Hn = page ? "h1" : "h2";
  const mkSvg = STOPS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="12" fill="#A62C18" stroke="#F3D878" stroke-width="3"/>`).join("");
  const mks = STOPS.map(([x, y], i) => `<span class="st__mk${i === 4 ? " st__mk--end" : ""}" data-mk data-x="${x}" data-y="${y}"><i class="st__dotc"></i><i class="st__ring"></i>${i === 4 ? `<span class="st__logo">${lockupStatic()}</span>` : ""}</span>`).join("");
  const dots = st.stops.map((s, i) => `<button type="button" data-go="${i}" aria-label="${esc(st.goTo.replace("{n}", i + 1).replace("{name}", s.name))}"><span></span></button>`).join("");
  return `<!-- ============ SECCIÓN 6 · NUESTRA HISTORIA ============ -->
      <section class="st${page ? " st--page" : ""}" id="${page ? "story-page" : "story"}" aria-labelledby="st-title" data-story${page ? " data-static" : ""}>
        <div class="st__track" data-track>
          <div class="st__stage" data-stage>
            <div class="st__red" aria-hidden="true"></div>
            <svg class="st__map" data-map viewBox="0 0 ${MAP_W} ${MAP_H}" aria-hidden="true" focusable="false">
              <defs><mask id="st-reveal" maskUnits="userSpaceOnUse" x="0" y="0" width="${MAP_W}" height="${MAP_H}"><path class="st__reveal" d="${ROUTE_D}" pathLength="1" fill="none" stroke="#fff" stroke-width="40"/></mask></defs>
              <path class="st__grat" d="${MAP.graticule}"/>
              <path class="st__land" d="${MAP.land}"/>
              <path class="st__sea" d="${MAP.seas}"/>
              <path class="st__hl" d="${MAP.peru}"/>
              <path class="st__hl" d="${MAP.estonia}"/>
              <g mask="url(#st-reveal)"><path class="st__dash" d="${ROUTE_D}"/></g>
              <path class="st__solid" data-solid d="${ROUTE_D}" pathLength="1"/>
              <path data-route d="${ROUTE_D}" fill="none" stroke="none"/>
              <g class="st__svgmk">${mkSvg}</g>
            </svg>
            <header class="st__head">
              <${Hn} class="st__title" id="st-title"><span class="st__mask"><span class="st__rise">${esc(st.title)}</span></span></${Hn}>
              <p class="st__sub"><span class="st__mask"><span class="st__rise">${esc(st.sub)}</span></span></p>
            </header>
            <div class="st__fx" aria-hidden="true">
              ${mks}
              <span class="st__plane" data-plane><svg viewBox="0 0 48 48" width="48" height="48" focusable="false"><path d="${PLANE}"/></svg></span>
              <span class="st__mascot" data-mascot><img src="/assets/mascot.svg" width="56" height="50" alt="" decoding="async"></span>
            </div>
            <div class="st__cards" data-cards>
          ${storyCards(lang)}
            </div>
            <nav class="st__dots" data-dots aria-label="${esc(st.nav)}">${dots}</nav>
            <div class="st__frame" data-frame aria-hidden="true"><i class="t"></i><i class="r"></i><i class="b"></i><i class="l"></i></div>
            <a class="st__cta" href="${page ? `/${lang}/#menu` : "#menu"}">${esc(page ? st.back : st.cta)}</a>
          </div>
        </div>
        ${page ? "" : `<p class="st__more"><a href="/${lang}/story/">${esc(st.more)}</a></p>`}
      </section>
`;
}

function storyPage(lang) {
  const t = STR[lang], st = STORY[lang];
  const url = `${lang}/story/`;
  const seo = SITE_URL
    ? `<link rel="canonical" href="${SITE_URL}/${url}">\n  ` + LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE_URL}/${l}/story/">`).join("\n  ") + `\n  <link rel="alternate" hreflang="x-default" href="${SITE_URL}/en/story/">`
    : `<meta name="robots" content="noindex, nofollow">`;
  return `<!doctype html>
<html lang="${t.htmlLang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(st.pageTitle)} · Peruvian Terminal</title>
  <meta name="description" content="${esc(st.pageDesc)}">
  ${seo}
  <meta name="theme-color" content="#a72607">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="/assets/fonts/big-shoulders-display-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/outfit-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin>
  <script>document.documentElement.classList.add("js", "intro-reveal");</script>
  <link rel="stylesheet" href="/css/base.css">
  <link rel="stylesheet" href="/css/header.css">
  <link rel="stylesheet" href="/css/story.css">
  <link rel="stylesheet" href="/css/extras.css">
</head>
<body>
  <a class="skip-link" href="#main">${esc(t.skipLink)}</a>
  <div id="page">
    ${siteHeader(lang, t, `/${lang}/`, "story/")}
    <main id="main" tabindex="-1">
      ${storySection(lang, { page: true })}
    </main>
  </div>
  <script src="/js/site.js" defer></script>
  <script src="/js/extras.js" defer></script>
</body>
</html>
`;
}

/* ==========================================================================
   SECCIÓN 8 · RESEÑAS (What our passengers say) — después de Nuestra historia
   Solo reseñas REALES copiadas de Google Maps en src/reviews.json (nada inventado).
   Regla de publicación: con menos de 3 reseñas la sección no se renderiza (ni CSS ni JS).
   Sin JSON-LD / Schema.org de Review o AggregateRating (directrices de Google).
   Estilos: css/reviews.css · comportamiento: js/reviews.js
   ========================================================================== */
const REVIEWS_REAL = (REV.reviews || []).filter((r) => r && String(r.text || "").trim() && String(r.name || "").trim() && /^\d{4}-\d{2}$/.test(r.month || ""));
/* MODO DEMO: mientras haya menos de 3 reseñas reales se muestran 3 tarjetas de ejemplo, marcadas con
   "[DEMO REVIEW — REPLACE WITH REAL GOOGLE REVIEW]", para ver el diseño. Se apaga solo al cargar 3 reseñas
   reales, o a mano con "demo": false en src/reviews.json. */
const DEMO_TEXT = "[DEMO REVIEW — REPLACE WITH REAL GOOGLE REVIEW]";
const REVIEWS_DEMO = REVIEWS_REAL.length < 3 && REV.demo !== false;
const REVIEWS = REVIEWS_DEMO
  ? [0, 1, 2].map((i) => ({ name: `[DEMO ${i + 1}]`, month: "2026-11", lang: "en", stars: 5, text: DEMO_TEXT }))
  : REVIEWS_REAL;
const REVIEWS_OK = REVIEWS.length >= 3;
if (REVIEWS_DEMO) console.log(`Reseñas: MODO DEMO (${REVIEWS_REAL.length} reales). Las 3 tarjetas de ejemplo se ven en la web; no publicar así en el dominio definitivo.`);
else if (!REVIEWS_OK) console.log("Reseñas: faltan reseñas.");
else if (REVIEWS.length > 8) console.log("Reseñas: hay más de 8; se recomiendan entre 6 y 8.");

const STAR = "M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z";
const starSvg = (cls) => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${STAR}"/></svg>`;
const LOCALES = { en: "en-GB", es: "es-ES", et: "et-EE", ru: "ru-RU" };
const trunc = (txt) => { const t = String(txt).trim().replace(/\s+/g, " "); return t.length > 220 ? t.slice(0, 220).trimEnd() + "…" : t; };
const monthYear = (m, lang) => { const [y, mo] = m.split("-").map(Number); return new Intl.DateTimeFormat(LOCALES[lang], { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, mo - 1, 1))); };

function reviewsSection(lang) {
  if (!REVIEWS_OK) return "";
  const r = REV.i18n[lang], total = REVIEWS.length;
  const RATING = REVIEWS_DEMO ? 4.9 : REV.rating;
  const hasScore = REVIEWS_DEMO || (Number.isFinite(REV.rating) && Number.isFinite(REV.count));
  const dec = lang === "en" ? "." : ",";
  const xTxt = hasScore ? RATING.toFixed(1).replace(".", dec) : "";
  const mapsUrl = REV.mapsUrl || MAPS_URL;
  const bigStars = [0, 1, 2, 3, 4].map((i) => `<span class="rv__star" style="--i:${i};--f:${Math.round(Math.min(1, Math.max(0, RATING - i)) * 100)}%">${starSvg("rv__star-bg")}<span class="rv__fill">${starSvg("rv__star-fg")}</span></span>`).join("");
  const cards = REVIEWS.map((v, i) => {
    const n = Math.min(5, Math.max(1, Math.round(v.stars || 5)));
    const stars = [0, 1, 2, 3, 4].map((k) => `<span class="rv__s${k < n ? " is-on" : ""}">${starSvg("rv__sv")}</span>`).join("");
    return `<li class="rv__card" data-card role="group" aria-roledescription="slide" aria-label="${i + 1} / ${total}">
              <div class="rv__strip">${esc(r.card)}</div>
              <figure class="rv__fig">
                <div class="rv__stars" role="img" aria-label="${n} / 5">${stars}</div>
                <blockquote class="rv__q" lang="${esc(v.lang || lang)}"><p>${esc(trunc(v.text))}</p></blockquote>
                <figcaption class="rv__cap"><span class="rv__who"><cite>${esc(v.name)}</cite> · <time datetime="${esc(v.month)}">${esc(monthYear(v.month, lang))}</time></span><span class="rv__g" role="img" aria-label="${esc(r.g)}">G</span></figcaption>
              </figure>
            </li>`;
  }).join("\n            ");
  const dots = REVIEWS.map((_, i) => `<button type="button" class="rv__dot" data-dot="${i}" aria-label="${esc(r.dot.replace("{n}", i + 1))}"><span></span></button>`).join("");
  const score = hasScore ? `
            <p class="rv__num" data-count data-value="${RATING}" data-dec="${dec}" aria-hidden="true">${xTxt}</p>
            <div class="rv__big" aria-hidden="true">${bigStars}</div>
            <p class="rv__line">${esc(REVIEWS_DEMO ? "[DEMO RATING — REPLACE WITH REAL GOOGLE SCORE]" : r.score.replace("{x}", xTxt).replace("{n}", REV.count))}</p>` : "";
  return `<!-- ============ SECCIÓN 8 · RESEÑAS ============ -->
      <section class="rvw" id="reviews" aria-labelledby="rv-title" data-reviews${REVIEWS_DEMO ? " data-demo" : ""}>
        <div class="rv__wrap">
          <header class="rv__head">
            <h2 class="rv__title" id="rv-title"><span class="rv__mask"><span class="rv__rise">${esc(r.title)}</span></span></h2>
            <p class="rv__sub"><span class="rv__mask"><span class="rv__rise">${esc(r.sub)}</span></span></p>
          </header>
          <div class="rv__side">${score}
            <div class="rv__btns">
              <a class="btn btn--primary" href="${mapsUrl}" target="_blank" rel="noopener noreferrer">${esc(r.read)}</a>
              ${REV.reviewUrl ? `<a class="btn btn--ghost rv__leave" href="${REV.reviewUrl}" target="_blank" rel="noopener noreferrer">${esc(r.leave)}</a>` : ""}
            </div>
          </div>
          <div class="rv__car" data-car role="region" aria-roledescription="carousel" aria-label="${esc(r.title)}" tabindex="0">
            <button class="rv__arrow rv__arrow--prev" type="button" data-prev aria-label="${esc(r.prev)}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15 4L7 12l8 8"/></svg></button>
            <div class="rv__view" data-view>
              <ul class="rv__track" data-track>
            ${cards}
              </ul>
            </div>
            <button class="rv__arrow rv__arrow--next" type="button" data-next aria-label="${esc(r.next)}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 4l8 8-8 8"/></svg></button>
            <div class="rv__dots" data-dots>${dots}</div>
          </div>
        </div>
      </section>
`;
}

/* ==========================================================================
   SECCIÓN FINAL · VISÍTANOS (contacto y cómo llegar) — debajo de Reseñas, id="visit"
   Textos: src/visit.json · estilos: css/visit.css · comportamiento: js/visit.js
   Mapa: SVG propio (sin iframes). Enlaces provisionales: cámbialos aquí.
   ========================================================================== */
const VISIT = JSON.parse(read("src/visit.json"));
const VISIT_MAPS_URL = "https://google.com";                 // PROVISIONAL (pedido en la especificación): poner el enlace real de Google Maps
const INSTAGRAM_URL = "https://www.instagram.com/";          // PROVISIONAL: poner el Instagram oficial del local
const PHONE = "+37281271115", PHONE_TXT = "+372 8127 1115";

// Mapa 640 × 520. Calles en rejilla; la ruta sigue calles reales del dibujo.
const MX = [0, 120, 250, 430, 540, 640], MY = [0, 110, 190, 300, 400, 520];
const STOP = [120, 392], PIN = [430, 190];
const ROUTE = `M${STOP[0]} ${STOP[1]}V300H250V190H${PIN[0]}`;
function visitMap(v) {
  const blocks = [];
  for (let i = 0; i < MX.length - 1; i++) for (let j = 0; j < MY.length - 1; j++) {
    const x = MX[i] + 12, y = MY[j] + 12, w = MX[i + 1] - MX[i] - 24, h = MY[j + 1] - MY[j] - 24;
    if (w < 30 || h < 30) continue;
    if (x > 400 && y < 90) continue;                          // aquí va el lago
    if (y > 380 && x > 400) continue;                         // aquí va el aeropuerto
    blocks.push(`<rect class="m-b" x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/>`);
  }
  const streets = [...MX.slice(1, -1).map((x) => `M${x} 0V520`), ...MY.slice(1, -1).map((y) => `M0 ${y}H640`)];
  return `<svg class="vs__svg" viewBox="0 0 640 520" role="img" aria-label="${esc(v.mapLabel)}" focusable="false">
        <rect width="640" height="520" fill="#12100E"/>
        ${blocks.join("")}
        <g class="m-s" fill="none" stroke="#2E1712" stroke-linecap="round">
          <path d="M0 400C180 388 420 412 640 372" stroke-width="22"/>
          ${streets.map((d) => `<path d="${d}" stroke-width="14"/>`).join("")}
        </g>
        <path class="m-tram" d="M0 400C180 388 420 412 640 372" fill="none" stroke="#F3D878" stroke-width="2" stroke-dasharray="3 9" stroke-linecap="round" opacity=".7"/>
        <g class="m-lake" fill="none" stroke="#F3D878" stroke-width="1.6" opacity=".55"><path d="M470 14c40-18 130-14 160 6v50c-30 20-110 24-150 4-20-16-30-40-10-60z"/><path d="M500 40q15-8 30 0t30 0M510 56q15-8 30 0t30 0" stroke-dasharray="4 5"/></g>
        <text class="m-t" x="548" y="82" text-anchor="middle">${esc(v.lake)}</text>
        <g class="m-air" fill="none" stroke="#F3D878" stroke-width="2" opacity=".85"><path d="M450 460L630 430" stroke-width="8" opacity=".35"/><path d="M450 460L630 430" stroke-dasharray="10 10"/><path d="M588 480l22-8-3 12-8 3z" fill="#F3D878" stroke="none"/></g>
        <text class="m-t" x="540" y="505" text-anchor="middle">${esc(v.airport)}</text>
        <text class="m-t m-t--st" x="338" y="184" text-anchor="middle">Keevise tn</text>
        <text class="m-t m-t--st" x="86" y="440" text-anchor="middle">Peterburi tee</text>
        <g class="m-n" transform="translate(40 40)"><circle r="16" fill="none" stroke="#F3D878" stroke-width="1.4" opacity=".6"/><path d="M0-11L5 5 0 2-5 5z" fill="#F3D878"/><text class="m-t" y="30" text-anchor="middle">N</text></g>
        <path class="m-route" d="${ROUTE}" pathLength="1" fill="none" stroke="#A62C18" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        <g class="m-stop" transform="translate(${STOP[0]} ${STOP[1]})"><circle r="17" fill="#A62C18" stroke="#F3D878" stroke-width="2"/><g fill="none" stroke="#F3D878" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="-7" y="-9" width="14" height="14" rx="3"/><path d="M-4-3h8M-6 9l2-4M6 9l-2-4M-3-12h6"/></g><circle cx="-3.5" cy="1.5" r="1.2" fill="#F3D878"/><circle cx="3.5" cy="1.5" r="1.2" fill="#F3D878"/></g>
        <g class="m-pin" transform="translate(${PIN[0]} ${PIN[1]})">
          <g class="m-ring"><circle r="10" fill="none" stroke="#A62C18" stroke-width="3"/></g>
          <g class="m-drop"><g class="m-pin-in"><path d="M0 0C-16-18-22-26-22-36a22 22 0 0144 0C22-26 16-18 0 0z" fill="#A62C18" stroke="#F3D878" stroke-width="2.5"/><circle cy="-36" r="8" fill="#F3D878"/></g></g>
        </g>
      </svg>`;
}

function visitSection(lang) {
  const v = VISIT[lang];
  const rows = v.rows.map((r, i) => `<tr data-days="${r.days.join(",")}" style="--i:${i}"><th scope="row">${esc(r.label)}</th><td>${esc(r.time)}</td><td class="vs__tagc"><span class="vs__tag">${esc(v.today)}</span></td></tr>`).join("");
  const pctX = (x) => (x / 640 * 100).toFixed(2) + "%", pctY = (y) => (y / 520 * 100).toFixed(2) + "%";
  return `<!-- ============ SECCIÓN FINAL · VISÍTANOS ============ -->
      <section class="vs" id="visit" aria-labelledby="vs-title" data-visit>
        <div class="vs__frame">
          <div class="vs__wrap">
            <header class="vs__head">
              <h2 class="vs__title" id="vs-title"><span class="vs__mask"><span class="vs__rise">${esc(v.title)}</span></span></h2>
              <p class="vs__sub"><span class="vs__mask"><span class="vs__rise">${esc(v.sub)}</span></span></p>
            </header>
            <div class="vs__grid">
              <div class="vs__card" data-card>
                <address class="vs__addr">
                  <p><span class="vs__k">${esc(v.addressLabel)}</span><span class="vs__v">${esc(v.address)}</span></p>
                  <p><span class="vs__k">${esc(v.phoneLabel)}</span><a class="vs__v vs__tel" href="tel:${PHONE}">${PHONE_TXT}</a></p>
                </address>
                <table class="vs__hours" data-hours>
                  <caption class="vs__k">${esc(v.hoursLabel)}</caption>
                  <tbody>${rows}</tbody>
                </table>
                <div class="vs__svc"><p class="vs__k">${esc(v.servicesLabel)}</p><p class="vs__v">${v.services.map(esc).join(" · ")}</p></div>
                <div class="vs__btns">
                  <a class="btn btn--primary" href="${VISIT_MAPS_URL}" target="_blank" rel="noopener noreferrer">${esc(v.maps)}</a>
                  <a class="btn btn--ghost" href="tel:${PHONE}">${esc(v.call)}</a>
                  <a class="btn btn--ghost" href="${INSTAGRAM_URL}" target="_blank" rel="noopener noreferrer">${esc(v.instagram)}</a>
                </div>
              </div>
              <div class="vs__map" data-map>
                ${visitMap(v)}
                <button class="vs__pinbtn" type="button" data-pin aria-pressed="false" aria-label="${esc(v.pinBtn)}" style="left:${pctX(PIN[0])};top:${pctY(PIN[1] - 20)}"></button>
                <span class="vs__lbl vs__lbl--pin" style="left:${pctX(PIN[0])};top:${pctY(PIN[1] - 78)}">${esc(v.pin)}</span>
                <span class="vs__lbl vs__lbl--stop" style="left:${pctX(STOP[0] + 26)};top:${pctY(STOP[1] + 2)}">${esc(v.stop)}</span>
                <p class="vs__walk" style="left:${pctX(262)};top:${pctY(214)}">${esc(v.walk)}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
`;
}

/* ==========================================================================
   SECCIÓN 9 · PIE DE PÁGINA + extras globales (G2 progreso, G3 separadores, G4 revelado,
   G5 pasaporte de sellos, G7 sonido, G8 huevo de Pascua)
   Textos: src/extras.json · estilos: css/extras.css · comportamiento: js/extras.js
   ========================================================================== */
const EXTRA = JSON.parse(read("src/extras.json"));
/* Enlaces legales: PROVISIONALES ("#" = todavía no existe la página). Poner aquí las direcciones reales. */
const LEGAL = [["privacy", "#"], ["cookies", "#"], ["terms", "#"]];

const greca48 = () => `<div class="greca-div" aria-hidden="true"></div>`;

function soundButton(lang) {
  const e = EXTRA[lang];
  return `<button class="snd" type="button" data-sound-toggle aria-pressed="false" aria-label="${esc(e.sound.label)}" data-on="${esc(e.sound.on)}" data-off="${esc(e.sound.off)}" title="${esc(e.sound.off)}">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="snd__spk" d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path class="snd__w" d="M15.5 9a4.2 4.2 0 010 6M18 6.8a7.6 7.6 0 010 10.4"/><path class="snd__x" d="M15.5 9.5l5 5M20.5 9.5l-5 5"/></svg>
        </button>`;
}

function footerSection(lang) {
  const e = EXTRA[lang];
  const legal = LEGAL.map(([k, u]) => `<li><a href="${u}"${u === "#" ? " data-pending" : ""}>${esc(e.legal[k])}</a></li>`).join("");
  return `<!-- ============ SECCIÓN 9 · PIE DE PÁGINA ============ -->
    <footer class="ft" id="footer" data-footer>
      <div class="ft__band" aria-hidden="true"></div>
      <div class="ft__inner">
        <p class="ft__motto" data-rv>${esc(e.motto)}</p>
        <p class="ft__info" data-rv style="--d:.08s"><span>${esc(e.address)}</span> · <span>${esc(e.hours)}</span></p>
        <nav class="ft__legal" data-rv style="--d:.16s" aria-label="${esc(e.legalLabel)}"><ul>${legal}</ul></nav>
        <div class="ft__row">
          <p class="ft__copy">${esc(e.copy)}</p>
          <button class="btn btn--ghost ft__top" type="button" data-top><span aria-hidden="true">↑</span> ${esc(e.top)}</button>
        </div>
      </div>
    </footer>
`;
}

/* Progreso (G2) y pasaporte (G5): elementos fijos, fuera de #page */
function floaters(lang) {
  const e = EXTRA[lang], p = e.pp;
  const slots = e.stamps.map((s, i) => `<li class="pp__slot" data-slot="${i}"><span class="pp__stamp" aria-hidden="true"><i>${esc(s.split(" · ")[0])}</i><b>${esc(s.split(" · ")[1])}</b></span><span class="sr-only">${esc(s)}</span></li>`).join("");
  return `<div class="progress" aria-hidden="true" data-progress></div>
  <div class="pp" data-pp data-count="${esc(p.count)}" data-stamps='${esc(JSON.stringify(e.stamps))}' data-stamped="${esc(p.stamped)}">
    <button class="pp__pill" type="button" aria-expanded="false" aria-controls="pp-panel" aria-label="${esc(p.open)}" data-pp-pill>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 3h11a2 2 0 012 2v14a2 2 0 01-2 2H6zM6 3v18M10 9h6M10 13h4"/></svg>
      <span class="pp__label">${esc(p.label)}</span> <b class="pp__n" data-pp-n>0/4</b>
    </button>
    <div class="pp__panel" id="pp-panel" role="dialog" aria-label="${esc(p.title)}" hidden data-pp-panel>
      <button class="pp__x" type="button" aria-label="${esc(p.close)}" data-pp-close>×</button>
      <h2 class="pp__title">${esc(p.title)}</h2>
      <ul class="pp__slots">${slots}</ul>
      <p class="pp__msg" data-pp-msg aria-live="polite">${esc(p.hint)}</p>
      <template data-pp-hint>${esc(p.hint)}</template>
      <template data-pp-done><strong>${esc(p.doneTitle)}</strong> ${esc(p.done)}</template>
    </div>
    <p class="pp__toast" role="status" aria-live="polite" data-pp-toast></p>
  </div>
  <div class="egg" aria-hidden="true" data-egg></div>
`;
}

/* Chaski · Guía de la Terminal (js/guide.js + css/guide.css): la mascota como asistente virtual, 100 % frontend.
   Solo aparece en los idiomas que tengan textos en src/guide.json (hoy, español). */
function guideWidget(lang) {
  const g = GUIDE[lang];
  if (!g) return "";
  const data = { greeting: g.greeting, fallback: g.fallback, autoCloseMs: g.autoCloseMs, typing: g.typing, botName: g.botName, youName: g.youName, avatar: g.avatar, intents: g.intents, order: g.order };
  const quick = g.quick.map((q) => `<button class="gd__q" type="button" data-gd-intent="${esc(q.intent)}" data-gd-label="${esc(q.label)}">${esc(q.label)}</button>`).join("\n          ");
  return `<!-- Chaski · Guía de la Terminal: la mascota como asistente (sin APIs). Textos: src/guide.json -->
  <div class="gd" data-guide>
    <p class="gd__bubble" data-gd-bubble aria-hidden="true">${esc(g.bubble)}</p>
    <button class="gd__fab" type="button" aria-expanded="false" aria-controls="gd-win" aria-label="${esc(g.fab)}" data-gd-open>
      <span class="gd__medal"><img class="gd__mascot" src="${esc(g.avatar)}" width="1104" height="992" alt=""></span>
      <span class="gd__dot" role="img" aria-label="${esc(g.fabStatus)}" title="${esc(g.fabStatus)}"></span>
    </button>
    <section class="gd__win" id="gd-win" role="dialog" aria-label="${esc(g.title)}" hidden data-gd-win>
      <header class="gd__head">
        <span class="gd__ava gd__ava--lg" aria-hidden="true"><img src="${esc(g.avatar)}" width="1104" height="992" alt=""></span>
        <div class="gd__ht">
          <h2 class="gd__title">${esc(g.title)}</h2>
          <p class="gd__sub">${esc(g.sub)}</p>
        </div>
        <button class="gd__x" type="button" aria-label="${esc(g.close)}" data-gd-close>×</button>
      </header>
      <div class="gd__log" role="log" aria-live="polite" data-gd-log></div>
      <div class="gd__quick" role="group" aria-label="${esc(g.quickLabel)}">
          ${quick}
      </div>
      <form class="gd__form" data-gd-form autocomplete="off">
        <label class="sr-only" for="gd-input">${esc(g.inputLabel)}</label>
        <input class="gd__input" id="gd-input" type="text" maxlength="120" placeholder="${esc(g.placeholder)}" enterkeyhint="send" data-gd-input>
        <button class="gd__send" type="submit">${esc(g.send)}</button>
      </form>
    </section>
    <script type="application/json" data-gd-data>${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
  </div>
`;
}

/* Mascota acompañante (js/mascot.js + css/mascot.css): decoración fija, sin texto ni burbujas */
function companion() {
  return `<!-- Mascota acompañante: una expresión por sección / Andén -->
  <div class="ptm" data-ptm data-mood="neutral" data-at="hero" aria-hidden="true"><div class="ptm__fly"><div class="ptm__hop">${companionSvg()}</div></div></div>
`;
}

function fabButton(lang) {
  const b = BOLETO[lang];
  return `<!-- Botón flotante: aparece al bajar más de 120 vh y se esconde mientras se ve la sección 7 (js/boleto.js) -->
  <a class="bt-fab" href="#boleto" data-boleto-fab><span aria-hidden="true">🎟️</span> ${esc(b.fab)}</a>
`;
}

/* Cabecera + menú móvil. En la portada los enlaces son anclas (#menu…); en /story/ apuntan a /<idioma>/#… */
function siteHeader(lang, t, base, path) {
  const keys = ["menu", "story", "visit"];
  const navLinks = (cls) => keys.map((k, i) =>
    `<li${cls ? ` style="--i:${i}"` : ""}><a${cls ? "" : ' class="link-draw"'} href="${base}#${k}">${esc(t.nav[k])}</a></li>`).join("");
  return `<!-- ============ SECCIÓN 2 · CABECERA ============ -->
    <header class="site-header" id="site-header">
      <div class="site-header__bar">
        <a class="brand" href="/${lang}/" aria-label="${esc(t.homeLabel)}">${lockupStatic()}</a>

        <p class="status" id="status" data-state="closed" hidden>
          <span class="status__dot" aria-hidden="true"></span>
          <span class="status__text"></span>
        </p>

        <nav class="site-nav" aria-label="${esc(t.navLabel)}">
          <ul>${navLinks(false)}</ul>
        </nav>

        ${langSwitch(lang, t, path)}
        ${soundButton(lang)}

        <a class="pass" href="${base}#boleto">${esc(t.pass)}</a>

        <button class="burger" id="menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-menu"
                aria-label="${esc(t.menuOpen)}" data-label-open="${esc(t.menuOpen)}" data-label-close="${esc(t.menuClose)}">
          <span class="burger__bar"></span><span class="burger__bar"></span>
        </button>
      </div>
      <div class="site-header__greca greca-step" aria-hidden="true"></div>
    </header>

    <div class="mobile-menu" id="mobile-menu">
      <ul class="mobile-menu__links">${navLinks(true)}</ul>
      <div class="mobile-menu__tail">
        ${langSwitch(lang, t, path)}
        ${soundButton(lang)}
        <a class="pass" href="${base}#boleto">${esc(t.pass)}</a>
      </div>
    </div>
`;
}

function page(lang) {
  const t = STR[lang];
  const seo = SITE_URL
    ? `<link rel="canonical" href="${SITE_URL}/${lang}/">\n  ` +
      LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${SITE_URL}/${l}/">`).join("\n  ") +
      `\n  <link rel="alternate" hreflang="x-default" href="${SITE_URL}/en/">`
    : `<!-- VISTA PREVIA: al publicar en el dominio definitivo, ejecutar: SITE_URL=https://tudominio node tools/build.mjs -->\n  <meta name="robots" content="noindex, nofollow">`;

  const words = t.hero.words.map((w, i) => `<span class="w"><span class="w__in" style="--i:${i}">${esc(w)}</span></span>`).join(" ");

  return `<!doctype html>
<html lang="${t.htmlLang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(t.title)}</title>
  <meta name="description" content="${esc(t.description)}">
  ${seo}
  <meta name="theme-color" content="#a72607">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">

  <link rel="preload" href="/assets/fonts/big-shoulders-display-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/outfit-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/mascot.svg" as="image" fetchpriority="high">
  <link rel="preload" href="/assets/img/casita-marco.webp" as="image">

  <!-- Antes del primer pintado decide si hay intro (solo la primera visita de cada sesión; "?intro" la fuerza).
       Sin intro, la cabecera y la portada animan al cargar. Si el script de la intro fallara, a los 7 s se
       revela todo igualmente. -->
  <script>
    (function () {
      var d = document.documentElement;
      d.classList.add("js");
      var show = true;
      try { show = /[?&]intro(=|&|$)/.test(location.search) || !sessionStorage.getItem("pt-intro"); } catch (e) {}
      d.classList.add(show ? "has-intro" : "intro-reveal");
      if (show) setTimeout(function () { d.classList.add("intro-reveal"); }, 7000);
    })();
  </script>

  <link rel="stylesheet" href="/css/base.css">
  <link rel="stylesheet" href="/css/header.css">
  <link rel="stylesheet" href="/css/hero.css">
  <link rel="stylesheet" href="/css/visa.css">
  <link rel="stylesheet" href="/css/scene.css">
  <link rel="stylesheet" href="/css/carta.css">
  <link rel="stylesheet" href="/css/story.css">
  <link rel="stylesheet" href="/css/boleto.css">
  <link rel="stylesheet" href="/css/visit.css">
  <link rel="stylesheet" href="/css/extras.css">
  ${GUIDE[lang] ? '<link rel="stylesheet" href="/css/guide.css">' : ""}
  <link rel="stylesheet" href="/css/mascot.css">${REVIEWS_OK ? '\n  <link rel="stylesheet" href="/css/reviews.css">' : ""}

  <script type="application/ld+json">
${jsonLd(lang, t)}
  </script>
</head>
<body>
  <a class="skip-link" href="#main">${esc(t.skipLink)}</a>

  <div id="page">

    ${siteHeader(lang, t, "", "")}

    <main id="main" tabindex="-1">

      <!-- ============ SECCIÓN 3 · PORTADA ============ -->
      <section class="hero" data-hero>
        <div class="hero__inner">
          <div class="hero__copy" data-hero-copy>
            <h1 class="hero__title">
              <span class="hero__line1">${words}</span>
              <span class="hero__line2 rv rv-up" style="--d:.3s">${esc(t.hero.line2)}</span>
            </h1>
            <p class="hero__sub rv rv-up" style="--d:.4s">${esc(t.hero.sub)}</p>
            <div class="hero__cta">
              <a class="btn btn--primary rv rv-up" style="--d:.6s" href="#menu">${esc(t.hero.cta1)}</a>
              <a class="btn btn--ghost rv rv-up" style="--d:.7s" href="#visit">${esc(t.hero.cta2)}</a>
            </div>
          </div>

          <div class="hero__mascot">
            <div class="mascot__scroll" data-mascot-scroll><div class="mascot__enter"><div class="mascot__float"><div class="mascot__tilt" data-mascot-tilt>
              <figure class="visa">
                <div class="visa__paper">
                  <p class="visa__bar" aria-hidden="true"><span>${esc(t.hero.visaTop)}</span><span>${esc(t.hero.visaNo)}</span></p>
                  <div class="visa__photo"><img src="/assets/img/pollo.jpg" width="900" height="796" alt="${esc(t.hero.chickenAlt)}" fetchpriority="high"></div>
                  <p class="visa__mrz" aria-hidden="true">P&lt;PER&lt;PERUVIAN&lt;TERMINAL&lt;&lt;ULEMISTE&lt;TLN&lt;&lt;&lt;&lt;</p>
                </div>
                <div class="postmark" role="img" aria-label="${esc(t.hero.postmarkAlt)}">
                  <svg class="postmark__ring" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
                    <defs>
                      <path id="pm-top" d="M30 100A70 70 0 0 1 170 100"/>
                      <path id="pm-bot" d="M24 100A76 76 0 0 0 176 100"/>
                    </defs>
                    <circle class="pm-disc" cx="100" cy="100" r="97"/>
                    <circle class="pm-dots" cx="100" cy="100" r="92"/>
                    <circle class="pm-line" cx="100" cy="100" r="58"/>
                    <text class="pm-text"><textPath href="#pm-top" startOffset="50%" text-anchor="middle">LIM ✈&#xFE0E; TLL</textPath></text>
                    <text class="pm-text pm-text--b"><textPath href="#pm-bot" startOffset="50%" text-anchor="middle">${esc(t.hero.postmark)}</textPath></text>
                  </svg>
                  <img class="postmark__mascot" src="/assets/mascot.svg" width="1104" height="992" alt="${esc(t.hero.mascotAlt)}">
                </div>
              </figure>
            </div></div></div></div>
          </div>
        </div>

        <a class="hero__scroll" href="#menu">
          <span>${esc(t.hero.scroll)}</span>
          <svg viewBox="0 0 26 20" aria-hidden="true" focusable="false"><path d="M2 2H10V9H18V16H24"/></svg>
        </a>
        <div class="hero__greca" data-hero-greca aria-hidden="true"></div>
      </section>

      ${cartaSection(lang, t)}
      ${greca48()}
      ${boletoSection(lang)}
      ${greca48()}
      ${storySection(lang)}
      ${greca48()}
      ${reviewsSection(lang)}
      ${visitSection(lang)}
    </main>
    ${footerSection(lang)}
  </div>

  <!-- ============ INTRO · LA CASITA ============
       La intro es la foto real de la casita, con el cartel y las bombillas que se encienden, nieve y las
       puertas que se abren hacia la portada. La pone en marcha js/intro.js; sin JS (o si ya se vio en la
       sesión) no existe. Detalles de capas y coordenadas: css/scene.css -->
  <div class="scene" id="scene" role="dialog" aria-modal="true" aria-label="Peruvian Terminal">
    <button class="scene__skip" type="button" data-scene-skip>${esc(t.introSkip)}</button>
    <div class="scene__cam" data-cam aria-hidden="true">
      <div class="scene__sway">
        <div class="scene__world" data-world>
          <span class="fx fx-skybox"></span>
          <span class="fx fx-interior"></span>
          <img class="scene__frame" src="/assets/img/casita-marco.webp" width="1177" height="825" alt="" decoding="async">
          <img class="scene__leaf scene__leaf--l" src="/assets/img/puerta-izq.jpg" width="192" height="390" alt="" decoding="async">
          <img class="scene__leaf scene__leaf--r" src="/assets/img/puerta-der.jpg" width="190" height="390" alt="" decoding="async">
          <span class="fx fx-sheen"></span>
          <span class="fx fx-sign fx-sign--glow"></span>
          <span class="fx fx-sign fx-sign--off"></span>
${BULBS.map(([x, y], i) => `          <span class="fx fx-bulb" style="--x:${x};--y:${y};--i:${i};--tw:${(2.6 + ((i * 7) % 5) * 0.45).toFixed(2)}s"></span>`).join("\n")}
        </div>
      </div>
    </div>
    <div class="scene__vignette" aria-hidden="true"></div>
    <p class="scene__cue" data-cue>${esc(t.introCue)}<i aria-hidden="true"></i></p>
    <canvas class="scene__snow" data-snow aria-hidden="true"></canvas>
  </div>

  ${fabButton(lang)}
  ${floaters(lang)}
  ${companion()}
  ${guideWidget(lang)}
  <script src="/js/intro.js" defer></script>
  <script src="/js/site.js" defer></script>
  <script src="/js/carta.js" defer></script>
  <script src="/js/story.js" defer></script>
  <script src="/js/boleto.js" defer></script>
  <script src="/js/visit.js" defer></script>
  <script src="/js/extras.js" defer></script>
  <script src="/js/mascot.js" defer></script>${GUIDE[lang] ? '\n  <script src="/js/guide.js" defer></script>' : ""}${REVIEWS_OK ? '\n  <script src="/js/reviews.js" defer></script>' : ""}
</body>
</html>
`;
}

for (const lang of LANGS) { write(`${lang}/index.html`, page(lang)); write(`${lang}/story/index.html`, storyPage(lang)); }

if (SITE_URL) {
  write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
    ["", "story/"].flatMap((pth) => LANGS.map((l) => `  <url>\n    <loc>${SITE_URL}/${l}/${pth}</loc>\n` +
      LANGS.map((o) => `    <xhtml:link rel="alternate" hreflang="${o}" href="${SITE_URL}/${o}/${pth}"/>`).join("\n") + `\n  </url>`)).join("\n") + `\n</urlset>\n`);
  write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
} else {
  write("robots.txt", `User-agent: *\nDisallow: /\n`);
}
console.log(`ok · ${LANGS.map((l) => l + "/index.html, " + l + "/story/index.html").join(", ")}${SITE_URL ? " · producción " + SITE_URL : " · vista previa (noindex)"}`);
