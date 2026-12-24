/* OB Gym — concept 03 "Jaarringen"
   Eén generator tekent alle doorsnedes: gesloten krommen rond een middelpunt,
   waarvan de straal met vloeiende, vaste (seeded) ruis wordt verstoord. */
(() => {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const TAU = Math.PI * 2;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const deg = d => d * Math.PI / 180;

  /* ---------- ringgenerator ---------- */

  function mulberry32(a) {
    return () => {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* Een "stam": een vaste set lage harmonischen. Buurringen delen dezelfde
     harmonischen met een langzaam verschuivende fase, dus de golf loopt door. */
  function trunk(seed, amp = 0.05) {
    const rand = mulberry32(seed);
    const H = [];
    let norm = 0;
    for (let k = 1; k <= 7; k++) {
      const a = (0.55 + 0.9 * rand()) / Math.pow(k, 1.1);
      H.push({ k, a, p: rand() * TAU, q: (rand() - 0.5) * 6 });
      norm += a;
    }
    const radius = (theta, r, R) => {
      const t = r / R;
      let w = 0;
      for (const h of H) w += h.a * Math.sin(h.k * theta + h.p + h.q * t);
      return r + (r * amp + 0.5) * (w / norm) * 2.4;
    };
    const point = (cx, cy, r, R, theta) => {
      const rr = radius(theta, r, R);
      return [cx + rr * Math.cos(theta), cy + rr * Math.sin(theta)];
    };
    const path = (cx, cy, r, R, start = -Math.PI / 2) => {
      const n = Math.max(20, Math.min(90, Math.round(r / 3.5) + 18));
      const P = [];
      for (let i = 0; i < n; i++) P.push(point(cx, cy, r, R, start + i / n * TAU));
      const f = v => v.toFixed(1);
      let d = `M${f(P[0][0])} ${f(P[0][1])}`;
      for (let i = 0; i < n; i++) {
        const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
        d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
      }
      return d + 'Z';
    };
    return { rand, radius, point, path };
  }

  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function svgRoot(w, h) {
    return el('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, 'aria-hidden': 'true', focusable: 'false' });
  }
  function ring(parent, tr, cx, cy, r, R, i, cls, start) {
    const p = el('path', { d: tr.path(cx, cy, r, R, start), class: 'ring ' + (cls || ''), pathLength: 1, fill: 'none' }, parent);
    p.style.setProperty('--i', i);
    return p;
  }
  function text(parent, x, y, str, cls, anchor, i) {
    const t = el('text', { x: x.toFixed(1), y: y.toFixed(1), class: 'lbl ' + (cls || ''), 'text-anchor': anchor || 'start' }, parent);
    t.textContent = str;
    if (i != null) t.style.setProperty('--i', i);
    return t;
  }
  function dot(parent, x, y, r, cls, i) {
    const c = el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r, class: cls }, parent);
    if (i != null) c.style.setProperty('--i', i);
    return c;
  }

  /* ---------- de figuren ---------- */

  const figs = {};

  figs.hero = (w, h) => {
    const s = svgRoot(w, h);
    const desk = w >= 900;
    const cx = desk ? w * 0.75 : w * 0.5;
    const cy = desk ? h * 0.52 : h * 0.6;
    const R = desk ? Math.max(h * 0.8, w * 0.36) : Math.min(Math.max(w * 0.72, h * 0.85), (cy - 58) * 1.8);
    const N = 36, sp = R / N;
    const tr = trunk(15, 0.055);
    const months = [9, 17, 26, 35];
    const GROUP = 20;
    for (let i = 1; i <= N; i++) {
      const thick = months.includes(i);
      const p = ring(s, tr, cx, cy, i * sp, R, i, i === GROUP ? 'r-group' : thick ? 'r-month' : 'r-thin', deg(-90 + i * 23));
      p.style.opacity = (i === GROUP ? 0.9 : (thick ? 0.8 : 0.55) - 0.4 * Math.pow(i / N, 1.6)).toFixed(2);
    }
    for (let k = 0; k < 9; k++) {
      const [x, y] = tr.point(cx, cy, GROUP * sp, R, deg(k * 40 + 14));
      dot(s, x, y, desk ? 5.5 : 4, 'd-group late', GROUP + k);
    }
    dot(s, cx, cy, desk ? 7.5 : 6, 'd-you late', 0);
    text(s, cx + 15, cy - 3, 'jij', 'l-you l-strong halo late', 'start', 1);
    text(s, cx + 15, cy + 14, 'je eerste les', 'halo late', 'start', 2);
    let p = tr.point(cx, cy, 5 * sp, R, deg(-58));
    text(s, p[0] + 7, p[1] - 5, 'één training', 'halo late', 'start', 6);
    p = tr.point(cx, cy, 9 * sp, R, deg(152));
    text(s, p[0] - 8, p[1] + 5, 'een maand verder', 'l-strong halo late', 'end', 10);
    p = tr.point(cx, cy, GROUP * sp, R, deg(desk ? -122 : -98));
    text(s, p[0], p[1] - 12, 'de groep om je heen', 'l-group l-strong halo late', 'middle', GROUP + 4);
    return s;
  };

  figs.values = (w) => {
    const s = svgRoot(w, w);
    const cx = w / 2, cy = w / 2, R = w / 2 - 16;
    const tr = trunk(7, 0.045);
    const mr = w < 380 ? 9.5 : 12;
    const marks = el('g', {}, null);
    for (let i = 0; i < 7; i++) {
      const r = R * (0.2 + 0.8 * i / 6);
      const cls = i < 4 ? 'v-you' : 'v-group';
      const p = ring(s, tr, cx, cy, r, R, i * 3, 'r-value ' + cls, deg(-80 + i * 14));
      p.dataset.ring = i + 1;
      const [x, y] = tr.point(cx, cy, r, R, deg(-80 + i * 14));
      const g = el('g', { class: 'mark late ' + cls, 'data-ring': i + 1 }, marks);
      g.style.setProperty('--i', i * 3 + 4);
      el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: mr }, g);
      const t = el('text', { x: x.toFixed(1), y: (y + 4.2).toFixed(1), 'text-anchor': 'middle' }, g);
      t.textContent = i + 1;
    }
    s.appendChild(marks);
    dot(s, cx, cy, 6.5, 'd-you late', 0);
    text(s, cx, cy + 22, 'jij', 'l-you l-strong halo late', 'middle', 1);
    return s;
  };

  figs.omar = (w) => {
    const s = svgRoot(w, w);
    const cx = w / 2, cy = w / 2;
    const P = w * 0.56 / 2;                 // straal van het portret (css: 56%)
    const R = w / 2 - 4;
    const r0 = P + 3, sp = (R - r0) / 16.4;
    const tr = trunk(1066, 0.022);
    el('circle', { cx, cy, r: P + 1.5, class: 'o-heart', fill: 'none' }, s);
    for (let i = 1; i <= 15; i++) {
      const five = i % 5 === 0;
      ring(s, tr, cx, cy, r0 + i * sp, R, i * 2, five ? 'o-five' : 'o-year', deg(-90 + i * 31));
    }
    const open = ring(s, tr, cx, cy, r0 + 16 * sp, R, 34, 'o-open late', deg(20));
    open.removeAttribute('pathLength');
    [5, 10, 15].forEach(n => {
      const [x, y] = tr.point(cx, cy, r0 + n * sp, R, deg(42));
      text(s, x, y + 4, String(n), 'o-num halo-dark late', 'middle', n * 2 + 4);
    });
    return s;
  };

  function offer(n, dots, centre) {
    return (w) => {
      const sp = w < 300 ? 13 : 16;
      const R = n * sp, h = 2 * R + 64;
      const s = svgRoot(w, h);
      const cx = w / 2, cy = R + 40;
      const tr = trunk(60 + n, 0.05);
      for (let i = 1; i <= n; i++) ring(s, tr, cx, cy, i * sp, R, i * 2, i === n ? 'r-group' : 'r-ten', deg(-90 + i * 40));
      for (let k = 0; k < dots; k++) {
        const [x, y] = tr.point(cx, cy, R, R, deg(-90 + (k + 0.5) * 360 / dots));
        dot(s, x, y, 5, 'd-group late', n * 2 + k);
      }
      dot(s, cx, cy, 6.5, 'd-you late', 0);
      text(s, cx + 12, cy + 4.5, centre, 'l-you l-strong halo late', 'start', 1);
      const top = tr.point(cx, cy, R, R, deg(-90));
      text(s, cx, top[1] - 13, 'de groep', 'l-group l-strong late', 'middle', n * 2 + 2);
      return s;
    };
  }
  figs.jeugd = offer(6, 5, 'je kind');
  figs.volwassenen = offer(9, 7, 'jij');

  figs.pt = (w) => {
    const R = 46, h = 2 * R + 64;
    const s = svgRoot(w, h);
    const cx = w / 2, cy = R + 34;
    const tr = trunk(101, 0.06);
    ring(s, tr, cx, cy, R, R, 1, 'r-group', deg(-90));
    const [x, y] = tr.point(cx, cy, R, R, deg(-32));
    dot(s, x, y, 5.5, 'd-group late', 3);
    text(s, x + 11, y + 4.5, 'Omar', 'l-group l-strong late', 'start', 4);
    dot(s, cx, cy, 6.5, 'd-you late', 0);
    text(s, cx, cy + 21, 'jij', 'l-you l-strong late', 'middle', 1);
    return s;
  };

  figs.week = (w) => {
    const small = w < 420;
    const r = Math.min(136, w * 0.21 + (small ? 0 : 30));
    const cx = w * (small ? 0.42 : 0.44), cy = r + 74, h = cy + r + 44;
    const s = svgRoot(w, h);
    const tr = trunk(7 * 24, 0.04);
    ring(s, tr, cx, cy, r, r, 0, 'r-group', deg(-64));
    const days = [
      ['Maandag', 'ma', '18:00 – 19:00', '19:00 – 20:30'], ['Dinsdag', 'di'], ['Woensdag', 'wo', '18:00 – 19:00', '19:00 – 20:30'],
      ['Donderdag', 'do'], ['Vrijdag', 'vr'], ['Zaterdag', 'za'], ['Zondag', 'zo', '11:00 – 12:00', '12:00 – 13:30'],
    ];
    const lh = small ? 15 : 17;
    days.forEach((d, i) => {
      const a = deg(-64 + i * 360 / 7);
      const [x, y] = tr.point(cx, cy, r, r, a);
      if (d.length > 2) {
        dot(s, x, y, small ? 9 : 11, 'd-group late', 2 + i);
        let tx, ty, anchor;
        if (i === 0) { tx = x - 8; ty = y - 22 - lh * 2; anchor = 'start'; }
        else if (i === 6) { tx = x + 8; ty = y - 22 - lh * 2; anchor = 'end'; }
        else { tx = x + 20; ty = y - lh + 8; anchor = 'start'; }
        text(s, tx, ty, d[0], 'l-group l-strong l-day late', anchor, 3 + i);
        text(s, tx, ty + lh, 'jeugd ' + d[2], 'l-time late', anchor, 3 + i);
        text(s, tx, ty + lh * 2, '15+ ' + d[3], 'l-time late', anchor, 3 + i);
      } else {
        dot(s, x, y, 4, 'd-rest late', 2 + i);
        const ox = Math.cos(a) * 17, oy = Math.sin(a) * 17;
        text(s, x + ox, y + oy + 4, d[1], 'l-rest late', 'middle', 3 + i);
      }
    });
    text(s, cx, cy - 2, 'de week', 'l-strong late', 'middle', 1);
    text(s, cx, cy + 15, '3 trainingsdagen', 'l-time late', 'middle', 1);
    return s;
  };

  /* ---------- "Laat je eigen ring groeien" ---------- */

  const tool = { keer: 2, maanden: 6 };
  const WEKEN = 4.33;
  const trainingen = (k, m) => Math.round(k * WEKEN * m);

  figs.tool = (w) => {
    const s = svgRoot(w, w);
    const cx = w / 2, cy = w / 2, Rmax = w / 2 - 12, r0 = 5;
    const n = trainingen(tool.keer, tool.maanden);
    const sp = Math.min(5.5, (Rmax - r0) / n);
    const tr = trunk(2631, 0.05);
    const thick = new Set();
    for (let m = 1; m <= tool.maanden; m++) thick.add(trainingen(tool.keer, m));
    const thin = Math.max(0.45, Math.min(1, sp * 0.3));
    for (let i = 1; i <= n; i++) {
      const p = el('path', { d: tr.path(cx, cy, r0 + i * sp, Rmax, deg(-90)), fill: 'none', class: thick.has(i) ? 't-month' : 't-thin' }, s);
      if (!thick.has(i)) p.setAttribute('stroke-width', thin.toFixed(2));
    }
    dot(s, cx, cy, 4.5, 'd-you');
    const outer = r0 + n * sp;
    const inside = outer > Rmax - 84;
    const [x, y] = tr.point(cx, cy, outer, Rmax, deg(-48));
    const label = `maand ${tool.maanden}`;
    if (inside) text(s, x - 9, y + 15, label, 'l-strong halo', 'end');
    else text(s, x + 8, y - 6, label, 'l-strong halo', 'start');
    return s;
  };

  /* ---------- monteren, groeien bij binnenkomst, opnieuw tekenen bij andere breedte ---------- */

  const mounted = [];
  document.querySelectorAll('[data-fig]').forEach(host => {
    const name = host.dataset.fig;
    if (!figs[name]) return;
    const st = { host, name, w: 0, h: 0, entered: reduce || name === 'tool' };
    st.render = (force) => {
      const w = Math.round(host.clientWidth), h = Math.round(host.clientHeight);
      if (!w) return;
      if (!force && w === st.w && (name !== 'hero' || h === st.h)) return;
      st.w = w; st.h = h;
      const s = figs[name](w, h);
      if (!st.entered) s.classList.add('grow');
      host.replaceChildren(s);
    };
    st.render();
    mounted.push(st);
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const st = mounted.find(m => m.host === e.target);
        io.unobserve(e.target);
        if (!st || st.entered) return;
        st.entered = true;
        const s = st.host.querySelector('svg');
        if (s) requestAnimationFrame(() => requestAnimationFrame(() => s.classList.add('in')));
      });
    }, { threshold: 0.25 });
    mounted.forEach(st => { if (!st.entered) io.observe(st.host); });
  } else {
    mounted.forEach(st => { st.entered = true; st.render(true); });
  }

  let raf = 0;
  const rerender = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => mounted.forEach(st => st.render())); };
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(rerender);
    mounted.forEach(st => ro.observe(st.host));
  } else {
    addEventListener('resize', rerender);
  }

  /* ---------- ringtool: invoer ---------- */

  const form = document.getElementById('ringtool');
  if (form) {
    const keer = form.elements.keer, maanden = form.elements.maanden;
    const readout = document.getElementById('rt-readout');
    const outK = document.getElementById('rt-keer-out'), outM = document.getElementById('rt-maanden-out');
    const st = mounted.find(m => m.name === 'tool');
    const update = () => {
      tool.keer = +keer.value; tool.maanden = +maanden.value;
      const n = trainingen(tool.keer, tool.maanden);
      const mTxt = tool.maanden === 1 ? '1 maand' : `${tool.maanden} maanden`;
      const nTxt = n === 1 ? '1 training' : `${n} trainingen`;
      readout.innerHTML = `${tool.keer} keer per week, ${mTxt} = <strong>${nTxt}</strong>`;
      outK.textContent = tool.keer + '×';
      outM.textContent = tool.maanden;
      keer.setAttribute('aria-valuetext', `${tool.keer} keer per week`);
      maanden.setAttribute('aria-valuetext', mTxt);
      if (st) {
        st.render(true);
        st.host.setAttribute('aria-label', `Jouw doorsnede: ${n} ringen, één per training, met ${tool.maanden === 1 ? 'één dikkere ring voor de maand' : tool.maanden + ' dikkere ringen voor elke maand'}.`);
      }
    };
    keer.addEventListener('input', update);
    maanden.addEventListener('input', update);
    form.addEventListener('submit', e => e.preventDefault());
    update();
  }

  /* ---------- waarden: lijst en ring wijzen elkaar aan ---------- */

  const valuesFig = document.querySelector('[data-fig="values"]');
  if (valuesFig) {
    const set = (n, on) => {
      valuesFig.querySelectorAll(`[data-ring="${n}"]`).forEach(x => x.classList.toggle('hot', on));
      document.querySelectorAll(`.values-list li[data-ring="${n}"]`).forEach(x => x.classList.toggle('hot', on));
    };
    document.querySelectorAll('.values-list li[data-ring]').forEach(li => {
      li.addEventListener('pointerenter', () => set(li.dataset.ring, true));
      li.addEventListener('pointerleave', () => set(li.dataset.ring, false));
    });
    valuesFig.addEventListener('pointerover', e => { const g = e.target.closest('[data-ring]'); if (g) set(g.dataset.ring, true); });
    valuesFig.addEventListener('pointerout', e => { const g = e.target.closest('[data-ring]'); if (g) set(g.dataset.ring, false); });
  }

  /* ---------- ervaringen: zes mensen in een kring (tabs) ---------- */

  const kring = document.querySelector('[data-kring]');
  if (kring) {
    const list = kring.querySelector('.quotes');
    const items = [...list.children];
    const stage = document.createElement('div');
    stage.className = 'kring-stage';
    const art = document.createElement('div');
    art.className = 'kring-art';
    art.setAttribute('aria-hidden', 'true');
    const tabs = document.createElement('div');
    tabs.className = 'kring-tabs';
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'Leden van OB Gym');
    const now = document.createElement('p');
    now.className = 'kring-now';
    now.setAttribute('aria-hidden', 'true');

    const side = ['top', 'right', 'right', 'bottom', 'left', 'left'];
    const btns = items.map((li, i) => {
      const name = li.querySelector('figcaption').textContent.trim();
      const a = deg(-90 + i * 60);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'kring-tab pos-' + side[i];
      b.id = 'kring-tab-' + i;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-controls', 'kring-panel-' + i);
      b.style.left = (50 + 43 * Math.cos(a)).toFixed(2) + '%';
      b.style.top = (50 + 43 * Math.sin(a)).toFixed(2) + '%';
      b.innerHTML = `<span class="kring-dot" aria-hidden="true">${li.dataset.initials}</span><span class="kring-who"></span>`;
      b.querySelector('.kring-who').textContent = name;
      li.id = 'kring-panel-' + i;
      li.setAttribute('role', 'tabpanel');
      li.setAttribute('aria-labelledby', b.id);
      li.tabIndex = 0;
      tabs.appendChild(b);
      return b;
    });
    list.setAttribute('role', 'presentation');

    const select = (i, focus) => {
      btns.forEach((b, j) => {
        const on = i === j;
        b.setAttribute('aria-selected', on);
        b.tabIndex = on ? 0 : -1;
        items[j].classList.toggle('is-on', on);
      });
      now.textContent = btns[i].getAttribute('aria-label');
      if (focus) btns[i].focus();
    };
    btns.forEach((b, i) => {
      b.addEventListener('click', () => select(i));
      b.addEventListener('keydown', e => {
        const k = e.key;
        let j = -1;
        if (k === 'ArrowRight' || k === 'ArrowDown') j = (i + 1) % btns.length;
        else if (k === 'ArrowLeft' || k === 'ArrowUp') j = (i + btns.length - 1) % btns.length;
        else if (k === 'Home') j = 0;
        else if (k === 'End') j = btns.length - 1;
        if (j < 0) return;
        e.preventDefault();
        select(j, true);
      });
    });

    const circle = document.createElement('div');
    circle.className = 'kring-circle';
    circle.append(art, tabs, now);
    stage.appendChild(circle);
    kring.insertBefore(stage, list);
    stage.appendChild(list);
    kring.classList.add('is-live');
    const hintEl = document.querySelector('[data-kring-hint]');
    if (hintEl) hintEl.textContent = 'Kies iemand uit de kring en lees wat die over OB Gym zegt.';

    const drawArt = () => {
      const w = Math.round(art.clientWidth);
      if (!w || w === drawArt.w) return;
      drawArt.w = w;
      const s = svgRoot(w, w);
      const tr = trunk(6, 0.03);
      const R = w * 0.43;
      s.appendChild(el('path', { d: tr.path(w / 2, w / 2, R, R, deg(-90)), fill: 'none', class: 'k-ring' }));
      btns.forEach((b, i) => {
        const [x, y] = tr.point(w / 2, w / 2, R, R, deg(-90 + i * 60));
        b.style.left = (x / w * 100).toFixed(2) + '%';
        b.style.top = (y / w * 100).toFixed(2) + '%';
      });
      art.replaceChildren(s);
    };
    drawArt();
    if ('ResizeObserver' in window) new ResizeObserver(drawArt).observe(art);
    select(1);
  }

  /* ---------- proefles: voor mezelf / voor mijn kind ---------- */

  const hint = document.getElementById('who-hint');
  if (hint) {
    const T = {
      mezelf: 'Volwassenen 15+: maandag en woensdag 19:00 – 20:30, zondag 12:00 – 13:30.',
      kind: 'Jeugd t/m 14 jaar: maandag en woensdag 18:00 – 19:00, zondag 11:00 – 12:00. Je kind traint apart van de volwassenen.',
    };
    const nameLabel = document.querySelector('label[for="f-naam"]');
    document.querySelectorAll('input[name="voor"]').forEach(r => r.addEventListener('change', () => {
      hint.textContent = T[r.value];
      if (nameLabel) nameLabel.textContent = r.value === 'kind' ? 'Je naam (ouder of verzorger)' : 'Je naam';
    }));
  }

  /* ---------- mobiel menu ---------- */

  const toggle = document.querySelector('.nav-toggle');
  const menu = document.getElementById('menu');
  if (toggle && menu) {
    const head = document.querySelector('.site-head');
    const close = (focus) => {
      toggle.setAttribute('aria-expanded', 'false');
      head.classList.remove('is-open');
      if (focus) toggle.focus();
    };
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', open);
      head.classList.toggle('is-open', open);
    });
    menu.addEventListener('click', e => { if (e.target.closest('a')) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && head.classList.contains('is-open')) close(true); });
    document.addEventListener('click', e => { if (head.classList.contains('is-open') && !head.contains(e.target)) close(); });
    matchMedia('(min-width: 1100px)').addEventListener('change', () => close());
  }
})();
