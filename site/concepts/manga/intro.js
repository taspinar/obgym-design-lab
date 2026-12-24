// OB Gym — Manga Cinematic Intro (± 6 s). Eigen materiaal: alleen de sprites en stills van Omar,
// omgezet naar screentone, plus getekende lijnen, rasters en letters.
//
//   0,0–1,2  Manga Flip        bladzijden slaan om
//   1,2–2,5  Character Reveal  ogen, vuist, gezicht: panelen schuiven over elkaar
//   2,5–3,8  Action Montage    jab, teep, middle kick, high kick in snelle sneden
//   3,8–5,0  Logo Reveal       de camera zoomt uit: de bewegende beelden zitten ín de letters OB GYM
//   5,0–6,0  Website Reveal    het logo maakt zich af, de titelpagina slaat om naar de echte pagina
//
// De intro is een laag óver de pagina: de pagina zelf staat er vanaf het begin onder.
// Overslaan kan altijd: knop, Escape, klik/tik, scrollen. Geen stroboscoop: sneden wisselen
// hooguit drie keer per seconde en het papier blijft tussen de sneden wit.
//
// URL: ?intro=1 speelt altijd af, ?intro=0 nooit, ?introt=4.2 zet de intro stil op 4,2 s (controle).

import { loadSprites, prefersReducedMotion } from '../../shared/anime/engine.js';
import { tone, toneFrame, loadImage } from './tone.js';

export const SEEN_KEY = 'obgym-manga-intro';
const SPRITES = new URL('../../shared/anime/sprites/', import.meta.url);
const INK = '#0d0d0d', PAPER = '#ffffff', RED = '#e60012';
const JP = '"Hiragino Kaku Gothic ProN", "Hiragino Sans", "Yu Gothic", "Noto Sans JP", "Noto Sans CJK JP", Meiryo, sans-serif';
const DURATION = 6;
const T = { flip: 0, reveal: 1.2, montage: 2.5, logo: 3.8, site: 5.0, turn: 5.32, end: 6.0 };

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (x) => 1 - Math.pow(1 - x, 3);
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const backOut = (x) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Moet de intro uit zichzelf spelen? (zelfde regel als het inline script in index.html) */
export function introWanted() {
  let q = null, seen = false;
  try { q = new URLSearchParams(location.search).get('intro'); seen = !!sessionStorage.getItem(SEEN_KEY); } catch (e) { /* geen opslag */ }
  if (q === '0') return false;
  if (q === '1') return true;
  return window.self === window.top && !navigator.webdriver && !prefersReducedMotion() && !seen;
}

// ---------- materiaal ----------

const CUTS = {
  jab: { anim: 'jab', frames: [1, 2, 3, 3], focus: [0.6, 0.3], zoom: 1.7, bg: 'streaks', sfx: 'パン' },
  teep: { anim: 'teep', frames: [1, 2, 3, 3], focus: [0.52, 0.42], zoom: 1.35, bg: 'streaks', sfx: 'シュッ' },
  middlekick: { anim: 'middlekick', frames: [3, 4, 4, 5], focus: [0.5, 0.44], zoom: 1.3, bg: 'focus', sfx: 'バシッ' },
  highkick: { anim: 'highkick', frames: [3, 4, 4, 4], focus: [0.5, 0.42], zoom: 1.22, bg: 'focus', sfx: 'ドン' },
  uppercut: { anim: 'uppercut', frames: [2, 3, 4, 4], focus: [0.5, 0.34], zoom: 1.5, bg: 'focus', sfx: 'ガッ' },
};
const yieldTask = () => new Promise((r) => setTimeout(r, 0));

let assetsPromise = null;
function loadAssets() {
  if (assetsPromise) return assetsPromise;
  assetsPromise = (async () => {
    const small = Math.min(innerWidth, innerHeight) < 600;
    const S = small ? 1.3 : 1.7;
    const [sprites, face, hk] = await Promise.all([
      loadSprites(SPRITES),
      loadImage(new URL('face.webp', SPRITES)),
      loadImage(new URL('highkick-still.webp', SPRITES)),
      document.fonts.load('900 80px Archivo').catch(() => {}),
    ]);
    const A = { sprites, frames: {}, S };
    for (const c of Object.values(CUTS)) {
      for (const f of new Set(c.frames)) A.frames[c.anim + f] = toneFrame(sprites, c.anim, f, { scale: S });
      await yieldTask();
    }
    A.face = tone(face, { key: 'face', period: 6.5 }); await yieldTask();
    A.hk = tone(hk, { key: 'highkick-still', period: 5.5 });
    return A;
  })();
  assetsPromise.catch(() => { assetsPromise = null; });
  return assetsPromise;
}

// ---------- tekenen ----------

function focusLines(ctx, cx, cy, r0, r1, n, seed, color = INK) {
  const rnd = rng(seed);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = ((i + rnd() * 0.7) / n) * Math.PI * 2, wd = 0.004 + rnd() * 0.012, ri = r0 * (0.82 + rnd() * 0.55);
    ctx.moveTo(cx + Math.cos(a) * ri, cy + Math.sin(a) * ri);
    ctx.lineTo(cx + Math.cos(a - wd) * r1, cy + Math.sin(a - wd) * r1);
    ctx.lineTo(cx + Math.cos(a + wd) * r1, cy + Math.sin(a + wd) * r1);
  }
  ctx.fill();
}
function streaks(ctx, w, h, n, seed, time, color = INK) {
  const rnd = rng(seed);
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const y = rnd() * h, len = w * (0.18 + rnd() * 0.6), th = 1 + rnd() * rnd() * h * 0.012, sp = 0.9 + rnd() * 1.6;
    const x = w - (((time * sp + rnd()) % 1) * (w + len));
    ctx.fillRect(x, y, len, th);
  }
}
let dotTile = null;
function dots(ctx, x, y, w, h, alpha = 1) {
  if (!dotTile) {
    dotTile = document.createElement('canvas'); dotTile.width = dotTile.height = 12;
    const g = dotTile.getContext('2d'); g.fillStyle = INK;
    for (const [px, py] of [[0, 0], [12, 0], [0, 12], [12, 12], [6, 6]]) { g.beginPath(); g.arc(px, py, 2.1, 0, 7); g.fill(); }
  }
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = ctx.createPattern(dotTile, 'repeat'); ctx.fillRect(x, y, w, h); ctx.restore();
}
function burst(ctx, x, y, r, seed, color = RED) {
  const rnd = rng(seed), n = 14;
  ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2, rr = i % 2 ? r * (0.42 + rnd() * 0.12) : r * (0.85 + rnd() * 0.3);
    ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fill();
}
function sfx(ctx, text, x, y, size, rot = -0.14, fill = RED, stroke = PAPER) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.font = `900 ${size}px ${JP}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, size * 0.14); ctx.strokeStyle = stroke; ctx.strokeText(text, 0, 0);
  ctx.fillStyle = fill; ctx.fillText(text, 0, 0);
  ctx.restore();
}
function setDisplayFont(ctx, px) {
  ctx.font = `900 ${px}px Archivo, "Arial Narrow", Impact, sans-serif`;
  if ('fontStretch' in ctx) ctx.fontStretch = 'extra-condensed';
}
/** Een afbeelding zo tekenen dat het punt (fx, fy) van de afbeelding op (cx, cy) valt, met hoogte ht. */
function place(ctx, img, cx, cy, ht, fx = 0.5, fy = 0.5) {
  const s = ht / img.height, wd = img.width * s;
  ctx.drawImage(img, cx - wd * fx, cy - ht * fy, wd, ht);
}

/** Eén paneelinhoud; u = 0..1 binnen de beweging, time = seconden (voor lijnen die bewegen). */
function content(ctx, A, kind, w, h, u, time) {
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, w, h);
  const boil = Math.floor(time * 11);
  const base = Math.min(h, w * 1.25);
  if (kind === 'face') {
    dots(ctx, 0, 0, w, h, 0.28);
    place(ctx, A.face, w * 0.5, h * 0.5, Math.max(h * 1.08, w * 1.2), 0.42, 0.44 - u * 0.01);
    return;
  }
  if (kind === 'eyes') {
    streaks(ctx, w, h, 16, 5, time * 0.6);
    const ht = Math.max(h * 3.6, (w / A.face.width) * A.face.height * 1.5, h * 5 * Math.min(1, w / 700));
    place(ctx, A.face, w * 0.5 + (u - 0.5) * w * 0.03, h * 0.52, ht, 0.42, 0.268);
    return;
  }
  if (kind === 'fist') {
    const f = A.frames.jab3;
    focusLines(ctx, w * 0.6, h * 0.5, base * 0.36, Math.hypot(w, h), 46, 31 + boil);
    place(ctx, f, w * 0.6, h * 0.5, base * 2.1 * (1 + u * 0.05), 0.86, 0.2);
    return;
  }
  if (kind === 'hkstill') {
    focusLines(ctx, w * 0.82, h * 0.1, base * 0.3, Math.hypot(w, h) * 1.2, 60, 77 + boil);
    place(ctx, A.hk, w * 0.5 - u * w * 0.02, h * 0.54, base * 1.02, 0.5, 0.5);
    sfx(ctx, 'ドン', w * 0.2, h * 0.2, base * 0.2);
    return;
  }
  const c = CUTS[kind];
  const def = A.sprites.manifest.animations[c.anim];
  const fi = c.frames[Math.min(c.frames.length - 1, Math.floor(u * c.frames.length))];
  const hitx = (def.ax + def.hit[0]) / def.w, hity = (def.ay + def.hit[1]) / def.h;
  const ht = base * c.zoom * (1 + u * 0.05);
  const cx = w * 0.5, cy = h * 0.54;
  const hx = cx + (hitx - c.focus[0]) * ht * (def.w / def.h), hy = cy + (hity - c.focus[1]) * ht;
  const hit = fi === def.impact || (def.hold && def.hold.includes(fi));
  if (c.bg === 'streaks') streaks(ctx, w, h, 26, 11 + c.anim.length, time * 1.4);
  else focusLines(ctx, hx, hy, base * (hit ? 0.2 : 0.34), Math.hypot(w, h) * 1.2, 64, 17 + boil);
  if (hit) burst(ctx, hx, hy, base * 0.17, 3 + boil);
  place(ctx, A.frames[c.anim + fi], cx, cy, ht, c.focus[0], c.focus[1]);
  if (u > 0.3) sfx(ctx, c.sfx, w * (hx > w * 0.6 ? 0.24 : 0.78), h * 0.2, base * 0.2 * (1 + backOut(span(u, 0.3, 0.6)) * 0.12));
}

/** Een paneel met rand; (cx, cy) is het midden. */
function panel(ctx, A, kind, cx, cy, w, h, rot, u, time, lw) {
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(rot); ctx.translate(-w / 2, -h / 2);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
  content(ctx, A, kind, w, h, u, time);
  ctx.restore();
  ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.strokeRect(0, 0, w, h);
  ctx.restore();
}

const PAGES = [
  [[0, 0, 1, 0.3, 'eyes'], [0, 0.33, 0.47, 0.67, 'jab'], [0.51, 0.33, 0.49, 0.3, 'fist'], [0.51, 0.66, 0.49, 0.34, 'teep']],
  [[0, 0, 0.6, 0.48, 'highkick'], [0.64, 0, 0.36, 0.48, 'face'], [0, 0.51, 1, 0.49, 'middlekick']],
  [[0, 0, 1, 0.55, 'hkstill'], [0, 0.58, 0.48, 0.42, 'uppercut'], [0.52, 0.58, 0.48, 0.42, 'jab']],
  [[0, 0, 0.44, 0.6, 'face'], [0.48, 0, 0.52, 0.36, 'teep'], [0.48, 0.39, 0.52, 0.21, 'eyes'], [0, 0.63, 1, 0.37, 'highkick']],
  [[0, 0, 1, 0.4, 'middlekick'], [0, 0.43, 0.56, 0.57, 'uppercut'], [0.6, 0.43, 0.4, 0.57, 'fist']],
];
function makePage(A, i, pw, ph) {
  const cv = document.createElement('canvas'); cv.width = Math.round(pw); cv.height = Math.round(ph);
  const g = cv.getContext('2d');
  g.fillStyle = PAPER; g.fillRect(0, 0, pw, ph);
  const m = pw * 0.055, iw = pw - 2 * m, ih = ph - 2 * m - pw * 0.04, lw = Math.max(2, pw * 0.007);
  for (const [x, y, w, h, kind] of PAGES[i % PAGES.length]) {
    panel(g, A, kind, m + (x + w / 2) * iw, m + (y + h / 2) * ih, w * iw, h * ih, 0, 0.62, i * 0.37, lw);
  }
  g.fillStyle = INK; g.font = `600 ${Math.max(9, pw * 0.022)}px ui-monospace, Menlo, monospace`; g.textAlign = i % 2 ? 'left' : 'right';
  g.fillText(String(i + 1).padStart(2, '0'), i % 2 ? m : pw - m, ph - m * 0.55);
  return cv;
}

/** Grootste vierkant dat helemaal binnen de letters valt: daar begint de camera. */
function inscribed(draw, bw, bh) {
  const W = 420, k = W / bw, H = Math.ceil(bh * k);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.scale(k, k); draw(g);
  const px = g.getImageData(0, 0, W, H).data;
  let prev = new Uint16Array(W + 1), cur = new Uint16Array(W + 1), best = 0, bx = W / 2, by = H / 2;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const on = px[(y * W + x) * 4 + 3] > 200;
      const v = on ? Math.min(prev[x], prev[x + 1], cur[x]) + 1 : 0;
      cur[x + 1] = v;
      if (v > best) { best = v; bx = x + 1 - v / 2; by = y + 1 - v / 2; }
    }
    [prev, cur] = [cur, prev]; cur.fill(0);
  }
  return { x: bx / k, y: by / k, r: best / 2 / k };
}

// ---------- de film ----------

function makeFilm(A, cv) {
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, pages = [], pageRect = null, logo = null, mask = null, mctx = null, title = null;

  function layout() {
    W = innerWidth; H = innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, W * H > 1.2e6 ? 1 : 1.5);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const ar = clamp(W / H, 0.56, 0.74);
    let ph = H * 0.9, pw = ph * ar;
    if (pw > W * 0.92) { pw = W * 0.92; ph = pw / ar; }
    pageRect = { w: pw, h: ph, x: (W - pw) / 2, y: (H - ph) / 2 };
    pages = PAGES.map((_, i) => makePage(A, i, pw * dpr, ph * dpr));
    // logo: één regel op een liggend scherm, gestapeld op een staand scherm
    const lines = W / H > 1.05 ? ['OB GYM'] : ['OB', 'GYM'];
    const g = ctx; g.save(); setDisplayFont(g, 200); g.textBaseline = 'alphabetic';
    const ms = lines.map((s) => g.measureText(s));
    const cap = ms[0].actualBoundingBoxAscent || 140, gap = cap * 0.16;
    const bw0 = Math.max(...ms.map((m) => m.width)), bh0 = cap * lines.length + gap * (lines.length - 1);
    g.restore();
    const k = Math.min((W * (lines.length > 1 ? 0.8 : 0.86)) / bw0, (H * 0.56) / bh0);
    const fs = 200 * k, bw = bw0 * k, bh = bh0 * k, capk = cap * k, gapk = gap * k;
    const draw = (c) => { setDisplayFont(c, fs); c.textBaseline = 'alphabetic'; c.textAlign = 'center'; c.fillStyle = '#fff'; lines.forEach((s, i) => c.fillText(s, bw / 2, capk + i * (capk + gapk))); };
    const pv = inscribed(draw, bw, bh);
    logo = { draw, bw, bh, x: (W - bw) / 2, y: (H - bh) / 2 - H * 0.03, pv, s0: (Math.hypot(W, H) * 0.5 * 1.04) / Math.max(1, pv.r) };
    mask = document.createElement('canvas'); mask.width = cv.width; mask.height = cv.height; mctx = mask.getContext('2d');
    title = null;
  }

  // 1 — bladzijden slaan om
  function flip(t) {
    const each = 0.21, n = 6, k = Math.min(n - 1, Math.floor(t / each)), u = clamp((t - k * each) / each);
    const grow = easeInOut(span(t, 1.03, 1.2));              // de laatste bladzijde wordt het hele beeld
    ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
    const z = 1 + t * 0.05 + grow * 6;
    const { w, h } = pageRect;
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-w / 2, -h / 2);
    if (k >= n - 1) { ctx.fillStyle = PAPER; ctx.fillRect(0, 0, w, h); ctx.restore(); return; }
    const under = k + 1 >= n - 1 ? null : pages[(k + 1) % pages.length];
    if (under) ctx.drawImage(under, 0, 0, w, h); else { ctx.fillStyle = PAPER; ctx.fillRect(0, 0, w, h); }
    const a = Math.pow(u, 1.6), sx = Math.cos(a * Math.PI / 2);
    ctx.fillStyle = `rgba(13,13,13,${0.28 * (1 - a)})`; ctx.fillRect(0, 0, w * Math.min(1, sx + 0.12), h);   // schaduw onder het omslaande blad
    ctx.save(); ctx.transform(sx, -0.05 * a, 0, 1, 0, 0);
    ctx.drawImage(pages[k % pages.length], 0, 0, w, h);
    ctx.fillStyle = `rgba(13,13,13,${0.5 * a})`; ctx.fillRect(0, 0, w, h);
    ctx.restore();
    ctx.restore();
  }

  // 2 — ogen, vuist, gezicht
  function reveal(t) {
    const tt = t - T.reveal, lw = Math.max(4, Math.min(W, H) * 0.008), wide = W / H > 1.05;
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    dots(ctx, 0, 0, W, H, 0.16);
    const P = wide
      ? [['eyes', 0.5, 0.25, Math.min(0.9, 1100 / W), 0.27, -0.03, 0, -1.3, 0], ['face', 0.29, 0.6, 0.34, 0.62, -0.025, 0.42, 0, 1.3], ['fist', 0.7, 0.64, 0.4, 0.5, 0.045, 0.72, 1.3, 0]]
      : [['eyes', 0.5, 0.17, 0.92, 0.14, -0.03, 0, -1.3, 0], ['face', 0.38, 0.52, 0.66, 0.42, -0.025, 0.42, 0, 1.3], ['fist', 0.68, 0.8, 0.56, 0.27, 0.045, 0.72, 1.3, 0]];
    for (const [kind, x, y, w, h, rot, at, fx, fy] of P) {
      if (tt < at) continue;
      const u = span(tt, at, at + 0.3), e = backOut(u), drift = (tt - at) * 0.012;
      panel(ctx, A, kind, (x + fx * (1 - e) + (fx ? -Math.sign(fx) : 0) * drift) * W, (y + fy * (1 - e)) * H, w * W, h * H, rot * (2 - e), span(tt, at, 1.3), t, lw);
    }
    if (tt > 0.95) {
      const u = easeOut(span(tt, 0.95, 1.15)), fs = Math.min(W * 0.1, H * 0.09);
      ctx.save(); setDisplayFont(ctx, fs); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      const tw = ctx.measureText('OMAR BOUAALI').width + fs * 0.5, x = (wide ? 0.06 : 0.05) * W, y = (wide ? 0.9 : 0.94) * H - fs * 0.6;
      ctx.translate(x - (1 - u) * W * 0.5, y);
      ctx.fillStyle = INK; ctx.fillRect(0, -fs * 0.62, tw, fs * 1.24);
      ctx.fillStyle = PAPER; ctx.fillText('OMAR BOUAALI', fs * 0.25, fs * 0.05);
      ctx.restore();
    }
  }

  // 3 — sneden
  const ORDER = ['jab', 'teep', 'middlekick', 'highkick'];
  function frame(g, w, h) { const lw = Math.max(5, Math.min(w, h) * 0.012); g.lineWidth = lw; g.strokeStyle = INK; g.strokeRect(lw * 1.6, lw * 1.6, w - lw * 3.2, h - lw * 3.2); }
  function montage(t) {
    const tt = t - T.montage, each = (T.logo - T.montage) / ORDER.length, i = Math.min(ORDER.length - 1, Math.floor(tt / each));
    content(ctx, A, ORDER[i], W, H, clamp((tt - i * each) / each), t);
    frame(ctx, W, H);
  }

  // 4 — de letters: een wand van bewegende panelen, uitgesneden door OB GYM
  const WALL = ['jab', 'face', 'teep', 'uppercut', 'middlekick', 'hkstill', 'highkick'], NW = 5, MID = (NW * NW - 1) / 2;
  const M_END = 0.34;                                        // 5 × 5 panelen op een derde maat dekken altijd het hele beeld
  function wall(g, t, m, px, py) {
    const tt = t - T.logo, half = (NW - 1) / 2;
    g.save(); g.translate(px, py); g.scale(m, m); g.translate(-px, -py);
    for (let i = 0; i < NW * NW; i++) {
      const c = (i % NW) - half, r = Math.floor(i / NW) - half;
      const x0 = px + (c * W - px) * m, y0 = py + (r * H - py) * m;
      if (x0 > W || y0 > H || x0 + W * m < 0 || y0 + H * m < 0) continue;      // buiten beeld
      const u = i === MID ? clamp(0.8 + (tt % 0.5) * 0.3) : ((tt * 1.5 + i * 0.37) % 1);
      g.save(); g.translate(c * W, r * H); g.beginPath(); g.rect(0, 0, W, H); g.clip();
      content(g, A, i === MID ? 'highkick' : WALL[(i * 3 + r + 7) % WALL.length], W, H, u, t);
      if (i !== MID && (i + r) % 2) dots(g, 0, 0, W, H, 0.5 * span(m, 0.9, 0.5));
      frame(g, W, H);
      g.restore();
    }
    g.restore();
  }
  function letters(t, fill) {
    const u = span(t, T.logo, T.logo + 1.02), e = easeInOut(u);
    const s = Math.pow(logo.s0, 1 - e);                       // exponentieel: gelijkmatige zoom
    const fx = logo.x + logo.pv.x, fy = logo.y + logo.pv.y;   // waar het draaipunt eindigt
    const px = lerp(W / 2, fx, e), py = lerp(H / 2, fy, e);
    const m = lerp(1, M_END, easeOut(u));
    mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    mctx.globalCompositeOperation = 'source-over';
    mctx.clearRect(0, 0, W, H);
    mctx.save(); mctx.translate(px, py); mctx.scale(s, s); mctx.translate(-logo.pv.x, -logo.pv.y); logo.draw(mctx); mctx.restore();
    mctx.globalCompositeOperation = 'source-atop';   // alleen binnen de letters, ook bij meerdere tekenstappen
    if (fill < 1) wall(mctx, t, m, px, py);
    if (fill > 0) { mctx.globalAlpha = fill; mctx.fillStyle = PAPER; mctx.fillRect(0, 0, W, H); mctx.globalAlpha = 1; }
    mctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(mask, 0, 0, W, H);
  }
  function titleExtras(t) {
    const u = easeOut(span(t, T.site - 0.25, T.site + 0.18));
    if (u <= 0) return;
    const y = logo.y + logo.bh + H * 0.035, th = Math.max(5, H * 0.011);
    ctx.fillStyle = RED; ctx.fillRect(logo.x, y, logo.bw * u, th);
    const v = span(t, T.site, T.site + 0.2);
    if (v > 0) {
      ctx.save(); ctx.globalAlpha = v; ctx.fillStyle = PAPER; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.font = `600 ${clamp(W * 0.017, 11, 20)}px "JetBrains Mono", ui-monospace, Menlo, monospace`;
      ctx.fillText('K I C K B O K S E N   ·   N O O T D O R P', W / 2, y + th + H * 0.03);
      ctx.restore();
    }
  }

  // 5 — de titelpagina slaat om naar de echte pagina
  function turn(t) {
    if (!title) { title = document.createElement('canvas'); title.width = cv.width; title.height = cv.height; title.getContext('2d').drawImage(cv, 0, 0); }
    const u = span(t, T.turn, T.end - 0.08), a = easeInOut(u), sx = Math.cos(a * Math.PI / 2);
    ctx.clearRect(0, 0, W, H);
    if (u >= 1) return;
    ctx.fillStyle = `rgba(13,13,13,${0.34 * (1 - a)})`; ctx.fillRect(0, 0, W * Math.min(1, sx + 0.1), H);
    ctx.save(); ctx.transform(sx, -0.035 * a, 0, 1, 0, 0);
    ctx.drawImage(title, 0, 0, W, H);
    ctx.fillStyle = `rgba(13,13,13,${0.45 * a})`; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  function render(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (t < T.reveal) flip(t);
    else if (t < T.montage) reveal(t);
    else if (t < T.logo) montage(t);
    else if (t < T.turn) { letters(Math.min(t, T.turn), easeInOut(span(t, T.site, T.site + 0.22))); titleExtras(t); }
    else { if (!title) { letters(T.turn, 1); titleExtras(T.turn); } turn(t); }
  }
  layout();
  return { render, layout };
}

// ---------- afspelen ----------

let active = null;

/**
 * Speelt de intro als laag over de pagina.
 * @param {{mode?:'auto'|'replay', onReveal?:Function, onDone?:Function, focusAfter?:HTMLElement}} [opts]
 * @returns {Promise<'ended'|'skipped'|'unavailable'|'static'>}
 */
export function runIntro(opts = {}) {
  if (active) return active;
  const root = document.documentElement;
  const done = (r) => { active = null; root.classList.remove('intro-pending'); return r; };
  active = (async () => {
    try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (e) { /* geen opslag */ }
    if (prefersReducedMotion()) return done(await staticCard(opts));
    let A = null;
    const limit = opts.mode === 'replay' ? 6000 : 1200;
    try { A = await Promise.race([loadAssets(), new Promise((r) => setTimeout(() => r(null), limit))]); } catch (e) { A = null; }
    if (!A) { if (opts.onReveal) opts.onReveal(false); if (opts.onDone) opts.onDone('unavailable'); return done('unavailable'); }
    return done(await play(A, opts));
  })();
  return active;
}

function overlay(label) {
  const el = document.createElement('div');
  el.className = 'intro';
  el.setAttribute('role', 'region'); el.setAttribute('aria-label', label);
  const skip = document.createElement('button');
  skip.type = 'button'; skip.className = 'intro-skip'; skip.textContent = 'Sla intro over';
  el.append(skip);
  return { el, skip };
}

function play(A, opts) {
  return new Promise((resolve) => {
    const { el, skip } = overlay('Intro van OB Gym');
    const cv = document.createElement('canvas'); cv.className = 'intro-cv'; cv.setAttribute('aria-hidden', 'true');
    el.prepend(cv);
    document.body.append(el);
    const film = makeFilm(A, cv);
    let freeze = NaN;
    try { freeze = parseFloat(new URLSearchParams(location.search).get('introt')); } catch (e) { /* niets */ }
    let raf = 0, t0 = 0, revealed = false, over = false;
    const hadFocus = document.activeElement;

    const reveal = () => { if (!revealed) { revealed = true; el.classList.add('is-revealing'); if (opts.onReveal) opts.onReveal(true); } };
    const finish = (how) => {
      if (over) return; over = true;
      cancelAnimationFrame(raf);
      removeEventListener('keydown', onKey, true); removeEventListener('resize', onResize);
      removeEventListener('wheel', onScroll); removeEventListener('touchmove', onScroll);
      reveal();
      const focusBack = el.contains(document.activeElement);
      const out = () => {
        el.remove();
        if (focusBack) { const f = opts.focusAfter || (hadFocus && hadFocus !== document.body ? hadFocus : null); if (f && f.focus) f.focus({ preventScroll: true }); }
        if (opts.onDone) opts.onDone(how);
        resolve(how);
      };
      if (how === 'skipped') { el.classList.add('is-leaving'); setTimeout(out, 180); } else out();
    };
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); finish('skipped'); } };
    const onScroll = () => finish('skipped');
    const onResize = () => { film.layout(); if (!Number.isNaN(freeze)) film.render(freeze); };
    const tick = (now) => {
      if (!t0) t0 = now;
      const t = (now - t0) / 1000;
      if (t >= DURATION) { finish('ended'); return; }
      film.render(t);
      if (t >= T.turn) reveal();
      raf = requestAnimationFrame(tick);
    };

    el.addEventListener('click', () => finish('skipped'));
    addEventListener('keydown', onKey, true);
    addEventListener('resize', onResize);
    addEventListener('wheel', onScroll, { passive: true }); addEventListener('touchmove', onScroll, { passive: true });
    film.render(Number.isNaN(freeze) ? 0 : freeze);
    document.documentElement.classList.remove('intro-pending');
    skip.focus({ preventScroll: true });
    if (Number.isNaN(freeze)) raf = requestAnimationFrame(tick);
    else if (freeze >= T.turn) reveal();
  });
}

/** Minder beweging: geen film, alleen een stilstaande titelkaart die je zelf sluit (of die na 4 s verdwijnt). */
function staticCard(opts) {
  return new Promise((resolve) => {
    const { el, skip } = overlay('Titelkaart van OB Gym');
    el.classList.add('intro-static');
    skip.textContent = 'Verder naar de pagina';
    const card = document.createElement('div');
    card.className = 'intro-card';
    card.innerHTML = '<p class="intro-card-logo">OB GYM</p><p class="intro-card-sub">Kickboksen · Nootdorp</p><p class="intro-card-motto">Train Hard. Fight Easy.</p>';
    el.prepend(card);
    document.body.append(el);
    document.documentElement.classList.remove('intro-pending');
    let over = false, timer = 0;
    const finish = () => {
      if (over) return; over = true; clearTimeout(timer);
      removeEventListener('keydown', onKey, true);
      const focusBack = el.contains(document.activeElement);
      el.remove();
      if (focusBack && opts.focusAfter) opts.focusAfter.focus({ preventScroll: true });
      if (opts.onReveal) opts.onReveal(false);
      if (opts.onDone) opts.onDone('static');
      resolve('static');
    };
    const onKey = (e) => { if (e.key === 'Escape') finish(); };
    addEventListener('keydown', onKey, true);
    el.addEventListener('click', finish);
    skip.focus({ preventScroll: true });
    timer = setTimeout(finish, 4000);
  });
}
