/* OB Gym — concept 01 "De Ronde"
   1. mobiel menu   2. bogen tekenen bij in beeld komen
   3. live wijzerplaat: volgende les in Europe/Amsterdam   4. rondeklok */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  /* ───────── 1. Menu ───────── */
  const btn = $('.menu-btn'), menu = $('#menu');
  if (btn && menu) {
    const set = open => {
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Menu sluiten' : 'Menu openen');
      menu.classList.toggle('is-open', open);
    };
    set(false);
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); }
    });
    document.addEventListener('click', e => {
      if (btn.getAttribute('aria-expanded') === 'true' && !e.target.closest('.main-nav')) set(false);
    });
  }

  /* ───────── 2. Bogen tekenen (één keer) ───────── */
  const rings = $$('.ring-lesson, .ring-pt, .ring-day, .ring-years');
  if ('IntersectionObserver' in window && !reduced.matches) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in-view'); io.unobserve(e.target); }
    }), { threshold: 0.35 });
    rings.forEach(r => io.observe(r));
  } else rings.forEach(r => r.classList.add('in-view'));

  /* ───────── 3. Rooster + live wijzerplaat ─────────
     Weektijd in seconden sinds maandag 00:00, Amsterdamse kloktijd. */
  const DAY = 86400, WEEK = 7 * DAY;
  const DAGEN = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];
  const L = (d, h0, m0, h1, m1, groep) => ({ d, s: d * DAY + h0 * 3600 + m0 * 60, e: d * DAY + h1 * 3600 + m1 * 60, groep, van: `${String(h0).padStart(2, '0')}:${String(m0).padStart(2, '0')}`, tot: `${String(h1).padStart(2, '0')}:${String(m1).padStart(2, '0')}` });
  const LESSEN = [
    L(0, 18, 0, 19, 0, 'jeugd'), L(0, 19, 0, 20, 30, 'volwassenen'),
    L(2, 18, 0, 19, 0, 'jeugd'), L(2, 19, 0, 20, 30, 'volwassenen'),
    L(6, 11, 0, 12, 0, 'jeugd'), L(6, 12, 0, 13, 30, 'volwassenen'),
  ];
  let fmt;
  try {
    fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', weekday: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  } catch (e) { fmt = null; }
  const WD = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
  function ams(ms) {
    const p = {};
    fmt.formatToParts(new Date(ms)).forEach(x => { p[x.type] = x.value; });
    const d = WD[p.weekday], h = +p.hour % 24, m = +p.minute, s = +p.second;
    return { d, h, m, s, w: d * DAY + h * 3600 + m * 60 + s };
  }
  const mod = (a, n) => ((a % n) + n) % n;
  /* Het echte moment (ms) waarop de Amsterdamse klok `targetW` aanwijst, `delta` weekseconden vanaf nu.
     Eén correctiestap vangt een wisseling zomer-/wintertijd ertussen op. */
  function instant(nowMs, delta) {
    const base = Math.floor(nowMs / 1000) * 1000;
    const target = mod(ams(base).w + delta, WEEK);
    let guess = base + delta * 1000;
    let err = mod(target - ams(guess).w, WEEK);
    if (err > WEEK / 2) err -= WEEK;
    return guess + err * 1000;
  }
  function status(nowMs) {
    const now = ams(nowMs);
    let cur = null, next = null, nextD = Infinity, prevD = Infinity;
    LESSEN.forEach((l, i) => {
      const toStart = mod(l.s - now.w, WEEK), sinceEnd = mod(now.w - l.e, WEEK);
      if (mod(now.w - l.s, WEEK) < l.e - l.s) cur = i;
      else if (toStart < nextD) { nextD = toStart; next = i; }
      if (sinceEnd < prevD && !(mod(now.w - l.s, WEEK) < l.e - l.s)) prevD = sinceEnd;
    });
    const out = { now, cur, next, nextStart: instant(nowMs, nextD), prevEnd: instant(nowMs, -prevD) };
    if (cur !== null) {
      const l = LESSEN[cur];
      out.curStart = instant(nowMs, -mod(now.w - l.s, WEEK));
      out.curEnd = instant(nowMs, mod(l.e - now.w, WEEK));
    }
    // dagen tot de volgende les, geteld in Amsterdamse kalenderdagen
    out.dayDiff = mod(LESSEN[next].d - now.d, 7) || (nextD > DAY ? 7 : 0);
    return out;
  }
  function over(ms) {
    const min = Math.max(1, Math.ceil(ms / 60000));
    const d = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60), m = min % 60;
    if (d) return `over ${d} ${d === 1 ? 'dag' : 'dagen'}${h ? ` ${h} uur` : ''}`;
    if (h) return `over ${h} uur${m ? ` ${m} min` : ''}`;
    return `over ${m} min`;
  }
  // voor tests en nieuwsgierigen
  window.obRonde = { status, over, LESSEN };

  const dial = $('#dial');
  if (dial && fmt) {
    const el = { kicker: $('#d-kicker'), day: $('#d-day'), time: $('#d-time'), who: $('#d-who'), count: $('#d-count'), now: $('#d-now'), after: $('#d-after'), prog: $('#live-prog'), status: $('#r-status') };
    const tickEls = $$('#live-ticks line');
    let lastSec = -1, lastKey = '';
    const paint = () => {
      const nowMs = Date.now(), st = status(nowMs), n = LESSEN[st.next];
      let frac, key;
      if (st.cur !== null) {
        const c = LESSEN[st.cur], left = Math.max(1, Math.ceil((st.curEnd - nowMs) / 60000));
        frac = (nowMs - st.curStart) / (st.curEnd - st.curStart);
        key = `w${st.cur}:${left}`;
        if (key !== lastKey) {
          dial.dataset.state = 'work';
          el.kicker.textContent = 'Nu bezig';
          el.day.textContent = DAGEN[c.d];
          el.time.textContent = c.van;
          el.who.textContent = `${c.groep} · tot ${c.tot}`;
          el.count.textContent = `nog ${left} min`;
          el.after.textContent = `Daarna: ${st.dayDiff === 0 ? '' : DAGEN[n.d] + ' '}${n.van} · ${n.groep}`;
        }
      } else {
        frac = (nowMs - st.prevEnd) / (st.nextStart - st.prevEnd);
        const txt = over(st.nextStart - nowMs);
        key = `r${st.next}:${txt}`;
        if (key !== lastKey) {
          dial.dataset.state = 'rest';
          el.kicker.textContent = st.dayDiff === 0 ? 'Volgende les · vandaag' : st.dayDiff === 1 ? 'Volgende les · morgen' : 'Volgende les';
          el.day.textContent = DAGEN[n.d];
          el.time.textContent = n.van;
          el.who.textContent = `${n.groep} · ${(n.e - n.s) / 60} min`;
          el.count.textContent = txt;
          const buur = LESSEN[st.next + (n.groep === 'jeugd' ? 1 : -1)];
          el.after.textContent = n.groep === 'jeugd' ? `Daarna: ${buur.van} · ${buur.groep}` : `Jeugd traint ervoor, om ${buur.van}`;
        }
      }
      if (key !== lastKey) {
        lastKey = key;
        el.now.textContent = `nu in Nootdorp · ${DAGEN[st.now.d].slice(0, 2)} ${String(st.now.h).padStart(2, '0')}:${String(st.now.m).padStart(2, '0')}`;
        el.prog.setAttribute('stroke-dasharray', `${(Math.min(1, Math.max(0, frac)) * 1000).toFixed(1)} 1000`);
        // rooster bijwerken
        $$('.rooster-table .tag').forEach(t => t.remove());
        $$('.dials li').forEach(li => li.classList.remove('is-next', 'is-now'));
        const mark = (i, now) => {
          const td = $(`[data-lesson="${i}"]`);
          if (td) { const s = document.createElement('span'); s.className = 'tag' + (now ? ' tag-now' : ''); s.textContent = now ? 'nu bezig' : 'eerstvolgende les'; td.appendChild(s); }
          const li = $(`.dials li[data-day="${LESSEN[i].d}"]`);
          if (li) li.classList.add(now ? 'is-now' : 'is-next');
        };
        if (st.cur !== null) mark(st.cur, true); else mark(st.next, false);
      }
      if (!reduced.matches && st.now.s !== lastSec) {
        if (tickEls[lastSec]) tickEls[lastSec].classList.remove('is-sec');
        lastSec = st.now.s;
        if (tickEls[lastSec]) tickEls[lastSec].classList.add('is-sec');
      }
    };
    paint();
    let iv = null, visible = true;
    const run = () => {
      const on = visible && !document.hidden;
      if (on && !iv) { paint(); iv = setInterval(paint, 1000); }
      else if (!on && iv) { clearInterval(iv); iv = null; }
    };
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; run(); }).observe(dial);
    document.addEventListener('visibilitychange', run);
    // het rooster verderop blijft ook bij als de wijzerplaat uit beeld is
    setInterval(() => { if (!iv && !document.hidden) paint(); }, 30000);
    run();
  } else if (dial) {
    dial.hidden = true; $('#d-foot').hidden = true;
    const s = $('.hero-static'); if (s) s.style.display = 'block';
  }

  /* ───────── 4. Rondeklok ───────── */
  const timer = $('#timer');
  if (timer) {
    const REST = 60;
    const t = { phase: $('#t-phase'), time: $('#t-time'), sub: $('#t-sub'), live: $('#t-live'), work: $('#t-work'), rest: $('#t-rest'), tenW: $('#t-ten-w'), start: $('#t-start'), reset: $('#t-reset'), bell: $('#t-bell') };
    const radios = $$('input[name="werk"]', timer);
    let workS = 180, phase = 'idle', running = false, endAt = 0, leftMs = workS * 1000, iv = null, lastShown = -1, ac = null;

    const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const say = msg => { t.live.textContent = ''; setTimeout(() => { t.live.textContent = msg; }, 40); };
    const dash = (el, f) => el.setAttribute('stroke-dasharray', `${(Math.min(1, Math.max(0, f)) * 1000).toFixed(1)} 1000`);

    /* bel: een paar sinussen met snelle aanzet en lange uitklank */
    const audio = () => {
      if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (A) ac = new A(); }
      if (ac && ac.state === 'suspended') ac.resume();
      return ac;
    };
    const ding = (at = 0, vol = 1) => {
      if (!t.bell.checked || !audio()) return;
      const t0 = ac.currentTime + at;
      [[1, .5], [2.01, .28], [2.99, .16], [4.17, .1]].forEach(([mul, g]) => {
        const o = ac.createOscillator(), gn = ac.createGain();
        o.type = 'sine'; o.frequency.value = 660 * mul;
        gn.gain.setValueAtTime(0.0001, t0);
        gn.gain.exponentialRampToValueAtTime(g * .5 * vol, t0 + 0.008);
        gn.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.8 / Math.sqrt(mul));
        o.connect(gn).connect(ac.destination); o.start(t0); o.stop(t0 + 2);
      });
    };
    const tik = () => {
      if (!t.bell.checked || !audio()) return;
      const o = ac.createOscillator(), gn = ac.createGain(), t0 = ac.currentTime;
      o.type = 'triangle'; o.frequency.value = 1100;
      gn.gain.setValueAtTime(.25, t0); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + .09);
      o.connect(gn).connect(ac.destination); o.start(t0); o.stop(t0 + .1);
    };

    function render() {
      const secs = Math.max(0, Math.ceil(leftMs / 1000));
      const dur = phase === 'rest' ? REST : workS;
      const smooth = running && !reduced.matches;
      timer.dataset.phase = phase;
      timer.classList.toggle('is-running', running);
      timer.classList.toggle('is-last10', (phase === 'work' || phase === 'rest') && secs <= 10 && secs > 0);
      if (phase === 'idle') {
        dash(t.work, 0); dash(t.rest, 0);
        t.phase.textContent = 'Klaar om te starten'; t.time.textContent = mmss(workS); t.sub.textContent = 'daarna 1:00 rust';
      } else if (phase === 'work') {
        // met vloeiende beweging mikt de ring alvast op de volgende seconde
        dash(t.work, 1 - (smooth ? Math.max(0, secs - 1) : secs) / dur); dash(t.rest, 0);
        t.phase.textContent = running ? (secs <= 10 ? 'Werk · laatste 10' : 'Werk') : 'Werk · pauze';
        t.time.textContent = mmss(secs); t.sub.textContent = 'daarna 1:00 rust';
      } else if (phase === 'rest') {
        dash(t.work, 1); dash(t.rest, 1 - (smooth ? Math.max(0, secs - 1) : secs) / dur);
        t.phase.textContent = running ? (secs <= 10 ? 'Rust · laatste 10' : 'Rust') : 'Rust · pauze';
        t.time.textContent = mmss(secs); t.sub.textContent = 'adem rustig door';
      } else {
        dash(t.work, 1); dash(t.rest, 1);
        t.phase.textContent = 'Klaar'; t.time.textContent = '0:00'; t.sub.textContent = 'dat was één ronde';
      }
      t.start.textContent = running ? 'Pauze' : phase === 'idle' ? 'Start' : phase === 'done' ? 'Opnieuw' : 'Verder';
      t.reset.disabled = phase === 'idle';
      // streepje op 10 seconden voor het einde van de werktijd
      t.tenW.setAttribute('transform', `rotate(${(360 * (workS - 10) / workS).toFixed(2)} 200 200)`);
    }
    function tick() {
      leftMs = endAt - Date.now();
      while (leftMs <= 0 && running) {
        if (phase === 'work') {
          phase = 'rest'; endAt += REST * 1000; leftMs = endAt - Date.now(); lastShown = -1;
          ding(0); ding(.45);
          say('Tijd. Eén minuut rust.');
        } else {
          phase = 'done'; running = false; leftMs = 0; clearInterval(iv); iv = null;
          ding(0);
          say('Klaar. Dat was één ronde: werk en rust. In de les begin je nu opnieuw.');
        }
      }
      const secs = Math.ceil(leftMs / 1000);
      if (secs !== lastShown) {
        if (running && secs === 10 && lastShown !== -1) { tik(); say(phase === 'work' ? 'Nog tien seconden.' : 'Nog tien seconden rust.'); }
        lastShown = secs;
        render();
      }
    }
    function start() {
      if (phase === 'idle' || phase === 'done') {
        phase = 'work'; leftMs = workS * 1000; lastShown = -1;
        if (reduced.matches) { dash(t.work, 0); dash(t.rest, 0); }
        ding(0);
        say(`Ronde gestart: ${workS / 60} ${workS === 60 ? 'minuut' : 'minuten'} werk, daarna één minuut rust.`);
      } else say('Verder.');
      running = true; endAt = Date.now() + leftMs;
      lastShown = Math.ceil(leftMs / 1000);
      render();
      // even wachten zodat de overgang van de ring vanaf de huidige stand begint
      clearInterval(iv); iv = setInterval(tick, 100);
    }
    function pause() {
      running = false; clearInterval(iv); iv = null; leftMs = Math.max(0, endAt - Date.now());
      render(); say('Gepauzeerd.');
    }
    function reset(quiet) {
      running = false; clearInterval(iv); iv = null; phase = 'idle'; leftMs = workS * 1000; lastShown = -1;
      render(); if (!quiet) say('Klok teruggezet.');
    }
    t.start.addEventListener('click', () => (running ? pause() : start()));
    t.reset.addEventListener('click', () => { reset(); t.start.focus(); });
    radios.forEach(r => r.addEventListener('change', () => { workS = +r.value * 60; reset(true); }));
    t.bell.addEventListener('change', () => { if (t.bell.checked) { audio(); ding(0, .7); } });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && running) tick(); });
    const chosen = radios.find(r => r.checked); if (chosen) workS = +chosen.value * 60;
    reset(true);
  }
})();
