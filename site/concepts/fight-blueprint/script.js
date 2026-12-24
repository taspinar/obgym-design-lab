/* OB Gym — The Fight Blueprint. Menu, tekenen bij binnenkomst, afstandsbord. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---- mobiel menu ---- */
  const btn = $('.menu-btn');
  const nav = $('#menu');
  if (btn && nav) {
    const set = open => { btn.setAttribute('aria-expanded', String(open)); nav.classList.toggle('open', open); };
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); }
    });
  }

  /* ---- figuren tekenen zichzelf één keer ---- */
  const figs = $$('.fig');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }, { threshold: 0.25 });
    figs.forEach(f => io.observe(f));
  } else figs.forEach(f => f.classList.add('is-in'));

  /* ---- zones: gemeten vanaf jou ---- */
  const YOU_X = 110;
  const ZONES = {
    dichtbij: { name: 'Dichtbij', x: 190, say: 'Geen ruimte voor een lange stoot. Kort en compact: een hoek of een knie.' },
    midden: { name: 'Midden', x: 280, say: 'Je arm reikt precies. Hier werk je met je handen: jab en directe.' },
    ver: { name: 'Ver', x: 390, say: 'Te ver voor een stoot: eerst een stap, of een trap.' },
    buiten: { name: 'Buiten bereik', x: 520, say: 'Niemand kan raken. Dit is de afstand om te kijken en te kiezen.' },
  };
  const zoneAt = d => (d <= 120 ? 'dichtbij' : d <= 220 ? 'midden' : d <= 340 ? 'ver' : 'buiten');

  /* ---- paneel 1: kies je afstand ---- */
  const board = $('#board');
  if (board) {
    const svg = $('#board-svg');
    const partner = $('#b1-partner');
    const reach = $('#b1-reach');
    const slider = $('#afstand-slider');
    const zoneBtns = $$('.zones button', board);
    const roZone = $('#ro-zone');
    const roSay = $('#ro-say');
    const tech = $$('#ro-tech li');
    const MIN = +slider.min, MAX = +slider.max;
    let zone = null;

    const render = (x, animate) => {
      x = Math.max(MIN, Math.min(MAX, x));
      partner.classList.toggle('anim', !!animate);
      partner.style.transform = `translate(${x}px,150px)`;
      reach.setAttribute('x2', x - 20);
      if (+slider.value !== Math.round(x)) slider.value = x;
      const z = zoneAt(x - YOU_X);
      if (z === zone) return;
      zone = z;
      board.dataset.zone = z;
      slider.setAttribute('aria-valuetext', ZONES[z].name.toLowerCase());
      roZone.textContent = ZONES[z].name;
      roSay.textContent = ZONES[z].say;
      zoneBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.set === z)));
      tech.forEach(li => li.classList.toggle('on', li.dataset.zone === z));
    };

    slider.addEventListener('input', () => render(+slider.value, false));
    zoneBtns.forEach(b => b.addEventListener('click', () => render(ZONES[b.dataset.set].x, true)));

    const toX = e => { const r = svg.getBoundingClientRect(); return (e.clientX - r.left) * (600 / r.width); };
    let dragging = false;
    partner.addEventListener('pointerdown', e => {
      dragging = true; partner.setPointerCapture(e.pointerId); partner.classList.add('dragging'); e.preventDefault();
    });
    partner.addEventListener('pointermove', e => { if (dragging) render(toX(e), false); });
    const end = () => { dragging = false; partner.classList.remove('dragging'); };
    partner.addEventListener('pointerup', end);
    partner.addEventListener('pointercancel', end);
    // tikken op het bord zet je partner daar neer
    svg.addEventListener('click', e => { if (!e.target.closest('#b1-partner')) render(toX(e), true); });

    render(+slider.value, false);
  }

  /* ---- tabs ---- */
  const tabs = $$('[role="tab"]');
  const select = (tab, focus) => {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', e => {
      const k = e.key;
      let j = -1;
      if (k === 'ArrowRight') j = (i + 1) % tabs.length;
      else if (k === 'ArrowLeft') j = (i + tabs.length - 1) % tabs.length;
      else if (k === 'Home') j = 0;
      else if (k === 'End') j = tabs.length - 1;
      if (j > -1) { e.preventDefault(); select(tabs[j], true); }
    });
  });
  if (tabs.length) select(tabs[0]);

  /* ---- paneel 2: een combinatie lezen ---- */
  const combo = $('#combo');
  if (combo) {
    const STEPS = [
      { you: 110, partner: 410, title: 'Begin', say: 'De beginstand. Je partner staat ver: te ver voor een stoot. Druk op Volgende.' },
      { you: 210, partner: 410, title: 'Stap 1 van 3 · jab', say: 'Stap 1, jab. Jij stapt in en stoot met je voorste hand. De afstand is nu midden.' },
      { you: 210, partner: 410, title: 'Stap 2 van 3 · directe', say: 'Stap 2, directe. Niemand verplaatst. Op dezelfde afstand volgt meteen je achterste hand.' },
      { you: 210, partner: 480, title: 'Stap 3 van 3 · low kick', say: 'Stap 3, low kick. Je partner stapt terug. Nu is het ver: te ver voor een derde stoot, precies goed voor een trap.' },
    ];
    const rings = $('#c-you'), youMark = $('#c-youmark'), partner = $('#c-partner');
    const prev = $('#c-prev'), next = $('#c-next'), count = $('#c-count');
    const cZone = $('#c-zone'), cSay = $('#c-say');
    const arrows = $$('.step-arrow', combo), labels = $$('.steplabel', combo), items = $$('#c-list li');
    let step = 0;
    const show = n => {
      step = Math.max(0, Math.min(STEPS.length - 1, n));
      const s = STEPS[step];
      const z = zoneAt(s.partner - s.you);
      rings.style.transform = youMark.style.transform = `translate(${s.you}px,150px)`;
      partner.style.transform = `translate(${s.partner}px,150px)`;
      combo.dataset.step = step;
      combo.dataset.zone = z;
      arrows.forEach(a => { const f = +a.dataset.from; a.classList.toggle('show', step >= f); a.classList.toggle('past', step > f); });
      labels.forEach(l => l.classList.toggle('show', +l.dataset.at === step));
      items.forEach(li => li.classList.toggle('now', +li.dataset.step === step));
      count.textContent = s.title;
      cZone.textContent = ZONES[z].name;
      cSay.textContent = s.say;
      prev.disabled = step === 0;
      next.textContent = step === STEPS.length - 1 ? 'Opnieuw' : 'Volgende';
    };
    prev.addEventListener('click', () => show(step - 1));
    next.addEventListener('click', () => show(step === STEPS.length - 1 ? 0 : step + 1));
    show(0);
  }
})();
