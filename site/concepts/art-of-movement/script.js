/* OB Gym — The Art of Movement */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const span = (t, a, b) => clamp((t - a) / (b - a));
  const ease = x => x * x * (3 - 2 * x);

  /* —— mobiel menu —— */
  const btn = $('.menu-btn'), menu = $('#menu');
  const setMenu = open => { menu.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open)); };
  btn.addEventListener('click', () => setMenu(btn.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setMenu(false); btn.focus(); } });

  /* —— de doorlopende lijn: van de handschoen in de foto, langs elk teken, tot de proefles —— */
  const main = $('main'), rail = $('.rail'), line = $('.rail-line');
  let geo = null, drawn = 0, target = 0, raf = 0, armed = false;
  function build() {
    const mr = main.getBoundingClientRect();
    const pt = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2 - mr.left, r.top + r.height / 2 - mr.top]; };
    const starts = $$('.sec-mark .g-start').map(pt);
    if (!starts.length) return;
    const [x0, y0] = pt($('.hero-exit'));
    const rx = starts[0][0], end = starts[starts.length - 1][1];
    const dx = x0 - rx, dy = Math.max(60, Math.min(260, starts[0][1] - y0 - 40));
    // verlaat de foto in de richting van de stoot en buigt dan af naar de marge
    const d = `M${x0} ${y0}C${x0 - dx * 0.55} ${y0 + dx * 0.22} ${rx} ${y0 + dy * 0.45} ${rx} ${y0 + dy}L${rx} ${end}`;
    rail.setAttribute('viewBox', `0 0 ${mr.width} ${mr.height}`);
    line.setAttribute('d', d);
    const total = line.getTotalLength(), straight = end - (y0 + dy);
    geo = { y0, dy, curve: total - straight, total, top: mr.top + scrollY };
    document.documentElement.classList.add('rail-on');
    paint(true);
  }
  function want() {
    if (!geo) return 0;
    if (reduce.matches) return geo.total;
    if (!armed) return 0;
    const y = scrollY + innerHeight * 0.62 - geo.top;
    if (y <= geo.y0) return 0;
    if (y < geo.y0 + geo.dy) return geo.curve * (y - geo.y0) / geo.dy;
    return Math.min(geo.total, geo.curve + y - geo.y0 - geo.dy);
  }
  function paint(force) {
    target = Math.max(force ? 0 : target, want());
    if (force) drawn = Math.min(drawn, geo.total);
    if (reduce.matches) drawn = target;
    line.style.strokeDasharray = `${drawn} ${geo.total + 10}`;
    if (!raf && Math.abs(target - drawn) > 0.5) raf = requestAnimationFrame(step);
  }
  function step() {
    raf = 0;
    drawn += (target - drawn) * 0.14;
    if (Math.abs(target - drawn) < 0.5) drawn = target;
    line.style.strokeDasharray = `${drawn} ${geo.total + 10}`;
    if (drawn !== target) raf = requestAnimationFrame(step);
  }
  build();
  addEventListener('scroll', () => { if (geo) paint(false); }, { passive: true });
  let rt; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(build, 80); }).observe(main);
  document.fonts && document.fonts.ready.then(build);
  // de lijn in de foto tekent eerst; daarna loopt hij de pagina op
  setTimeout(() => { armed = true; if (geo) paint(false); }, reduce.matches ? 0 : 1650);

  /* —— tekens bij de sectiekoppen tekenen zichzelf één keer —— */
  const marks = $$('.sec-mark .glyph');
  if ('IntersectionObserver' in window && !reduce.matches) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-drawn'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -32% 0px' });
    marks.forEach(m => io.observe(m));
  } else marks.forEach(m => m.classList.add('is-drawn'));

  /* —— Lees de beweging —— */
  const viewer = $('[data-viewer]');
  if (viewer) {
    const tabs = $$('[role=tab]', viewer), panels = $$('[role=tabpanel]', viewer);
    const scrub = $('[data-scrub]', viewer), play = $('[data-play]', viewer), playTxt = $('[data-play-txt]', viewer), now = $('[data-now]', viewer);
    const EDGE = [0, 10, 25, 45, 72, 82, 100.01];
    const NAMES = ['Start', 'Draaipunt', 'Rotatie', 'Baan', 'Raakpunt', 'Terugkeer'];
    const NS = 'http://www.w3.org/2000/svg';
    let cur = 0, anim = 0, lastPhase = -1, lastTech = -1;

    const parts = panels.map(p => {
      const svg = $('.glyph', p), q = c => $(c, svg);
      const head = document.createElementNS(NS, 'circle');
      head.setAttribute('r', '3.4'); head.setAttribute('class', 'g-impact g-head'); head.style.opacity = 0;
      svg.appendChild(head);
      const o = { svg, head, start: q('.g-start'), pivot: q('.g-pivot'), arc: q('.g-arc'), path: q('.g-path'), impact: q('.g-impact'), ret: q('.g-ret'), mark: q('.g-mark'), bar: q('.g-bar'), items: $$('.phases li', p) };
      o.arc.style.strokeDasharray = o.path.style.strokeDasharray = '1';
      o.len = o.path.getTotalLength(); o.rlen = o.ret.getTotalLength();
      o.from = +o.mark.dataset.from; o.to = +o.mark.dataset.to;
      return o;
    });
    const phaseOf = t => Math.max(0, EDGE.findIndex(e => t < e) - 1);

    function render(t) {
      const o = parts[cur], ph = phaseOf(t), done = t >= 100;
      const dim = i => (done || ph === i ? 1 : 0.42);
      o.start.style.opacity = dim(0);
      o.pivot.style.opacity = span(t, 10, 16) * dim(1);
      o.arc.style.strokeDashoffset = 1 - ease(span(t, 25, 45));
      o.arc.style.opacity = t <= 25 ? 0 : dim(2);
      const pp = span(t, 45, 72), pe = pp * pp * (2 - pp) > 1 ? 1 : pp * pp * (2 - pp);
      o.path.style.strokeDashoffset = 1 - pe;
      o.path.style.opacity = t <= 45 ? 0 : 1;
      o.impact.style.opacity = t >= 72 ? 1 : 0;
      const back = ease(span(t, 82, 100));
      o.ret.style.opacity = back * 0.85;
      const bal = ease(span(t, 25, 72)) * (1 - back);
      o.mark.setAttribute('transform', `translate(${(o.from - o.to) * (1 - bal)} 0)`);
      o.bar.style.opacity = done || (ph >= 2 && ph <= 3) || ph === 5 ? 1 : 0.55;
      // de kop van de lijn reist mee: heen over de baan, terug over de stippellijn
      let hp = null;
      if (t > 45 && t < 72) hp = o.path.getPointAtLength(o.len * pe);
      else if (t > 82 && t < 100) hp = o.ret.getPointAtLength(o.rlen * back);
      if (hp) { o.head.setAttribute('cx', hp.x); o.head.setAttribute('cy', hp.y); }
      o.head.style.opacity = hp ? 1 : 0;

      scrub.style.setProperty('--fill', t + '%');
      if (ph !== lastPhase || cur !== lastTech) {
        lastPhase = ph; lastTech = cur;
        o.items.forEach((li, i) => li.classList.toggle('is-now', i === ph));
        const txt = $('.ph-txt', o.items[ph]).textContent;
        scrub.setAttribute('aria-valuetext', `Fase ${ph + 1} van 6, ${NAMES[ph]}: ${txt}`);
        now.innerHTML = ''; const b = document.createElement('b'); b.textContent = `${ph + 1}/6 ${NAMES[ph]}`;
        now.append(b, ' ', txt);
      }
    }
    function stop() {
      cancelAnimationFrame(anim); clearTimeout(anim); anim = 0;
      play.classList.remove('is-playing');
      playTxt.textContent = reduce.matches ? 'Volgende fase' : 'Speel af';
    }
    function start() {
      if (reduce.matches) { // geen lopende animatie: stap per fase
        const next = +scrub.value >= 100 ? 0 : phaseOf(+scrub.value) + 1;
        scrub.value = next >= 5 ? 100 : EDGE[next + 1] - 0.5;
        render(+scrub.value); return;
      }
      let t0 = null; const from = +scrub.value >= 100 ? 0 : +scrub.value, dur = 7000 * (100 - from) / 100;
      play.classList.add('is-playing'); playTxt.textContent = 'Pauze';
      const tick = ts => {
        if (t0 === null) t0 = ts;
        const t = Math.min(100, from + (100 - from) * (ts - t0) / dur);
        scrub.value = t; render(t);
        if (t < 100) anim = requestAnimationFrame(tick); else stop();
      };
      anim = requestAnimationFrame(tick);
    }
    play.addEventListener('click', () => (anim ? stop() : start()));
    scrub.addEventListener('input', () => { if (anim) stop(); render(+scrub.value); });

    function select(i, focus) {
      stop(); cur = i;
      tabs.forEach((t, n) => { t.setAttribute('aria-selected', String(n === i)); t.tabIndex = n === i ? 0 : -1; });
      panels.forEach((p, n) => { p.hidden = n !== i; });
      scrub.value = 100; render(100);
      if (focus) tabs[i].focus();
    }
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { select(i); if (!reduce.matches) start(); });
      t.addEventListener('keydown', e => {
        const k = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (k === undefined) return;
        e.preventDefault(); select((k + tabs.length) % tabs.length, true);
      });
    });
    select(0); stop();
    // eerste keer in beeld: de jab tekent zichzelf één keer
    if ('IntersectionObserver' in window && !reduce.matches) {
      const vo = new IntersectionObserver(es => { if (es[0].isIntersecting) { vo.disconnect(); start(); } }, { threshold: 0.45 });
      vo.observe($('.stage', panels[0]));
    }
    reduce.addEventListener('change', stop);
  }
})();
