/* OB Gym — Slag voor Slag
   1. Figuurmotor: een gelede figuur in zijaanzicht (orthodoxe stand, kijkt naar rechts),
      poses als sleutelbeelden, PCHIP-interpolatie en tweebeens-IK zodat botlengtes kloppen.
   2. Platen: stroboscopische belichting van de fasen + de baan van het rakende lichaamsdeel.
   3. Pagina: plaatviewer (tabs, afspelen, schuif), menu, platen die zich één keer tekenen. */
(() => {
  'use strict';

  /* ───────────────────────── 1. Figuurmotor ───────────────────────── */

  // Maten in "centimeters" van een volwassene van ±1,78 m. Grond = y 0, y omhoog.
  const BONE = { upper: 30, fore: 30, thigh: 44, shin: 43, torso: 52, neck: 8, head: 11.5, shW: 10, hipW: 5 };

  // Basishouding. L = voorste (linker) kant, R = achterste (rechter) kant; R is het dichtst bij de kijker.
  // hL/hR: vuist t.o.v. de nekbasis. fL/fR: enkel. tL/tR: vector enkel→tenen.
  // tw/ht: draaiing van schouders/heupen (+1 = voorste kant voor, −1 = achterste kant voor).
  // eL/eR: elleboog (1 = omlaag), kL/kR: knie (1 = naar voren), sL/sR, gL/gR: verkorting arm/been.
  const STANCE = {
    p: [0, 88], lean: 8, tw: 0.8, ht: 0.7, hd: 0,
    hL: [23, 9], hR: [13, 7], eL: 1, eR: 1, sL: 1, sR: 1,
    fL: [23, 8], tL: [18, -6.5], fR: [-25, 11], tR: [15, -9.5],
    kL: 1, kR: 1, gL: 1, gR: 1,
  };
  const KEYS = Object.keys(STANCE);
  const pose = o => Object.assign({}, STANCE, o);

  const TECH = {
    jab: {
      hit: 'armL', eff: 'handL',
      keys: [
        pose({}),
        pose({ p: [1, 88], tw: 1, hL: [38, 9] }),
        pose({ p: [3, 88], lean: 9, tw: 1.15, hL: [55, 8] }),
        pose({ p: [4, 87.5], lean: 10, tw: 1.3, hL: [69, 7], fR: [-25, 13], tR: [14, -11.5] }),
        pose({ p: [2, 88], tw: 1, hL: [44, 9] }),
        pose({}),
      ],
    },
    directe: {
      hit: 'armR', eff: 'handR',
      keys: [
        pose({}),
        pose({ p: [2, 88], tw: 0.3, ht: 0.3, hR: [26, 8], fR: [-25, 13], tR: [14, -11.5] }),
        pose({ p: [5, 87.5], lean: 11, tw: -0.4, ht: -0.3, hR: [49, 8], fR: [-24, 15], tR: [12, -13.5] }),
        pose({ p: [7, 87], lean: 13, tw: -1.1, ht: -0.8, hR: [68, 6], hL: [19, 9], fR: [-22, 16], tR: [9, -14.5] }),
        pose({ p: [4, 88], lean: 10, tw: -0.2, ht: 0, hR: [40, 8], fR: [-24, 13], tR: [13, -11.5] }),
        pose({}),
      ],
    },
    hoek: {
      hit: 'armL', eff: 'handL',
      keys: [
        pose({}),
        pose({ p: [3, 86.5], lean: 9, tw: 1.15, hL: [27, 4] }),
        pose({ p: [3, 87], tw: 0.8, hL: [37, -1], hR: [11, 7], eL: 0.3, sL: 0.9, fL: [23, 10], tL: [13, -8.5] }),
        pose({ p: [1, 88.5], lean: 6, tw: -0.4, ht: -0.4, hL: [41, 4], hR: [8, 7], eL: -0.7, sL: 0.8, fL: [23, 13], tL: [5, -11.5], kL: 0.6 }),
        pose({ p: [1, 88], tw: 0.3, ht: 0.2, hL: [29, 6], eL: 0.4, sL: 0.9, fL: [23, 9], tL: [15, -7.5] }),
        pose({}),
      ],
    },
    lowkick: {
      hit: 'legR', eff: 'ankleR',
      keys: [
        pose({}),
        pose({ p: [7, 88.5], tw: 0.5, fL: [27, 8], tL: [12, -6.5], fR: [-24, 14], tR: [13, -12.5] }),
        pose({ p: [13, 90], lean: 4, tw: -0.2, ht: -0.2, hL: [22, 9], hR: [8, -4], fL: [27, 9], tL: [2, -7.5], fR: [6, 46], tR: [-8, -15] }),
        pose({ p: [16, 91], lean: -6, tw: -1, ht: -1, hL: [20, 10], hR: [-18, -38], fL: [27, 11], tL: [-13, -9.5], fR: [88, 57], tR: [17, -3], kR: 0.3 }),
        pose({ p: [11, 90], lean: 3, tw: 0, ht: -0.3, hR: [9, 4], fL: [27, 9], tL: [4, -7.5], fR: [24, 34], tR: [8, -15] }),
        pose({}),
      ],
    },
    teep: {
      hit: 'legL', eff: 'ballL',
      keys: [
        pose({}),
        pose({ p: [-5, 88.5], lean: 6, fL: [21, 12], tL: [15, -10.5], fR: [-25, 8], tR: [17, -6.5] }),
        pose({ p: [-7, 90], lean: 0, hL: [22, 8], fL: [30, 68], tL: [14, 8], fR: [-25, 8], tR: [17, -6.5] }),
        pose({ p: [-2, 92], lean: -14, ht: 1.2, hL: [21, 5], hR: [11, 6], fL: [86, 99], tL: [4, 17], fR: [-25, 8], tR: [17, -6.5] }),
        pose({ p: [-6, 90], lean: -2, fL: [32, 70], tL: [14, 8], fR: [-25, 8], tR: [17, -6.5] }),
        pose({}),
      ],
    },
    knie: {
      hit: 'legR', eff: 'kneeR',
      keys: [
        pose({}),
        pose({ p: [6, 88.5], lean: 9, hL: [36, 6], hR: [30, 3], fR: [-24, 14], tR: [13, -12.5] }),
        pose({ p: [12, 90], lean: 4, tw: 0.2, ht: 0, hL: [38, 4], hR: [32, 0], fR: [12, 48], tR: [-4, -17] }),
        pose({ p: [19, 94], lean: -14, tw: -0.3, ht: -1, hL: [34, -8], hR: [28, -12], fL: [24, 13], tL: [15, -11.5], fR: [42, 74], tR: [-3, -18] }),
        pose({ p: [12, 90], lean: 3, tw: 0.3, ht: 0, hL: [30, 7], hR: [20, 6], fR: [4, 32], tR: [4, -17] }),
        pose({}),
      ],
    },
  };

  // Rustige staande figuur: de waarnemer bij personal training.
  const OBSERVER = pose({
    p: [0, 93], lean: 2, tw: 0.35, ht: 0.3, hd: 4,
    hL: [5, -59], hR: [-2, -59.5], fL: [7, 8], tL: [18, -6.5], fR: [-9, 8], tR: [17, -6.5],
  });

  /* PCHIP per component: geen doorschieten, een voet die stilstaat blijft stilstaan. */
  function pchip(y0, y1, y2, y3, t) {
    const d0 = y1 - y0, d1 = y2 - y1, d2 = y3 - y2;
    const m1 = d0 * d1 > 0 ? (2 * d0 * d1) / (d0 + d1) : 0;
    const m2 = d1 * d2 > 0 ? (2 * d1 * d2) / (d1 + d2) : 0;
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * y2 + (t3 - t2) * m2;
  }
  function poseAt(keys, u) {
    const n = keys.length - 1;
    u = Math.max(0, Math.min(n, u));
    const i = Math.min(n - 1, Math.floor(u)), t = u - i;
    if (t === 0) return keys[i];
    const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(n, i + 2)];
    const out = {};
    for (const key of KEYS) {
      const a = k1[key];
      out[key] = Array.isArray(a)
        ? [pchip(k0[key][0], a[0], k2[key][0], k3[key][0], t), pchip(k0[key][1], a[1], k2[key][1], k3[key][1], t)]
        : pchip(k0[key], a, k2[key], k3[key], t);
    }
    return out;
  }

  // Tweebeens-IK. bend: +1 = gewricht links van de lijn a→c (tegen de klok in), −1 = rechts.
  function ik(a, c, l1, l2, bend) {
    let dx = c[0] - a[0], dy = c[1] - a[1];
    let d = Math.hypot(dx, dy) || 0.001;
    const max = (l1 + l2) * 0.995;
    if (d > max) { c = [a[0] + dx / d * max, a[1] + dy / d * max]; dx = c[0] - a[0]; dy = c[1] - a[1]; d = max; }
    const a1 = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, l1 * l1 - a1 * a1));
    const ux = dx / d, uy = dy / d;
    return { joint: [a[0] + ux * a1 - uy * h * bend, a[1] + uy * a1 + ux * h * bend], end: c };
  }

  const rad = d => d * Math.PI / 180;
  function solve(P) {
    const N = [P.p[0] + BONE.torso * Math.sin(rad(P.lean)), P.p[1] + BONE.torso * Math.cos(rad(P.lean))];
    const ha = rad(P.lean * 0.5 + 9 + P.hd);
    const neckTop = [N[0] + BONE.neck * Math.sin(ha), N[1] + BONE.neck * Math.cos(ha)];
    const head = [N[0] + (BONE.neck + BONE.head) * Math.sin(ha), N[1] + (BONE.neck + BONE.head) * Math.cos(ha)];
    const shL = [N[0] + BONE.shW * P.tw, N[1] - 2], shR = [N[0] - BONE.shW * P.tw, N[1] - 2];
    const hipL = [P.p[0] + BONE.hipW * P.ht, P.p[1]], hipR = [P.p[0] - BONE.hipW * P.ht, P.p[1]];
    const aL = ik(shL, [N[0] + P.hL[0], N[1] + P.hL[1]], BONE.upper * P.sL, BONE.fore * P.sL, -P.eL);
    const aR = ik(shR, [N[0] + P.hR[0], N[1] + P.hR[1]], BONE.upper * P.sR, BONE.fore * P.sR, -P.eR);
    const lL = ik(hipL, P.fL, BONE.thigh * P.gL, BONE.shin * P.gL, P.kL);
    const lR = ik(hipR, P.fR, BONE.thigh * P.gR, BONE.shin * P.gR, P.kR);
    const toeL = [lL.end[0] + P.tL[0], lL.end[1] + P.tL[1]], toeR = [lR.end[0] + P.tR[0], lR.end[1] + P.tR[1]];
    return {
      pelvis: P.p, N, neckTop, head, shL, shR, hipL, hipR,
      elbowL: aL.joint, handL: aL.end, elbowR: aR.joint, handR: aR.end,
      kneeL: lL.joint, ankleL: lL.end, toeL, kneeR: lR.joint, ankleR: lR.end, toeR,
      ballL: [lL.end[0] + P.tL[0] * 0.8, lL.end[1] + P.tL[1] * 0.8],
    };
  }

  /* ───────────────────────── 2. Tekenen ───────────────────────── */

  const NS = 'http://www.w3.org/2000/svg';
  const f1 = n => Math.round(n * 10) / 10;
  const el = (name, attrs, parent) => {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };

  // Eén figuur = vaste set elementen; update(J) verplaatst ze. Volgorde: ver → dichtbij.
  const LIMBS = [
    ['legL', 'far', ['hipL', 'kneeL', 'ankleL', 'toeL']],
    ['armL', 'far', ['shL', 'elbowL', 'handL']],
    ['body', '', ['pelvis', 'N', 'neckTop']],
    ['girdle', '', ['shL', 'shR']],
    ['hips', '', ['hipL', 'hipR']],
    ['legR', '', ['hipR', 'kneeR', 'ankleR', 'toeR']],
    ['armR', '', ['shR', 'elbowR', 'handR']],
  ];
  const JOINTS = { legL: ['hipL', 'kneeL', 'ankleL'], armL: ['shL', 'elbowL'], legR: ['hipR', 'kneeR', 'ankleR'], armR: ['shR', 'elbowR'] };

  function makeFigure(parent, hit, cls) {
    const g = el('g', { class: 'fig ' + (cls || '') }, parent);
    const parts = [];
    for (const [name, depth, pts] of LIMBS) {
      const isHit = name === hit;
      const line = el('polyline', { class: `bone ${depth} ${isHit ? 'hit' : ''}`, fill: 'none' }, g);
      parts.push(J => line.setAttribute('points', pts.map(k => f1(J[k][0]) + ',' + f1(-J[k][1])).join(' ')));
      if (name === 'body') {
        const head = el('circle', { class: 'head', r: BONE.head }, g);
        parts.push(J => { head.setAttribute('cx', f1(J.head[0])); head.setAttribute('cy', f1(-J.head[1])); });
      }
      for (const k of JOINTS[name] || []) {
        const c = el('circle', { class: `joint ${depth} ${isHit ? 'hit' : ''}`, r: 2.3 }, g);
        parts.push(J => { c.setAttribute('cx', f1(J[k][0])); c.setAttribute('cy', f1(-J[k][1])); });
      }
      if (name === 'armL' || name === 'armR') {
        const k = name === 'armL' ? 'handL' : 'handR';
        const c = el('circle', { class: `fist ${depth} ${isHit ? 'hit' : ''}`, r: 4.4 }, g);
        parts.push(J => { c.setAttribute('cx', f1(J[k][0])); c.setAttribute('cy', f1(-J[k][1])); });
      }
    }
    return { g, update(J) { for (const p of parts) p(J); } };
  }

  /* Een plaat: fasen naast elkaar (dx per fase), meetlijn met streepjes, baan van het rakende deel.
     opts: dx, uMax (laatste fase), scale (figuurschaal), box [minX, maxX, top] voor een vaste uitsnede,
     observer (tweede, kijkende figuur), ticks (bool). */
  function buildPlate(stage, id, opts = {}) {
    const T = TECH[id];
    const dx = opts.dx || 84, uMax = opts.uMax ?? T.keys.length - 1, sc = opts.scale || 1;
    const SUB = 16;
    const pts = [], cum = [0];
    for (let s = 0; s <= uMax * SUB; s++) {
      const u = s / SUB, e = solve(poseAt(T.keys, u))[T.eff];
      pts.push([(e[0] * sc + u * dx), -e[1] * sc]);
      if (s) cum.push(cum[s - 1] + Math.hypot(pts[s][0] - pts[s - 1][0], pts[s][1] - pts[s - 1][1]));
    }
    // uitsnede bepalen uit alle gewrichten van alle fasen
    let minX = Infinity, maxX = -Infinity, top = 0;
    for (let i = 0; i <= uMax; i++) {
      const J = solve(T.keys[i]);
      for (const k in J) { minX = Math.min(minX, J[k][0] * sc + i * dx); maxX = Math.max(maxX, J[k][0] * sc + i * dx); top = Math.max(top, J[k][1] * sc); }
      top = Math.max(top, (J.head[1] + BONE.head) * sc);
    }
    let obsX = 0;
    if (opts.observer) { obsX = maxX + 62; maxX = obsX + 16; top = Math.max(top, 178); }
    if (opts.box) [minX, maxX, top] = opts.box; else { minX -= 16; maxX += 16; top += 12; }
    const bottom = 20;
    const svg = el('svg', { class: 'plate-svg', viewBox: `${f1(minX)} ${f1(-top)} ${f1(maxX - minX)} ${f1(top + bottom)}`, 'aria-hidden': 'true', focusable: 'false' });

    // meetlijn
    const base = el('g', { class: 'pl-base' }, svg);
    el('line', { class: 'pl-ground', x1: f1(minX), x2: f1(maxX), y1: 0, y2: 0 }, base);
    let d = '';
    const t0 = Math.ceil(minX / 10) * 10;
    for (let x = t0; x <= maxX; x += 10) d += `M${x} 0v${x % 50 === 0 ? 7 : 3.5}`;
    el('path', { class: 'pl-ticks', d }, base);
    if (opts.numbers !== false) {
      for (let i = 0; i <= uMax; i++) {
        const tx = el('text', { class: 'pl-num', x: f1(i * dx), y: 16, 'text-anchor': 'middle' }, base);
        tx.textContent = String(i + 1).padStart(2, '0');
      }
    }

    const dAll = 'M' + pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L');
    el('path', { class: 'pl-traj-ghost', d: dAll, fill: 'none' }, svg);
    const traj = el('path', { class: 'pl-traj', d: '', fill: 'none' }, svg);

    const phases = [], marks = [];
    const gPh = el('g', { class: 'pl-phases' }, svg);
    for (let i = 0; i <= uMax; i++) {
      const wrap = el('g', { class: 'ph', transform: `translate(${f1(i * dx)} 0) scale(${sc})` }, gPh);
      const fig = makeFigure(wrap, T.hit);
      fig.update(solve(T.keys[i]));
      phases.push(wrap);
    }
    if (opts.observer) {
      const wrap = el('g', { class: 'ph observer', transform: `translate(${f1(obsX)} 0) scale(-1 1)` }, svg);
      makeFigure(wrap, null).update(solve(OBSERVER));
      const oj = solve(OBSERVER), eye = [obsX - oj.head[0] - 9, -oj.head[1] - 2], tip = pts[pts.length - 1];
      el('line', { class: 'pl-sight', x1: f1(eye[0]), y1: f1(eye[1]), x2: f1(tip[0] + 9), y2: f1(tip[1] - 1) }, svg);
    }
    const gM = el('g', { class: 'pl-marks' }, svg);
    for (let i = 0; i <= uMax; i++) marks.push(el('circle', { class: 'pl-mark', cx: f1(pts[i * SUB][0]), cy: f1(pts[i * SUB][1]), r: 1.3 }, gM));

    const liveWrap = el('g', { class: 'ph live', style: 'display:none' }, svg);
    const live = makeFigure(liveWrap, T.hit);

    stage.replaceChildren(svg);

    let lastKey = '';
    /* Toon de plaat "belicht" tot en met u. Hele u = stilstaande fase; tussenwaarden = bewegende figuur. */
    function render(u) {
      u = Math.max(0, Math.min(uMax, u));
      const cur = Math.floor(u + 1e-6), frac = u - cur;
      const moving = frac > 0.002;
      const key = cur + (moving ? 'm' : 's');
      if (key !== lastKey) {
        lastKey = key;
        phases.forEach((g, i) => {
          const back = cur - i;
          const o = i > cur ? 0.07 : moving ? Math.max(0.12, 0.62 - back * 0.13) : (back === 0 ? 1 : Math.max(0.15, 0.83 - (back - 1) * 0.17));
          g.style.opacity = o;
          g.classList.toggle('is-now', i === cur && !moving);
          marks[i].style.opacity = i <= cur ? 1 : 0;
        });
        liveWrap.style.display = moving ? '' : 'none';
      }
      if (moving) {
        liveWrap.setAttribute('transform', `translate(${f1(u * dx)} 0) scale(${sc})`);
        live.update(solve(poseAt(T.keys, u)));
      }
      const s = Math.min(pts.length - 1, Math.round(u * SUB));
      traj.setAttribute('d', s > 0 ? 'M' + pts.slice(0, s + 1).map(p => f1(p[0]) + ' ' + f1(p[1])).join('L') : '');
    }
    render(uMax);
    return { svg, render, uMax };
  }

  /* ───────────────────────── 3. Pagina ───────────────────────── */

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => mqReduce.matches;

  // Loopt u van a naar b; geeft een stopfunctie terug.
  function run(from, to, msPerPhase, onFrame, onDone) {
    let raf = 0, start = 0, stopped = false;
    const total = Math.abs(to - from) * msPerPhase;
    const step = now => {
      if (stopped) return;
      if (!start) start = now;
      const k = total ? Math.min(1, (now - start) / total) : 1;
      onFrame(from + (to - from) * k);
      if (k < 1) raf = requestAnimationFrame(step); else onDone && onDone();
    };
    raf = requestAnimationFrame(step);
    return () => { stopped = true; cancelAnimationFrame(raf); };
  }

  /* Statische platen (hero, aanbod): tekenen zich één keer als ze in beeld komen. */
  function initStaticPlates() {
    const stages = $$('[data-plate]');
    if (!stages.length) return;
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        const pl = e.target._plate;
        if (!pl || reduced()) continue;
        run(0, pl.uMax, Number(e.target.dataset.speed) || 520, pl.render);
      }
    }, { threshold: 0.35 }) : null;
    for (const st of stages) {
      const o = st.dataset;
      const narrow = window.innerWidth < 700;
      const pl = buildPlate(st, o.plate, {
        dx: Number(narrow && o.dxNarrow ? o.dxNarrow : o.dx) || 84,
        uMax: o.umax ? Number(o.umax) : undefined,
        scale: o.scale ? Number(o.scale) : 1,
        box: o.box ? o.box.split(',').map(Number) : undefined,
        observer: o.observer === 'true',
        numbers: o.numbers !== 'false',
      });
      st._plate = pl;
      if (io && !reduced()) { pl.render(0); io.observe(st); }
    }
  }

  /* De plaatviewer. Inhoud komt uit de (zonder JS zichtbare) lijst .tech-list. */
  function initViewer() {
    const root = $('[data-viewer]');
    const list = $('.tech-list');
    if (!root || !list) return;
    const data = $$('.tech', list).map(n => ({
      id: n.dataset.tech,
      plate: n.dataset.no,
      name: $('h3', n).textContent,
      kind: n.dataset.kind,
      limb: n.dataset.limb,
      desc: $('.tech-desc', n).innerHTML,
      note: $('.tech-note', n).innerHTML,
      side: $('.tech-side', n) ? $('.tech-side', n).textContent : '',
      phases: $$('ol li', n).map(li => li.textContent),
    }));
    const tabs = $$('[role="tab"]', root);
    const panel = $('[role="tabpanel"]', root);
    const stage = $('[data-stage]', root);
    const range = $('input[type="range"]', root);
    const playBtn = $('[data-play]', root);
    const playLabel = $('[data-play-label]', root);
    const out = $('[data-phase-out]', root);
    const cap = $('[data-phase-cap]', root);
    const head = $('[data-plate-head]', root);
    const tName = $('[data-tech-name]', root), tDesc = $('[data-tech-desc]', root), tNote = $('[data-tech-note]', root);
    const tSide = $('[data-tech-side]', root), tLimb = $('[data-tech-limb]', root);
    const steps = $('[data-steps]', root);

    let cur = data[0], plate = null, stop = null, playing = false, u = 0, timer = 0;

    const dxNow = () => { const w = stage.clientWidth; return w < 560 ? 60 : w < 760 ? 76 : w < 1000 ? 98 : 122; };
    let builtDx = 0;

    function setPhaseUI(i) {
      range.value = String(i + 1);
      range.setAttribute('aria-valuetext', `Fase ${i + 1} van 6: ${cur.phases[i]}`);
      out.textContent = `fase ${i + 1} van 6`;
      cap.textContent = cur.phases[i];
      $$('li', steps).forEach((li, k) => { li.classList.toggle('is-on', k === i); li.classList.toggle('is-past', k < i); });
    }
    function setPlaying(v) {
      playing = v;
      playBtn.setAttribute('aria-pressed', String(v));
      playLabel.textContent = v ? 'Pauze' : 'Speel af';
      playBtn.classList.toggle('is-playing', v);
    }
    function halt() { if (stop) { stop(); stop = null; } clearTimeout(timer); setPlaying(false); }

    function goto(i, animate) {
      halt();
      if (animate && !reduced() && Math.abs(i - u) > 0.01) {
        const from = u;
        stop = run(from, i, 170, v => { u = v; plate.render(v); }, () => { u = i; plate.render(i); stop = null; });
      } else { u = i; plate.render(i); }
      setPhaseUI(i);
    }

    function play() {
      halt();
      let from = u >= plate.uMax - 0.01 ? 0 : u;
      setPlaying(true);
      if (reduced()) { // geen vloeiende beweging: stap per fase
        let i = Math.floor(from);
        const tick = () => {
          u = i; plate.render(i); setPhaseUI(i);
          if (i >= plate.uMax) { setPlaying(false); return; }
          i++; timer = setTimeout(tick, 900);
        };
        tick();
        return;
      }
      let shown = -1;
      stop = run(from, plate.uMax, 560, v => {
        u = v; plate.render(v);
        const i = Math.floor(v + 1e-6);
        if (i !== shown) { shown = i; setPhaseUI(i); }
      }, () => { stop = null; u = plate.uMax; plate.render(u); setPhaseUI(plate.uMax); setPlaying(false); });
    }

    function select(id, focus) {
      halt();
      cur = data.find(d => d.id === id) || data[0];
      tabs.forEach(t => {
        const on = t.dataset.tech === cur.id;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        if (on) { panel.setAttribute('aria-labelledby', t.id); if (focus) t.focus(); }
      });
      head.textContent = `Plaat ${cur.plate} — ${cur.name} · 6 fasen · zijaanzicht`;
      tName.textContent = cur.name;
      tDesc.innerHTML = cur.desc;
      tNote.innerHTML = cur.note;
      tSide.textContent = cur.side; tSide.hidden = !cur.side;
      tLimb.textContent = cur.limb;
      steps.replaceChildren(...cur.phases.map((p, i) => {
        const li = document.createElement('li');
        const b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = `<span class="step-n">${String(i + 1).padStart(2, '0')}</span><span class="step-t"></span>`;
        b.lastChild.textContent = p;
        b.addEventListener('click', () => goto(i, true));
        li.appendChild(b);
        return li;
      }));
      builtDx = dxNow();
      plate = buildPlate(stage, cur.id, { dx: builtDx, box: [-48, 5 * builtDx + 62, 186] });
      stage.setAttribute('aria-label', `Bewegingsplaat van de ${cur.name}: zes fasen naast elkaar, de baan van ${cur.limb} in vermiljoen.`);
      u = plate.uMax;
      setPhaseUI(plate.uMax);
    }

    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t.dataset.tech));
      t.addEventListener('keydown', e => {
        let j = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i + tabs.length - 1) % tabs.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = tabs.length - 1;
        if (j < 0) return;
        e.preventDefault();
        select(tabs[j].dataset.tech, true);
      });
    });
    range.addEventListener('input', () => goto(Number(range.value) - 1, true));
    playBtn.addEventListener('click', () => (playing ? halt() : play()));

    let rz = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rz);
      rz = setTimeout(() => { if (dxNow() !== builtDx) { const i = Math.round(u); select(cur.id); goto(i, false); } }, 150);
    });

    root.hidden = false;
    list.hidden = true;
    select(data[0].id);

    // Eén keer afspelen zodra de viewer in beeld komt; pauzeren als hij uit beeld gaat.
    if ('IntersectionObserver' in window) {
      let played = false;
      new IntersectionObserver(entries => {
        for (const e of entries) {
          if (e.isIntersecting && !played && !reduced()) { played = true; u = 0; play(); }
          else if (!e.isIntersecting && playing) goto(plate.uMax, false);
        }
      }, { threshold: 0.5 }).observe(stage);
    }
  }

  /* Mobiel menu */
  function initMenu() {
    const btn = $('[data-menu-btn]'), menu = $('#menu');
    if (!btn || !menu) return;
    const set = open => {
      btn.setAttribute('aria-expanded', String(open));
      btn.querySelector('[data-menu-label]').textContent = open ? 'Sluit' : 'Menu';
      document.documentElement.classList.toggle('menu-open', open);
    };
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); }
    });
    window.matchMedia('(min-width: 1100px)').addEventListener('change', e => { if (e.matches) set(false); });
  }

  function init() {
    initMenu();
    initStaticPlates();
    initViewer();
  }
  window.SVS = { TECH, STANCE, solve, poseAt, buildPlate };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
