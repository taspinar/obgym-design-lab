// Vergelijkingsweergave: twee concepten naast elkaar in iframes van dezelfde site.
(() => {
  const GROUPS = [
    ['Claude — onafhankelijke verkenning', [
      ['concept-01', 'De Ronde'], ['concept-02', 'Slag voor Slag'], ['concept-03', 'Jaarringen'],
      ['concept-04', 'De Bandage'], ['concept-05', 'Het Affiche'], ['concept-06', 'Voetenwerk']]],
    ['ChatGPT — aanvullende verkenning', [
      ['art-of-movement', 'The Art of Movement'], ['fight-blueprint', 'The Fight Blueprint'],
      ['evolution-of-a-fighter', 'The Evolution of a Fighter'], ['rhythm-of-the-fight', 'Rhythm of the Fight'],
      ['one-corner-one-family', 'One Corner. One Family.'], ['beyond-impact', 'Beyond Impact']]],
    ['Gecombineerde verkenning', [['art-of-fighting', 'The Art of Fighting']]],
    ['Anime — geanimeerde verkenning', [
      ['cinematic-anime', 'Cinematic Anime'], ['manga', 'Manga'], ['minimal-anime', 'Minimalistisch Anime']]],
  ];
  const NAMES = Object.fromEntries(GROUPS.flatMap(g => g[1]));
  const $ = id => document.getElementById(id);
  const stage = $('beeld');
  const params = new URLSearchParams(location.search);
  const state = {
    a: NAMES[params.get('a')] ? params.get('a') : 'concept-04',
    b: NAMES[params.get('b')] ? params.get('b') : 'art-of-fighting',
    v: params.get('v') === 'desktop' ? 'desktop' : 'phone',
  };

  for (const side of ['a', 'b']) {
    const sel = $('kies-' + side);
    for (const [label, items] of GROUPS) {
      const og = document.createElement('optgroup');
      og.label = label;
      for (const [slug, name] of items) og.append(new Option(name, slug));
      sel.append(og);
    }
    sel.addEventListener('change', () => { state[side] = sel.value; apply(); });
  }
  document.querySelectorAll('input[name="v"]').forEach(r => r.addEventListener('change', () => { state.v = r.value; apply(); }));
  $('wissel').addEventListener('click', () => { [state.a, state.b] = [state.b, state.a]; apply(); });
  document.querySelectorAll('[data-go]').forEach(btn => btn.addEventListener('click', () => {
    for (const side of ['a', 'b']) {
      try {
        const doc = $('frame-' + side).contentDocument;
        const el = btn.dataset.go === 'top' ? doc.documentElement : doc.getElementById(btn.dataset.go);
        if (btn.dataset.go === 'top') $('frame-' + side).contentWindow.scrollTo(0, 0);
        else el?.scrollIntoView({ block: 'start' });
      } catch { /* frame nog niet geladen */ }
    }
  }));

  function apply() {
    for (const side of ['a', 'b']) {
      const src = `../concepts/${state[side]}/`;
      const frame = $('frame-' + side);
      if (frame.getAttribute('src') !== src) frame.setAttribute('src', src);
      $('kies-' + side).value = state[side];
      $('naam-' + side).textContent = NAMES[state[side]];
      $('open-' + side).href = src;
      frame.title = `${side === 'a' ? 'Linker' : 'Rechter'} versie: ${NAMES[state[side]]}`;
    }
    document.querySelector(`input[name="v"][value="${state.v}"]`).checked = true;
    stage.dataset.view = state.v;
    history.replaceState(null, '', `?a=${state.a}&b=${state.b}&v=${state.v}`);
    fit();
  }

  function fit() {
    const vw = state.v === 'desktop' ? 1280 : 390;
    const col = stage.querySelector('.cmp-pane').clientWidth - 8;
    const s = Math.min(1, col / vw);
    const h = Math.max(420, Math.min(innerHeight - 90, state.v === 'desktop' ? 800 * s + 200 : 780));
    stage.style.setProperty('--vw', vw);
    stage.style.setProperty('--s', s.toFixed(4));
    stage.style.setProperty('--h', Math.round(h) + 'px');
  }
  addEventListener('resize', fit);
  apply();
})();
