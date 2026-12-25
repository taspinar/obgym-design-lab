// Bouwt site/overzicht/index.html (de Design Gallery) en de doorverwijzing op site/index.html uit tools/gallery-data.mjs.
import { mkdirSync, writeFileSync } from 'node:fs';
import { GROUPS } from './gallery-data.mjs';

const all = GROUPS.flatMap(g => g.concepts);
const card = c => `
      <article class="concept" id="${c.slug}" style="--a:${c.colors[2]};--b:${c.colors[0]};--c:${c.colors[1]}">
        <header>
          <p class="num">${c.num}</p>
          <h3>${c.name}</h3>
          <p class="source">${c.source}</p>
        </header>
        <div class="shots">
          <a class="shot desk" href="../concepts/${c.slug}/" tabindex="-1" aria-hidden="true"><img src="../gallery/previews/${c.slug}-desktop.jpg" width="1440" height="900" alt="" loading="lazy"></a>
          <a class="shot phone" href="../concepts/${c.slug}/" tabindex="-1" aria-hidden="true"><img src="../gallery/previews/${c.slug}-mobile.jpg" width="390" height="844" alt="" loading="lazy"></a>
        </div>
        <div class="text">
          <p class="sentence">“${c.sentence}”</p>
          <p>${c.text}</p>
          <h4>Belangrijkste grafische elementen</h4>
          <ul>
${c.points.map(p => `            <li>${p}</li>`).join('\n')}
          </ul>
          <p class="swatches" aria-hidden="true">${c.colors.map(k => `<i style="background:${k}"></i>`).join('')}</p>
          <p class="actions">
            <a class="open" href="../concepts/${c.slug}/">Open ${c.name} <span aria-hidden="true">→</span></a>
            <a class="versus" href="../compare/?a=${c.slug}">Vergelijk met een andere versie</a>
          </p>
        </div>
      </article>`;

const html = `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>OB Gym Design Lab — zestien experimentele ontwerprichtingen</title>
<meta name="description" content="Dertien experimentele websiteversies voor OB Gym, om samen een ontwerprichting te kiezen. Niet de officiële website.">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<link rel="preload" href="../gallery/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="../gallery/style.css">
</head>
<body>
<a class="skip" href="#concepten">Naar de concepten</a>

<header class="top">
  <p class="mark"><span>OB Gym</span> Design Lab</p>
  <nav aria-label="Gallery">
    <a href="#concepten">Concepten</a>
    <a href="../compare/">Naast elkaar</a>
    <a href="#vergelijken">Overzicht</a>
    <a href="#over">Over dit lab</a>
  </nav>
</header>

<main>
  <section class="intro">
    <p class="notice" role="note"><b>Experimenteel.</b> Dit zijn ontwerpstudies, niet de officiële website van OB Gym. Knoppen en formulieren zijn demonstraties: er wordt niets verstuurd.</p>
    <h1>Dertien manieren om OB Gym te laten zien.</h1>
    <p class="lead">Geen zestien kleurvarianten van dezelfde sportschoolsite, maar zestien verschillende ideeën over wat OB Gym ís. Elke versie is een werkende website: je kunt erin scrollen, klikken en de onderdelen uitproberen.</p>
    <p class="lead small">Alle versies gebruiken dezelfde teksten, hetzelfde rooster en dezelfde tarieven. Zo vergelijk je het ontwerp, niet de inhoud. De volgorde zegt niets over de kwaliteit.</p>
    <div class="groups-index">
${GROUPS.map(g => `      <div>
        <p class="gi-title"><a href="#${g.id}"><b>${g.title}</b> ${g.sub}</a></p>
        <ol class="index" aria-label="${g.title}: snel naar een concept">
${g.concepts.map(c => `          <li><a href="#${c.slug}"><span>${c.num}</span> ${c.name}</a></li>`).join('\n')}
        </ol>
      </div>`).join('\n')}
    </div>
    <p class="cta-compare"><a class="open" href="../compare/">Twee versies naast elkaar bekijken <span aria-hidden="true">→</span></a></p>
  </section>

  <div id="concepten">
${GROUPS.map(g => `
    <section class="group" id="${g.id}" aria-labelledby="${g.id}-h">
      <header class="group-head">
        <h2 id="${g.id}-h"><span>${g.title}</span> ${g.sub}</h2>
        <p>${g.intro}</p>
      </header>
${g.concepts.map(card).join('\n')}
    </section>`).join('\n')}
  </div>

  <section id="vergelijken" class="compare">
    <h2>Overzicht</h2>
    <p>Een eerste inschatting, bedoeld als startpunt voor het gesprek. De volledige vergelijking en de aanbeveling staan in de documentatie.</p>
    <div class="tablewrap" tabindex="0" role="region" aria-label="Overzicht van de concepten">
      <table>
        <thead>
          <tr><th scope="col">Concept</th><th scope="col">Karakter</th><th scope="col">Sterkst voor</th><th scope="col">Let op</th></tr>
        </thead>
        <tbody>
${all.map(c => `          <tr><th scope="row"><a href="../concepts/${c.slug}/">${c.num} ${c.name}</a></th><td>${c.row[0]}</td><td>${c.row[1]}</td><td>${c.row[2]}</td></tr>`).join('\n')}
        </tbody>
      </table>
    </div>
    <h3>Vragen om bij het bekijken te stellen</h3>
    <ol class="questions">
      <li>Herken je OB Gym hierin, ook zonder het logo?</li>
      <li>Zou een ouder hier zijn kind durven aanmelden?</li>
      <li>Zou iemand die nog nooit heeft gebokst zich welkom voelen?</li>
      <li>Kan een andere sportschool dit ontwerp overnemen zonder dat het opvalt?</li>
      <li>Werkt het ook op een shirt, een poster en in de zaal?</li>
    </ol>
  </section>

  <section id="over" class="about">
    <h2>Over dit lab</h2>
    <div class="cols">
      <div>
        <h3>Wat dit is</h3>
        <p>Een afgeschermde proefomgeving voor Omar Bouaali en Ahmet Taspinar, om samen een ontwerprichting voor OB Gym te kiezen. De gekozen richting, of een combinatie, wordt daarna pas uitgewerkt.</p>
      </div>
      <div>
        <h3>Waar de ideeën vandaan komen</h3>
        <p>De eerste zes richtingen zijn zelfstandig door Claude bedacht. De volgende zes zijn bedacht door Ahmet samen met ChatGPT, en The Art of Fighting combineert vier daarvan. De laatste drie zijn de animeversies: daarin beweegt een getekende Omar, en ze bouwen voort op wat in de eerdere versies goed viel. Alle zestien zijn op dezelfde manier gebouwd en getest.</p>
        <p>Voor de animeversies is er een <a href="../anime-lab/">testomgeving</a> waarin je losse animaties, combinaties en effecten kunt uitproberen, en de <a href="../concepts/manga/intro/">Manga-intro</a> is ook los af te spelen.</p>
      </div>
      <div>
        <h3>Wat dit niet is</h3>
        <p>Niet de website van OB Gym. De echte website, het rooster en de aanmelding staan op obgym.nl en zijn voor dit lab niet aangeraakt. Deze pagina's worden niet door zoekmachines opgenomen.</p>
      </div>
      <div>
        <h3>Wat hetzelfde is in elke versie</h3>
        <p>De teksten, het rooster, de tarieven en de zes ervaringen van leden komen van de huidige website. Er zijn geen feiten bij verzonnen. Het beeld bestaat uit de twee bestaande foto's van Omar en eigen tekenwerk.</p>
      </div>
    </div>
  </section>
</main>

<footer class="foot">
  <p><b>OB Gym Design Lab</b> · experimentele ontwerpstudies · december 2026</p>
  <p>Niet de officiële website van OB Gym.</p>
</footer>
</body>
</html>
`;
mkdirSync(new URL('../site/overzicht/', import.meta.url), { recursive: true });
writeFileSync(new URL('../site/overzicht/index.html', import.meta.url), html);

// Het hoofdadres toont het overzicht niet: het stuurt door naar de versie die ter goedkeuring voorligt.
writeFileSync(new URL('../site/index.html', import.meta.url), `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta http-equiv="refresh" content="0; url=concepts/cinematic-anime/">
<title>OB Gym</title>
<link rel="icon" href="favicon.svg" type="image/svg+xml">
</head>
<body>
<p><a href="concepts/cinematic-anime/">Naar OB Gym</a></p>
</body>
</html>
`);
console.log('gallery geschreven:', all.length, 'concepten');
