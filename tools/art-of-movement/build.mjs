import { glyph, ORDER, G } from './glyphs.mjs';
import fs from 'node:fs';
const OUT = new URL('../../site/concepts/art-of-movement/index.html', import.meta.url).pathname;
const WA = (txt = 'Gratis proefles via WhatsApp', cls = 'btn btn-solid') => `<a class="${cls}" href="#" data-demo="whatsapp">${txt}</a>`;
const mini = k => glyph(k, { mini: true });
const node = `<svg class="glyph glyph--node" viewBox="0 0 160 40" aria-hidden="true" focusable="false"><path class="g-tick" d="M16 20H44"/><circle class="g-start" cx="16" cy="20" r="4.5"/></svg>`;
const mark = (g, fig) => `<div class="sec-mark">${g}<p class="fig">${fig}</p></div>`;

const PH = ['Start', 'Draaipunt', 'Rotatie', 'Baan', 'Raakpunt', 'Terugkeer'];
const TXT = {
  jab: ['Je staat in je stand, handen hoog, kin in.', 'Je gewicht rust licht op de bal van je voorste voet.', 'Je heup en schouder draaien maar een klein stukje mee.', 'Je voorste vuist gaat in een rechte lijn naar voren.', 'Je arm is bijna gestrekt, je schouder beschermt je kin.', 'Dezelfde weg terug, direct in je dekking.'],
  directe: ['Je staat in je stand, je achterste hand bij je kin.', 'Je draait op de bal van je achterste voet.', 'Je heup en schouder draaien ver door: daar komt de kracht vandaan.', 'Je achterste vuist gaat in een rechte lijn naar voren.', 'Je gewicht is naar je voorste been verplaatst.', 'Je hand komt terug naar je kin, je heup draait terug.'],
  hoek: ['Handen hoog, ellebogen dicht bij je lichaam.', 'Je draait op de bal van je voorste voet.', 'Je heup draait mee; je arm blijft gebogen.', 'Je vuist beschrijft een korte, vlakke boog.', 'Je elleboog staat op de hoogte van je vuist.', 'Kort terug naar je dekking, klaar voor de volgende.'],
  lowkick: ['Je staat in je stand, je gewicht verdeeld over beide voeten.', 'Je stapt iets uit en draait op de bal van je standvoet.', 'Je heup draait helemaal door, in de richting van de trap.', 'Je been zwaait in een lage, stijgende boog.', 'Je raakt met je scheen, niet met je voet.', 'Je been komt terug en je staat weer in je stand.'],
  teep: ['Je staat rechtop in je stand, handen hoog.', 'Je standvoet blijft stevig staan.', 'Je heup kantelt naar voren in plaats van te draaien.', 'Eerst komt je knie omhoog, dan duwt je voet recht naar voren.', 'Je raakt met de bal van je voet.', 'Je knie komt terug, je voet landt weer in je stand.'],
  knie: ['Je staat dichtbij, handen hoog.', 'Je komt op de bal van je standvoet.', 'Je heup schuift naar voren.', 'Je knie stijgt steil naar voren en omhoog.', 'Je raakt met de punt van je knie.', 'Je voet landt terug en je staat weer in balans.'],
};
const stageExtra = `<text class="g-lbl" x="48" y="147">achter</text><text class="g-lbl g-lbl--end" x="140" y="147">voor</text>`;
const tabs = ORDER.map((k, n) => `<button class="tab" role="tab" type="button" id="tab-${k}" aria-controls="panel-${k}" aria-selected="${n === 0}" tabindex="${n === 0 ? 0 : -1}">${mini(k)}<span>${G[k].naam}</span></button>`).join('\n        ');
const panels = ORDER.map((k, n) => `<div class="panel" role="tabpanel" id="panel-${k}" aria-labelledby="tab-${k}" tabindex="0" data-tech="${k}">
        <figure class="stage">${glyph(k, { h: 152, extra: '', title: `Bewegingsteken van de ${G[k].naam.toLowerCase()}` }).replace('viewBox="0 0 160 152"', 'viewBox="0 6 160 146"').replace('</svg>', stageExtra + '</svg>')}</figure>
        <div class="panel-txt">
          <p class="fig">teken 0${n + 1} / 06</p>
          <h3>${G[k].naam}</h3>
          <p class="panel-sub">${G[k].sub}</p>
          <ol class="phases">${TXT[k].map((t, i) => `<li><span class="ph-name">${PH[i]}</span><span class="ph-txt">${t}</span></li>`).join('')}</ol>
        </div>
      </div>`).join('\n      ');

const LEG = [
  ['Baan', 'De weg van je vuist of voet. Het enige dat hier ijsblauw is.', '<path class="g-path" d="M4 22C14 8 30 6 44 12"/>'],
  ['Start', 'Waar de beweging begint: in je dekking of je stand.', '<circle class="g-start" cx="24" cy="14" r="5"/>'],
  ['Raakpunt', 'Waar de techniek aankomt.', '<circle class="g-impact" cx="24" cy="14" r="5.5"/>'],
  ['Draaipunt', 'De voet waar je op draait.', '<circle class="g-pivot" cx="24" cy="14" r="5.5"/><circle class="g-dot" cx="24" cy="14" r="1"/>'],
  ['Rotatie', 'Hoe ver je heup meedraait.', '<path class="g-arc" d="M10 22A14 14 0 0 1 36 10"/>'],
  ['Balans', 'Waar je gewicht naartoe gaat: van je achterste naar je voorste voet.', '<g class="g-bar"><path d="M4 14H44M4 10v8M44 10v8"/></g><rect class="g-mark" x="29" y="8" width="4" height="12" rx="1"/>'],
  ['Terugkeer', 'De weg terug naar je dekking.', '<path class="g-ret" d="M4 10C16 22 32 22 44 10"/>'],
];
const legend = LEG.map(([n, t, s]) => `<div class="leg"><dt><svg class="glyph glyph--leg" viewBox="0 0 48 28" aria-hidden="true" focusable="false">${s}</svg>${n}</dt><dd>${t}</dd></div>`).join('\n        ');

const QUOTES = [
  ['Kamali Abali', 'Sinds ik hier train, merk ik echt verschil — niet alleen fysiek, maar ook mentaal. De trainer neemt de tijd voor je en zorgt ervoor dat je techniek én conditie vooruitgaan.'],
  ['Taoufik El Bojaddaini', 'Wat deze plek bijzonder maakt, is dat iedereen zich hier welkom voelt, ongeacht leeftijd of niveau. Mijn kinderen van 5 en 11 trainen hier en leren discipline, doorzettingsvermogen en respect voor anderen.'],
  ['Joesefien S.', 'Een perfecte mix van een training waar je veel leert en tot het gaatje gaat. Kortom, je gaat voldaan naar huis!'],
  ['Sander Blom', 'Wat hem onderscheidt, is de persoonlijke aandacht en de toewijding waarmee hij zijn sporters begeleidt. Hij focust sterk op techniek.'],
  ['Boaz', 'Voor elk niveau een uitdaging, zowel op techniek als doorzettingsvermogen. De lessen van Omar zijn motiverend en inspirerend.'],
  ['Ahmet Taspinar', 'Wat je tegenwoordig weinig meer ziet: echt persoonlijke aandacht. Omar staat stil bij hoe je je techniek uitvoert en corrigeert waar nodig.'],
];
const quotes = QUOTES.map(([n, q], i) => `<li class="quote"><figure><blockquote><p>“${q}”</p></blockquote><figcaption><span class="q-name">${n}</span>${mini(ORDER[i])}</figcaption></figure></li>`).join('\n        ');

const NAV = [['over', 'Over'], ['filosofie', 'Filosofie'], ['lees', 'Lees de beweging'], ['omar', 'Omar'], ['aanbod', 'Aanbod'], ['rooster', 'Rooster'], ['tarieven', 'Tarieven'], ['ervaringen', 'Ervaringen'], ['proefles', 'Proefles'], ['contact', 'Contact']];

const html = `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>OB Gym — The Art of Movement (experimenteel ontwerp)</title>
<link rel="icon" href="../../favicon.svg" type="image/svg+xml">
<meta name="description" content="OB Gym, kickboksschool in Nootdorp. Elke techniek is een lijn die je leert tekenen: één trainer, één hechte groep, echte techniek. Je eerste les is gratis.">
<meta name="theme-color" content="#0e0f11">
<script>document.documentElement.classList.add('js');</script>
<link rel="preload" href="./fonts/instrument-serif-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="./fonts/geist-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="./fonts/instrument-serif-latin-400-italic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="./fonts/geist-mono-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="./style.css">
<script src="../../shared/lab.js" defer></script>
<script src="./script.js" defer></script>
</head>
<body>
<a class="skip" href="#inhoud">Naar de inhoud</a>

<header class="head">
  <div class="wrap head-in">
    <a class="brand" href="#top" aria-label="OB Gym, naar boven">${mini('jab')}<span>OB Gym</span></a>
    <nav class="nav" aria-label="Hoofdmenu">
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu"><span class="menu-ico" aria-hidden="true"></span>Menu</button>
      <ul id="menu" class="menu">
        ${NAV.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join('')}
      </ul>
    </nav>
    <a class="btn btn-solid head-cta" href="#" data-demo="whatsapp" aria-label="Gratis proefles via WhatsApp">Gratis proefles<span class="cta-long">&nbsp;via WhatsApp</span></a>
  </div>
</header>

<main id="inhoud">
<svg class="rail" aria-hidden="true" focusable="false"><path class="rail-line"/></svg>

<section class="hero wrap" id="top">
  <figure class="hero-fig">
    <div class="hero-frame">
      <img src="../../assets/img/omar-kleur.jpg" alt="Omar Bouaali tijdens een training bij OB Gym" width="1066" height="1600" fetchpriority="high">
      <svg class="hero-line" viewBox="0 0 1066 1332" aria-hidden="true" focusable="false">
        <path class="hl-path" pathLength="1" d="M548 500C430 548 250 640 0 742"/>
        <circle class="hl-start" cx="548" cy="500" r="13"/>
        <circle class="hl-impact" cx="118" cy="693" r="14"/>
        <path class="hl-lead" d="M330 607L400 760"/>
        <circle class="hero-exit" cx="0" cy="742" r="1"/>
      </svg>
      <p class="hero-note" aria-hidden="true">baan van de<br>handschoen</p>
    </div>
    <figcaption>Omar Bouaali, trainer van OB Gym. De lijn is een illustratie van de beweging, geen meting.</figcaption>
  </figure>
  <div class="hero-txt">
    <p class="fig">Kickboksen in Nootdorp</p>
    <h1>Elke techniek is een lijn die je leert <em>tekenen</em>.</h1>
    <p class="lead">Eén trainer, één hechte groep, echte techniek. Bij OB Gym in Nootdorp traint iedereen op eigen niveau, van jeugd t/m 14 tot volwassenen. Je eerste les is gratis.</p>
    <div class="actions">
      ${WA()}
      <a class="btn btn-line" href="#lees">Lees de beweging</a>
    </div>
    <p class="motto"><span class="motto-q">Train Hard. Fight Easy.</span> <span class="motto-by">motto van OB Gym</span></p>
  </div>
</section>

<section class="sec wrap" id="over">
  ${mark(glyph('jab'), 'fig.&nbsp;01&nbsp;· jab')}
  <div class="sec-body">
    <p class="kick">Over OB Gym</p>
    <h2>Eén trainer, één hechte groep, echte techniek.</h2>
    <div class="cols">
      <p class="big">OB Gym is een kickboksschool in Nootdorp. Geen agressieve vechtsportschool, maar een plek waar je jezelf ontwikkelt, ongeacht leeftijd, achtergrond of niveau. Professioneel én familiair.</p>
      <div>
        <p>Alle lessen geeft Omar Bouaali zelf. Hij kent de groep en ziet hoe jij beweegt. Je traint samen, ieder op eigen niveau: jeugd t/m 14 jaar apart, volwassenen vanaf 15 jaar met elkaar. Nog nooit een vechtsport gedaan? Dan begin je bij de eerste lijn.</p>
        <ul class="values" aria-label="Kernwaarden van OB Gym"><li>respect</li><li>discipline</li><li>doorzettingsvermogen</li><li>persoonlijke groei</li><li>technische ontwikkeling</li><li>verbondenheid</li><li>persoonlijke aandacht</li></ul>
      </div>
    </div>
  </div>
</section>

<section class="sec wrap" id="filosofie">
  ${mark(glyph('directe'), 'fig.&nbsp;02&nbsp;· directe')}
  <div class="sec-body">
    <p class="kick">Filosofie</p>
    <h2>Eerst de lijn, dan de kracht.</h2>
    <div class="cols">
      <div>
        <p class="big">Een stoot of trap is een beweging met een begin, een draaipunt en een weg terug. Wie die lijn rustig en elke keer hetzelfde leert tekenen, hoeft niets te forceren.</p>
        <p>Daarom draait trainen hier om techniek en aandacht: balans, timing en controle over je eigen lichaam. Kracht en conditie groeien mee.</p>
        <p class="motto motto--big"><span class="motto-q">Train Hard. Fight Easy.</span> <span class="motto-by">motto van OB Gym</span></p>
      </div>
      <ul class="creed">
        <li><p>“Bij OB Gym trainen we als familie, met respect, discipline en groei.”</p></li>
        <li><p>“Omar gelooft dat iedereen, ongeacht niveau of achtergrond, de kracht van vechtsporten kan ervaren.”</p></li>
        <li><p>“Zijn missie? Mensen helpen hun grenzen te verleggen en hun doelen te bereiken in een positieve, inspirerende omgeving.”</p></li>
        <li><p>“Welkom bij OB Gym. Wij staan voor respect, discipline, veiligheid en ontwikkeling.”</p><p class="src">zo beginnen de huisregels</p></li>
      </ul>
    </div>
  </div>
</section>

<section class="sec wrap" id="lees" aria-labelledby="lees-h">
  ${mark(glyph('hoek'), 'fig.&nbsp;03&nbsp;· hoek')}
  <div class="sec-body">
    <p class="kick">Zes tekens</p>
    <h2 id="lees-h">Lees de beweging</h2>
    <p class="intro">Zes basistechnieken, zes tekens. Kies er een en schuif door de beweging: van start tot terugkeer.</p>
    <div class="viewer" data-viewer>
      <div class="tabs" role="tablist" aria-label="Kies een techniek">
        ${tabs}
      </div>
      ${panels}
      <div class="transport">
        <button class="play" type="button" data-play><span class="play-ico" aria-hidden="true"></span><span data-play-txt>Speel af</span></button>
        <label class="scrub"><span class="scrub-lbl">Fase van de beweging</span><input type="range" min="0" max="100" step="0.5" value="100" data-scrub></label>
        <p class="now" aria-live="polite" data-now></p>
      </div>
    </div>
    <dl class="legend" aria-label="Zo lees je een teken">
        ${legend}
    </dl>
    <p class="note">De tekens laten zien hoe een techniek loopt. Het zijn illustraties, geen metingen. Hoe jij hem leert, zie je in de les.</p>
  </div>
</section>

<section class="sec wrap" id="omar">
  ${mark(glyph('lowkick'), 'fig.&nbsp;04&nbsp;· low kick')}
  <div class="sec-body omar">
    <figure class="omar-fig">
      <img src="../../assets/img/omar-bw.jpg" alt="Omar Bouaali, trainer en eigenaar van OB Gym" width="1066" height="1600" loading="lazy">
    </figure>
    <div class="omar-txt">
      <p class="kick">Je trainer</p>
      <h2>Omar Bouaali kijkt hoe jij de lijn tekent.</h2>
      <p class="big">Omar Bouaali, de man achter OB Gym, is een gepassioneerde vechtsporter met meer dan 15 jaar ervaring in kickboksen.</p>
      <p>Zijn reis begon op jonge leeftijd, gedreven door discipline, doorzettingsvermogen en een onuitputtelijke passie voor de sport. Omar heeft zich ontwikkeld tot een ervaren trainer die bekend staat om zijn unieke trainingsmethoden en persoonlijke benadering.</p>
      <p>Bij OB Gym trainen we als familie, met respect, discipline en groei. Omar gelooft dat iedereen, ongeacht niveau of achtergrond, de kracht van vechtsporten kan ervaren. Zijn missie? Mensen helpen hun grenzen te verleggen en hun doelen te bereiken in een positieve, inspirerende omgeving.</p>
      <p class="stat"><span class="stat-n">15+</span><span class="stat-l">jaar ervaring<br>in kickboksen</span></p>
    </div>
  </div>
</section>

<section class="sec wrap" id="aanbod">
  ${mark(glyph('teep'), 'fig.&nbsp;05&nbsp;· teep')}
  <div class="sec-body">
    <p class="kick">Trainingsaanbod</p>
    <h2>Dezelfde lijn, op jouw niveau.</h2>
    <div class="offer">
      <article class="off" id="jeugd">
        <div class="off-glyph off-glyph--small">${glyph('jab')}</div>
        <p class="fig">60 minuten</p>
        <h3>Jeugd t/m 14 jaar</h3>
        <p>Jeugd traint apart van de volwassenen. Kinderen leren discipline, doorzettingsvermogen en respect voor anderen, in een veilige trainingsomgeving met professionele begeleiding.</p>
        <div class="fonds">
          <img src="../../assets/img/jeugdfonds-logo.svg" alt="Jeugdfonds Sport &amp; Cultuur" width="60" height="64" loading="lazy">
          <p>OB Gym is aangesloten bij het Jeugdfonds Sport &amp; Cultuur. Via het fonds kan de contributie van je kind (deels) betaald worden. Vraag Omar er gerust naar; hij denkt graag mee.</p>
        </div>
      </article>
      <article class="off" id="volwassenen">
        <div class="off-glyph">${glyph('directe')}</div>
        <p class="fig">90 minuten</p>
        <h3>Volwassenen 15+</h3>
        <p>Volwassenen trainen samen, ieder op eigen niveau. Beginners zonder ervaring zijn welkom.</p>
        <p>Kickboksen is méér dan alleen een vechtsport. Het is een complete full-body workout waarbij kracht, conditie, snelheid en coördinatie samenkomen.</p>
        <p>Je leert focussen, doorzetten en grenzen verleggen. Veel sporters merken al snel dat hun zelfvertrouwen groeit, stress afneemt en ze zich energieker voelen in het dagelijks leven.</p>
      </article>
      <article class="off" id="personal-training">
        <div class="off-glyph">${glyph('directe', { extra: '<path class="g-path2" d="M16 36L146 36"/><circle class="g-start" cx="16" cy="36" r="4.5"/><circle class="g-end2" cx="146" cy="36" r="4"/>' })}</div>
        <p class="fig">twee lijnen: trainer en jij</p>
        <h3>Personal training</h3>
        <p>Eén op één met Omar, op een moment dat jou past. De prijs is op aanvraag.</p>
        <ul class="ticks">
          <li><b>100% op jou afgestemd.</b> Elke oefening en techniek afgestemd op jouw niveau en doelen.</li>
          <li><b>Flexibel inplannen.</b> Geen vaste lestijden.</li>
          <li><b>Snellere vooruitgang.</b> Directe feedback en gerichte correcties.</li>
          <li><b>Veilige leeromgeving.</b> Voor beginners die rustig willen opbouwen of gevorderden die aan specifieke technieken werken.</li>
        </ul>
        <a class="btn btn-line" href="#" data-demo="pt">Personal training plannen</a>
      </article>
    </div>
  </div>
</section>

<section class="sec wrap" id="rooster">
  ${mark(glyph('knie'), 'fig.&nbsp;06&nbsp;· knie')}
  <div class="sec-body">
    <p class="kick">Rooster</p>
    <h2>Drie dagen per week.</h2>
    <table class="tbl tbl-rooster">
      <caption>Alle lessen worden gegeven door Omar Bouaali. Jeugd traint 60 minuten, volwassenen 90 minuten.</caption>
      <thead><tr><th scope="col">Dag</th><th scope="col">Jeugd <span>t/m 14 jaar</span></th><th scope="col">Volwassenen <span>15+</span></th></tr></thead>
      <tbody>
        <tr><th scope="row">Maandag</th><td>18:00 – 19:00</td><td>19:00 – 20:30</td></tr>
        <tr><th scope="row">Woensdag</th><td>18:00 – 19:00</td><td>19:00 – 20:30</td></tr>
        <tr><th scope="row">Zondag</th><td>11:00 – 12:00</td><td>12:00 – 13:30</td></tr>
      </tbody>
    </table>
    <p class="after-tbl">Personal training plan je buiten het rooster, op een moment dat jou past. ${WA('Plan je proefles via WhatsApp', 'txt-link')}</p>
  </div>
</section>

<section class="sec sec--minor wrap" id="tarieven">
  <div class="sec-mark">${node}</div>
  <div class="sec-body">
    <p class="kick">Tarieven</p>
    <h2>Helder, zonder inschrijfgeld.</h2>
    <table class="tbl tbl-prijs">
      <caption class="vh">Tarieven van OB Gym</caption>
      <thead class="vh"><tr><th scope="col">Pakket</th><th scope="col">Prijs</th></tr></thead>
      <tbody>
        <tr><th scope="row">Proefles<span class="sub">Kennismaking met Omar, geen verplichtingen, handschoenen aanwezig</span></th><td><span class="amt">Gratis</span><span class="per">eenmalig</span></td></tr>
        <tr><th scope="row">Jeugd (t/m 14 jaar)<span class="sub">Onbeperkt jeugdtrainingen</span></th><td><span class="amt">€35</span><span class="per">per maand</span></td></tr>
        <tr class="is-pick"><th scope="row">Volwassenen (15+) <span class="badge">Meest gekozen</span><span class="sub">Onbeperkt lessen</span></th><td><span class="amt">€45</span><span class="per">per maand</span></td></tr>
        <tr><th scope="row">Strippenkaart<span class="sub">1 jaar geldig, persoonlijk</span></th><td><span class="amt">€100</span><span class="per">voor 10 lessen</span></td></tr>
        <tr><th scope="row">Personal training<span class="sub">Eén op één met Omar</span></th><td><span class="amt amt--txt">Op aanvraag</span></td></tr>
      </tbody>
    </table>
    <p class="after-tbl">Geen inschrijfgeld. Voor jeugd kan het Jeugdfonds Sport &amp; Cultuur de contributie (deels) betalen.</p>
  </div>
</section>

<section class="sec sec--minor wrap" id="ervaringen">
  <div class="sec-mark">${node}</div>
  <div class="sec-body">
    <p class="kick">Ervaringen</p>
    <h2>Wat leden erover zeggen.</h2>
    <ul class="quotes">
        ${quotes}
    </ul>
  </div>
</section>

<section class="sec sec--minor wrap" id="sponsoren">
  <div class="sec-mark">${node}</div>
  <div class="sec-body">
    <p class="kick">Sponsoren</p>
    <h2 class="h-small">Samen bouwen aan een plek waar iedereen zich thuis voelt.</h2>
    <div class="cols cols--sp">
      <div>
        <p>OB Gym is een sportschool waar respect en groei centraal staan. We trainen jong en oud, van beginner tot gevorderd, en bouwen aan een plek waar iedereen zich thuis voelt.</p>
        <p>Interesse om sponsor te worden? Omar bespreekt de mogelijkheden graag in een vrijblijvend gesprek. ${WA('Stuur Omar een bericht', 'txt-link')}</p>
      </div>
      <ul class="sponsors"><li>JIDAI</li><li>HB Telecom</li><li>BNS Service en Onderhoud</li><li>AHAMI IT Consulting</li><li>Sander Blom</li></ul>
    </div>
  </div>
</section>

<section class="sec wrap" id="proefles">
  ${mark(glyph('jab', { cls: 'glyph--draft' }), 'fig.&nbsp;07&nbsp;· jouw eerste lijn')}
  <div class="sec-body">
    <p class="kick">Gratis proefles</p>
    <h2>Teken je eerste lijn.</h2>
    <div class="proef">
      <div>
        <p class="big">De eerste les is gratis en zonder verplichtingen. Je stuurt een bericht via WhatsApp en Omar plant de les met je in.</p>
        <h3 class="h-mini">Meenemen</h3>
        <ul class="ticks ticks--row"><li>sportkleding</li><li>een handdoek</li><li>een waterfles</li></ul>
        <p>Bokshandschoenen en andere materialen zijn in de gym aanwezig.</p>
        <div class="actions">
          ${WA()}
          <a class="btn btn-line" href="#" data-demo="aanmelden">Direct aanmelden als lid</a>
        </div>
      </div>
      <form class="form" data-demo-form novalidate>
        <p class="fig">Liever teruggebeld of geappt worden?</p>
        <label for="f-naam">Naam</label>
        <input id="f-naam" name="naam" type="text" autocomplete="name">
        <label for="f-tel">Telefoonnummer</label>
        <input id="f-tel" name="telefoon" type="tel" autocomplete="tel" inputmode="tel">
        <label for="f-wie">Voor wie is de proefles?</label>
        <select id="f-wie" name="voor"><option>Voor mezelf (15+)</option><option>Voor mijn kind (t/m 14 jaar)</option><option>Personal training</option></select>
        <button class="btn btn-line" type="submit">Verstuur aanvraag</button>
        <p class="form-note">Demonstratieformulier: er wordt niets verstuurd.</p>
      </form>
    </div>
  </div>
</section>

<section class="sec sec--end wrap" id="contact">
  <div class="sec-mark sec-mark--empty"></div>
  <div class="sec-body">
    <p class="kick">Contact</p>
    <h2 class="h-small">Je vindt ons in Nootdorp.</h2>
    <div class="contact">
      <div>
        <h3 class="h-mini">Locatie</h3>
        <p>Bewegingscentrum Ipse de Bruggen<br>Achterom 1, 2631 KE Nootdorp</p>
        <p class="dim">OB Gym traint in de sportzaal van het bewegingscentrum.</p>
        <a class="txt-link" href="#" data-demo="route">Routebeschrijving</a>
      </div>
      <div>
        <h3 class="h-mini">Bellen of appen</h3>
        <p>06 43966286</p>
        <p class="dim">Appen is het snelst.</p>
        <p class="links">${WA('WhatsApp', 'txt-link')} <a class="txt-link" href="#" data-demo="bellen">Bellen</a></p>
      </div>
      <div>
        <h3 class="h-mini">Volgen</h3>
        <p>@obgym.official</p>
        <p class="dim">E-mailen kan via de officiële website.</p>
        <a class="txt-link" href="#" data-demo="instagram">Instagram</a>
      </div>
    </div>
  </div>
</section>
</main>

<footer class="foot">
  <div class="wrap foot-in">
    <img src="../../assets/img/obgym-logo.png" alt="OB Gym" width="377" height="320" loading="lazy">
    <div class="foot-glyphs" aria-hidden="true">${ORDER.map(mini).join('')}</div>
    <p class="foot-txt">OB Gym · kickboksen in Nootdorp · Train Hard. Fight Easy.<br><span>Experimenteel ontwerp “The Art of Movement”. Dit is niet de officiële website van OB Gym.</span></p>
  </div>
</footer>
</body>
</html>
`;
fs.writeFileSync(OUT, html);
console.log('ok', html.length);
