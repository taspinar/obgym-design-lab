// Anime Lab — ontwikkelomgeving voor sprites, animaties, combinaties en effecten.
import { loadSprites, Actor, Director, setReducedMotion, prefersReducedMotion } from '../shared/anime/engine.js';
import { Effects, PRESETS } from '../shared/anime/effects.js';

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const status = $('status');

const READY = [
  { name: 'Jab – jab – high kick', steps: ['jab', 'jab', 'highkick'] },
  { name: 'Jab – middle kick', steps: ['jab', 'middlekick'] },
  { name: 'Teep – jab – high kick', steps: ['teep', 'jab', 'highkick'] },
  { name: 'Jab – uppercut', steps: ['jab', 'uppercut'] },
  { name: 'Alles achter elkaar', steps: ['jab', 'uppercut', 'teep', 'middlekick', 'highkick'] },
  { name: 'Dubbele jab, pauze, teep', steps: [{ anim: 'jab', repeat: 2 }, { pause: 300 }, 'teep'] },
];

const LABELS = { idle: 'Idle', welcome: 'Welkomstgebaar', jab: 'Jab', uppercut: 'Uppercut', teep: 'Teep', middlekick: 'Middle kick', highkick: 'High kick' };
const label = (n) => LABELS[n] || n;

let sprites;
try {
  sprites = await loadSprites(new URL('../shared/anime/sprites/', import.meta.url));
} catch (err) {
  status.textContent = 'Sprites konden niet geladen worden.';
  throw err;
}

const actor = new Actor($('actor'), sprites, { scale: 'fit', anchor: { x: 0.4, y: 0.9 } });
const effects = new Effects(stage, { actor });
actor.setIdle('idle');
const director = new Director(actor, { combos: READY, idle: 'idle', gestures: ['welcome'], idleMs: [900, 1800], gestureEvery: 2 });
window.animeLab = { actor, effects, director, sprites };   // voor de console en voor tests

const anims = sprites.manifest.animations;
let selected = 'idle';
let sequence = [];
const toggles = new Map();

// ---------- status ----------
function showStatus(d) {
  const def = anims[d.anim];
  $('scrub').value = d.index;
  $('scrub-out').textContent = d.index;
  status.textContent = `${d.anim} · frame ${d.index}/${def.frames - 1}${def.impact === d.index ? ' · IMPACT' : ''} · ${actor.playing ? 'speelt' : actor.current && actor.current.idle ? 'idle' : 'stil'} · schaal ${actor.scale.toFixed(2)}×`;
}
actor.on('frame', showStatus);
actor.on('resize', () => { if (actor.current) showStatus(actor.current); });

// ---------- animatielijst ----------
const list = $('animlist');
for (const [name, def] of Object.entries(anims)) {
  const li = document.createElement('li');
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.anim = name; b.setAttribute('aria-pressed', String(name === selected));
  b.innerHTML = `<span>${label(name)}</span><small>${def.kind} · ${def.frames} × ${def.frameMs} ms${def.impact != null ? ' · impact ' + def.impact : ''}</small>`;
  b.addEventListener('click', () => { select(name); playSelected(); });
  li.append(b); list.append(li);
}
function select(name) {
  selected = name;
  list.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.anim === name)));
  $('scrub').max = anims[name].frames - 1;
}
function playOpts() {
  const ms = +$('ms').value;
  return { loop: $('loop').checked, ...(ms ? { frameMs: ms } : {}) };
}
function playSelected() {
  stopAuto();
  if (actor.paused) togglePause(false);
  return actor.play(selected, playOpts());
}
$('play').addEventListener('click', playSelected);
$('loop').addEventListener('change', () => { if (actor.playing) playSelected(); });
function togglePause(on = !actor.paused) {
  on ? actor.pause() : actor.resume();
  $('pause').setAttribute('aria-pressed', String(on));
  $('pause').textContent = on ? 'Hervat' : 'Pauze';
}
$('pause').addEventListener('click', () => togglePause());
function step(delta) {
  stopAuto();
  const cur = actor.current;
  const n = anims[selected].frames;
  const i = cur && cur.anim === selected ? cur.index : 0;
  actor.pose(selected, (i + delta + n) % n);
}
$('prev').addEventListener('click', () => step(-1));
$('next').addEventListener('click', () => step(1));
$('scrub').addEventListener('input', (e) => { stopAuto(); actor.pose(selected, +e.target.value); });
$('to-idle').addEventListener('click', () => { stopAuto(); if (actor.paused) togglePause(false); actor.stop(); });
$('ms').addEventListener('input', (e) => { $('ms-out').textContent = +e.target.value ? e.target.value + ' ms' : 'standaard'; });
$('ts').addEventListener('input', (e) => { actor.timeScale = +e.target.value; $('ts-out').textContent = (+e.target.value).toFixed(2).replace(/\.?0+$/, '') + '×'; });
$('blend').addEventListener('input', (e) => { actor.set({ blendMs: +e.target.value }); $('blend-out').textContent = e.target.value + ' ms'; });

// ---------- podium ----------
$('bg').addEventListener('change', (e) => { document.body.dataset.bg = e.target.value; });
$('filter').addEventListener('change', (e) => actor.set({ filter: e.target.value, color: document.body.dataset.bg === 'dark' ? '#e11d2e' : '#0d0d0d' }));
function applyScale() {
  const fit = $('fit').checked;
  $('scale').disabled = fit;
  actor.set({ scale: fit ? 'fit' : +$('scale').value });
  $('scale-out').textContent = fit ? 'passend' : (+$('scale').value).toFixed(2) + '×';
  effects.setPalette({});          // laat blijvende effecten hun positie opnieuw bepalen
}
$('fit').addEventListener('change', applyScale);
$('scale').addEventListener('input', applyScale);
$('flip').addEventListener('change', (e) => actor.set({ flip: e.target.checked }));
$('breathing').addEventListener('change', (e) => actor.set({ breathing: e.target.checked }));
function applyDebug() {
  actor.set({ debug: { anchor: $('dbg-anchor').checked, hit: $('dbg-hit').checked, cell: $('dbg-cell').checked }, onion: $('onion').checked });
}
['dbg-anchor', 'dbg-hit', 'dbg-cell', 'onion'].forEach((id) => $(id).addEventListener('change', applyDebug));

// ---------- combinaties ----------
const seqText = (steps) => steps.map((s) => (typeof s === 'string' ? label(s) : s.pause != null ? `pauze ${s.pause} ms` : `${label(s.anim)}${s.repeat > 1 ? ' ×' + s.repeat : ''}`)).join(' → ') || '(leeg)';
const renderSeq = () => { $('seq').textContent = seqText(sequence); };
for (const [name, def] of Object.entries(anims)) {
  if (def.kind === 'idle') continue;
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = '+ ' + label(name);
  b.addEventListener('click', () => { sequence.push(name); renderSeq(); });
  $('combo-add').append(b);
}
$('combo-pause').addEventListener('click', () => { sequence.push({ pause: 300 }); renderSeq(); });
$('combo-clear').addEventListener('click', () => { sequence = []; renderSeq(); });
function playSequence(steps) {
  stopAuto();
  if (actor.paused) togglePause(false);
  return actor.sequence(steps);
}
$('combo-play').addEventListener('click', () => { if (sequence.length) playSequence(sequence); });
for (const combo of READY) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = combo.name;
  b.addEventListener('click', () => { sequence = [...combo.steps]; renderSeq(); playSequence(combo.steps); });
  $('combo-ready').append(b);
}
director.on('combo', (d) => { $('auto-out').textContent = 'Nu: ' + (d.name || d.names.map(label).join(' – ')); });
director.on('gesture', (d) => { $('auto-out').textContent = 'Nu: ' + label(d.name); });
function stopAuto() {
  if (!director.running) return;
  director.stop();
  $('auto').setAttribute('aria-pressed', 'false');
  $('auto-out').textContent = '';
}
$('auto').addEventListener('click', () => {
  if (director.running) return stopAuto();
  if (prefersReducedMotion()) { $('auto-out').textContent = 'Uit: ‘minder beweging’ staat aan.'; return; }
  if (actor.paused) togglePause(false);
  director.start();
  $('auto').setAttribute('aria-pressed', 'true');
});

// ---------- effecten ----------
function bindPreset() {
  const v = $('preset').value;
  effects.bind(actor, v === 'none' ? null : PRESETS[v]);
}
$('preset').addEventListener('change', bindPreset);
bindPreset();
$('gi').addEventListener('input', (e) => { effects.intensity = +e.target.value; $('gi-out').textContent = e.target.value; });
$('fx-enabled').addEventListener('change', (e) => { effects.enabled = e.target.checked; if (!e.target.checked) clearToggles(); });
$('fi').addEventListener('input', (e) => { $('fi-out').textContent = e.target.value; });
$('fd').addEventListener('input', (e) => { $('fd-out').textContent = +e.target.value ? e.target.value + ' ms' : 'standaard'; });
function angleUi() {
  const auto = $('fa-auto').checked;
  $('fa').disabled = auto;
  $('fa-out').textContent = auto ? 'volgt techniek' : $('fa').value + '°';
}
$('fa').addEventListener('input', angleUi);
$('fa-auto').addEventListener('change', angleUi);
$('fc-auto').addEventListener('change', (e) => { $('fc').disabled = e.target.checked; });
$('fc').disabled = true;

function fxOpts(at = 'hit', paletteKey) {
  const strike = anims[selected].kind === 'strike' ? selected : 'highkick';
  const p = effects.fromActor(actor.pointFor(strike, at));
  const o = { x: p.x, y: p.y, intensity: +$('fi').value, angle: $('fa-auto').checked ? actor.dirFor(strike) : +$('fa').value };
  if (+$('fd').value) o.duration = +$('fd').value;
  if (!$('fc-auto').checked) o.color = $('fc').value;
  else if (paletteKey) o.color = paletteKey;
  return o;
}
const onLight = () => document.body.dataset.bg === 'light';
const contrast = () => (onLight() ? 'ink' : 'light');
const FX = [
  { id: 'speed-radial', label: 'Speed lines (radiaal)', run: () => effects.speedLines({ ...fxOpts('hit', contrast()), mode: 'radial' }) },
  { id: 'speed-parallel', label: 'Speed lines (parallel)', run: () => effects.speedLines({ ...fxOpts('hit', contrast()), mode: 'parallel' }) },
  { id: 'trail', label: 'Motion trail', toggle: true, run: () => { const o = fxOpts(); return effects.motionTrail({ count: 4, alpha: 0.4, color: o.color, intensity: o.intensity, duration: 0 }); } },
  { id: 'shockwave', label: 'Shockwave', run: () => effects.shockwave(fxOpts('hit', contrast())) },
  { id: 'flash', label: 'Impact flash', run: () => effects.impactFlash(fxOpts('hit', 'light')) },
  { id: 'flash-invert', label: 'Impact flash (omgekeerd)', run: () => effects.impactFlash({ ...fxOpts(), invert: true }) },
  { id: 'dust', label: 'Stofwolk (bij de voet)', run: () => { const o = fxOpts('anchor', contrast()); delete o.angle; return effects.dust($('fa-auto').checked ? o : { ...o, angle: +$('fa').value }); } },
  { id: 'particles', label: 'Particles', toggle: true, run: () => { const o = fxOpts('hit', contrast()); return effects.particles({ color: o.color, intensity: o.intensity, ...($('fa-auto').checked ? {} : { angle: o.angle }) }); } },
  { id: 'aura', label: 'Energy aura', toggle: true, run: () => { const o = fxOpts('hit', 'secondary'); return effects.aura({ color: o.color, intensity: o.intensity }); } },
  { id: 'shake', label: 'Camera shake', run: () => { const o = fxOpts(); delete o.color; return effects.cameraShake(o); } },
  { id: 'slowmo', label: 'Slow motion (+ techniek)', run: () => { const o = fxOpts(); const s = anims[selected].kind === 'strike' ? selected : 'highkick'; actor.play(s); return effects.slowMotion({ intensity: o.intensity, duration: o.duration || 900, delay: 150 }); } },
  { id: 'light', label: 'Belichting (flits)', run: () => effects.lighting({ ...fxOpts('hit', 'primary'), duration: +$('fd').value || 500 }) },
  { id: 'light-move', label: 'Belichting (bewegend)', toggle: true, run: () => { const o = fxOpts('center', 'secondary'); delete o.duration; return effects.lighting({ ...o, drift: 120, speed: 0.25, radius: 300, layer: 'back' }); } },
  { id: 'rim', label: 'Belichting (rim light)', toggle: true, run: () => { const o = fxOpts('hit', 'secondary'); delete o.duration; return effects.lighting({ ...o, mode: 'rim', angle: $('fa-auto').checked ? -150 : o.angle, alpha: 0.9 }); } },
  { id: 'manga', label: 'Manga-impactframe', run: () => effects.mangaImpactFrame(fxOpts('hit', onLight() ? 'ink' : 'light')) },
  { id: 'halftone', label: 'Halftone (uitbarsting)', run: () => { const o = fxOpts('hit', 'accent'); delete o.angle; return effects.halftone({ ...o, mode: 'burst' }); } },
  { id: 'halftone-fill', label: 'Halftone (vlak)', toggle: true, run: () => { const o = fxOpts('hit', contrast()); return effects.halftone({ mode: 'fill', color: o.color, intensity: o.intensity, alpha: 0.35, gradientAngle: $('fa-auto').checked ? 90 : o.angle }); } },
  { id: 'parallax', label: 'Parallax', toggle: true, run: () => effects.parallax({ intensity: +$('fi').value }) },
  { id: 'shapes', label: 'Geometrische vormen', toggle: true, run: () => { const o = fxOpts('hit', contrast()); return effects.shapes({ color: o.color, intensity: o.intensity, kinds: ['circle', 'line', 'triangle', 'square'] }); } },
  { id: 'type', label: 'Typografie', run: () => { const o = fxOpts('hit', 'accent'); return effects.typeBurst({ ...o, angle: $('fa-auto').checked ? -10 : o.angle, text: $('ft').value || 'ドン', stroke: onLight() ? 'paper' : 'ink', y: o.y - 50 }); } },
];
for (const fx of FX) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = fx.label; b.dataset.fx = fx.id;
  if (fx.toggle) b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', () => {
    if (!fx.toggle) return void fx.run();
    if (toggles.has(fx.id)) { toggles.get(fx.id).stop(); toggles.delete(fx.id); b.setAttribute('aria-pressed', 'false'); return; }
    const h = fx.run();
    if (h.active) { toggles.set(fx.id, h); b.setAttribute('aria-pressed', 'true'); }
  });
  $('fx-buttons').append(b);
}
function clearToggles() {
  toggles.forEach((h) => h.stop()); toggles.clear();
  $('fx-buttons').querySelectorAll('[aria-pressed]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
}
$('reduced').addEventListener('change', (e) => {
  stopAuto();
  clearToggles();
  setReducedMotion(e.target.checked ? true : null);
  if (e.target.checked) actor.pose('idle', 0);
  else actor.stop();
});

// ---------- stills ----------
const tbody = $('stills');
for (const [name, def] of Object.entries(sprites.manifest.stills || {})) {
  const tr = document.createElement('tr');
  tr.innerHTML = `<th scope="row"><code>${name}</code></th><td>${def.w} × ${def.h}</td><td></td>`;
  const img = new Image();
  img.src = sprites.stillUrl(name); img.width = def.w; img.height = def.h; img.loading = 'lazy'; img.decoding = 'async';
  img.alt = 'Still ' + name;
  tr.lastElementChild.append(img);
  tbody.append(tr);
}
[{ color: '#0d0d0d', size: 8, dot: 0.45, angle: 45 }, { color: '#e60012', size: 12, dot: 0.6, angle: 45 }, { color: '#0d0d0d', size: 10, dot: 0.3, angle: 0 }, { color: '#1b3a8a', size: 6, dot: 0.7, angle: 45 }].forEach((o) => {
  const d = document.createElement('div');
  d.style.backgroundImage = Effects.halftoneCSS(o);
  $('swatches').append(d);
});

if (prefersReducedMotion()) actor.pose('idle', 0);
renderSeq();
angleUi();
showStatus(actor.current || { anim: 'idle', index: 0 });
document.documentElement.dataset.ready = 'true';

// ---------- Fight Blueprint (gedeeld onderdeel) ----------
{
  const { FightBlueprint, TECHNIQUE_ORDER, renderStatic } = await import('../shared/anime/blueprint.js');
  const frame = $('bp-frame'), root = $('bp-root'), out = $('bp-out');
  const themeButtons = [...document.querySelectorAll('[data-bp-theme]')];
  const FILTERS = { dark: 'none', manga: 'ink', light: 'none' };
  let blueprint = null;
  function mount() {
    const prev = blueprint ? { technique: blueprint.technique, mode: blueprint.mode } : {};
    if (blueprint) blueprint.destroy();
    const fx = $('bp-fx').value;
    blueprint = new FightBlueprint(root, {
      sprites,
      technique: prev.technique || 'jab',
      techniques: TECHNIQUE_ORDER,
      mode: prev.mode || 'anime',
      modes: ['anime', 'photo'],
      headingLevel: 3,
      filter: FILTERS[frame.dataset.theme],
      effects: fx === 'none' ? null : { preset: PRESETS[fx] },
    });
    blueprint.on('step', (d) => { out.textContent = d.mode === 'photo' ? 'foto' : `${d.technique} · stap ${d.index + 1} · frame ${d.frame}`; });
    window.animeLab.blueprint = blueprint;
  }
  themeButtons.forEach((b) => b.addEventListener('click', () => {
    frame.dataset.theme = b.dataset.bpTheme;
    themeButtons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    blueprint.set({ filter: FILTERS[b.dataset.bpTheme] });
  }));
  $('bp-fx').addEventListener('change', mount);
  mount();
  window.animeLab.renderStatic = renderStatic;
}
