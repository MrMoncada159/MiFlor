/* =====================================================================
 *  FLOR ANGELINA  —  Obra generativa 100% ASCII (Móvil & Escritorio)
 *  HTML5 Canvas (atlas de glifos pre-renderizado) + Web Audio API
 *  Línea de tiempo exacta: p = audio.currentTime / audio.duration
 * ===================================================================== */
'use strict';
(() => {

// ------------------------------------------------------------------ CONFIG
const KNOWN_TRACKS = ['Je Te Laisserai Des Mots - Patrick Watson (Piano Cover).mp3'];
const FALLBACK_DURATION = 169.5;
const FALL_DUR = 1.35;                  // duración de la caída de la estrella antes de tocar el suelo (s)
const MONO = '"JetBrains Mono","Fira Code","Cascadia Mono",Consolas,"Courier New",monospace';
const SCRIPT = '"Great Vibes","Parisienne","Alex Brush","Segoe Script","Brush Script MT","Lucida Handwriting",cursive';
const DCAM = 4.6;
const PARAMS = new URLSearchParams(location.search);
const PREVIEW = PARAMS.has('p') ? parseFloat(PARAMS.get('p')) : null;
const PREVIEW_FALL = PARAMS.has('fall') ? parseFloat(PARAMS.get('fall')) : null;

// ------------------------------------------------------------------ MATH
const PI = Math.PI, TAU = PI * 2;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const easeOut3 = t => { const u = 1 - clamp(t, 0, 1); return 1 - u * u * u; };
const sin = Math.sin, cos = Math.cos, sqrt = Math.sqrt, abs = Math.abs, exp = Math.exp;
function hash(a, b, c) {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul((c | 0) + 0x3c6ef372 | 0, 0x85ebca6b);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
function mulberry(seed) {
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------------ PALETA (materiales x 16 niveles de luz)
const MAT_DEFS = [
  ['STAR',     ['#182038', '#6878a8', '#cad4ff', '#ffffff']],
  ['STARGOLD', ['#3a280a', '#a8822c', '#ffd166', '#fff8df']],
  ['STEM',     ['#082812', '#176c32', '#33bd5f', '#92e86c', '#dcffb2']],
  ['LEAF',     ['#061f0d', '#105426', '#229644', '#60d665', '#c8f8a4']],
  ['LWHITE',   ['#321c2a', '#8e7082', '#d8bccd', '#f5dce9', '#ffffff']],
  ['LPINK',    ['#42041c', '#b50e52', '#ff247e', '#ff549c', '#ff85b8']],
  ['LSPOT',    ['#200008', '#4a0014', '#6b0020', '#940e34', '#ba264e']],
  ['THROAT',   ['#20380a', '#5a8e24', '#a8e063', '#d9f8a4', '#f4ffe4']],
  ['ANTHER',   ['#452600', '#ad7212', '#ffd166', '#ffeaab', '#fffbf0']],
  ['FILAMENT', ['#1e2e14', '#657e4e', '#c6dca8', '#edf8dc', '#ffffff']],
  ['OFIRE',    ['#3c0c00', '#a82800', '#ff5500', '#ff7b24', '#ffb678']],
  ['OMAND',    ['#421d00', '#b35c00', '#ffa62b', '#ffbc54', '#ffe29e']],
  ['AMBER',    ['#361900', '#8f4c00', '#ffb300', '#ffd04d', '#ffeba8']],
  ['GYELLOW',  ['#362a00', '#9c7a00', '#f5cf20', '#ffe047', '#fff299']],
  ['GORANGE',  ['#381200', '#a64100', '#ff7315', '#ff9940', '#ffd099']],
  ['GCENTER',  ['#120600', '#331804', '#56300c', '#875a18', '#be9332']],
  ['ROSE',     ['#1e0208', '#54061e', '#7a0c2e', '#ba1f4b', '#e85a7c']],
  ['PURPLE',   ['#1e0e2e', '#583282', '#a876dc', '#d4b0f5', '#f5eaff']],
  ['TEXT',     ['#4a3004', '#be841c', '#ffd166', '#fff0be', '#ffffff']],
  ['TEXTPINK', ['#4a0e28', '#b83472', '#ff85b8', '#ffd2e8', '#ffffff']],
  ['FLASH',    ['#382812', '#b89044', '#fff0bf', '#ffffff', '#ffffff']],
  ['UI',       ['#181822', '#4c4c5c', '#a2a2b6', '#dcdceb', '#ffffff']],
];
const M = {}; MAT_DEFS.forEach(([n], i) => { M[n] = i; });
const LEVELS = 16;
const PALETTE = [];
(function buildPalette() {
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  for (const [, stops] of MAT_DEFS) {
    const s = stops.map(hex);
    for (let l = 0; l < LEVELS; l++) {
      const t = l / (LEVELS - 1) * (s.length - 1);
      const i = Math.min(s.length - 2, Math.floor(t)), f = t - i;
      const c = s[i].map((v, k) => Math.round(v + (s[i + 1][k] - v) * f));
      PALETTE.push(`rgb(${c[0]},${c[1]},${c[2]})`);
    }
  }
})();

// ------------------------------------------------------------------ GLIFOS
const GLYPHS = [...' ·.:-=+*#%@|/\\~;&$_\'`,^()[]Tcoapbri'];
const GI = {}; GLYPHS.forEach((c, i) => { GI[c] = i; });
const RAMP = ['·', ':', '-', '=', '+', '*', '#', '%', '@'].map(c => GI[c]);   // sombra -> brillo
const STREAK = ['~', '-', '=', '*', '+', ':', '·', '.', '~', '-'].map(c => GI[c]);

// ------------------------------------------------------------------ CANVAS / REJILLA / ATLAS COMPACTO
const canvas = document.getElementById('art');
const ctx = canvas.getContext('2d', { alpha: false });
let dpr = 1, cw = 5, ch = 7, cols = 0, rows = 0, NC = 0, ox = 0, oy = 0;
let isPortrait = false;
let GCX = 0, GCY = 0, K = 1, KX = 1, KY = 1, YC = 0, TOPY = 1;
let ACT2_S = 1.0, ACT2_TY = 0.0, SETTLE_S = 0.54, SETTLE_TY = -0.5;
let glyphBuf, colorBuf, zBuf;
let atlas = null;
const PAL_COLS = 4;
let atlasBlockW = 0, atlasPalRows = 0;
const bloomA = document.createElement('canvas'), bloomB = document.createElement('canvas');
const bctxA = bloomA.getContext('2d'), bctxB = bloomB.getContext('2d');

// Luz 3D (arriba-izquierda-frente)
const LX = -0.42 / 0.965, LY = 0.58 / 0.965, LZ = -0.68 / 0.965;
let HX = LX, HY = LY, HZ = LZ - 1; { const l = sqrt(HX * HX + HY * HY + HZ * HZ); HX /= l; HY /= l; HZ /= l; }
const AMB = 0.14, DIF = 0.62, SPEC = 0.36, RIM = 0.12;

// Estado de audio / reactividad / escena
let state = 'intro';                    // 'intro' -> 'falling' -> 'playing'
let fallT = 0;
let BASS = 0, MIDS = 0, HIGHS = 0, BASSGLOW = 0, MASTER = 1;
let RT = 0;
const WRES = 128; const WAVE = new Float32Array(WRES * 2);
let pulses = [];
let FRONT = -1e9;

// Transformación del grupo activo
const G = { r0: 1, r1: 0, r2: 0, r3: 0, r4: 1, r5: 0, r6: 0, r7: 0, r8: 1, s: 1, tx: 0, ty: 0, tz: 0 };
function setGroup(yaw, pitch, s, tx, ty, tz) {
  const cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch);
  G.r0 = cy; G.r1 = 0; G.r2 = sy;
  G.r3 = sy * sp; G.r4 = cp; G.r5 = -cy * sp;
  G.r6 = -sy * cp; G.r7 = sp; G.r8 = cy * cp;
  G.s = s; G.tx = tx; G.ty = ty; G.tz = tz;
}
let PX_ = 0, PY_ = 0, PZ_ = 0, VX_ = 0, VY_ = 0, VZ_ = 0;
function xfP(x, y, z) {
  PX_ = G.s * (G.r0 * x + G.r1 * y + G.r2 * z) + G.tx;
  PY_ = G.s * (G.r3 * x + G.r4 * y + G.r5 * z) + G.ty;
  PZ_ = G.s * (G.r6 * x + G.r7 * y + G.r8 * z) + G.tz;
}
function xfV(x, y, z) {
  VX_ = G.r0 * x + G.r1 * y + G.r2 * z;
  VY_ = G.r3 * x + G.r4 * y + G.r5 * z;
  VZ_ = G.r6 * x + G.r7 * y + G.r8 * z;
}
let SGX = 0, SGY = 0;
function project(X, Y, Z) { const w = DCAM / (DCAM + Z); SGX = GCX + X * w * KX; SGY = GCY - (Y - YC) * w * KY; return w; }

// ------------------------------------------------------------------ ESCRITURA EN LA MATRIZ
function put(x, y, z, I, mat, g) {
  if (x < 0 || y < 0 || x >= cols || y >= rows) return;
  const i = y * cols + x;
  if (z >= zBuf[i]) return;
  zBuf[i] = z;
  if (I < 0.04) { glyphBuf[i] = 0; return; }
  const L = I > 1 ? 1 : I;
  glyphBuf[i] = g || RAMP[(L * 8.999) | 0];
  colorBuf[i] = mat * LEVELS + ((L * 15.999) | 0);
}

// emit = put + disolución poética por viento
function emit(gx, gy, z, I, mat, g, sa, sb) {
  if (gx < FRONT + 10) {
    const behind = FRONT - gx;
    if (behind > 0) {
      const h = hash(sa, sb, 77);
      const life = 12 + h * 58;
      const f = behind / life;
      if (f >= 1 || h < f * 0.94) return;
      const gust = behind * (0.45 + h * 1.65);
      gx += gust;
      gy += sin(h * 37.0 + behind * 0.09) * behind * 0.14 - behind * (0.12 + (h - 0.4) * 0.18);
      const k1 = 1 - f;
      I = I * k1 * k1 * 0.85 + 0.5 * k1 * exp(-behind * 0.22);
      if (f > 0.06) {
        g = f > 0.48 ? (h < 0.5 ? GI['·'] : GI['.'])
          : f > 0.22 ? (h < 0.5 ? GI[':'] : GI['~'])
          : STREAK[(h * 9973 | 0) % STREAK.length];
      }
      z -= 0.4;
    } else {
      I += (10 + behind) * 0.025;
    }
  }
  put(Math.floor(gx), Math.floor(gy), z, I, mat, g);
}

// superficie iluminada en espacio de cámara
function surf(X, Y, Z, nx, ny, nz, mat, g, Ib, wv, zb, sa, sb) {
  const w = DCAM / (DCAM + Z);
  const gx = GCX + X * w * KX, gy = GCY - (Y - YC) * w * KY;
  if (gy < -2 || gy > rows + 2 || gx > cols + 2 || gx < -90) return;
  let back = 1;
  if (nz > 0) { nx = -nx; ny = -ny; nz = -nz; back = 0.78; }
  const d = nx * LX + ny * LY + nz * LZ;
  let I = AMB + (d > 0 ? d * DIF : 0);
  const h = nx * HX + ny * HY + nz * HZ;
  if (h > 0.55) { let q = h * h; q *= q; const q4 = q; q *= q; q *= q; I += q * q4 * SPEC; }
  const r = 1 + nz;
  I = I * back + r * r * RIM;
  I = I * (1.06 - Z * 0.16) + Ib + wv + BASSGLOW;
  emit(gx, gy, Z + zb, I * MASTER, mat, g, sa, sb);
}

function lineGlyph(dx, dy) {
  const px = dx * 0.72, py = dy;
  const a = Math.atan2(abs(py), abs(px));
  if (a > 1.18) return GI['|'];
  if (a < 0.39) return GI['-'];
  return (px * py < 0) ? GI['/'] : GI['\\'];
}

// ------------------------------------------------------------------ ATLAS DE GLIFOS PRE-RENDERIZADO
function buildAtlas() {
  atlasBlockW = GLYPHS.length * cw;
  atlasPalRows = Math.ceil(PALETTE.length / PAL_COLS);
  atlas = document.createElement('canvas');
  atlas.width = atlasBlockW * PAL_COLS;
  atlas.height = atlasPalRows * ch;
  const a = atlas.getContext('2d');
  a.font = `600 ${Math.round(ch * 1.06)}px ${MONO}`;
  a.textAlign = 'center';
  a.textBaseline = 'middle';
  for (let c = 0; c < PALETTE.length; c++) {
    const colIdx = (c / atlasPalRows) | 0;
    const rowIdx = c - colIdx * atlasPalRows;
    const baseX = colIdx * atlasBlockW;
    const y = rowIdx * ch + ch * 0.54;
    a.fillStyle = PALETTE[c];
    for (let g = 1; g < GLYPHS.length; g++) a.fillText(GLYPHS[g], baseX + g * cw + cw * 0.5, y);
  }
}

// ------------------------------------------------------------------ ESTRELLAS ASCII
let stars = [];
function buildStars() {
  const rnd = mulberry(20261202);
  stars = [];
  const n = Math.max(140, Math.floor(NC / 54));
  for (let i = 0; i < n; i++) {
    stars.push({
      x: rnd() * cols, y: rnd() * rows, rank: rnd(),
      base: 0.24 + 0.76 * rnd() * rnd(),
      ph: rnd() * TAU, sp: 0.35 + rnd() * 2.0,
      gold: rnd() < 0.28, fl: rnd() * TAU, fs: 4.5 + rnd() * 7.5
    });
  }
}
function drawStars(density, fade, drift) {
  if (fade <= 0.001) return;
  const gS = GI['·'], gD = GI['.'], gP = GI['+'], gA = GI['*'], gH = GI['-'], gV = GI['|'];
  for (let k = 0; k < stars.length; k++) {
    const s = stars[k];
    if (s.rank > density) continue;
    const tw = 0.55 + 0.45 * sin(s.ph + RT * s.sp);
    const fl = Math.max(0, sin(RT * s.fs + s.fl));
    let I = s.base * tw * 0.85 + HIGHS * fl * fl * (0.35 + s.base) * 1.35;
    I *= smooth(0, 0.05, density - s.rank) * fade;
    if (I < 0.06) continue;
    const g = I < 0.25 ? gS : I < 0.48 ? gD : I < 0.76 ? gP : gA;
    let x = s.x + drift * (0.4 + s.base); x = ((x % cols) + cols) % cols;
    const xi = x | 0, yi = s.y | 0, mat = s.gold ? M.STARGOLD : M.STAR;
    put(xi, yi, 1e6, I, mat, g);
    if (I > 0.92 && s.base > 0.52) {
      const c = (I - 0.76) * 0.85;
      put(xi - 1, yi, 1e6, c, mat, gH); put(xi + 1, yi, 1e6, c, mat, gH);
      put(xi, yi - 1, 1e6, c * 0.8, mat, gV); put(xi, yi + 1, 1e6, c * 0.8, mat, gV);
    }
  }
}

// ------------------------------------------------------------------ RAMO ABUNDANTE (28 FLORES + FLORACIÓN RÁPIDA)
// tipo: 0 Stargazer, 1 Asiático naranja, 2 Gerbera amarilla, 3 Gerbera naranja, 4 Rosa borgoña, 5 Capullo
// [type, x, y, z, dx, dy, dz, size, roll, bloomStart]
const BOUQUET_DEF = [
  // 7 Lirios Stargazer (protagonistas abriéndose en cascada rápida)
  [0,  0.00,  0.14, -0.46,  0.00, 0.22, -1.00, 0.43, 0.18, 0.075], // Héroe central
  [0, -0.52,  0.42, -0.18, -0.52, 0.40, -0.80, 0.35, 0.88, 0.095],
  [0,  0.52,  0.44, -0.14,  0.52, 0.44, -0.78, 0.34, 0.48, 0.105],
  [0,  0.04,  0.78,  0.06,  0.06, 0.70, -0.70, 0.31, 0.12, 0.125],
  [0, -0.62, -0.10, -0.14, -0.66, 0.08, -0.74, 0.30, 1.32, 0.135],
  [0, -0.72,  0.58,  0.14, -0.64, 0.55, -0.58, 0.26, 0.30, 0.165],
  [0,  0.72,  0.62,  0.14,  0.64, 0.56, -0.56, 0.26, 1.05, 0.175],

  // 5 Lirios Asiáticos Naranja Encendido
  [1,  0.64, -0.02, -0.16,  0.64, 0.22, -0.76, 0.30, 0.32, 0.100],
  [1, -0.30,  0.72,  0.04, -0.32, 0.66, -0.68, 0.27, 0.72, 0.120],
  [1,  0.36, -0.26, -0.28,  0.34, 0.00, -0.96, 0.26, 1.08, 0.140],
  [1, -0.72, -0.32,  0.04, -0.68, 0.02, -0.74, 0.24, 0.60, 0.180],
  [1,  0.34,  0.90,  0.16,  0.32, 0.76, -0.58, 0.23, 0.90, 0.195],

  // 4 Gerberas Amarillo Brillante
  [2, -0.34, -0.24, -0.34, -0.24, 0.06, -0.96, 0.22, 0.05, 0.092],
  [2,  0.42,  0.74,  0.06,  0.34, 0.56, -0.76, 0.20, 0.42, 0.145],
  [2, -0.82,  0.22,  0.06, -0.76, 0.26, -0.60, 0.19, 0.25, 0.170],
  [2,  0.72, -0.30, -0.02,  0.66, 0.04, -0.75, 0.19, 0.75, 0.190],

  // 3 Gerberas Naranja Vibrante
  [3,  0.82,  0.28,  0.08,  0.76, 0.28, -0.58, 0.19, 0.20, 0.130],
  [3, -0.44,  0.14, -0.08, -0.36, 0.22, -0.90, 0.17, 0.55, 0.160],
  [3, -0.48,  0.86,  0.14, -0.42, 0.68, -0.60, 0.17, 0.95, 0.205],

  // 5 Rosas Rojo Vino Borgoña
  [4,  0.28,  0.46, -0.12,  0.14, 0.44, -0.88, 0.13, 0.00, 0.110],
  [4, -0.28,  0.28, -0.10, -0.22, 0.30, -0.92, 0.13, 1.10, 0.130],
  [4,  0.04, -0.28, -0.28,  0.04, 0.04, -0.98, 0.13, 2.20, 0.150],
  [4, -0.12,  0.58,  0.02, -0.08, 0.56, -0.82, 0.12, 3.10, 0.170],
  [4,  0.48,  0.18, -0.04,  0.34, 0.24, -0.90, 0.12, 1.70, 0.185],

  // 4 Capullos verdes coronando el ramo
  [5, -0.18,  0.98,  0.16, -0.16, 1.00, -0.10, 0.24, 0.00, 9.00],
  [5,  0.60,  0.86,  0.16,  0.44, 1.00, -0.10, 0.22, 0.40, 9.00],
  [5, -0.68,  0.76,  0.14, -0.48, 1.00, -0.10, 0.20, 0.80, 9.00],
  [5,  0.16,  1.02,  0.18,  0.12, 1.00, -0.10, 0.21, 1.20, 9.00],
];
let flowers = [], stems = [], leaves = [], sprays = [], sideFlowers = [];

function norm3(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

function buildBouquet() {
  const rnd = mulberry(11);
  flowers = []; stems = []; leaves = []; sprays = [];
  BOUQUET_DEF.forEach((d, i) => {
    const [type, x, y, z, dx, dy, dz, size, roll, bs] = d;
    const dir = norm3([dx, dy, dz]);
    const budDir = norm3([dx * 0.35, 1.0, dz * 0.25 - 0.08]);
    // Tallos crecen rápido y escalonados: listos entre p=0.045 y p=0.105
    const gs = 0.002 + 0.044 * (i / BOUQUET_DEF.length) * (0.7 + 0.6 * rnd());
    const ge = Math.min(0.108, gs + 0.042 + 0.022 * rnd());
    // Cada flor abre ágilmente (~0.048-0.068 de la canción = ~8-11s)
    const f = {
      id: i + 1, type, x, y, z, dir, budDir, size, roll,
      bs, be: bs + 0.048 + 0.022 * rnd(), gs, ge,
      ph: rnd() * TAU, sway: 0.014 + rnd() * 0.016, group: 0
    };
    flowers.push(f);
    // Base del tallo baja hasta -1.36 para quedar siempre anclada al borde inferior en móvil y escritorio
    const P0 = [x * 0.04 + (rnd() - 0.5) * 0.03, -1.36, z * 0.04];
    const P1 = [x * 0.10 + (rnd() - 0.5) * 0.05, -0.68, z * 0.12];
    const back = type === 5 ? 0.06 : size * 0.14;
    const P3 = [x - dir[0] * back, y - dir[1] * back, z - dir[2] * back];
    const P2 = [P3[0] - budDir[0] * 0.30 - x * 0.14, P3[1] - budDir[1] * 0.30, P3[2] - budDir[2] * 0.18];
    const st = {
      id: 100 + i, P: [P0, P1, P2, P3], flower: f,
      ph: rnd() * TAU, amp: 0.010 + rnd() * 0.018
    };
    stems.push(st);
    f.stem = st;
    const nl = type <= 1 ? 2 : 1;
    for (let k = 0; k < nl; k++) {
      const tL = 0.38 + rnd() * 0.30;
      const side = (k % 2 === 0 ? 1 : -1) * (x >= 0 ? 1 : -1);
      leaves.push({
        id: 300 + leaves.length, stem: st, tL, side,
        len: 0.17 + rnd() * 0.10, wid: 0.031 + rnd() * 0.015,
        up: 0.35 + rnd() * 0.5, fwd: -0.22 - rnd() * 0.38, droop: 0.28 + rnd() * 0.35, fold: 0.25
      });
    }
  });
  // Follaje frondoso en la base del haz
  for (let k = 0; k < 10; k++) {
    const st = stems[(k * 3) % stems.length];
    leaves.push({
      id: 300 + leaves.length, stem: st, tL: 0.32 + rnd() * 0.16, side: k % 2 ? 1 : -1,
      len: 0.24 + rnd() * 0.10, wid: 0.037, up: 0.45 + rnd() * 0.42, fwd: -0.32 - rnd() * 0.26, droop: 0.40, fold: 0.28
    });
  }
  // Destellos florales blancos, solidago dorado y limonium morado (aparición rápida)
  const addSpray = (type, x, y, z, r, t0) => {
    const pts = [];
    const sid = 600 + sprays.length;
    if (type === 0) {
      for (let c = 0; c < 8; c++) {
        const cx = (rnd() - 0.5) * r * 1.6, cy = (rnd() - 0.5) * r * 1.4, cz = (rnd() - 0.5) * r;
        for (let q = 0; q < 7; q++) {
          pts.push({
            x: cx + (rnd() - 0.5) * r * 0.35, y: cy + (rnd() - 0.5) * r * 0.35, z: cz,
            mat: rnd() < 0.25 ? M.THROAT : (rnd() < 0.5 ? M.FILAMENT : M.LWHITE),
            g: GI[['*', '+', '%', '*', '&'][q % 5]], ph: rnd() * TAU, b: 0.62 + rnd() * 0.38
          });
        }
      }
    } else if (type === 1) {
      for (let br = 0; br < 6; br++) {
        const a = -0.5 + br * 0.2 + (rnd() - 0.5) * 0.2, L = r * (0.8 + rnd() * 0.6);
        const dx = sin(a) * (x > 0 ? 1 : -1), dy = cos(a);
        for (let q = 0; q < 13; q++) {
          const t = q / 12;
          pts.push({
            x: dx * L * t + (rnd() - 0.5) * 0.025, y: dy * L * t - L * 0.3 + (rnd() - 0.5) * 0.025, z: (rnd() - 0.5) * 0.04,
            mat: rnd() < 0.65 ? M.GYELLOW : M.ANTHER, g: GI[['.', ':', '·', '*'][q % 4]],
            ph: rnd() * TAU, b: 0.52 + rnd() * 0.45
          });
        }
      }
    } else {
      for (let q = 0; q < 34; q++) {
        pts.push({
          x: (rnd() - 0.5) * r * 1.6, y: (rnd() - 0.5) * r * 1.6, z: (rnd() - 0.5) * r * 0.5,
          mat: M.PURPLE, g: GI[['*', '+', '.', '*'][q % 4]], ph: rnd() * TAU, b: 0.55 + rnd() * 0.4
        });
      }
    }
    sprays.push({ id: sid, x, y, z, pts, t0 });
  };
  addSpray(0, -0.54,  0.14, 0.06, 0.15, 0.14);
  addSpray(0,  0.16,  0.38, 0.04, 0.11, 0.16);
  addSpray(0,  0.64,  0.52, 0.12, 0.11, 0.18);
  addSpray(0, -0.18,  0.86, 0.10, 0.12, 0.20);
  addSpray(1, -0.84, -0.06, 0.04, 0.18, 0.15);
  addSpray(1,  0.84, -0.12, 0.04, 0.18, 0.17);
  addSpray(1, -0.44,  0.88, 0.14, 0.14, 0.19);
  addSpray(1,  0.48,  0.88, 0.14, 0.14, 0.21);
  addSpray(2,  0.50,  0.18, 0.08, 0.10, 0.16);
  addSpray(2, -0.18,  0.30, 0.08, 0.10, 0.18);
  addSpray(2,  0.14, -0.08, 0.06, 0.09, 0.20);
}

// ------------------------------------------------------------------ MARCO LOCAL + BALANCEO ORGÁNICO EN BRISA
function setupFrame(f, ax, ay, az, hs, swx, swy) {
  let bx, by, bz;
  if (abs(ay) > 0.9) { bx = -ay; by = ax; bz = 0; }
  else { bx = az; by = 0; bz = -ax; }
  const bl = 1 / (sqrt(bx * bx + by * by + bz * bz) || 1);
  bx *= bl; by *= bl; bz *= bl;
  const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
  xfV(ax, ay, az); f.Ax = VX_; f.Ay = VY_; f.Az = VZ_;
  xfV(bx, by, bz); f.Bx = VX_; f.By = VY_; f.Bz = VZ_;
  xfV(cx, cy, cz); f.Cx = VX_; f.Cy = VY_; f.Cz = VZ_;
  xfP(f.x + swx, f.y + swy, f.z); f.cx = PX_; f.cy = PY_; f.cz = PZ_;
  f.R = f.size * G.s * hs;
  f.cpu = (DCAM / (DCAM + f.cz)) * KX;
}

// ------------------------------------------------------------------ LIRIO (Stargazer / Asiático / Capullo)
const tCR = new Float32Array(130), tCA = new Float32Array(130), tAL = new Float32Array(130);
let antherPts = [];
function drawLily(f, kind, bloom) {
  const isSG = kind === 0, isBud = kind === 5;
  const size = f.R, cpu = f.cpu;
  const Ax = f.Ax, Ay = f.Ay, Az = f.Az;
  const gHash = GI['#'], gStar = GI['*'];
  const ov = isPortrait ? 1.18 : 1.24;
  for (let k = 0; k < 6; k++) {
    const inner = k & 1;
    const phi = f.roll + k * 1.0471976 + sin(RT * 0.7 + f.ph) * 0.04;
    const pb = easeOut3(clamp((bloom - k * 0.05) / 0.62, 0, 1));
    const br = (MIDS * 0.18 + BASS * 0.05 + sin(RT * 1.1 + f.id * 1.7 + k) * 0.032) * pb;
    const a0 = (isSG ? lerp(0.18, 0.90, pb) : lerp(0.18, 0.96, pb)) + br;
    const a1 = (isSG ? lerp(-0.26, 1.82, pb) : lerp(-0.26, 1.56, pb)) + br * 1.3;
    const len = size * (inner ? 1.02 : 0.96) * lerp(0.80, 1, pb);
    const wMax = size * (isSG ? (inner ? 0.24 : 0.195) : (inner ? 0.265 : 0.22)) * lerp(0.70, 1, pb);
    const cup = (isSG ? 0.26 : 0.20) * lerp(1.4, 1, pb);
    const cph = cos(phi), sph = sin(phi);
    const rx = f.Bx * cph + f.Cx * sph, ry = f.By * cph + f.Cy * sph, rz = f.Bz * cph + f.Cz * sph;
    const tx = -f.Bx * sph + f.Cx * cph, ty = -f.By * sph + f.Cy * cph, tz = -f.Bz * sph + f.Cz * cph;
    const NU = clamp(Math.ceil(len * cpu * ov), 5, 96);
    const NV = clamp(Math.ceil(wMax * 2 * cpu * ov), 3, 28);
    const invNU = 1 / NU, invNV2 = 2 / NV;
    let R = size * 0.032, Yx = 0;
    for (let i = 0; i <= NU; i++) {
      const u = i * invNU;
      const al = a0 + (a1 - a0) * (u * sqrt(u));
      tCR[i] = R; tCA[i] = Yx; tAL[i] = al;
      R += sin(al) * len * invNU; Yx += cos(al) * len * invNU;
    }
    const sa = f.id * 16 + k;
    const budFade = pb < 1 ? (1 - smooth(0.16, 0.68, pb)) : 0;
    for (let i = 0; i <= NU; i++) {
      const u = i * invNU, al = tAL[i], sA = sin(al), cA = cos(al);
      const nix = -rx * cA + Ax * sA, niy = -ry * cA + Ay * sA, niz = -rz * cA + Az * sA;
      const wu = wMax * Math.pow(Math.max(0, sin(PI * Math.pow(u, 0.78))), 0.82);
      const bx = f.cx + rx * tCR[i] + Ax * tCA[i], by = f.cy + ry * tCR[i] + Ay * tCA[i], bz = f.cz + rz * tCR[i] + Az * tCA[i];
      const wv = WAVE[((0.60 + 0.40 * u) * WRES) | 0];
      const ruffU = isSG ? size * 0.018 * sin(u * 24 + f.id) * pb : 0;
      const stripeU = isSG ? smooth(0.06, 0.24, u) * (1 - 0.35 * smooth(0.76, 1, u)) : 0;
      const gu = u * 10.5, iu = gu | 0;
      const spotZone = isSG && u > 0.14 && u < 0.78;
      for (let j = 0; j <= NV; j++) {
        const v = -1 + j * invNV2, av = abs(v);
        const lat = v * wu;
        const off = cup * v * v * wu + ruffU * av * av * av;
        const X = bx + tx * lat + nix * off, Y = by + ty * lat + niy * off, Z = bz + tz * lat + niz * off;
        const kCup = 2 * cup * v;
        let nx = nix - tx * kCup, ny = niy - ty * kCup, nz = niz - tz * kCup;
        const nl = 1 / sqrt(nx * nx + ny * ny + nz * nz); nx *= nl; ny *= nl; nz *= nl;
        let mat, g = 0, Ib = 0, zb = 0;
        const hv = hash(sa, i, j);
        if (isBud) {
          mat = (u > 0.78 && hv < (u - 0.78) * 4.2) ? M.LPINK : M.STEM;
          Ib = 0.06;
        } else if (isSG) {
          if (u < 0.14 + 0.09 * (1 - av)) {
            mat = M.THROAT; Ib = 0.04;
          } else if (av > 0.78) {
            mat = M.LWHITE; Ib = 0.06;
          } else {
            const v2 = 1 - av * 1.14;
            const stripe = v2 > 0 ? v2 * v2 * stripeU : 0;
            if (stripe + (hv - 0.5) * 0.22 > 0.12) {
              mat = M.LPINK; Ib = 0.05;
            } else {
              mat = M.LWHITE; Ib = 0.04;
            }
            if (spotZone && av < 0.74) {
              const gv = (v + 1) * 2.4, iv = gv | 0;
              const hs = hash(sa * 31, iu, iv);
              if (hs < 0.58) {
                const cxs = iu + 0.2 + 0.6 * hash(iu, iv, sa);
                const cys = iv + 0.2 + 0.6 * hash(iv, iu, sa + 9);
                const du = gu - cxs, dv = gv - cys;
                if (du * du + dv * dv < 0.075 + 0.08 * hs) {
                  mat = M.LSPOT; g = hs < 0.30 ? gHash : gStar; zb = -0.002; Ib = 0.02;
                }
              }
            }
          }
          if (budFade > 0 && hv < budFade) mat = M.STEM;
        } else {
          if (u < 0.16) { mat = M.AMBER; Ib = 0.04; }
          else {
            mat = (u + (hv - 0.5) * 0.24 < 0.52) ? M.OFIRE : M.OMAND;
            Ib = 0.02;
            if (u < 0.44 && av < 0.58 && hash(sa * 7, (u * 13) | 0, ((v + 1) * 3) | 0) < 0.18 && hv < 0.52) {
              mat = M.LSPOT; g = gStar; zb = -0.002;
            }
          }
          if (budFade > 0 && hv < budFade) mat = M.STEM;
        }
        surf(X, Y, Z, nx, ny, nz, mat, g, Ib, wv, zb, sa, i * 64 + j);
      }
    }
  }
  if (isBud || bloom < 0.32) return;
  // 6 estambres largos con anteras doradas + pistilo central
  const sb = smooth(0.32, 0.80, bloom);
  const gAt = GI['@'], gPct = GI['%'];
  for (let m = 0; m < 7; m++) {
    const pistil = m === 6;
    const phi = f.roll + m * 1.0471976 + 0.52;
    const beta = pistil ? 0.08 : lerp(0.12, 0.48, sb) + MIDS * 0.08;
    const L = size * (pistil ? 0.80 : 0.72) * sb;
    const cph = cos(phi), sph = sin(phi);
    const rx = f.Bx * cph + f.Cx * sph, ry = f.By * cph + f.Cy * sph, rz = f.Bz * cph + f.Cz * sph;
    const steps = clamp(Math.ceil(L * cpu * 1.45), 3, 52);
    let pgx = 0, pgy = 0, X = 0, Y = 0, Z = 0;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const ra = L * u * sin(beta) * (0.5 + 0.5 * u), aa = L * u * cos(beta * 0.6);
      X = f.cx + rx * ra + f.Ax * aa; Y = f.cy + ry * ra + f.Ay * aa; Z = f.cz + rz * ra + f.Az * aa;
      project(X, Y, Z);
      if (i > 0) {
        const I = (0.48 + 0.22 * u + WAVE[((0.72 + 0.28 * u) * WRES) | 0]) * MASTER;
        emit(SGX, SGY, Z - 0.03, I, u < 0.32 ? M.THROAT : M.FILAMENT, lineGlyph(SGX - pgx, SGY - pgy), f.id * 16 + 9, m * 100 + i);
      }
      pgx = SGX; pgy = SGY;
    }
    const I = (0.90 + MIDS * 0.30 + WAVE[(0.99 * WRES) | 0]) * MASTER;
    if (pistil) {
      emit(SGX, SGY, Z - 0.05, I, M.THROAT, gAt, f.id, 999);
    } else {
      const am = kind === 0 ? M.ANTHER : M.AMBER;
      emit(SGX, SGY, Z - 0.05, I, am, gAt, f.id, 900 + m);
      emit(SGX + 1, SGY, Z - 0.05, I * 0.82, am, gPct, f.id, 950 + m);
      if (FRONT < SGX) antherPts.push(SGX, SGY);
    }
  }
}

// ------------------------------------------------------------------ GERBERA
function drawGerbera(f, bloom, yellow) {
  const R = f.R, cpu = f.cpu, r0 = R * 0.28;
  const mat = yellow ? M.GYELLOW : M.GORANGE;
  const rings = [[18, 1.0, 0], [14, 0.80, 0.5]];
  const ov = isPortrait ? 1.12 : 1.18;
  let pid = 0;
  for (let ri = 1; ri >= 0; ri--) {
    const [n, lenK, off] = rings[ri];
    for (let j = 0; j < n; j++, pid++) {
      const phi = f.roll + (j + off) * TAU / n + sin(j * 7.3) * 0.05;
      const pb = easeOut3(clamp((bloom - (j % 5) * 0.045) / 0.66, 0, 1));
      const beta = lerp(1.45, ri ? 0.32 : 0.15, pb) + MIDS * 0.07 * pb;
      const cph = cos(phi), sph = sin(phi);
      const rx = f.Bx * cph + f.Cx * sph, ry = f.By * cph + f.Cy * sph, rz = f.Bz * cph + f.Cz * sph;
      const tx = -f.Bx * sph + f.Cx * cph, ty = -f.By * sph + f.Cy * cph, tz = -f.Bz * sph + f.Cz * cph;
      const cb = cos(beta), sbt = sin(beta);
      const dx = rx * cb + f.Ax * sbt, dy = ry * cb + f.Ay * sbt, dz = rz * cb + f.Az * sbt;
      const nx0 = f.Ax * cb - rx * sbt, ny0 = f.Ay * cb - ry * sbt, nz0 = f.Az * cb - rz * sbt;
      const len = (R - r0) * lenK * lerp(0.6, 1, pb), wMax = R * 0.092;
      const NU = clamp(Math.ceil(len * cpu * ov), 3, 38), NV = clamp(Math.ceil(wMax * 2 * cpu * ov), 2, 9);
      const sa = f.id * 64 + pid;
      const budFade = pb < 1 ? (1 - smooth(0.18, 0.74, pb)) : 0;
      const axOff = R * 0.03 * (ri ? 1.4 : 1);
      for (let i = 0; i <= NU; i++) {
        const u = i / NU;
        const wu = wMax * (u < 0.85 ? 0.55 + 0.45 * Math.min(1, u * 3) : sqrt(Math.max(0, (1 - u) / 0.15)));
        const droop = -R * 0.10 * u * u * pb;
        const bx = f.cx + rx * r0 * 0.95 + f.Ax * axOff + dx * u * len + nx0 * droop;
        const by = f.cy + ry * r0 * 0.95 + f.Ay * axOff + dy * u * len + ny0 * droop;
        const bz = f.cz + rz * r0 * 0.95 + f.Az * axOff + dz * u * len + nz0 * droop;
        const wv = WAVE[((0.62 + 0.38 * u) * WRES) | 0];
        const Ib0 = (u < 0.12 ? -0.14 : -0.02) + (ri ? 0.02 : -0.04);
        for (let jj = 0; jj <= NV; jj++) {
          const v = -1 + 2 * jj / NV, o = 0.24 * v * v * wu;
          let nx = nx0 - tx * 0.5 * v, ny = ny0 - ty * 0.5 * v, nz = nz0 - tz * 0.5 * v;
          const nl = 1 / sqrt(nx * nx + ny * ny + nz * nz);
          const m2 = (budFade > 0 && hash(sa, i, jj) < budFade) ? M.STEM : mat;
          surf(bx + tx * v * wu + nx0 * o, by + ty * v * wu + ny0 * o, bz + tz * v * wu + nz0 * o,
            nx * nl, ny * nl, nz * nl, m2, 0, Ib0 + (abs(v) < 0.15 ? -0.04 : 0), wv, ri ? -0.001 : 0, sa, i * 32 + jj);
        }
      }
    }
  }
  if (bloom < 0.14) return;
  const db = smooth(0.14, 0.56, bloom);
  const NR = clamp(Math.ceil(r0 * cpu * 1.35), 3, 20);
  const wvC = WAVE[(0.66 * WRES) | 0];
  for (let ir = 0; ir <= NR; ir++) {
    const rho = ir / NR;
    const NT = Math.max(6, Math.ceil(TAU * rho * r0 * cpu * 1.35));
    for (let it = 0; it < NT; it++) {
      const th = it / NT * TAU, cth = cos(th), sth = sin(th);
      const rdx = f.Bx * cth + f.Cx * sth, rdy = f.By * cth + f.Cy * sth, rdz = f.Bz * cth + f.Cz * sth;
      const hg = R * 0.07 * (1 - rho * rho) * db;
      let nx = f.Ax + rdx * rho * 0.9, ny = f.Ay + rdy * rho * 0.9, nz = f.Az + rdz * rho * 0.9;
      const nl = 1 / sqrt(nx * nx + ny * ny + nz * nz);
      let mat2 = M.GCENTER, g = 0, Ib = 0;
      const hv = hash(f.id, ir, it);
      if (rho > 0.52 && rho < 0.84) {
        mat2 = hv < 0.55 ? M.ANTHER : (yellow ? M.THROAT : M.OMAND);
        g = hv < 0.35 ? GI['*'] : GI['·']; Ib = 0.12 + MIDS * 0.2;
      } else if (rho >= 0.84) { Ib = 0.06; }
      surf(f.cx + rdx * rho * r0 + f.Ax * hg, f.cy + rdy * rho * r0 + f.Ay * hg, f.cz + rdz * rho * r0 + f.Az * hg,
        nx * nl, ny * nl, nz * nl, mat2, g, Ib, wvC, -0.004, f.id * 64 + 63, ir * 256 + it);
    }
  }
}

// ------------------------------------------------------------------ ROSA ROJO VINO BORGOÑA
function drawRose(f, bloom) {
  const R = f.R, cpu = f.cpu, n = 9, open = lerp(0.35, 1, easeOut3(bloom));
  const ov = isPortrait ? 1.12 : 1.18;
  for (let k = 0; k < n; k++) {
    const kk = k / (n - 1);
    const rk = R * (0.14 + 0.86 * kk) * lerp(0.55, 1, lerp(0.5, bloom, kk));
    const hk = R * (0.86 - 0.24 * kk);
    const span = lerp(2.0, 2.9, kk), phc = k * 2.39996 + f.roll;
    const NT = clamp(Math.ceil(span * rk * cpu * ov), 3, 34), NH = clamp(Math.ceil(hk * cpu * ov), 2, 20);
    for (let ih = 0; ih <= NH; ih++) {
      const hh = ih / NH;
      const flare = R * 0.32 * hh * hh * kk * open;
      const rr = rk * (0.62 + 0.38 * hh) + flare, yy = -R * 0.40 + hh * hk;
      const slope = (rk * 0.38 + 2 * R * 0.32 * hh * kk * open) / hk;
      const wv = WAVE[((0.62 + 0.38 * hh) * WRES) | 0];
      for (let it = 0; it <= NT; it++) {
        const q = it / NT - 0.5;
        if (hh > 1 - q * q * 1.1) continue;
        const th = phc + q * span, cth = cos(th), sth = sin(th);
        const rdx = f.Bx * cth + f.Cx * sth, rdy = f.By * cth + f.Cy * sth, rdz = f.Bz * cth + f.Cz * sth;
        let nx = rdx - f.Ax * slope, ny = rdy - f.Ay * slope, nz = rdz - f.Az * slope;
        const nl = 1 / sqrt(nx * nx + ny * ny + nz * nz);
        const Ib = (hh > 0.80 - q * q ? 0.22 : 0.04) - (1 - kk) * 0.08;
        surf(f.cx + rdx * rr + f.Ax * yy, f.cy + rdy * rr + f.Ay * yy, f.cz + rdz * rr + f.Az * yy,
          nx * nl, ny * nl, nz * nl, M.ROSE, 0, Ib, wv, 0, f.id * 64 + k, ih * 128 + it);
      }
    }
  }
}

// ------------------------------------------------------------------ TALLOS Y HOJAS (sin asignaciones GC por vértice)
let SX_ = 0, SY_ = 0, SZ_ = 0;
function evalStem(st, t, swx, swy) {
  const P = st.P, u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  const tw = (1 - smooth(0.35, 0.62, t)) * st.amp;
  const sw = t * t;
  SX_ = a * P[0][0] + b * P[1][0] + c * P[2][0] + d * P[3][0] + sin(t * 18 + st.ph) * tw + swx * sw;
  SY_ = a * P[0][1] + b * P[1][1] + c * P[2][1] + d * P[3][1] + swy * sw;
  SZ_ = a * P[0][2] + b * P[1][2] + c * P[2][2] + d * P[3][2] + cos(t * 18 + st.ph) * tw;
}
function drawStem(st, grow, sparkle, swx, swy) {
  if (grow <= 0) return;
  xfP(st.P[0][0], st.P[0][1], st.P[0][2]); project(PX_, PY_, PZ_); const ax = SGX, ay = SGY;
  xfP(st.P[3][0] + swx, st.P[3][1] + swy, st.P[3][2]); project(PX_, PY_, PZ_);
  const n = clamp(Math.ceil(Math.hypot(SGX - ax, (SGY - ay) * 1.38) * 1.6), 8, 420);
  const steps = Math.max(2, Math.ceil(n * grow));
  let pgx = 0, pgy = 0;
  for (let i = 0; i <= steps; i++) {
    const t = Math.min(grow, i / n);
    evalStem(st, t, swx, swy);
    xfP(SX_, SY_, SZ_); project(PX_, PY_, PZ_);
    if (i > 0) {
      const g = lineGlyph(SGX - pgx, SGY - pgy);
      const I = (0.46 + 0.12 * sin(t * 28 + st.ph) + WAVE[(t * 0.62 * WRES) | 0] + BASSGLOW) * MASTER;
      emit(SGX, SGY, PZ_, I, M.STEM, g, st.id, i);
      const vert = g === GI['|'] || g === GI['/'] || g === GI['\\'];
      emit(vert ? SGX - 1 : SGX, vert ? SGY : SGY - 1, PZ_ + 0.004, I * 0.66, M.LEAF, (i & 3) === 0 ? GI['#'] : GI[':'], st.id, i + 5000);
    }
    pgx = SGX; pgy = SGY;
  }
  if (sparkle && grow < 1) {
    const I = (1.05 + BASS * 0.4) * MASTER;
    emit(SGX, SGY - 1, PZ_ - 0.1, I, M.FLASH, GI['*'], st.id, 9001);
    emit(SGX - 1, SGY, PZ_ - 0.1, I * 0.55, M.THROAT, GI['+'], st.id, 9002);
    emit(SGX + 1, SGY, PZ_ - 0.1, I * 0.55, M.THROAT, GI['+'], st.id, 9003);
  }
}
function drawLeaf(L, scale, swx, swy) {
  if (scale <= 0.01) return;
  const st = L.stem;
  evalStem(st, L.tL, swx, swy);
  const p0x = SX_, p0y = SY_, p0z = SZ_;
  evalStem(st, Math.min(1, L.tL + 0.02), swx, swy);
  let tgx = SX_ - p0x, tgy = SY_ - p0y, tgz = SZ_ - p0z;
  const tgl = 1 / (sqrt(tgx * tgx + tgy * tgy + tgz * tgz) || 1);
  tgx *= tgl; tgy *= tgl; tgz *= tgl;
  let d0x = L.side + tgx * L.up, d0y = tgy * L.up + 0.2, d0z = L.fwd;
  const dl = 1 / (sqrt(d0x * d0x + d0y * d0y + d0z * d0z) || 1);
  d0x *= dl; d0y *= dl; d0z *= dl;
  let wx0 = d0y * tgz - d0z * tgy, wy0 = d0z * tgx - d0x * tgz, wz0 = d0x * tgy - d0y * tgx;
  const wl = 1 / (sqrt(wx0 * wx0 + wy0 * wy0 + wz0 * wz0) || 1);
  wx0 *= wl; wy0 *= wl; wz0 *= wl;
  let nx1 = d0y * wz0 - d0z * wy0, ny1 = d0z * wx0 - d0x * wz0, nz1 = d0x * wy0 - d0y * wx0;
  const nl1 = 1 / (sqrt(nx1 * nx1 + ny1 * ny1 + nz1 * nz1) || 1);
  nx1 *= nl1; ny1 *= nl1; nz1 *= nl1;

  xfP(p0x, p0y, p0z); const bx = PX_, by = PY_, bz = PZ_;
  xfV(d0x, d0y, d0z); const dx = VX_, dy = VY_, dz = VZ_;
  xfV(wx0, wy0, wz0); const wx = VX_, wy = VY_, wz = VZ_;
  xfV(nx1, ny1, nz1); const nx0 = VX_, ny0 = VY_, nz0 = VZ_;
  xfV(0, -1, 0); const gx0 = VX_, gy0 = VY_, gz0 = VZ_;
  const len = L.len * scale * G.s, wid = L.wid * scale * G.s;
  const cpu = (DCAM / (DCAM + bz)) * KX;
  const NU = clamp(Math.ceil(len * cpu * 1.22), 3, 46), NV = clamp(Math.ceil(wid * 2 * cpu * 1.22), 2, 11);
  for (let i = 0; i <= NU; i++) {
    const u = i / NU, wu = wid * Math.pow(Math.max(0, sin(PI * Math.pow(u, 0.7))), 0.8);
    const dr = u * u * len * L.droop;
    const wv = WAVE[((0.30 + 0.26 * u) * WRES) | 0];
    const ux = bx + dx * u * len + gx0 * dr, uy = by + dy * u * len + gy0 * dr, uz = bz + dz * u * len + gz0 * dr;
    for (let j = 0; j <= NV; j++) {
      const v = -1 + 2 * j / NV, f = L.fold * abs(v) * wu;
      const sg = v < 0 ? -1 : 1;
      let nx = nx0 - wx * sg * L.fold, ny = ny0 - wy * sg * L.fold, nz = nz0 - wz * sg * L.fold;
      const nl = 1 / sqrt(nx * nx + ny * ny + nz * nz);
      const rib = abs(v) < 0.16;
      surf(ux + wx * v * wu + nx0 * f, uy + wy * v * wu + ny0 * f, uz + wz * v * wu + nz0 * f,
        nx * nl, ny * nl, nz * nl, rib ? M.STEM : M.LEAF, 0, rib ? 0.10 : 0.02, wv, 0, L.id, i * 32 + j);
    }
  }
}

function drawSprays(p) {
  const wvS = WAVE[(0.72 * WRES) | 0] * 0.6;
  const brX = sin(RT * 0.9) * 0.012;
  for (const sp of sprays) {
    const vis = easeOut3(clamp((p - sp.t0) / 0.055, 0, 1));
    if (vis <= 0) continue;
    for (let k = 0; k < sp.pts.length; k++) {
      const q = sp.pts[k];
      xfP(sp.x + q.x * vis + brX, sp.y + q.y * vis, sp.z + q.z * vis);
      project(PX_, PY_, PZ_);
      const fl = Math.max(0, sin(RT * 7 + q.ph * 3));
      const I = (q.b * (0.76 + 0.24 * sin(RT * 1.7 + q.ph)) + HIGHS * fl * 0.48 + wvS) * vis * MASTER;
      emit(SGX, SGY, PZ_ + 0.02, I, q.mat, q.g, sp.id, k);
    }
  }
}

// ------------------------------------------------------------------ DIBUJO DEL RAMO
function drawFlower(f, b, hs, swx, swy) {
  if (hs <= 0.01) return;
  if (f.type === 5) {
    setupFrame(f, f.dir[0], f.dir[1], f.dir[2], hs * (1 + 0.08 * b), swx, swy);
    drawLily(f, 5, 0);
    return;
  }
  const t = smooth(0, 0.55, b);
  let dx = lerp(f.budDir[0], f.dir[0], t) + swx * 0.6;
  let dy = lerp(f.budDir[1], f.dir[1], t) + swy * 0.4;
  let dz = lerp(f.budDir[2], f.dir[2], t);
  const dl = 1 / (sqrt(dx * dx + dy * dy + dz * dz) || 1);
  const scl = hs * lerp(f.type >= 2 ? 0.44 : 0.54, 1, easeOut3(b));
  setupFrame(f, dx * dl, dy * dl, dz * dl, scl, swx, swy);
  switch (f.type) {
    case 0: drawLily(f, 0, b); break;
    case 1: drawLily(f, 1, b); break;
    case 2: drawGerbera(f, b, true); break;
    case 3: drawGerbera(f, b, false); break;
    case 4: drawRose(f, b); break;
  }
}

function drawBouquet(p) {
  const breeze = 1 + MIDS * 0.45;
  for (let i = 0; i < flowers.length; i++) {
    const f = flowers[i];
    f.swx = sin(RT * 1.05 + f.ph) * f.sway * breeze;
    f.swy = cos(RT * 0.80 + f.ph * 1.3) * f.sway * 0.45;
  }
  for (let i = 0; i < stems.length; i++) {
    const st = stems[i], f = st.flower;
    const g = clamp((p - f.gs) / (f.ge - f.gs), 0, 1);
    drawStem(st, easeOut3(g), true, f.swx, f.swy);
  }
  for (let i = 0; i < leaves.length; i++) {
    const L = leaves[i], f = L.stem.flower;
    const g = clamp((p - f.gs) / (f.ge - f.gs), 0, 1);
    drawLeaf(L, smooth(L.tL, Math.min(1, L.tL + 0.28), g), f.swx, f.swy);
  }
  drawSprays(p);
  for (let i = 0; i < flowers.length; i++) {
    const f = flowers[i];
    const hs = smooth(f.ge - 0.010, f.ge + 0.015, p);
    const b = f.type === 5 ? smooth(0.10, 0.26, p) : smooth(f.bs, f.be, p);
    drawFlower(f, b, hs, f.swx, f.swy);
  }
}

// ------------------------------------------------------------------ NOMBRE "Flor Angelina" (RESPONSIVE: 1 LÍNEA PC / 2 LÍNEAS MÓVIL)
let nameCells = null, nameInfo = null;
function buildName() {
  nameCells = null;
  if (!cols) return;
  const WORDS = ['Flor', 'Angelina'];
  const meas = document.createElement('canvas').getContext('2d');
  meas.font = `100px ${SCRIPT}`;
  const m0 = meas.measureText(WORDS[0]), m1 = meas.measureText(WORDS[1]);
  const asc = Math.max(m0.actualBoundingBoxAscent || 76, m1.actualBoundingBoxAscent || 76) / 100;
  const desc = Math.max(m0.actualBoundingBoxDescent || 28, m1.actualBoundingBoxDescent || 28) / 100;
  const devW = cols * cw, devH = rows * ch;
  const c = document.createElement('canvas');
  let fs, offX, offY;

  if (isPortrait) {
    // MÓVIL VERTICAL: "Flor" arriba y "Angelina" abajo, grandes y 100% legibles
    const maxW100 = Math.max(m0.width, m1.width);
    const lineH100 = (asc + desc) * 1.12;
    fs = Math.min((devW * 0.86) / (maxW100 / 100), (devH * 0.32) / (lineH100 * 2));
    const pad = fs * 0.40;
    const lineH = lineH100 * fs;
    c.width = Math.ceil((maxW100 * fs) / 100 + pad * 2);
    c.height = Math.ceil(lineH * 2 + pad * 2);
    const x = c.getContext('2d');
    x.font = `${fs}px ${SCRIPT}`;
    x.fillStyle = '#fff'; x.strokeStyle = '#fff';
    x.lineJoin = 'round'; x.lineCap = 'round';
    x.lineWidth = Math.max(0.8, fs * 0.012);
    x.textBaseline = 'alphabetic';
    const w0px = (m0.width * fs) / 100, w1px = (m1.width * fs) / 100;
    const y0 = pad + asc * fs;
    const y1 = pad + lineH + asc * fs;
    const x0 = (c.width - w0px) / 2, x1 = (c.width - w1px) / 2;
    x.fillText(WORDS[0], x0, y0); x.strokeText(WORDS[0], x0, y0);
    x.fillText(WORDS[1], x1, y1); x.strokeText(WORDS[1], x1, y1);
    offX = GCX * cw - c.width / 2;
    offY = devH * 0.25 - c.height / 2;
  } else {
    // ESCRITORIO / HORIZONTAL: una sola línea fluida y elegante
    const gap100 = 34;
    const totW100 = m0.width + gap100 + m1.width;
    fs = Math.min((devW * 0.64) / (totW100 / 100), (devH * 0.29) / (asc + desc));
    const pad = fs * 0.45;
    c.width = Math.ceil((totW100 * fs) / 100 + pad * 2);
    c.height = Math.ceil((asc + desc) * fs + pad * 2);
    const x = c.getContext('2d');
    x.font = `${fs}px ${SCRIPT}`;
    x.fillStyle = '#fff'; x.strokeStyle = '#fff';
    x.lineJoin = 'round'; x.lineCap = 'round';
    x.lineWidth = Math.max(0.8, fs * 0.011);
    x.textBaseline = 'alphabetic';
    const baseY = pad + asc * fs;
    const x0 = pad, x1 = pad + ((m0.width + gap100) * fs) / 100;
    x.fillText(WORDS[0], x0, baseY); x.strokeText(WORDS[0], x0, baseY);
    x.fillText(WORDS[1], x1, baseY); x.strokeText(WORDS[1], x1, baseY);
    offX = GCX * cw - c.width / 2;
    offY = devH * 0.34 - (baseY + (desc - asc) * fs / 2);
  }

  const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  const cov = new Float32Array(NC);
  for (let py = 0; py < c.height; py++) {
    const gy = Math.floor((offY + py) / ch);
    if (gy < 0 || gy >= rows) continue;
    for (let px = 0; px < c.width; px++) {
      const a = data[(py * c.width + px) * 4 + 3];
      if (!a) continue;
      const gx = Math.floor((offX + px) / cw);
      if (gx < 0 || gx >= cols) continue;
      cov[gy * cols + gx] += a;
    }
  }
  const area = 255 * cw * ch;
  for (let i = 0; i < NC; i++) cov[i] = Math.min(1, (cov[i] / area) * 1.15);
  const hgt = new Float32Array(NC);
  for (let y = 1; y < rows - 1; y++) for (let xx = 1; xx < cols - 1; xx++) {
    const i = y * cols + xx;
    hgt[i] = (cov[i] * 4 + cov[i - 1] + cov[i + 1] + cov[i - cols] + cov[i + cols]) / 8;
  }
  const ink = [];
  const idx = new Int32Array(NC).fill(-1);
  const thresh = isPortrait ? 0.17 : 0.16;
  for (let y = 1; y < rows - 1; y++) for (let xx = 1; xx < cols - 1; xx++) {
    const i = y * cols + xx;
    if (cov[i] < thresh) continue;
    const dx = (hgt[i + 1] - hgt[i - 1]) * 2.4, dy = (hgt[i + cols] - hgt[i - cols]) * 2.4;
    const nx = -dx, ny = -dy, nz = 0.62;
    const nl = 1 / sqrt(nx * nx + ny * ny + nz * nz);
    const lit = 0.48 + 0.68 * Math.max(0, (nx * -0.52 + ny * -0.58 + nz * 0.62) * nl);
    idx[i] = ink.length;
    ink.push({ x: xx, y, cov: cov[i], lit, order: -1, comp: -1 });
  }
  // Orden de escritura geodésica: primero línea superior ("Flor"), luego inferior ("Angelina") en móvil
  const comps = [];
  const N8 = [-1, 1, -cols, cols, -cols - 1, -cols + 1, cols - 1, cols + 1];
  for (let s = 0; s < ink.length; s++) {
    if (ink[s].comp >= 0) continue;
    const id = comps.length, list = [s]; ink[s].comp = id;
    for (let q = 0; q < list.length; q++) {
      const c0 = ink[list[q]], i0 = c0.y * cols + c0.x;
      for (const o of N8) { const j = idx[i0 + o]; if (j >= 0 && ink[j].comp < 0) { ink[j].comp = id; list.push(j); } }
    }
    let minx = 1e9, avgY = 0;
    for (const j of list) { minx = Math.min(minx, ink[j].x); avgY += ink[j].y; }
    avgY /= list.length;
    comps.push({ list, minx, avgY });
  }
  let minYAll = 1e9, maxYAll = -1e9;
  for (const c0 of ink) { if (c0.y < minYAll) minYAll = c0.y; if (c0.y > maxYAll) maxYAll = c0.y; }
  const midY = (minYAll + maxYAll) / 2;
  const maxSize = comps.reduce((a, c2) => Math.max(a, c2.list.length), 1);
  const cmpComp = (a, b) => {
    if (isPortrait) {
      const rowA = a.avgY < midY ? 0 : 1, rowB = b.avgY < midY ? 0 : 1;
      if (rowA !== rowB) return rowA - rowB;
    }
    return a.minx - b.minx;
  };
  const big = comps.filter(c2 => c2.list.length >= maxSize * 0.04).sort(cmpComp);
  const small = comps.filter(c2 => c2.list.length < maxSize * 0.04).sort(cmpComp);
  let offset = 0;
  for (const c2 of big.concat(small)) {
    let start = c2.list[0];
    for (const j of c2.list) { const a = ink[j], b = ink[start]; if (a.x < b.x || (a.x === b.x && a.cov > b.cov)) start = j; }
    const dist = new Map(); dist.set(start, 0);
    const queue = [start]; let maxD = 0;
    for (let q = 0; q < queue.length; q++) {
      const j0 = queue[q], c0 = ink[j0], d0 = dist.get(j0), i0 = c0.y * cols + c0.x;
      c0.order = offset + d0; maxD = Math.max(maxD, d0);
      for (const o of N8) { const j = idx[i0 + o]; if (j >= 0 && !dist.has(j)) { dist.set(j, d0 + 1); queue.push(j); } }
    }
    offset += maxD + 5;
  }
  for (const c0 of ink) c0.order /= Math.max(1, offset);
  ink.sort((a, b) => a.order - b.order);
  nameCells = ink;
  let minX = 1e9, maxX = -1e9;
  for (const c0 of ink) { if (c0.x < minX) minX = c0.x; if (c0.x > maxX) maxX = c0.x; }
  nameInfo = { minX, maxX, minY: minYAll, maxY: maxYAll, cy: midY };
  buildSideFlowers();
}

function gridToWorld(gx, gy) { return [(gx - GCX) / KX, YC + (GCY - gy) / KY]; }
function buildSideFlowers() {
  sideFlowers = [];
  if (!nameInfo) return;
  const [lx, cyW] = gridToWorld(nameInfo.minX, nameInfo.cy);
  const [rx] = gridToWorld(nameInfo.maxX, nameInfo.cy);
  const [, topY] = gridToWorld(nameInfo.minX, nameInfo.minY);
  const [, botY] = gridToWorld(nameInfo.minX, nameInfo.maxY);
  const halfW = (TOPY - YC) * (canvas.width / canvas.height);
  const mk = (id, x, y, z, dir, roll, type, size) => ({
    id, type, x, y, z, dir: norm3(dir), budDir: norm3([0, 1, -0.1]),
    size, roll, ph: id * 1.1, sway: 0.012, group: 1
  });

  if (isPortrait) {
    // Móvil vertical: 2 Stargazers en los hombros inferiores de "Angelina" y 2 lirios naranja en las esquinas superiores
    const sz = clamp(halfW * 0.24, 0.16, 0.26);
    const edgeX = halfW - sz * 0.72;
    sideFlowers.push(mk(41, -edgeX, botY - sz * 1.05, 0.04, [ 0.34, 0.30, -1], 0.35, 0, sz));
    sideFlowers.push(mk(42,  edgeX, botY - sz * 1.05, 0.04, [-0.34, 0.30, -1], 1.15, 0, sz));
    sideFlowers.push(mk(43, -edgeX * 0.94, topY + sz * 0.25, 0.12, [ 0.36, -0.12, -0.92], 0.85, 1, sz * 0.82));
    sideFlowers.push(mk(44,  edgeX * 0.94, topY + sz * 0.25, 0.12, [-0.36, -0.12, -0.92], 0.20, 1, sz * 0.82));
  } else {
    // Escritorio / Horizontal: lirios Stargazer a izquierda y derecha + naranja en diagonal inferior
    const size = clamp(0.23 * Math.min(1, halfW / 1.35), 0.13, 0.25);
    const leftX  = clamp(lx - size * 1.35, -halfW + size * 0.78, lx - size * 0.95);
    const rightX = clamp(rx + size * 1.35,  rx + size * 0.95,    halfW - size * 0.78);
    sideFlowers.push(mk(41, leftX,  cyW - 0.04, 0.04, [ 0.36, 0.25, -1], 0.35, 0, size));
    sideFlowers.push(mk(42, rightX, cyW - 0.04, 0.04, [-0.36, 0.25, -1], 1.15, 0, size));
    sideFlowers.push(mk(43, clamp(leftX + size * 0.55, -halfW + size * 0.9, -0.58), botY - size * 0.95, 0.14, [ 0.26, 0.50, -0.84], 0.85, 1, size * 0.94));
    sideFlowers.push(mk(44, clamp(rightX - size * 0.55, 0.58, halfW - size * 0.9),  botY - size * 0.95, 0.14, [-0.26, 0.50, -0.84], 0.20, 1, size * 0.94));
  }

  for (const f of sideFlowers) {
    const P3 = [f.x - f.dir[0] * 0.04, f.y - f.dir[1] * 0.04, f.z - f.dir[2] * 0.04];
    const sx = f.x > 0 ? 1 : -1;
    f.stem = {
      id: 700 + f.id,
      P: [[f.x + sx * 0.14, f.y - 0.46, f.z + 0.12], [f.x + sx * 0.16, f.y - 0.24, f.z], [f.x + sx * 0.04, f.y - 0.08, f.z], P3],
      ph: f.id, amp: 0
    };
    f.leaf = { id: 750 + f.id, stem: f.stem, tL: 0.38, side: sx, len: 0.15, wid: 0.030, up: 0.55, fwd: -0.35, droop: 0.4, fold: 0.25 };
  }
}

function drawName(p) {
  if (!nameCells || !nameCells.length) return;
  const prog = Math.pow(smooth(0.585, 0.735, p), 0.96);
  if (prog <= 0) return;
  const shimmer = ((RT * 0.26) % 1.6 - 0.3) * (nameInfo.maxX - nameInfo.minX) + nameInfo.minX;
  const beat = 0.86 + BASS * 0.44 + 0.06 * sin(RT * 1.6);
  let lo = 0, hi = nameCells.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (nameCells[mid].order <= prog) lo = mid + 1; else hi = mid; }
  const nVis = lo;
  for (let k = 0; k < nVis; k++) {
    const c = nameCells[k];
    const age = prog - c.order;
    const hot = exp(-age * 50);
    const dxS = c.x - shimmer;
    const sh = exp(-(dxS * dxS) / 140) * 0.38;
    const I = Math.pow(c.cov, 0.65) * c.lit * beat + hot * 0.95 + sh;
    const hv = hash(c.x, c.y, 5);
    const mat = hot > 0.32 ? M.FLASH : (hv < 0.14 ? M.TEXTPINK : M.TEXT);
    emit(c.x + 0.5, c.y + 0.5, -2, I * MASTER, mat, 0, c.x, c.y);
  }
  if (prog < 1 && nVis > 0 && FRONT < -1e8) {
    const head = nameCells[nVis - 1];
    const hx = head.x, hy = head.y;
    put(hx, hy, -3, 1.3, M.FLASH, GI['@']);
    put(hx - 1, hy, -3, 0.85, M.STARGOLD, GI['*']); put(hx + 1, hy, -3, 0.85, M.STARGOLD, GI['*']);
    put(hx, hy - 1, -3, 0.75, M.STARGOLD, GI['+']); put(hx, hy + 1, -3, 0.75, M.STARGOLD, GI['+']);
    for (let s = 0; s < 3; s++) {
      const c = nameCells[Math.max(0, nVis - 1 - ((Math.random() * 24) | 0))];
      spawnSpark(c.x, c.y, Math.random() < 0.55 ? M.STARGOLD : M.FLASH);
    }
    if (Math.random() < 0.22) {
      spawnPetal(hx, hy, (Math.random() - 0.25) * 7, -2.5 - Math.random() * 3.5, 0.62 + Math.random() * 0.42,
        [M.LPINK, M.LWHITE, M.TEXTPINK, M.TEXT][(Math.random() * 4) | 0]);
    }
  }
}

function drawSideLilies(p) {
  for (let i = 0; i < sideFlowers.length; i++) {
    const f = sideFlowers[i];
    const swx = sin(RT * 1.1 + f.ph) * 0.012, swy = cos(RT * 0.9 + f.ph) * 0.006;
    const g = smooth(0.585 + i * 0.008, 0.625 + i * 0.008, p);
    drawStem(f.stem, easeOut3(g), true, swx, swy);
    drawLeaf(f.leaf, smooth(0.605, 0.640, p), swx, swy);
    const b = smooth(0.615 + i * 0.008, 0.685 + i * 0.008, p);
    drawFlower(f, b, smooth(0.618 + i * 0.008, 0.635 + i * 0.008, p), swx, swy);
  }
}

// ------------------------------------------------------------------ PARTÍCULAS (polen, chispas, pétalos 3D de lirio)
let parts = [];
function spawnPollen(x, y) {
  if (parts.length > 1700) return;
  parts.push({ k: 0, x, y, vx: 1.2 + Math.random() * 3.2, vy: -1.4 - Math.random() * 2.4, life: 0, max: 2.6 + Math.random() * 3, ph: Math.random() * TAU, mat: Math.random() < 0.7 ? M.ANTHER : M.STARGOLD });
}
function spawnSpark(x, y, mat, vx, vy) {
  if (parts.length > 1700) return;
  const a = Math.random() * TAU, s = 1.6 + Math.random() * 5.4;
  parts.push({
    k: 1, x, y,
    vx: vx !== undefined ? vx : cos(a) * s * 1.3,
    vy: vy !== undefined ? vy : sin(a) * s - 1,
    life: 0, max: 0.55 + Math.random() * 1.0, ph: Math.random() * TAU, mat
  });
}
function spawnPetal(x, y, vx, vy, size, mat) {
  if (parts.length > 1700) return;
  parts.push({
    k: 2, x, y, vx, vy, life: 0, max: 4.5 + Math.random() * 2.5, size, mat,
    rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 6.5,
    tilt: Math.random() * TAU, vt: 2.5 + Math.random() * 5.5, ph: Math.random() * TAU
  });
}
function updateParticles(dt) {
  let w = 0;
  for (let i = 0; i < parts.length; i++) {
    const q = parts[i];
    q.life += dt;
    if (q.k === 0) {
      q.vx += sin(RT * 0.7 + q.ph) * dt * 2.2;
      q.x += q.vx * dt; q.y += (q.vy + sin(RT * 2 + q.ph) * 0.9) * dt;
    } else if (q.k === 1) {
      q.vx *= 0.95; q.vy = q.vy * 0.95 + 2.0 * dt;
      q.x += q.vx * dt; q.y += q.vy * dt;
    } else {
      q.x += q.vx * dt;
      q.y += (q.vy + sin(RT * 3.2 + q.ph) * 3.5) * dt;
      q.rot += q.vr * dt; q.tilt += q.vt * dt;
    }
    if (q.life < q.max && q.x > -12 && q.x < cols + 12 && q.y > -12 && q.y < rows + 12) parts[w++] = q;
  }
  parts.length = w;
}
function drawParticles() {
  const gP = [GI['*'], GI['+'], GI['.'], GI['·']];
  for (let i = 0; i < parts.length; i++) {
    const q = parts[i];
    const lf = q.life / q.max;
    if (q.k === 0) {
      const I = (0.92 - lf * 0.72) * (0.7 + 0.3 * sin(RT * 9 + q.ph)) * MASTER;
      put(q.x | 0, q.y | 0, -1, I, q.mat, gP[Math.min(3, (lf * 4) | 0)]);
    } else if (q.k === 1) {
      const I = (1.2 - lf) * MASTER;
      put(q.x | 0, q.y | 0, -2.5, I, q.mat, gP[Math.min(3, (lf * 4) | 0)]);
    } else {
      rasterPetal(q);
    }
  }
}
function rasterPetal(q) {
  const A = 1.85 * q.size, ct = cos(q.tilt), B = Math.max(0.22, abs(ct)) * 0.72 * q.size;
  const cr = cos(q.rot), sr = sin(q.rot);
  const extY = Math.ceil(A + 1), extX = Math.ceil(A / 0.72 + 1);
  const fade = (q.max - q.life < 1 ? q.max - q.life : 1) * MASTER;
  const face = 0.34 + 0.66 * abs(ct) * (ct > 0 ? 1 : 0.72);
  for (let dy = -extY; dy <= extY; dy++) {
    for (let dx = -extX; dx <= extX; dx++) {
      const px = dx * 0.72, py = dy;
      const u = (px * cr + py * sr) / A;
      const au = abs(u);
      if (au >= 1) continue;
      const halfW = (1 - au * au) * (1 - 0.25 * au);
      const v = (-px * sr + py * cr) / (B * halfW + 1e-4);
      if (abs(v) > 1) continue;
      const edge = abs(v) > 0.72;
      const mat = (q.mat === M.LPINK && edge) ? M.LWHITE : q.mat;
      const I = (face * (1 - 0.30 * u * u) + (edge ? 0.16 : 0.06)) * fade;
      put((q.x + dx) | 0, (q.y + dy) | 0, -1.5, I, mat, 0);
    }
  }
}

// ------------------------------------------------------------------ PANTALLA DE ENTRADA Y CAÍDA DE LA ESTRELLA
const INVITE = '[ Toca para abrir ]';
function renderIntro() {
  MASTER = 1;
  drawStars(0.58, 1, 0);
  const pulse = 0.5 + 0.5 * sin(RT * 2.5);
  const cx = GCX | 0, cy = GCY | 0;
  put(cx, cy, -3, 0.90 + pulse * 0.45, M.FLASH, pulse > 0.45 ? GI['*'] : GI['+']);
  const halo = 0.28 + pulse * 0.56;
  put(cx - 1, cy, -3, halo, M.STARGOLD, GI['+']); put(cx + 1, cy, -3, halo, M.STARGOLD, GI['+']);
  put(cx, cy - 1, -3, halo * 0.85, M.STARGOLD, GI['·']); put(cx, cy + 1, -3, halo * 0.85, M.STARGOLD, GI['·']);
  // Doble onda pulsante invitando a tocar la estrella
  for (let w = 0; w < 2; w++) {
    const rf = (RT * 0.42 + w * 0.5) % 1, rr = rf * (isPortrait ? 9 : 11);
    const n = Math.ceil(TAU * rr * 2) + 8;
    for (let k = 0; k < n; k++) {
      const th = k / n * TAU;
      put((cx + cos(th) * rr / 0.72) | 0, (cy + sin(th) * rr) | 0, -2, (1 - rf) * 0.40, M.STARGOLD, GI['·']);
    }
  }
  const ty = Math.min(rows - 3, cy + Math.max(6, Math.round(rows * 0.12)));
  const tx = Math.round(GCX - INVITE.length / 2);
  for (let i = 0; i < INVITE.length; i++) {
    const c = INVITE[i]; if (c === ' ') continue;
    const I = 0.64 + 0.24 * sin(RT * 1.8 - i * 0.22);
    put(tx + i, ty, -3, I, M.UI, GI[c]);
  }
}

function renderFalling(u) {
  MASTER = 1;
  drawStars(0.58, 1, 0);
  // Desvanece suavemente la invitación al tocar
  const txtFade = 1 - smooth(0, 0.28, u);
  if (txtFade > 0.02) {
    const ty = Math.min(rows - 3, (GCY | 0) + Math.max(6, Math.round(rows * 0.12)));
    const tx = Math.round(GCX - INVITE.length / 2);
    for (let i = 0; i < INVITE.length; i++) {
      const c = INVITE[i]; if (c === ' ') continue;
      put(tx + i, ty, -3, 0.68 * txtFade, M.UI, GI[c]);
    }
  }
  // Onda de toque en el centro donde estaba la estrella
  if (u < 0.45) {
    const rf = u / 0.45, rr = rf * 16;
    const n = Math.ceil(TAU * rr * 2) + 10;
    for (let k = 0; k < n; k++) {
      const th = k / n * TAU;
      put((GCX + cos(th) * rr / 0.72) | 0, (GCY + sin(th) * rr) | 0, -2.2, (1 - rf) * 0.65, M.STARGOLD, k % 2 ? GI['+'] : GI['·']);
    }
  }
  // Caída acelerada de la estrella hasta el suelo (rows - 2)
  const gx = GCX + sin(u * PI * 2.2) * (1 - u) * 2.2;
  const gy = lerp(GCY, rows - 2, u * u);
  const xi = gx | 0, yi = gy | 0;
  // Estela luminosa vertical de polvo de estrellas
  const tailLen = Math.round(12 + u * 24);
  for (let k = 1; k <= tailLen; k++) {
    const f = 1 - k / tailLen;
    const ty = gy - k * (0.55 + u * 0.65);
    if (ty < GCY - 2) break;
    const tx = gx - sin((u - k * 0.012) * PI * 2.2) * (1 - u) * 0.4;
    const g = k < 3 ? GI['*'] : k < 7 ? GI['|'] : k < 14 ? GI[':'] : GI['·'];
    put(tx | 0, ty | 0, -2.8, f * f * 0.95, k < 5 ? M.FLASH : M.STARGOLD, g);
  }
  // Núcleo radiante de la estrella cayendo
  put(xi, yi, -3.2, 1.35, M.FLASH, GI['@']);
  put(xi - 1, yi, -3.1, 0.90, M.FLASH, GI['*']); put(xi + 1, yi, -3.1, 0.90, M.FLASH, GI['*']);
  put(xi, yi - 1, -3.1, 0.80, M.STARGOLD, GI['+']); put(xi, yi + 1, -3.1, 0.80, M.STARGOLD, GI['+']);
  if (Math.random() < 0.75) {
    spawnSpark(gx, gy, Math.random() < 0.5 ? M.FLASH : M.STARGOLD, (Math.random() - 0.5) * 9, -2 - Math.random() * 5);
  }
}

// ------------------------------------------------------------------ DESTELLO AL IMPACTAR EL SUELO (t = 0:00)
function drawGroundFlash(p) {
  const f = p / 0.036;
  if (f < 0 || f > 1) return;
  const cx = GCX, cy = rows - 2, I0 = (1 - f) * (1 - f);
  const R = f * Math.min(cols * 0.72, rows) * 0.36;
  // Onda horizontal sobre el suelo
  const span = Math.ceil(R * 1.45);
  for (let dx = -span; dx <= span; dx++) {
    const d = abs(dx) / Math.max(1, span);
    put((cx + dx) | 0, cy, -2.9, I0 * (1 - d) * 1.15, d < 0.35 ? M.FLASH : M.THROAT, d < 0.35 ? GI['='] : d < 0.7 ? GI['-'] : GI['·']);
  }
  // Rayos radiales ascendiendo desde el impacto
  const rays = 13;
  for (let r = 0; r < rays; r++) {
    const th = PI + ((r + 0.5) / rays) * PI;
    const len = R * (0.65 + 0.45 * hash(r, 7, 2));
    const st = Math.ceil(len * 1.4);
    for (let s = 1; s <= st; s++) {
      const t = s / st;
      const x = cx + cos(th) * len * t / 0.72, y = cy + sin(th) * len * t;
      const I = I0 * (1 - t * 0.72) * (0.72 + 0.28 * hash(r, s, 9));
      const g = t < 0.28 ? GI['*'] : t < 0.65 ? GI['+'] : GI['·'];
      put(x | 0, y | 0, -2.9, I, t < 0.45 ? M.FLASH : M.THROAT, g);
    }
  }
  put(cx | 0, cy, -3, I0 * 1.35, M.FLASH, GI['@']);
  for (let dy = -3; dy <= 0; dy++) for (let dx = -5; dx <= 5; dx++) {
    const d = Math.hypot(dx * 0.72, dy) / 4;
    if (d > 1) continue;
    put((cx + dx) | 0, (cy + dy) | 0, -2.95, (1 - d) * I0 * 1.15, M.FLASH, d < 0.45 ? GI['*'] : GI['+']);
  }
}

// ------------------------------------------------------------------ COREOGRAFÍA DE LOS 5 ACTOS
let yaw = 0;
function renderShow(p, t) {
  if (p >= 0.94) { parts.length = 0; return false; }       // ACTO V: negro absoluto (#000000)
  MASTER = 1 - smooth(0.922, 0.94, p);
  const dens = p < 0.12 ? lerp(0.56, 0.70, p / 0.12) : lerp(0.70, 1, smooth(0.12, 0.36, p));
  yaw = 0.21 * sin(t * 0.14) + 0.055 * sin(t * 0.41);
  const pitch = -0.05 + 0.025 * sin(t * 0.23);
  drawStars(dens, (1 - smooth(0.86, 0.935, p)) * MASTER, yaw * 26);

  // --- Ramo principal (28 flores) ---
  const e = smooth(0.565, 0.625, p);
  const growS = lerp(ACT2_S * 0.94, ACT2_S, smooth(0, 0.30, p));
  const s = lerp(growS, SETTLE_S, e);
  const ty = lerp(ACT2_TY, SETTLE_TY, e);
  setGroup(yaw, pitch, s, 0, ty, 0);
  FRONT = p > 0.855 ? lerp(-12, cols + 80, Math.pow(clamp((p - 0.855) / 0.08, 0, 1), 1.12)) : -1e9;
  const bF = FRONT;
  drawBouquet(p);

  // --- Acto III Clímax: "Flor Angelina" + lirios laterales ---
  let nF = -1e9;
  if (p >= 0.58) {
    setGroup(0.04 * sin(t * 0.22), -0.03, 1, 0, 0, 0);
    nF = FRONT = p > 0.82 ? lerp(-12, cols + 80, clamp((p - 0.82) / 0.06, 0, 1)) : -1e9;
    drawSideLilies(p);
    drawName(p);
  }
  FRONT = -1e9;
  if (p < 0.042) drawGroundFlash(p);

  // --- Polen dorado + luciérnagas y pétalos suaves en la brisa (Actos II y III) ---
  if (p > 0.14 && p < 0.84) {
    const rate = MIDS * 0.068 + 0.005;
    for (let i = 0; i < antherPts.length; i += 2) {
      if (Math.random() < rate) spawnPollen(antherPts[i], antherPts[i + 1]);
    }
    // Pétalos románticos ocasionales flotando suavemente por el cielo nocturno
    if (p > 0.26 && p < 0.80 && Math.random() < (0.045 + MIDS * 0.07)) {
      const mat = [M.LPINK, M.LWHITE, M.OMAND, M.TEXTPINK][(Math.random() * 4) | 0];
      spawnPetal(
        lerp(cols * 0.15, cols * 0.85, Math.random()),
        lerp(rows * 0.28, rows * 0.78, Math.random()),
        6 + Math.random() * 12,
        -2.5 - Math.random() * 4,
        0.55 + Math.random() * 0.45,
        mat
      );
    }
  }

  // --- Acto IV: Ráfaga de pétalos de lirio ASCII en 3D ---
  const fronts = [nF, bF];
  for (let fi = 0; fi < 2; fi++) {
    const F = fronts[fi];
    if (F < -10 || F > cols + 6) continue;
    const y0 = fi === 0 && nameInfo ? nameInfo.minY - 5 : rows * 0.30;
    const y1 = fi === 0 && nameInfo ? nameInfo.maxY + 5 : rows;
    const count = fi === 0 ? 2 : 3;
    for (let k = 0; k < count; k++) {
      const mat = [M.LPINK, M.LWHITE, M.LPINK, M.OFIRE, M.OMAND, M.GYELLOW][(Math.random() * 6) | 0];
      spawnPetal(
        F - Math.random() * 14,
        lerp(y0, y1, Math.random()),
        34 + Math.random() * 52,
        (Math.random() - 0.58) * 8,
        0.65 + Math.random() * 0.75,
        mat
      );
    }
  }
  return true;
}

// ------------------------------------------------------------------ RENDERIZADO EN CANVAS + BLOOM ADITIVO GPU
function clearBuffers() { glyphBuf.fill(0); zBuf.fill(1e9); }
function drawCells() {
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false;
  const A = atlas, bW = atlasBlockW, pR = atlasPalRows;
  for (let y = 0; y < rows; y++) {
    const dy = oy + y * ch;
    let i = y * cols;
    for (let x = 0; x < cols; x++, i++) {
      const g = glyphBuf[i];
      if (g === 0) continue;
      const c = colorBuf[i];
      const colIdx = (c / pR) | 0;
      const rowIdx = c - colIdx * pR;
      ctx.drawImage(A, colIdx * bW + g * cw, rowIdx * ch, cw, ch, ox + x * cw, dy, cw, ch);
    }
  }
}
function bloom(strength) {
  bctxA.globalCompositeOperation = 'copy';
  bctxA.imageSmoothingEnabled = true; bctxA.imageSmoothingQuality = 'low';
  bctxA.drawImage(canvas, 0, 0, bloomA.width, bloomA.height);
  bctxB.globalCompositeOperation = 'copy';
  bctxB.imageSmoothingEnabled = true; bctxB.imageSmoothingQuality = 'low';
  bctxB.drawImage(bloomA, 0, 0, bloomB.width, bloomB.height);
  ctx.imageSmoothingEnabled = true;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.28 * strength; ctx.drawImage(bloomA, 0, 0, canvas.width, canvas.height);
  ctx.globalAlpha = 0.52 * strength; ctx.drawImage(bloomB, 0, 0, canvas.width, canvas.height);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

// ------------------------------------------------------------------ RESIZE RESPONSIVE (CELULAR VERTICAL + ESCRITORIO)
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  const vv = window.visualViewport;
  const W = Math.round(vv ? vv.width : window.innerWidth);
  const H = Math.round(vv ? vv.height : window.innerHeight);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  const aspect = W / Math.max(1, H);
  isPortrait = aspect < 0.92;

  // Celda ultra fina en celular para conservar alta definición en pantallas estrechas
  let cssH = isPortrait ? 4.6 : 6.5;
  const maxCells = isPortrait ? 44000 : 68000;
  while ((W / (cssH * 0.72)) * (H / cssH) > maxCells) cssH += 0.5;
  ch = Math.max(6, Math.round(cssH * dpr));
  cw = Math.max(4, Math.round(ch * 0.72));
  cols = Math.ceil(canvas.width / cw); rows = Math.ceil(canvas.height / ch);
  NC = cols * rows;
  ox = Math.floor((canvas.width - cols * cw) / 2); oy = Math.floor((canvas.height - rows * ch) / 2);
  glyphBuf = new Uint8Array(NC); colorBuf = new Uint16Array(NC); zBuf = new Float32Array(NC);
  GCX = (canvas.width / 2 - ox) / cw; GCY = (canvas.height / 2 - oy) / ch;

  if (isPortrait) {
    // En celular vertical el ramo ocupa casi todo el ancho y ~68% de la altura en Acto II,
    // y se acomoda suavemente en el 46% inferior durante el Acto III
    K = (canvas.width / 2) / 1.02;
    const halfH = (canvas.height / 2) / K;
    YC = -1.24 + halfH;
    TOPY = YC + halfH;
    ACT2_S = clamp(halfH * 0.54, 0.98, 1.18);
    ACT2_TY = 0.22 * (ACT2_S - 0.85);
    SETTLE_S = clamp(halfH * 0.40, 0.72, 0.86);
    SETTLE_TY = -1.22 * (1 - SETTLE_S) - 0.05;
  } else {
    K = Math.min(canvas.height / 2 / 1.18, canvas.width / 2 / 1.12);
    const halfH = (canvas.height / 2) / K;
    YC = -1.20 + halfH;
    TOPY = YC + halfH;
    ACT2_S = 1.0;
    ACT2_TY = 0.0;
    SETTLE_S = 0.54;
    SETTLE_TY = -1.22 * (1 - SETTLE_S) - 0.04;
  }
  KX = K / cw;
  KY = K / ch;

  bloomA.width = Math.max(16, Math.ceil(canvas.width / 4)); bloomA.height = Math.max(16, Math.ceil(canvas.height / 4));
  bloomB.width = Math.max(8, Math.ceil(canvas.width / 12)); bloomB.height = Math.max(8, Math.ceil(canvas.height / 12));
  buildAtlas();
  buildStars();
  buildName();
}

// ------------------------------------------------------------------ AUDIO (WEB AUDIO API + DESBLOQUEO iOS/ANDROID)
const audio = new Audio();
audio.preload = 'auto';
audio.loop = true;
audio.playsInline = true;
let audioCtx = null, analyser = null, freq = null, mediaSrc = null, routable = true, trackReady = false, noAudio = false;
let duration = FALLBACK_DURATION;
const band = { b: { peak: 0.2, floor: 0.0, v: 0 }, m: { peak: 0.2, floor: 0.0, v: 0 }, h: { peak: 0.1, floor: 0.0, v: 0 } };
let bassSlow = 0, lastPulseT = -9;

function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
}
async function resolveTrack() {
  const isHttp = location.protocol.startsWith('http');
  if (isHttp) {
    // Prioriza el .mp3 conocido de inmediato (ideal para GitHub Pages y móviles sin latencia)
    for (const n of KNOWN_TRACKS) {
      try { const r = await fetch(encodeURI(n), { method: 'HEAD' }); if (r.ok) return { url: encodeURI(n), routable: true }; } catch (e) { /* */ }
    }
    // Si se reemplazó por otro .mp3 en servidor local con listado de directorio, lo detecta
    try {
      const r = await fetch('./', { cache: 'no-store' });
      if (r.ok) {
        const html = await r.text();
        const m = [...html.matchAll(/href\s*=\s*["']([^"']+?\.mp3)["']/gi)].map(x => x[1]);
        if (m.length) return { url: new URL(m[0], location.href).href, routable: true };
      }
    } catch (e) { /* sin listado */ }
  }
  // Respaldo embebido para apertura directa con doble clic (file://)
  try {
    if (!window.__AUDIO_EMBED__) await loadScript('audio-embed.js');
    const E = window.__AUDIO_EMBED__;
    if (E && E.b64) {
      const bin = atob(E.b64), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      E.b64 = null;
      return { url: URL.createObjectURL(new Blob([u8], { type: E.type || 'audio/mpeg' })), routable: true };
    }
  } catch (e) { /* sin embebido */ }
  return { url: encodeURI(KNOWN_TRACKS[0]), routable: isHttp };
}

// En HTTP precargamos inmediatamente el MP3 para que iOS/Android puedan desbloquearlo en el primer toque
if (location.protocol.startsWith('http')) {
  audio.src = encodeURI(KNOWN_TRACKS[0]);
  audio.load();
}
audio.addEventListener('loadedmetadata', () => {
  if (isFinite(audio.duration) && audio.duration > 1) duration = audio.duration;
  trackReady = true;
});
audio.addEventListener('error', () => { noAudio = true; });

const trackPromise = resolveTrack().then(t => {
  routable = t.routable;
  const resolvedHref = new URL(t.url, location.href).href;
  if (audio.src !== resolvedHref) {
    noAudio = false;
    audio.src = t.url;
    audio.load();
  }
});

function ensureAudioContext() {
  if (!audioCtx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
    } catch (e) { audioCtx = null; }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
}
function connectAnalyser() {
  if (!audioCtx || mediaSrc || !routable) return;
  try {
    mediaSrc = audioCtx.createMediaElementSource(audio);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.72;
    mediaSrc.connect(analyser);
    analyser.connect(audioCtx.destination);
    freq = new Uint8Array(analyser.frequencyBinCount);
  } catch (e) { analyser = null; }
}

function bandAvg(lo, hi, binHz) {
  const a = Math.max(1, Math.floor(lo / binHz)), b = Math.min(freq.length - 1, Math.ceil(hi / binHz));
  let s = 0; for (let i = a; i <= b; i++) s += freq[i];
  return s / ((b - a + 1) * 255);
}
function agc(st, raw, dt) {
  st.peak = Math.max(raw, st.peak - dt * 0.05 * st.peak);
  st.floor = raw < st.floor ? raw : st.floor + (raw - st.floor) * dt * 0.08;
  const n = clamp((raw - st.floor) / Math.max(0.04, st.peak - st.floor), 0, 1);
  st.v += (n - st.v) * (n > st.v ? 0.55 : 0.12);
  return st.v;
}
function updateAudio(dt, t) {
  let rb, rm, rh;
  if (analyser && !audio.paused && state === 'playing') {
    analyser.getByteFrequencyData(freq);
    const binHz = audioCtx.sampleRate / analyser.fftSize;
    rb = bandAvg(30, 250, binHz); rm = bandAvg(250, 2000, binHz); rh = bandAvg(2000, 8000, binHz);
  } else if (state === 'playing') {
    const beat = t / 0.62, ph = beat - Math.floor(beat), id = Math.floor(beat);
    const env = exp(-ph * 4) * (0.5 + 0.5 * hash(id, 1, 1));
    rb = env * 0.62; rm = 0.32 + 0.25 * sin(t * 1.3) * sin(t * 0.37) + env * 0.2; rh = hash(id, 2, 2) < 0.42 ? env * 0.55 : 0.06;
  } else { rb = rm = rh = 0; }
  BASS = agc(band.b, rb, dt); MIDS = agc(band.m, rm, dt); HIGHS = agc(band.h, rh, dt);
  BASSGLOW = BASS * 0.12;
  bassSlow += (BASS - bassSlow) * 0.06;
  if (BASS > 0.46 && BASS - bassSlow > 0.10 && t - lastPulseT > 0.22) {
    pulses.push({ t0: t, a: Math.min(1, BASS) });
    lastPulseT = t;
  }
  pulses = pulses.filter(q => t - q.t0 < 2.6 && t >= q.t0);
  WAVE.fill(0);
  for (let pi = 0; pi < pulses.length; pi++) {
    const q = pulses[pi];
    const pos = (t - q.t0) * 0.85;
    for (let i = 0; i < WAVE.length; i++) {
      const d = i / WRES - pos;
      if (d > -0.32 && d < 0.32) WAVE[i] += q.a * 0.52 * exp(-(d * d) / 0.010);
    }
  }
}

// ------------------------------------------------------------------ RELOJ SINCRONIZADO + INICIO AL TOCAR EL SUELO
let anchorT = 0, anchorPerf = 0, lastCT = -1, fallbackStart = 0, lastP = 0;
function getTime(now) {
  if (noAudio || !trackReady) {
    return ((now - fallbackStart) / 1000) % duration;
  }
  const ct = audio.currentTime;
  if (ct !== lastCT) { lastCT = ct; anchorT = ct; anchorPerf = now; }
  const run = audio.paused ? 0 : Math.min(0.25, (now - anchorPerf) / 1000);
  return Math.min(duration, anchorT + run);
}
function onLoop() { parts.length = 0; pulses = []; antherPts = []; }

function triggerStarFall() {
  if (state !== 'intro') return;
  state = 'falling';
  fallT = 0;
  document.body.classList.add('playing');

  // 1. Pantalla completa si el navegador lo permite (Android / escritorio)
  try {
    const el = document.documentElement;
    const rq = el.requestFullscreen || el.webkitRequestFullscreen;
    if (rq) { const r = rq.call(el); if (r && r.catch) r.catch(() => {}); }
  } catch (e) { /* */ }

  // 2. Desbloqueo síncrono de Web Audio + <audio> dentro del toque (obligatorio en iOS Safari)
  //    Se mantiene en silencio mientras la estrella cae y arranca exactamente al tocar el suelo.
  ensureAudioContext();
  if (location.protocol.startsWith('http')) connectAnalyser();
  if (audio.src) {
    audio.muted = true;
    const pr = audio.play();
    if (pr && pr.then) {
      pr.then(() => {
        if (state === 'falling') { audio.pause(); audio.currentTime = 0; }
        audio.muted = false;
      }).catch(() => { audio.muted = false; });
    } else {
      audio.pause(); audio.currentTime = 0; audio.muted = false;
    }
  }

  // 3. Chispas doradas al pulsar la estrella
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU;
    spawnSpark(GCX, GCY, i % 2 ? M.FLASH : M.STARGOLD, cos(a) * 14, sin(a) * 10);
  }
}

async function onStarHitGround(now) {
  state = 'playing';
  anchorT = 0; anchorPerf = now; lastCT = 0; fallbackStart = now; lastP = 0;
  // Explosión de chispas doradas y verde lima al impactar el suelo
  for (let i = 0; i < 32; i++) {
    const th = PI + Math.random() * PI;
    const sp = 6 + Math.random() * 24;
    spawnSpark(GCX, rows - 2, i % 3 === 0 ? M.THROAT : (i % 2 ? M.FLASH : M.STARGOLD), cos(th) * sp * 1.4, sin(th) * sp);
  }
  await trackPromise;
  connectAnalyser();
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  try {
    audio.muted = false;
    audio.currentTime = 0;
    await audio.play();
    anchorT = 0; anchorPerf = performance.now(); lastCT = 0;
  } catch (e) {
    noAudio = true;
    fallbackStart = performance.now();
  }
}

canvas.addEventListener('pointerdown', triggerStarFall);
window.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') triggerStarFall(); });

// ------------------------------------------------------------------ BUCLE PRINCIPAL
let lastNow = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
  lastNow = now;
  RT += dt;
  clearBuffers();
  antherPts = [];
  let visible = true;

  if (PREVIEW_FALL !== null) {
    updateAudio(dt, 0);
    renderFalling(clamp(PREVIEW_FALL, 0, 1));
    updateParticles(dt); drawParticles();
  } else if (PREVIEW !== null) {
    const t = PREVIEW * duration;
    updateAudio(dt, RT);
    BASS = 0.55 + 0.45 * sin(RT * 2); MIDS = 0.55; HIGHS = 0.65 + 0.35 * sin(RT * 3); BASSGLOW = BASS * 0.12;
    visible = renderShow(PREVIEW, t);
    updateParticles(dt);
    if (visible) drawParticles();
  } else if (state === 'intro') {
    updateAudio(dt, 0);
    renderIntro();
  } else if (state === 'falling') {
    updateAudio(dt, 0);
    fallT += dt;
    const u = Math.min(1, fallT / FALL_DUR);
    renderFalling(u);
    updateParticles(dt);
    drawParticles();
    if (fallT >= FALL_DUR) onStarHitGround(now);
  } else {
    const t = getTime(now);
    const p = clamp(t / duration, 0, 0.99999);
    if (p < lastP - 0.5) onLoop();                  // reinicio exacto al volver el .mp3 a 0:00
    lastP = p;
    updateAudio(dt, t);
    visible = renderShow(p, t);
    updateParticles(dt);
    if (visible) drawParticles();
  }
  drawCells();
  if (visible) bloom(0.85 + BASS * 0.35);
}

// ------------------------------------------------------------------ ARRANQUE
buildBouquet();
resize();
let rzT = 0;
const onResize = () => { clearTimeout(rzT); rzT = setTimeout(resize, 120); };
window.addEventListener('resize', onResize);
window.addEventListener('orientationchange', onResize);
if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize);
const fontsReady = Promise.race([
  Promise.all([document.fonts.load(`20px "JetBrains Mono"`), document.fonts.load(`80px "Great Vibes"`)]),
  new Promise(r => setTimeout(r, 3000)),
]);
fontsReady.then(() => { buildAtlas(); buildName(); }).catch(() => {});
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { buildAtlas(); buildName(); });
requestAnimationFrame(frame);
})();
