/* ==========================================================================
   Peruvian Terminal · mini generador de códigos QR (sin dependencias)
   Solo lo necesario: modo byte, versión 2 (25 × 25), corrección de errores M (≈15 %).
   Admite textos de hasta 26 caracteres ASCII (https://trackingtable.com = 25).
   Se usa desde tools/build.mjs y genera un SVG real y escaneable.
   ========================================================================== */

const V = 2, SIZE = 17 + 4 * V;           // 25
const DATA_CW = 28, EC_CW = 16;           // versión 2-M: 28 de datos + 16 de corrección = 44
const ECL_BITS = 0;                       // M = 00

/* ---------- Reed-Solomon sobre GF(256), polinomio 0x11D ---------- */
const EXP = new Array(512), LOG = new Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; }
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
const gmul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

function rsGenerator(deg) {
  let g = [1];
  for (let i = 0; i < deg; i++) {
    const next = new Array(g.length + 1).fill(0);
    g.forEach((c, j) => { next[j] ^= c; next[j + 1] ^= gmul(c, EXP[i]); });
    g = next;
  }
  return g;                                 // coeficientes de mayor a menor grado
}
function rsRemainder(data, deg) {
  const gen = rsGenerator(deg), rem = new Array(deg).fill(0);
  for (const b of data) {
    const f = b ^ rem.shift();
    rem.push(0);
    if (f) gen.slice(1).forEach((c, i) => { rem[i] ^= gmul(c, f); });
  }
  return rem;
}

/* ---------- Datos ---------- */
function codewords(text) {
  const bytes = [...Buffer.from(text, "utf8")];
  if (bytes.length > 26) throw new Error("QR: texto demasiado largo para versión 2-M (máx. 26 bytes)");
  const bits = [];
  const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
  put(0b0100, 4); put(bytes.length, 8); bytes.forEach((b) => put(b, 8));
  const cap = DATA_CW * 8;
  put(0, Math.min(4, cap - bits.length));
  while (bits.length % 8) bits.push(0);
  const out = [];
  for (let i = 0; i < bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8).join(""), 2));
  for (let pad = 0xec; out.length < DATA_CW; pad ^= 0xec ^ 0x11) out.push(pad);
  return out.concat(rsRemainder(out, EC_CW));
}

/* ---------- Matriz ---------- */
const MASKS = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x, y) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => ((((x * y) % 2) + ((x * y) % 3)) % 2) === 0,
  (x, y) => ((((x + y) % 2) + ((x * y) % 3)) % 2) === 0,
];

function build(cw, mask) {
  const m = Array.from({ length: SIZE }, () => new Array(SIZE).fill(false));
  const fn = Array.from({ length: SIZE }, () => new Array(SIZE).fill(false));
  const set = (x, y, v) => { m[y][x] = v; fn[y][x] = true; };

  for (let i = 0; i < SIZE; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }        // temporizadores
  const finder = (cx, cy) => {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
      if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) set(x, y, d !== 2 && d !== 4);
    }
  };
  finder(3, 3); finder(SIZE - 4, 3); finder(3, SIZE - 4);
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++)                         // alineación (18, 18)
    set(18 + dx, 18 + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);

  const format = (mk) => {
    const data = (ECL_BITS << 3) | mk;
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const bits = ((data << 10) | rem) ^ 0x5412, bit = (i) => ((bits >>> i) & 1) !== 0;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(SIZE - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, SIZE - 15 + i, bit(i));
    set(8, SIZE - 8, true);                                                                 // módulo oscuro
  };
  format(0);                                                                                // reserva el sitio

  let i = 0;
  for (let right = SIZE - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < SIZE; vert++) for (let j = 0; j < 2; j++) {
      const x = right - j, upward = ((right + 1) & 2) === 0, y = upward ? SIZE - 1 - vert : vert;
      if (!fn[y][x] && i < cw.length * 8) { m[y][x] = ((cw[i >>> 3] >>> (7 - (i & 7))) & 1) !== 0; i++; }
    }
  }
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (!fn[y][x] && MASKS[mask](x, y)) m[y][x] = !m[y][x];
  format(mask);
  return m;
}

function penalty(m) {
  let p = 0;
  const line = (get) => {
    for (let a = 0; a < SIZE; a++) {
      let run = 1;
      for (let b = 1; b <= SIZE; b++) {
        if (b < SIZE && get(a, b) === get(a, b - 1)) run++;
        else { if (run >= 5) p += run - 2; run = 1; }
      }
    }
  };
  line((a, b) => m[a][b]); line((a, b) => m[b][a]);
  for (let y = 0; y < SIZE - 1; y++) for (let x = 0; x < SIZE - 1; x++)
    if (m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
  const dark = m.flat().filter(Boolean).length;
  p += Math.floor(Math.abs((dark * 20) / (SIZE * SIZE) - 10)) * 10;
  return p;
}

/** Devuelve { size, path } : path es un solo "d" de SVG con un cuadradito por módulo oscuro */
export function qr(text) {
  const cw = codewords(text);
  let best = null, bestP = Infinity;
  for (let mk = 0; mk < 8; mk++) {
    const m = build(cw, mk), p = penalty(m);
    if (p < bestP) { bestP = p; best = m; }
  }
  let d = "";
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (!best[y][x]) continue;
      let w = 1; while (x + w < SIZE && best[y][x + w]) w++;                                // agrupa tramos horizontales
      d += `M${x} ${y}h${w}v1h-${w}z`; x += w - 1;
    }
  }
  return { size: SIZE, path: d };
}
