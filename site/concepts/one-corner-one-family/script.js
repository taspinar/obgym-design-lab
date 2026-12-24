/* OB Gym — One Corner. One Family.
   Eén beeldtaal: lijnen (mensen) komen bij één hoek (Omar / de gym) samen en lopen samen verder.
   Alles hieronder is progressieve verbetering: zonder JavaScript is de hele pagina leesbaar. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /*GEO-START*/
  // Rechte lijnstukken met afgeronde hoeken (echte cirkelbogen, zodat parallelle touwen concentrisch blijven).
  function ropePath(pts, r) {
    const n = v => Math.round(v * 10) / 10;
    let d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [px, py] = pts[i - 1], [cx, cy] = pts[i], [nx, ny] = pts[i + 1];
      const rr = Math.min(Array.isArray(r) ? r[i - 1] : r, Math.hypot(cx - px, cy - py) / 2, Math.hypot(nx - cx, ny - cy) / 2);
      const ax = cx + Math.sign(px - cx) * rr, ay = cy + Math.sign(py - cy) * rr;
      const bx = cx + Math.sign(nx - cx) * rr, by = cy + Math.sign(ny - cy) * rr;
      const sweep = (cx - px) * (ny - cy) - (cy - py) * (nx - cx) > 0 ? 1 : 0;
      d += `L${n(ax)} ${n(ay)}A${n(rr)} ${n(rr)} 0 0 ${sweep} ${n(bx)} ${n(by)}`;
    }
    const l = pts[pts.length - 1];
    return d + `L${n(l[0])} ${n(l[1])}`;
  }

  // m = afstanden van het nulpunt tot de paginaranden. Breed: nulpunt rechtsonder; smal: rechtsboven.
  function heroGeometry(variant, m) {
    const g = {};
    if (variant === 'wide') {
      const T = -(m.top + 8), R = m.right + 8, L = -(m.left + 8);
      const X = [-351, -337, -323, -309];
      g['in-nieuw'] = ropePath([[-440, T], [-440, -430], [X[0], -430], [X[0], -356]], 18);
      g['in-kind'] = ropePath([[-170, T], [-170, -474], [X[1], -474], [X[1], -356]], 18);
      g['in-ervaring'] = ropePath([[R, -540], [-90, -540], [-90, -337], [-304, -337]], 18);
      g['in-pt'] = ropePath([[R, -190], [-200, -190], [-200, -323], [-304, -323]], 18);
      X.forEach((x, k) => { g['out-' + k] = ropePath([[x, -304], [x, -116 + 14 * k], [L, -116 + 14 * k]], 18 + 14 * k); });
    } else {
      const L = -(m.left + 8);
      const X = [-82, -70, -58, -46];
      g['in-nieuw'] = ropePath([[L, 56], [-230, 56], [-230, 190], [-86, 190]], 14);
      g['in-kind'] = ropePath([[L, 262], [-170, 262], [-170, 202], [-86, 202]], 14);
      g['in-ervaring'] = ropePath([[-150, -8], [-150, 110], [X[2], 110], [X[2], 174]], 14);
      g['in-pt'] = ropePath([[-24, -8], [-24, 70], [X[3], 70], [X[3], 174]], 11);
      X.forEach((x, k) => { g['out-' + k] = ropePath([[x, 218], [x, 300 + 12 * k], [L, 300 + 12 * k]], 12 + 12 * k); });
    }
    return g;
  }
  /*GEO-END*/

  /* ---------- Hero: lijnen precies tot de paginarand ---------- */
  const arts = $$('.hero-art');
  function buildHero() {
    const vw = root.clientWidth;
    arts.forEach(art => {
      const box = art.getBoundingClientRect();
      if (!box.width) return; // deze variant is nu verborgen
      const m = { top: box.height, right: vw - box.right, left: box.right };
      const g = heroGeometry(art.dataset.art, m);
      $$('[data-rope]', art).forEach(p => p.setAttribute('d', g[p.dataset.rope]));
    });
  }
  buildHero();
  if ('ResizeObserver' in window) new ResizeObserver(buildHero).observe($('.hero'));
  else addEventListener('resize', buildHero);
  requestAnimationFrame(() => requestAnimationFrame(() => arts.forEach(a => a.classList.add('is-in'))));

  /* ---------- Touwen tekenen één keer per sectie ---------- */
  const draws = $$('[data-draw]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
    draws.forEach(d => io.observe(d));
  } else draws.forEach(d => d.classList.add('is-in'));

  /* ---------- Mobiel menu ---------- */
  const toggle = $('.menu-toggle'), nav = $('#site-nav');
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  }
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
  });

  /* ---------- Wie ben jij? ---------- */
  const BRING = 'Sportkleding, een handdoek en een waterfles. Bokshandschoenen zijn in de gym aanwezig.';
  const WHO = {
    nieuw: {
      lane: 1, kicker: 'Zo begin jij · nog nooit gebokst', title: 'Je begint gewoon, op je eigen niveau.',
      intro: 'Beginners zonder ervaring zijn welkom. Volwassenen trainen samen, ieder op eigen niveau.',
      facts: [['Jouw les', 'Volwassenen 15+'], ['Wanneer', 'Maandag en woensdag 19:00 – 20:30, zondag 12:00 – 13:30'], ['Hoe lang', '90 minuten'], ['Meenemen', BRING],
        ['Prijs', 'Je eerste les is gratis. Daarna €45 per maand voor onbeperkt lessen, of een strippenkaart: €100 voor 10 lessen. Geen inschrijfgeld.']],
      cta: 'Gratis proefles via WhatsApp', voor: 'mezelf', interesse: 'volwassenen',
    },
    kind: {
      lane: 2, kicker: 'Zo begint je kind', title: 'Je kind traint tussen leeftijdsgenoten.',
      intro: 'Jeugd traint apart van de volwassenen, in een veilige trainingsomgeving met professionele begeleiding. Kinderen leren discipline, doorzettingsvermogen en respect voor anderen.',
      facts: [['De les', 'Jeugd t/m 14 jaar'], ['Wanneer', 'Maandag en woensdag 18:00 – 19:00, zondag 11:00 – 12:00'], ['Hoe lang', '60 minuten'], ['Meenemen', BRING],
        ['Prijs', 'De eerste les is gratis. Daarna €35 per maand voor onbeperkt jeugdtrainingen. Geen inschrijfgeld.'],
        ['Jeugdfonds', 'OB Gym is aangesloten bij het Jeugdfonds Sport & Cultuur. Via het fonds kan de contributie van je kind (deels) betaald worden. Vraag Omar er gerust naar; hij denkt graag mee.']],
      cta: 'Proefles voor je kind via WhatsApp', voor: 'kind', interesse: 'jeugd',
    },
    ervaring: {
      lane: 3, kicker: 'Zo begin jij · met ervaring', title: 'Je stapt in op jouw niveau.',
      intro: 'Volwassenen trainen samen, ieder op eigen niveau. Leden noemen vooral Omars aandacht voor techniek: hij staat stil bij hoe je een techniek uitvoert en corrigeert waar nodig.',
      facts: [['Jouw les', 'Volwassenen 15+'], ['Wanneer', 'Maandag en woensdag 19:00 – 20:30, zondag 12:00 – 13:30'], ['Hoe lang', '90 minuten'], ['Meenemen', BRING],
        ['Prijs', 'Je eerste les is gratis. Daarna €45 per maand voor onbeperkt lessen, of een strippenkaart: €100 voor 10 lessen. Geen inschrijfgeld.']],
      cta: 'Gratis meetrainen via WhatsApp', voor: 'mezelf', interesse: 'volwassenen',
    },
    pt: {
      lane: 4, kicker: 'Zo begin jij · één op één', title: 'Omar traint alleen met jou.',
      intro: 'Eén op één met Omar, op een moment dat jou past. Elke oefening en techniek is afgestemd op jouw niveau en doelen, met directe feedback en gerichte correcties.',
      facts: [['Jouw training', 'Personal training'], ['Wanneer', 'Flexibel inplannen: geen vaste lestijden'], ['Voor wie', 'Voor beginners die rustig willen opbouwen of gevorderden die aan specifieke technieken werken'],
        ['Prijs', 'Op aanvraag. Vraag het Omar via WhatsApp.']],
      cta: 'Personal training aanvragen via WhatsApp', voor: 'mezelf', interesse: 'pt',
    },
  };

  const panel = $('#start-panel');
  const dflt = { kicker: $('#start-kicker').textContent, title: $('#start-title').textContent, intro: $('#start-intro').textContent, facts: $('#start-facts').innerHTML };
  const ctaLabels = $$('[data-cta-label]');
  const dfltCta = ctaLabels[0].textContent;
  const resetBtn = $('#wie-reset');
  let who = null; // alleen in het geheugen van deze pagina; er wordt niets opgeslagen

  function drawOnce(el, keyframes, opts) {
    if (reduce.matches || !el || !el.animate) return;
    el.animate(keyframes, Object.assign({ easing: 'cubic-bezier(.45,0,.2,1)', fill: 'backwards' }, opts));
  }

  function setWho(key) {
    who = key;
    const w = WHO[key];
    if (w) root.dataset.who = key; else delete root.dataset.who;
    resetBtn.hidden = !w;

    // (c) het paneel "Zo begin jij"
    $('#start-kicker').textContent = w ? w.kicker : dflt.kicker;
    $('#start-title').textContent = w ? w.title : dflt.title;
    $('#start-intro').textContent = w ? w.intro : dflt.intro;
    const dl = $('#start-facts');
    if (w) {
      dl.textContent = '';
      w.facts.forEach(([t, v]) => {
        const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = t; dd.textContent = v; row.append(dt, dd); dl.append(row);
      });
    } else dl.innerHTML = dflt.facts;

    // (d) knoptekst en formulier
    ctaLabels.forEach(a => { a.textContent = w ? w.cta : dfltCta; });
    if (w) {
      const r = $(`.proef-form input[name="voor"][value="${w.voor}"]`); if (r) r.checked = true;
      $('#f-interesse').value = w.interesse;
    }

    // (a) het eigen touw loopt nog één keer naar de hoek
    if (w) {
      arts.forEach(art => {
        drawOnce($('.rope-in.p-' + key, art), [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1000 });
        drawOnce($('.rope-out.p-' + key, art), [{ strokeDashoffset: 1 }, { strokeDashoffset: 1, offset: 0.5 }, { strokeDashoffset: 0 }], { duration: 2000 });
      });
      drawOnce($(`.start-ropes i:nth-child(${w.lane})`), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 800 });
    }
  }

  // het paneel krijgt bovenaan dezelfde vier touwen
  const pr = document.createElement('div');
  pr.className = 'ropes start-ropes is-in';
  pr.setAttribute('aria-hidden', 'true');
  pr.innerHTML = '<i></i><i></i><i></i><i></i>';
  panel.prepend(pr);

  $$('input[name="wie"]').forEach(r => r.addEventListener('change', () => { if (r.checked) setWho(r.value); }));
  resetBtn.addEventListener('click', () => {
    $$('input[name="wie"]').forEach(r => { r.checked = false; });
    setWho(null);
    $('input[name="wie"]').focus();
  });
  const pre = $('input[name="wie"]:checked'); // browser kan een keuze terugzetten bij herladen
  if (pre) setWho(pre.value);

  /* ---------- De hoek van stemmen ---------- */
  const list = $('#voices'), voiceBtns = $$('.voice-picker button'), corner = $('.voice-corner');
  function front(i) {
    const apply = () => {
      $$('.voice', list).forEach(li => {
        const on = li.dataset.voice === String(i);
        li.classList.toggle('is-front', on);
        if (on) li.prepend(corner);
      });
      list.dataset.front = i;
      voiceBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.voice === String(i))));
    };
    if (document.startViewTransition && !reduce.matches) document.startViewTransition(apply); else apply();
  }
  voiceBtns.forEach(b => b.addEventListener('click', () => front(b.dataset.voice)));
})();
