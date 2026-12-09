// Reparto fijo de VoiceStudio: 5 peluqueros y 10 clientes (todos hombres, sin barba ni bigote).
// Construcción de la skill cartoon-3d-short (toon.js): cabeza "bean" superelipse, torso judía, extremidades de un trazo
// de tinta, manos punto, tinta ciruela con grosor variable, sombra pintada en media luna, sin rubor ni brillos en los ojos.
// Lienzo de diseño 600 x 1000, suelas en y = 975. Uso:
//   import { CAST, drawCharacter } from './personajes.js';
//   drawCharacter(ctx2d, CAST.barberos[0], { expr: 'smile', facing: 1, pose: 'tool' });
import { Pen, INK, mul, mix, shade, bodyFront, headBlob, blobPts, curve, rad } from './toon.js';

const SKINS = { clara: '#ffe2c2', melocoton: '#f5c9a0', beige: '#ecd0b6', canela: '#c99067', bronce: '#a66d4c', oscura: '#7c4b35' };
const SH_HAIR = [0.62, 0.62, 0.7];
const sstep = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------- pelo ----------------
/** helpers en coordenadas normalizadas de la cabeza (x en radios horizontales, y en radios verticales, girado con la cabeza) */
const headSpace = (g) => {
  const { H, cx, hc } = g, ca = Math.cos(H.rot), sa = Math.sin(H.rot);
  const toN = ([x, y]) => { const dx = x - cx, dy = y - hc; return [(dx * ca + dy * sa) / H.a, (-dx * sa + dy * ca) / H.b]; };
  const fromN = ([nx, ny]) => { const x = nx * H.a, y = ny * H.b; return [cx + x * ca - y * sa, hc + x * sa + y * ca]; };
  return { toN, fromN };
};

/** casco de pelo: contorno de la cabeza por encima de `line(x)`, hinchado `vol(x, y, θ)`, cerrado por la línea de nacimiento */
const capPts = (g, line, vol = () => 0.05, jag = 0, jagN = 7) => {
  const { toN, fromN } = headSpace(g), N = g.hp.map(toN), n = N.length;
  const keep = N.map(([x, y]) => y < line(x));
  let s = keep.findIndex((k, i) => k && !keep[(i + n - 1) % n]);
  if (s < 0) return null;
  const run = [];
  for (let i = 0; i < n && keep[(s + i) % n]; i++) run.push(N[(s + i) % n]);
  const out = run.map(([x, y]) => { const v = vol(x, y, Math.atan2(y, x)); return [x * (1 + v), y * (1 + v)]; });
  const xR = run[run.length - 1][0], xL = run[0][0], m = 24;
  for (let i = 1; i < m; i++) {
    const t = i / m, x = xR + (xL - xR) * t;
    const z = jag ? jag * (Math.abs(Math.sin(t * Math.PI * jagN)) - 0.5) : 0;
    out.push([x, line(x) + z]);
  }
  return out.map(fromN);
};

const fillHair = (p, g, pts, col, ink = 1) => {
  if (!pts) return;
  p.shadedFill(pts, col, mul(col, SH_HAIR), g.light, g.H.a, 0.35);
  if (ink) p.inkRing(pts, g.ow * 0.85 * ink, g.thick);
};
const strokeN = (p, g, pts, w, col = INK) => { const { fromN } = headSpace(g); p.stroke(pts.map(fromN), w, col); };
const polyN = (p, g, pts, col, ol) => { const { fromN } = headSpace(g); p.poly(pts.map(fromN), col, ol); };

/** línea de nacimiento estándar: flequillo a `top`, patillas a `side` en |x| > 0.8 */
const hl = (top, side, k0 = 0.5, k1 = 0.92) => (x) => top + (side - top) * sstep(Math.abs(x), k0, k1);

const HAIR = {
  /** raya al lado clásica (veterano, ejecutivo) */
  raya: (col, { vol = 0.07, part = -0.38 } = {}) => (p, g) => {
    fillHair(p, g, capPts(g, hl(-0.56, 0.08), () => vol), col);
    strokeN(p, g, [[part, -1.04], [part + 0.04, -0.8], [part + 0.02, -0.62]], 1.6 * g.u);
    strokeN(p, g, [[part + 0.15, -0.95], [0.35, -0.86], [0.75, -0.6]], 1.2 * g.u, mul(col, [1.25, 1.25, 1.25]));
  },
  /** degradado alto con tupé (peluquero joven) */
  tupe: (col, skin) => (p, g) => {
    fillHair(p, g, capPts(g, hl(-0.5, 0.1), () => 0.03), mix(col, skin, 0.55), 0.6);
    const f = g.facing || 1;
    const vol = (x, y, t) => 0.04 + 0.5 * Math.max(0, -y) ** 2.5 * Math.max(0.15, 0.55 + 0.6 * x * f) + 0.03 * Math.abs(Math.sin(t * 6));
    fillHair(p, g, capPts(g, (x) => -0.62 - 0.1 * x * f + 0.25 * sstep(Math.abs(x), 0.4, 0.75), vol, 0.12, 4), col);
    const hi = mul(col, [1.7, 1.7, 1.7]);
    for (const o of [-0.45, -0.15, 0.15]) strokeN(p, g, [[o * f, -0.75], [(o + 0.2) * f, -1.15], [(o + 0.5) * f, -1.38]], 1.3 * g.u, hi);
  },
  /** degradado con rizos arriba */
  rizos: (col, skin) => (p, g) => {
    fillHair(p, g, capPts(g, hl(-0.5, 0.1), () => 0.03), mix(col, skin, 0.5), 0.6);
    const vol = (x, y, t) => 0.1 + 0.16 * Math.max(0, -y) ** 2 + 0.045 * Math.abs(Math.sin(t * 9));
    fillHair(p, g, capPts(g, hl(-0.58, -0.38, 0.3, 0.75), vol, 0.12, 6), col);
    for (const [x, y] of [[-0.45, -0.9], [-0.1, -1.08], [0.25, -1.02], [0.5, -0.82], [0.0, -0.78]])
      strokeN(p, g, [[x - 0.08, y + 0.04], [x, y - 0.05], [x + 0.08, y + 0.03]], 1.2 * g.u, mul(col, [1.6, 1.6, 1.6]));
  },
  /** raya al medio "cortina" (aprendiz) */
  cortina: (col) => (p, g) => {
    const line = (x) => -0.78 + 0.5 * sstep(Math.abs(x), 0, 0.55) + 0.35 * sstep(Math.abs(x), 0.6, 0.95);
    fillHair(p, g, capPts(g, line, (x, y) => 0.1 + 0.05 * Math.max(0, -y)), col);
    strokeN(p, g, [[0, -1.08], [0.02, -0.8]], 1.5 * g.u);
    strokeN(p, g, [[-0.1, -0.85], [-0.4, -0.5]], 1.2 * g.u, mul(col, [1.4, 1.4, 1.4]));
    strokeN(p, g, [[0.12, -0.85], [0.42, -0.5]], 1.2 * g.u, mul(col, [1.4, 1.4, 1.4]));
  },
  /** pompadour peinado hacia atrás (dueño) */
  pompadour: (col) => (p, g) => {
    const vol = (x, y, t) => 0.05 + 0.5 * Math.max(0, -y) ** 3 * (0.7 + 0.3 * Math.cos(x * 2));
    fillHair(p, g, capPts(g, (x) => -0.8 + 0.15 * x * x + 0.75 * sstep(Math.abs(x), 0.6, 0.95), vol), col);
    const hi = mul(col, [1.9, 1.9, 1.9]);
    for (const o of [-0.4, -0.12, 0.16, 0.42]) strokeN(p, g, [[o, -0.85], [o * 0.9, -1.15], [o * 0.7, -1.4]], 1.3 * g.u, hi);
    strokeN(p, g, [[-0.15, -1.18], [0.1, -1.36], [0.4, -1.22]], 1.6 * g.u, hi);
  },
  /** rapado al uno */
  rapado: (col, skin) => (p, g) => {
    fillHair(p, g, capPts(g, hl(-0.6, 0.05), () => 0.025), mix(col, skin, 0.35), 0.55);
  },
  /** greñas que piden corte (estudiante) */
  grenas: (col) => (p, g) => {
    fillHair(p, g, capPts(g, hl(-0.36, 0.25, 0.55, 0.95), (x, y, t) => 0.14 + 0.03 * Math.sin(t * 7), 0.16, 8), col);
    strokeN(p, g, [[-0.5, -0.95], [-0.2, -0.7], [-0.25, -0.42]], 1.2 * g.u, mul(col, [1.4, 1.4, 1.4]));
    strokeN(p, g, [[0.2, -1.0], [0.35, -0.7], [0.3, -0.45]], 1.2 * g.u, mul(col, [1.4, 1.4, 1.4]));
  },
  /** calvo con herradura lateral (abuelo) */
  herradura: (col) => (p, g) => {
    for (const s of [-1, 1]) {
      const pts = [[s * 1.0, -0.42], [s * 1.12, -0.12], [s * 1.06, 0.2], [s * 0.84, 0.12], [s * 0.82, -0.14], [s * 0.86, -0.4]];
      const sm = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; sm.push(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); }
      polyN(p, g, sm, col, g.ow * 0.7);
    }
    strokeN(p, g, [[-0.42, -0.86], [-0.2, -0.95]], 2.2 * g.u, '#fff6ea');
  },
  /** cuenco / casco (adolescente) */
  cuenco: (col) => (p, g) => {
    fillHair(p, g, capPts(g, hl(-0.42, 0.12, 0.6, 0.95), () => 0.13, 0.1, 9), col);
    strokeN(p, g, [[-0.55, -0.75], [0.1, -1.05], [0.6, -0.72]], 1.2 * g.u, mul(col, [1.45, 1.45, 1.45]));
  },
  /** melena larga a los hombros (rockero): parte trasera + casco delantero */
  melenaBack: (col) => (p, g) => {
    const { fromN } = headSpace(g), pts = [];
    for (let i = 0; i <= 24; i++) { const t = Math.PI + (Math.PI * i) / 24; pts.push([1.12 * Math.cos(t), -0.15 + 0.98 * Math.sin(t)]); }
    pts.push([1.2, 0.6], [1.1, 1.45], [0.75, 1.6], [0.5, 1.35], [-0.5, 1.35], [-0.75, 1.6], [-1.1, 1.45], [-1.2, 0.6]);
    p.shadedFill(pts.map(fromN), mul(col, [0.85, 0.85, 0.9]), mul(col, SH_HAIR), g.light, g.H.a * 1.4, 0.3);
    p.poly(pts.map(fromN), null, g.ow * 0.85);
  },
  melena: (col) => (p, g) => {
    const line = (x) => -0.72 + 0.45 * sstep(Math.abs(x), 0, 0.5) + 0.75 * sstep(Math.abs(x), 0.6, 0.85);
    fillHair(p, g, capPts(g, line, () => 0.1), col);
    strokeN(p, g, [[0.02, -1.08], [0.04, -0.75]], 1.5 * g.u);
  },
  /** afro redondo */
  afro: (col) => (p, g) => {
    const vol = (x, y, t) => 0.2 + 0.28 * Math.max(0, -y) + 0.04 * Math.abs(Math.sin(t * 11));
    fillHair(p, g, capPts(g, hl(-0.55, 0.2, 0.5, 0.88), vol), col);
    for (const [x, y] of [[-0.7, -0.95], [-0.25, -1.25], [0.3, -1.22], [0.75, -0.9], [0.0, -0.95]])
      strokeN(p, g, [[x - 0.07, y], [x, y - 0.07], [x + 0.07, y]], 1.2 * g.u, mul(col, [1.7, 1.7, 1.7]));
  },
  /** ondulado con raya (novio) */
  ondas: (col) => (p, g) => {
    const vol = (x, y, t) => 0.1 + 0.06 * Math.max(0, -y) + 0.035 * Math.sin(t * 8);
    fillHair(p, g, capPts(g, (x) => hl(-0.55, 0.06)(x) + 0.06 * Math.sin(x * 9), vol), col);
    strokeN(p, g, [[0.38, -1.06], [0.34, -0.8], [0.36, -0.6]], 1.5 * g.u);
    strokeN(p, g, [[-0.2, -1.0], [-0.4, -0.85], [-0.6, -0.55]], 1.2 * g.u, mul(col, [1.4, 1.4, 1.4]));
  },
  /** cabeza afeitada (brillo + sombra de pelo muy tenue) */
  afeitado: (col, skin) => (p, g) => {
    fillHair(p, g, capPts(g, hl(-0.62, 0.0), () => 0.0), mix(col, skin, 0.78), 0);
    strokeN(p, g, [[-0.4, -0.86], [-0.18, -0.95]], 2.2 * g.u, '#fff6ea');
  },
};

// ---------------- gafas ----------------
const gafas = (col = INK, round = true) => (p, g) => {
  const u = g.u, fx = g.cx + 7 * u * (g.facing || 0);
  for (const s of [-1, 1]) {
    const x = fx + s * 13 * u;
    if (round) p.ell(x, g.hc + u, 12 * u, 11 * u, null, 3 * u); else p.poly([[x - 12 * u, g.hc - 8 * u], [x + 12 * u, g.hc - 8 * u], [x + 11 * u, g.hc + 9 * u], [x - 11 * u, g.hc + 9 * u]], null, 3 * u);
  }
  p.stroke([[fx - 1.5 * u, g.hc - 2 * u], [fx + 1.5 * u, g.hc - 2 * u]], 2.6 * u, col);
};

// ---------------- ropa (dentro del torso) ----------------
const R = (g, x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const ROPA = {
  /** delantal de peluquero con tirantes al cuello y bolsillo con peine */
  delantal: (col, strap = col) => (p, g) => {
    const { tcx, chin, torsoBot, HH, u, T } = g, top = chin + 0.3 * HH, w = 0.62 * T.a;
    for (const s of [-1, 1]) p.band([[tcx + s * 0.55 * w, top], [tcx + s * 0.42 * T.a, chin - 0.1 * HH]], strap, 4 * u, 1.2 * u);
    const pts = [[tcx - w, top], [tcx + w, top], [tcx + 1.15 * T.a, torsoBot + 10], [tcx - 1.15 * T.a, torsoBot + 10]];
    p.gradFill(pts, col, mul(col, g.SH), g.light); p.poly(pts, null, 2.2 * u);
    const py = top + 0.32 * HH, pk = R(g, tcx - 0.5 * w, py, tcx + 0.55 * w, py + 0.24 * HH);
    p.poly([[tcx + 0.12 * w, py - 0.12 * HH], [tcx + 0.2 * w, py - 0.12 * HH], [tcx + 0.2 * w, py + 0.05 * HH], [tcx + 0.12 * w, py + 0.05 * HH]], '#e64a5a', 1.2 * u);
    p.poly(pk, mul(col, [0.85, 0.85, 0.9]), 2 * u);
    p.stroke([[tcx - 0.5 * w, py + 0.07 * HH], [tcx + 0.55 * w, py + 0.07 * HH]], 1.2 * u, mul(col, [1.3, 1.3, 1.3]));
  },
  /** túnica de barbero con cuello mao y botones al lado */
  tunica: (trim) => (p, g) => {
    const { tcx, chin, HH, u, T } = g;
    p.band([[tcx - 0.55 * T.a, chin + 0.04 * HH], [tcx + 0.55 * T.a, chin + 0.04 * HH]], trim, 0.08 * HH, 1.4 * u);
    for (let i = 0; i < 4; i++) { const y = chin + 0.2 * HH + i * 0.19 * HH; p.dot(tcx + 0.42 * T.a, y, 3.4 * u); p.dot(tcx + 0.42 * T.a, y, 2.4 * u, trim); }
    p.stroke([[tcx + 0.3 * T.a, chin + 0.1 * HH], [tcx + 0.3 * T.a, chin + 1.0 * HH]], 1.4 * u, mul(trim, [0.8, 0.8, 0.8]));
    p.poly(R(g, tcx - 0.62 * T.a, chin + 0.55 * HH, tcx - 0.12 * T.a, chin + 0.7 * HH), trim, 1.6 * u);
  },
  /** chaleco sobre camisa + pajarita */
  chaleco: (col, tie) => (p, g) => {
    const { tcx, chin, torsoBot, HH, u, T } = g;
    for (const s of [-1, 1]) {
      const pts = [[tcx + s * 0.08 * T.a, chin + 0.3 * HH], [tcx + s * 0.95 * T.a, chin], [tcx + s * 1.2 * T.a, torsoBot + 10], [tcx + s * 0.05 * T.a, torsoBot + 10]];
      p.gradFill(pts, col, mul(col, g.SH), g.light); p.poly(pts, null, 2 * u);
    }
    for (let i = 0; i < 3; i++) p.dot(tcx + 0.2 * T.a, chin + 0.45 * HH + i * 0.18 * HH, 2.4 * u, '#e8c45a');
    p.poly([[tcx, chin + 0.07 * HH], [tcx - 13 * u, chin], [tcx - 13 * u, chin + 0.14 * HH]], tie, 1.4 * u);
    p.poly([[tcx, chin + 0.07 * HH], [tcx + 13 * u, chin], [tcx + 13 * u, chin + 0.14 * HH]], tie, 1.4 * u);
    p.ell(tcx, chin + 0.07 * HH, 3.5 * u, 3.5 * u, tie, 1.4 * u);
  },
  /** traje: camisa en V, corbata y solapas */
  traje: (shirt, tie) => (p, g) => {
    const { tcx, chin, HH, u, T } = g, vy = chin + 0.62 * HH;
    p.poly([[tcx - 0.42 * T.a, chin - 0.1 * HH], [tcx + 0.42 * T.a, chin - 0.1 * HH], [tcx, vy]], shirt, 1.6 * u);
    p.poly([[tcx - 5 * u, chin + 0.05 * HH], [tcx + 5 * u, chin + 0.05 * HH], [tcx + 7 * u, vy - 0.1 * HH], [tcx, vy], [tcx - 7 * u, vy - 0.1 * HH]], tie, 1.4 * u);
    for (const s of [-1, 1]) p.stroke([[tcx + s * 0.45 * T.a, chin - 0.05 * HH], [tcx + s * 0.18 * T.a, chin + 0.35 * HH], [tcx, vy + 0.05 * HH]], 1.8 * u);
    p.dot(tcx, vy + 0.22 * HH, 2.4 * u, '#f0e2c0');
  },
  /** sudadera con capucha */
  sudadera: (col) => (p, g) => {
    const { tcx, chin, HH, u, T } = g;
    p.ell(tcx, chin + 0.02 * HH, 0.6 * T.a, 0.12 * HH, mul(col, [0.82, 0.82, 0.88]), 1.8 * u, 0, 180);
    for (const s of [-1, 1]) { p.stroke([[tcx + s * 0.18 * T.a, chin + 0.1 * HH], [tcx + s * 0.2 * T.a, chin + 0.42 * HH]], 1.6 * u, '#f3ede2'); p.dot(tcx + s * 0.2 * T.a, chin + 0.44 * HH, 2 * u, '#f3ede2'); }
    p.poly([[tcx - 0.55 * T.a, chin + 0.72 * HH], [tcx + 0.55 * T.a, chin + 0.72 * HH], [tcx + 0.7 * T.a, chin + 0.98 * HH], [tcx - 0.7 * T.a, chin + 0.98 * HH]], mul(col, [0.9, 0.9, 0.94]), 1.6 * u);
  },
  /** rebeca de botones con cuello en V */
  rebeca: (shirt, btn) => (p, g) => {
    const { tcx, chin, HH, u, T } = g, vy = chin + 0.5 * HH;
    p.poly([[tcx - 0.4 * T.a, chin - 0.1 * HH], [tcx + 0.4 * T.a, chin - 0.1 * HH], [tcx, vy]], shirt, 1.6 * u);
    p.stroke([[tcx, vy], [tcx, chin + 1.2 * HH]], 1.4 * u);
    for (let i = 0; i < 3; i++) { p.dot(tcx + 3 * u, vy + 0.12 * HH + i * 0.16 * HH, 3 * u); p.dot(tcx + 3 * u, vy + 0.12 * HH + i * 0.16 * HH, 2 * u, btn); }
    p.poly(R(g, tcx - 0.78 * T.a, chin + 0.62 * HH, tcx - 0.3 * T.a, chin + 0.8 * HH), null, 1.4 * u);
  },
  /** chaleco reflectante sobre camiseta */
  reflectante: (vest) => (p, g) => {
    const { tcx, chin, torsoBot, HH, u, T } = g;
    for (const s of [-1, 1]) {
      const pts = [[tcx + s * 0.12 * T.a, chin + 0.25 * HH], [tcx + s * 0.75 * T.a, chin - 0.1 * HH], [tcx + s * 1.2 * T.a, torsoBot + 10], [tcx + s * 0.1 * T.a, torsoBot + 10]];
      p.gradFill(pts, vest, mul(vest, g.SH), g.light); p.poly(pts, null, 2 * u);
    }
    for (const y of [0.55, 0.82]) p.band([[tcx - 1.3 * T.a, chin + y * HH], [tcx - 0.12 * T.a, chin + y * HH]], '#e6eef2', 0.06 * HH, 1 * u), p.band([[tcx + 0.12 * T.a, chin + y * HH], [tcx + 1.3 * T.a, chin + y * HH]], '#e6eef2', 0.06 * HH, 1 * u);
  },
  /** chándal con cremallera y franjas */
  chandal: (stripe) => (p, g) => {
    const { tcx, chin, HH, u, T } = g;
    p.stroke([[tcx, chin - 0.05 * HH], [tcx, chin + 1.3 * HH]], 1.6 * u);
    p.ell(tcx + 3 * u, chin + 0.25 * HH, 2.2 * u, 3.5 * u, '#d9dde0', 1 * u);
    for (const s of [-1, 1]) p.band([[tcx + s * 0.95 * T.a, chin], [tcx + s * 1.1 * T.a, chin + 1.3 * HH]], stripe, 0.05 * HH, 0.8 * u);
    p.band([[tcx - 0.45 * T.a, chin - 0.02 * HH], [tcx + 0.45 * T.a, chin - 0.02 * HH]], stripe, 0.06 * HH, 1 * u);
  },
  /** camiseta de rayas */
  rayas: (stripe) => (p, g) => {
    const { tcx, chin, HH, T } = g;
    for (let i = 0; i < 6; i++) { const y = chin + 0.15 * HH + i * 0.2 * HH; p.band([[tcx - 1.4 * T.a, y], [tcx + 1.4 * T.a, y]], stripe, 0.07 * HH, 0); }
    p.ell(tcx, chin - 0.04 * HH, 0.36 * T.a, 0.1 * HH, null, 1.6 * g.u, 0, 180);
  },
  /** cazadora de cuero con cremallera cruzada */
  cuero: (col) => (p, g) => {
    const { tcx, chin, torsoBot, HH, u, T } = g;
    p.poly([[tcx - 0.3 * T.a, chin - 0.1 * HH], [tcx + 0.3 * T.a, chin - 0.1 * HH], [tcx + 0.05 * T.a, chin + 0.35 * HH]], '#f1ece2', 1.4 * u);
    p.stroke([[tcx + 0.35 * T.a, chin - 0.05 * HH], [tcx - 0.05 * T.a, chin + 0.5 * HH], [tcx + 0.15 * T.a, torsoBot]], 1.8 * u, '#c9ccd2');
    for (const s of [-1, 1]) p.poly([[tcx + s * 0.3 * T.a, chin - 0.1 * HH], [tcx + s * 0.9 * T.a, chin + 0.05 * HH], [tcx + s * 0.55 * T.a, chin + 0.38 * HH]], mul(col, [1.25, 1.25, 1.3]), 1.6 * u);
    p.band([[tcx - 1.3 * T.a, torsoBot - 0.1 * HH], [tcx + 1.3 * T.a, torsoBot - 0.1 * HH]], mul(col, [0.8, 0.8, 0.8]), 0.1 * HH, 1.2 * u);
  },
  /** camisa con cuello y botones */
  camisa: (btn, { stripes = null } = {}) => (p, g) => {
    const { tcx, chin, HH, u, T } = g;
    if (stripes) for (let i = -5; i <= 5; i++) p.stroke([[tcx + i * 0.25 * T.a, chin - 0.2 * HH], [tcx + i * 0.25 * T.a, chin + 1.4 * HH]], 1.6 * u, stripes);
    for (const s of [-1, 1]) p.poly([[tcx, chin + 0.12 * HH], [tcx + s * 0.42 * T.a, chin - 0.06 * HH], [tcx + s * 0.32 * T.a, chin + 0.2 * HH]], '#fbf6ec', 1.4 * u);
    for (let i = 0; i < 4; i++) p.dot(tcx, chin + 0.3 * HH + i * 0.2 * HH, 2.2 * u, btn);
  },
  /** americana clara con flor en el ojal */
  americana: (shirt, flower) => (p, g) => {
    ROPA.traje(shirt, '#7a3248')(p, g);
    const { tcx, chin, HH, u, T } = g, fx = tcx - 0.55 * T.a, fy = chin + 0.3 * HH;
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; p.ell(fx + Math.cos(a) * 4 * u, fy + Math.sin(a) * 4 * u, 3.6 * u, 3.6 * u, flower, 1 * u); }
    p.dot(fx, fy, 2.6 * u, '#ffd36a');
  },
};

// ---------------- herramientas en la mano ----------------
const TOOLS = {
  tijeras: (p, [hx, hy], u) => {
    const a = rad(-60), c = Math.cos(a), s = Math.sin(a), P = (x, y) => [hx + x * c - y * s, hy + x * s + y * c];
    for (const k of [-1, 1]) p.poly([P(4 * u, k * 2 * u), P(42 * u, k * 6 * u), P(46 * u, k * 3.5 * u), P(6 * u, -k * 2 * u)], '#cfd5db', 1.4 * u);
    for (const k of [-1, 1]) { const [rx, ry] = P(-9 * u, k * 6 * u); p.ell(rx, ry, 6 * u, 5 * u, '#e64a5a', 1.6 * u); p.ell(rx, ry, 2.8 * u, 2.2 * u, '#fff', 0); }
    const [px, py] = P(5 * u, 0); p.dot(px, py, 1.8 * u);
  },
  maquinilla: (p, [hx, hy], u) => {
    const a = rad(-25), c = Math.cos(a), s = Math.sin(a), P = (x, y) => [hx + x * c - y * s, hy + x * s + y * c];
    p.poly([P(-8 * u, -7 * u), P(36 * u, -9 * u), P(38 * u, 9 * u), P(-8 * u, 7 * u)], '#2c2f3a', 1.6 * u);
    p.poly([P(36 * u, -10 * u), P(44 * u, -10 * u), P(44 * u, 10 * u), P(36 * u, 10 * u)], '#cfd5db', 1.4 * u);
    for (let i = -2; i <= 2; i++) p.stroke([P(44 * u, i * 4 * u), P(47 * u, i * 4 * u)], 1.2 * u);
    p.stroke([P(8 * u, -2 * u), P(24 * u, -2 * u)], 2.4 * u, '#e8c45a');
  },
  peine: (p, [hx, hy], u) => {
    const a = rad(-75), c = Math.cos(a), s = Math.sin(a), P = (x, y) => [hx + x * c - y * s, hy + x * s + y * c];
    p.poly([P(-6 * u, -4 * u), P(46 * u, -4 * u), P(46 * u, 2 * u), P(-6 * u, 2 * u)], '#2a6f8f', 1.4 * u);
    for (let i = 0; i < 10; i++) p.stroke([P((2 + i * 4.4) * u, 2 * u), P((2 + i * 4.4) * u, 8 * u)], 1.2 * u, '#2a6f8f');
  },
  pulverizador: (p, [hx, hy], u) => {
    p.poly([[hx - 10 * u, hy - 4 * u], [hx + 10 * u, hy - 4 * u], [hx + 11 * u, hy + 30 * u], [hx - 11 * u, hy + 30 * u]], '#7cc6d9', 1.6 * u);
    p.poly([[hx - 6 * u, hy - 16 * u], [hx + 8 * u, hy - 16 * u], [hx + 6 * u, hy - 4 * u], [hx - 6 * u, hy - 4 * u]], '#2c2f3a', 1.4 * u);
    p.poly([[hx + 8 * u, hy - 16 * u], [hx + 18 * u, hy - 14 * u], [hx + 8 * u, hy - 10 * u]], '#2c2f3a', 1.2 * u);
    for (const d of [[24, -18], [27, -13], [24, -8]]) p.dot(hx + d[0] * u, hy + d[1] * u, 1.5 * u, '#9fd4ff');
  },
  secador: (p, [hx, hy], u) => {
    p.poly([[hx - 4 * u, hy + 4 * u], [hx + 6 * u, hy + 4 * u], [hx + 4 * u, hy + 30 * u], [hx - 6 * u, hy + 30 * u]], '#e64a5a', 1.6 * u);
    p.ell(hx + 4 * u, hy - 10 * u, 17 * u, 13 * u, '#e64a5a', 1.8 * u);
    p.poly([[hx + 18 * u, hy - 18 * u], [hx + 36 * u, hy - 16 * u], [hx + 36 * u, hy - 4 * u], [hx + 18 * u, hy - 2 * u]], '#2c2f3a', 1.6 * u);
    p.ell(hx - 2 * u, hy - 10 * u, 6 * u, 6 * u, '#f3ede2', 1.2 * u);
  },
  movil: (p, [hx, hy], u) => {
    p.poly([[hx - 8 * u, hy - 26 * u], [hx + 8 * u, hy - 26 * u], [hx + 8 * u, hy + 4 * u], [hx - 8 * u, hy + 4 * u]], '#2c2f3a', 1.6 * u);
    p.poly([[hx - 5.5 * u, hy - 23 * u], [hx + 5.5 * u, hy - 23 * u], [hx + 5.5 * u, hy - 2 * u], [hx - 5.5 * u, hy - 2 * u]], '#9ce3d0', 0);
  },
  casco: (p, [hx, hy], u) => {
    p.ell(hx, hy + 14 * u, 22 * u, 18 * u, '#f2b632', 1.8 * u, 180, 360);
    p.band([[hx - 27 * u, hy + 14 * u], [hx + 27 * u, hy + 14 * u]], '#f2b632', 4 * u, 1.4 * u, 'round');
    p.stroke([[hx, hy - 4 * u], [hx, hy + 12 * u]], 1.6 * u);
  },
  bocadillo: null,
};

// ---------------- poses de brazos ----------------
const ARMS = {
  /** brazo derecho levantado delante con la herramienta */
  tool: ({ sh, tcx, T, HH, u, hang }) => {
    const S = sh(1);
    return [{ pts: hang(-1, 0), front: false }, { pts: [S, [tcx + 1.2 * T.a + 10 * u, S[1] + 0.38 * HH], [tcx + 1.0 * T.a + 18 * u, S[1] - 0.12 * HH]], front: true }];
  },
  /** sostiene algo a la altura del pecho */
  chest: ({ sh, tcx, T, HH, u, hang }) => {
    const S = sh(1);
    return [{ pts: hang(-1, 0), front: false }, { pts: [S, [tcx + 1.12 * T.a + 6 * u, S[1] + 0.48 * HH], [tcx + 0.55 * T.a, S[1] + 0.38 * HH]], front: true }];
  },
  /** saluda con la mano */
  wave: ({ sh, tcx, T, HH, u, hang }) => {
    const S = sh(1);
    return [{ pts: hang(-1, 0), front: false }, { pts: [S, [tcx + 1.15 * T.a + 14 * u, S[1] - 0.2 * HH], [tcx + 1.2 * T.a + 22 * u, S[1] - 0.62 * HH]], front: false }];
  },
  /** brazos en jarras */
  jarras: ({ sh, tcx, T, HH, u, torsoBot }) => [-1, 1].map((s) => ({ pts: [sh(s), [tcx + s * (1.35 * T.a + 16 * u), sh(s)[1] + 0.35 * HH], [tcx + s * 0.95 * T.a, torsoBot - 0.2 * HH]], front: true })),
};

// ---------------- reparto ----------------
// Cada personaje: name, rol, seed (forma de cabeza estable), build, skin, ropa, pelo, gafas, herramienta, pose.
const B = (o) => o;
export const CAST = {
  barberos: [
    B({ id: 'ramon', name: 'Don Ramón', rol: 'Veterano · 40 años de tijera', seed: 11, build: 'stout', skin: SKINS.melocoton,
      jacket: '#eef1ec', pants: '#5b6170', boots: '#3a2a26', hair: HAIR.raya('#c9c9cf', { vol: 0.06 }), face: gafas(), torso: ROPA.tunica('#3f9a8c'), tool: 'tijeras', pose: 'tool', expr: 'smile' }),
    B({ id: 'dani', name: 'Dani', rol: 'Especialista en degradados', seed: 23, skin: SKINS.clara,
      jacket: '#e2a93a', pants: '#2f3446', boots: '#f1ece2', hairKey: '#2b2030', torso: ROPA.delantal('#2f3340', '#8a5a34'), tool: 'maquinilla', pose: 'tool', expr: 'grin', tupe: true }),
    B({ id: 'moha', name: 'Moha', rol: 'Rizos y texturas', seed: 37, skin: SKINS.bronce,
      jacket: '#2f8f86', pants: '#3b3f52', boots: '#4a3426', hairKey: '#1f1820', torso: ROPA.delantal('#8a5a34', '#5a3b2a'), tool: 'peine', pose: 'tool', expr: 'smile', rizos: true }),
    B({ id: 'leo', name: 'Leo', rol: 'Aprendiz con ganas', seed: 41, skin: SKINS.beige,
      jacket: '#e7745a', pants: '#3d4a6a', boots: '#f1ece2', hair: HAIR.cortina('#8a5a3a'), torso: ROPA.delantal('#4a6fa8', '#2f4a78'), tool: 'pulverizador', pose: 'chest', expr: 'nervous' }),
    B({ id: 'alvaro', name: 'Álvaro', rol: 'Dueño de la barbería', seed: 53, skin: SKINS.canela,
      jacket: '#f3efe6', pants: '#2f3446', boots: '#2a201a', hair: HAIR.pompadour('#3a2a2a'), torso: ROPA.chaleco('#3a4f7a', '#b8323f'), tool: 'secador', pose: 'tool', expr: 'smile' }),
  ],
  clientes: [
    B({ id: 'javier', name: 'Javier', rol: 'Ejecutivo con prisa', seed: 61, skin: SKINS.clara,
      jacket: '#2f4673', pants: '#2f4673', boots: '#2a201a', hair: HAIR.raya('#5a3b2a'), torso: ROPA.traje('#f6f2ea', '#c0353a'), tool: 'movil', pose: 'chest', expr: 'stern' }),
    B({ id: 'pablo', name: 'Pablo', rol: 'Estudiante, pelo pidiendo corte', seed: 72, skin: SKINS.melocoton,
      jacket: '#7b5ac9', pants: '#3d4a6a', boots: '#f1ece2', hair: HAIR.grenas('#6a4128'), face: gafas(INK, false), torso: ROPA.sudadera('#7b5ac9'), pose: 'stand', expr: 'neutral' }),
    B({ id: 'paco', name: 'Paco', rol: 'Jubilado, cliente de toda la vida', seed: 83, build: 'stout', skin: SKINS.beige,
      jacket: '#b5653f', pants: '#6a6458', boots: '#4a3426', hair: HAIR.herradura('#e6e3dc'), torso: ROPA.rebeca('#f3efe6', '#e8c45a'), pose: 'stand', expr: 'smile_closed' }),
    B({ id: 'sergio', name: 'Sergio', rol: 'Obrero, viene al salir del tajo', seed: 94, skin: SKINS.canela,
      jacket: '#4f6fa8', pants: '#4a5468', boots: '#7a4b2a', hairKey: '#2a2024', torso: ROPA.reflectante('#ff8a2a'), tool: 'casco', pose: 'chest', expr: 'grin', rapado: true }),
    B({ id: 'ivan', name: 'Iván', rol: 'Deportista', seed: 105, skin: SKINS.oscura,
      jacket: '#d2453c', pants: '#d2453c', boots: '#f1ece2', hairKey: '#15101a', torso: ROPA.chandal('#f3efe6'), pose: 'jarras', expr: 'grin', rapado: true }),
    B({ id: 'nico', name: 'Nico', rol: 'Adolescente, primer degradado', seed: 116, build: 'kid', skin: SKINS.clara,
      jacket: '#3f9ad1', pants: '#3b5b9a', boots: '#f1ece2', hair: HAIR.cuenco('#c27a3a'), torso: ROPA.rayas('#f3efe6'), pose: 'wave', expr: 'grin' }),
    B({ id: 'rober', name: 'Rober', rol: 'Rockero de melena', seed: 127, skin: SKINS.beige,
      jacket: '#3a3540', pants: '#2f3446', boots: '#2a201a', hairBack: HAIR.melenaBack('#4a3020'), hair: HAIR.melena('#4a3020'), torso: ROPA.cuero('#3a3540'), pose: 'stand', expr: 'smile' }),
    B({ id: 'kofi', name: 'Kofi', rol: 'Repartidor con afro', seed: 138, skin: SKINS.oscura,
      jacket: '#3e9a5a', pants: '#3b3f52', boots: '#f1ece2', hair: HAIR.afro('#1f1820'), torso: ROPA.camisa('#f3efe6'), pose: 'wave', expr: 'laugh' }),
    B({ id: 'marcos', name: 'Marcos', rol: 'Se casa el sábado', seed: 149, skin: SKINS.melocoton,
      jacket: '#b9bec8', pants: '#8e94a0', boots: '#3a2a26', hair: HAIR.ondas('#2b2030'), torso: ROPA.americana('#f6f2ea', '#f2f2f2'), pose: 'stand', expr: 'relief' }),
    B({ id: 'raul', name: 'Raúl', rol: 'Oficinista, siempre con el móvil', seed: 151, skin: SKINS.bronce,
      jacket: '#eaf0f6', pants: '#3b3f52', boots: '#2a201a', hairKey: '#1f1820', torso: ROPA.camisa('#c9ccd2', { stripes: '#8fb0d8' }), tool: 'movil', pose: 'chest', expr: 'whistle', afeitado: true }),
  ],
};

// pelos que dependen del tono de piel
for (const c of [...CAST.barberos, ...CAST.clientes]) {
  if (c.tupe) c.hair = HAIR.tupe(c.hairKey, c.skin);
  if (c.rizos) c.hair = HAIR.rizos(c.hairKey, c.skin);
  if (c.rapado) c.hair = HAIR.rapado(c.hairKey, c.skin);
  if (c.afeitado) c.hair = HAIR.afeitado(c.hairKey, c.skin);
}

export const BUILDS = { adult: { a: 118, torso: 1.1, legs: 1.4 }, stout: { a: 118, torso: 1.15, legs: 1.32 }, kid: { a: 112, torso: 0.85, legs: 1.0 } };

/** caja de la cabeza (con margen para el pelo) en el lienzo 600x1000, para recortes de expresiones */
export const headBox = (c, facing = 0) => {
  const Bd = BUILDS[c.build ?? 'adult'], H = headBlob(c.seed, Bd.a, facing), HH = 2 * H.b;
  const chin = 975 - Bd.legs * HH - Bd.torso * HH, hc = chin - H.b;
  const r = H.a * 1.55;
  return [300 - r, hc - r * 1.05, 2 * r, 2 * r];
};

/** dibuja el personaje en un contexto 2D de 600x1000 unidades (escala con ctx.setTransform antes) */
export const drawCharacter = (ctx, c, { expr = c.expr ?? 'neutral', facing = 0, pose = c.pose ?? 'stand', blink = 0, light } = {}) => {
  const p = new Pen(ctx);
  const o = { jacket: c.jacket, pants: c.pants, boots: c.boots, skin: c.skin, build: c.build, hat: null,
    hairFn: c.hair, hairBack: c.hairBack, faceFn: c.face, torso: c.torso };
  const tool = c.tool && TOOLS[c.tool];
  const opts = { mode: 'stand', expr, facing, blink, seed: c.seed, light: light ?? rad(-120),
    arms: ARMS[pose], hands: tool ? (pp, { arms, u }) => { const a = arms[arms.length - 1]; tool(pp, a.pts[2], u); pp.dot(a.pts[2][0], a.pts[2][1], 5.5 * u); } : undefined };
  bodyFront(p, o, opts);
  // sombra de contacto bajo los pies
  ctx.save(); ctx.globalCompositeOperation = 'destination-over';
  ctx.fillStyle = 'rgba(36,23,38,.28)'; ctx.beginPath(); ctx.ellipse(300, 977, 95, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
};
