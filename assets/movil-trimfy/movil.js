// Móvil 3D con la app Trimfy en pantalla, para el plano del CTA (estilo cartoon-3d-short).
// Uso en stage.js de una pieza (copiar este archivo a outputs/<slug>/):
//   import { createTrimfyPhone } from './movil.js';
//   const phone = createTrimfyPhone(T, { height: 1.2 });   // T = three.js; copiar también trimfy-logo.png
//   await phone.ready;                                     // espera a que cargue el logo
//   scene.add(phone.group); phone.group.position.set(0, 1.4, 0);
//   // en cada fotograma, t = segundos desde que empieza el CTA:
//   phone.update(t);            // anima la entrada, la pantalla (citas que llegan, check) y el balanceo
// Opciones: height (m, alto del móvil), intro (true: sube girando en 0,6 s), citas (lista propia), brand (colores).
// La pantalla usa material sin luz (MeshBasic) para que se lea igual con luz de día o dorada.

/** Marca oficial de Trimfy: paleta de la web (trimfy-professionals) y logo «T» de poste de barbero (trimfy-logo.png, del pitch). */
export const BRAND = {
  name: 'Trimfy',
  tagline: 'Citas y peluquería, en un sitio',
  primary: '#d32f2f',   // rojo Trimfy: botones
  navy: '#0a1f44',      // azul marino Trimfy: texto, icono, selección
  blue: '#2459a7',      // azul del logo: confirmaciones
  red: '#c22530',       // rojo del logo
  bg: '#f5f7fb',        // papel Trimfy
  card: '#ffffff',
  text: '#0a1f44',
  soft: '#526179',
  logo: null,           // HTMLImageElement del logo; createTrimfyPhone lo carga solo
};

const INK = '#241726';
const DEF_CITAS = [
  { h: '10:00', n: 'Javier', s: 'Corte clásico', c: '#2f4673', b: 'Ramón' },
  { h: '10:30', n: 'Pablo', s: 'Corte + lavado', c: '#7b5ac9', b: 'Leo' },
  { h: '11:15', n: 'Nico', s: 'Degradado', c: '#3f9ad1', b: 'Dani' },
  { h: '12:00', n: 'Kofi', s: 'Perfilado', c: '#3e9a5a', b: 'Moha' },
];
const NUEVA = { h: '12:45', n: 'Marcos', s: 'Corte de novio', c: '#b9bec8', b: 'Álvaro' };

const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const back = (x) => { x = Math.max(0, Math.min(1, x)); const c = 1.7; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };

/** icono de app (logo oficial sobre azul marino, para que se vean las rayas blancas) + nombre */
export const drawLogo = (c, x, y, s, brand = BRAND, withName = true) => {
  c.save(); c.translate(x, y);
  c.fillStyle = brand.navy; c.strokeStyle = INK; c.lineWidth = s * 0.05;
  c.beginPath(); c.roundRect(0, 0, s, s, s * 0.26); c.fill(); c.stroke();
  const L = brand.logo;
  if (L && L.complete && L.naturalWidth) {
    const k = (s * 0.72) / Math.max(L.naturalWidth, L.naturalHeight), lw = L.naturalWidth * k, lh = L.naturalHeight * k;
    c.drawImage(L, (s - lw) / 2, (s - lh) / 2, lw, lh);
  } else { // reserva mientras carga: T blanca
    c.fillStyle = '#fff'; c.fillRect(s * 0.2, s * 0.2, s * 0.6, s * 0.16); c.fillRect(s * 0.42, s * 0.2, s * 0.16, s * 0.6);
  }
  c.restore();
  if (withName) {
    c.fillStyle = brand.navy; c.font = `900 ${s * 0.62}px "Arial Black", Arial, sans-serif`;
    c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(brand.name, x + s * 1.22, y + s * 0.53);
  }
};

/** dibuja la pantalla de la app en un lienzo 720x1520 para el instante t (s) */
const drawScreen = (c, t, brand, citas) => {
  const W = 720, H = 1520;
  c.fillStyle = brand.bg; c.fillRect(0, 0, W, H);
  // barra de estado
  c.fillStyle = brand.text; c.font = '700 34px Arial, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left';
  c.fillText('9:41', 54, 58);
  c.fillRect(W - 112, 44, 54, 28); c.fillStyle = brand.blue; c.fillRect(W - 108, 48, 38, 20);
  // cabecera
  drawLogo(c, 48, 118, 92, brand);
  c.fillStyle = brand.soft; c.font = '700 30px Arial, sans-serif'; c.fillText(brand.tagline, 50, 252);
  // semana
  const dias = ['L', 'M', 'X', 'J', 'V', 'S'], sel = 1;
  dias.forEach((d, i) => {
    const x = 48 + i * 106, on = i === sel;
    c.fillStyle = on ? brand.navy : '#ffffff'; c.strokeStyle = INK; c.lineWidth = 5;
    c.beginPath(); c.roundRect(x, 300, 90, 112, 26); c.fill(); c.stroke();
    c.fillStyle = on ? '#fff' : brand.text; c.textAlign = 'center';
    c.font = '700 28px Arial, sans-serif'; c.fillText(d, x + 45, 334);
    c.font = '900 40px "Arial Black", Arial, sans-serif'; c.fillText(String(14 + i), x + 45, 380);
  });
  c.textAlign = 'left'; c.fillStyle = brand.text; c.font = '900 44px "Arial Black", Arial, sans-serif';
  c.fillText('Agenda de hoy', 48, 470);
  // tarjetas de cita (entran escalonadas)
  const card = (q, y, k, nueva = false) => {
    if (k <= 0) return;
    c.save(); c.globalAlpha = Math.min(1, k * 1.4); c.translate((1 - back(k)) * 260, 0);
    c.fillStyle = nueva ? '#eaf1fb' : brand.card; c.strokeStyle = nueva ? brand.blue : INK; c.lineWidth = nueva ? 8 : 5;
    c.beginPath(); c.roundRect(40, y, W - 80, 136, 30); c.fill(); c.stroke();
    c.fillStyle = brand.text; c.font = '900 38px "Arial Black", Arial, sans-serif'; c.fillText(q.h, 70, y + 48);
    c.fillStyle = q.c; c.strokeStyle = INK; c.lineWidth = 5;
    c.beginPath(); c.arc(258, y + 68, 42, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '900 40px "Arial Black", Arial, sans-serif'; c.fillText(q.n[0], 258, y + 71);
    c.textAlign = 'left'; c.fillStyle = brand.text; c.font = '900 38px "Arial Black", Arial, sans-serif'; c.fillText(q.n, 322, y + 50);
    c.fillStyle = brand.soft; c.font = '700 30px Arial, sans-serif'; c.fillText(q.s, 322, y + 96);
    c.fillStyle = brand.blue; c.font = '700 28px Arial, sans-serif'; c.fillText('con ' + q.b, 70, y + 104);
    if (nueva) { // sello de confirmación
      const p = back((k - 0.5) * 2.5);
      if (p > 0) {
        c.save(); c.translate(W - 112, y + 68); c.scale(p, p);
        c.fillStyle = brand.blue; c.strokeStyle = INK; c.lineWidth = 6;
        c.beginPath(); c.arc(0, 0, 40, 0, Math.PI * 2); c.fill(); c.stroke();
        c.strokeStyle = '#fff'; c.lineWidth = 11; c.lineCap = 'round'; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(-18, 2); c.lineTo(-4, 16); c.lineTo(20, -14); c.stroke(); c.restore();
      }
    }
    c.restore();
  };
  const t0 = 0.25;
  citas.forEach((q, i) => card(q, 500 + i * 150, (t - t0 - i * 0.12) / 0.35));
  const kn = (t - 1.2) / 0.45;
  card(NUEVA, 500 + citas.length * 150, kn, true);
  // aviso superior "Nueva cita"
  const ka = Math.min((t - 1.15) / 0.3, 1 - ease((t - 2.8) / 0.3));
  if (ka > 0) {
    c.save(); c.translate(W / 2, 1288); c.scale(back(ka), back(ka)); c.translate(-W / 2, -1288);
    c.fillStyle = brand.navy; c.strokeStyle = INK; c.lineWidth = 6;
    c.beginPath(); c.roundRect(90, 1250, W - 180, 76, 38); c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '900 36px "Arial Black", Arial, sans-serif';
    c.font = '900 32px "Arial Black", Arial, sans-serif'; c.fillText('Nueva cita reservada', W / 2, 1290); c.restore(); c.textAlign = 'left';
  }
  // botón inferior que late
  const pul = 1 + 0.035 * Math.sin(t * 6) * ease(t / 0.6);
  c.save(); c.translate(W / 2, H - 120); c.scale(pul, pul);
  c.fillStyle = brand.primary; c.strokeStyle = INK; c.lineWidth = 7;
  c.beginPath(); c.roundRect(-300, -58, 600, 116, 58); c.fill(); c.stroke();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '900 44px "Arial Black", Arial, sans-serif'; c.fillText('Reservar cita', 0, 4);
  c.restore(); c.textAlign = 'left';
  // reflejo suave del cristal
  const gl = c.createLinearGradient(0, 0, W, H * 0.6);
  gl.addColorStop(0, 'rgba(255,255,255,0)'); gl.addColorStop(0.45, 'rgba(255,255,255,0)'); gl.addColorStop(0.5, 'rgba(255,255,255,.16)');
  gl.addColorStop(0.58, 'rgba(255,255,255,0)'); c.fillStyle = gl; c.fillRect(0, 0, W, H);
};

/** rectángulo redondeado como Shape de three */
const rrShape = (T, w, h, r) => {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
};

/** malla con contorno de tinta por casco invertido (grosor en metros) */
const inked = (T, geo, mat, ink = 0.012) => {
  const g = new T.Group(), m = new T.Mesh(geo, mat); g.add(m);
  geo.computeBoundingBox(); const b = geo.boundingBox, sz = new T.Vector3(); b.getSize(sz);
  const hull = new T.Mesh(geo, new T.MeshBasicMaterial({ color: INK, side: T.BackSide }));
  hull.scale.set(1 + 2 * ink / sz.x, 1 + 2 * ink / sz.y, 1 + 2 * ink / Math.max(sz.z, 0.001));
  g.add(hull); return g;
};

export const createTrimfyPhone = (T, { height = 1.2, intro = true, citas = DEF_CITAS, brand: brandIn = BRAND, caseColor = '#1b2a4a',
  logoUrl = new URL('./trimfy-logo.png', import.meta.url).href } = {}) => {
  const brand = { ...brandIn };
  const k = height / 1.55, w = 0.74 * k, h = 1.55 * k, d = 0.085 * k, r = 0.12 * k;
  const group = new T.Group(), body = new T.Group(); group.add(body);
  // carcasa
  const geo = new T.ExtrudeGeometry(rrShape(T, w, h, r), { depth: d, bevelEnabled: true, bevelThickness: 0.012 * k, bevelSize: 0.012 * k, bevelSegments: 3, curveSegments: 10 });
  geo.translate(0, 0, -d / 2);
  body.add(inked(T, geo, new T.MeshLambertMaterial({ color: caseColor }), 0.011 * k));
  // botones laterales
  const btn = new T.MeshLambertMaterial({ color: '#3a3e4c' });
  for (const [y, l] of [[0.32, 0.16], [0.12, 0.12]]) {
    const b = inked(T, new T.BoxGeometry(0.02 * k, l * k, 0.035 * k), btn, 0.006 * k); b.position.set(w / 2 + 0.014 * k, y * k, 0); body.add(b);
  }
  // isla de cámaras detrás
  const cam = inked(T, new T.BoxGeometry(0.26 * k, 0.26 * k, 0.03 * k), new T.MeshLambertMaterial({ color: '#3a3e4c' }), 0.006 * k);
  cam.position.set(-w / 2 + 0.2 * k, h / 2 - 0.2 * k, -d / 2 - 0.02 * k); body.add(cam);
  // pantalla (sin luz) con lienzo animado
  const cv = document.createElement('canvas'); cv.width = 720; cv.height = 1520;
  const ctx = cv.getContext('2d'), tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  const sw = w - 0.07 * k, sh = h - 0.07 * k;
  const scr = new T.Mesh(new T.ShapeGeometry(rrShape(T, sw, sh, r * 0.75), 10), new T.MeshBasicMaterial({ map: tex, toneMapped: false }));
  // UV de ShapeGeometry van en metros: normalizarlas a 0..1
  const uv = scr.geometry.attributes.uv, pos = scr.geometry.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / sw + 0.5, pos.getY(i) / sh + 0.5);
  scr.position.z = d / 2 + 0.013 * k; body.add(scr);
  // isla frontal (cámara de selfie)
  const notch = new T.Mesh(new T.CircleGeometry(0.022 * k, 20), new T.MeshBasicMaterial({ color: INK }));
  notch.position.set(0, sh / 2 - 0.05 * k, scr.position.z + 0.001); body.add(notch);
  // sombra de contacto suave (opcional: visible si el móvil está apoyado)
  let lastDraw = -1;
  // logo oficial: esperar a phone.ready antes del primer fotograma del render
  const ready = brand.logo ? Promise.resolve() : new Promise((res) => {
    const img = new Image(); img.onload = () => { brand.logo = img; lastDraw = -1; res(); }; img.onerror = () => res(); img.src = logoUrl;
  });
  const update = (t) => {
    const q = Math.round(t * 30) / 30; // redibuja a 30 fps como mucho
    if (q !== lastDraw) { drawScreen(ctx, q, brand, citas); tex.needsUpdate = true; lastDraw = q; }
    if (intro) {
      const a = back(t / 0.6);
      body.position.y = (1 - ease(t / 0.6)) * -0.9 * height;
      body.rotation.set(0.25 * (1 - a), -0.9 * (1 - a) + 0.12 * Math.sin(t * 1.3), -0.08 * (1 - a) + 0.03 * Math.sin(t * 1.7));
      body.scale.setScalar(Math.max(0.001, 0.6 + 0.4 * a));
    } else body.rotation.set(0, 0.12 * Math.sin(t * 1.3), 0.03 * Math.sin(t * 1.7));
    body.position.y += 0.02 * height * Math.sin(t * 2.2);
  };
  update(0);
  return { group, body, update, ready, canvas: cv, size: { w, h, d } };
};
