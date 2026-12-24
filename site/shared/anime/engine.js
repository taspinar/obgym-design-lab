// OB Gym — anime animation engine.
// Eén herbruikbare engine voor alle anime-ontwerpen. Geen afhankelijkheden.
// Documentatie: docs/ANIME_ENGINE.md
//
// Uitgangspunt: elke animatie is één horizontale strip met frames. Elk frame
// wordt getekend met zijn anker (de standvoet op de grondlijn) op hetzelfde
// punt van het canvas. Daardoor verspringt het personage nooit in positie of
// schaal, ook niet tussen verschillende sheets.

const spriteCache = new Map();
let reducedOverride = null;
const reducedListeners = new Set();
const mql = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
if (mql && mql.addEventListener) mql.addEventListener('change', () => reducedListeners.forEach((fn) => fn(prefersReducedMotion())));

/** True als de bezoeker (of de testomgeving) minder beweging wil. */
export function prefersReducedMotion() {
  if (reducedOverride !== null) return reducedOverride;
  return !!(mql && mql.matches);
}

/** Alleen voor test/lab: forceer reduced motion aan (true), uit (false) of volg het systeem (null). */
export function setReducedMotion(value) {
  reducedOverride = value === null || value === undefined ? null : !!value;
  reducedListeners.forEach((fn) => fn(prefersReducedMotion()));
}

/** Luister naar wijzigingen van de reduced-motion-voorkeur. Geeft een afmeldfunctie terug. */
export function onReducedMotionChange(fn) {
  reducedListeners.add(fn);
  return () => reducedListeners.delete(fn);
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => (img.decode ? img.decode().catch(() => {}).then(() => resolve(img)) : resolve(img));
    img.onerror = () => reject(new Error('Sprite niet geladen: ' + url));
    img.src = url;
  });
}

/**
 * Laadt manifest en alle animatiestrips (gedecodeerd). Gecachet per baseUrl.
 * @param {string|URL} baseUrl  URL van de map `sprites/` (met of zonder slash aan het eind)
 * @returns {Promise<{manifest:object, images:Object<string,HTMLImageElement>, baseUrl:string, stillUrl:(name:string)=>string|null}>}
 */
export function loadSprites(baseUrl) {
  let base = String(baseUrl);
  if (!base.endsWith('/')) base += '/';
  if (spriteCache.has(base)) return spriteCache.get(base);
  const promise = (async () => {
    const res = await fetch(base + 'manifest.json');
    if (!res.ok) throw new Error('Manifest niet geladen: ' + res.status);
    const manifest = await res.json();
    const images = {};
    await Promise.all(Object.entries(manifest.animations || {}).map(async ([name, def]) => {
      images[name] = await loadImage(base + def.src);
    }));
    // Uitlijning tussen sheets: sommige sheets zijn verankerd op het midden van de stand, andere op de
    // standvoet. `align[name]` is de horizontale afstand (spritepixels) van het anker tot het midden van
    // de stand in frame 0, zodat de vechthouding van elke sheet op dezelfde plek begint. Het manifest mag
    // die waarde zelf opgeven als `gx`; anders wordt ze hier gemeten aan de voeten van frame 0.
    const align = {};
    const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    for (const [name, def] of Object.entries(manifest.animations || {})) {
      if (typeof def.gx === 'number') { align[name] = def.gx; continue; }
      align[name] = 0;
      try {
        const y0 = Math.max(0, def.ay - 24), bh = Math.min(def.h, def.ay + 6) - y0;
        probe.canvas.width = def.w; probe.canvas.height = bh;
        probe.clearRect(0, 0, def.w, bh);
        probe.drawImage(images[name], 0, y0, def.w, bh, 0, 0, def.w, bh);
        const px = probe.getImageData(0, 0, def.w, bh).data;
        let min = def.w, max = -1;
        for (let x = 0; x < def.w; x++) for (let y = 0; y < bh; y++) if (px[(y * def.w + x) * 4 + 3] > 40) { if (x < min) min = x; if (x > max) max = x; break; }
        if (max >= 0) align[name] = Math.round((min + max) / 2 - def.ax);
      } catch (err) { /* meting mislukt: uitlijnen op het anker */ }
    }
    const stillUrl = (name) => (manifest.stills && manifest.stills[name] ? base + manifest.stills[name].src : null);
    return { manifest, images, align, baseUrl: base, stillUrl };
  })();
  spriteCache.set(base, promise);
  promise.catch(() => spriteCache.delete(base));
  return promise;
}

class Emitter {
  constructor() { this._handlers = new Map(); }
  on(type, fn) {
    if (!this._handlers.has(type)) this._handlers.set(type, new Set());
    this._handlers.get(type).add(fn);
    return () => this.off(type, fn);
  }
  off(type, fn) { const set = this._handlers.get(type); if (set) set.delete(fn); }
  emit(type, detail) {
    const set = this._handlers.get(type);
    if (set) for (const fn of [...set]) { try { fn(detail); } catch (err) { console.error(err); } }
    const any = this._handlers.get('*');
    if (any) for (const fn of [...any]) { try { fn(type, detail); } catch (err) { console.error(err); } }
  }
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const DEFAULTS = {
  scale: 'fit',
  anchor: { x: 0.42, y: 0.92 },
  fitPadding: 0.04,
  flip: false,
  align: 'stance',         // 'stance' = sheets uitlijnen op het midden van de stand (frame 0); 'anchor' = puur het manifest-anker
  filter: 'none',          // 'none' | 'mono' | 'ink' | 'silhouette'
  color: '#000',           // kleur van de silhouette-filter
  inkLevels: [52, 150],    // drempels (0-255) voor zwart / grijs / wit bij 'ink'
  inkMid: '#8d8d8d',
  tint: null,              // kleur of { color, amount }
  trail: null,             // { count, alpha, color|null }
  breathing: true,
  breathAmount: 0.012,     // max. 1,5%
  breathMs: 3200,
  timeScale: 1,
  blendMs: 80,
  onion: false,
  debug: null,             // { anchor, hit, cell }
  maxDpr: 2,
  autoPause: true,
};

export class Actor extends Emitter {
  /**
   * @param {HTMLCanvasElement} canvas  canvas waarvan de CSS-maat door de pagina wordt bepaald
   * @param {{manifest:object, images:object}} sprites  resultaat van loadSprites()
   * @param {object} [options]  zie DEFAULTS
   */
  constructor(canvas, sprites, options = {}) {
    super();
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sprites = sprites;
    this.anims = sprites.manifest.animations || {};
    this.options = { ...DEFAULTS, ...options, anchor: { ...DEFAULTS.anchor, ...(options.anchor || {}) } };
    this.timeScale = this.options.timeScale;
    this.width = 0; this.height = 0; this.dpr = 1; this.scale = 1;
    this._cur = null; this._idle = null; this._still = null; this._last = null;
    this._blend = null; this._hist = []; this._waits = []; this._custom = new Map();
    this._seq = 0; this._hitStop = 0; this._breathT = 0; this._breathK = 0;
    this._raf = 0; this._lastT = 0; this._dirty = true;
    this._paused = false; this._visible = true; this._destroyed = false;
    this._sources = new Map();
    this._tick = this._tick.bind(this);
    this._onVis = () => this._kick();
    this._extents();
    canvas.style.imageRendering = 'auto';

    if (typeof ResizeObserver === 'function') {
      this._ro = new ResizeObserver((entries) => {
        const r = entries[0].contentRect;
        this._resize(r.width, r.height);
      });
      this._ro.observe(canvas);
    }
    this._resize(canvas.clientWidth, canvas.clientHeight);
    if (this.options.autoPause && typeof IntersectionObserver === 'function') {
      this._io = new IntersectionObserver((entries) => {
        this._visible = entries[entries.length - 1].isIntersecting;
        this._kick();
      });
      this._io.observe(canvas);
    }
    document.addEventListener('visibilitychange', this._onVis);
    this._offReduced = onReducedMotionChange(() => this.refresh());
  }

  // ---------- publieke API ----------

  /** Wijzig opties tijdens het draaien, bv. actor.set({ flip: true, filter: 'ink' }). */
  set(options) {
    if ('align' in options) { this.options.align = options.align; this._extents(); }
    if (options.anchor) options = { ...options, anchor: { ...this.options.anchor, ...options.anchor } };
    Object.assign(this.options, options);
    if ('timeScale' in options) this.timeScale = options.timeScale;
    this._fit();
    this._dirty = true;
    this._drawNow();
    this._kick();
    return this;
  }

  /** Opnieuw tekenen en de lus heroverwegen (bv. na wisselen van reduced motion). */
  refresh() {
    if (this._destroyed) return;
    if (prefersReducedMotion() && this._cur && this._cur.isIdle) this._endCurrent(true);
    this._dirty = true; this._drawNow(); this._kick();
  }

  has(name) { return !!this.anims[name]; }
  get current() { return this._cur ? { anim: this._cur.name, index: this._cur.index, idle: !!this._cur.isIdle } : (this._last ? { anim: this._last.name, index: this._last.index, idle: false } : null); }
  get playing() { return !!this._cur && !this._cur.isIdle; }

  /**
   * Speel één animatie. De Promise wordt vervuld met { finished, interrupted } als ze klaar of onderbroken is.
   * opts: speed, frameMs, holdMs (hit-stop op het impactframe), loop, from, to, blendMs
   */
  play(name, opts = {}) {
    this._seq++;                       // een losse play() breekt een lopende sequence af
    return this._play(name, opts);
  }

  /**
   * Speel een combinatie. steps: 'jab' | { anim, repeat, speed, holdMs, frameMs, pauseMs } | { pause: ms }
   * opts: blendMs. Vervuld met { finished, interrupted }.
   */
  async sequence(steps, opts = {}) {
    const id = ++this._seq;
    const list = (Array.isArray(steps) ? steps : [steps]).map((s) => (typeof s === 'string' ? { anim: s } : s));
    let finished = true;
    outer: for (const step of list) {
      if (step.pause != null) {
        await this.wait(step.pause);
        if (id !== this._seq) { finished = false; break; }
        continue;
      }
      const repeat = Math.max(1, step.repeat || 1);
      for (let i = 0; i < repeat; i++) {
        const playOpts = { ...step };
        if (opts.blendMs != null && playOpts.blendMs == null) playOpts.blendMs = opts.blendMs;
        const r = await this._play(step.anim, playOpts);
        if (id !== this._seq || r.interrupted) { finished = false; break outer; }
      }
      if (step.pauseMs) {
        await this.wait(step.pauseMs);
        if (id !== this._seq) { finished = false; break; }
      }
    }
    const result = { finished, interrupted: !finished };
    this.emit('sequenceend', { steps: list, ...result });
    return result;
  }

  /** De animatie die blijft lopen zolang er niets anders speelt. null = geen. */
  setIdle(name) {
    if (name && !this.anims[name]) { console.warn('[anime] onbekende idle-animatie:', name); return this; }
    this._idle = name || null;
    if (this._cur && this._cur.isIdle) this._endCurrent(true);
    if (!this._cur) { this._still = null; this._dirty = true; this._drawNow(); }
    this._kick();
    return this;
  }

  /** Stop wat er speelt (ook een sequence) en val terug op idle. */
  stop() {
    this._seq++;
    this._cancelWaits();
    if (this._cur && !this._cur.isIdle) this._endCurrent(true);
    this._still = null;
    this._dirty = true; this._drawNow(); this._kick();
    return this;
  }

  pause() { this._paused = true; this._kick(); return this; }
  resume() { this._paused = false; this._kick(); return this; }
  get paused() { return this._paused; }

  /** Teken één stilstaand frame (reduced motion, scrubben). Stopt wat er speelt. */
  pose(name, frame = 0) {
    const def = this.anims[name];
    if (!def) { console.warn('[anime] onbekende animatie:', name); return this; }
    this._seq++;
    this._cancelWaits();
    if (this._cur) this._endCurrent(true);
    this._blend = null; this._hist.length = 0;
    const index = clamp(Math.round(frame), 0, def.frames - 1);
    this._still = { name, index };
    this._last = { name, index };
    this.emit('frame', { anim: name, index, still: true });
    this._dirty = true; this._drawNow(); this._kick();
    return this;
  }

  /** Wacht ms in engine-tijd (staat stil bij pauze/off-screen, volgt timeScale). Vervuld met false als afgebroken. */
  wait(ms) {
    if (!(ms > 0)) return Promise.resolve(true);
    return new Promise((resolve) => { this._waits.push({ left: ms, resolve }); this._kick(); });
  }

  /** Extra stilstand (ms) op het huidige frame: hit-stop. */
  hitStop(ms) { this._hitStop = Math.max(this._hitStop, ms || 0); return this; }

  /** Eigen event op een frame: actor.addEvent('highkick', 6, 'land') → actor.on('land', fn). */
  addEvent(anim, frameIndex, name) {
    const key = anim + ':' + frameIndex;
    if (!this._custom.has(key)) this._custom.set(key, new Set());
    this._custom.get(key).add(name);
    return this;
  }
  removeEvent(anim, frameIndex, name) { const set = this._custom.get(anim + ':' + frameIndex); if (set) set.delete(name); return this; }

  /**
   * Punt in CSS-pixels t.o.v. het canvas. kind: 'hit' | 'anchor' | 'head' | 'center'.
   * Houdt rekening met schaal en spiegeling.
   */
  pointFor(anim, kind = 'hit') {
    const def = this.anims[anim] || this.anims[this._idle] || Object.values(this.anims)[0];
    const s = this.scale, sign = this.options.flip ? -1 : 1;
    const X = this.options.anchor.x * this.width, Y = this.options.anchor.y * this.height;
    let off = [0, 0];
    if (def) {
      const name = this.anims[anim] ? anim : (this.anims[this._idle] ? this._idle : Object.keys(this.anims)[0]);
      if (kind === 'hit') off = def.hit ? [def.hit[0] - this._gx(name), def.hit[1]] : [0, -def.ay * 0.62];
      else if (kind === 'support') off = [-this._gx(name), 0];
      else if (kind === 'head') off = def.head || [0, -def.ay * 0.93];
      else if (kind === 'center') off = [0, -def.ay * 0.55];
    }
    return { x: X + sign * off[0] * s, y: Y + off[1] * s };
  }

  /** Richting van een techniek in graden, gecorrigeerd voor spiegeling. */
  dirFor(anim) {
    const def = this.anims[anim];
    const d = def && typeof def.dir === 'number' ? def.dir : 0;
    return this.options.flip ? 180 - d : d;
  }

  /** Gegevens van het frame dat nu getekend is (voor effecten zoals aura en rim light). */
  frameInfo() {
    const f = this._cur || this._still || this._last || (this._idle ? { name: this._idle, index: 0 } : null);
    if (!f) return null;
    const def = this.anims[f.name];
    return {
      anim: f.name, index: f.index, source: this._source(f.name), image: this.sprites.images[f.name],
      sx: f.index * def.w, sw: def.w, sh: def.h, ax: this._ax(f.name), ay: def.ay,
      x: this.options.anchor.x * this.width, y: this.options.anchor.y * this.height,
      scale: this.scale, flip: !!this.options.flip, breath: this._breathValue(),
    };
  }

  destroy() {
    this._destroyed = true;
    cancelAnimationFrame(this._raf); this._raf = 0;
    if (this._ro) this._ro.disconnect();
    if (this._io) this._io.disconnect();
    if (this._offReduced) this._offReduced();
    document.removeEventListener('visibilitychange', this._onVis);
    if (this._cur) { const c = this._cur; this._cur = null; c.resolve({ finished: false, interrupted: true }); }
    this._cancelWaits();
    this._sources.clear();
    this._handlers.clear();
  }

  // ---------- intern ----------

  /** Horizontale positie in de cel die op het podiumpunt valt (anker + uitlijncorrectie). */
  _ax(name) {
    const def = this.anims[name];
    return def.ax + (this.options.align === 'stance' && this.sprites.align ? this.sprites.align[name] || 0 : 0);
  }
  _gx(name) { return this._ax(name) - this.anims[name].ax; }

  _play(name, opts = {}) {
    const def = this.anims[name];
    if (!def || this._destroyed) {
      if (!def) console.warn('[anime] onbekende animatie:', name);
      return Promise.resolve({ finished: false, interrupted: false, unknown: !def });
    }
    if (this._cur) this._endCurrent(true);
    const from = clamp(opts.from ?? 0, 0, def.frames - 1);
    const to = clamp(opts.to ?? def.frames - 1, from, def.frames - 1);
    const blendMs = opts.blendMs ?? this.options.blendMs;
    if (blendMs > 0 && this._last && !prefersReducedMotion() && (this._last.name !== name || this._last.index !== from)) {
      this._blend = { name: this._last.name, index: this._last.index, left: blendMs, dur: blendMs };
    } else this._blend = null;
    this._still = null;
    let resolve;
    const promise = new Promise((r) => { resolve = r; });
    this._cur = {
      name, def, from, to, index: from, acc: 0, resolve,
      frameMs: opts.frameMs ?? def.frameMs ?? (def.kind === 'strike' ? 100 : 170),
      speed: opts.speed ?? 1,
      holdMs: opts.holdMs ?? 0,
      loop: opts.loop ?? (opts.isIdle ? true : false),
      isIdle: !!opts.isIdle,
    };
    this.emit('start', { anim: name, kind: def.kind, idle: !!opts.isIdle, actor: this });
    this._enter(this._cur, null);
    this._kick();
    return promise;
  }

  _endCurrent(interrupted) {
    const c = this._cur;
    if (!c) return;
    this._cur = null;
    this.emit('end', { anim: c.name, kind: c.def.kind, idle: c.isIdle, interrupted, actor: this });
    c.resolve({ finished: !interrupted, interrupted });
  }

  _enter(c, prev) {
    const def = c.def, i = c.index;
    if (prev && def.kind === 'strike' && this.options.trail) {
      this._hist.unshift(prev);
      this._hist.length = Math.min(this._hist.length, Math.max(0, this.options.trail.count | 0));
    } else if (this._hist.length) this._hist.pop();
    this._last = { name: c.name, index: i };
    this._dirty = true;
    this.emit('frame', { anim: c.name, index: i, kind: def.kind, idle: c.isIdle, actor: this });
    if (def.kind === 'strike' && def.impact === i) {
      this.emit('impact', { anim: c.name, index: i, point: this.pointFor(c.name, 'hit'), dir: this.dirFor(c.name), reach: def.reach || 'hand', actor: this });
    }
    const custom = this._custom.get(c.name + ':' + i);
    if (custom) for (const ev of custom) this.emit(ev, { anim: c.name, index: i, event: ev, point: this.pointFor(c.name, 'hit'), dir: this.dirFor(c.name), reach: def.reach, actor: this });
  }

  _cancelWaits() {
    const waits = this._waits; this._waits = [];
    for (const w of waits) w.resolve(false);
  }

  _idleAllowed() { return !!this._idle && !this._still && !prefersReducedMotion(); }

  _needsLoop() {
    if (this._destroyed || this._paused || !this._visible || document.hidden) return false;
    return !!(this._cur || this._waits.length || this._blend || this._hist.length || this._idleAllowed());
  }

  _kick() {
    if (this._needsLoop()) {
      if (!this._raf) { this._lastT = 0; this._raf = requestAnimationFrame(this._tick); }
    } else if (this._raf) { cancelAnimationFrame(this._raf); this._raf = 0; }
  }

  _tick(now) {
    this._raf = 0;
    if (!this._needsLoop()) return;
    const real = this._lastT ? Math.min(now - this._lastT, 100) : 0;
    this._lastT = now;
    let dt = real * this.timeScale;

    if (this._waits.length) {
      const waits = this._waits; this._waits = [];
      for (const w of waits) { w.left -= dt; if (w.left <= 0) w.resolve(true); else this._waits.push(w); }
    }
    if (this._blend) { this._blend.left -= real; this._dirty = true; if (this._blend.left <= 0) this._blend = null; }

    if (this._hitStop > 0) { const hs = Math.min(this._hitStop, dt); this._hitStop -= hs; dt -= hs; }

    if (!this._cur && this._idleAllowed()) this._play(this._idle, { isIdle: true, loop: true });
    const c = this._cur;
    if (c && dt > 0) {
      c.acc += dt * c.speed;
      let guard = 0;
      while (this._cur === c && guard++ < 16) {
        const dur = c.frameMs + (c.def.kind === 'strike' && c.def.impact === c.index ? c.holdMs : 0);
        if (c.acc < dur) break;
        c.acc -= dur;
        const prev = { name: c.name, index: c.index };
        if (c.index >= c.to) {
          if (c.loop) { c.index = c.from; this._enter(c, prev); }
          else { c.acc = 0; this._endCurrent(false); }       // laatste frame blijft staan tot de volgende tick
        } else { c.index++; this._enter(c, prev); }
      }
    } else if (!c && this._hist.length) { this._hist.pop(); this._dirty = true; }

    // ademhaling: alleen op idle, en zacht in- en uitfaden zodat er geen sprongetje ontstaat
    const breatheTarget = this.options.breathing && this._cur && this._cur.def.kind === 'idle' ? 1 : 0;
    if (this._breathK !== breatheTarget) {
      const step = real / 180;
      this._breathK = breatheTarget > this._breathK ? Math.min(1, this._breathK + step) : Math.max(0, this._breathK - step);
      this._dirty = true;
    }
    if (this._breathK > 0) { this._breathT += dt; this._dirty = true; }

    if (this._dirty) this._draw();
    if (!this._raf && this._needsLoop()) this._raf = requestAnimationFrame(this._tick);
  }

  _breathValue() {
    if (this._breathK <= 0) return 0;
    const amount = Math.min(0.015, this.options.breathAmount);
    return amount * this._breathK * (0.5 - 0.5 * Math.cos((this._breathT / this.options.breathMs) * Math.PI * 2));
  }

  _extents() {
    let L = 1, R = 1, U = 1, D = 0;
    for (const [name, d] of Object.entries(this.anims)) {
      const ax = this._ax(name);
      L = Math.max(L, ax); R = Math.max(R, d.w - ax); U = Math.max(U, d.ay); D = Math.max(D, d.h - d.ay);
    }
    this._ext = { L, R, U, D };
  }

  _fit() {
    const o = this.options;
    if (typeof o.scale === 'number') { this.scale = o.scale; return; }
    const { L, R, U, D } = this._ext;
    const pad = 1 - o.fitPadding;
    const left = o.anchor.x * this.width, right = (1 - o.anchor.x) * this.width;
    const up = o.anchor.y * this.height, down = (1 - o.anchor.y) * this.height;
    const l = o.flip ? R : L, r = o.flip ? L : R;
    let s = Math.min(left / l, right / r, up / U) * pad;
    if (D > 0 && down > 0) s = Math.min(s, down / D);
    this.scale = Math.max(0.05, s || 1);
  }

  _resize(w, h) {
    if (this._destroyed) return;
    this.width = w; this.height = h;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.options.maxDpr);
    const bw = Math.max(1, Math.round(w * this.dpr)), bh = Math.max(1, Math.round(h * this.dpr));
    if (this.canvas.width !== bw || this.canvas.height !== bh) { this.canvas.width = bw; this.canvas.height = bh; }
    this._fit();
    this._dirty = true;
    this._drawNow();
    this.emit('resize', { width: w, height: h, scale: this.scale });
  }

  /** Bron voor een animatie met het actieve (of opgegeven) filter; gecachet. */
  _source(name, filter = this.options.filter, color = this.options.color) {
    const img = this.sprites.images[name];
    const o = this.options;
    const tint = filter === this.options.filter && o.tint ? (typeof o.tint === 'string' ? { color: o.tint, amount: 0.35 } : o.tint) : null;
    if ((!filter || filter === 'none') && !tint) return img;
    const key = [name, filter, filter === 'silhouette' ? color : '', filter === 'ink' ? o.inkLevels.join('-') + o.inkMid : '', tint ? tint.color + tint.amount : ''].join('|');
    let cv = this._sources.get(key);
    if (cv) return cv;
    cv = document.createElement('canvas');
    cv.width = img.naturalWidth; cv.height = img.naturalHeight;
    const g = cv.getContext('2d', { willReadFrequently: filter === 'mono' || filter === 'ink' });
    g.drawImage(img, 0, 0);
    if (filter === 'silhouette') {
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = color; g.fillRect(0, 0, cv.width, cv.height);
    } else if (filter === 'mono' || filter === 'ink') {
      const data = g.getImageData(0, 0, cv.width, cv.height);
      const p = data.data;
      const [t1, t2] = o.inkLevels;
      const mid = parseColor(o.inkMid);
      for (let i = 0; i < p.length; i += 4) {
        if (!p[i + 3]) continue;
        const lum = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
        if (filter === 'mono') { p[i] = p[i + 1] = p[i + 2] = lum; }
        else if (lum < t1) { p[i] = p[i + 1] = p[i + 2] = 12; }
        else if (lum < t2) { p[i] = mid[0]; p[i + 1] = mid[1]; p[i + 2] = mid[2]; }
        else { p[i] = p[i + 1] = p[i + 2] = 255; }
      }
      g.putImageData(data, 0, 0);
    }
    if (tint) {
      g.globalCompositeOperation = 'source-atop';
      g.globalAlpha = clamp(tint.amount ?? 0.35, 0, 1);
      g.fillStyle = tint.color; g.fillRect(0, 0, cv.width, cv.height);
    }
    this._sources.set(key, cv);
    return cv;
  }

  _drawNow() { if (!this._destroyed && this.width > 0) this._draw(); }

  _drawFrame(name, index, alpha, source, breath = 0) {
    const def = this.anims[name];
    if (!def) return;
    const ctx = this.ctx, s = this.scale, o = this.options;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(o.anchor.x * this.width, o.anchor.y * this.height);
    ctx.scale(o.flip ? -s : s, s * (1 + breath));
    ctx.drawImage(source || this._source(name), index * def.w, 0, def.w, def.h, -this._ax(name), -def.ay, def.w, def.h);
    ctx.restore();
  }

  _draw() {
    this._dirty = false;
    const ctx = this.ctx, o = this.options;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    let f = this._cur || this._still || this._last;
    if (!f && this._idle) f = { name: this._idle, index: 0 };
    if (!f) return;
    if (!this._cur && !this._still && this._idle && prefersReducedMotion() && !this._last) f = { name: this._idle, index: 0 };
    const def = this.anims[f.name];

    if (o.onion) for (let i = 0; i < def.frames; i++) if (i !== f.index) this._drawFrame(f.name, i, 0.22);

    const trail = o.trail;
    if (trail && this._hist.length) {
      const n = this._hist.length;
      for (let k = n - 1; k >= 0; k--) {
        const h = this._hist[k];
        const a = (trail.alpha ?? 0.3) * (1 - k / (Math.max(n, trail.count | 0) + 0.5));
        this._drawFrame(h.name, h.index, a, trail.color ? this._source(h.name, 'silhouette', trail.color) : null);
      }
    }

    this._drawFrame(f.name, f.index, 1, null, this._breathValue());
    if (this._blend) {
      const b = this._blend, t = clamp(b.left / b.dur, 0, 1);
      this._drawFrame(b.name, b.index, t * t * (3 - 2 * t));
    }

    const dbg = o.debug;
    if (dbg && (dbg.anchor || dbg.hit || dbg.cell)) {
      const s = this.scale, sign = o.flip ? -1 : 1;
      const X = o.anchor.x * this.width, Y = o.anchor.y * this.height;
      ctx.save();
      ctx.lineWidth = 1;
      if (dbg.cell) {
        ctx.strokeStyle = '#19c37d'; ctx.setLineDash([5, 4]);
        const ax = this._ax(f.name);
        const x0 = o.flip ? X - (def.w - ax) * s : X - ax * s;
        ctx.strokeRect(x0 + 0.5, Y - def.ay * s + 0.5, def.w * s, def.h * s);
        ctx.setLineDash([]);
      }
      if (dbg.anchor) {
        ctx.strokeStyle = '#19c37d';
        ctx.beginPath(); ctx.moveTo(0, Y + 0.5); ctx.lineTo(this.width, Y + 0.5); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(X - 9, Y - 9); ctx.lineTo(X + 9, Y + 9); ctx.moveTo(X + 9, Y - 9); ctx.lineTo(X - 9, Y + 9); ctx.stroke();
        const sx = X - sign * this._gx(f.name) * s;       // het anker van de sheet zelf (standvoet)
        ctx.fillStyle = '#19c37d'; ctx.beginPath(); ctx.arc(sx, Y, 4, 0, Math.PI * 2); ctx.fill();
      }
      if (dbg.hit && def.hit) {
        const hx = X + sign * (def.hit[0] - this._gx(f.name)) * s, hy = Y + def.hit[1] * s;
        ctx.strokeStyle = '#ffd400'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(hx, hy, 9, 0, Math.PI * 2); ctx.moveTo(hx - 15, hy); ctx.lineTo(hx + 15, hy); ctx.moveTo(hx, hy - 15); ctx.lineTo(hx, hy + 15); ctx.stroke();
      }
      ctx.restore();
    }
  }
}

let colorCtx = null;
function parseColor(color) {
  if (!colorCtx) colorCtx = document.createElement('canvas').getContext('2d');
  colorCtx.fillStyle = '#000'; colorCtx.fillStyle = color;
  const v = colorCtx.fillStyle;
  if (v[0] === '#') return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16), 1];
  const m = v.match(/[\d.]+/g) || [0, 0, 0, 1];
  return [+m[0], +m[1], +m[2], m[3] === undefined ? 1 : +m[3]];
}

/**
 * Automatisch gedrag: idle → combinatie → idle → af en toe een gebaar.
 * Onder reduced motion doet start() niets automatisch; playNow() werkt wel.
 */
export class Director extends Emitter {
  /**
   * @param {Actor} actor
   * @param {{combos?:Array, idle?:string, gestures?:string[], idleMs?:[number,number], order?:'cycle'|'shuffle', gestureEvery?:number, startDelayMs?:number}} [options]
   *   combos: [['jab','jab','highkick'], { name:'Eén-twee-kick', steps:[...] }, ...]
   */
  constructor(actor, options = {}) {
    super();
    this.actor = actor;
    this.options = { combos: [], idle: 'idle', gestures: ['welcome'], idleMs: [1400, 2800], order: 'cycle', gestureEvery: 3, startDelayMs: 600, ...options };
    this.running = false;
    this._i = 0; this._count = 0; this._g = 0; this._pending = null; this._run = 0; this._bag = [];
    if (this.options.idle) actor.setIdle(this.options.idle);
  }

  /** Start de automatische lus. Doet niets onder prefers-reduced-motion (er blijft een stilstaande pose staan). */
  start() {
    if (this.running) return this;
    if (prefersReducedMotion()) { this.actor.refresh(); return this; }
    this.running = true;
    this._loop(++this._run);
    return this;
  }

  stop() {
    this.running = false; this._run++; this._pending = null;
    this.actor.stop();
    return this;
  }

  /**
   * Speel nu een combinatie (array, { name, steps }) of één animatie (naam).
   * Onderbreekt wat er op dat moment speelt; daarna gaat de automatische lus verder.
   */
  playNow(combo) {
    const c = this._normalise(combo);
    if (!this.running) { this._announce(c); return this.actor.sequence(c.steps); }
    this._pending = c;
    this.actor.stop();                 // breekt lopende wait/sequence af; de lus pakt _pending op
    return Promise.resolve();
  }

  _normalise(combo) {
    if (typeof combo === 'string') return { name: combo, steps: [combo] };
    if (Array.isArray(combo)) return { name: null, steps: combo };
    return { name: combo.name || null, steps: combo.steps || [] };
  }

  _names(steps) { return steps.map((s) => (typeof s === 'string' ? s : s.anim)).filter(Boolean); }

  _announce(c, extra = {}) { this.emit('combo', { name: c.name, names: this._names(c.steps), steps: c.steps, ...extra }); }

  _next() {
    const combos = this.options.combos;
    if (!combos.length) return null;
    let index;
    if (this.options.order === 'shuffle') {
      if (!this._bag.length) {
        this._bag = combos.map((_, i) => i).sort(() => Math.random() - 0.5);
        if (this._bag.length > 1 && this._bag[this._bag.length - 1] === this._lastIndex) this._bag.reverse();
      }
      index = this._bag.pop();
    } else index = this._i++ % combos.length;
    this._lastIndex = index;
    return { ...this._normalise(combos[index]), index };
  }

  async _loop(run) {
    const { actor, options: o } = this;
    const alive = () => this.running && run === this._run;
    const rand = () => o.idleMs[0] + Math.random() * Math.max(0, o.idleMs[1] - o.idleMs[0]);
    if (!this._pending) await actor.wait(o.startDelayMs);
    while (alive()) {
      const c = this._pending || this._next();
      this._pending = null;
      if (c) {
        this._announce(c);
        await actor.sequence(c.steps);
        if (!alive()) break;
        this.emit('comboend', { name: c.name, names: this._names(c.steps) });
        if (this._pending) continue;
        this._count++;
      }
      await actor.wait(rand());
      if (!alive()) break;
      if (this._pending) continue;
      if (o.gestures && o.gestures.length && o.gestureEvery > 0 && this._count % o.gestureEvery === 0) {
        const g = o.gestures[this._g++ % o.gestures.length];
        this.emit('gesture', { name: g });
        await actor.sequence([g]);
        if (!alive()) break;
        if (this._pending) continue;
        await actor.wait(rand() * 0.6);
      }
      if (!c) await actor.wait(500);
    }
  }
}

export { parseColor };
