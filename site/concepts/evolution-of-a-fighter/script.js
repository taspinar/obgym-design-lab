/* OB Gym — The Evolution of a Fighter
   1. Het stadium van de pagina (1–6) volgt het hoofdstuk waarin je leest: balk en rail kleuren mee.
   2. De voortgang (--p) vult de rail (desktop) en de dunne balk (mobiel).
   3. "Waar sta jij?": zet de jij-markering, het CTA-label en de formulierkeuze. */
(() => {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  const chapters = $$('main > .ch');
  const names = ['De eerste stap', 'De basis', 'Techniek', 'Discipline', 'Zelfvertrouwen', 'Jouw doel'];
  const railFill = $('.rail-line i'), progFill = $('.prog-fill');
  const progNo = $('.prog-label b'), progName = $('.prog-label span');
  const chLinks = $$('[data-ch]');
  const chrono = $('.chrono');

  /* ---------- stadium + voortgang ---------- */
  let tops = [], heights = [], stage = 0, lastP = -1, lastSpread = -1, chronoOn = false, ticking = false;
  function measure() {
    const y = scrollY;
    tops = chapters.map(c => c.getBoundingClientRect().top + y);
    heights = chapters.map(c => c.offsetHeight);
    update();
  }
  function update() {
    ticking = false;
    const y = scrollY + innerHeight * 0.45;
    let i = 0;
    for (let k = 0; k < tops.length; k++) if (y >= tops[k]) i = k;
    const within = Math.min(1, Math.max(0, (y - tops[i]) / (heights[i] || 1)));
    const atEnd = scrollY + innerHeight >= root.scrollHeight - 2;
    const p = atEnd ? 1 : (i + within) / chapters.length;
    if (Math.abs(p - lastP) > 0.002) {
      lastP = p;
      const v = p.toFixed(3);
      if (railFill) railFill.style.setProperty('--p', v);
      if (progFill) progFill.style.setProperty('--p', v);
    }
    if (i + 1 !== stage) {
      stage = i + 1;
      root.dataset.stage = stage;
      chLinks.forEach(a => { if (+a.dataset.ch === stage) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
      if (progNo) { progNo.textContent = stage; progName.textContent = names[i]; }
    }
    if (chrono && chronoOn && !still) {
      const r = chrono.getBoundingClientRect();
      const t = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * 0.8)));
      const s = 0.1 + 0.9 * t * t * (3 - 2 * t);
      if (Math.abs(s - lastSpread) > 0.004) { lastSpread = s; chrono.style.setProperty('--spread', s.toFixed(3)); }
    }
  }
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => requestAnimationFrame(measure));
  addEventListener('load', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  if ('ResizeObserver' in window) new ResizeObserver(() => requestAnimationFrame(measure)).observe($('main'));
  measure();

  /* ---------- hoofdstukkoppen: de nieuwe streep wordt gezet, de letter krijgt zijn gewicht ---------- */
  const once = $$('.ch-head, .weeks-fig');
  if ('IntersectionObserver' in window && !still) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.4 });
    once.forEach(el => io.observe(el));
    if (chrono) new IntersectionObserver(es => { chronoOn = es[0].isIntersecting; if (chronoOn) onScroll(); }, { rootMargin: '10% 0px' }).observe(chrono);
  } else once.forEach(el => el.classList.add('in'));
  requestAnimationFrame(() => $('.hero')?.classList.add('in'));

  /* ---------- mobiel menu ---------- */
  const btn = $('.menu-btn'), menu = $('#menu');
  function setMenu(open) {
    menu.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    $('.menu-txt', btn).textContent = open ? 'Sluit menu' : 'Menu';
  }
  btn.addEventListener('click', () => setMenu(btn.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setMenu(false); btn.focus(); } });

  /* ---------- Waar sta jij? ---------- */
  const you = $('.you');
  const CHOICES = {
    nooit: { stage: 1, tag: 'jij', cta: 'Plan je eerste les via WhatsApp', wie: 'volwassenen', label: 'Ik heb nog nooit gebokst' },
    net: { stage: 2, tag: 'jij', cta: 'Plan een proefles via WhatsApp', wie: 'volwassenen', label: 'Ik ben net begonnen' },
    tijd: { stage: 4, tag: 'jij', cta: 'Train een les mee via WhatsApp', wie: 'volwassenen', label: 'Ik train al een tijd' },
    kind: { stage: 1, tag: 'je kind', cta: 'Proefles voor je kind via WhatsApp', wie: 'jeugd', label: 'Voor mijn kind' },
  };
  function place(id) {
    const c = CHOICES[id];
    you.dataset.choice = id;
    $$('.you-tag').forEach(t => {
      const a = t.closest('li').querySelector('[data-ch]');
      t.hidden = +a.dataset.ch !== c.stage;
      t.textContent = c.tag;
    });
    const py = $('.prog-you'); if (py) py.style.setProperty('--you', c.stage);
    return c;
  }
  function choose(id) {
    const c = place(id);
    $$('[data-you-cta]').forEach(a => { a.textContent = c.cta; });
    const wie = $('#f-wie'); if (wie) wie.value = c.wie;
    const note = $('[data-you-note]');
    if (note) {
      note.hidden = false;
      note.textContent = `Afgestemd op je keuze: “${c.label}”.`;
      const a = document.createElement('a'); a.href = '#waar-sta-jij'; a.textContent = 'Wijzig je keuze';
      note.append(' ', a);
    }
    $('#you-live').textContent = `${c.tag === 'je kind' ? 'Je kind staat' : 'Je staat'} bij hoofdstuk ${c.stage}, ${names[c.stage - 1]}. De knop bij de proefles heet nu: ${c.cta}.`;
  }
  if (you) {
    you.addEventListener('change', e => { if (e.target.name === 'you') choose(e.target.value); });
    place(($('input[name="you"]:checked', you) || {}).value || 'nooit');
  }
})();
