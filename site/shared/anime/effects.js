// OB Gym — anime effects engine.
// Programmatische, herbruikbare effecten zonder afbeeldingen. Documentatie: docs/ANIME_ENGINE.md
//
// Eén Effects-instantie hoort bij één container (position: relative). Ze maakt
// twee canvaslagen (achter en vóór het personage) en een DOM-laag voor
// typografie. Alle canvaseffecten delen één requestAnimationFrame-lus die
// stopt zodra er niets meer actief is.

import { prefersReducedMotion, onReducedMotionChange, parseColor } from './engine.js';

const TAU = Math.PI * 2;
const rad = (deg) => (deg * Math.PI) / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const easeOut = (t) => 1 - (1 - t) * (1 - t) * (1 - t);
const FLASH_GAP_MS = 400;          // nooit meer dan 2,5 flitsen per seconde
const FLASH_MAX_ALPHA = 0.6;

const DEFAULT_PALETTE = { primary: '#e11d2e', secondary: '#2f6bff', accent: '#ffb020', light: '#ffffff', dark: '#060b18', ink: '#0d0d0d', paper: '#ffffff' };

function rgba(color, alpha) {
  const c = parseColor(color);
  return `rgba(${c[0]},${c[1]},${c[2]},${clamp(alpha * c[3], 0, 1)})`;
}

function makeHandle(stop) {
  let resolve;
  const done = new Promise((r) => { resolve = r; });
  const handle = { done, active: true, stop: () => { if (handle.active) stop(); return handle; }, then: (a, b) => done.then(a, b), _finish: () => { if (handle.active) { handle.active = false; resolve(); } } };
  return handle;
}
const NOOP = () => { const h = makeHandle(() => {}); h._finish(); return h; };

export class Effects {
  /**
   * @param {HTMLElement} container  element waar het personage in staat; krijgt position: relative als het static is
   * @param {{actor?:object, palette?:object, intensity?:number, shakeTarget?:HTMLElement, backZ?:number, frontZ?:number, maxDpr?:number}} [options]
   */
  constructor(container, options = {}) {
    this.container = container;
    this.actor = options.actor || null;
    this.intensity = options.intensity ?? 1;
    this.enabled = options.enabled ?? true;
    this.palette = { ...DEFAULT_PALETTE, ...(options.palette || {}) };
    this.shakeTarget = options.shakeTarget || container;
    this.maxDpr = options.maxDpr ?? 2;
    this.width = 0; this.height = 0; this.dpr = 1;
    this._entries = []; this._raf = 0; this._lastT = 0; this._lastFlash = -1e9;
    this._visible = true; this._destroyed = false; this._bindings = new Map(); this._slow = null;
    this._tick = this._tick.bind(this);

    if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
    const layer = (tag, z, cls) => {
      const el = document.createElement(tag);
      el.className = cls;
      el.setAttribute('aria-hidden', 'true');
      el.style.cssText = `position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:${z};`;
      return el;
    };
    this.back = layer('canvas', options.backZ ?? 0, 'anime-fx anime-fx-back');
    this.front = layer('canvas', options.frontZ ?? 3, 'anime-fx anime-fx-front');
    this.dom = layer('div', (options.frontZ ?? 3) + 1, 'anime-fx anime-fx-dom');
    this.dom.style.overflow = 'hidden';
    container.prepend(this.back);
    container.append(this.front, this.dom);
    this._ctx = { back: this.back.getContext('2d'), front: this.front.getContext('2d') };

    this._ro = new ResizeObserver((entries) => { const r = entries[0].contentRect; this._resize(r.width, r.height); });
    this._ro.observe(container);
    this._resize(container.clientWidth, container.clientHeight);
    this._io = new IntersectionObserver((entries) => { this._visible = entries[entries.length - 1].isIntersecting; this._kick(); });
    this._io.observe(container);
    this._onVis = () => this._kick();
    document.addEventListener('visibilitychange', this._onVis);
    this._offReduced = onReducedMotionChange(() => { if (prefersReducedMotion()) this._calm(); this._kick(true); });
  }

  // ---------- algemeen ----------

  /** Vervang (een deel van) het palet. Effecten accepteren paletsleutels als kleur: color: 'primary'. */
  setPalette(palette) { Object.assign(this.palette, palette); this._entries.forEach((e) => e.repaint && e.repaint()); this._kick(true); return this; }

  /** Zet een punt van het actor-canvas om naar coördinaten van de container. */
  fromActor(point, actor = this.actor) {
    if (!actor || !point) return point;
    const a = actor.canvas.getBoundingClientRect(), c = this.container.getBoundingClientRect();
    return { x: point.x + a.left - c.left - this.container.clientLeft, y: point.y + a.top - c.top - this.container.clientTop };
  }

  /** Stop alle lopende effecten. */
  clear() { [...this._entries].forEach((e) => e.kill()); this._kick(true); return this; }

  destroy() {
    this._destroyed = true;
    this.clear();
    this._bindings.forEach((off) => off()); this._bindings.clear();
    cancelAnimationFrame(this._raf);
    this._ro.disconnect(); this._io.disconnect(); this._offReduced();
    document.removeEventListener('visibilitychange', this._onVis);
    this.back.remove(); this.front.remove(); this.dom.remove();
  }

  /** True als de rAF-lus op dit moment draait (handig voor metingen). */
  get running() { return !!this._raf; }

  // ---------- de effecten ----------

  /**
   * Speed lines. mode 'radial' (focuslijnen rond een punt) of 'parallel' (strepen in een richting).
   * opts: x, y, mode, angle, spread (graden, radiaal), count, color, width, inner, length, duration, delay, intensity, layer
   */
  speedLines(opts = {}) {
    const o = this._opts(opts, { mode: 'radial', angle: 0, spread: 360, count: 28, color: 'light', width: 1, duration: 320, layer: 'front', alpha: 0.9 });
    if (!o) return NOOP();
    const count = Math.round(o.count * clamp(o.k, 0.3, 1.5));
    let seedAt = -1, lines = [];
    return this._add({
      layer: o.layer, delay: o.delay, duration: o.duration,
      draw: (ctx, p, t) => {
        const cx = o.x ?? this.width / 2, cy = o.y ?? this.height / 2;
        const far = Math.hypot(Math.max(cx, this.width - cx), Math.max(cy, this.height - cy));
        const a = rad(o.angle);
        const frame = Math.floor(t / 48);
        if (frame !== seedAt) {
          seedAt = frame; lines = [];
          for (let i = 0; i < count; i++) lines.push({ u: Math.random(), v: Math.random(), w: Math.random(), q: Math.random() });
        }
        ctx.globalAlpha = o.alpha * (1 - p * p);
        ctx.fillStyle = o.color;
        ctx.beginPath();
        if (o.mode === 'parallel') {
          const band = o.band ?? Math.min(this.height, 360) * 0.9;
          const len = o.length ?? this.width * 0.55;
          const cos = Math.cos(a), sin = Math.sin(a);
          for (const l of lines) {
            const off = (l.u - 0.5) * band, along = (l.v - 0.5) * this.width * 0.9 + (p - 0.3) * len * 0.5;
            const L = len * (0.35 + l.w * 0.65), W = (0.6 + l.q * 2.2) * o.width * (0.6 + o.k * 0.4);
            const x0 = cx + cos * (along - L / 2) - sin * off, y0 = cy + sin * (along - L / 2) + cos * off;
            const x1 = cx + cos * (along + L / 2) - sin * off, y1 = cy + sin * (along + L / 2) + cos * off;
            ctx.moveTo(x0, y0); ctx.lineTo(x1 - sin * W, y1 + cos * W); ctx.lineTo(x1 + sin * W, y1 - cos * W); ctx.closePath();
          }
        } else {
          const inner = (o.inner ?? Math.min(this.width, this.height) * 0.24) * (1 + p * 0.25);
          const spread = rad(o.spread);
          for (const l of lines) {
            const ang = a + (l.u - 0.5) * spread;
            const r0 = inner * (0.85 + l.v * 0.7), r1 = o.length ? r0 + o.length * (0.5 + l.w) : far * 1.05;
            const half = (0.004 + l.q * 0.012) * o.width * (0.6 + o.k * 0.4);
            ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
            ctx.lineTo(cx + Math.cos(ang - half) * r1, cy + Math.sin(ang - half) * r1);
            ctx.lineTo(cx + Math.cos(ang + half) * r1, cy + Math.sin(ang + half) * r1);
            ctx.closePath();
          }
        }
        ctx.fill();
      },
    });
  }

  /** Motion trail: laat de actor zijn vorige frames vervaagd meetekenen. opts: actor, count, alpha, color, duration (0 = blijvend), delay */
  motionTrail(opts = {}) {
    const o = this._opts(opts, { count: 3, alpha: 0.3, color: null, duration: 900 }, { allowReduced: false });
    const actor = (opts.actor || this.actor);
    if (!o || !actor) return NOOP();
    const prev = actor.options.trail;
    const restore = () => { if (actor.options.trail === mine) actor.options.trail = prev && prev._fx ? null : prev; };
    const mine = { count: o.count, alpha: clamp(o.alpha * o.k, 0, 0.8), color: opts.color ? o.color : null, _fx: true };
    const apply = () => { actor.options.trail = mine; };
    if (!o.duration) { apply(); const h = makeHandle(() => { restore(); h._finish(); }); return h; }
    return this._add({ delay: o.delay, duration: o.duration, start: apply, end: restore });
  }

  /** Shockwave: uitdijende ringen. opts: x, y, radius, rings, width, color, squash (0-1 = ellips), angle, duration, delay, intensity, layer */
  shockwave(opts = {}) {
    const o = this._opts(opts, { radius: 140, rings: 2, width: 6, color: 'light', squash: 1, angle: 0, duration: 420, layer: 'front', alpha: 0.9 });
    if (!o) return NOOP();
    return this._add({
      layer: o.layer, delay: o.delay, duration: o.duration,
      draw: (ctx, p) => {
        const cx = o.x ?? this.width / 2, cy = o.y ?? this.height / 2;
        ctx.translate(cx, cy); ctx.rotate(rad(o.angle)); ctx.scale(1, o.squash);
        ctx.strokeStyle = o.color;
        for (let i = 0; i < o.rings; i++) {
          const q = clamp(p * (1 + i * 0.28) - i * 0.16, 0, 1);
          if (q <= 0 || q >= 1) continue;
          const e = easeOut(q);
          ctx.globalAlpha = o.alpha * (1 - q) * (1 - i * 0.25);
          ctx.lineWidth = Math.max(0.5, o.width * (1 - e * 0.85));
          ctx.beginPath(); ctx.arc(0, 0, Math.max(1, o.radius * (0.6 + o.k * 0.4) * e), 0, TAU); ctx.stroke();
        }
      },
    });
  }

  /**
   * Korte flits. Standaard een zachte gloed rond het punt (nooit volledig wit over het hele vlak).
   * opts: x, y, radius, color, alpha (max 0,6), invert (keert de laag eronder om binnen een cirkel), duration, delay, intensity
   */
  impactFlash(opts = {}) {
    const o = this._opts(opts, { color: 'light', alpha: 0.5, duration: 140, invert: false, layer: 'front' }, { flash: true });
    if (!o) return NOOP();
    const alpha = Math.min(FLASH_MAX_ALPHA, o.alpha * o.k);
    if (o.invert) return this._invert(o, alpha);
    return this._add({
      layer: o.layer, delay: o.delay, duration: o.duration,
      draw: (ctx, p) => {
        const cx = o.x ?? this.width / 2, cy = o.y ?? this.height / 2;
        const r = o.radius ?? Math.max(this.width, this.height) * 0.75;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        const a = alpha * (1 - p * p);
        g.addColorStop(0, rgba(o.color, a)); g.addColorStop(0.35, rgba(o.color, a * 0.55)); g.addColorStop(1, rgba(o.color, 0));
        ctx.fillStyle = g; ctx.fillRect(0, 0, this.width, this.height);
      },
    });
  }

  /** Stofwolkjes bij de voeten. opts: x, y, count, color, size, spread (px), angle (richting van wegdrijven), duration, delay, intensity, layer */
  dust(opts = {}) {
    const o = this._opts(opts, { count: 7, color: 'light', size: 14, spread: 46, angle: -90, duration: 620, layer: 'front', alpha: 0.5 });
    if (!o) return NOOP();
    const n = Math.round(o.count * clamp(o.k, 0.4, 1.5));
    const a = rad(o.angle);
    const puffs = Array.from({ length: n }, (_, i) => {
      const side = i % 2 ? 1 : -1;
      return { dx: side * rnd(0.15, 1) * o.spread, vy: rnd(0.2, 0.9), r: rnd(0.5, 1.1) * o.size, d: rnd(0, 0.25) };
    });
    return this._add({
      layer: o.layer, delay: o.delay, duration: o.duration,
      draw: (ctx, p) => {
        const cx = o.x ?? this.width / 2, cy = o.y ?? this.height * 0.9;
        ctx.fillStyle = o.color;
        for (const f of puffs) {
          const q = clamp((p - f.d) / (1 - f.d), 0, 1);
          if (q <= 0) continue;
          const e = easeOut(q);
          ctx.globalAlpha = o.alpha * (1 - q) * (1 - q);
          const x = cx + f.dx * e + Math.cos(a) * o.spread * 0.5 * f.vy * e;
          const y = cy + Math.sin(a) * o.spread * 0.6 * f.vy * e - f.r * 0.3;
          ctx.beginPath(); ctx.arc(x, y, f.r * (0.45 + e * 0.9), 0, TAU); ctx.fill();
        }
      },
    });
  }

  /**
   * Zwevende deeltjes (blijvend; handle.stop() laat ze uitfaden).
   * opts: count, color (of colors: []), size [min,max], speed (px/s), angle (drijfrichting), twinkle (0-1), layer, intensity, alpha
   */
  particles(opts = {}) {
    const o = this._opts(opts, { count: 40, color: 'light', size: [1, 3], speed: 16, angle: -90, twinkle: 0.6, layer: 'back', alpha: 0.7 }, { persistent: true });
    if (!o) return NOOP();
    const n = Math.round(o.count * clamp(o.k, 0.2, 1.5));
    const colors = (opts.colors || [opts.color || 'light']).map((c) => this._color(c));
    const a = rad(o.angle), sz = Array.isArray(o.size) ? o.size : [o.size, o.size];
    const items = Array.from({ length: n }, () => ({ u: Math.random(), v: Math.random(), r: rnd(sz[0], sz[1]), s: rnd(0.4, 1.4), ph: rnd(TAU), c: colors[Math.floor(rnd(colors.length))], wob: rnd(6, 22) }));
    let time = 0;
    return this._add({
      layer: o.layer, delay: o.delay, duration: Infinity, still: prefersReducedMotion(),
      tick: (dt) => { time += dt / 1000; },
      draw: (ctx, p, t, fade) => {
        const W = this.width + 40, H = this.height + 40;
        for (const it of items) {
          const d = time * o.speed * it.s;
          const x = ((((it.u * W + Math.cos(a) * d + Math.sin(time * 0.6 + it.ph) * it.wob) % W) + W) % W) - 20;
          const y = ((((it.v * H + Math.sin(a) * d) % H) + H) % H) - 20;
          const tw = 1 - o.twinkle * (0.5 + 0.5 * Math.sin(time * 1.7 * it.s + it.ph));
          ctx.globalAlpha = o.alpha * tw * fade;
          ctx.fillStyle = it.c;
          ctx.beginPath(); ctx.arc(x, y, it.r, 0, TAU); ctx.fill();
        }
      },
    });
  }

  /**
   * Energie-aura rond het silhouet van de actor (blijvend, of met duration).
   * opts: actor, color, blur (px), rise (px), flicker (0-1), wisps (aantal opstijgende slierten), duration (0 = blijvend), intensity, layer
   */
  aura(opts = {}) {
    const o = this._opts(opts, { color: 'secondary', blur: 22, rise: 6, flicker: 0.5, wisps: 10, duration: 0, layer: 'back', alpha: 0.85 }, { persistent: !opts.duration, allowReduced: false });
    const actor = opts.actor || this.actor;
    if (!o || !actor) return NOOP();
    let time = 0, off = this.fromActor({ x: 0, y: 0 }, actor);
    const wisps = Array.from({ length: Math.round(o.wisps * clamp(o.k, 0, 1.5)) }, () => ({ u: rnd(-1, 1), ph: Math.random(), s: rnd(0.6, 1.3), h: rnd(0.3, 1) }));
    return this._add({
      layer: o.layer, delay: o.delay, duration: o.duration || Infinity, fadeIn: 260,
      tick: (dt) => { time += dt / 1000; },
      repaint: () => { off = this.fromActor({ x: 0, y: 0 }, actor); },
      draw: (ctx, p, t, fade) => {
        const f = actor.frameInfo();
        if (!f) return;
        const far = (this.width + f.sw * f.scale + 200);
        const fl = 1 - o.flicker * 0.35 * (0.5 + 0.5 * Math.sin(time * 13) * Math.sin(time * 7.3));
        const env = fade * (o.duration ? Math.sin(Math.PI * clamp(p, 0, 1)) ** 0.5 : 1);
        const pass = (blur, alpha, grow, rise) => {
          ctx.save();
          ctx.globalAlpha = clamp(alpha * env * fl, 0, 1);
          ctx.shadowColor = o.color; ctx.shadowBlur = blur * this.dpr * (0.6 + o.k * 0.4);
          ctx.shadowOffsetX = far * this.dpr; ctx.shadowOffsetY = 0;
          ctx.translate(off.x + f.x - far, off.y + f.y - rise);
          ctx.scale((f.flip ? -1 : 1) * f.scale * grow, f.scale * grow * (1 + f.breath));
          ctx.drawImage(f.source, f.sx, 0, f.sw, f.sh, -f.ax, -f.ay, f.sw, f.sh);
          ctx.restore();
        };
        pass(o.blur * 1.6, o.alpha * 0.7, 1.04, o.rise * 1.6);
        pass(o.blur * 0.55, o.alpha, 1.015, o.rise * 0.5);
        if (wisps.length) {
          const bw = f.sw * f.scale * 0.32, bh = f.ay * f.scale;
          ctx.strokeStyle = o.color; ctx.lineCap = 'round';
          for (const w of wisps) {
            const q = (time * 0.55 * w.s + w.ph) % 1;
            const x = off.x + f.x + w.u * bw + Math.sin(q * 6 + w.ph * 9) * 5;
            const y = off.y + f.y - bh * (0.15 + w.h * 0.6) - q * bh * 0.5;
            ctx.globalAlpha = o.alpha * 0.55 * env * Math.sin(Math.PI * q);
            ctx.lineWidth = 1.5 + w.s;
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 10 - 16 * w.s); ctx.stroke();
          }
        }
      },
    });
  }

  /** Camera shake via de CSS-eigenschap `translate` op een element (uitdovend). opts: target, amplitude (px), angle, bias (0-1 langs de hoek), frequency (Hz), duration, delay, intensity */
  cameraShake(opts = {}) {
    const o = this._opts(opts, { amplitude: 9, angle: 0, bias: 0.6, frequency: 34, duration: 280 }, { allowReduced: false });
    if (!o) return NOOP();
    const target = opts.target || this.shakeTarget;
    const a = rad(o.angle), amp = o.amplitude * o.k;
    let step = -1, tx = 0, ty = 0;
    return this._add({
      delay: o.delay, duration: o.duration,
      tick: (dt, t, p) => {
        const s = Math.floor((t / 1000) * o.frequency);
        if (s !== step) {
          step = s;
          const decay = (1 - p) * (1 - p);
          const along = (s % 2 ? -1 : 1) * rnd(0.5, 1) * amp * decay, across = rnd(-1, 1) * amp * decay * (1 - o.bias);
          tx = Math.cos(a) * along * o.bias + (1 - o.bias) * rnd(-1, 1) * amp * decay - Math.sin(a) * across * 0.5;
          ty = Math.sin(a) * along * o.bias + Math.cos(a) * across;
          target.style.translate = `${tx.toFixed(1)}px ${ty.toFixed(1)}px`;
        }
      },
      end: () => { target.style.translate = ''; },
    });
  }

  /** Slow motion: laat actor.timeScale zakken en weer terugkomen. opts: actor, scale (bv. 0.3), duration, rampIn, rampOut (fracties), delay, intensity */
  slowMotion(opts = {}) {
    const o = this._opts(opts, { scale: 0.3, duration: 600, rampIn: 0.12, rampOut: 0.4 }, { allowReduced: false });
    const actor = opts.actor || this.actor;
    if (!o || !actor) return NOOP();
    const target = 1 - (1 - o.scale) * clamp(o.k, 0, 1);
    return this._add({
      delay: o.delay, duration: o.duration,
      start: () => { if (!this._slow) this._slow = { base: actor.timeScale, n: 0 }; this._slow.n++; },
      tick: (dt, t, p) => {
        const env = p < o.rampIn ? p / o.rampIn : p > 1 - o.rampOut ? (1 - p) / o.rampOut : 1;
        actor.timeScale = this._slow.base * lerp(1, target, clamp(env, 0, 1));
      },
      end: () => { if (this._slow && --this._slow.n <= 0) { actor.timeScale = this._slow.base; this._slow = null; } },
    });
  }

  /** Hit-stop: het personage bevriest even op het huidige frame. opts: actor, duration, intensity */
  hitStop(opts = {}) {
    const actor = opts.actor || this.actor;
    if (!actor || !this.enabled || prefersReducedMotion()) return NOOP();
    actor.hitStop((opts.duration ?? 80) * clamp((opts.intensity ?? 1) * this.intensity, 0, 1.5));
    return NOOP();
  }

  /**
   * Dynamische belichting.
   * mode 'spot': radiale lichtvlek (optellend) op een punt; met drift/speed beweegt ze, met duration flitst ze kort.
   * mode 'rim': gekleurde lichtrand langs het silhouet van de actor, aan de kant van `angle`.
   * opts: mode, x, y, radius, color, alpha, angle, width (rim, px), drift (px), speed, flicker, duration (0 = blijvend), delay, intensity, layer
   */
  lighting(opts = {}) {
    const mode = opts.mode || 'spot';
    const o = this._opts(opts, { radius: 260, color: 'primary', alpha: 0.55, angle: -45, width: 4, drift: 0, speed: 0.4, flicker: 0, duration: 0, layer: mode === 'rim' ? 'back' : 'front' }, { persistent: !opts.duration });
    const actor = opts.actor || this.actor;
    if (!o || (mode === 'rim' && !actor)) return NOOP();
    let time = 0, off = actor ? this.fromActor({ x: 0, y: 0 }, actor) : { x: 0, y: 0 };
    const still = prefersReducedMotion();
    return this._add({
      layer: o.layer, delay: o.delay, duration: o.duration || Infinity, fadeIn: o.duration ? 0 : 300,
      still, linked: mode === 'rim' ? actor : null,
      tick: (dt) => { time += dt / 1000; },
      repaint: () => { if (actor) off = this.fromActor({ x: 0, y: 0 }, actor); },
      draw: (ctx, p, t, fade) => {
        const pulse = o.duration ? (1 - p) * (1 - p) : 1;
        const fl = 1 - o.flicker * (0.5 + 0.5 * Math.sin(time * 17) * Math.sin(time * 5.1));
        const a = clamp(o.alpha * o.k * pulse * fl * fade, 0, 0.9);
        if (mode === 'rim') {
          const f = actor.frameInfo();
          if (!f) return;
          const far = this.width + f.sw * f.scale + 200, ang = rad(o.angle);
          ctx.globalAlpha = a / 0.9;
          ctx.shadowColor = o.color; ctx.shadowBlur = 1.5 * this.dpr;
          ctx.shadowOffsetX = (far + Math.cos(ang) * o.width) * this.dpr; ctx.shadowOffsetY = Math.sin(ang) * o.width * this.dpr;
          ctx.translate(off.x + f.x - far, off.y + f.y);
          ctx.scale((f.flip ? -1 : 1) * f.scale, f.scale * (1 + f.breath));
          ctx.drawImage(f.source, f.sx, 0, f.sw, f.sh, -f.ax, -f.ay, f.sw, f.sh);
          return;
        }
        const cx = (o.x ?? this.width / 2) + (o.drift ? Math.cos(time * o.speed * TAU) * o.drift : 0);
        const cy = (o.y ?? this.height / 2) + (o.drift ? Math.sin(time * o.speed * TAU * 0.7) * o.drift * 0.6 : 0);
        const r = o.radius * (o.duration ? 0.7 + 0.5 * easeOut(p) : 1);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, rgba(o.color, a)); g.addColorStop(0.4, rgba(o.color, a * 0.45)); g.addColorStop(1, rgba(o.color, 0));
        ctx.globalCompositeOperation = o.blend || 'lighter';
        ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      },
    });
  }

  /**
   * Manga-impactframe: het personage bevriest, het beeld rond het punt keert om en er verschijnen focuslijnen (~120 ms).
   * opts: x, y, radius, color (lijnen), duration, lines (aantal), freeze (bool), delay, intensity, actor
   */
  mangaImpactFrame(opts = {}) {
    const o = this._opts(opts, { duration: 120, color: 'ink', lines: 36, freeze: true }, { flash: true });
    if (!o) return NOOP();
    const actor = opts.actor || this.actor;
    const run = () => {
      if (o.freeze && actor) actor.hitStop(o.duration);
      this.speedLines({ x: o.x, y: o.y, mode: 'radial', count: o.lines, color: opts.color || 'ink', width: 1.6, inner: o.inner ?? Math.min(this.width, this.height) * 0.2, duration: o.duration + 90, intensity: opts.intensity, alpha: 1 });
    };
    const h = this._invert({ ...o, radius: o.radius ?? Math.min(this.width, this.height) * 0.5 }, 0.85, run);
    return h;
  }

  /**
   * Halftone-raster op het canvas. mode 'burst' (rond een punt, groeit en vervaagt) of 'fill' (verloop over de laag).
   * opts: mode, x, y, radius, color, size (rasterafstand), dot (0-1), angle (rasterhoek), gradientAngle (fill), duration (0 = blijvend), delay, intensity, layer
   */
  halftone(opts = {}) {
    const mode = opts.mode || 'burst';
    const o = this._opts(opts, { radius: 190, color: 'ink', size: 10, dot: 0.95, angle: 45, gradientAngle: 90, duration: mode === 'burst' ? 420 : 0, layer: 'back', alpha: 0.9 }, { persistent: !(opts.duration ?? (mode === 'burst' ? 420 : 0)) });
    if (!o) return NOOP();
    const ra = rad(o.angle), cos = Math.cos(ra), sin = Math.sin(ra);
    let cache = null;
    const paint = (ctx, cx, cy, radius, grow) => {
      const step = o.size, max = (step / 2) * o.dot * Math.SQRT2 * 0.72;
      const ga = rad(o.gradientAngle), gx = Math.cos(ga), gy = Math.sin(ga);
      const R = mode === 'fill' ? Math.hypot(this.width, this.height) / 2 : radius;
      const n = Math.ceil(R / step) + 1;
      const ox = mode === 'fill' ? this.width / 2 : cx, oy = mode === 'fill' ? this.height / 2 : cy;
      const span = mode === 'fill' ? (Math.abs(gx) * this.width + Math.abs(gy) * this.height) / 2 : 1;
      ctx.fillStyle = o.color;
      ctx.beginPath();
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
        const x = ox + (i * cos - j * sin) * step, y = oy + (i * sin + j * cos) * step;
        let f;
        if (mode === 'fill') {
          if (x < -step || y < -step || x > this.width + step || y > this.height + step) continue;
          f = clamp(0.5 + ((x - ox) * gx + (y - oy) * gy) / (2 * span), 0, 1);
          f = clamp((f - (1 - (o.cover ?? 0.6))) / (o.cover ?? 0.6), 0, 1);
        } else {
          const d = Math.hypot(x - cx, y - cy) / radius;
          if (d >= 1) continue;
          f = (1 - d) * grow;
        }
        const r = max * Math.sqrt(clamp(f, 0, 1));
        if (r < 0.35) continue;
        ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU);
      }
      ctx.fill();
    };
    return this._add({
      layer: o.layer, delay: o.delay, duration: o.duration || Infinity, still: !o.duration, fadeIn: 0,
      repaint: () => { cache = null; },
      draw: (ctx, p, t, fade) => {
        const cx = o.x ?? this.width / 2, cy = o.y ?? this.height / 2;
        if (!o.duration) {          // blijvend: één keer renderen, daarna alleen kopiëren
          if (!cache) {
            cache = document.createElement('canvas');
            cache.width = this.back.width; cache.height = this.back.height;
            const g = cache.getContext('2d'); g.scale(this.dpr, this.dpr);
            paint(g, cx, cy, o.radius * (0.6 + o.k * 0.4), 1);
          }
          ctx.globalAlpha = o.alpha * fade;
          ctx.drawImage(cache, 0, 0, this.width, this.height);
          return;
        }
        const e = easeOut(clamp(p * 2.2, 0, 1));
        ctx.globalAlpha = o.alpha * (1 - p * p);
        paint(ctx, cx, cy, o.radius * (0.6 + o.k * 0.4) * (0.5 + e * 0.5), 1);
      },
    });
  }

  /**
   * CSS-hulp: geeft een `background-image`-waarde met een naadloos halftone-raster (SVG als data-URI, geen netwerkverzoek).
   * opts: color, size (px rasterafstand), dot (0-1 vulgraad), angle (0 of 45), opacity
   */
  static halftoneCSS(opts = {}) {
    const { color = '#000', size = 10, dot = 0.5, angle = 45, opacity = 1 } = opts;
    const r = ((size / 2) * clamp(dot, 0.02, 1)).toFixed(2);
    let svg;
    if (angle === 45) {
      const t = +(size * Math.SQRT2).toFixed(3), h = t / 2;
      svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${t}' height='${t}' fill='${color}' fill-opacity='${opacity}'><circle cx='${h}' cy='${h}' r='${r}'/><circle cx='0' cy='0' r='${r}'/><circle cx='${t}' cy='0' r='${r}'/><circle cx='0' cy='${t}' r='${r}'/><circle cx='${t}' cy='${t}' r='${r}'/></svg>`;
    } else {
      svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}' fill='${color}' fill-opacity='${opacity}'><circle cx='${size / 2}' cy='${size / 2}' r='${r}'/></svg>`;
    }
    return `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}")`;
  }
  halftoneCSS(opts = {}) { return Effects.halftoneCSS({ ...opts, color: this._color(opts.color || 'ink') }); }

  /**
   * Parallax: lagen bewegen mee met de aanwijzer en met scrollen (CSS-eigenschap `translate`).
   * opts: layers [{ el, depth }] (standaard alle [data-parallax]-elementen in de container, diepte uit het attribuut),
   *       strength (px bij depth 1), scroll (px per px scroll bij depth 1), pointer (bool), ease, intensity
   */
  parallax(opts = {}) {
    const o = this._opts(opts, { strength: 24, scroll: 0.12, pointer: true, ease: 0.1 }, { persistent: true, allowReduced: false });
    if (!o) return NOOP();
    const layers = (opts.layers || [...this.container.querySelectorAll('[data-parallax]')].map((el) => ({ el, depth: parseFloat(el.dataset.parallax) || 0.5 })))
      .map((l) => ({ el: l.el, depth: l.depth ?? 0.5, x: 0, y: 0 }));
    let nx = 0, ny = 0, sc = 0, rect = null, entry = null;
    const measure = () => { rect = this.container.getBoundingClientRect(); sc = rect.top + rect.height / 2 - innerHeight / 2; };
    const onMove = (e) => {
      if (!rect) measure();
      nx = clamp((e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2), -1, 1);
      ny = clamp((e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2), -1, 1);
      entry.sleeping = false; this._kick();
    };
    const onScroll = () => { measure(); entry.sleeping = false; this._kick(); };
    const handle = this._add({
      delay: o.delay, duration: Infinity, fadeOut: 0,
      start: () => {
        measure();
        if (o.pointer) addEventListener('pointermove', onMove, { passive: true });
        addEventListener('scroll', onScroll, { passive: true });
        addEventListener('resize', onScroll, { passive: true });
      },
      tick: () => {
        let moving = false;
        for (const l of layers) {
          const tx = -nx * l.depth * o.strength * o.k, ty = -ny * l.depth * o.strength * o.k * 0.6 - sc * l.depth * o.scroll;
          l.x = lerp(l.x, tx, o.ease); l.y = lerp(l.y, ty, o.ease);
          if (Math.abs(tx - l.x) + Math.abs(ty - l.y) > 0.1) moving = true;
          l.el.style.translate = `${l.x.toFixed(2)}px ${l.y.toFixed(2)}px`;
        }
        if (!moving) entry.sleeping = true;
      },
      end: () => {
        removeEventListener('pointermove', onMove); removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll);
        for (const l of layers) l.el.style.translate = '';
      },
    });
    entry = handle._entry;
    return handle;
  }

  /**
   * Bewegende geometrische vormen (blijvend). opts: count, kinds ['circle','line','triangle','square'], color/colors, size [min,max],
   * speed (px/s), spin (graden/s), lineWidth, fill (bool), angle (drijfrichting), layer, intensity, alpha
   */
  shapes(opts = {}) {
    const o = this._opts(opts, { count: 9, kinds: ['circle', 'line', 'triangle'], color: 'light', size: [24, 110], speed: 10, spin: 8, lineWidth: 1.5, fill: false, angle: -20, layer: 'back', alpha: 0.5 }, { persistent: true });
    if (!o) return NOOP();
    const colors = (opts.colors || [opts.color || 'light']).map((c) => this._color(c));
    const sz = Array.isArray(o.size) ? o.size : [o.size, o.size], a = rad(o.angle);
    const items = Array.from({ length: Math.round(o.count * clamp(o.k, 0.3, 1.5)) }, (_, i) => ({
      kind: o.kinds[i % o.kinds.length], u: Math.random(), v: Math.random(), s: rnd(sz[0], sz[1]), rot: rnd(TAU), vr: rnd(-1, 1), sp: rnd(0.4, 1.3), c: colors[i % colors.length],
    }));
    let time = 0;
    return this._add({
      layer: o.layer, delay: o.delay, duration: Infinity, still: prefersReducedMotion(),
      tick: (dt) => { time += dt / 1000; },
      draw: (ctx, p, t, fade) => {
        const M = sz[1], W = this.width + M * 2, H = this.height + M * 2;
        ctx.lineWidth = o.lineWidth;
        for (const it of items) {
          const d = time * o.speed * it.sp;
          const x = ((((it.u * W + Math.cos(a) * d) % W) + W) % W) - M, y = ((((it.v * H + Math.sin(a) * d) % H) + H) % H) - M;
          ctx.save();
          ctx.translate(x, y); ctx.rotate(it.rot + rad(o.spin) * time * it.vr);
          ctx.globalAlpha = o.alpha * fade; ctx.strokeStyle = it.c; ctx.fillStyle = it.c;
          ctx.beginPath();
          const h = it.s / 2;
          if (it.kind === 'circle') ctx.arc(0, 0, h, 0, TAU);
          else if (it.kind === 'line') { ctx.moveTo(-it.s, 0); ctx.lineTo(it.s, 0); }
          else if (it.kind === 'square') ctx.rect(-h, -h, it.s, it.s);
          else { ctx.moveTo(0, -h); ctx.lineTo(h * 0.87, h * 0.5); ctx.lineTo(-h * 0.87, h * 0.5); ctx.closePath(); }
          if (o.fill && it.kind !== 'line') ctx.fill(); else ctx.stroke();
          ctx.restore();
        }
      },
    });
  }

  /**
   * Geanimeerde typografie: een woord of onomatopee dat op een punt inslaat en vervaagt. DOM-element, dus vrij te stylen
   * via de klasse `anime-fx-type` (+ opts.className). opts: text (of array → willekeurige keuze), x, y, angle (rotatie),
   * color, size (px), stroke (kleur), strokeWidth, font, weight, drift (px, langs de hoek), duration, delay, intensity, className
   */
  typeBurst(opts = {}) {
    const o = this._opts(opts, { text: 'ドン', angle: -8, color: 'light', size: 64, stroke: null, strokeWidth: 0, weight: 900, drift: 18, duration: 700 }, { allowReduced: false });
    if (!o) return NOOP();
    const text = Array.isArray(o.text) ? o.text[Math.floor(rnd(o.text.length))] : o.text;
    const el = document.createElement('span');
    el.className = 'anime-fx-type' + (opts.className ? ' ' + opts.className : '');
    el.textContent = text;
    const size = o.size * (0.7 + 0.3 * clamp(o.k, 0, 1.5));
    const x = clamp(o.x ?? this.width / 2, size * 0.6, Math.max(size * 0.6, this.width - size * 0.6));
    const y = clamp(o.y ?? this.height / 2, size * 0.6, Math.max(size * 0.6, this.height - size * 0.6));
    el.style.cssText = `position:absolute;left:${x}px;top:${y}px;white-space:nowrap;line-height:1;font-weight:${o.weight};font-size:${size}px;color:${o.color};opacity:0;will-change:transform,opacity;transform-origin:50% 50%;`;
    if (opts.font) el.style.fontFamily = opts.font;
    if (o.stroke) { el.style.webkitTextStroke = `${o.strokeWidth || Math.max(2, size * 0.06)}px ${this._color(o.stroke)}`; el.style.paintOrder = 'stroke fill'; }
    const base = `translate(-50%,-50%) rotate(${o.angle}deg)`;
    const dx = Math.cos(rad(o.angle - 90)) * o.drift, dy = Math.sin(rad(o.angle - 90)) * o.drift;
    let anim = null, timer = 0;
    const handle = makeHandle(() => { clearTimeout(timer); if (anim) anim.cancel(); el.remove(); handle._finish(); });
    timer = setTimeout(() => {
      if (!handle.active) return;
      this.dom.append(el);
      anim = el.animate([
        { opacity: 0, transform: `${base} scale(2.6)` },
        { opacity: 1, transform: `${base} scale(0.9)`, offset: 0.16 },
        { opacity: 1, transform: `${base} scale(1.06)`, offset: 0.27 },
        { opacity: 1, transform: `${base} scale(1)`, offset: 0.4 },
        { opacity: 1, transform: `${base} scale(1)`, offset: 0.72 },
        { opacity: 0, transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${o.angle}deg) scale(1.08)` },
      ], { duration: o.duration, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
      anim.onfinish = () => { el.remove(); handle._finish(); };
    }, o.delay);
    return handle;
  }

  // ---------- koppelen aan een actor ----------

  /**
   * Koppel effecten aan de events van een actor, zodat ze synchroon lopen met de keyframes.
   * preset: { palette?, [animNaam | '*strike' | '*gesture' | '*idle' | '*']: { [event]: [ { fx, at, ...opts }, ... ] } }
   * event: 'start' | 'impact' | 'end' | 'frame:<index>' | eigen eventnaam (actor.addEvent).
   * Per event wint de meest specifieke sleutel (animNaam > '*kind' > '*').
   * Regel: fx = naam van een effect; at = 'hit' | 'anchor' | 'head' | 'center' | {x,y} (standaard 'hit'); dx/dy in spritepixels;
   * angle: 'dir' (standaard voor richtingseffecten) of graden; angleOffset; overige velden zijn de opties van het effect.
   * Opnieuw binden van dezelfde actor vervangt de vorige koppeling. Geeft een ontkoppelfunctie terug.
   */
  bind(actor, preset) {
    if (this._bindings.has(actor)) { this._bindings.get(actor)(); this._bindings.delete(actor); }
    if (!this.actor) this.actor = actor;
    if (!preset) return () => {};
    if (preset.palette) this.setPalette(preset.palette);
    const custom = new Set();
    for (const [key, events] of Object.entries(preset)) {
      if (key === 'palette' || !events) continue;
      for (const ev of Object.keys(events)) if (!['start', 'impact', 'end'].includes(ev) && !ev.startsWith('frame:')) custom.add(ev);
    }
    const rulesFor = (anim, kind, ev) => {
      for (const key of [anim, '*' + kind, '*']) { const r = preset[key] && preset[key][ev]; if (r) return r; }
      return null;
    };
    const fire = (ev, d) => {
      if (!this.enabled || !d || !d.anim) return;
      if (d.interrupted && ev === 'end') return;
      const def = actor.anims[d.anim];
      const rules = rulesFor(d.anim, def ? def.kind : '', ev);
      if (!rules) return;
      let origin = null;
      for (const rule of rules) {
        const { fx, at = 'hit', dx = 0, dy = 0, angleOffset = 0, ...opts } = rule;
        if (typeof this[fx] !== 'function') { console.warn('[anime] onbekend effect in preset:', fx); continue; }
        if (!origin) origin = this.fromActor({ x: 0, y: 0 }, actor);
        const sign = actor.options.flip ? -1 : 1;
        const p = typeof at === 'object' ? at : actor.pointFor(d.anim, at);
        opts.x = (typeof at === 'object' ? 0 : origin.x) + p.x + sign * dx * actor.scale;
        opts.y = (typeof at === 'object' ? 0 : origin.y) + p.y + dy * actor.scale;
        if (opts.angle === 'dir' || (opts.angle === undefined && (fx === 'speedLines' || fx === 'cameraShake'))) opts.angle = actor.dirFor(d.anim);
        else if (typeof opts.angle === 'number' && actor.options.flip && rule.mirror !== false) opts.angle = 180 - opts.angle;
        if (typeof opts.angle === 'number') opts.angle += sign * angleOffset;
        if (fx === 'typeBurst' && actor.options.flip && typeof rule.angle === 'number') opts.angle = -rule.angle;
        opts.actor = actor;
        this[fx](opts);
      }
    };
    const offs = [
      actor.on('start', (d) => { if (!d.idle || preset['*idle']) fire('start', d); }),
      actor.on('impact', (d) => fire('impact', d)),
      actor.on('end', (d) => fire('end', d)),
      actor.on('frame', (d) => { if (!d.still) fire('frame:' + d.index, d); }),
      ...[...custom].map((ev) => actor.on(ev, (d) => fire(ev, d))),
    ];
    const off = () => { offs.forEach((f) => f()); this._bindings.delete(actor); };
    this._bindings.set(actor, off);
    return off;
  }

  // ---------- intern ----------

  _color(c) { return (c && this.palette[c]) || c; }

  /** Opties samenvoegen, kleur oplossen, intensiteit en reduced motion toepassen. Geeft null terug als het effect niet mag draaien. */
  _opts(opts, defaults, flags = {}) {
    if (!this.enabled || this._destroyed) return null;
    const reduced = prefersReducedMotion();
    // Onder reduced motion: alleen blijvende decoratie (stilstaand), geen tijdelijke effecten.
    if (reduced && (flags.allowReduced === false || !flags.persistent)) return null;
    const o = { delay: 0, ...defaults, ...opts };
    o.k = clamp((opts.intensity ?? 1) * this.intensity, 0, 1.5);
    if (o.k <= 0) return null;
    if (flags.flash) {
      const now = performance.now() + o.delay;
      if (now - this._lastFlash < FLASH_GAP_MS) return null;
      this._lastFlash = now;
    }
    o.color = this._color(o.color);
    return o;
  }

  /** Omkeerflits binnen een cirkel (backdrop-filter: invert), nooit over het hele vlak. */
  _invert(o, alpha, onStart) {
    const el = document.createElement('div');
    const cx = o.x ?? this.width / 2, cy = o.y ?? this.height / 2;
    const r = Math.min(o.radius ?? Math.min(this.width, this.height) * 0.45, Math.min(this.width, this.height) * 0.6);
    el.className = 'anime-fx anime-fx-invert';
    el.setAttribute('aria-hidden', 'true');
    // backdrop-filter volgt border-radius maar niet clip-path, vandaar een ronde div op maat.
    el.style.cssText = `position:absolute;left:${cx - r}px;top:${cy - r}px;width:${r * 2}px;height:${r * 2}px;border-radius:50%;pointer-events:none;z-index:${this.dom.style.zIndex};opacity:0;-webkit-backdrop-filter:invert(1) contrast(1.25);backdrop-filter:invert(1) contrast(1.25);`;
    return this._add({
      delay: o.delay, duration: o.duration + 70,
      start: () => { this.container.append(el); if (onStart) onStart(); },
      tick: (dt, t) => { el.style.opacity = String(t <= o.duration ? alpha : alpha * clamp(1 - (t - o.duration) / 70, 0, 1)); },
      end: () => el.remove(),
    });
  }

  _add(spec) {
    const entry = {
      layer: spec.layer || null, delay: spec.delay || 0, duration: spec.duration ?? 300,
      t: -(spec.delay || 0), started: false, dead: false, stopping: 0, sleeping: false,
      still: !!spec.still, fade: spec.fadeIn ? 0 : 1, fadeIn: spec.fadeIn || 0, fadeOut: spec.fadeOut ?? 350,
      draw: spec.draw, tick: spec.tick, start: spec.start, end: spec.end, repaint: spec.repaint, linked: spec.linked || null,
    };
    const handle = makeHandle(() => {
      if (entry.dead) return;
      if (entry.duration === Infinity && entry.fadeOut > 0 && entry.started && !entry.still && !prefersReducedMotion()) { entry.stopping = entry.fadeOut; entry.sleeping = false; this._kick(); }
      else { entry.kill(); this._kick(true); }
    });
    handle._entry = entry;
    entry.kill = () => {
      if (entry.dead) return;
      entry.dead = true;
      if (entry.started && entry.end) entry.end();
      const i = this._entries.indexOf(entry); if (i >= 0) this._entries.splice(i, 1);
      handle._finish();
    };
    if (entry.linked) entry.unlink = entry.linked.on('frame', () => this._kick(true));
    const end = entry.end;
    if (entry.unlink) entry.end = () => { entry.unlink(); if (end) end(); };
    this._entries.push(entry);
    this._kick(true);
    return handle;
  }

  /** Reduced motion ging aan: tijdelijke effecten stoppen, blijvende bevriezen. */
  _calm() {
    for (const e of [...this._entries]) { if (e.duration === Infinity && e.draw) e.still = true; else e.kill(); }
    if (this._slow) { this.actor && (this.actor.timeScale = this._slow.base); this._slow = null; }
  }

  _awake() { return this._entries.some((e) => !e.sleeping && !(e.still && e.started)); }

  _kick(redraw) {
    if (this._destroyed) return;
    if (redraw) this._needsPaint = true;
    const can = this._visible && !document.hidden;
    if (can && (this._awake() || this._needsPaint)) {
      if (!this._raf) { this._lastT = 0; this._raf = requestAnimationFrame(this._tick); }
    } else if (this._raf && !can) { cancelAnimationFrame(this._raf); this._raf = 0; }
  }

  _tick(now) {
    this._raf = 0;
    const dt = this._lastT ? Math.min(now - this._lastT, 100) : 0;
    this._lastT = now;
    this._needsPaint = false;
    for (const e of [...this._entries]) {
      if (e.dead) continue;
      e.t += dt;
      if (e.t < 0) continue;
      if (!e.started) { e.started = true; if (e.start) e.start(); }
      if (e.fadeIn && e.fade < 1 && !e.stopping) e.fade = Math.min(1, e.fade + dt / e.fadeIn);
      if (e.stopping) { e.stopping -= dt; e.fade = Math.min(e.fade, clamp(e.stopping / e.fadeOut, 0, 1)); if (e.stopping <= 0) { e.kill(); continue; } }
      if (e.still && e.fadeIn) e.fade = 1;
      if (e.duration !== Infinity && e.t >= e.duration) { e.kill(); continue; }
      if (e.tick && !e.sleeping && !(e.still && e._ticked)) { e.tick(dt, e.t, e.duration === Infinity ? 0 : e.t / e.duration); e._ticked = true; }
    }
    this._paint();
    if (!this._raf && this._visible && !document.hidden && (this._awake() || this._needsPaint)) this._raf = requestAnimationFrame(this._tick);
  }

  _paint() {
    for (const name of ['back', 'front']) {
      const ctx = this._ctx[name];
      const list = this._entries.filter((e) => e.layer === name && e.draw && e.started && !e.dead);
      const key = name + 'Dirty';
      if (!list.length && !this[key]) continue;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.width, this.height);
      this[key] = list.length > 0;
      for (const e of list) {
        ctx.save();
        e.draw(ctx, e.duration === Infinity ? 0 : clamp(e.t / e.duration, 0, 1), e.t, e.fade);
        ctx.restore();
      }
    }
  }

  _resize(w, h) {
    this.width = w; this.height = h;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);
    for (const cv of [this.back, this.front]) {
      const bw = Math.max(1, Math.round(w * this.dpr)), bh = Math.max(1, Math.round(h * this.dpr));
      if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
    }
    this.backDirty = this.frontDirty = true;
    this._entries.forEach((e) => e.repaint && e.repaint());
    this._kick(true);
  }
}

// ---------- presets (gewone data; kopieer en overschrijf per ontwerp) ----------

/** Cinematic Anime: krachtig, gekleurd, donkerblauw/rood. */
export const PRESET_CINEMATIC = {
  palette: { primary: '#e11d2e', secondary: '#3d7bff', accent: '#ffb020', light: '#ffffff', dark: '#050a18', ink: '#050a18', paper: '#ffffff' },
  '*strike': {
    start: [{ fx: 'motionTrail', count: 3, alpha: 0.34, color: 'secondary', duration: 900 }],
    impact: [
      { fx: 'hitStop', duration: 60 },
      { fx: 'speedLines', mode: 'parallel', angle: 'dir', color: 'light', count: 20, duration: 260, alpha: 0.75 },
      { fx: 'shockwave', color: 'light', radius: 110, rings: 2, width: 5, duration: 380 },
      { fx: 'lighting', color: 'primary', radius: 230, alpha: 0.6, duration: 420 },
      { fx: 'cameraShake', amplitude: 6, duration: 220 },
    ],
  },
  jab: {
    impact: [
      { fx: 'hitStop', duration: 40 },
      { fx: 'speedLines', mode: 'parallel', angle: 'dir', color: 'light', count: 12, duration: 200, alpha: 0.6, band: 140 },
      { fx: 'shockwave', color: 'light', radius: 70, rings: 1, width: 4, duration: 300 },
      { fx: 'lighting', color: 'secondary', radius: 160, alpha: 0.5, duration: 300 },
    ],
  },
  uppercut: {
    impact: [
      { fx: 'hitStop', duration: 70 },
      { fx: 'speedLines', mode: 'parallel', angle: 'dir', color: 'light', count: 16, duration: 260, alpha: 0.7, band: 200 },
      { fx: 'shockwave', color: 'accent', radius: 100, rings: 2, width: 5, squash: 0.5, duration: 380 },
      { fx: 'lighting', color: 'accent', radius: 220, alpha: 0.55, duration: 420 },
      { fx: 'cameraShake', amplitude: 6, duration: 240 },
    ],
  },
  teep: { 'frame:5': [{ fx: 'dust', at: 'anchor', dx: 40, color: 'light', alpha: 0.3, count: 5 }] },
  middlekick: { 'frame:6': [{ fx: 'dust', at: 'anchor', dx: 45, color: 'light', alpha: 0.3, count: 6 }] },
  highkick: {
    impact: [
      { fx: 'hitStop', duration: 90 },
      { fx: 'slowMotion', scale: 0.3, duration: 520, delay: 90 },
      { fx: 'speedLines', mode: 'radial', color: 'light', count: 34, duration: 380, alpha: 0.8 },
      { fx: 'shockwave', color: 'light', radius: 170, rings: 3, width: 7, duration: 520 },
      { fx: 'impactFlash', color: 'light', alpha: 0.5, radius: 420, duration: 150 },
      { fx: 'lighting', color: 'primary', radius: 340, alpha: 0.7, duration: 600 },
      { fx: 'cameraShake', amplitude: 11, duration: 360 },
    ],
    'frame:6': [{ fx: 'dust', at: 'anchor', dx: 50, color: 'light', alpha: 0.35, count: 8 }],
  },
};

/** Manga: zwart/wit/rood, focuslijnen, impactframes, halftone, katakana. */
export const PRESET_MANGA = {
  palette: { primary: '#0d0d0d', secondary: '#ffffff', accent: '#e60012', light: '#ffffff', dark: '#0d0d0d', ink: '#0d0d0d', paper: '#ffffff' },
  '*strike': {
    start: [
      { fx: 'motionTrail', count: 2, alpha: 0.28, color: 'ink', duration: 800 },
      { fx: 'typeBurst', text: ['シュッ', 'ヒュッ'], at: 'head', dx: -70, dy: -10, size: 34, color: 'ink', angle: -14, duration: 420 },
    ],
    impact: [
      { fx: 'hitStop', duration: 70 },
      { fx: 'halftone', mode: 'burst', color: 'accent', radius: 150, size: 9, duration: 420 },
      { fx: 'speedLines', mode: 'radial', color: 'ink', count: 30, width: 1.4, duration: 300, alpha: 1 },
      { fx: 'typeBurst', text: ['バシッ', 'ドン', 'ガッ'], dx: 30, dy: -58, size: 60, color: 'accent', stroke: 'paper', angle: -10, duration: 650 },
      { fx: 'cameraShake', amplitude: 5, duration: 180 },
    ],
  },
  jab: {
    impact: [
      { fx: 'hitStop', duration: 40 },
      { fx: 'speedLines', mode: 'parallel', angle: 'dir', color: 'ink', count: 14, band: 130, duration: 220, alpha: 1 },
      { fx: 'typeBurst', text: ['パン', 'バシッ'], dx: 26, dy: -46, size: 42, color: 'ink', stroke: 'paper', angle: -8, duration: 480 },
    ],
  },
  highkick: {
    impact: [
      { fx: 'mangaImpactFrame', duration: 120, lines: 40 },
      { fx: 'halftone', mode: 'burst', color: 'accent', radius: 210, size: 10, duration: 520, delay: 120 },
      { fx: 'typeBurst', text: 'ドン', dx: 10, dy: -74, size: 88, color: 'accent', stroke: 'paper', angle: -12, duration: 800, delay: 100 },
      { fx: 'cameraShake', amplitude: 8, duration: 260, delay: 120 },
    ],
    'frame:6': [{ fx: 'dust', at: 'anchor', dx: 50, color: 'ink', alpha: 0.25, count: 6 }],
  },
};

/** Minimalistisch: zeer ingetogen. Dunne ring, korte trail, geen shake, geen flits. */
export const PRESET_MINIMAL = {
  palette: { primary: '#d7261e', secondary: '#1a1a1a', accent: '#d7261e', light: '#ffffff', dark: '#1a1a1a', ink: '#1a1a1a', paper: '#f6f3ee' },
  '*strike': {
    start: [{ fx: 'motionTrail', count: 2, alpha: 0.16, color: 'primary', duration: 700 }],
    impact: [{ fx: 'shockwave', color: 'primary', radius: 64, rings: 1, width: 1.5, duration: 520, alpha: 0.8 }],
  },
};

export const PRESETS = { cinematic: PRESET_CINEMATIC, manga: PRESET_MANGA, minimal: PRESET_MINIMAL };
export const EFFECT_NAMES = ['speedLines', 'motionTrail', 'shockwave', 'impactFlash', 'dust', 'particles', 'aura', 'cameraShake', 'slowMotion', 'lighting', 'mangaImpactFrame', 'halftone', 'parallax', 'shapes', 'typeBurst'];
