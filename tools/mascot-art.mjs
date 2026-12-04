/* ==========================================================================
   Peruvian Terminal · mascota acompañante (SVG con 9 expresiones)
   Parte del dibujo original assets/mascot.svg: se conservan el borde grueso de pegatina, el tocado,
   las orejeras y el contorno de la cara, y se QUITAN ojos y boca para dibujarlos aparte, uno por expresión.
   Colores: crema #F3D878 y terracota #A62C18. Se inserta inline (aria-hidden) en tools/build.mjs.
   ========================================================================== */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CREAM = "#F3D878", INK = "#A62C18";

/* Subtrazados del original que son ojos y boca (se eliminan; se redibujan por expresión) */
const FEATURE_SUBPATHS = new Set([4, 5, 6, 7, 10, 11]);

function basePaths() {
  const svg = readFileSync(join(ROOT, "assets/mascot.svg"), "utf8");
  const [cream, ink] = [...svg.matchAll(/<path fill="#\w+" fill-rule="evenodd" d="([^"]*)"/g)].map((m) => m[1]);
  const subs = ink.match(/M[^M]*/g).filter((_, i) => !FEATURE_SUBPATHS.has(i));
  return { cream, ink: subs.join("") };
}

/* La cara está girada ≈ 34,8°: las expresiones se dibujan en un marco local (ojos a ±95,6; boca en 3, 137) */
const FACE = "translate(448.5 631.5) rotate(34.8)";
const EYE_L = "translate(-95.6 0) scale(1.18)", EYE_R = "translate(95.6 0) scale(1.18)", MOUTH = "translate(3 137) scale(1.18)";   // un 18 % más grandes: se leen mejor a 110 px
const S = (w = 22) => `fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const F = `fill="${INK}"`;

const ringEye = (w = 89, h = 61, sw = 24) => `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="14" ${S(sw)}/>`;
const arcEye = `<path d="M-40 16Q0 -34 40 16" ${S(22)}/>`;
const heart = `<path d="M0 30C-56 -4 -44 -48 -17 -48C-6 -48 0 -40 0 -33C0 -40 6 -48 17 -48C44 -48 56 -4 0 30Z" ${F}/>`;

const EXPRESSIONS = {
  /* 1 · Neutra (Hero) */
  neutral: `
    <g transform="${EYE_L}"><g class="blink">${ringEye()}</g></g><g transform="${EYE_R}"><g class="blink">${ringEye()}</g></g>
    <g transform="${MOUTH}"><rect x="-68" y="-26" width="136" height="52" rx="22" ${S(22)}/></g>`,
  /* Pollo a la brasa · Sonriente / Hambrienta: ojos grandes alegres y boca abierta */
  hungry: `
    <g transform="${EYE_L}"><g class="blink">${ringEye(104, 74)}<circle r="15" ${F}/></g></g><g transform="${EYE_R}"><g class="blink">${ringEye(104, 74)}<circle r="15" ${F}/></g></g>
    <g transform="${MOUTH}"><path d="M-66 -22Q3 -30 68 -22Q62 46 3 46Q-60 46 -66 -22Z" ${F}/><ellipse cx="3" cy="30" rx="28" ry="12" fill="${CREAM}"/></g>`,
  /* Tradición peruana y Reseñas · Feliz: ojos curvados hacia arriba y sonrisa cálida */
  happy: `
    <g transform="${EYE_L}">${arcEye}</g><g transform="${EYE_R}">${arcEye}</g>
    <g transform="${MOUTH}"><path d="M-66 -22Q3 56 70 -22" ${S(22)}/></g>`,
  /* Chaufa · Sorprendida: ojos redondos al 125 % y boca en "O" pequeña */
  surprised: `
    <g transform="${EYE_L}"><g class="blink"><circle r="42" ${S(22)}/><circle r="11" ${F}/></g></g><g transform="${EYE_R}"><g class="blink"><circle r="42" ${S(22)}/><circle r="11" ${F}/></g></g>
    <g transform="${MOUTH}"><circle cx="3" cy="2" r="17" ${S(16)}/></g>`,
  /* Street food · Guiño: ojo derecho cerrado en línea y sonrisa ladeada 5° */
  wink: `
    <g transform="${EYE_L}"><g class="blink">${ringEye()}</g></g>
    <g transform="${EYE_R}"><path d="M-44 0H44" ${S(22)}/></g>
    <g transform="${MOUTH} rotate(5)"><path d="M-56 -16Q3 42 62 -16" ${S(20)}/></g>`,
  /* Extras · Saboreando: ojos entrecerrados y sonrisa con la lengua asomando */
  savor: `
    <g transform="${EYE_L}"><rect x="-44" y="-11" width="88" height="22" rx="11" ${S(16)}/></g><g transform="${EYE_R}"><rect x="-44" y="-11" width="88" height="22" rx="11" ${S(16)}/></g>
    <g transform="${MOUTH}"><path d="M-62 -18Q3 44 68 -18" ${S(20)}/><path d="M6 12Q36 84 66 6Z" ${F} stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><path d="M36 22V50" fill="none" stroke="${CREAM}" stroke-width="5" stroke-linecap="round"/></g>`,
  /* Bebidas · Brindis: ojos cerrados felices (la cabeza se inclina 6° por CSS) y una chispa crema sobre el tocado */
  toast: `
    <g transform="${EYE_L}">${arcEye}</g><g transform="${EYE_R}">${arcEye}</g>
    <g transform="${MOUTH}"><path d="M-48 -14Q3 34 54 -14" ${S(20)}/></g>`,
  /* Boleto Terminal · Encantada: ojos brillantes y mejillas terracota */
  charmed: `
    <g transform="${EYE_L}"><g class="blink"><ellipse rx="38" ry="46" ${F}/><circle cx="-12" cy="-15" r="12" fill="${CREAM}"/><circle cx="13" cy="14" r="5" fill="${CREAM}"/></g></g>
    <g transform="${EYE_R}"><g class="blink"><ellipse rx="38" ry="46" ${F}/><circle cx="-12" cy="-15" r="12" fill="${CREAM}"/><circle cx="13" cy="14" r="5" fill="${CREAM}"/></g></g>
    <ellipse cx="-132" cy="96" rx="24" ry="14" ${F} opacity=".6"/><ellipse cx="132" cy="96" rx="24" ry="14" ${F} opacity=".6"/>
    <g transform="${MOUTH}"><path d="M-40 -12Q3 28 46 -12" ${S(20)}/></g>`,
  /* Visítanos y pie de página · Enamorada: ojos de corazón terracota */
  love: `
    <g transform="${EYE_L}"><g class="blink">${heart}</g></g><g transform="${EYE_R}"><g class="blink">${heart}</g></g>
    <g transform="${MOUTH}"><path d="M-46 -14Q3 36 52 -14" ${S(20)}/></g>`,
};

/* Chispa crema sobre el tocado (solo en Brindis), en coordenadas del dibujo */
const SPARK = `<g data-ex="toast"><g transform="translate(846 196)"><path d="M0 -62L15 -15L62 0L15 15L0 62L-15 15L-62 0L-15 -15Z" fill="${CREAM}"/><circle cx="64" cy="-52" r="9" fill="${CREAM}"/><circle cx="-60" cy="50" r="7" fill="${CREAM}"/></g></g>`;

export const MOODS = Object.keys(EXPRESSIONS);

/** SVG inline listo para insertar (aria-hidden: es solo decoración) */
export function companionSvg() {
  const { cream, ink } = basePaths();
  const faces = Object.entries(EXPRESSIONS).map(([id, g]) => `<g class="ptm-ex" data-ex="${id}">${g}</g>`).join("");
  return `<svg class="ptm__svg" viewBox="0 0 1104 992" aria-hidden="true" focusable="false"><path fill="${CREAM}" fill-rule="evenodd" d="${cream}"/><path fill="${INK}" fill-rule="evenodd" d="${ink}"/><g transform="${FACE}">${faces}</g>${SPARK.replace('data-ex="toast"', 'class="ptm-ex" data-ex="toast"')}</svg>`;
}
