/* OB Gym — concept 06 “Voetenwerk”
   1. mobiel menu  2. het spoor (stapindicator)  3. de oefenmat */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- 1. menu ---------- */
  const menuBtn = $('.menu-btn');
  const nav = $('#nav');
  if (menuBtn && nav) {
    const setOpen = open => {
      nav.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      $('.menu-btn__lbl', menuBtn).textContent = open ? 'Sluit' : 'Menu';
    };
    menuBtn.addEventListener('click', () => setOpen(menuBtn.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') { setOpen(false); menuBtn.focus(); }
    });
    window.matchMedia('(min-width: 960px)').addEventListener('change', () => setOpen(false));
  }

  /* ---------- 2. het spoor ---------- */
  const steps = $$('[data-step]');
  const trail = $$('.trail__a');
  const dock = $('.dock__step');
  const dockN = $('#dock-n');
  const dockT = $('#dock-t');
  const navLinks = $$('.nav li a');
  function setStep(n) {
    trail.forEach((a, i) => {
      a.classList.toggle('is-done', i + 1 < n);
      a.classList.toggle('is-now', i + 1 === n);
      if (i + 1 === n) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
    });
    const sec = steps[n - 1];
    if (dock && sec) {
      dockN.textContent = n;
      dockT.textContent = sec.dataset.label;
      dock.setAttribute('aria-label', `${n}/9 ${sec.dataset.label}. Naar de laatste stap: je gratis proefles`);
      dock.classList.toggle('is-r', n % 2 === 0);
    }
    navLinks.forEach(a => {
      if (sec && a.getAttribute('href') === '#' + sec.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  if ('IntersectionObserver' in window && steps.length) {
    setStep(1);
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) setStep(Number(en.target.dataset.step)); });
    }, { rootMargin: '-40% 0px -59% 0px' });
    steps.forEach(s => io.observe(s));

    const stampIO = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); stampIO.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    $$('.stamp').forEach(el => stampIO.observe(el));
  } else {
    $$('.stamp').forEach(el => el.classList.add('in'));
    trail.forEach(a => a.classList.add('is-done'));
  }

  /* ---------- 3. de oefenmat ---------- */
  const mat = $('#mat');
  if (!mat) return;
  const NS = 'http://www.w3.org/2000/svg';
  const SIZE = 500, TILE = 100, S = 0.46, MIN = 18, MAX = SIZE - 18;
  const el = (name, attrs = {}, parent) => {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  const rot = (x, y, deg) => {
    const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    return { x: x * c - y * s, y: x * s + y * c };
  };
  const r1 = v => Math.round(v * 10) / 10;

  const gTiles = $('#m-tiles'), gPaths = $('#m-paths'), gGhosts = $('#m-ghosts');
  const nodes = { L: $('#m-fl'), R: $('#m-fr') };
  const letters = { L: $('#m-tl'), R: $('#m-tr') };
  const bal = $('#m-bal'), partner = $('#m-partner'), edge = $('#m-edge');
  const coach = $('#coach');
  const padBtns = $$('.pad__b');
  const southBtn = $('#southpaw');
  const drillBtn = $('#drill-start'), drillList = $('#drill-list'), drillMsg = $('#drill-msg');

  const state = { south: false, facing: 0, feet: { L: null, R: null }, busy: false, queue: [], gen: 0, drill: null };
  const front = () => (state.south ? 'R' : 'L');
  const rear = () => (state.south ? 'L' : 'R');

  function stanceAt(cx, cy) {
    const m = state.south ? -1 : 1;
    const f = rot(-26 * m, -27, state.facing), b = rot(26 * m, 27, state.facing);
    const feet = {};
    feet[front()] = { x: cx + f.x, y: cy + f.y, a: 8 * m + state.facing };
    feet[rear()] = { x: cx + b.x, y: cy + b.y, a: 45 * m + state.facing };
    return feet;
  }
  const centre = () => ({ x: (state.feet.L.x + state.feet.R.x) / 2, y: (state.feet.L.y + state.feet.R.y) / 2 });
  const inside = f => f.x >= MIN && f.x <= MAX && f.y >= MIN && f.y <= MAX;

  function drawFoot(k, f, lift = 1) {
    const sx = (k === 'R' ? -1 : 1) * S * lift;
    nodes[k].setAttribute('transform', `translate(${r1(f.x)} ${r1(f.y)}) rotate(${r1(f.a)}) scale(${sx} ${S * lift})`);
    const o = rot(0, -5 * S, f.a);
    letters[k].setAttribute('x', r1(f.x + o.x));
    letters[k].setAttribute('y', r1(f.y + o.y + 4));
  }
  function drawAll() {
    drawFoot('L', state.feet.L); drawFoot('R', state.feet.R);
    const c = centre();
    bal.setAttribute('transform', `translate(${r1(c.x)} ${r1(c.y)})`);
    const fc = ((state.facing % 360) + 360) % 360;
    const P = { 0: ['↑ je partner', 250, 26, 'middle'], 90: ['je partner →', 488, 254, 'end'], 180: ['↓ je partner', 250, 486, 'middle'], 270: ['← je partner', 12, 254, 'start'] }[fc];
    partner.textContent = P[0]; partner.setAttribute('x', P[1]); partner.setAttribute('y', P[2]); partner.setAttribute('text-anchor', P[3]);
    // de knoppen staan in schermrichting; hun naam is de stap gezien vanuit jezelf
    padBtns.forEach(b => {
      if (b.dataset.dir === undefined) return;
      const cmd = screenDir(Number(b.dataset.dir));
      b.dataset.cmd = cmd;
      $('.pad__l', b).textContent = cmd[0].toUpperCase() + cmd.slice(1);
    });
    const ti = Math.floor(c.x / TILE), tj = Math.floor(c.y / TILE);
    $$('.mat__tile', gTiles).forEach(t => {
      const d = Math.abs(t.dataset.i - ti) + Math.abs(t.dataset.j - tj);
      t.classList.toggle('is-next', d === 1);
    });
  }

  function ghost(k, f) {
    const g = el('g', { class: k === 'L' ? 'ghost-l' : 'ghost-r', 'data-gen': state.gen, transform: `translate(${r1(f.x)} ${r1(f.y)}) rotate(${r1(f.a)}) scale(${(k === 'R' ? -1 : 1) * S} ${S})` }, gGhosts);
    el('use', { href: '#foot' }, g);
  }
  function badge(x, y, n, parent) {
    const g = el('g', { class: 'num' }, parent);
    el('circle', { cx: r1(x), cy: r1(y), r: 8.5 }, g);
    const t = el('text', { x: r1(x), y: r1(y + 3.8) }, g);
    t.textContent = n; t.style.fontSize = '11px';
  }
  function pathLine(a, b, n) {
    const g = el('g', { 'data-gen': state.gen }, gPaths);
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;
    el('path', { class: 'mv', d: `M${r1(a.x + ux * 20)},${r1(a.y + uy * 20)}L${r1(b.x - ux * 24)},${r1(b.y - uy * 24)}`, 'marker-end': 'url(#arr)' }, g);
    badge((a.x + b.x) / 2 - uy * 15, (a.y + b.y) / 2 + ux * 15, n, g);
  }
  function prune() {
    if (state.drill && !state.drill.done) { // tijdens een reeks blijft het hele spoor staan
      $$('[data-gen]', mat).forEach(n => n.classList.toggle('m-old', Number(n.dataset.gen) < state.gen));
      return;
    }
    $$('[data-gen]', mat).forEach(n => {
      const age = state.gen - Number(n.dataset.gen);
      if (age >= 2) n.remove(); else n.classList.toggle('m-old', age === 1);
    });
  }
  function clearMarks() { gGhosts.replaceChildren(); gPaths.replaceChildren(); }

  function tween(ms, fn) {
    return new Promise(res => {
      if (reduced.matches || ms <= 0) { fn(1); res(); return; }
      const t0 = performance.now();
      const tick = now => {
        const t = Math.min(1, (now - t0) / ms);
        fn(t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, t);
        if (t < 1) requestAnimationFrame(tick); else res();
      };
      requestAnimationFrame(tick);
    });
  }
  const wait = ms => new Promise(r => setTimeout(r, reduced.matches ? 0 : ms));

  const TEXT = {
    voor: 'Stap naar voren: eerst je voorste voet, dan sluit je achterste voet aan.',
    achter: 'Stap naar achteren: eerst je achterste voet, dan volgt je voorste voet.',
    links: 'Stap opzij naar links: eerst je linkervoet, dan sluit je rechtervoet aan.',
    rechts: 'Stap opzij naar rechts: eerst je rechtervoet, dan sluit je linkervoet aan.',
    draai: 'Draai: je draait op de bal van je voorste voet, je achterste voet zwaait mee. Je kijkt nu een kwartslag verder.',
    edge: 'Einde mat. Draai om, of zet een stap de andere kant op.',
  };
  const NAME = { voor: 'voor', achter: 'achter', links: 'links', rechts: 'rechts', draai: 'draai' };
  function say(msg, isEdge) { coach.textContent = msg; coach.classList.toggle('is-edge', !!isEdge); }
  function hitEdge() {
    say(TEXT.edge, true);
    edge.classList.remove('is-hit'); void edge.getBoundingClientRect(); edge.classList.add('is-hit');
    setTimeout(() => edge.classList.remove('is-hit'), 900);
  }

  async function stepCmd(cmd) {
    const vec = { voor: [0, -1], achter: [0, 1], links: [-1, 0], rechts: [1, 0] }[cmd];
    const d = rot(vec[0] * TILE, vec[1] * TILE, state.facing);
    const order = cmd === 'voor' ? [front(), rear()] : cmd === 'achter' ? [rear(), front()] : cmd === 'links' ? ['L', 'R'] : ['R', 'L'];
    const target = {};
    for (const k of order) target[k] = { x: state.feet[k].x + d.x, y: state.feet[k].y + d.y, a: state.feet[k].a };
    if (!inside(target.L) || !inside(target.R)) { hitEdge(); return false; }
    state.gen++; prune(); say(TEXT[cmd]);
    for (let i = 0; i < 2; i++) {
      const k = order[i], from = { ...state.feet[k] }, to = target[k];
      ghost(k, from); pathLine(from, to, i + 1);
      await tween(300, (e, t = 1) => {
        const f = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, a: from.a };
        state.feet[k] = f;
        drawFoot(k, f, 1 + .1 * Math.sin(Math.PI * t));
        const c = centre(); bal.setAttribute('transform', `translate(${r1(c.x)} ${r1(c.y)})`);
      });
      state.feet[k] = to;
      if (i === 0) await wait(110);
    }
    drawAll();
    return true;
  }

  async function pivotCmd() {
    const fk = front(), rk = rear();
    const turn = state.south ? 90 : -90;
    const f0 = { ...state.feet[fk] }, b0 = { ...state.feet[rk] };
    const o = rot(0, -18 * S, f0.a);
    const P = { x: f0.x + o.x, y: f0.y + o.y };
    const around = (p, deg) => { const v = rot(p.x - P.x, p.y - P.y, deg); return { x: P.x + v.x, y: P.y + v.y, a: p.a + deg }; };
    const f1 = around(f0, turn), b1 = around(b0, turn);
    if (!inside(f1) || !inside(b1)) { hitEdge(); return false; }
    state.gen++; prune(); say(TEXT.draai);
    ghost(fk, f0); ghost(rk, b0);
    const g = el('g', { 'data-gen': state.gen }, gPaths);
    const rad = Math.hypot(b0.x - P.x, b0.y - P.y);
    const s = around(b0, turn * .16), e = around(b0, turn * .8), mid = around(b0, turn * .48);
    el('path', { class: 'mv', d: `M${r1(s.x)},${r1(s.y)}A${r1(rad)},${r1(rad)} 0 0 ${turn > 0 ? 1 : 0} ${r1(e.x)},${r1(e.y)}`, 'marker-end': 'url(#arr)' }, g);
    const pv = el('g', { class: 'pivot', transform: `translate(${r1(P.x)} ${r1(P.y)})` }, g);
    el('circle', { r: 5 }, pv); el('circle', { class: 'pivot__dot', r: 1.6 }, pv);
    const out = Math.hypot(mid.x - P.x, mid.y - P.y);
    badge(P.x + (mid.x - P.x) * (out + 15) / out, P.y + (mid.y - P.y) * (out + 15) / out, 2, g);
    const fo = rot(0, -34, f0.a);
    badge(P.x + fo.x * .5 + (state.south ? 18 : -18), P.y + fo.y * .5 - 6, 1, g);
    await tween(520, e2 => {
      state.feet[fk] = around(f0, turn * e2); state.feet[rk] = around(b0, turn * e2);
      drawFoot(fk, state.feet[fk]); drawFoot(rk, state.feet[rk]);
      const c = centre(); bal.setAttribute('transform', `translate(${r1(c.x)} ${r1(c.y)})`);
    });
    state.feet[fk] = f1; state.feet[rk] = b1;
    state.facing += turn;
    drawAll();
    return true;
  }

  async function run(cmd) {
    if (state.busy) { if (state.queue.length < 2) state.queue.push(cmd); return; }
    const dr = state.drill;
    if (dr && !dr.done && cmd !== dr.seq[dr.i]) {
      say(`Dat was “${NAME[cmd]}”. De opdracht is: ${NAME[dr.seq[dr.i]]}. Probeer het nog eens.`);
      return;
    }
    state.busy = true;
    const ok = cmd === 'draai' ? await pivotCmd() : await stepCmd(cmd);
    state.busy = false;
    if (ok && dr && !dr.done) advanceDrill();
    const next = state.queue.shift();
    if (next) run(next);
  }

  /* schermrichting (0 = omhoog, 1 = rechts, 2 = omlaag, 3 = links) → stap gezien vanuit jezelf */
  function screenDir(idx) {
    const fi = ((Math.round(state.facing / 90) % 4) + 4) % 4;
    return ['voor', 'rechts', 'achter', 'links'][((idx - fi) % 4 + 4) % 4];
  }

  function reset(keepMarks) {
    state.facing = 0; state.queue.length = 0;
    state.feet = stanceAt(250, 250);
    if (!keepMarks) clearMarks();
    drawAll();
  }

  /* tegels: tik = stap die kant op */
  for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
    el('rect', { class: 'mat__tile', x: i * TILE, y: j * TILE, width: TILE, height: TILE, 'data-i': i, 'data-j': j }, gTiles);
  }
  gTiles.addEventListener('click', e => {
    const t = e.target.closest('.mat__tile'); if (!t) return;
    const c = centre();
    const dx = (Number(t.dataset.i) + .5) * TILE - c.x, dy = (Number(t.dataset.j) + .5) * TILE - c.y;
    if (Math.abs(dx) < TILE / 2 && Math.abs(dy) < TILE / 2) { say('Hier sta je al. Tik op een tegel naast je voeten.'); return; }
    run(screenDir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0)));
  });

  mat.setAttribute('role', 'application');
  mat.setAttribute('tabindex', '0');
  mat.setAttribute('aria-label', 'Oefenmat van vijf bij vijf tegels. Pijltjestoetsen: zet een stap in die richting. D: draai. Wat er gebeurt lees je onder de mat.');
  mat.setAttribute('aria-describedby', 'coach');
  mat.addEventListener('keydown', e => {
    const idx = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[e.key];
    if (idx !== undefined) { e.preventDefault(); const cmd = screenDir(idx); press(cmd); run(cmd); }
    else if (e.key === 'd' || e.key === 'D') { e.preventDefault(); press('draai'); run('draai'); }
  });
  function press(cmd) {
    const b = padBtns.find(x => x.dataset.cmd === cmd); if (!b) return;
    b.classList.add('is-press'); setTimeout(() => b.classList.remove('is-press'), 160);
  }
  padBtns.forEach(b => b.addEventListener('click', () => run(b.dataset.cmd)));

  southBtn.addEventListener('click', () => {
    if (state.busy) return;
    state.south = !state.south;
    southBtn.setAttribute('aria-checked', String(state.south));
    const c = centre();
    let feet = stanceAt(c.x, c.y);
    if (!inside(feet.L) || !inside(feet.R)) { state.facing = 0; feet = stanceAt(250, 250); }
    state.feet = feet; clearMarks(); drawAll();
    if (state.drill && !state.drill.done) stopDrill();
    say(state.south ? 'Gespiegeld: je rechtervoet staat nu voor, je linkervoet achter.' : 'Terug naar de stand voor rechtshandigen: je linkervoet staat voor.');
  });
  $('#mat-reset').addEventListener('click', () => {
    if (state.busy) return;
    if (state.drill && !state.drill.done) stopDrill();
    reset(); say('Je staat weer in het midden, in de stand.');
  });

  /* oefenreeks */
  const DRILLS = [
    ['voor', 'voor', 'links', 'achter'],
    ['rechts', 'voor', 'achter', 'achter', 'links'],
    ['achter', 'draai', 'voor', 'rechts', 'links'],
  ];
  let drillNo = 0;
  function renderDrill() {
    const dr = state.drill;
    drillList.replaceChildren(...dr.seq.map((c, i) => {
      const li = document.createElement('li');
      li.className = i < dr.i ? 'is-ok' : i === dr.i && !dr.done ? 'is-now' : '';
      if (i === dr.i && !dr.done) li.setAttribute('aria-current', 'step');
      li.innerHTML = `<b>${i + 1}</b>${NAME[c]}`;
      return li;
    }));
  }
  function startDrill() {
    if (state.busy) return;
    state.drill = { seq: DRILLS[drillNo++ % DRILLS.length], i: 0, done: false };
    reset();
    renderDrill();
    drillBtn.textContent = 'Andere reeks';
    drillMsg.classList.remove('is-done');
    drillMsg.textContent = `Stap 1 van ${state.drill.seq.length}: ${NAME[state.drill.seq[0]]}.`;
    say('Je staat in het midden. Volg de reeks, stap voor stap.');
  }
  function advanceDrill() {
    const dr = state.drill; dr.i++;
    if (dr.i >= dr.seq.length) {
      dr.done = true;
      $$('[data-gen]', mat).forEach(n => n.classList.remove('m-old'));
      drillMsg.classList.add('is-done');
      drillMsg.textContent = 'Reeks gelukt! Kijk naar je spoor: je voeten hebben elkaar nergens gekruist of geraakt.';
      drillBtn.textContent = 'Nog een reeks';
    } else {
      drillMsg.textContent = `Goed zo. Stap ${dr.i + 1} van ${dr.seq.length}: ${NAME[dr.seq[dr.i]]}.`;
    }
    renderDrill();
  }
  function stopDrill() {
    state.drill = null; drillList.replaceChildren();
    drillBtn.textContent = 'Start een reeks';
    drillMsg.classList.remove('is-done');
    drillMsg.textContent = 'Vier of vijf stappen achter elkaar. Je krijgt ze één voor één.';
  }
  drillBtn.addEventListener('click', startDrill);
  drillMsg.setAttribute('role', 'status');

  reset();
})();
