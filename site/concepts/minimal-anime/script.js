// OB Gym — Minimalistisch Anime
// 1. Eén lijn loopt van de hero naar de proefles en wordt door het scrollen getekend.
// 2. De rode cirkel schuift mee: zon achter Omar, punt op de lijn, grond van de proefles.
// 3. Omar (gedeelde anime-engine) heet welkom en doet af en toe één techniek voor.
// Alles hieronder is progressieve verbetering: zonder JavaScript is de pagina compleet.
import { loadSprites, Actor, Director, prefersReducedMotion, onReducedMotionChange } from '../../shared/anime/engine.js';
import { Effects, PRESET_MINIMAL } from '../../shared/anime/effects.js';
import { FightBlueprint, TECHNIQUE_ORDER } from '../../shared/anime/blueprint.js';

const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (x) => x * x * (3 - 2 * x);
const still = () => prefersReducedMotion();

/* ---------- mobiel menu ---------- */
const menuBtn = $('.menu-btn'), menu = $('#menu');
const setMenu = (open) => { menu.classList.toggle('is-open', open); menuBtn.setAttribute('aria-expanded', String(open)); };
menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') { setMenu(false); menuBtn.focus(); } });

/* ---------- de lijn ----------
   Rechte stukken met afgeronde hoeken (naar ropePath uit One Corner. One Family.), plus één volle
   omloop om de rode cirkel. De lengte wordt meteen bijgehouden, zodat scrollpositie → lijnlengte
   en "welk punt is al bereikt" zonder meten uit te rekenen zijn. */
const main = $('main'), routeSvg = $('.route'), routeLine = $('.route-line'), routeHead = $('.route-head'), routePulse = $('.route-pulse');
let route = null, drawn = 0, target = 0, raf = 0, lastT = 0, armed = false;

function compile(pts, radius) {
  const n = (v) => Math.round(v * 10) / 10;
  let d = `M${n(pts[0].x)} ${n(pts[0].y)}`, len = 0, px = pts[0].x, py = pts[0].y;
  const knots = [{ y: py, len: 0 }], segs = [];
  let loop = null;
  const lineTo = (x, y) => {
    const l = Math.hypot(x - px, y - py);
    if (l < 0.01) return;
    segs.push({ x0: px, y0: py, x1: x, y1: y, len0: len, l });
    d += `L${n(x)} ${n(y)}`; len += l; px = x; py = y; knots.push({ y, len });
  };
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i], next = pts[i + 1];
    if (p.loop) {                                   // punt op een verticaal stuk: volle cirkel met de klok mee
      lineTo(p.x, p.y);
      const { cx, cy, R } = p.loop;
      d += `A${n(R)} ${n(R)} 0 1 1 ${n(cx - R)} ${n(cy)}A${n(R)} ${n(R)} 0 1 1 ${n(cx + R)} ${n(cy)}`;
      loop = { cx, cy, R, len0: len };
      len += 2 * Math.PI * R; knots.push({ y: p.y, len });
      continue;
    }
    if (!next) { lineTo(p.x, p.y); break; }
    const l1 = Math.hypot(p.x - px, p.y - py), l2 = Math.hypot(next.x - p.x, next.y - p.y);
    const cross = (p.x - px) * (next.y - p.y) - (p.y - py) * (next.x - p.x);
    const rr = Math.min(radius, l1 / 2, l2 / 2);
    if (Math.abs(cross) < 0.01 || rr < 1) { lineTo(p.x, p.y); continue; }
    const ax = p.x - (p.x - px) / l1 * rr, ay = p.y - (p.y - py) / l1 * rr;
    const bx = p.x + (next.x - p.x) / l2 * rr, by = p.y + (next.y - p.y) / l2 * rr;
    lineTo(ax, ay);
    d += `A${n(rr)} ${n(rr)} 0 0 ${cross > 0 ? 1 : 0} ${n(bx)} ${n(by)}`;
    len += Math.PI * rr / 2; px = bx; py = by; knots.push({ y: by, len });
  }
  let top = -Infinity;                              // de lijn daalt; kleine teruggangen tellen niet
  for (const k of knots) { top = Math.max(top, k.y); k.y = top; }
  return { d, total: len, knots, segs, loop };
}

function buildRoute() {
  const mr = main.getBoundingClientRect();
  const box = (el) => { const r = el.getBoundingClientRect(); return { l: r.left - mr.left, r: r.right - mr.left, t: r.top - mr.top, b: r.bottom - mr.top, cx: (r.left + r.right) / 2 - mr.left, cy: (r.top + r.bottom) / 2 - mr.top, w: r.width, h: r.height }; };
  const gap = parseFloat(getComputedStyle(root).getPropertyValue('--gap')) || 12;
  const wrapEl = $('.hero .wrap'), wr = box(wrapEl), pad = parseFloat(getComputedStyle(wrapEl).paddingLeft) || 0;
  const xL = wr.l + pad - gap, xR = wr.r - pad + gap, mid = (xL + xR) / 2;
  const start = box($('[data-route="start"]'));
  const stage = box($('#stage')), discEl = $('#stage .disc');
  const disc = { cx: stage.l + discEl.offsetLeft + discEl.offsetWidth / 2, cy: stage.t + discEl.offsetTop + discEl.offsetHeight / 2, r: discEl.offsetWidth / 2 };
  const R = xR - disc.cx;

  const pts = [{ x: start.r + 14, y: start.cy }, { x: xR, y: start.cy }, { x: xR, y: disc.cy, loop: { cx: disc.cx, cy: disc.cy, R } }];
  let cur = { x: xR, y: disc.cy };
  const spine = innerWidth < 900;
  const pending = [];                               // { el, x, y, cls }
  const pass = (y, to) => { pts.push({ x: cur.x, y }, { x: to, y }); cur = { x: to, y }; };
  const far = () => (Math.abs(cur.x - xL) > Math.abs(cur.x - xR) ? xL : xR);

  for (const el of $$('[data-route="rule"], [data-route="steps"], [data-route="end"]')) {
    const kind = el.dataset.route;
    if (kind === 'rule') {
      const b = box(el), y = b.t + 0.5;
      // smal scherm: één ruggengraat links, de touwen zijn haltes; breed: de lijn onderstreept elk label
      if (spine && Math.abs(cur.x - xL) < 2) cur = { x: xL, y }; else pass(y, spine ? xL : far());
      pending.push({ el, x: cur.x, y: cur.y, cls: 'is-inked' });
    } else if (kind === 'steps') {
      const nodes = $$('[data-route-node]', el).map((node) => ({ node, b: box(node) }));
      if (!nodes.length) continue;
      const flat = nodes.length > 1 && Math.abs(nodes[0].b.cy - nodes[1].b.cy) < 2;
      if (flat) pass(nodes[0].b.cy, far());
      else if (Math.abs(cur.x - nodes[0].b.cx) > 2) pass(nodes[0].b.t - 30, nodes[0].b.cx);
      const y = flat ? cur.y : null;
      nodes.forEach(({ node, b }) => pending.push({ el: node, x: flat ? b.cx : cur.x, y: flat ? y : b.cy, cls: 'is-on' }));
    } else {
      el.dataset.from = cur.x < mid ? 'L' : 'R';
      const b = box($('.btn', el));
      const to = cur.x < b.l ? b.l - 12 : b.r + 12;
      if (Math.abs(to - cur.x) < 24) pts.push({ x: cur.x, y: b.cy });
      else pts.push({ x: cur.x, y: b.cy }, { x: to, y: b.cy });
      break;
    }
  }

  const c = compile(pts, gap < 16 ? 9 : 18);
  const lenAt = (x, y) => {
    for (const s of c.segs) {
      const minX = Math.min(s.x0, s.x1) - 1.5, maxX = Math.max(s.x0, s.x1) + 1.5, minY = Math.min(s.y0, s.y1) - 1.5, maxY = Math.max(s.y0, s.y1) + 1.5;
      if (x >= minX && x <= maxX && y >= minY && y <= maxY) return s.len0 + Math.hypot(x - s.x0, y - s.y0);
    }
    return Infinity;
  };
  routeSvg.setAttribute('viewBox', `0 0 ${mr.width} ${mr.height}`);
  routeLine.setAttribute('d', c.d);
  const proef = $('#proefles');
  route = {
    ...c, top: mr.top + scrollY, disc, R,
    marks: pending.map((m) => ({ el: m.el, cls: m.cls, len: lenAt(m.x, m.y) })),
    invY: proef ? box(proef).t : Infinity,
  };
  root.classList.add('route-on');
  drawn = Math.min(drawn, route.total);
  paint();
  schedule();
}

function wanted() {
  if (!route) return 0;
  if (still()) return route.total;
  if (!armed) return 0;
  const y = scrollY + innerHeight * 0.66 - route.top, k = route.knots;
  if (y <= k[0].y) return 0;
  let out = 0;
  for (let i = 0; i < k.length; i++) {
    if (k[i].y <= y) { out = k[i].len; continue; }
    const a = k[i - 1];
    out = a.len + (k[i].len - a.len) * (y - a.y) / (k[i].y - a.y);
    break;
  }
  return out;
}

function paint() {
  if (!route) return;
  routeLine.style.strokeDasharray = `${Math.max(0, drawn).toFixed(1)} ${(route.total + 20).toFixed(0)}`;
  const on = drawn > 6;
  routeHead.classList.toggle('is-on', on);
  if (on) {
    const p = routeLine.getPointAtLength(Math.min(drawn, route.total));
    routeHead.setAttribute('cx', p.x.toFixed(1)); routeHead.setAttribute('cy', p.y.toFixed(1));
    routeHead.classList.toggle('is-inv', p.y > route.invY);
  }
  for (const m of route.marks) m.el.classList.toggle(m.cls, drawn >= m.len - 1);
}

function step(t) {
  raf = 0;
  const dt = Math.min(64, t - (lastT || t)); lastT = t;
  drawn += (target - drawn) * (1 - Math.exp(-dt / 150));
  if (Math.abs(target - drawn) < 0.6) drawn = target;
  paint();
  if (drawn !== target) raf = requestAnimationFrame(step); else lastT = 0;
}
function schedule() {
  if (!route) return;
  target = wanted();
  if (still()) { drawn = target; paint(); return; }
  if (!raf && drawn !== target) raf = requestAnimationFrame(step);
}

/* een stoot van Omar loopt als puls over de lijn: vanaf de cirkel naar beneden */
let pulseAnim = 0;
function pulseFrom(angle) {
  if (!route || !route.loop || still()) return;
  const { loop } = route;
  const a = ((angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const from = loop.len0 + loop.R * a, to = Math.min(drawn, loop.len0 + 2 * Math.PI * loop.R + 460);
  if (to - from < 40) return;
  cancelAnimationFrame(pulseAnim);
  const t0 = performance.now(), dur = 760 + (to - from) * 0.35;
  const tick = (t) => {
    const q = clamp((t - t0) / dur);
    const p = routeLine.getPointAtLength(from + (to - from) * smooth(q));
    routePulse.setAttribute('cx', p.x.toFixed(1)); routePulse.setAttribute('cy', p.y.toFixed(1));
    routePulse.style.opacity = String(Math.sin(Math.PI * q) * 0.95);
    if (q < 1) pulseAnim = requestAnimationFrame(tick); else routePulse.style.opacity = '0';
  };
  pulseAnim = requestAnimationFrame(tick);
}

/* ---------- scrollgestuurd: voortgang, touwen, cirkels ---------- */
const prog = $('.prog i'), ropes = $$('.ropes'), slider = $('[data-slide]'), rise = $('.rise'), riseDisc = $('.rise i');
let ticking = false;
function onFrame() {
  ticking = false;
  const vh = innerHeight, max = root.scrollHeight - vh;
  prog.style.setProperty('--p', clamp(max > 0 ? scrollY / max : 0).toFixed(4));
  if (!still()) {
    for (const r of ropes) {
      const b = r.getBoundingClientRect();
      if (b.bottom < -40 || b.top > vh + 40) continue;
      r.style.setProperty('--s', (clamp((b.top - vh / 2) / vh, -1, 1) * 30).toFixed(1));
    }
    if (slider) {
      const b = slider.parentElement.getBoundingClientRect();
      if (b.bottom > 0 && b.top < vh) slider.style.setProperty('--sl', (clamp((b.top + b.height / 2 - vh / 2) / vh, -1, 1) * 46).toFixed(1));
    }
    if (rise) {
      const b = rise.getBoundingClientRect();
      if (b.bottom > -80 && b.top < vh + 80) riseDisc.style.setProperty('--k', smooth(clamp((vh - b.top) / (vh * 0.5))).toFixed(4));
    }
  }
  schedule();
}
const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(onFrame); } };
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);

let rebuildT = 0;
const rebuild = () => { clearTimeout(rebuildT); rebuildT = setTimeout(() => { buildRoute(); onFrame(); }, 90); };
buildRoute(); onFrame();
new ResizeObserver(rebuild).observe(main);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(rebuild);
setTimeout(() => { armed = true; schedule(); }, still() ? 0 : 450);

/* ---------- Omar ---------- */
const LABEL = { idle: 'Rustige stand', welcome: 'Welkom', jab: 'Jab', uppercut: 'Uppercut', teep: 'Teep', middlekick: 'Middle kick', highkick: 'High kick' };
const COMBOS = [
  { name: 'Jab', steps: ['jab'] },
  { name: 'Teep', steps: ['teep'] },
  { name: 'Jab en middle kick', steps: ['jab', 'middlekick'] },
  { name: 'Jab', steps: ['jab'] },
  { name: 'Jab en high kick', steps: ['jab', { pause: 120 }, 'highkick'] },
];
const PALETTE = { primary: '#d7261e', secondary: '#0c1e35', accent: '#d7261e', light: '#ffffff', dark: '#0c1e35', ink: '#0c1e35', paper: '#f5f2ec' };
const PRESET = {
  ...PRESET_MINIMAL,
  palette: PALETTE,
  '*strike': {
    start: [{ fx: 'motionTrail', count: 2, alpha: 0.1, color: 'primary', duration: 520 }],
    impact: [{ fx: 'shockwave', color: 'light', radius: 54, rings: 1, width: 1.5, duration: 560, alpha: 0.95 }],
  },
};
const PAUSE_KEY = 'obgym-minimal-pauze';
const nowEl = $('#nu'), pauseBtn = $('#pauze'), playBtn = $('#speel'), stageEl = $('#stage'), trajLine = $('.traj line');
const actors = [];
let paused = false, director = null, hero = null, comboIndex = 0;
try { paused = sessionStorage.getItem(PAUSE_KEY) === '1'; } catch (e) { /* geen opslag: niet erg */ }

function showPause() {
  pauseBtn.setAttribute('aria-pressed', String(paused));
  pauseBtn.textContent = paused ? 'Hervat' : 'Pauze';
  pauseBtn.hidden = still();
}
function setPaused(on) {
  paused = on;
  actors.forEach((a) => (on ? a.pause() : a.resume()));
  try { sessionStorage.setItem(PAUSE_KEY, on ? '1' : '0'); } catch (e) { /* idem */ }
  showPause();
  document.dispatchEvent(new CustomEvent('obgym:pauze', { detail: { paused: on } }));
}
showPause();
pauseBtn.addEventListener('click', () => setPaused(!paused));

/* de baan van de techniek: van Omar naar de rand van de cirkel, daarna verder over de lijn */
function trajectory(d) {
  if (still() || !route || !hero) return;
  const sb = stageEl.getBoundingClientRect(), mr = main.getBoundingClientRect();
  const C = { x: route.disc.cx - (sb.left - mr.left), y: route.disc.cy - (sb.top - mr.top) };
  const a = (d.dir || 0) * Math.PI / 180, u = { x: Math.cos(a), y: Math.sin(a) };
  const ox = hero.canvas.offsetLeft, P = { x: d.point.x + ox, y: d.point.y }, anchor = { x: hero.pointFor(d.anim, 'anchor').x + ox };
  const back = Math.abs(P.x - anchor.x) * 0.62;
  const S = { x: P.x - u.x * back, y: P.y - u.y * back };
  const vx = P.x - C.x, vy = P.y - C.y, b = vx * u.x + vy * u.y, c = vx * vx + vy * vy - route.R * route.R;
  const t = c < 0 ? -b + Math.sqrt(b * b - c) : 36;
  const E = { x: P.x + u.x * t, y: P.y + u.y * t };
  const len = Math.hypot(E.x - S.x, E.y - S.y);
  trajLine.setAttribute('x1', S.x.toFixed(1)); trajLine.setAttribute('y1', S.y.toFixed(1));
  trajLine.setAttribute('x2', E.x.toFixed(1)); trajLine.setAttribute('y2', E.y.toFixed(1));
  trajLine.style.strokeDasharray = `${len.toFixed(1)}`;
  trajLine.animate([
    { strokeDashoffset: len, opacity: 1 },
    { strokeDashoffset: 0, opacity: 1, offset: 0.24 },
    { strokeDashoffset: 0, opacity: 0 },
  ], { duration: 900, easing: 'ease-out' });
  if (c < 0) setTimeout(() => pulseFrom(Math.atan2(E.y - C.y, E.x - C.x)), 190);
}

async function startOmar() {
  let sprites;
  try { sprites = await loadSprites(new URL('../../shared/anime/sprites/', import.meta.url)); }
  catch (err) { nowEl.textContent = 'Stilstaand beeld'; playBtn.hidden = true; pauseBtn.hidden = true; return; }

  // hero
  const canvas = $('#omar-hero');
  canvas.hidden = false; canvas.style.opacity = '0';
  const heroFit = () => ({ scale: stageEl.clientHeight * 0.00268, anchor: { x: (0.18 + (stageEl.clientWidth < 480 ? 0.48 : 0.4)) / 1.3, y: 0.964 } });
  hero = new Actor(canvas, sprites, heroFit());
  actors.push(hero);
  hero.on('resize', () => { const f = heroFit(); if (Math.abs(f.scale - hero.scale) > 0.01) hero.set(f); });
  const fx = new Effects(stageEl, { actor: hero, palette: PALETTE });
  fx.bind(hero, PRESET);
  hero.on('start', (d) => { nowEl.textContent = LABEL[d.anim] || d.anim; });
  hero.on('impact', trajectory);
  director = new Director(hero, { combos: COMBOS, idle: 'idle', gestures: ['welcome'], idleMs: [2600, 4200], gestureEvery: 1, startDelayMs: 1700 });
  const restPose = () => { hero.pose('welcome', 2); nowEl.textContent = LABEL.welcome; };
  hero.pose('welcome', 0);
  requestAnimationFrame(() => {
    canvas.style.opacity = '1';
    const img = $('.stage-still', stageEl);
    if (img) { img.style.opacity = '0'; setTimeout(() => img.remove(), 450); }
  });
  const begin = async () => {
    if (still()) { director.stop(); restPose(); return; }
    await hero.play('welcome');
    if (!still()) director.start();
  };
  if (paused) hero.pause();
  begin();

  playBtn.addEventListener('click', async () => {
    if (paused) setPaused(false);
    const combo = COMBOS[comboIndex++ % COMBOS.length];
    if (director.running) { director.playNow(combo); return; }
    playBtn.disabled = true;                        // minder beweging: één techniek op verzoek, daarna weer stil
    await director.playNow(combo);
    playBtn.disabled = false;
    if (still()) restPose(); else director.start();
  });

  // proefles: Omar nodigt uit, alleen als hij in beeld is (de engine pauzeert buiten beeld)
  const mini = $('#omar-2');
  let host = null, guide = null;
  if (mini) {
    const box = mini.parentElement;
    mini.hidden = false;
    const fit = () => ({ scale: box.clientWidth * 0.0041, anchor: { x: 0.5, y: 1.29 } });
    host = new Actor(mini, sprites, { ...fit(), breathing: true });
    actors.push(host);
    host.on('resize', () => { const f = fit(); if (Math.abs(f.scale - host.scale) > 0.01) host.set(f); });
    guide = new Director(host, { combos: [], idle: 'idle', gestures: ['welcome'], idleMs: [2400, 3800], gestureEvery: 1, startDelayMs: 500 });
    const img = $('.stage-still', box); if (img) img.remove();
    if (paused) host.pause();
    if (still()) host.pose('welcome', 2); else guide.start();
  }

  // blauwdruk: het gedeelde onderdeel, licht gethematiseerd (zie .bp-host in style.css)
  const bpEl = $('#bp');
  if (bpEl) {
    try {
      const bp = new FightBlueprint(bpEl, {
        sprites, technique: 'jab', techniques: TECHNIQUE_ORDER, modes: ['anime', 'photo'], headingLevel: 3,
        effects: { preset: { ...PRESET, '*strike': { impact: [{ fx: 'shockwave', color: 'primary', radius: 50, rings: 1, width: 1.5, duration: 560, alpha: 0.9 }] } } },
      });
      document.addEventListener('obgym:pauze', (e) => { if (e.detail.paused && bp.status === 'playing') bp.pause(); });
    } catch (err) { console.warn(err); }
  }

  onReducedMotionChange(() => {
    showPause();
    if (still()) { director.stop(); restPose(); if (guide) { guide.stop(); host.pose('welcome', 2); } }
    else { director.start(); if (guide) guide.start(); }
    buildRoute(); onFrame();
  });
}

// de sprites zijn groot: eerst de pagina, dan Omar
if (document.readyState === 'complete') startOmar();
else addEventListener('load', () => startOmar(), { once: true });
