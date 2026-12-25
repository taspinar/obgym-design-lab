/* OB Gym Design Lab — gedeelde demo-laag.
   1. Zet een smalle strook boven elke conceptpagina: experimenteel, terug naar de gallery, vorige/volgende.
   2. Onderschept alle [data-demo]-links en [data-demo-form]-formulieren: er wordt niets verstuurd. */
(() => {
  const CONCEPTS = [
    ['concept-01', 'De Ronde'],
    ['concept-02', 'Slag voor Slag'],
    ['concept-03', 'Jaarringen'],
    ['concept-04', 'De Bandage'],
    ['concept-05', 'Het Affiche'],
    ['concept-06', 'Voetenwerk'],
    ['art-of-movement', 'The Art of Movement'],
    ['fight-blueprint', 'The Fight Blueprint'],
    ['evolution-of-a-fighter', 'The Evolution of a Fighter'],
    ['rhythm-of-the-fight', 'Rhythm of the Fight'],
    ['one-corner-one-family', 'One Corner. One Family.'],
    ['beyond-impact', 'Beyond Impact'],
    ['art-of-fighting', 'The Art of Fighting'],
    ['cinematic-anime', 'Cinematic Anime'],
    ['manga', 'Manga'],
    ['minimal-anime', 'Minimalistisch Anime'],
  ];
  const DEMO = {
    whatsapp: ['WhatsApp', 'Op de echte website opent deze knop WhatsApp met een vooraf ingevuld bericht aan OB Gym. Omar plant daarna je gratis proefles in.'],
    aanmelden: ['Online aanmelden', 'Op de echte website opent hier het inschrijfformulier van OB Gym.'],
    pt: ['Personal training plannen', 'Op de echte website kies je hier een moment in de agenda van Omar. De prijs bevestigt Omar vooraf.'],
    bellen: ['Bellen', 'Op de echte website belt deze knop OB Gym: 06 43966286.'],
    instagram: ['Instagram', 'Op de echte website opent hier het Instagram-account @obgym.official.'],
    route: ['Routebeschrijving', 'Op de echte website opent hier de route naar Bewegingscentrum Ipse de Bruggen, Achterom 1, 2631 KE Nootdorp.'],
    formulier: ['Formulier', 'Dit is een demonstratieformulier. Je gegevens worden niet verstuurd en niet opgeslagen.'],
  };

  const here = location.pathname.match(/concepts\/([a-z0-9-]+)\//);
  const base = new URL('..', document.currentScript.src); // .../site-root/
  const idx = here ? CONCEPTS.findIndex(c => c[0] === here[1]) : -1;

  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('shared/lab.css', base);
  document.head.appendChild(css);

  function bar() {
    if (idx < 0 || window.self !== window.top) return; // geen strook in de vergelijkingsweergave
    // De stijl van de strook staat hier inline, zodat de strook direct de juiste hoogte heeft
    // en de pagina niet verspringt wanneer lab.css later binnenkomt.
    const st = document.createElement('style');
    st.textContent = `.oblab-bar { all: initial; display: flex; align-items: center; justify-content: space-between; gap: 12px; box-sizing: border-box; width: 100%; min-height: 36px; padding: 6px 14px; background: #111; color: #f2f2f2; font: 500 13px/1.3 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; position: relative; z-index: 2147483000; } .oblab-bar * { box-sizing: border-box; font: inherit; color: inherit; } .oblab-bar a { text-decoration: none; padding: 4px 8px; border-radius: 4px; white-space: nowrap; } .oblab-bar a:hover { background: #2c2c2c; } .oblab-bar a:focus-visible, .oblab-dialog button:focus-visible { outline: 2px solid #ffd54a; outline-offset: 2px; } .oblab-back { font-weight: 700; } .oblab-note { text-align: center; color: #d0d0d0; min-width: 0; } .oblab-note b { font-weight: 700; color: #ffd54a; } .oblab-nav { display: flex; gap: 4px; } @media (max-width: 900px) { .oblab-nav a span { display: none; } } @media (max-width: 640px) { .oblab-note > span { display: none; } .oblab-bar { font-size: 12px; padding: 6px 8px; } }`;
    document.head.appendChild(st);
    const prev = CONCEPTS[(idx + CONCEPTS.length - 1) % CONCEPTS.length];
    const next = CONCEPTS[(idx + 1) % CONCEPTS.length];
    const url = c => new URL(`concepts/${c[0]}/`, base).href;
    const el = document.createElement('aside');
    el.className = 'oblab-bar';
    el.setAttribute('aria-label', 'Design Lab');
    el.innerHTML = `
      <a class="oblab-back" href="${base.href}overzicht/">← Design Gallery</a>
      <span class="oblab-note"><b>Experimenteel ontwerp ${idx + 1}/${CONCEPTS.length} · ${CONCEPTS[idx][1]}</b><span> — niet de officiële website van OB Gym</span></span>
      <span class="oblab-nav">
        <a href="${url(prev)}" aria-label="Vorig concept: ${prev[1]}">‹ <span>${prev[1]}</span></a>
        <a href="${url(next)}" aria-label="Volgend concept: ${next[1]}"><span>${next[1]}</span> ›</a>
      </span>`;
    document.body.prepend(el);
  }

  let dlg;
  function show(kind) {
    const [title, text] = DEMO[kind] || DEMO.formulier;
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.className = 'oblab-dialog';
      dlg.innerHTML = `<p class="oblab-tag">Demonstratie</p><h2></h2><p class="oblab-text"></p>
        <p class="oblab-small">In dit prototype gebeurt er niets: er wordt niets verstuurd of opgeslagen.</p>
        <form method="dialog"><button autofocus>Sluiten</button></form>`;
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
      document.body.appendChild(dlg);
    }
    dlg.querySelector('h2').textContent = title;
    dlg.querySelector('.oblab-text').textContent = text;
    dlg.showModal();
  }

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-demo]');
    if (!t) return;
    e.preventDefault();
    show(t.dataset.demo);
  });
  document.addEventListener('submit', e => {
    if (!e.target.matches('[data-demo-form]')) return;
    e.preventDefault();
    show('formulier');
  });

  if (document.body) bar(); else document.addEventListener('DOMContentLoaded', bar);
})();
