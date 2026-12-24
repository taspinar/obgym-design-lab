/* OB Gym — Beyond Impact
   Eén tekenregel voor de hele pagina: een punt zendt perfect ronde, gelijkmatig verdeelde haarlijnen uit
   die met de afstand vervagen. Interferentie wordt nergens getekend; ze ontstaat waar golven elkaar kruisen. */
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const NS = 'http://www.w3.org/2000/svg';

  // Ringen rond (cx, cy). Het golffront vertraagt (ease-out): ring i verschijnt op t = T·(1 − √(1 − p)).
  function rings(cx, cy, R, gap, base, k, T) {
    const n = Math.min(260, Math.floor(R / gap));
    let s = '';
    for (let i = 1; i <= n; i++) {
      const p = i / (n + 1);
      const o = base * Math.pow(1 - p, k);
      if (o < 0.014) break;
      const d = Math.round(T * (1 - Math.sqrt(1 - p)));
      s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${i * gap}" style="--o:${o.toFixed(3)};--d:${d}ms"/>`;
    }
    return s;
  }
  const far = (x, y, w, h) => Math.max(Math.hypot(x, y), Math.hypot(w - x, y), Math.hypot(x, h - y), Math.hypot(w - x, h - y));
  function num(el, name, def) {
    const v = getComputedStyle(el).getPropertyValue('--' + name).trim();
    if (v && !isNaN(parseFloat(v))) return parseFloat(v);
    return el.dataset[name] != null ? parseFloat(el.dataset[name]) : def;
  }

  /* ── de golf door de pagina ── */
  const waves = [...document.querySelectorAll('.wave')];
  function buildWave(w) {
    const host = w.closest('[data-waves]');
    if (!host) return;
    const wr = w.getBoundingClientRect();
    const light = w.classList.contains('wave--light');
    const on = w.dataset.on === '1';
    let html = '', sig = Math.round(wr.width) + 'x' + Math.round(wr.height);
    host.querySelectorAll('.src').forEach(s => {
      const r = s.getBoundingClientRect();
      const cx = r.left + r.width / 2 - wr.left, cy = r.top + r.height / 2 - wr.top;
      sig += '|' + Math.round(cx) + ',' + Math.round(cy);
      const reach = far(cx, cy, wr.width, wr.height);
      const R = Math.min(num(s, 'r', reach), reach, 2600);
      const gap = num(s, 'gap', 14);
      const base = num(s, 'o', 0.22) * (light ? 1.5 : 1);
      const k = num(s, 'k', 1.7);
      const T = Math.max(700, Math.min(1900, R * 1.5));
      html += `<g class="rings${on ? ' on' : ''}">${rings(cx, cy, R, gap, base, k, T)}</g>`;
    });
    if (w._sig === sig) return; // niets verschoven: de lopende golf niet onderbreken
    w._sig = sig;
    w.innerHTML = `<svg xmlns="${NS}" focusable="false">${html}</svg>`;
  }
  function reveal(host) {
    host.querySelectorAll('.wave').forEach(w => {
      w.dataset.on = '1';
      w.querySelectorAll('.rings').forEach(g => g.classList.add('on'));
    });
  }
  function buildAll() { waves.forEach(buildWave); }
  buildAll();

  const hosts = [...document.querySelectorAll('[data-waves]')];
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    reveal(e.target);
  }), { rootMargin: '0px 0px -22% 0px' });
  hosts.forEach(h => {
    if (h.id === 'top') requestAnimationFrame(() => requestAnimationFrame(() => reveal(h)));
    else io.observe(h);
  });

  /* ── het interferentieveld ── */
  const field = document.getElementById('field');
  if (field) {
    const svg = field.querySelector('.field-svg');
    const buttons = [...document.querySelectorAll('.toggles button')];
    const dots = [...field.querySelectorAll('.fsrc')];
    const panel = document.getElementById('panel');
    const status = document.getElementById('field-status');
    let shown = false;
    const state = () => Object.fromEntries(buttons.map(b => [b.dataset.source, b.getAttribute('aria-pressed') === 'true']));

    function buildField() {
      const fr = field.getBoundingClientRect();
      const st = state();
      const gap = fr.width < 600 ? 9 : 11;
      svg.querySelectorAll('g[data-g]').forEach(g => g.remove());
      dots.forEach(d => {
        const r = d.getBoundingClientRect();
        const cx = r.left + r.width / 2 - fr.left, cy = r.top + r.height / 2 - fr.top;
        const R = far(cx, cy, fr.width, fr.height);
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'rings' + (shown && st[d.dataset.source] ? ' on' : ''));
        g.dataset.g = d.dataset.source;
        g.innerHTML = rings(cx, cy, R, gap, 0.62, 1.15, Math.min(1900, R * 1.7));
        svg.insertBefore(g, svg.firstChild);
      });
    }
    const WORDS = ['geen', 'één', 'twee', 'drie', 'vier', 'vijf'];
    function apply() {
      const st = state();
      const names = buttons.filter(b => st[b.dataset.source]).map(b => b.textContent.trim());
      svg.querySelectorAll('g[data-g]').forEach(g => g.classList.toggle('on', shown && st[g.dataset.g]));
      dots.forEach(d => d.classList.toggle('on', st[d.dataset.source]));
      panel.querySelectorAll('[data-panel]').forEach(li => { li.hidden = !st[li.dataset.panel]; });
      const n = names.length;
      svg.style.setProperty('--dim', [1, 1, 1, .84, .72, .64][n]); // meer bronnen: elke golf iets lichter, het patroon blijft open
      const list = n > 1 ? names.slice(0, -1).join(', ') + ' en ' + names[n - 1] : names[0];
      status.textContent = n === 0 ? 'Alles staat uit. Zet een bron aan, of tik in het veld.'
        : n === 1 ? `Aan: ${list}. Eén punt, één golf.`
        : n === 5 ? 'Alle vijf aan. Zo ver reikt één training.'
        : `Aan: ${list}. ${WORDS[n][0].toUpperCase() + WORDS[n].slice(1)} golven, één patroon.`;
    }
    buttons.forEach(b => b.addEventListener('click', () => {
      b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
      apply();
    }));

    // Jouw eerste stoot: een tijdelijk punt waar je tikt.
    function drop(x, y) {
      const fr = field.getBoundingClientRect();
      const old = svg.querySelectorAll('.tap');
      if (RM.matches) old.forEach(t => t.remove());
      else if (old.length > 3) old[0].remove();
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'tap');
      const R = Math.min(460, Math.max(fr.width, fr.height) * 0.62);
      const left = x > fr.width - 170;
      g.innerHTML = `<g class="rings">${rings(x, y, R, fr.width < 600 ? 9 : 11, 0.7, 1.3, 1500)}</g>` +
        `<circle class="dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5.5"/>` +
        `<text x="${(x + (left ? -14 : 14)).toFixed(1)}" y="${(y + 4).toFixed(1)}"${left ? ' text-anchor="end"' : ''}>jouw eerste stoot</text>`;
      svg.appendChild(g);
      g.getBoundingClientRect();
      requestAnimationFrame(() => g.firstChild.classList.add('on'));
      if (!RM.matches) {
        setTimeout(() => g.classList.add('out'), 2600);
        setTimeout(() => g.remove(), 4200);
      }
    }
    field.addEventListener('click', e => {
      const fr = field.getBoundingClientRect();
      drop(e.clientX - fr.left, e.clientY - fr.top);
    });
    const SPOTS = [[.5, .5], [.3, .58], [.62, .4], [.8, .3], [.44, .28]];
    let spot = 0;
    document.getElementById('tap-btn').addEventListener('click', () => {
      const fr = field.getBoundingClientRect();
      const [fx, fy] = SPOTS[spot++ % SPOTS.length];
      drop(fr.width * fx, fr.height * fy);
    });

    buildField();
    apply();
    new IntersectionObserver((es, o) => es.forEach(e => {
      if (!e.isIntersecting) return;
      o.disconnect();
      shown = true;
      apply();
    }), { rootMargin: '0px 0px -25% 0px' }).observe(field);
    field._rebuild = buildField;
  }

  /* ── opnieuw meten als de maat verandert ── */
  let lastW = innerWidth, timer;
  function rebuild() { buildAll(); if (field) field._rebuild(); }
  addEventListener('resize', () => {
    if (innerWidth === lastW) return;
    lastW = innerWidth;
    clearTimeout(timer);
    timer = setTimeout(rebuild, 140);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(rebuild);
  addEventListener('load', rebuild);
  // Verschuift er iets binnen een sectie (een afbeelding die laadt, tekst die omloopt), dan opnieuw meten.
  if ('ResizeObserver' in window) {
    const sizes = new WeakMap();
    const ro = new ResizeObserver(es => es.forEach(e => {
      const h = Math.round(e.contentRect.height), was = sizes.get(e.target);
      sizes.set(e.target, h);
      if (was != null && was !== h) e.target.querySelectorAll('.wave').forEach(buildWave);
    }));
    hosts.forEach(h => ro.observe(h));
  }

  /* ── mobiel menu ── */
  const btn = document.querySelector('.menu-btn');
  const menu = document.getElementById('menu');
  if (btn && menu) {
    const set = open => { btn.setAttribute('aria-expanded', String(open)); menu.classList.toggle('open', open); };
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); } });
  }
})();
