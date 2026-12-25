/* OB Gym — Cinematic Anime
   1. De lichtstraal: één doorlopende lijn (naar Design 07) die door het scrollen getekend wordt,
      langs elk scènenummer loopt, bij elke snede oversteekt en een puls doorgeeft als Omar raakt.
   2. De voortgangsbalk bovenaan (naar Design 09): een streepje per onderdeel.
   3. Omar: automatische combinaties, kort en lang, met effecten op de raakframes.
   4. Kleine rollen verderop: een middle kick, het welkomstgebaar, de ringtouwen (naar Design 11).
   Alles is progressieve verbetering: zonder JavaScript is de hele pagina leesbaar. */
import { loadSprites, Actor, Director, prefersReducedMotion, onReducedMotionChange } from '../../shared/anime/engine.js';
import { Effects, PRESET_CINEMATIC } from '../../shared/anime/effects.js';

const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// Er zijn geen bedieningsknoppen meer; wie minder beweging wil, krijgt die via de systeeminstelling.
const state = { paused: false, calm: false };
let reduce = prefersReducedMotion();
root.classList.toggle('is-paused', state.paused);

/* ───────── mobiel menu ───────── */
const menuBtn = $('.menu-btn'), menu = $('#menu');
const setMenu = open => { menu.classList.toggle('is-open', open); menuBtn.setAttribute('aria-expanded', String(open)); };
menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') { setMenu(false); menuBtn.focus(); } });

/* ───────── titelkaarten en opkomende blokken ───────── */
$$('.shots, .quotes, .takes, .facts, .contact-grid, .packs, .sponsors, .facts2').forEach(group => [...group.children].forEach((el, i) => { el.dataset.rise = ''; el.style.setProperty('--i', i % 3); }));
$$('.poster, .portrait, .mini, .week, .tbl-wrap, .pack-pt, .faq, .values, .agenda, .form fieldset:not([data-guard])').forEach(el => { el.dataset.rise = ''; });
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

  let d, hb = 0;
  if (hero) {
    const [x0, y0] = mid($('[data-target]'));
    hb = hero.getBoundingClientRect().bottom - mr.top;
    const yA = Math.min(hb - 30, y0 + Math.max(110, (hb - y0) * 0.55));
    // verlaat het raakpunt in de richting van de stoot en buigt dan af naar de rail
    d = `M${n(x0)} ${n(y0)}C${n(x0 + (xR - x0) * 0.72)} ${n(y0)} ${n(xR)} ${n(y0 + (yA - y0) * 0.3)} ${n(xR)} ${n(yA)}`;
  } else d = `M${n(xR)} 0`;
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
  navLinks.forEach(a => { if (a.hasAttribute('data-page')) return; if (a.getAttribute('href') === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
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
// Korte en lange combinaties door elkaar, met een eigen tempo per techniek: de jab is snel,
// de teep en de middle kick iets vlotter dan getekend, de high kick krijgt de tijd.
// Een tweede of derde jab op rij gaat nog iets sneller. Alleen de vier technieken die van voren
// getekend zijn; de uppercut is van opzij getekend en zou Omar halverwege laten omdraaien.
const TEMPO = { jab: 1.6, teep: 1.3, middlekick: 1.2, highkick: 0.92 };
const combo = (...names) => ({
  name: names.join(', '),
  steps: names.map((anim, i) => ({ anim, speed: TEMPO[anim] * (anim === 'jab' && names[i - 1] === 'jab' ? 1.15 : 1) })),
});
const COMBOS = [
  combo('jab', 'jab', 'highkick'),
  combo('teep', 'jab', 'jab', 'middlekick'),
  combo('jab', 'jab', 'teep', 'middlekick', 'jab', 'highkick'),
  combo('jab', 'middlekick'),
  combo('jab', 'middlekick', 'jab', 'teep', 'jab', 'jab', 'highkick'),
  combo('middlekick', 'jab', 'jab', 'teep'),
  combo('teep', 'jab', 'jab', 'highkick'),
  combo('jab', 'jab', 'jab', 'teep', 'middlekick', 'jab', 'jab', 'highkick'),
  combo('jab', 'teep', 'highkick'),
  combo('teep', 'teep', 'jab', 'middlekick', 'jab', 'jab', 'teep', 'highkick'),
  combo('jab', 'jab', 'middlekick', 'teep', 'jab', 'jab', 'middlekick', 'jab', 'highkick'),
  combo('middlekick', 'teep', 'jab', 'jab', 'jab', 'highkick'),
  combo('jab', 'jab', 'teep', 'jab', 'jab', 'middlekick', 'teep', 'jab', 'jab', 'highkick'),
  combo('teep', 'jab', 'middlekick', 'jab', 'jab', 'teep', 'middlekick', 'highkick'),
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

const stage = $('#stage'), stageIn = $('[data-stage]'), targetEl = $('[data-target]');
const minis = [];
let actor = null, fx = null, director = null, ambient = [];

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
  if (!fx) return;
  fx.intensity = state.calm ? 0.6 : 1;
  fx.bind(actor, state.calm ? FX_CALM : FX_FULL);
}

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

/* ───────── op de tekentafel: één combinatie in twaalf beelden, getekend als werktekening ─────────
   Teep, jab, middle kick, jab, high kick. Per techniek alleen de beelden die iets nieuws laten zien,
   uit meerdere spritesheets achter elkaar: [animatie, frame]. */
const STRIP = [
  ['teep', 0], ['teep', 1], ['teep', 2], ['jab', 2],
  ['middlekick', 2], ['middlekick', 4], ['idle', 0, 'Rust'], ['jab', 2],
  ['highkick', 3], ['highkick', 4], ['highkick', 5], ['highkick', 7, 'Rust'],   // derde waarde: eigen naam in het titelblok
];
const STRIP_LABEL = 'Teep, jab, middle kick, jab, high kick';
const NAME = { jab: 'Jab', teep: 'Teep', middlekick: 'Middle kick', highkick: 'High kick' };
const INK = [244, 247, 252], GHOST = [143, 180, 255];
// Contouren uit de sprite: Sobel over kleur en dekking; `fill` is een lichte waas over het lichaam.
function edges(src, w, h, rgb, fill) {
  const d = src.data, out = new ImageData(w, h), o = out.data;
  const v = (x, y, c) => { const i = (y * w + x) * 4, a = d[i + 3] / 255; return c === 3 ? d[i + 3] : d[i + c] * a; };
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    let m = 0;
    for (let c = 0; c < 4; c++) {
      const gx = v(x + 1, y - 1, c) + 2 * v(x + 1, y, c) + v(x + 1, y + 1, c) - v(x - 1, y - 1, c) - 2 * v(x - 1, y, c) - v(x - 1, y + 1, c);
      const gy = v(x - 1, y + 1, c) + 2 * v(x, y + 1, c) + v(x + 1, y + 1, c) - v(x - 1, y - 1, c) - 2 * v(x, y - 1, c) - v(x + 1, y - 1, c);
      m = Math.max(m, Math.abs(gx) + Math.abs(gy));
    }
    const i = (y * w + x) * 4, line = clamp((m - 90) / 260), body = d[i + 3] / 255 * fill;
    o[i] = rgb[0]; o[i + 1] = rgb[1]; o[i + 2] = rgb[2]; o[i + 3] = Math.max(line, body) * 255;
  }
  return out;
}
// Alle beelden krijgen hetzelfde formaat; `box` zegt waar het midden van de stand en de grond liggen.
// `prev` is het vorige beeld: dat staat er dun achter, zoals bij een bewegingsstudie.
function paintFrame(canvas, cur, box, prev) {
  const w = box.w, h = box.h, ctx = canvas.getContext('2d', { willReadFrequently: true });
  canvas.width = w; canvas.height = h;
  const contour = (p, rgb, fill) => {
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(p.img, p.f * p.def.w, 0, p.def.w, p.def.h, Math.round(box.x - p.def.ax - p.shift), box.ground - p.def.ay, p.def.w, p.def.h);
    return edges(ctx.getImageData(0, 0, w, h), w, h, rgb, fill);
  };
  const now = contour(cur, INK, 0.06);
  if (!prev) { ctx.putImageData(now, 0, 0); return; }
  const top = document.createElement('canvas'); top.width = w; top.height = h;
  top.getContext('2d').putImageData(now, 0, 0);
  ctx.putImageData(contour(prev, GHOST, 0), 0, 0);
  ctx.globalCompositeOperation = 'destination-in';            // de schim blijft dun: 34% dekking
  ctx.fillStyle = 'rgb(0 0 0 / .34)'; ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'destination-out';           // en wijkt waar de huidige figuur staat
  ctx.drawImage(top, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(top, 0, 0);
}
// Werktekening over een beeld: raster met maatverdeling, grondlijn, middellijn van de stand en, op een raakbeeld,
// de hoogte en het punt van de treffer. Alle maten komen uit de spritegegevens (manifest), niets is geschat.
function drawingOverlay(box, def, shift, hit, id) {
  const { w, h, x, ground } = box, m = 7;
  let ticks = '';
  for (let t = x % 50; t < w; t += 50) ticks += `M${t} ${h - m}v-6M${t} ${m}v6`;
  for (let t = ground % 50; t < h; t += 50) ticks += `M${m} ${t}h6M${w - m} ${t}h-6`;
  let strike = '';
  if (hit && def.hit) {
    const hx = x - shift + def.hit[0], hy = ground + def.hit[1];
    strike = `<g class="dw-hit"><path d="M${m} ${hy}H${w - m}" stroke-dasharray="6 5"/><circle cx="${hx}" cy="${hy}" r="9"/><path d="M${hx - 15} ${hy}h30M${hx} ${hy - 15}v30"/></g>`;
  }
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'dw'); svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
  svg.innerHTML = `<defs>
    <pattern id="${id}a" width="10" height="10" patternUnits="userSpaceOnUse" x="${x % 10}" y="${ground % 10}"><path d="M10 0H0V10" class="dw-fine"/></pattern>
    <pattern id="${id}b" width="50" height="50" patternUnits="userSpaceOnUse" x="${x % 50}" y="${ground % 50}"><path d="M50 0H0V50" class="dw-coarse"/></pattern></defs>
    <rect width="${w}" height="${h}" fill="url(#${id}a)"/><rect width="${w}" height="${h}" fill="url(#${id}b)"/>
    <rect class="dw-frame" x="${m}" y="${m}" width="${w - 2 * m}" height="${h - 2 * m}"/>
    <path class="dw-tick" d="${ticks}"/>
    <path class="dw-ground" d="M${m} ${ground}H${w - m}"/>
    <path class="dw-axis" d="M${x} ${m}V${h - m}" stroke-dasharray="16 4 3 4"/>${strike}`;
  return svg;
}
async function buildStrip(root, sprites) {
  const list = $('[data-frames]', root), anims = sprites.manifest.animations;
  const shiftOf = name => (sprites.align && sprites.align[name]) || 0;   // van anker naar het midden van de stand
  const names = [...new Set(STRIP.map(f => f[0]))];
  const imgs = Object.fromEntries(await Promise.all(names.map(n => new Promise((ok, no) => {
    const im = new Image(); im.onload = () => ok([n, im]); im.onerror = no;
    im.src = new URL(anims[n].src, new URL('../../shared/anime/sprites/', import.meta.url)).href;
  }))));
  // één kader voor alle beelden: ruimte links en rechts van het midden van de stand, de hoogste figuur,
  // en onder de grondlijn een strook voor het titelblok
  const left = Math.max(...names.map(n => anims[n].ax + shiftOf(n))), right = Math.max(...names.map(n => anims[n].w - anims[n].ax - shiftOf(n)));
  const up = Math.max(...names.map(n => anims[n].ay)), down = Math.max(...names.map(n => anims[n].h - anims[n].ay));
  const box = { w: Math.ceil(left + right), h: up + down + 44, x: Math.ceil(left), ground: up };
  list.style.setProperty('--ratio', (box.w / box.h).toFixed(4));
  const part = ([name, f]) => ({ img: imgs[name], def: anims[name], f, shift: shiftOf(name) });
  list.textContent = '';
  STRIP.forEach(([name, f, own], i) => {
    const def = anims[name], hit = f === def.impact, label = own || NAME[name];
    const li = document.createElement('li'), fig = document.createElement('div'), canvas = document.createElement('canvas'), n = document.createElement('span'), tb = document.createElement('p');
    li.className = 'frame' + (hit ? ' is-hit' : '');
    fig.className = 'frame-box'; n.className = 'frame-n'; n.textContent = i + 1; n.setAttribute('aria-hidden', 'true');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `${STRIP_LABEL}: beeld ${i + 1} van ${STRIP.length}, ${label.toLowerCase()}`);
    canvas.style.aspectRatio = `${box.w} / ${box.h}`;
    paintFrame(canvas, part(STRIP[i]), box, i > 0 ? part(STRIP[i - 1]) : null);
    tb.className = 'dw-title'; tb.setAttribute('aria-hidden', 'true');
    [['OB Gym', 'dw-org'], [label, ''], [`Blad ${i + 1}/${STRIP.length}`, '']].forEach(([t, c]) => { const sp = document.createElement('span'); sp.textContent = t; if (c) sp.className = c; tb.append(sp); });
    fig.append(canvas, n, drawingOverlay(box, def, shiftOf(name), hit, `dw${i}`), tb);
    li.append(fig); list.append(li);
  });
  root.hidden = false;
  rebuild();
}

async function startOmar() {
  let sprites;
  try { sprites = await loadSprites(new URL('../../shared/anime/sprites/', import.meta.url)); }
  catch (err) { console.warn('[cinematic] sprites niet geladen, de still blijft staan', err); return; }

  if (stage) {
    actor = new Actor($('[data-actor]'), sprites, { scale: 'fit', anchor: { x: 0.36, y: 0.9 } });
    fx = new Effects(stageIn, { actor, palette: PALETTE, shakeTarget: stageIn, maxDpr: 1.5 });
    director = new Director(actor, { combos: COMBOS, order: 'shuffle', idle: 'idle', gestures: ['welcome'], idleMs: [600, 1300], gestureEvery: 4, startDelayMs: 1500 });
    if (reduce) actor.pose('idle', 0);
    stage.classList.add('ready');
    placeTarget();
    actor.on('resize', placeTarget);

    let hitT = 0;
    actor.on('impact', e => {
      beamPulse(e.anim === 'highkick' ? 1 : state.calm ? 0.35 : 0.65);
      if (state.calm || reduce) return;
      stage.classList.add('hit'); clearTimeout(hitT);
      hitT = setTimeout(() => stage.classList.remove('hit'), 90);
      targetEl.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.7)', opacity: 0.5 }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' });
    });

    startAmbient();
    applyCalm();
    if (!reduce) director.start();

    // achtergrond: diepte bij scrollen en bewegen
    fx.parallax({ layers: $$('.hero-bg [data-depth]').map(el => ({ el, depth: parseFloat(el.dataset.depth) })), strength: 26, scroll: 0.1 });
  }

  // kleine rollen worden pas opgebouwd als ze bijna in beeld zijn
  const lazy = (el, fn) => {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: '60% 0px' });
    io.observe(el);
  };
  $$('[data-mini]').forEach(fig => lazy(fig, () => mini(fig, sprites)));
  const strip = $('[data-strip]');
  if (strip) lazy(strip.closest('section'), () =>   // het blok zelf is nog verborgen en zou nooit in beeld komen
    buildStrip(strip, sprites).catch(err => console.warn('[cinematic] op de tekentafel niet geladen', err)));

  window.obCinematic.actor = actor; window.obCinematic.director = director; window.obCinematic.effects = fx; window.obCinematic.minis = minis;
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

/* ── Huisregels en jaartal ── */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-open]');
  const d = b && document.getElementById(b.dataset.open);
  if (d && d.showModal) d.showModal();
  else if (e.target.matches('dialog.rules')) e.target.close();   // klik naast het venster sluit
});
document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

/* ── Agenda voor personal training: laadt pas na een klik ── */
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-embed]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  const f = document.createElement('iframe');
  f.className = 'agenda-frame'; f.src = a.href; f.title = a.dataset.embed;
  a.closest('.agenda').replaceChildren(f);
  f.focus();
});

/* ── Aanmeldformulier: mezelf of mijn kind, ouder/verzorger bij minderjarigen, datums ── */
const signup = $('[data-signup]');
if (signup) {
  const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const today = new Date(), el = n => signup.elements[n];
  const guard = $('[data-guard]', signup), minor = $('[data-minor]', signup), err = $('[data-form-error]', signup), done = $('[data-form-done]', signup);
  el('geboortedatum').max = iso(today);
  el('startdatum').min = iso(today);
  el('startdatum').max = iso(new Date(today.getFullYear() + 1, today.getMonth(), today.getDate()));
  el('datum_akkoord').value = iso(today);
  const age = () => {
    const v = el('geboortedatum').value; if (!v) return null;
    const g = new Date(v); let y = today.getFullYear() - g.getFullYear();
    if (today.getMonth() < g.getMonth() || (today.getMonth() === g.getMonth() && today.getDate() < g.getDate())) y--;
    return y;
  };
  const sync = () => {
    const kind = el('voor_wie').value === 'kind', a = age(), young = !kind && a !== null && a < 18;
    $$('[data-kind]', signup).forEach(n => { n.textContent = kind ? n.dataset.kind : n.dataset.self; });
    $$('[data-kind-only]', signup).forEach(n => { n.hidden = !kind; });
    minor.hidden = !young;
    guard.hidden = !(kind || young);
    ['naam_ouder_verzorger', 'handtekening_ouder'].forEach(n => { el(n).required = !guard.hidden; });
  };
  signup.addEventListener('change', sync);
  sync();
  // eigen melding boven de knop; de browser wijst daarna het eerste veld aan
  signup.noValidate = true;
  signup.addEventListener('submit', e => {
    const bad = $$(':invalid', signup).filter(n => n.matches('input, select, textarea') && !n.closest('[hidden]'));
    signup.classList.add('was-tried');
    e.preventDefault();   // er is nog geen server: er wordt niets verstuurd
    err.hidden = !bad.length; done.hidden = !!bad.length;
    if (!bad.length) { done.scrollIntoView({ block: 'center' }); return; }
    err.textContent = bad.length === 1 ? 'Het formulier is nog niet compleet. Eén veld vraagt nog aandacht; het is rood gemarkeerd.' : `Het formulier is nog niet compleet. ${bad.length} velden vragen nog aandacht; ze zijn rood gemarkeerd.`;
    bad[0].focus();
  });
}
