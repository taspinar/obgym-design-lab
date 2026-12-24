/* OB Gym — The Art of Fighting
   1. Stijlwissel A · B · C (zet data-style op <html>, onthoudt de keuze voor deze sessie)
   2. Mobiel menu
   3. Groeilijn: één lijn door alle knopen, getekend op het raster, tekent mee met scrollen
   4. Tijdbalk per ronde + rondenavigator
   5. Bewegingsbanen tekenen één keer zodra ze in beeld komen */
(() => {
  const html = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const anim = html.classList.contains('anim');

  /* ---- 1. stijlwissel ---- */
  const KEY = 'obgym-aof-stijl';
  const groups = $$('[data-sw]');
  function setStyle(v, store) {
    html.dataset.style = v;
    groups.forEach(g => $$('input', g).forEach(i => { i.checked = i.value === v; }));
    if (store) { try { sessionStorage.setItem(KEY, v); } catch (e) { /* privémodus */ } }
  }
  groups.forEach(g => g.addEventListener('change', e => { if (e.target.matches('input[type=radio]')) setStyle(e.target.value, true); }));
  setStyle(html.dataset.style || 'a', false);

  /* ---- 2. mobiel menu ---- */
  const btn = $('.menu-btn'), menu = $('#menu');
  function toggleMenu(open) {
    btn.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    html.style.overflow = open ? 'hidden' : '';
  }
  btn.addEventListener('click', () => toggleMenu(btn.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', e => { if (e.target.closest('a')) toggleMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { toggleMenu(false); btn.focus(); } });
  matchMedia('(min-width: 1180px)').addEventListener('change', e => { if (e.matches) toggleMenu(false); });

  /* ---- 3 + 4. groeilijn, tijdbalk, navigator ---- */
  const page = $('.page'), svg = $('.traj');
  const rounds = $$('.round');
  const bars = rounds.map(r => $('.bar', r));
  const rlinks = $$('.rnav a');
  const cur = $('[data-cur]');
  const NS = 'http://www.w3.org/2000/svg';
  let segs = [], dots = [], rects = [], pageTop = 0, current = -1;

  /* elementen met data-snap beginnen op een rasterlijn van hun ronde */
  function snap(g) {
    $$('[data-snap]', page).forEach(el => {
      el.style.marginTop = '';
      const round = el.closest('.round');
      const base = parseFloat(getComputedStyle(el).marginTop) || 0;
      const off = el.getBoundingClientRect().top - round.getBoundingClientRect().top;
      const rem = ((off % g) + g) % g;
      if (rem > .75 && g - rem > .75) el.style.marginTop = (base + g - rem) + 'px';
    });
  }

  function build() {
    const n = parseInt(getComputedStyle(html).getPropertyValue('--n'), 10) || 9;
    const g = page.getBoundingClientRect().width / n;
    snap(g);
    const pr = page.getBoundingClientRect();
    pageTop = pr.top + scrollY;
    rects = rounds.map(r => { const b = r.getBoundingClientRect(); return { top: b.top + scrollY, h: b.height }; });

    const nodes = $$('[data-node]', page).map(el => {
      const b = el.getBoundingClientRect();
      return { x: Math.round((b.left - pr.left) * 10) / 10, y: Math.round((b.top - pr.top) * 10) / 10, type: el.dataset.node };
    });
    svg.textContent = '';
    segs = []; dots = [];
    for (let i = 1; i < nodes.length; i++) {
      const a = nodes[i - 1], b = nodes[i], dx = Math.abs(b.x - a.x);
      let d;
      if (b.type === 'direct' && a.type === 'direct') d = `M${a.x} ${a.y}L${b.x} ${b.y}`;
      else if (dx < 1 || b.y - dx <= a.y) d = `M${a.x} ${a.y}L${b.x} ${b.y}`;
      else d = `M${a.x} ${a.y}L${a.x} ${b.y - dx}L${b.x} ${b.y}`;   // recht omlaag, dan 45° naar de knoop
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
      segs.push({ el: p, len: p.getTotalLength(), t0: a.y, t1: b.y, last: -1 });
    }
    /* stukken die omhoog lopen (de grafiek in ronde 05) krijgen samen een eigen scrolltraject */
    for (let i = 0; i < segs.length; i++) {
      if (segs[i].t1 >= segs[i].t0) continue;
      let j = i; while (j < segs.length && nodes[j + 1].type === 'direct' && nodes[j].type === 'direct') j++;
      const first = Math.max(i - 1, 0), last = Math.min(j, segs.length - 1);   // inloop … uitloop
      const ys = nodes.slice(i, j + 1).map(nd => nd.y);
      const top = Math.min(...ys), h = Math.max(...ys) - top;
      const A = segs[first].t0, B = top + h * .2, C = top + h * .8, D = segs[last].t1;
      segs[first].t1 = B;
      const k = last - first - 1;
      for (let m = 0; m < k; m++) { segs[first + 1 + m].t0 = B + (C - B) * m / k; segs[first + 1 + m].t1 = B + (C - B) * (m + 1) / k; }
      segs[last].t0 = C; segs[last].t1 = Math.max(D, C + 1);
      void A;
      i = last;
    }
    nodes.forEach((nd, i) => {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', nd.x); c.setAttribute('cy', nd.y);
      c.setAttribute('r', nd.type === 'direct' ? 4.5 : 6.5);
      if (nd.type === 'end') c.setAttribute('class', 'end');
      svg.appendChild(c);
      dots.push(c);
    });
    segs.forEach(s => { s.el.style.strokeDasharray = s.len; });
    update(true);
  }

  function update(force) {
    const vh = innerHeight, y = scrollY;
    const trig = y + vh * .68 - pageTop;
    segs.forEach((s, i) => {
      const p = anim ? Math.min(1, Math.max(0, (trig - s.t0) / (s.t1 - s.t0))) : 1;
      if (force || p !== s.last) {
        s.el.style.strokeDashoffset = s.len * (1 - p);
        s.el.style.visibility = p === 0 ? 'hidden' : '';
        dots[i + 1].classList.toggle('on', p >= 1);
        s.last = p;
      }
    });
    if (dots[0]) dots[0].classList.add('on');
    let now = 0;
    rects.forEach((r, i) => {
      if (y + vh * .5 >= r.top) now = i;
      if (!anim) return;
      const top = r.top - y;
      if (top > vh || top + r.h < 0) return;
      bars[i].style.setProperty('--p', Math.min(1, Math.max(0, (vh - top) / r.h)).toFixed(3));
    });
    if (now !== current) {
      current = now;
      rlinks.forEach((a, i) => { if (i === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      if (cur) cur.textContent = String(now + 1);
    }
  }

  let ticking = false;
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; update(false); }); } }, { passive: true });
  let pending = 0;
  const rebuild = () => { cancelAnimationFrame(pending); pending = requestAnimationFrame(build); };
  if ('ResizeObserver' in window) new ResizeObserver(rebuild).observe(page);
  addEventListener('resize', rebuild);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(rebuild);
  build();

  /* ---- 5. bewegingsbanen: één keer tekenen ---- */
  const dwgs = $$('.dwg');
  if (anim && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: .45 });
    dwgs.forEach(d => io.observe(d));
  } else dwgs.forEach(d => d.classList.add('is-in'));
})();
