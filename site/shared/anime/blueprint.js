// OB Gym — Animated Fight Blueprint.
// Eén herbruikbaar onderdeel voor de drie anime-ontwerpen: een kickbokstechniek speelt af,
// stopt op de belangrijke momenten en toont daar genummerde aantekeningen op het lichaam,
// met lijnen naar de uitleg. Bouwt op engine.js; geen andere afhankelijkheden.
// Documentatie: docs/ANIME_ENGINE.md, hoofdstuk 6.

import { loadSprites, Actor, prefersReducedMotion, onReducedMotionChange } from './engine.js';
import { TECHNIQUES, PHOTO, CHECK_LABEL, TECHNIQUE_ORDER } from './blueprint-data.js';

export { TECHNIQUES, PHOTO, CHECK_LABEL, TECHNIQUE_ORDER };

const SVG_NS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const svg = (tag, cls) => { const e = document.createElementNS(SVG_NS, tag); if (cls) e.setAttribute('class', cls); return e; };
const hTag = (level) => 'h' + clamp(Math.round(level) || 3, 2, 6);

const noteHtml = (n) => `<li>${esc(n.text)}${n.check ? ` <span class="bp-check">${esc(CHECK_LABEL)}</span>` : ''}</li>`;

/**
 * De volledige uitleg als statische HTML (voor <noscript> of een pagina zonder JavaScript).
 * @param {string} technique  naam uit TECHNIQUES, of 'photo' voor de drie aantekeningen bij de foto
 * @param {{headingLevel?:number, techniques?:object}} [opts]
 * @returns {string}
 */
export function renderStatic(technique, opts = {}) {
  const h = hTag(opts.headingLevel ?? 3);
  if (technique === 'photo') {
    return `<div class="bp-static"><${h}>${esc(PHOTO.title)}</${h}><ol>${PHOTO.notes.map(noteHtml).join('')}</ol><p>${esc(PHOTO.closing)}</p></div>`;
  }
  const t = (opts.techniques || TECHNIQUES)[technique];
  if (!t) return '';
  const steps = t.steps.map((s, i) => `<${h}>Stap ${i + 1} van ${t.steps.length}: ${esc(s.title)}</${h}><ol>${s.notes.map(noteHtml).join('')}</ol>`).join('');
  return `<div class="bp-static"><p><strong>${esc(t.title)}</strong>: ${esc(t.sub)}. ${esc(t.intro)}</p>${steps}</div>`;
}

const DEFAULTS = {
  sprites: null,            // resultaat (of Promise) van loadSprites(); leeg = zelf laden uit ./sprites/
  technique: 'jab',
  techniques: null,         // namen die de bezoeker kan kiezen; standaard alleen `technique`
  data: null,               // eigen techniekgegevens (zelfde vorm als TECHNIQUES)
  mode: 'anime',            // 'anime' | 'photo'
  modes: null,              // ['anime', 'photo'] toont de schakelaar Getekend / Foto
  photoUrl: null,           // standaard site/assets/img/omar-kleur.jpg
  headingLevel: 3,
  autoplay: true,           // speelt één keer af zodra het podium in beeld komt (niet bij minder beweging)
  holdMs: 2500,             // leestijd per stap bij automatisch afspelen
  stepMode: false,          // true = op elke stap wachten op "Volgende stap"
  slow: false,
  slowScale: 0.35,
  filter: 'none',           // doorgegeven aan de Actor: 'none' | 'mono' | 'ink' | 'silhouette'
  flip: false,
  actor: null,              // extra Actor-opties
  effects: null,            // { preset, instance?, intensity? }
  caption: 'Getekende versie van trainer Omar Bouaali.',   // false = geen bijschrift in de getekende weergave
  breakpoint: 760,          // vanaf deze breedte van het onderdeel staat de uitleg naast het podium
};

export class FightBlueprint {
  /**
   * @param {HTMLElement} root
   * @param {object} [options]  zie DEFAULTS
   */
  constructor(root, options = {}) {
    this.root = root;
    this.options = { ...DEFAULTS, ...options };
    const o = this.options;
    this.data = o.data || TECHNIQUES;
    this.names = (o.techniques && o.techniques.length ? o.techniques : [o.technique]).filter((n) => this.data[n]);
    if (!this.names.length) this.names = [Object.keys(this.data)[0]];
    this.technique = this.names.includes(o.technique) ? o.technique : this.names[0];
    this.modes = o.modes && o.modes.length ? o.modes : [o.mode];
    this.mode = this.modes.includes(o.mode) ? o.mode : this.modes[0];
    this.slow = !!o.slow;
    this.stepMode = !!o.stepMode;
    this.status = 'idle';          // 'idle' | 'playing' | 'paused'
    this.stepIndex = 0;
    this.actor = null;
    this.effects = null;
    this._handlers = new Map();
    this._token = 0; this._frame = null; this._shown = false; this._hold = null;
    this._items = []; this._autoplayed = false; this._destroyed = false; this._uid = 'bp' + Math.random().toString(36).slice(2, 8);

    this._build();
    this._offReduced = onReducedMotionChange(() => this._calm());
    this._calm();
    this._ro = new ResizeObserver(() => this._layout());
    this._ro.observe(this.root); this._ro.observe(this.panel); this._ro.observe(this.stage);
    this.stepIndex = this._impactStep();
    this._renderTechnique();
    this._applyMode();

    this.ready = Promise.resolve(o.sprites || loadSprites(new URL('./sprites/', import.meta.url))).then(async (sprites) => {
      if (this._destroyed) return this;
      this.sprites = sprites;
      this.actor = new Actor(this.canvas, sprites, { scale: 'fit', anchor: { x: 0.5, y: 0.93 }, breathing: false, blendMs: 0, ...(o.actor || {}), filter: o.filter, flip: o.flip });
      this.actor.on('resize', () => this._position());
      if (o.effects && o.effects.preset) {
        this._preset = o.effects.preset;
        if (o.effects.instance) this.effects = o.effects.instance;
        else {
          const { Effects } = await import('./effects.js');
          if (this._destroyed) return this;
          this.effects = new Effects(this.stage, { actor: this.actor, intensity: o.effects.intensity ?? 1 });
          this._ownEffects = true;
        }
      }
      this.root.classList.add('bp--ready');
      this._pose(this.stepIndex);
      if (this.mode === 'anime') this._showStep(this.stepIndex, { silent: true });
      if (o.autoplay && typeof IntersectionObserver === 'function') {
        this._io = new IntersectionObserver((entries) => {
          if (!entries[entries.length - 1].isIntersecting || this._autoplayed) return;
          this._autoplayed = true; this._io.disconnect();
          if (!prefersReducedMotion() && this.mode === 'anime' && this.status === 'idle') this.play({ restart: true });
        }, { threshold: 0.6 });
        this._io.observe(this.stage);
      }
      return this;
    });
    this.ready.catch((err) => { console.error(err); });
  }

  // ---------- publieke API ----------

  on(type, fn) {
    if (!this._handlers.has(type)) this._handlers.set(type, new Set());
    this._handlers.get(type).add(fn);
    return () => this.off(type, fn);
  }
  off(type, fn) { const set = this._handlers.get(type); if (set) set.delete(fn); }
  _emit(type, detail) {
    const set = this._handlers.get(type);
    if (set) for (const fn of [...set]) { try { fn(detail); } catch (err) { console.error(err); } }
  }

  get steps() { return this.mode === 'photo' ? [{ title: PHOTO.title, notes: PHOTO.notes }] : this.data[this.technique].steps; }

  /** Speel af vanaf de huidige stap (of vanaf het begin als de techniek klaar is). Stopt op elke stap. */
  async play(opts = {}) {
    if (this.mode !== 'anime' || !this.actor) return;
    if (this.status === 'paused' && !opts.restart) return this._resume();
    const t = this.data[this.technique], steps = t.steps, anim = t.anim, actor = this.actor;
    const def = actor.anims[anim];
    const token = this._cancel();
    actor.resume();
    let i = this.stepIndex, f = this._frame;
    if (opts.restart || f == null || i >= steps.length - 1) { i = -1; f = -1; }
    this._setStatus('playing');
    this._emit('play', { technique: this.technique, restart: i < 0 });
    this._hide();
    for (let k = i + 1; k < steps.length; k++) {
      const target = clamp(steps[k].frame, 0, def.frames - 1);
      if (target > f && !(f < 0 && target === 0)) {
        const from = f < 0 ? 0 : f + 1;
        this._bindFx(def.impact != null && from <= def.impact && target >= def.impact);
        actor.timeScale = this.slow ? this.options.slowScale : 1;
        await actor.play(anim, { from, to: target, blendMs: 0 });
        if (token !== this._token) return;
        this._bindFx(false);
      } else actor.pose(anim, target);
      f = target; this._frame = f;
      this._showStep(k);
      if (k === steps.length - 1) break;
      if (this.stepMode) { this._setStatus('idle'); return; }
      const ok = await this._wait(this.options.holdMs);
      if (!ok || token !== this._token) return;
      this._hide();
    }
    this._setStatus('idle');
    this._emit('end', { technique: this.technique });
  }

  /** Pauzeer het afspelen (ook de leestijd op een stap). */
  pause() {
    if (this.status !== 'playing') return;
    if (this._hold) { clearTimeout(this._hold.timer); this._hold.left = Math.max(0, this._hold.left - (performance.now() - this._hold.t0)); }
    if (this.actor) this.actor.pause();
    this._setStatus('paused');
    this._emit('pause', { technique: this.technique });
  }

  _resume() {
    if (this.actor) this.actor.resume();
    if (this._hold) this._armHold();
    this._setStatus('playing');
    this._emit('play', { technique: this.technique, restart: false });
  }

  /** Volgende stap: de animatie loopt door tot de stap (zonder effecten) en stopt daar. */
  async next() {
    if (this.mode !== 'anime' || !this.actor) return;
    const steps = this.data[this.technique].steps;
    const k = this._shown || this._frame == null ? this.stepIndex + 1 : this._nextFrom(this._frame);
    if (k >= steps.length) return;
    return this._moveTo(k, !prefersReducedMotion());
  }

  /** Vorige stap (direct, zonder animatie). */
  prev() {
    if (this.mode !== 'anime' || !this.actor) return;
    const k = this._shown ? this.stepIndex - 1 : this.stepIndex;
    if (k < 0) return;
    return this._moveTo(k, false);
  }

  /** Ga direct naar een stap (index vanaf 0) en toon de aantekeningen. */
  goTo(stepIndex) {
    if (this.mode !== 'anime') return;
    const k = clamp(Math.round(stepIndex) || 0, 0, this.data[this.technique].steps.length - 1);
    return this._moveTo(k, false);
  }

  /** Kies een andere techniek. opts.play: direct afspelen (niet bij minder beweging). */
  setTechnique(name, opts = {}) {
    if (!this.data[name]) { console.warn('[blueprint] onbekende techniek:', name); return this; }
    if (!this.names.includes(name)) this.names.push(name);
    this._cancel();
    this._setStatus('idle');
    this.technique = name;
    this._frame = null;
    this.stepIndex = this._impactStep();
    this._renderTechnique();
    if (this.mode === 'anime' && this.actor) {
      this.actor.resume();
      this._pose(this.stepIndex);
      this._showStep(this.stepIndex, { silent: true });
    } else this._showStep(this.mode === 'photo' ? 0 : this.stepIndex, { silent: true, noMarks: this.mode !== 'photo' });
    this._emit('technique', { technique: name, data: this.data[name] });
    if (opts.play && this.mode === 'anime' && !prefersReducedMotion()) this.play({ restart: true });
    return this;
  }

  /** 'anime' (getekend) of 'photo' (de echte foto met de drie aantekeningen). */
  setMode(mode) {
    if (mode !== 'anime' && mode !== 'photo') return this;
    if (!this.modes.includes(mode)) this.modes.push(mode);
    if (mode === this.mode) return this;
    this._cancel();
    this._setStatus('idle');
    this.mode = mode;
    this._applyMode();
    this._emit('mode', { mode });
    return this;
  }

  setSlow(on) {
    this.slow = !!on;
    if (this.actor) this.actor.timeScale = this.slow ? this.options.slowScale : 1;
    this.btn.slow.setAttribute('aria-pressed', String(this.slow));
    return this;
  }

  setStepMode(on) {
    this.stepMode = !!on;
    this.btn.stepMode.setAttribute('aria-pressed', String(this.stepMode));
    return this;
  }

  /** Actor-opties wijzigen, bv. set({ filter: 'ink' }) of set({ flip: true }). */
  set(actorOptions) {
    Object.assign(this.options, actorOptions);
    if (this.actor) { this.actor.set(actorOptions); this._position(); }
    return this;
  }

  /** Lijnen en rondjes opnieuw plaatsen (na een eigen layoutwijziging van de pagina). */
  refresh() { this._layout(); return this; }

  destroy() {
    this._destroyed = true;
    this._cancel();
    if (this._ro) this._ro.disconnect();
    if (this._io) this._io.disconnect();
    if (this._offReduced) this._offReduced();
    if (this.effects) { this.effects.bind(this.actor, null); if (this._ownEffects) this.effects.destroy(); }
    if (this.actor) this.actor.destroy();
    this._handlers.clear();
    this.root.classList.remove('bp', 'bp--ready', 'bp--calm', 'bp--moving');
    this.root.removeAttribute('data-layout'); this.root.removeAttribute('data-mode');
    this.root.replaceChildren();
  }

  // ---------- opbouw ----------

  _build() {
    const o = this.options, root = this.root, id = this._uid;
    root.classList.add('bp');
    root.replaceChildren();

    // kiezers
    this.top = el('div', 'bp-top');
    this.tabs = el('div', 'bp-tabs');
    this.tabs.setAttribute('role', 'group'); this.tabs.setAttribute('aria-label', 'Techniek');
    this.modeSwitch = el('div', 'bp-modes');
    this.modeSwitch.setAttribute('role', 'group'); this.modeSwitch.setAttribute('aria-label', 'Weergave');
    this.modeBtns = {};
    for (const [mode, text] of [['anime', 'Getekend'], ['photo', 'Foto']]) {
      const b = this._button(text, 'bp-btn bp-seg', () => this.setMode(mode));
      this.modeBtns[mode] = b; this.modeSwitch.append(b);
    }
    this.top.append(this.tabs, this.modeSwitch);

    this.lede = el('p', 'bp-lede');

    // podium
    this.body = el('div', 'bp-body');
    this.fig = el('figure', 'bp-fig');
    this.stage = el('div', 'bp-stage');
    this.canvas = el('canvas', 'bp-canvas');
    this.canvas.setAttribute('aria-hidden', 'true');
    this.photo = el('img', 'bp-photo');
    this.photo.alt = PHOTO.alt; this.photo.width = PHOTO.w; this.photo.height = PHOTO.h; this.photo.decoding = 'async';
    this.photo.hidden = true;
    this.photo.addEventListener('load', () => this._position());
    // verbindingslijnen binnen het podium lopen áchter het personage langs
    this.back = svg('svg', 'bp-back');
    this.back.setAttribute('aria-hidden', 'true'); this.back.setAttribute('focusable', 'false');
    this.stage.append(this.back, this.canvas, this.photo);
    this.caption = el('figcaption', 'bp-caption');
    this.fig.append(this.stage, this.caption);

    // bediening
    this.controls = el('div', 'bp-controls');
    this.controls.setAttribute('role', 'group'); this.controls.setAttribute('aria-label', 'Animatie bedienen');
    this.btn = {
      play: this._button('Speel af', 'bp-btn bp-btn--main', () => (this.status === 'playing' ? this.pause() : this.play())),
      prev: this._button('Vorige stap', 'bp-btn', () => this.prev()),
      next: this._button('Volgende stap', 'bp-btn', () => this.next()),
      again: this._button('Opnieuw', 'bp-btn', () => this.play({ restart: true })),
      slow: this._button('Vertraagd', 'bp-btn bp-toggle', () => this.setSlow(!this.slow)),
      stepMode: this._button('Stap voor stap', 'bp-btn bp-toggle', () => this.setStepMode(!this.stepMode)),
    };
    this.btn.slow.setAttribute('aria-pressed', String(this.slow));
    this.btn.stepMode.setAttribute('aria-pressed', String(this.stepMode));
    this.btn.stepMode.title = 'Wacht op elke stap tot je op Volgende stap drukt';
    const row1 = el('div', 'bp-row'), row2 = el('div', 'bp-row bp-row--opts');
    row1.append(this.btn.play, this.btn.prev, this.btn.next, this.btn.again);
    row2.append(this.btn.slow, this.btn.stepMode);
    this.controls.append(row1, row2);

    // uitleg
    this.panel = el('div', 'bp-panel');
    this.stepNav = el('div', 'bp-steps');
    this.stepNav.setAttribute('role', 'group'); this.stepNav.setAttribute('aria-label', 'Stappen');
    this.title = el(hTag(o.headingLevel), 'bp-title');
    this.title.id = id + '-title';
    this.title.setAttribute('aria-live', 'polite');
    this.lists = el('div', 'bp-lists');
    this.closing = el('p', 'bp-closing');
    this.panel.append(this.stepNav, this.title, this.lists, this.closing);

    // lijnen en rondjes over podium + uitleg
    this.overlay = el('div', 'bp-overlay');
    this.overlay.setAttribute('aria-hidden', 'true');
    this.svg = svg('svg', 'bp-lines');
    this.svg.setAttribute('focusable', 'false');
    this.marks = el('div', 'bp-marks');
    this.overlay.append(this.svg, this.marks);

    this.body.append(this.fig, this.controls, this.panel, this.overlay);
    root.append(this.top, this.lede, this.body);
  }

  _button(text, cls, fn) {
    const b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', () => { if (b.getAttribute('aria-disabled') !== 'true') fn(); });
    return b;
  }

  _renderTechnique() {
    const t = this.data[this.technique];
    // techniekkiezer
    this.tabs.replaceChildren();
    this.tabs.hidden = this.names.length < 2;
    for (const name of this.names) {
      const b = this._button(this.data[name].title, 'bp-btn bp-seg', () => { if (name !== this.technique || this.mode !== 'anime') { if (this.mode !== 'anime') this.setMode('anime'); this.setTechnique(name, { play: true }); } else this.play({ restart: true }); });
      b.setAttribute('aria-pressed', String(name === this.technique && this.mode === 'anime'));
      b.dataset.technique = name;
      this.tabs.append(b);
    }
    this.modeSwitch.hidden = this.modes.length < 2;
    this.top.hidden = this.tabs.hidden && this.modeSwitch.hidden;
    this._renderPanel();
    void t;
  }

  /** Uitleg voor de huidige weergave: één <ol> per stap, alleen de actieve is zichtbaar. */
  _renderPanel() {
    const photo = this.mode === 'photo';
    const t = this.data[this.technique];
    const steps = this.steps;
    this.lede.replaceChildren();
    if (photo) this.lede.hidden = true;
    else {
      this.lede.hidden = false;
      const strong = el('strong', 'bp-name', t.title);
      this.lede.append(strong, el('span', 'bp-sub', t.sub), el('span', 'bp-intro', t.intro));
    }
    this.stepNav.replaceChildren();
    this.stepNav.hidden = photo || steps.length < 2;
    this.stepBtns = steps.map((s, i) => {
      const b = this._button(String(i + 1), 'bp-step', () => this.goTo(i));
      b.setAttribute('aria-label', `Stap ${i + 1}: ${s.title}`);
      this.stepNav.append(b);
      return b;
    });
    this.lists.replaceChildren();
    this.ols = steps.map((s, i) => {
      const ol = el('ol', 'bp-notes');
      ol.setAttribute('aria-labelledby', this.title.id);
      ol.hidden = true;
      for (const n of s.notes) {
        const li = el('li', 'bp-note');
        li.tabIndex = 0;
        li.dataset.n = n.n;
        li.append(el('span', 'bp-num', String(n.n)));
        const txt = el('span', 'bp-text', n.text);
        li.append(txt);
        if (n.check) { txt.append(' '); txt.append(el('span', 'bp-check', CHECK_LABEL)); }
        const hot = (on) => () => this._hot(on ? n.n : null);
        li.addEventListener('mouseenter', hot(true)); li.addEventListener('mouseleave', hot(false));
        li.addEventListener('focus', hot(true)); li.addEventListener('blur', hot(false));
        ol.append(li);
      }
      this.lists.append(ol);
      void i;
      return ol;
    });
    this.closing.hidden = !photo;
    this.closing.textContent = photo ? PHOTO.closing : '';
  }

  _applyMode() {
    const photo = this.mode === 'photo';
    this.root.dataset.mode = this.mode;
    for (const [mode, b] of Object.entries(this.modeBtns)) b.setAttribute('aria-pressed', String(mode === this.mode));
    this.tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(!photo && b.dataset.technique === this.technique)));
    this.canvas.hidden = photo;
    this.photo.hidden = !photo;
    this.controls.hidden = photo;
    if (photo && !this.photo.getAttribute('src')) this.photo.src = String(this.options.photoUrl || new URL('../../assets/img/' + PHOTO.src, import.meta.url));
    const cap = photo ? PHOTO.caption : this.options.caption;
    this.caption.hidden = !cap;
    this.caption.textContent = cap || '';
    this._renderPanel();
    if (photo) { this._hide(); this._showStep(0, { silent: true }); }
    else {
      this.stepIndex = clamp(this.stepIndex, 0, this.data[this.technique].steps.length - 1);
      if (this.actor) { this.actor.resume(); this._pose(this.stepIndex); this._showStep(this.stepIndex, { silent: true }); }
      else this._showStep(this.stepIndex, { silent: true, noMarks: true });
    }
  }

  // ---------- afspelen ----------

  _impactStep() {
    const t = this.data[this.technique];
    const def = this.sprites ? this.sprites.manifest.animations[t.anim] : null;
    let i = def && def.impact != null ? t.steps.findIndex((s) => s.frame === def.impact) : -1;
    if (i < 0) i = Math.min(1, t.steps.length - 1);
    return i;
  }

  _nextFrom(frame) {
    const steps = this.data[this.technique].steps;
    const i = steps.findIndex((s) => s.frame > frame);
    return i < 0 ? steps.length : i;
  }

  _cancel() {
    const token = ++this._token;
    if (this._hold) { clearTimeout(this._hold.timer); const h = this._hold; this._hold = null; h.resolve(false); }
    this._bindFx(false);
    return token;
  }

  _wait(ms) {
    return new Promise((resolve) => {
      this._hold = { left: ms, resolve, timer: 0, t0: 0 };
      this._armHold();
    });
  }
  _armHold() {
    const h = this._hold;
    h.t0 = performance.now();
    h.timer = setTimeout(() => { if (this._hold === h) this._hold = null; h.resolve(true); }, h.left);
  }

  _bindFx(on) {
    if (!this.effects || !this.actor) return;
    if (on === !!this._fxOn) return;
    this._fxOn = on;
    this.effects.bind(this.actor, on ? this._preset : null);
  }

  _pose(k) {
    const t = this.data[this.technique];
    if (!this.actor || !this.actor.has(t.anim)) return;
    this._frame = t.steps[k].frame;
    this.actor.pose(t.anim, this._frame);
  }

  async _moveTo(k, animate) {
    const t = this.data[this.technique], actor = this.actor;
    if (!actor) return;
    const token = this._cancel();
    actor.resume();
    const target = t.steps[k].frame;
    const cur = actor.current;
    if (cur && cur.anim === t.anim && this._frame != null && cur.index > this._frame) this._frame = cur.index;   // midden in een beweging gestopt
    if (animate && this._frame != null && target > this._frame) {
      this._hide();
      this._setStatus('idle');
      actor.timeScale = this.slow ? this.options.slowScale : 1;
      await actor.play(t.anim, { from: this._frame + 1, to: target, blendMs: 0 });
      if (token !== this._token) return;
    }
    this._frame = target;
    actor.pose(t.anim, target);
    this._setStatus('idle');
    this._showStep(k);
  }

  _setStatus(status) {
    this.status = status;
    this.btn.play.textContent = status === 'playing' ? 'Pauze' : 'Speel af';
    this.root.dataset.status = status;
    this._syncButtons();
  }

  _syncButtons() {
    if (this.mode !== 'anime') return;
    const n = this.data[this.technique].steps.length;
    const atFirst = this._shown && this.stepIndex <= 0;
    const atLast = this._shown && this.stepIndex >= n - 1;
    this.btn.prev.setAttribute('aria-disabled', String(atFirst));
    this.btn.next.setAttribute('aria-disabled', String(atLast));
  }

  // ---------- aantekeningen ----------

  _hide() {
    this._shown = false;
    this._items = [];
    this.svg.replaceChildren(); this.back.replaceChildren();
    this.marks.replaceChildren();
    this.root.classList.add('bp--moving');
    this._syncButtons();
  }

  _showStep(k, opts = {}) {
    const steps = this.steps;
    const step = steps[k];
    if (!step) return;
    const photo = this.mode === 'photo';
    if (!photo) this.stepIndex = k;
    const titleText = photo ? step.title : `Stap ${k + 1} van ${steps.length}: ${step.title}`;
    if (this.title.textContent !== titleText) this.title.textContent = titleText;
    this.ols.forEach((ol, i) => { ol.hidden = i !== k; });
    (this.stepBtns || []).forEach((b, i) => { if (i === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    this.root.classList.remove('bp--moving');
    this.svg.replaceChildren(); this.back.replaceChildren();
    this.marks.replaceChildren();
    this._items = [];
    this._shown = !opts.noMarks;
    if (!opts.noMarks) {
      step.notes.forEach((note, i) => {
        const g = svg('g', 'bp-link');
        g.style.setProperty('--bp-i', i);
        const conn = svg('path', 'bp-conn'), halo = svg('path', 'bp-halo'), leader = svg('path', 'bp-leader'), dot = svg('circle', 'bp-dot');
        for (const p of [conn, halo, leader]) p.setAttribute('pathLength', '1');
        const connIn = svg('path', 'bp-conn');
        connIn.setAttribute('pathLength', '1'); connIn.style.setProperty('--bp-i', i);
        this.back.append(connIn);
        g.append(conn, halo, leader, dot);
        this.svg.append(g);
        const mark = el('span', 'bp-mark', String(note.n));
        mark.style.setProperty('--bp-i', i);
        mark.addEventListener('mouseenter', () => this._hot(note.n));
        mark.addEventListener('mouseleave', () => this._hot(null));
        mark.addEventListener('click', () => this._hot(note.n));
        this.marks.append(mark);
        const li = this.ols[k].children[i];
        this._items.push({ note, g, conn, connIn, halo, leader, dot, mark, li, num: li.querySelector('.bp-num') });
      });
      this._layout();
    }
    this._syncButtons();
    if (!opts.silent) this._emit('step', { index: k, step, technique: photo ? null : this.technique, frame: step.frame ?? null, mode: this.mode });
  }

  _hot(n) {
    for (const it of this._items) {
      const on = n != null && it.note.n === n;
      it.g.classList.toggle('bp-hot', on); it.connIn.classList.toggle('bp-hot', on); it.mark.classList.toggle('bp-hot', on); it.li.classList.toggle('bp-hot', on);
    }
    if (n == null) this.lists.querySelectorAll('.bp-hot').forEach((li) => li.classList.remove('bp-hot'));
  }

  _calm() { this.root.classList.toggle('bp--calm', prefersReducedMotion()); }

  _layout() {
    if (this._destroyed) return;
    const side = this.root.clientWidth >= this.options.breakpoint;
    const layout = side ? 'side' : 'stack';
    if (this.root.dataset.layout !== layout) this.root.dataset.layout = layout;
    this._position();
  }

  /** Punt uit de gegevens → CSS-px t.o.v. het podium. */
  _point(p) {
    const W = this.stage.clientWidth, H = this.stage.clientHeight;
    if (this.mode === 'photo') return { x: (p[0] / PHOTO.w) * W, y: (p[1] / PHOTO.h) * H };
    const a = this.actor;
    if (!a) return null;
    const base = a.pointFor(this.data[this.technique].anim, 'support');   // het manifest-anker op het canvas
    const sign = a.options.flip ? -1 : 1;
    return { x: base.x + sign * p[0] * a.scale, y: base.y + p[1] * a.scale };
  }

  _position() {
    if (!this._items.length) return;
    const b = this.body.getBoundingClientRect(), s = this.stage.getBoundingClientRect();
    if (!s.width || !s.height) return;
    const ox = s.left - b.left, oy = s.top - b.top;
    const side = this.root.dataset.layout === 'side';
    const r = (this._items[0].mark.offsetWidth || 28) / 2;
    const line = (x1, y1, x2, y2) => `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
    for (const it of this._items) {
      const A = this._point(it.note.at), M0 = this._point(it.note.m || it.note.at);
      if (!A || !M0) continue;
      const M = { x: clamp(M0.x, r + 2, s.width - r - 2), y: clamp(M0.y, r + 2, s.height - r - 2) };
      const ax = ox + A.x, ay = oy + A.y, mx = ox + M.x, my = oy + M.y;
      it.mark.style.left = (mx - r).toFixed(1) + 'px';
      it.mark.style.top = (my - r).toFixed(1) + 'px';
      let dx = ax - mx, dy = ay - my, len = Math.hypot(dx, dy) || 1;
      const d = len > r ? line(mx + (dx / len) * r, my + (dy / len) * r, ax, ay) : '';
      it.leader.setAttribute('d', d); it.halo.setAttribute('d', d);
      it.dot.setAttribute('cx', ax.toFixed(1)); it.dot.setAttribute('cy', ay.toFixed(1));
      if (side && it.num) {
        const nb = it.num.getBoundingClientRect();
        const ex = nb.left - b.left, ey = nb.top - b.top + nb.height / 2;
        const gap = ex - (ox + s.width);
        const kx = gap > 12 ? ox + s.width + Math.min(18, gap / 2) : ex - 10;
        dx = kx - mx; dy = ey - my; len = Math.hypot(dx, dy) || 1;
        const sx = mx + (dx / len) * r, sy = my + (dy / len) * r;
        const edge = ox + s.width;                      // rechterrand van het podium
        if (this.mode === 'anime' && sx < edge && kx > edge) {
          // binnen het podium achter het personage langs, daarbuiten in de laag erboven
          const t = (edge - sx) / (kx - sx), cy = sy + (ey - sy) * t;
          it.connIn.setAttribute('d', line(sx - ox, sy - oy, edge - ox, cy - oy));
          it.conn.setAttribute('d', `${line(edge, cy, kx, ey)}L${ex.toFixed(1)} ${ey.toFixed(1)}`);
        } else {
          it.connIn.setAttribute('d', '');
          it.conn.setAttribute('d', `${line(sx, sy, kx, ey)}L${ex.toFixed(1)} ${ey.toFixed(1)}`);
        }
        it.conn.removeAttribute('visibility');
      } else {
        it.conn.setAttribute('d', ''); it.connIn.setAttribute('d', '');
        it.conn.setAttribute('visibility', 'hidden');
      }
    }
  }
}

export default FightBlueprint;
