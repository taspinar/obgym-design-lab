/* OB Gym — concept 05 "Het Affiche"
   1. mobiel menu  2. het programmabord (voor wie kijk je?)  3. stempel "eerstvolgende"
   4. inkt registreert  5. print */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const rustig = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- 1. mobiel menu ---------- */
  const knop = $('.kop__knop');
  const menu = $('#menu');
  const smal = matchMedia('(max-width: 1160px)');
  function menuZet(open, focusTerug) {
    menu.classList.toggle('is-open', open);
    knop.setAttribute('aria-expanded', String(open));
    $('.kop__knop-tekst').textContent = open ? 'Sluit' : 'Menu';
    if (!open && focusTerug) knop.focus();
  }
  knop.addEventListener('click', () => {
    const open = knop.getAttribute('aria-expanded') !== 'true';
    menuZet(open);
    if (open) { const a = $('a', menu); if (a) a.focus(); }
  });
  menu.addEventListener('click', e => { if (e.target.closest('a') && smal.matches) menuZet(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && knop.getAttribute('aria-expanded') === 'true') menuZet(false, true);
  });
  document.addEventListener('click', e => {
    if (knop.getAttribute('aria-expanded') === 'true' && !e.target.closest('#kop')) menuZet(false);
  });
  smal.addEventListener('change', () => menuZet(false));

  /* ---------- 2. het programmabord ---------- */
  const bord = $('#bord');
  const lessen = $$('.les', bord).map(el => ({
    el,
    dag: Number(el.closest('.avond').dataset.dag),          // 0 = zondag
    dagNaam: $('.avond__dag span', el.closest('.avond')).textContent.trim().toLowerCase(),
    start: Number(el.dataset.start),                         // minuten na middernacht
    groep: el.dataset.groep,
    stempel: $('.les__stempel', el),
  }));
  const GROEP = { jeugd: 'jeugd', volw: 'volwassenen' };
  let voor = 'alles';
  let formAangeraakt = false;

  function zetVoor(nieuw, metBeweging) {
    voor = nieuw;
    root.dataset.voor = nieuw;
    // teksten die mee veranderen (prijsregel, knoplabels, toegangsbewijs)
    $$('[data-t-alles]').forEach(el => { el.textContent = el.dataset['t' + nieuw[0].toUpperCase() + nieuw.slice(1)]; });
    // prijslijst
    $$('[data-prijs]').forEach(rij => {
      const raak = rij.dataset.prijs === nieuw;
      rij.classList.toggle('is-keuze', raak);
      $('.prijs__keuze', rij).hidden = !raak;
    });
    // strookje: voor mezelf / voor mijn kind
    if (!formAangeraakt && nieuw !== 'alles') {
      const r = $(`input[name="voorwie"][value="${nieuw}"]`);
      if (r) r.checked = true;
    }
    volgende();
    if (metBeweging && !rustig.matches) {
      bord.classList.remove('is-zet');
      void bord.offsetWidth;
      bord.classList.add('is-zet');
    }
  }
  $$('input[name="voor"]').forEach(r => r.addEventListener('change', () => { if (r.checked) zetVoor(r.value, true); }));
  $$('input[name="voorwie"]').forEach(r => r.addEventListener('change', () => { formAangeraakt = true; }));
  bord.addEventListener('animationend', e => { if (e.target.closest('.avond:last-child')) bord.classList.remove('is-zet'); });

  /* ---------- 3. eerstvolgende les, in Nederlandse tijd ---------- */
  // Testen: ?nu=2026-03-02T17:30 zet de klok (als tijd in Nederland).
  function nuInNederland() {
    const proef = new URLSearchParams(location.search).get('nu');
    const m = proef && proef.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    if (m) {
      const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
      return { dag: d.getUTCDay(), min: +m[4] * 60 + +m[5] };
    }
    try {
      const delen = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Amsterdam', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      }).formatToParts(new Date());
      const deel = t => delen.find(p => p.type === t).value;
      const dag = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(deel('weekday'));
      if (dag < 0) return null;
      return { dag, min: (Number(deel('hour')) % 24) * 60 + Number(deel('minute')) };
    } catch (e) { return null; }
  }
  const uur = min => String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0');

  function volgende() {
    const nu = nuInNederland();
    const regel = $('#bord-volgende');
    lessen.forEach(l => { l.stempel.hidden = true; l.stempel.textContent = ''; l.el.classList.remove('is-volgende'); });
    if (!nu) { regel.textContent = ''; return; }
    const WEEK = 7 * 1440;
    let beste = null;
    for (const l of lessen) {
      if (voor !== 'alles' && l.groep !== voor) continue;
      const over = (((l.dag - nu.dag) * 1440 + l.start - nu.min) % WEEK + WEEK) % WEEK;
      if (!beste || over < beste.over) beste = { l, over };
    }
    if (!beste) return;
    const { l, over } = beste;
    const dagen = Math.floor((nu.min + over) / 1440);
    const wanneer = dagen === 0 ? 'vandaag' : dagen === 1 ? 'morgen' : l.dagNaam;
    l.el.classList.add('is-volgende');
    l.stempel.innerHTML = '';
    l.stempel.append('Eerstvolgende ');
    const b = document.createElement('b');
    b.textContent = `${wanneer} ${uur(l.start)}`;
    l.stempel.append(b);
    l.stempel.hidden = false;
    regel.textContent = `Eerstvolgende les: ${GROEP[l.groep]}, ${wanneer === l.dagNaam ? l.dagNaam : wanneer + ' (' + l.dagNaam + ')'} om ${uur(l.start)}.`;
  }

  zetVoor($('input[name="voor"]:checked') ? $('input[name="voor"]:checked').value : 'alles', false);
  let klok = setInterval(volgende, 30000);
  document.addEventListener('visibilitychange', () => {
    clearInterval(klok);
    if (!document.hidden) { volgende(); klok = setInterval(volgende, 30000); }
  });

  /* ---------- 4. inkt registreert: gekleurde lagen schuiven één keer op hun plek ---------- */
  const lagen = $$('.les, .affiche__duur b, .dag__tijden span, .inkt i, .stempel, .affiche--jeugd h3 .fit:first-child, .volw__cijfers b, .prijs--jeugd .prijs__bedrag b, .prijs--volw .prijs__bedrag b');
  lagen.forEach(el => el.classList.add('inktlaag'));
  if ('IntersectionObserver' in window && !rustig.matches) {
    const io = new IntersectionObserver(items => {
      items.forEach(it => { if (it.isIntersecting) { it.target.classList.add('in'); io.unobserve(it.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    lagen.forEach(el => io.observe(el));
  } else {
    lagen.forEach(el => el.classList.add('in'));
  }

  /* ---------- 5. print dit affiche ---------- */
  const print = $('#print');
  if (print) print.addEventListener('click', () => window.print());

  /* ---------- navigatie: waar ben je ---------- */
  const links = $$('.kop__nav a');
  if ('IntersectionObserver' in window) {
    const secties = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
    const io2 = new IntersectionObserver(items => {
      items.forEach(it => {
        if (!it.isIntersecting) return;
        links.forEach(a => {
          if (a.getAttribute('href') === '#' + it.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secties.forEach(s => io2.observe(s));
  }
})();
