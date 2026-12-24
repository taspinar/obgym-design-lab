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

  const here = location.pathname.match(/concepts\/(concept-\d+)/);
  const base = new URL('..', document.currentScript.src); // .../site-root/
  const idx = here ? CONCEPTS.findIndex(c => c[0] === here[1]) : -1;

  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('shared/lab.css', base);
  document.head.appendChild(css);

  function bar() {
    if (idx < 0) return;
    const prev = CONCEPTS[(idx + CONCEPTS.length - 1) % CONCEPTS.length];
    const next = CONCEPTS[(idx + 1) % CONCEPTS.length];
    const url = c => new URL(`concepts/${c[0]}/`, base).href;
    const el = document.createElement('aside');
    el.className = 'oblab-bar';
    el.setAttribute('aria-label', 'Design Lab');
    el.innerHTML = `
      <a class="oblab-back" href="${base.href}">← Design Gallery</a>
      <span class="oblab-note"><b>Experimenteel ontwerp ${idx + 1}/6 · ${CONCEPTS[idx][1]}</b><span> — niet de officiële website van OB Gym</span></span>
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
