/* OB Gym — Cinematic Anime
   1. De lichtstraal: één doorlopende lijn (naar Design 07) die door het scrollen getekend wordt,
      langs elk scènenummer loopt, bij elke snede oversteekt en een puls doorgeeft als Omar raakt.
   2. De filmtijdlijn bovenaan (naar Design 09): voortgang met een streepje per scène.
   3. Omar: automatische combinaties met effecten op de raakframes, pauze en "rustiger".
   4. Kleine rollen verderop: de blauwdruk, een middle kick, het welkomstgebaar, de ringtouwen (naar Design 11).
   Alles is progressieve verbetering: zonder JavaScript is de hele pagina leesbaar. */
import { loadSprites, Actor, Director, prefersReducedMotion, onReducedMotionChange } from '../../shared/anime/engine.js';
import { Effects, PRESET_CINEMATIC } from '../../shared/anime/effects.js';

const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const store = {
  get: k => { try { return sessionStorage.getItem('ob-cine-' + k) === '1'; } catch { return false; } },
  set: (k, v) => { try { sessionStorage.setItem('ob-cine-' + k, v ? '1' : '0'); } catch { /* geen opslag: prima */ } },
};
const state = { paused: store.get('paused'), calm: store.get('calm') };
let reduce = prefersReducedMotion();
root.classList.toggle('is-paused', state.paused);

/* ───────── mobiel menu ───────── */
const menuBtn = $('.menu-btn'), menu = $('#menu');
const setMenu = open => { menu.classList.toggle('is-open', open); menuBtn.setAttribute('aria-expanded', String(open)); };
menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') { setMenu(false); menuBtn.focus(); } });

/* ───────── titelkaarten en opkomende blokken ───────── */
$$('.shots, .quotes, .takes, .facts, .contact-grid, .credits-list').forEach(group => [...group.children].forEach((el, i) => { el.dataset.rise = ''; el.style.setProperty('--i', i % 3); }));
$$('.poster, .portrait, .mini, .form, .week, .tbl-wrap, .prices, .values').forEach(el => { el.dataset.rise = ''; });
const seen = $$('.head, [data-rise]');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
  seen.forEach(el => io.observe(el));
} else seen.forEach(el => el.classList.add('in'));

/* ───────── de lichtstraal ───────── */
const main = $('main'), beam = $('.beam'), hero = $('.hero');
const bTrack = $('.beam-track'), bGlow = $('.beam-glow'), bLine = $('.beam-line'), bPulse = $('.beam-pulse'), bNodes = $('.beam-nodes'), bHead = $('.beam-head');
const scenes = $$('main [data-scene]');
const cuts = $$('main .cut');
const NS = 'http://www.w3.org/2000/svg';
let geo = null, drawn = 0, target = 0, beamRaf = 0, armed = false, sweeping = null, nowNode = -1;

function buildBeam() {
  const mr = main.getBoundingClientRect();
  const W = mr.width, H = mr.height;
  if (!W || !H) return;
  const wide = W >= 1100;
  const wrap = $('.sec .wrap'), wr = wrap.getBoundingClientRect(), cs = getComputedStyle(wrap);
  const xL = wr.left - mr.left + parseFloat(cs.paddingLeft) / 2;
  const xR = wr.right - mr.left - parseFloat(cs.paddingRight) / 2;
  const mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2 - mr.left, r.top + r.height / 2 - mr.top]; };
  const n = v => Math.round(v * 10) / 10;

  const [x0, y0] = mid($('[data-target]'));
  const hb = hero.getBoundingClientRect().bottom - mr.top;
  const yA = Math.min(hb - 30, y0 + Math.max(110, (hb - y0) * 0.55));
  // verlaat het raakpunt in de richting van de stoot en buigt dan af naar de rail
  let d = `M${n(x0)} ${n(y0)}C${n(x0 + (xR - x0) * 0.72)} ${n(y0)} ${n(xR)} ${n(y0 + (yA - y0) * 0.3)} ${n(xR)} ${n(yA)}`;
  let side = 'R';
  const cutGeo = cuts.map(el => {
    const r = el.getBoundingClientRect(), top = r.top - mr.top, h = r.height, bot = top + h;
    const from = side === 'R' ? xR : xL;
    if (wide) {
      const to = side === 'R' ? xL : xR;
      // de snede: de straal zwaait in één beweging naar de andere kant, als de baan van een trap
      d += `L${n(from)} ${n(top)}C${n(from)} ${n(top + h * 0.55)} ${n(to)} ${n(top + h * 0.45)} ${n(to)} ${n(bot)}`;
      side = side === 'R' ? 'L' : 'R';
    } else {
      const bulge = Math.min(56, W * 0.13);
      d += `L${n(from)} ${n(top)}C${n(from - bulge)} ${n(top + h * 0.2)} ${n(from - bulge)} ${n(top + h * 0.8)} ${n(from)} ${n(bot)}`;
    }
    return { el, top, bot, left: r.left - mr.left, sideAfter: side };
  });
  const fin = $('.fin');
  const yEnd = fin ? mid(fin)[1] : H - 40;
  const xEnd = side === 'R' ? xR : xL;
  d += `L${n(xEnd)} ${n(yEnd)}`;

  if (geo && geo.d === d && geo.H === H) { geo.top = mr.top + scrollY; return; }   // niets veranderd: niet opnieuw meten
  beam.setAttribute('viewBox', `0 0 ${n(W)} ${n(H)}`);
  [bTrack, bGlow, bLine, bPulse].forEach(p => p.setAttribute('d', d));
  beam.classList.add('is-built');
  const total = bLine.getTotalLength();

  // tabel lengte → hoogte, zodat de straal precies zo ver getekend is als je gescrold hebt
  const count = Math.max(40, Math.ceil(total / 56));
  const Ls = new Float32Array(count + 1), Ys = new Float32Array(count + 1);
  let ymax = -1e9;
  for (let i = 0; i <= count; i++) {
    const l = total * i / count;
    ymax = Math.max(ymax, bLine.getPointAtLength(l).y);
    Ls[i] = l; Ys[i] = ymax;
  }
  const lenAtY = y => {
    if (y <= Ys[0]) return 0;
    if (y >= Ys[count]) return total;
    let a = 0, b = count;
    while (b - a > 1) { const m = (a + b) >> 1; if (Ys[m] <= y) a = m; else b = m; }
    const span = Ys[b] - Ys[a];
    return Ls[a] + (span > 0 ? (y - Ys[a]) / span : 0) * (Ls[b] - Ls[a]);
  };

  // knopen: één per scène, op de hoogte van het scènelabel, met een streepje naar de inhoud
  bNodes.textContent = '';
  const tick = wide ? Math.max(10, parseFloat(cs.paddingLeft) / 2 - 8) : 9;
  const nodes = scenes.filter(s => s !== hero).map(sec => {
    const slate = $('.slate', sec);
    const y = slate ? mid(slate)[1] : sec.getBoundingClientRect().top - mr.top + 80;
    let s = 'R';
    for (const c of cutGeo) if (c.bot <= y) s = c.sideAfter;
    const x = s === 'R' ? xR : xL;
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'node'); g.setAttribute('transform', `translate(${n(x)} ${n(y)})`);
    const ln = document.createElementNS(NS, 'line'); ln.setAttribute('x2', s === 'R' ? -tick : tick);
    const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', 4.5);
    const t = document.createElementNS(NS, 'text'); t.setAttribute('y', 21); t.textContent = sec.dataset.scene;
    g.append(ln, c, t); bNodes.append(g);
    return { g, sec, len: lenAtY(y) };
  });

  geo = { d, H, total, lenAtY, nodes, cuts: cutGeo, top: mr.top + scrollY, heroBottom: hb };
  nowNode = -2; sweeping = null;
  paintBeam(true);
}

function wantBeam() {
  if (!geo) return 0;
  if (reduce) return geo.total;
  if (!armed) return 0;
  if (scrollY + innerHeight >= root.scrollHeight - 4) return geo.total;
  return geo.lenAtY(scrollY + innerHeight * 0.62 - geo.top);
}
function applyBeam() {
  const dash = `${drawn.toFixed(1)} ${(geo.total + 20).toFixed(0)}`;
  bLine.style.strokeDasharray = dash; bGlow.style.strokeDasharray = dash;
  const p = bLine.getPointAtLength(drawn);
  bHead.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
  bHead.style.opacity = drawn > 2 && !reduce ? 1 : 0;
  let now = -1;
  geo.nodes.forEach((nd, i) => { if (nd.len <= drawn + 1) now = i; });
  if (now !== nowNode) {
    nowNode = now;
    geo.nodes.forEach((nd, i) => {
      nd.g.classList.toggle('on', i <= now);
      nd.g.classList.toggle('now', i === now && !reduce);
      nd.sec.classList.toggle('lit', i <= now);
    });
  }
  // steekt de kop een snede over, dan valt daar het licht
  const cut = reduce ? null : geo.cuts.find(c => p.y > c.top + 1 && p.y < c.bot - 1) || null;
  if (cut) cut.el.style.setProperty('--hx', (p.x - cut.left).toFixed(0) + 'px');
  if (cut !== sweeping) {
    if (sweeping) sweeping.el.classList.remove('sweeping');
    if (cut) cut.el.classList.add('sweeping');
    sweeping = cut;
  }
}
function paintBeam(force) {
  if (!geo) return;
  target = wantBeam();
  if (reduce || force && drawn > geo.total) drawn = Math.min(target, geo.total);
  if (reduce) drawn = target;
  applyBeam();
  if (!beamRaf && Math.abs(target - drawn) > 0.5) beamRaf = requestAnimationFrame(stepBeam);
}
function stepBeam() {
  beamRaf = 0;
  if (!geo) return;
  const diff = target - drawn;
  drawn += diff * 0.17;
  if (Math.abs(target - drawn) < 0.6) drawn = target;
  applyBeam();
  if (drawn !== target) beamRaf = requestAnimationFrame(stepBeam);
}

/* een treffer van Omar stuurt een rode puls de lijn op */
let pulseRaf = 0;
function beamPulse(strength = 0.7, tail = false) {
  if (!geo || reduce || state.paused) return;
  // in de hero vertrekt de puls bij het raakpunt; verderop loopt hij over het laatste stuk naar de kop van de straal
  if (!tail && scrollY > geo.top + geo.heroBottom) return;
  const from = tail ? Math.max(0, drawn - 760) : 0;
  const dist = tail ? drawn - from : Math.min(drawn, 1700);
  if (dist < 60) return;
  const len = 46 + 70 * strength, dur = 520 + 260 * strength, t0 = performance.now();
  cancelAnimationFrame(pulseRaf);
  bPulse.style.strokeDasharray = `${len} ${geo.total + 400}`;
  const tick = now => {
    const t = clamp((now - t0) / dur), e = 1 - Math.pow(1 - t, 2.2);
    bPulse.style.strokeDashoffset = (len - from - (dist + len) * e).toFixed(1);
    bPulse.style.opacity = (clamp(strength + 0.25) * (tail ? Math.sin(Math.PI * t) : 1 - t * t * t)).toFixed(3);
    if (t < 1) pulseRaf = requestAnimationFrame(tick); else bPulse.style.opacity = 0;
  };
  pulseRaf = requestAnimationFrame(tick);
}

/* ───────── de filmtijdlijn ───────── */
const tlFill = $('.tl-fill'), tlTicks = $('.tl-ticks'), tlN = $('[data-tl-n]'), tlName = $('[data-tl-name]');
const navLinks = $$('.nav a');
let tl = null, tlScene = -1;
function buildTimeline() {
  const max = Math.max(1, root.scrollHeight - innerHeight);
  const tops = scenes.map(s => s.getBoundingClientRect().top + scrollY);
  tlTicks.textContent = '';
  const ticks = tops.map(t => { const i = document.createElement('i'); i.style.left = (clamp((t - tops[0]) / max) * 100).toFixed(2) + '%'; tlTicks.append(i); return i; });
  tl = { max, tops, ticks, first: tops[0] };
  tlScene = -1;
  paintTimeline();
}
function paintTimeline() {
  if (!tl) return;
  tlFill.style.setProperty('--p', clamp((scrollY - 0) / tl.max).toFixed(4));
  const y = scrollY + innerHeight * 0.45;
  let i = 0;
  tl.tops.forEach((t, k) => { if (y >= t) i = k; });
  if (scrollY + innerHeight >= root.scrollHeight - 4) i = scenes.length - 1;
  if (i === tlScene) return;
  tlScene = i;
  tl.ticks.forEach((el, k) => { el.classList.toggle('on', k < i); el.classList.toggle('now', k === i); });
  tlN.textContent = scenes[i].dataset.scene; tlName.textContent = scenes[i].dataset.name;
  const id = '#' + scenes[i].id;
  navLinks.forEach(a => { if (a.getAttribute('href') === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
}

/* ───────── de ringtouwen (naar Design 11): ze veren mee met het scrollen en wijken voor wie instapt ───────── */
const ropes = $('[data-ropes]');
const rope = ropes ? { paths: $$('path', ropes), base: [14, 38, 62, 86], pos: [0, 0, 0, 0], vel: [0, 0, 0, 0], open: 0, on: false, raf: 0, lastY: scrollY } : null;
function drawRopes() {
  rope.paths.forEach((p, i) => {
    const part = (i === 1 ? -1 : i === 2 ? 1 : 0) * rope.open * 9;
    const y = rope.base[i] + part, sag = 5 + rope.pos[i];
    p.setAttribute('d', `M0 ${y.toFixed(2)}Q50 ${(y + sag * 2).toFixed(2)} 100 ${y.toFixed(2)}`);
  });
}
function stepRopes() {
  rope.raf = 0;
  let energy = 0;
  for (let i = 0; i < 4; i++) {
    const k = 0.085 + i * 0.012;
    rope.vel[i] = (rope.vel[i] - rope.pos[i] * k) * 0.9;
    rope.pos[i] += rope.vel[i];
    energy += Math.abs(rope.vel[i]) + Math.abs(rope.pos[i]);
  }
  drawRopes();
  if (energy > 0.05 && rope.on && !state.paused) rope.raf = requestAnimationFrame(stepRopes);
}
function scrollRopes() {
  if (!rope) return;
  const dy = scrollY - rope.lastY; rope.lastY = scrollY;
  if (!rope.on) return;
  const r = ropes.getBoundingClientRect();
  rope.open = reduce ? 1 : clamp((innerHeight * 0.92 - r.top) / (innerHeight * 0.55));
  if (reduce || state.paused) { rope.pos.fill(0); drawRopes(); return; }
  for (let i = 0; i < 4; i++) rope.vel[i] = clamp(rope.vel[i] + dy * (0.035 + i * 0.008), -9, 9);
  if (!rope.raf) rope.raf = requestAnimationFrame(stepRopes);
}
if (rope) {
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { rope.on = es[0].isIntersecting; if (rope.on) scrollRopes(); }, { rootMargin: '20% 0px' }).observe(ropes);
  else rope.on = true;
  rope.open = reduce ? 1 : 0; drawRopes();
}

/* ───────── diepte verderop: het personage schuift iets ten opzichte van zijn licht ───────── */
const drifts = $$('[data-drift]').map(el => ({ el, k: parseFloat(el.dataset.drift) || 0.06, on: false }));
function paintDrift() {
  if (reduce) return;
  for (const d of drifts) {
    if (!d.on) continue;
    const r = d.el.parentElement.getBoundingClientRect();
    d.el.style.translate = `0 ${((r.top + r.height / 2 - innerHeight / 2) * -d.k).toFixed(1)}px`;
  }
}
if ('IntersectionObserver' in window && drifts.length) {
  const dio = new IntersectionObserver(es => es.forEach(e => { const d = drifts.find(x => x.el.parentElement === e.target); if (d) { d.on = e.isIntersecting; if (d.on) paintDrift(); } }), { rootMargin: '10% 0px' });
  drifts.forEach(d => dio.observe(d.el.parentElement));
}

/* ───────── scroll en formaat ───────── */
let ticking = false;
addEventListener('scroll', () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { ticking = false; paintBeam(false); paintTimeline(); scrollRopes(); paintDrift(); });
}, { passive: true });
let rebuildT = 0;
const rebuild = () => { clearTimeout(rebuildT); rebuildT = setTimeout(() => { buildBeam(); buildTimeline(); }, 90); };
buildBeam(); buildTimeline();
if ('ResizeObserver' in window) new ResizeObserver(rebuild).observe(main);
addEventListener('resize', rebuild);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(rebuild);
// eerst de titel, dan loopt de straal de pagina op
setTimeout(() => { armed = true; paintBeam(false); }, reduce ? 0 : 900);

/* ───────── Omar ───────── */
const LABEL = { idle: 'Omar staat klaar', welcome: 'Welkomstgebaar', jab: 'Jab', uppercut: 'Uppercut', teep: 'Teep', middlekick: 'Middle kick', highkick: 'High kick' };
const COMBOS = [
  { name: 'Jab, jab, high kick', steps: ['jab', 'jab', 'highkick'] },
  { name: 'Teep, jab', steps: ['teep', 'jab'] },
  { name: 'Jab, middle kick', steps: ['jab', 'middlekick'] },
  { name: 'Jab, teep, high kick', steps: ['jab', 'teep', 'highkick'] },
];
const PALETTE = { primary: '#e11d2e', secondary: '#5c94ff', accent: '#ff5d68', light: '#eaf1ff', dark: '#050a15', ink: '#050a15', paper: '#ffffff' };
// Vol: de gedeelde cinematic-preset, met een kleinere flits en minder schudden op de high kick.
const FX_FULL = {
  ...PRESET_CINEMATIC, palette: PALETTE,
  highkick: {
    impact: [
      { fx: 'hitStop', duration: 90 },
      { fx: 'slowMotion', scale: 0.3, duration: 560, delay: 90 },
      { fx: 'speedLines', mode: 'radial', color: 'light', count: 30, duration: 400, alpha: 0.7 },
      { fx: 'shockwave', color: 'light', radius: 150, rings: 3, width: 6, duration: 560 },
      { fx: 'impactFlash', color: 'light', alpha: 0.3, radius: 130, duration: 130 },
      { fx: 'lighting', color: 'primary', radius: 300, alpha: 0.6, duration: 640 },
      { fx: 'cameraShake', amplitude: 8, duration: 320 },
    ],
    'frame:6': [{ fx: 'dust', at: 'anchor', dx: 50, color: 'light', alpha: 0.35, count: 8 }],
  },
};
// Rustiger: alleen een dunne ring en een paar lijnen; geen flits, schudden, hit-stop of slow motion.
const FX_CALM = {
  palette: PALETTE,
  '*strike': { impact: [
    { fx: 'shockwave', color: 'light', radius: 64, rings: 1, width: 2, duration: 340 },
    { fx: 'speedLines', mode: 'parallel', angle: 'dir', color: 'light', count: 6, duration: 180, alpha: 0.4, band: 80 },
  ] },
};
// In de blauwdruk mag niets de aantekeningen overstemmen.
const FX_BLUEPRINT = {
  palette: PALETTE,
  '*strike': { impact: [
    { fx: 'shockwave', color: 'light', radius: 80, rings: 2, width: 3, duration: 420 },
    { fx: 'speedLines', mode: 'parallel', angle: 'dir', color: 'light', count: 10, duration: 220, alpha: 0.5, band: 110 },
    { fx: 'lighting', color: 'primary', radius: 200, alpha: 0.45, duration: 420 },
  ] },
};

const stage = $('#stage'), stageIn = $('[data-stage]'), targetEl = $('[data-target]');
const nowEl = $('[data-now]'), btnPause = $('[data-pause]'), btnCalm = $('[data-calm]'), btnPlay = $('[data-play]');
const minis = [];
let actor = null, fx = null, director = null, ambient = [];

function setNow(steps, at = -1) {
  nowEl.textContent = '';
  steps.forEach((s, i) => { const b = document.createElement('b'); b.textContent = LABEL[s] || s; if (i === at) b.className = 'on'; nowEl.append(b); });
}
function placeTarget() {
  if (!actor) return;
  const p = actor.pointFor('jab', 'hit'), s = actor.scale;
  const x = Math.min(stage.clientWidth - 22, p.x + 62 * s), y = p.y + 4 * s;
  targetEl.style.left = x.toFixed(1) + 'px'; targetEl.style.top = y.toFixed(1) + 'px';
  rebuild();
}
function startAmbient() {
  ambient.forEach(h => h && h.stop && h.stop());
  ambient = [
    fx.particles({ count: stage.clientWidth < 480 ? 26 : 44, colors: ['#dce8ff', '#8fb4ff', '#ff7d86'], size: [0.6, 2.1], speed: 8, alpha: 0.5, twinkle: 0.7 }),
    fx.lighting({ mode: 'rim', color: '#ff5d68', angle: 200, width: 3.5, alpha: 0.7 }),
    stage.clientWidth < 480 ? null : fx.lighting({ mode: 'rim', color: '#bcd4ff', angle: -25, width: 2, alpha: 0.45 }),
  ];
}
function applyCalm() {
  btnCalm.setAttribute('aria-pressed', String(state.calm));
  root.classList.toggle('is-calm', state.calm);
  if (!fx) return;
  fx.intensity = state.calm ? 0.6 : 1;
  fx.bind(actor, state.calm ? FX_CALM : FX_FULL);
}
function applyPause() {
  btnPause.setAttribute('aria-pressed', String(state.paused));
  btnPause.textContent = state.paused ? 'Verder' : 'Pauze';
  root.classList.toggle('is-paused', state.paused);
  if (!actor) return;
  if (state.paused) { director.stop(); actor.pause(); minis.forEach(m => m.actor.pause()); }
  else { actor.resume(); minis.forEach(m => { m.actor.resume(); m.kick(); }); if (!reduce) director.start(); }
}
btnPause.addEventListener('click', () => { state.paused = !state.paused; store.set('paused', state.paused); applyPause(); });
btnCalm.addEventListener('click', () => { state.calm = !state.calm; store.set('calm', state.calm); applyCalm(); });
btnPlay.addEventListener('click', () => {
  if (!director) return;
  if (state.paused) { state.paused = false; store.set('paused', false); applyPause(); }
  director.playNow(COMBOS[0]);
});
btnPause.setAttribute('aria-pressed', String(state.paused)); btnCalm.setAttribute('aria-pressed', String(state.calm));
if (state.paused) btnPause.textContent = 'Verder';

/* een kleine rol: een eigen canvas dat alleen speelt als het in beeld is */
function mini(fig, sprites) {
  const canvas = $('canvas', fig), anim = fig.dataset.mini, box = $('.mini-stage', fig);
  const welcome = anim === 'welcome';
  const def = sprites.manifest.animations[anim];
  const a = new Actor(canvas, sprites, { scale: box.clientHeight * (welcome ? 0.84 : 0.8) / def.h, anchor: { x: welcome ? 0.5 : 0.34, y: 0.91 } });
  const e = welcome ? null : new Effects(box, { actor: a, palette: PALETTE, intensity: 0.7, maxDpr: 1.5 });
  if (e) { e.bind(a, FX_CALM); a.on('impact', () => beamPulse(0.5, true)); }
  let visible = false, timer = 0, busy = false;
  const still = () => a.pose(anim, welcome ? 4 : (sprites.manifest.animations[anim].impact ?? 0));
  const run = async () => {
    if (!visible || busy || reduce || state.paused) return;
    busy = true;
    await a.play(anim, welcome ? {} : { speed: 0.8 });
    busy = false;
    clearTimeout(timer);
    timer = setTimeout(run, welcome ? 2600 : 3200);
  };
  const kick = () => { clearTimeout(timer); if (reduce) still(); else timer = setTimeout(run, 500); };
  if (reduce) still(); else a.setIdle('idle');
  fig.classList.add('ready');
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); else clearTimeout(timer); }, { threshold: 0.5 }).observe(box);
  const m = { actor: a, kick, still };
  minis.push(m);
  if (state.paused) a.pause();
  return m;
}

async function startOmar() {
  let sprites;
  try { sprites = await loadSprites(new URL('../../shared/anime/sprites/', import.meta.url)); }
  catch (err) { console.warn('[cinematic] sprites niet geladen, de still blijft staan', err); return; }

  actor = new Actor($('[data-actor]'), sprites, { scale: 'fit', anchor: { x: 0.36, y: 0.9 } });
  fx = new Effects(stageIn, { actor, palette: PALETTE, shakeTarget: stageIn, maxDpr: 1.5 });
  director = new Director(actor, { combos: COMBOS, idle: 'idle', gestures: ['welcome'], idleMs: [1300, 2400], gestureEvery: 2, startDelayMs: 1500 });
  if (reduce) actor.pose('idle', 0);
  stage.classList.add('ready');
  placeTarget();
  actor.on('resize', placeTarget);

  let combo = null, at = -1, hitT = 0;
  director.on('combo', c => { combo = c.steps.map(s => (typeof s === 'string' ? s : s.anim)).filter(Boolean); at = -1; setNow(combo); });
  director.on('gesture', () => { combo = null; setNow(['welcome'], 0); });
  director.on('comboend', () => { combo = null; });
  actor.on('start', e => {
    if (e.kind === 'strike' && combo) { at++; setNow(combo, at); }
    else if (e.idle && !combo) setNow(['idle']);
  });
  actor.on('impact', e => {
    beamPulse(e.anim === 'highkick' ? 1 : state.calm ? 0.35 : 0.65);
    if (state.calm || reduce) return;
    stage.classList.add('hit'); clearTimeout(hitT);
    hitT = setTimeout(() => stage.classList.remove('hit'), 90);
    targetEl.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.7)', opacity: 0.5 }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' });
  });

  startAmbient();
  applyCalm();
  if (state.paused) applyPause(); else director.start();

  // achtergrond: diepte bij scrollen en bewegen
  fx.parallax({ layers: $$('.hero-bg [data-depth]').map(el => ({ el, depth: parseFloat(el.dataset.depth) })), strength: 26, scroll: 0.1 });

  // kleine rollen en de blauwdruk worden pas opgebouwd als ze bijna in beeld zijn
  const lazy = (el, fn) => {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: '60% 0px' });
    io.observe(el);
  };
  $$('[data-mini]').forEach(fig => lazy(fig, () => mini(fig, sprites)));

  // de blauwdruk: het gedeelde onderdeel, in het donker gezet
  const mount = $('[data-blueprint]');
  if (mount) lazy(mount, async () => {
    try {
      const { FightBlueprint, TECHNIQUE_ORDER } = await import('../../shared/anime/blueprint.js');
      const holder = document.createElement('div');
      mount.append(holder);
      const bp = new FightBlueprint(holder, { sprites, technique: 'jab', techniques: TECHNIQUE_ORDER, modes: ['anime', 'photo'], headingLevel: 3, effects: { preset: FX_BLUEPRINT, intensity: 0.8 } });
      bp.on('step', d => { if (d.mode === 'anime' && bp.status === 'playing') beamPulse(0.55, true); });
      window.obCinematic.blueprint = bp;
    } catch (err) { console.warn('[cinematic] blauwdruk niet geladen', err); }
  });
  window.obCinematic.actor = actor; window.obCinematic.director = director; window.obCinematic.effects = fx;
}
window.obCinematic = { state, beamPulse };   // voor de console en voor tests
// eerst de pagina, dan het personage: de still staat er al
const boot = () => (window.requestIdleCallback ? requestIdleCallback(startOmar, { timeout: 1200 }) : setTimeout(startOmar, 200));
if (document.readyState === 'complete') boot(); else addEventListener('load', boot, { once: true });

onReducedMotionChange(v => {
  reduce = v;
  if (director) { if (reduce) { director.stop(); actor.pose('idle', 0); minis.forEach(m => m.still()); } else if (!state.paused) director.start(); }
  rebuild();
});
