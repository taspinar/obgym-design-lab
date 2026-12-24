/* OB Gym — concept 04 "De Bandage"
   1. Mobiel menu
   2. De band: één doorlopende route, berekend uit de echte posities van de secties,
      opgebouwd uit rechte stukken met een vouw op elke hoek, en afgerold terwijl je scrolt.
   3. Wikkelgids: zeven stappen op een hand. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------------- 1. menu ---------------- */
  const menuBtn = $('.menu-btn');
  const nav = $('#nav');
  if (menuBtn && nav) {
    const setOpen = open => {
      nav.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      $('.menu-txt', menuBtn).textContent = open ? 'Sluiten' : 'Menu';
    };
    menuBtn.addEventListener('click', () => setOpen(menuBtn.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') { setOpen(false); menuBtn.focus(); }
    });
    matchMedia('(min-width: 1100px)').addEventListener('change', () => setOpen(false));
  }

  /* ---------------- 2. de band ---------------- */
  const page = $('#page');
  const NS = 'http://www.w3.org/2000/svg';
  const wide = matchMedia('(min-width: 1000px)');
  let svg, segs = [], total = 0, cur = 0, target = 0, raf = 0, drawnY = 0, lastKey = '';

  function geometry() {
    const pr = page.getBoundingClientRect();
    const probe = $('#probe').getBoundingClientRect();
    const W = probe.height, lanePad = probe.width, desk = wide.matches;
    const box = el => {
      const r = el.getBoundingClientRect();
      return { l: r.left - pr.left, r: r.right - pr.left, t: r.top - pr.top, b: r.bottom - pr.top };
    };
    const sec = id => (id === 'foot' ? $('.foot') : document.getElementById(id));
    const lane = (id, side) => {
      const w = box($('.wrap', sec(id)));
      if (side === 'C') return (w.l + w.r) / 2;
      return side === 'L' ? w.l - lanePad / 2 : w.r + lanePad / 2;
    };
    const top = id => box(sec(id)).t;
    const slant = desk ? 56 : W < 26 ? 26 : 36;

    const pts = [];
    const P = (x, y) => pts.push([x, y]);
    const X = () => pts[pts.length - 1][0];
    // schuin oversteken naar een andere baan, rond hoogte y
    const cross = (xTo, y) => { P(X(), y - slant / 2); P(xTo, y + slant / 2); };

    // begin: de duimlus in de hero
    const loop = box($('#loop-spot'));
    const sx = loop.r, sy = (loop.t + loop.b) / 2;
    const xr = lane('top', 'R');
    P(sx, sy);
    P(xr, sy + Math.max(desk ? 70 : 20, Math.min(150, (xr - sx) * 0.34)));

    cross(lane('over', 'L'), top('over'));
    cross(lane('omar', 'R'), top('omar'));
    cross(lane('wikkel', 'L'), top('wikkel'));

    // aanbod: op desktop door het midden, achter de drie panelen langs
    if (desk) {
      const o = box($('#offers'));
      cross(lane('aanbod', 'C'), o.t - 75);
      cross(lane('rooster', 'R'), top('rooster'));
    }

    // rooster: de band is de lijn tussen de dagen (heen en weer, als om een pols)
    const rows = $$('#rooster-table tbody tr').map(box);
    const ys = rows.map(r => r.t).concat(rows[rows.length - 1].b);
    let a = desk ? lane('rooster', 'R') : lane('rooster', 'L');
    let b = desk ? lane('rooster', 'L') : lane('rooster', 'R');
    ys.forEach(y => { P(a, y); P(b, y); [a, b] = [b, a]; });
    // vier lijnen: de band eindigt weer aan de kant waar hij begon

    if (!desk) cross(lane('tarieven', 'R'), top('tarieven'));
    if (desk) {
      const q = box($('#quotes'));
      cross(lane('ervaringen', 'C'), q.t - 75);
    } else {
      cross(lane('ervaringen', 'L'), top('ervaringen'));
    }
    cross(lane('contact', 'R'), top('contact'));

    // einde: de opgerolde bandage in de voet
    const roll = box($('#roll-spot'));
    P(X(), roll.t);

    // opschonen: dubbele punten weg, rechte stukken samenvoegen
    const clean = [];
    for (const p of pts) {
      const q = clean[clean.length - 1];
      if (q && Math.hypot(p[0] - q[0], p[1] - q[1]) < 1) continue;
      clean.push(p);
      while (clean.length >= 3) {
        const [p0, p1, p2] = clean.slice(-3);
        const ax = p1[0] - p0[0], ay = p1[1] - p0[1], bx = p2[0] - p1[0], by = p2[1] - p1[1];
        if (Math.abs(ax * by - ay * bx) < 0.5 && ax * bx + ay * by > 0) clean.splice(-2, 1); else break;
      }
    }
    return { pts: clean, W, desk, loop, roll: { x: X(), t: roll.t, b: roll.b }, w: pr.width, h: pr.height };
  }

  function weave(id, W, base) {
    // visgraat: banen met afwisselend schuine draden, lichtere zelfkant
    const rows = W > 40 ? 6 : 4, rh = (W - 8) / rows, tw = 7;
    let d = '';
    for (let i = 0; i < rows; i++) {
      const y0 = 4 + i * rh, y1 = y0 + rh;
      d += i % 2 ? `M0 ${y0}L${tw} ${y1}` : `M0 ${y1}L${tw} ${y0}`;
    }
    return `<pattern id="${id}" patternUnits="userSpaceOnUse" x="0" y="${-W / 2}" width="${tw}" height="${W}">
      <rect width="${tw}" height="${W}" fill="${base}"/>
      <path d="${d}" stroke="#5b4a2c" stroke-opacity=".3" stroke-width="1" fill="none"/>
      <rect width="${tw}" height="3.2" fill="#f7f1e2"/><rect y="${W - 3.2}" width="${tw}" height="3.2" fill="#f7f1e2"/>
      <path d="M0 3.7h${tw}M0 ${W - 3.7}h${tw}" stroke="#5b4a2c" stroke-opacity=".4" stroke-width="1"/>
    </pattern>`;
  }

  function build() {
    const g = geometry();
    const key = JSON.stringify([g.pts.map(p => p.map(Math.round)), g.W, Math.round(g.h)]);
    if (key === lastKey) return;
    lastKey = key;
    const { pts, W } = g, h = W / 2;

    if (!svg) {
      svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'band');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
      page.prepend(svg);
    }

    const dirs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], len = Math.hypot(dx, dy);
      dirs.push({ x: dx / len, y: dy / len, len });
    }
    // vouwlijn op een hoek, uitgedrukt in het lokale stelsel van een segment
    const local = (v, d) => ({ x: v.x * d.x + v.y * d.y, y: -v.x * d.y + v.y * d.x });
    const skew = (dA, dB, dLocal) => {
      const c = local({ x: dA.x + dB.x, y: dA.y + dB.y }, dLocal);
      const k = h * c.x / (Math.abs(c.y) < 0.05 ? 0.05 * Math.sign(c.y || 1) : c.y);
      return Math.max(-2 * W, Math.min(2 * W, k));
    };

    let out = `<defs>${weave('bw-a', W, '#e9dfc9')}${weave('bw-b', W, '#dccfb2')}</defs>`;
    const meta = [];
    let acc = 0;
    dirs.forEach((d, i) => {
      const ks = i > 0 ? skew(dirs[i - 1], d, d) : 0;
      const ke = i < dirs.length - 1 ? skew(d, dirs[i + 1], d) : 0;
      const poly = [[-ks, -h], [d.len - ke, -h], [d.len + ke, h], [ks, h]];
      let fold = '', qx = 0;
      if (i > 0) {
        const a = local(dirs[i - 1], d);
        const Q = a.y > 0 ? [ks - W * a.x / a.y, -h] : [-ks + W * a.x / a.y, h];
        qx = Q[0];
        fold = `<polygon points="${-ks},${-h} ${ks},${h} ${Q[0]},${Q[1]}" fill="#2a1d0c" fill-opacity=".3"/>
                <path d="M${-ks} ${-h}L${ks} ${h}" stroke="#2a1d0c" stroke-opacity=".5" stroke-width="1"/>`;
      }
      let stitch = '';
      if (i === 0) {
        const s = W * 0.78, o = (W - s) / 2;
        stitch = `<g fill="none" stroke="#c8372d" stroke-width="${W > 30 ? 2 : 1.5}" stroke-dasharray="${W > 30 ? '5 3.5' : '3 2.5'}">
          <rect x="${o}" y="${-s / 2}" width="${s}" height="${s}"/><path d="M${o} ${-s / 2}l${s} ${s}M${o} ${s / 2}l${s} ${-s}"/></g>`;
      }
      const xmin = Math.min(-Math.abs(ks), qx, 0), xmax = d.len + Math.abs(ke);
      const ang = Math.atan2(d.y, d.x) * 180 / Math.PI;
      out += `<g transform="translate(${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)}) rotate(${ang.toFixed(3)})">
        <svg class="seg" x="${xmin.toFixed(2)}" y="${-h}" width="0" height="${W}" overflow="hidden">
          <g transform="translate(${(-xmin).toFixed(2)} ${h})">
            <polygon points="${poly.map(p => p.map(n => n.toFixed(2)).join(',')).join(' ')}" fill="url(#bw-${i % 2 ? 'b' : 'a'})"/>
            ${fold}${stitch}
          </g>
        </svg></g>`;
      meta.push({ start: acc, len: d.len, xmin, xmax, y0: pts[i][1], y1: pts[i + 1][1], p: -1 });
      acc += d.len;
    });
    total = acc;

    // duimlus (rood = hier begin je)
    const L = g.loop, lw = Math.max(9, Math.round(W * 0.42)), ly = (L.t + L.b) / 2, lh = (L.b - L.t) / 2 - lw / 2, lx = L.l + lw / 2, lr = L.r + 2;
    const lp = `M${lr} ${ly - lw * 0.15}C${lr - (lr - lx) * 0.45} ${ly - lh * 1.25} ${lx} ${ly - lh * 1.2} ${lx} ${ly}C${lx} ${ly + lh * 1.2} ${lr - (lr - lx) * 0.45} ${ly + lh * 1.25} ${lr} ${ly + lw * 0.15}`;
    out = out.replace('</defs>', '</defs>' +
      `<g fill="none" stroke-linecap="butt"><path d="${lp}" stroke="#c8372d" stroke-width="${lw}"/>
       <path d="${lp}" stroke="#7d1d16" stroke-opacity=".55" stroke-width="1" stroke-dasharray="1 3" transform="translate(0 0)"/>
       <path d="${lp}" stroke="#e9897c" stroke-opacity=".55" stroke-width="${lw - 3}" stroke-dasharray="1 4"/></g>`);

    // de rol in de voet
    const R = g.roll, rd = R.b - R.t, rw = W + 8, rx = R.x - rw / 2, cap = Math.max(7, W * 0.2);
    let lines = '';
    [18, 38, 56, 70, 80].forEach(deg => {
      const o = (rd / 2) * Math.sin(deg * Math.PI / 180);
      lines += `M${rx} ${R.t + rd / 2 - o}h${rw}M${rx} ${R.t + rd / 2 + o}h${rw}`;
    });
    out += `<g class="roll">
      <path d="M${rx} ${R.t}h${rw}a${cap} ${rd / 2} 0 0 1 0 ${rd}h${-rw}a${cap} ${rd / 2} 0 0 1 0 ${-rd}z" fill="#dccfb2"/>
      <path d="${lines}" stroke="#5b4a2c" stroke-opacity=".34" stroke-width="1" fill="none"/>
      <ellipse cx="${rx + rw}" cy="${R.t + rd / 2}" rx="${cap}" ry="${rd / 2}" fill="#e9dfc9" stroke="#5b4a2c" stroke-opacity=".5"/>
      <ellipse cx="${rx + rw}" cy="${R.t + rd / 2}" rx="${cap * 0.62}" ry="${rd * 0.31}" fill="none" stroke="#5b4a2c" stroke-opacity=".45"/>
      <ellipse cx="${rx + rw}" cy="${R.t + rd / 2}" rx="${cap * 0.28}" ry="${rd * 0.14}" fill="#5b4a2c" fill-opacity=".35" stroke="#5b4a2c" stroke-opacity=".45"/>
    </g>`;

    svg.innerHTML = out;
    segs = meta;
    $$('.seg', svg).forEach((el, i) => { segs[i].el = el; });

    cur = reduce.matches ? total : Math.min(total, lengthAt(drawnY));
    paint();
    onScroll();
  }

  // hoeveel band is er afgerold als de band tot hoogte y zichtbaar mag zijn
  function lengthAt(y) {
    let sum = 0;
    for (const s of segs) {
      const lo = Math.min(s.y0, s.y1), hi = Math.max(s.y0, s.y1);
      if (y >= hi) { sum += s.len; continue; }
      if (y > lo && hi > lo) sum += s.len * (y - lo) / (hi - lo);
      break;
    }
    return sum;
  }

  function paint() {
    for (const s of segs) {
      const p = Math.max(0, Math.min(1, (cur - s.start) / s.len));
      if (p === s.p) continue;
      s.p = p;
      s.el.setAttribute('width', p <= 0 ? 0 : (-s.xmin + p * s.xmax).toFixed(1));
    }
  }

  function tick() {
    const diff = target - cur;
    if (diff <= 0.5) { cur = Math.max(cur, target); paint(); raf = 0; return; }
    cur += Math.max(Math.min(diff, 9), diff * 0.085);
    paint();
    raf = requestAnimationFrame(tick);
  }

  function onScroll() {
    if (!segs.length) return;
    const pr = page.getBoundingClientRect();
    const vh = innerHeight;
    let y = -pr.top + vh * 0.8;
    if (pr.bottom - vh < 6) y = Infinity;          // onderaan: alles afgerold
    drawnY = Math.max(drawnY, y);
    if (reduce.matches) { cur = target = total; paint(); return; }
    target = Math.max(target, Math.min(total, lengthAt(drawnY)));
    if (!raf && target > cur) raf = requestAnimationFrame(tick);
  }

  if (page && $('#loop-spot') && $('#roll-spot')) {
    let t = 0;
    const rebuild = () => { clearTimeout(t); t = setTimeout(build, 90); };
    build();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', rebuild);
    addEventListener('load', build);
    if ('ResizeObserver' in window) new ResizeObserver(rebuild).observe(page);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
    reduce.addEventListener('change', () => { lastKey = ''; build(); });
  }

  /* ---------------- 3. wikkelgids ---------------- */
  const guide = $('#wguide');
  if (guide) {
    const items = $$('#wg-steps li', guide);
    const steps = $$('.wstep', guide);
    const masks = steps.map(s => $(`#wm${s.dataset.step} .draw`, guide));
    const prev = $('#wg-prev'), next = $('#wg-next'), dots = $('#wg-dots'), live = $('#wg-live'), now = $('#wg-now');
    const n = items.length;
    let step = 0;

    items.forEach((li, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', `Stap ${i + 1}: ${$('strong', li).textContent.replace(/\.$/, '')}`);
      b.addEventListener('click', () => go(i, true));
      dots.appendChild(b);
    });
    const dotBtns = $$('button', dots);

    function go(i, announce) {
      step = Math.max(0, Math.min(n - 1, i));
      items.forEach((li, k) => li.classList.toggle('is-current', k === step));
      steps.forEach((s, k) => s.classList.toggle('is-current', k === step));
      masks.forEach((m, k) => m.classList.toggle('is-off', k > step));
      dotBtns.forEach((b, k) => {
        b.classList.toggle('is-done', k < step);
        if (k === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
      prev.disabled = step === 0;
      next.textContent = step === n - 1 ? 'Opnieuw' : 'Volgende';
      now.textContent = step + 1;
      if (announce) live.textContent = `Stap ${step + 1} van ${n}. ${items[step].textContent}`;
    }
    prev.addEventListener('click', () => go(step - 1, true));
    next.addEventListener('click', () => go(step === n - 1 ? 0 : step + 1, true));
    $('.wg-panel', guide).addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); go(step + 1, true); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); go(step - 1, true); }
      else if (e.key === 'Home') { e.preventDefault(); go(0, true); }
      else if (e.key === 'End') { e.preventDefault(); go(n - 1, true); }
    });
    go(0, false);
  }
})();
