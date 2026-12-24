/* OB Gym — Rhythm of the Fight
   Eén kleine speler stuurt alles aan: de maat in de hero, de patronen per ronde,
   de week in het rooster en de sequencer. Geluid staat uit tot de bezoeker het aanzet. */
(() => {
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  let still = root.classList.contains('still');
  const calm = () => still || mq.matches;

  const ROWS = ['jab', 'directe', 'hoek', 'low kick', 'teep', 'knie'];

  /* ── Speler: roept onStep(i) aan voor elke tel, en onStep(-1) aan het eind ── */
  function run(counts, beat, onStep, onEnd) {
    let i = 0, timer = 0, done = false;
    const tick = () => {
      if (done) return;
      if (i >= counts) { done = true; onStep(-1); if (onEnd) onEnd(); return; }
      onStep(i++);
      timer = setTimeout(tick, beat);
    };
    tick();
    return () => { if (done) return; done = true; clearTimeout(timer); onStep(-1); };
  }

  /* ── Geluid (optioneel): korte gesynthetiseerde tikken, per techniek een eigen toonhoogte ── */
  const PITCH = [330, 262, 294, 147, 196, 123];
  let ac = null, master = null, noise = null, soundOn = false;
  function initAudio() {
    if (ac) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.5;
    master.connect(ac.destination);
    const len = Math.floor(ac.sampleRate * 0.08);
    noise = ac.createBuffer(1, len, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    return true;
  }
  function tone(row, soft) {
    if (!soundOn || !ac || ac.state !== 'running') return;
    const t = ac.currentTime, f = PITCH[row] || 220, vol = soft ? 0.3 : 0.6;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(f * 1.7, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + 0.22);
    const n = ac.createBufferSource(), bp = ac.createBiquadFilter(), ng = ac.createGain();
    n.buffer = noise;
    bp.type = 'bandpass'; bp.frequency.value = Math.min(f * 7, 3200); bp.Q.value = 0.8;
    ng.gain.setValueAtTime(vol * 0.7, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    n.connect(bp); bp.connect(ng); ng.connect(master);
    n.start(t); n.stop(t + 0.08);
  }
  const soundBtns = $$('[data-sound]');
  function setSound(on) {
    if (on && !initAudio()) on = false;
    soundOn = on;
    if (ac) { if (on) ac.resume().then(() => tone(0, true)).catch(() => {}); else ac.suspend().catch(() => {}); }
    soundBtns.forEach(b => b.setAttribute('aria-pressed', String(on)));
  }
  soundBtns.forEach(b => b.addEventListener('click', () => setSound(!soundOn)));

  /* ── Mobiel menu ── */
  const menuT = $('.menu-t'), nav = $('#menu');
  if (menuT && nav) {
    const setMenu = open => { nav.classList.toggle('open', open); menuT.setAttribute('aria-expanded', String(open)); };
    menuT.addEventListener('click', () => setMenu(menuT.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && menuT.getAttribute('aria-expanded') === 'true') { setMenu(false); menuT.focus(); }
    });
  }

  /* ── Hero: één maat, één keer ── */
  const hero = $('[data-hero]');
  let stopHero = null;
  function playHero() {
    if (!hero) return;
    if (stopHero) stopHero();
    const marks = $$('[data-c]', hero);
    hero.classList.remove('rest');
    stopHero = run(8, 375, i => {
      marks.forEach(m => m.classList.toggle('on', +m.dataset.c === i + 1));
      if (i >= 0 && i % 2 === 0) tone(i / 2, false);
    }, () => { hero.classList.add('rest'); stopHero = null; });
  }
  const replay = $('[data-replay]');
  if (replay) replay.addEventListener('click', playHero);

  /* ── Patronen per ronde en de week: spelen één keer als ze in beeld komen ── */
  function playPattern(el) {
    const hits = $$('.h', el);
    run(8, 150, i => hits.forEach(h => h.classList.toggle('on', +h.style.getPropertyValue('--c') === i + 1)));
  }
  function playWeek(el) {
    const days = $$('.day', el);
    run(7, 170, i => days.forEach(d => d.classList.toggle('on', +d.dataset.c === i + 1)));
  }
  let io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        if (calm()) return;
        if (en.target.hasAttribute('data-week')) playWeek(en.target); else playPattern(en.target);
      });
    }, { threshold: 0.9 });
    $$('[data-pat], [data-week]').forEach(el => io.observe(el));
  }

  /* ── Sequencer: bouw je combinatie ── */
  const seq = $('#seq');
  let stopSeq = () => {};
  if (seq) {
    const grid = $('#seq-grid'), read = $('#seq-read'), barT = $('#seq-bar');
    const playB = $('#seq-play'), playT = $('#seq-play-t');
    const N = 8, BARS = 4;
    const PRESETS = [
      [0, 1, -1, -1, 0, 1, -1, -1],
      [0, 1, 3, -1, 0, 1, 3, -1],
      [0, 1, 2, 3, -1, -1, -1, -1],
    ];
    const state = new Array(N).fill(-1); // per tel: regel of -1 (rust)
    const cells = [];                     // cells[rij][tel]
    const heads = [];

    const hd = document.createElement('div');
    hd.className = 'seq-row seq-hd';
    hd.setAttribute('aria-hidden', 'true');
    hd.innerHTML = '<span class="seq-lab">tel</span>' + Array.from({ length: N }, (_, c) => `<span>${c + 1}</span>`).join('');
    grid.appendChild(hd);
    heads.push(...$$('span:not(.seq-lab)', hd));

    ROWS.forEach((name, r) => {
      const row = document.createElement('div');
      row.className = 'seq-row';
      const lab = document.createElement('span');
      lab.className = 'seq-lab';
      lab.textContent = name;
      lab.setAttribute('aria-hidden', 'true');
      row.appendChild(lab);
      cells[r] = [];
      for (let c = 0; c < N; c++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cell';
        b.dataset.r = r; b.dataset.c = c;
        b.setAttribute('aria-pressed', 'false');
        b.setAttribute('aria-label', `${name}, tel ${c + 1}`);
        b.tabIndex = r === 0 && c === 0 ? 0 : -1;
        row.appendChild(b);
        cells[r][c] = b;
      }
      grid.appendChild(row);
    });

    const words = () => {
      let last = -1;
      state.forEach((v, i) => { if (v >= 0) last = i; });
      if (last < 0) return 'Acht tellen rust. Zet een techniek op een tel.';
      return state.slice(0, last + 1).map(v => (v < 0 ? 'rust' : ROWS[v])).join(', ');
    };
    let readTimer = 0;
    function render(announceNow) {
      for (let r = 0; r < ROWS.length; r++) for (let c = 0; c < N; c++) cells[r][c].setAttribute('aria-pressed', String(state[c] === r));
      const key = state.join();
      $$('[data-preset]', seq).forEach(b => b.classList.toggle('is-on', PRESETS[+b.dataset.preset].join() === key));
      clearTimeout(readTimer);
      const set = () => { read.textContent = words(); };
      if (announceNow) set(); else readTimer = setTimeout(set, 450); // één keer voorlezen, niet bij elke tik
    }

    let focusR = 0, focusC = 0;
    function focusCell(r, c) {
      r = Math.max(0, Math.min(ROWS.length - 1, r)); c = Math.max(0, Math.min(N - 1, c));
      cells[focusR][focusC].tabIndex = -1;
      focusR = r; focusC = c;
      cells[r][c].tabIndex = 0;
      cells[r][c].focus();
    }
    grid.addEventListener('click', e => {
      const b = e.target.closest('.cell');
      if (!b) return;
      const r = +b.dataset.r, c = +b.dataset.c;
      cells[focusR][focusC].tabIndex = -1; focusR = r; focusC = c; b.tabIndex = 0;
      state[c] = state[c] === r ? -1 : r; // per tel één techniek
      if (state[c] === r) tone(r, false);
      render(false);
    });
    grid.addEventListener('keydown', e => {
      const b = e.target.closest('.cell');
      if (!b) return;
      const r = +b.dataset.r, c = +b.dataset.c;
      const map = { ArrowRight: [r, c + 1], ArrowLeft: [r, c - 1], ArrowDown: [r + 1, c], ArrowUp: [r - 1, c], Home: [r, 0], End: [r, N - 1] };
      if (!map[e.key]) return;
      e.preventDefault();
      focusCell(...map[e.key]);
    });

    let playing = false, stopRun = null;
    const tempo = () => +(($('input[name="tempo"]:checked', seq) || {}).value || 380);
    function mark(c) {
      heads.forEach((h, i) => h.classList.toggle('now', i === c));
      for (let r = 0; r < ROWS.length; r++) for (let k = 0; k < N; k++) cells[r][k].classList.toggle('now', k === c);
    }
    function setPlaying(on) {
      playing = on;
      playB.classList.toggle('playing', on);
      playT.textContent = on ? 'Stop' : 'Speel af';
      if (!on) barT.textContent = 'Klaar';
    }
    function play() {
      setPlaying(true);
      stopRun = run(N * BARS, tempo(), i => {
        if (i < 0) { mark(-1); return; }
        const c = i % N;
        barT.textContent = `Maat ${Math.floor(i / N) + 1} van ${BARS}`;
        mark(c);
        if (state[c] >= 0) tone(state[c], false);
      }, () => { stopRun = null; setPlaying(false); });
    }
    stopSeq = () => { if (stopRun) { const s = stopRun; stopRun = null; s(); } if (playing) setPlaying(false); };
    playB.addEventListener('click', () => (playing ? stopSeq() : play()));
    $$('input[name="tempo"]', seq).forEach(inp => inp.addEventListener('change', () => { if (playing) { stopSeq(); play(); } }));
    $('#seq-clear').addEventListener('click', () => { stopSeq(); state.fill(-1); render(true); });
    $$('[data-preset]', seq).forEach(b => b.addEventListener('click', () => {
      PRESETS[+b.dataset.preset].forEach((v, i) => { state[i] = v; });
      render(true);
    }));

    PRESETS[1].forEach((v, i) => { state[i] = v; });
    render(true);
    seq.hidden = false;

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => es.forEach(en => { if (!en.isIntersecting) stopSeq(); })).observe(seq);
    }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stopSeq(); if (stopHero) stopHero(), hero.classList.add('rest'), stopHero = null; } });

  /* ── Beweging uit: stopt alles wat loopt en speelt niets meer vanzelf af ── */
  const stillBtns = $$('[data-still]');
  function setStill(on) {
    still = on;
    root.classList.toggle('still', on);
    stillBtns.forEach(b => b.setAttribute('aria-pressed', String(on)));
    try { sessionStorage.setItem('ob-still', on ? '1' : '0'); } catch (e) { /* geen opslag: dan alleen deze pagina */ }
    if (on) {
      stopSeq();
      if (stopHero) { stopHero(); stopHero = null; hero.classList.add('rest'); }
    }
  }
  stillBtns.forEach(b => { b.setAttribute('aria-pressed', String(still)); b.addEventListener('click', () => setStill(!still)); });

  /* ── Start: de maat in de hero speelt één keer, daarna rust ── */
  if (hero && !calm()) {
    const start = () => setTimeout(() => { if (!calm() && !document.hidden) playHero(); }, 350);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start();
  }
})();
