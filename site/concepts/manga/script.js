// OB Gym — Manga. Eén hoofdstuk: "Je eerste les".
//   1. De leeslijn (naar Design 07): een inktlijn die in leesvolgorde van bladzijde naar bladzijde loopt,
//      getekend door het scrollen; op elke paneelsnede wordt hij een bundel snelheidslijnen en bij een
//      stoot of trap van Omar loopt er een rode puls doorheen.
//   2. Panelen die schuiven, kantelen en tot rust komen (naar de lijnen van Design 11).
//   3. De inktstreep met paginanummer bovenaan (naar Design 09).
//   4. Omar: in de omslag breekt hij uit zijn paneel; verderop leeft hij in zwart-wit-rood in de panelen.

import { loadSprites, Actor, Director, prefersReducedMotion, onReducedMotionChange } from '../../shared/anime/engine.js';
import { Effects, PRESET_MANGA } from '../../shared/anime/effects.js';
import { tone, tonedSprites } from './tone.js';
import { introWanted, runIntro } from './intro.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const root = document.documentElement;
const store = { get: (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* geen opslag */ } } };
const state = { paused: store.get('obgym-manga-pause') === '1', calm: store.get('obgym-manga-calm') === '1' };
const still = () => prefersReducedMotion();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- mobiel menu ---------- */
const menuBtn = $('.menu-btn'), menu = $('#menu');
const setMenu = (open) => { menu.classList.toggle('is-open', open); menuBtn.setAttribute('aria-expanded', String(open)); };
menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') { setMenu(false); menuBtn.focus(); } });

/* ---------- geometrie die bij scrollen hoort ---------- */
const book = $('.book'), pages = $$('.page'), cuts = $$('.cut');
const hpMain = $('#hp-main'), heroArt = $('#hero-art');
const svg = $('.rline'), nib = $('.rline-nib'), pulse = $('.rline-pulse');
$('.rline-ink').remove();
const progEl = $('.prog'), progNo = $('.prog-tab b'), progName = $('.prog-name');
const navLinks = $$('.menu a');
const movers = $$('[data-move]').map((el) => ({ el, top: 0, h: 0, t: -1 }));
const docTop = (el) => { let y = 0; for (let n = el; n && n !== document.body; n = n.offsetParent) y += n.offsetTop; return y; };

let line = null;            // { segs: [{ el, pts, len, start }], total, cutsAt: [] }
let drawn = 0, target = 0, lineRaf = 0, armed = false, pageTops = [], curPage = -1;

function buildLine() {
  const W = book.clientWidth, H = book.offsetHeight;
  const pad = parseFloat(getComputedStyle($('.wrap')).paddingLeft) || 22;
  const wr = $('.wrap').getBoundingClientRect(), br = book.getBoundingClientRect();
  const off = Math.min(34, pad / 2);
  const xl = Math.max(8, wr.left - br.left + pad - off), xr = Math.min(W - 8, wr.right - br.left - pad + off);
  const pm = hpMain.getBoundingClientRect();
  const sx = pm.right - br.left, sy = pm.top - br.top + pm.height * 0.7;
  const segs = [];
  let side = 'r', px = xr, py = sy;
  const add = (pts, cls) => segs.push({ pts, cls });
  add([[sx, sy], [xr, sy]], '');
  cuts.forEach((cut, i) => {
    const top = cut.offsetTop, h = cut.offsetHeight, mid = top + h / 2;
    const slash = cut.classList.contains('cut-slash');
    const nx = side === 'r' ? xl : xr;
    cut.classList.toggle('from-l', side === 'l');
    add([[px, py], [px, slash ? top : mid]], pages[i].classList.contains('page-ink') ? 'on-ink' : '');
    if (slash) add([[px, top], [px, mid], [nx, mid], [nx, top + h]], 'on-cut'); else add([[px, mid], [nx, mid]], '');
    segs[segs.length - 1].cut = cut;
    side = side === 'r' ? 'l' : 'r'; px = nx; py = slash ? top + h : mid;
  });
  add([[px, py], [px, H]], pages[pages.length - 1].classList.contains('page-ink') ? 'on-ink' : '');
  // paden (her)gebruiken
  const old = $$('path.seg', svg);
  let total = 0;
  segs.forEach((s, i) => {
    const el = old[i] || svg.insertBefore(document.createElementNS('http://www.w3.org/2000/svg', 'path'), pulse);
    el.setAttribute('class', 'seg ' + s.cls);
    el.setAttribute('d', 'M' + s.pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L'));
    s.el = el; s.start = total; s.len = 0;
    for (let k = 1; k < s.pts.length; k++) s.len += Math.abs(s.pts[k][0] - s.pts[k - 1][0]) + Math.abs(s.pts[k][1] - s.pts[k - 1][1]);
    total += s.len;
  });
  old.slice(segs.length).forEach((el) => el.remove());
  pulse.setAttribute('d', 'M' + segs.flatMap((s) => s.pts).map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L'));
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  line = { segs, total, top: br.top + scrollY };
  svg.classList.add('is-on');
}

/** Lengte van de lijn tot hoogte y (de horizontale stukken tellen mee zodra y ze passeert). */
function lengthAt(y) {
  let L = 0;
  for (const s of line.segs) {
    for (let k = 1; k < s.pts.length; k++) {
      const [x1, y1] = s.pts[k - 1], [x2, y2] = s.pts[k];
      if (y2 === y1) { if (y < y1) return L; L += Math.abs(x2 - x1); } else { if (y < y2) return L + Math.max(0, y - y1); L += y2 - y1; }
    }
  }
  return L;
}
function pointAt(L) {
  for (const s of line.segs) {
    if (L > s.start + s.len) continue;
    let d = L - s.start;
    for (let k = 1; k < s.pts.length; k++) {
      const [x1, y1] = s.pts[k - 1], [x2, y2] = s.pts[k], l = Math.abs(x2 - x1) + Math.abs(y2 - y1);
      if (d <= l || k === s.pts.length - 1) { const f = l ? clamp(d / l) : 0; return [x1 + (x2 - x1) * f, y1 + (y2 - y1) * f]; }
      d -= l;
    }
  }
  const last = line.segs[line.segs.length - 1].pts; return last[last.length - 1];
}
function paintLine() {
  for (const s of line.segs) {
    const vis = clamp(drawn - s.start, 0, s.len);
    s.el.style.visibility = vis > 0.5 ? 'visible' : 'hidden';
    s.el.style.strokeDasharray = `${vis.toFixed(1)} ${(s.len + 20).toFixed(1)}`;
    if (s.cut && drawn >= s.start + 2) s.cut.classList.add('is-cut');
  }
  const [x, y] = pointAt(drawn);
  nib.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(45)`);
}
function stepLine() {
  lineRaf = 0;
  drawn += (target - drawn) * 0.16;
  if (Math.abs(target - drawn) < 0.6) drawn = target;
  paintLine();
  if (drawn !== target) lineRaf = requestAnimationFrame(stepLine);
}
function wantLine() {
  if (!line) return;
  if (still()) { drawn = target = line.total; paintLine(); return; }
  target = armed ? lengthAt(scrollY + innerHeight * 0.62 - line.top) : 0;
  if (!lineRaf && target !== drawn) lineRaf = requestAnimationFrame(stepLine);
}
/** Een rode puls loopt van Omars paneel naar de punt van de lijn: de lijn reageert op een stoot of trap. */
function linePulse() {
  if (!line || still() || state.calm || drawn < 20 || !pulse.animate) return;
  const from = Math.max(0, drawn - 1100), d = drawn - from, n = 46;
  pulse.style.strokeDasharray = `${n} ${line.total + 200}`;
  pulse.animate([{ strokeDashoffset: n - from, opacity: 1 }, { strokeDashoffset: -drawn, opacity: 1, offset: 0.85 }, { strokeDashoffset: -drawn, opacity: 0 }], { duration: 260 + d * 0.5, easing: 'cubic-bezier(.3,0,.2,1)' });
  nib.animate([{ scale: '1' }, { scale: '2.4', offset: 0.75 }, { scale: '1' }], { duration: 520 + d * 0.5, easing: 'ease-out' });
}

function measure() {
  buildLine();
  pageTops = pages.map((p) => p.offsetTop + book.offsetTop);
  for (const m of movers) { m.top = docTop(m.el); m.h = m.el.offsetHeight; }
  onScroll();
}

let scrollRaf = 0;
function onScroll() { if (!scrollRaf) scrollRaf = requestAnimationFrame(applyScroll); }
function applyScroll() {
  scrollRaf = 0;
  const y = scrollY, vh = innerHeight, max = Math.max(1, root.scrollHeight - vh);
  progEl.style.setProperty('--p', clamp(y / max).toFixed(4));
  let i = 0;
  for (let k = 0; k < pageTops.length; k++) if (pageTops[k] <= y + vh * 0.42) i = k;
  if (i !== curPage) {
    curPage = i;
    progNo.textContent = String(i + 1).padStart(2, '0');
    progName.textContent = pages[i].dataset.page || '';
    const id = '#' + pages[i].id;
    navLinks.forEach((a) => { if (a.getAttribute('href') === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  if (!still()) {
    for (const m of movers) {
      if (m.top > y + vh + 200 || m.top + m.h < y - 200) continue;
      const u = clamp((y + vh * 0.96 - m.top) / (vh * 0.46)), t = 1 - Math.pow(1 - u, 3);
      if (Math.abs(t - m.t) > 0.002) { m.t = t; m.el.style.setProperty('--t', t.toFixed(3)); }
    }
  }
  wantLine();
}
addEventListener('scroll', onScroll, { passive: true });
let rt = 0;
new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(measure, 90); }).observe(book);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
if (!still()) root.classList.add('armed');
measure();
onReducedMotionChange(() => { root.classList.toggle('armed', !still()); movers.forEach((m) => { m.t = -1; m.el.style.removeProperty('--t'); }); onScroll(); });

/* ---------- screentone voor de stills ---------- */
const toneIO = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (!e.isIntersecting) return;
  toneIO.unobserve(e.target);
  const img = e.target;
  const go = () => {
    try {
      const cv = tone(img, { key: img.dataset.tone, period: img.naturalWidth > 500 ? 6.5 : 4.6 });
      cv.toBlob((blob) => { if (!blob) return; img.src = URL.createObjectURL(blob); img.classList.add('is-toned'); }, 'image/png');
    } catch (err) { /* de CSS-versie (grijs, hoog contrast) blijft staan */ }
  };
  if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
}), { rootMargin: '700px 0px' });
$$('img[data-tone]').forEach((img) => toneIO.observe(img));

/* ---------- Omar ---------- */
const LABEL = { idle: 'Basishouding', welcome: 'Welkom!', jab: 'Jab', teep: 'Teep', middlekick: 'Middle kick', highkick: 'High kick', uppercut: 'Uppercut' };
const COMBOS = [
  { name: 'Jab, jab', steps: ['jab', 'jab'] },
  { name: 'Jab, teep', steps: ['jab', { anim: 'teep', holdMs: 120 }] },
  { name: 'Jab, middle kick', steps: ['jab', 'middlekick'] },
  { name: 'Jab, jab, high kick', steps: ['jab', 'jab', { anim: 'highkick', holdMs: 160 }] },
];
const CALM = {
  palette: PRESET_MANGA.palette,
  '*strike': { impact: [{ fx: 'speedLines', mode: 'parallel', angle: 'dir', color: 'ink', count: 8, band: 90, duration: 200, alpha: 0.8 }] },
};
const PANEL = {
  palette: PRESET_MANGA.palette,
  '*strike': { impact: [
    { fx: 'hitStop', duration: 60 },
    { fx: 'speedLines', mode: 'radial', color: 'ink', count: 22, width: 1.2, duration: 260, alpha: 1 },
    { fx: 'halftone', mode: 'burst', color: 'accent', radius: 70, size: 7, duration: 360 },
  ] },
};
const nowEl = $('#now'), moveBtns = $$('[data-move-btn]'), btnPause = $('#btn-pause'), btnCalm = $('#btn-calm'), btnIntro = $('#btn-intro'), heroCta = $('#hero-cta');
const wantIntro = introWanted();
let hero = null, heroOut = false, panels = [], blueprint = null;

function breakOut() {
  if (heroOut) return; heroOut = true;
  heroArt.classList.remove('is-in'); heroArt.classList.add('is-out');
  if (hero) hero.actor.set({ filter: 'none' });
}
function applyState() {
  btnPause.setAttribute('aria-pressed', String(state.paused));
  btnCalm.setAttribute('aria-pressed', String(state.calm));
  if (hero) {
    hero.effects.bind(hero.actor, state.calm ? CALM : PRESET_MANGA);
    hero.effects.intensity = state.calm ? 0.5 : 1;
    if (state.paused) { hero.director.stop(); hero.actor.pause(); nowEl.textContent = 'Pauze'; moveBtns.forEach((b) => b.classList.remove('is-now')); } else if (hero.started) { hero.actor.resume(); hero.director.start(); }
  }
  panels.forEach((p) => p.sync());
}

const spritesReady = loadSprites(new URL('../../shared/anime/sprites/', import.meta.url));
const heroReady = spritesReady.then((sprites) => {
  const canvas = $('#omar-cv'), stage = $('#stage');
  const inPanel = !still() && !state.paused;                 // anders staat hij er meteen vóór, in kleur
  if (inPanel) heroArt.classList.add('is-in'); else { heroOut = true; heroArt.classList.add('is-out'); }
  const actor = new Actor(canvas, sprites, { anchor: { x: 0.4, y: 0.914 }, filter: inPanel ? 'ink' : 'none' });
  const effects = new Effects(stage, { actor, shakeTarget: hpMain, palette: PRESET_MANGA.palette });
  const director = new Director(actor, { combos: COMBOS, idleMs: [1300, 2400], gestureEvery: 2, startDelayMs: 500 });
  actor.pose('idle', 0);
  heroArt.classList.add('has-actor');
  actor.on('start', (e) => {
    nowEl.textContent = LABEL[e.anim] || e.anim;
    moveBtns.forEach((b) => b.classList.toggle('is-now', b.dataset.moveBtn === e.anim));
  });
  const heroSfx = $('.sfx', hpMain);
  actor.on('impact', () => {
    breakOut(); linePulse();
    if (!state.calm && heroSfx.animate) heroSfx.animate([{ scale: '1.5', opacity: 0.5 }, { scale: '.94', opacity: 1, offset: 0.45 }, { scale: '1' }], { duration: 340, easing: 'ease-out' });
  });
  hero = { actor, effects, director, started: false };
  applyState();
  return hero;
}).catch((err) => { console.warn('[manga] sprites niet geladen', err); return null; });

/** Start de omslag: zonder intro met de eerste combinatie, na de intro met het uitnodigende gebaar. */
async function startHero(afterIntro) {
  const h = await heroReady;
  armed = true; wantLine();
  if (!h || h.started) return;
  h.started = true;
  if (still()) { breakOut(); return; }
  if (afterIntro) {
    heroCta.animate([{ transform: 'scale(.55) rotate(-5deg)', opacity: 0 }, { transform: 'scale(1.1) rotate(1.5deg)', opacity: 1, offset: 0.55 }, { transform: 'scale(.97)', offset: 0.78 }, { transform: 'none' }], { duration: 620, delay: 380, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    if (!state.paused) { await sleep(220); breakOut(); linePulse(); await h.actor.play('welcome'); }
  }
  if (!state.paused) h.director.start(); else breakOut();
}

moveBtns.forEach((b) => b.addEventListener('click', async () => {
  const h = await heroReady; if (!h) return;
  breakOut();
  h.actor.resume();
  await h.director.playNow([b.dataset.moveBtn]);
  if (state.paused && !h.director.running) { h.actor.pose('idle', 0); h.actor.pause(); nowEl.textContent = 'Pauze'; moveBtns.forEach((x) => x.classList.remove('is-now')); }
}));
btnPause.addEventListener('click', () => { state.paused = !state.paused; store.set('obgym-manga-pause', state.paused ? '1' : '0'); if (hero && !state.paused) hero.started = true; applyState(); });
btnCalm.addEventListener('click', () => { state.calm = !state.calm; store.set('obgym-manga-calm', state.calm ? '1' : '0'); applyState(); });

/* ---------- intro ---------- */
const h1 = $('h1');
function intro(mode) {
  if (hero && mode === 'replay') {                             // terug in het paneel, klaar voor een nieuwe uitbraak
    hero.director.stop(); hero.started = false; armed = false; drawn = 0; target = 0;
    if (!still()) { heroOut = false; heroArt.classList.remove('is-out'); heroArt.classList.add('is-in'); hero.actor.set({ filter: 'ink' }); hero.actor.pose('idle', 0); }
    if (line) paintLine();
    scrollTo({ top: 0, behavior: 'instant' });
  }
  let started = false;
  const go = (ok) => { if (!started) { started = true; startHero(ok); } };
  return runIntro({ mode, focusAfter: mode === 'replay' ? btnIntro : h1, onReveal: go, onDone: () => go(false) });
}
btnIntro.addEventListener('click', () => intro('replay'));
if (wantIntro) intro('auto'); else startHero(false);

/* ---------- sprites in de panelen ---------- */
spritesReady.then((sprites) => {
  const toned = tonedSprites(sprites);
  const io = new IntersectionObserver((entries) => entries.forEach((e) => { const p = e.target._panel; if (p) { p.visible = e.isIntersecting; p.sync(); } }), { threshold: 0.55 });
  const lazy = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    lazy.unobserve(e.target);
    const canvas = e.target, fig = canvas.closest('.sp'), name = canvas.dataset.actor;
    const def = sprites.manifest.animations[name];
    const rest = def.impact ?? 3;
    const actor = new Actor(canvas, toned, { align: 'anchor', breathing: false, blendMs: 0, scale: 1 });
    const fit = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
      const s = Math.min((h * 0.86) / def.h, (w * 0.94) / def.w) * (parseFloat(canvas.dataset.zoom) || 1);
      actor.set({ scale: s, anchor: { x: 0.5 + ((def.ax - def.w / 2) * s) / w, y: 0.938 } });
    };
    new ResizeObserver(fit).observe(canvas); fit();
    actor.pose(name, rest);
    const fx = def.kind === 'strike' ? new Effects(fig, { actor, intensity: 0.8, shakeTarget: canvas, palette: PRESET_MANGA.palette }) : null;
    if (fx) fx.bind(actor, PANEL);
    const sfxEl = $('.sfx', fig);
    actor.on('impact', () => { if (sfxEl && !state.calm) sfxEl.animate([{ scale: '1.7', opacity: 0.4 }, { scale: '.92', opacity: 1, offset: 0.5 }, { scale: '1' }], { duration: 320, easing: 'ease-out' }); });
    let run = 0;
    const p = canvas._panel = {
      visible: false,
      async sync() {
        const on = this.visible && !state.paused && !still();
        if (fx) fx.enabled = !state.calm;
        if (!on) { run++; return; }
        if (this.running) return;
        const my = ++run; this.running = true;
        while (my === run) {
          await actor.play(name);
          if (my !== run) break;
          actor.pose(name, rest);
          await sleep(2200 + Math.random() * 1600);
        }
        this.running = false;
        if (my !== run && this.visible && !state.paused && !still()) this.sync();
      },
    };
    panels.push(p);
    io.observe(canvas);
  }), { rootMargin: '500px 0px' });
  $$('canvas[data-actor]').forEach((c) => lazy.observe(c));
}).catch(() => {});

/* ---------- techniekpagina: het gedeelde Animated Fight Blueprint-onderdeel ---------- */
const bpMount = $('#bp-mount');
if (bpMount) {
  const bpIO = new IntersectionObserver(async (entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    bpIO.disconnect();
    try {
      const [{ FightBlueprint, TECHNIQUE_ORDER }, sprites] = await Promise.all([import('../../shared/anime/blueprint.js'), spritesReady]);
      bpMount.replaceChildren();
      blueprint = new FightBlueprint(bpMount, {
        sprites: tonedSprites(sprites), filter: 'none',
        technique: 'jab', techniques: TECHNIQUE_ORDER, modes: ['anime', 'photo'], headingLevel: 3,
        effects: { preset: state.calm ? CALM : PANEL, intensity: 0.8 },
      });
      blueprint.on('play', () => linePulse());
    } catch (err) { console.warn('[manga] techniekpagina niet geladen', err); }
  }, { rootMargin: '900px 0px' });
  bpIO.observe(bpMount);
}
