// Bouwt site/concepts/evolution-of-a-fighter/index.html (statisch) en img/turf.svg.
import { writeFileSync } from 'node:fs';
const OUT = new URL('../../site/concepts/evolution-of-a-fighter/', import.meta.url).pathname;

/* ---------- het merk: turfstreepjes, per hoofdstuk één erbij, per stadium vaster van hand ---------- */
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const AMP = [3.4, 2.5, 1.7, 0.9, 0.4, 0];
const SW = [1.1, 1.7, 2.5, 3.5, 4.6, 5.8];
const f = n => +n.toFixed(1);
function strokes(n, stage) {
  const r = rng(stage * 97 + 11), a = AMP[stage - 1], j = () => (r() - 0.5) * 2 * a;
  const out = [];
  for (let i = 0; i < n; i++) {
    if (i === 4) { out.push(`M${f(2 + j())} ${f(41 + j())}Q${f(27 + j() * 2)} ${f(27 + j())} ${f(52 + j())} ${f(14 + j())}`); continue; }
    const x = i < 4 ? 9 + i * 12 : 68;
    out.push(`M${f(x + j())} ${f(6 + j() * .6)}Q${f(x + j() * 1.6)} ${f(28 + j())} ${f(x + j())} ${f(50 + j() * .6)}`);
  }
  return out;
}
function mark(n, stage, cls = 'mark', draw = true) {
  const w = n <= 4 ? 18 + (n - 1) * 12 : n === 5 ? 54 : 77;
  const p = strokes(n, stage).map((d, i) => `<path d="${d}"${draw && i === n - 1 ? ' class="new" pathLength="1"' : ''}/>`).join('');
  return `<svg class="${cls}" viewBox="0 0 ${w} 56" width="${w}" height="56" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="${SW[stage - 1]}" stroke-linecap="round">${p}</svg>`;
}

// Bundel van vijf, stadium 6, als masker voor de turfwand in hoofdstuk 6.
writeFileSync(OUT + 'img/turf.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 64" width="76" height="64" fill="none" stroke="#000" stroke-width="5.8" stroke-linecap="round"><g transform="translate(11 4)">${strokes(5, 6).map(d => `<path d="${d}"/>`).join('')}</g></svg>\n`);

// Omars lijn: links dun en zoekend, rechts breed en recht. Geen punten ertussen.
function road() {
  const r = rng(4242), top = [], bot = [], N = 60;
  for (let i = 0; i <= N; i++) {
    const t = i / N, x = 4 + t * 992;
    const wob = (1 - t) ** 1.6 * (Math.sin(t * 38) * 5 + (r() - .5) * 5);
    const half = 0.5 + t ** 1.5 * 8;
    top.push(`${f(x)} ${f(24 + wob - half)}`); bot.push(`${f(x)} ${f(24 + wob + half)}`);
  }
  return `<svg class="road-svg" viewBox="0 0 1000 48" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M${top.join('L')}L${bot.reverse().join('L')}Z" fill="currentColor"/></svg>`;
}

const CH = [
  ['top', 'De eerste stap'], ['basis', 'De basis'], ['techniek', 'Techniek'],
  ['discipline', 'Discipline'], ['zelfvertrouwen', 'Zelfvertrouwen'], ['doel', 'Jouw doel'],
];
const W = [100, 240, 400, 580, 740, 900];
const SUB = [
  [['#top', 'Begin'], ['#over', 'Over OB Gym'], ['#waar-sta-jij', 'Waar sta jij?']],
  [['#filosofie', 'Filosofie'], ['#aanbod', 'Aanbod'], ['#jeugd', 'Jeugd'], ['#volwassenen', 'Volwassenen'], ['#personal-training', 'Personal training']],
  [['#omar', 'Omar Bouaali']],
  [['#rooster', 'Rooster'], ['#tarieven', 'Tarieven']],
  [['#ervaringen', 'Ervaringen']],
  [['#proefles', 'Proefles'], ['#contact', 'Contact'], ['#sponsoren', 'Sponsoren']],
];
const WA = (label = 'Gratis proefles via WhatsApp', cls = 'btn', extra = '') => `<a class="${cls}" href="#" data-demo="whatsapp"${extra}>${label}</a>`;

const head = (i, intro) => `
      <header class="ch-head">
        <p class="ch-no"><span>Hoofdstuk ${i + 1}</span> <span class="of">van 6</span></p>
        ${mark(i + 1, i + 1, 'mark ch-mark')}
        <h2 class="ch-title" id="${CH[i][0]}">${CH[i][1].replace('Zelfvertrouwen', 'Zelf&shy;vertrouwen')}</h2>
        <p class="ch-intro">${intro}</p>
      </header>`;

const rail = `
  <nav class="rail" aria-label="De zes hoofdstukken">
    <p class="rail-t">De weg</p>
    <ol class="rail-list">
      <li class="rail-line" aria-hidden="true"><i></i></li>
${CH.map((c, i) => `      <li><a href="#${c[0]}" data-ch="${i + 1}"><span class="rail-n">${i + 1}</span><span class="rail-name" style="--rw:${Math.max(W[i], 200)}">${c[1]}</span>${mark(i + 1, i + 1, 'mark rail-mark', false)}</a><span class="you-tag" hidden>jij</span></li>`).join('\n')}
    </ol>
    <p class="rail-foot">Deze pagina groeit met je mee: de letter wordt per hoofdstuk zwaarder, de streepjes tellen op.</p>
  </nav>`;

const menu = `
  <nav class="menu" id="menu" aria-label="Menu">
    <ol>
${CH.map((c, i) => `      <li><a class="menu-ch" href="#${c[0]}" data-ch="${i + 1}"><span class="rail-n">${i + 1}</span><span style="font-weight:${Math.max(W[i], 200)}">${c[1]}</span><span class="you-tag" hidden>jij</span></a>
        <ul>${SUB[i].slice(i === 0 ? 1 : 0).map(s => `<li><a href="${s[0]}">${s[1]}</a></li>`).join('')}</ul></li>`).join('\n')}
    </ol>
    ${WA('Gratis proefles via WhatsApp', 'btn btn-wide')}
  </nav>`;

const you = [
  { id: 'nooit', label: 'Ik heb nog nooit gebokst', stage: 1, t: 'Dan begin je hier.',
    step: 'Een gratis proefles, zonder verplichtingen. Bokshandschoenen en andere materialen zijn in de gym aanwezig. Je neemt alleen sportkleding, een handdoek en een waterfles mee.',
    les: 'Volwassenen 15+ · 90 minuten · maandag en woensdag 19:00 – 20:30, zondag 12:00 – 13:30. Beginners zonder ervaring zijn welkom; je traint op je eigen niveau.',
    cta: 'Plan je eerste les via WhatsApp' },
  { id: 'net', label: 'Ik ben net begonnen', stage: 2, t: 'Dan bouw je aan de basis.',
    step: 'Kom een keer meetrainen en maak kennis met Omar. Je eerste les bij OB Gym is gratis en zonder verplichtingen.',
    les: 'Volwassenen 15+ · 90 minuten · maandag en woensdag 19:00 – 20:30, zondag 12:00 – 13:30. Volwassenen trainen samen, ieder op eigen niveau.',
    cta: 'Plan een proefles via WhatsApp' },
  { id: 'tijd', label: 'Ik train al een tijd', stage: 4, t: 'Dan werk je aan je techniek.',
    step: 'Train een les mee, gratis en zonder verplichtingen. Beginner of gevorderd: je traint altijd op je eigen niveau.',
    les: 'Volwassenen 15+ · 90 minuten · maandag en woensdag 19:00 – 20:30, zondag 12:00 – 13:30. Wil je aan specifieke technieken werken? Dat kan één op één met Omar: personal training, prijs op aanvraag.',
    cta: 'Train een les mee via WhatsApp' },
  { id: 'kind', label: 'Voor mijn kind', stage: 1, t: 'Dan begint je kind hier.',
    step: 'Een gratis proefles, zonder verplichtingen. Handschoenen zijn in de gym aanwezig. Jeugd traint apart van de volwassenen, in een veilige trainingsomgeving met professionele begeleiding.',
    les: 'Jeugd t/m 14 jaar · 60 minuten · maandag en woensdag 18:00 – 19:00, zondag 11:00 – 12:00. OB Gym is aangesloten bij het Jeugdfonds Sport & Cultuur.',
    cta: 'Proefles voor je kind via WhatsApp' },
];

const quotes = [
  ['Kamali Abali', 'Sinds ik hier train, merk ik echt verschil — niet alleen fysiek, maar ook mentaal. De trainer neemt de tijd voor je en zorgt ervoor dat je techniek én conditie vooruitgaan.'],
  ['Taoufik El Bojaddaini', 'Wat deze plek bijzonder maakt, is dat iedereen zich hier welkom voelt, ongeacht leeftijd of niveau. Mijn kinderen van 5 en 11 trainen hier en leren discipline, doorzettingsvermogen en respect voor anderen.'],
  ['Joesefien S.', 'Een perfecte mix van een training waar je veel leert en tot het gaatje gaat. Kortom, je gaat voldaan naar huis!'],
  ['Sander Blom', 'Wat hem onderscheidt, is de persoonlijke aandacht en de toewijding waarmee hij zijn sporters begeleidt. Hij focust sterk op techniek.'],
  ['Boaz', 'Voor elk niveau een uitdaging, zowel op techniek als doorzettingsvermogen. De lessen van Omar zijn motiverend en inspirerend.'],
  ['Ahmet Taspinar', 'Wat je tegenwoordig weinig meer ziet: echt persoonlijke aandacht. Omar staat stil bij hoe je je techniek uitvoert en corrigeert waar nodig.'],
];

const week = () => {
  const days = ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'], on = [0, 2, 6];
  let h = `<div class="weeks" aria-hidden="true"><div class="weeks-row weeks-days">${days.map((d, i) => `<span class="${on.includes(i) ? 'on' : ''}">${d}</span>`).join('')}</div>`;
  for (let w = 0; w < 5; w++) h += `<div class="weeks-row" style="--r:${w}">${days.map((d, i) => on.includes(i) ? '<span class="on"><i></i></span>' : '<span></span>').join('')}</div>`;
  return h + '</div>';
};

const html = `<!doctype html>
<html lang="nl" data-stage="1">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>OB Gym — The Evolution of a Fighter (experimenteel ontwerp)</title>
<meta name="description" content="Experimenteel ontwerp voor OB Gym, kickboksschool in Nootdorp. Iedereen begint ergens: een pagina in zes hoofdstukken die met je meegroeit, van je eerste stap tot je eigen doel.">
<link rel="icon" href="../../favicon.svg" type="image/svg+xml">
<link rel="preload" href="./fonts/archivo-latin-standard-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="./style.css">
<script>document.documentElement.classList.add('js');</script>
<script src="../../shared/lab.js" defer></script>
<script src="./script.js" defer></script>
</head>
<body>
<a class="skip" href="#inhoud">Naar de inhoud</a>

<header class="bar">
  <div class="bar-in">
    <a class="brand" href="#top" aria-label="OB Gym, naar het begin"><span class="brand-n">OB Gym</span><span class="brand-s">Kickboksen · Nootdorp</span></a>
    <nav class="bar-nav" aria-label="Snel naar">
      <a href="#aanbod">Aanbod</a><a href="#rooster">Rooster</a><a href="#tarieven">Tarieven</a><a href="#proefles">Proefles</a><a href="#contact">Contact</a>
    </nav>
    <a class="btn btn-s" href="#" data-demo="whatsapp">Gratis proefles<span class="long"> via WhatsApp</span></a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu"><span class="menu-ico" aria-hidden="true"><i></i><i></i></span><span class="menu-txt">Menu</span></button>
  </div>
  <div class="prog" aria-hidden="true">
    <span class="prog-label"><b>1</b>/6 · <span>De eerste stap</span></span>
    <span class="prog-track"><span class="prog-segs"><i class="prog-fill"></i></span><i class="prog-you"></i></span>
  </div>
${menu}
</header>

<div class="shell">
${rail}

<main id="inhoud">

  <!-- 1 · De eerste stap -->
  <section class="ch ch1" data-stage="1" aria-labelledby="h-top">
    <div class="hero" id="top">
      <div class="hero-txt">
        <p class="ch-no"><span>Hoofdstuk 1</span> <span class="of">van 6</span> · De eerste stap</p>
        <h1 class="ch-title hero-h" id="h-top">Iedereen begint ergens.</h1>
        <p class="hero-sub">Niemand begint als kickbokser. Je wordt het door te blijven komen.</p>
        <p class="hero-lede">Eén trainer, één hechte groep, echte techniek. Bij OB Gym in Nootdorp traint iedereen op eigen niveau, van jeugd t/m 14 tot volwassenen. Je eerste les is gratis.</p>
        <p class="hero-cta">${WA()} <a class="lnk" href="#rooster">Bekijk het rooster</a></p>
      </div>
      <figure class="first">
        ${mark(1, 1, 'mark first-mark')}
        <figcaption>Eén streep is één training.<br>Dit is de eerste.</figcaption>
      </figure>
      <p class="motto"><span class="motto-q">Train Hard. Fight Easy.</span><span class="motto-by">het motto van Omar Bouaali</span></p>
    </div>

    <div class="six-wrap">
      <p class="six-t">Zes hoofdstukken. De pagina groeit met je mee.</p>
      <ol class="six">
${CH.map((c, i) => `        <li><a href="#${c[0]}">${mark(i + 1, i + 1, 'mark six-mark', false)}<span class="six-n">${i + 1}</span><span class="six-name" style="font-weight:${W[i]};font-stretch:${76 + i * 4.8}%">${c[1]}</span></a></li>`).join('\n')}
      </ol>
    </div>

    <div class="over" id="over">
      <h2 class="h-sec">Een plek waar je jezelf ontwikkelt</h2>
      <div class="over-txt">
        <p>OB Gym is geen agressieve vechtsportschool. Het is een plek waar je jezelf ontwikkelt, ongeacht leeftijd, achtergrond of niveau. Professioneel én familiair.</p>
        <p>Alle lessen worden gegeven door Omar Bouaali. Jeugd t/m 14 jaar traint apart van de volwassenen; beginners zonder ervaring zijn welkom.</p>
      </div>
      <ul class="values" aria-label="Waar OB Gym voor staat">
        <li>respect</li><li>discipline</li><li>doorzettingsvermogen</li><li>persoonlijke groei</li><li>technische ontwikkeling</li><li>verbondenheid</li><li>persoonlijke aandacht</li>
      </ul>
    </div>

    <div class="you" id="waar-sta-jij" data-choice="nooit">
      <h2 class="h-sec" id="you-h">Waar sta jij?</h2>
      <p class="you-lede">Kies waar je nu staat. Je ziet wat jouw volgende stap is, en de pagina onthoudt het voor je proefles.</p>
      <div class="you-seg" role="radiogroup" aria-labelledby="you-h">
${you.map((y, i) => `        <label class="you-opt"><input type="radio" name="you" value="${y.id}"${i === 0 ? ' checked' : ''}><span>${y.label}</span></label>`).join('\n')}
      </div>
      <div class="you-panels">
${you.map(y => `        <article class="you-p" data-for="${y.id}" data-stage="${y.stage}">
          <div class="you-stage">
            ${mark(y.stage, y.stage, 'mark you-mark')}
            <p>${y.id === 'kind' ? 'Je kind staat' : 'Je staat'} bij hoofdstuk ${y.stage}<br><b>${CH[y.stage - 1][1]}</b></p>
          </div>
          <div class="you-body">
            <h3 class="you-t">${y.t}</h3>
            <dl>
              <dt>${y.id === 'kind' ? 'De volgende stap' : 'Jouw volgende stap'}</dt><dd>${y.step}</dd>
              <dt>De les die past</dt><dd>${y.les}</dd>
            </dl>
            <p class="you-cta">${WA(y.cta)} <a class="lnk" href="#proefles">Naar de proefles</a></p>
          </div>
        </article>`).join('\n')}
      </div>
      <p class="sr" aria-live="polite" id="you-live"></p>
    </div>
  </section>

  <!-- 2 · De basis -->
  <section class="ch ch2" data-stage="2" aria-labelledby="basis">${head(1, 'Eerst de basis: hoe we met elkaar trainen, en waar je mee begint.')}

    <div class="filo" id="filosofie">
      <h3 class="h-sec">Hoe we trainen</h3>
      <blockquote class="filo-q"><p>Bij OB Gym trainen we als familie, met respect, discipline en groei.</p></blockquote>
      <div class="filo-cols">
        <p>Omar gelooft dat iedereen, ongeacht niveau of achtergrond, de kracht van vechtsporten kan ervaren.</p>
        <p>Zijn missie? Mensen helpen hun grenzen te verleggen en hun doelen te bereiken in een positieve, inspirerende omgeving.</p>
        <p class="filo-rule">De huisregels beginnen zo: <q>Welkom bij OB Gym. Wij staan voor respect, discipline, veiligheid en ontwikkeling.</q></p>
      </div>
    </div>

    <div class="aanbod" id="aanbod">
      <h3 class="h-sec">Waar je mee begint</h3>
      <div class="offers">
        <article class="offer" id="jeugd">
          <header><h4>Jeugd t/m 14 jaar</h4><p class="dur">60 minuten</p></header>
          <div>
            <p>Jeugd traint apart van de volwassenen. Kinderen leren discipline, doorzettingsvermogen en respect voor anderen, in een veilige trainingsomgeving met professionele begeleiding.</p>
            <div class="jf">
              <img src="../../assets/img/jeugdfonds-logo.svg" alt="Logo Jeugdfonds Sport &amp; Cultuur" width="60" height="64" loading="lazy">
              <p>OB Gym is aangesloten bij het Jeugdfonds Sport &amp; Cultuur. Via het fonds kan de contributie van je kind (deels) betaald worden. Vraag Omar er gerust naar; hij denkt graag mee.</p>
            </div>
          </div>
        </article>
        <article class="offer" id="volwassenen">
          <header><h4>Volwassenen 15+</h4><p class="dur">90 minuten</p></header>
          <div>
            <p>Volwassenen trainen samen, ieder op eigen niveau. Beginners zonder ervaring zijn welkom.</p>
            <p>Kickboksen is méér dan alleen een vechtsport. Het is een complete full-body workout waarbij kracht, conditie, snelheid en coördinatie samenkomen.</p>
            <p>Kickboksen is er voor iedereen. Jong of oud, beginner of gevorderd — je traint altijd op je eigen niveau.</p>
          </div>
        </article>
        <article class="offer" id="personal-training">
          <header><h4>Personal training</h4><p class="dur">Op aanvraag</p></header>
          <div>
            <p>Eén op één met Omar, op een moment dat jou past.</p>
            <ul class="pt">
              <li><b>100% op jou afgestemd</b> — elke oefening en techniek afgestemd op jouw niveau en doelen.</li>
              <li><b>Flexibel inplannen</b> — geen vaste lestijden.</li>
              <li><b>Snellere vooruitgang</b> — directe feedback en gerichte correcties.</li>
              <li><b>Veilige leeromgeving</b> — voor beginners die rustig willen opbouwen of gevorderden die aan specifieke technieken werken.</li>
            </ul>
            <p><a class="btn btn-ghost" href="#" data-demo="pt">Personal training plannen</a></p>
          </div>
        </article>
      </div>
    </div>
  </section>

  <!-- 3 · Techniek -->
  <section class="ch ch3" data-stage="3" aria-labelledby="techniek">${head(2, 'Techniek leer je niet alleen. Iemand kijkt mee, corrigeert, en doet het voor.')}

    <div class="omar" id="omar">
      <figure class="chrono-fig">
        <div class="chrono">
          <img src="../../assets/img/omar-kleur.jpg" alt="" width="1066" height="1600" loading="lazy" style="--i:4">
          <img src="../../assets/img/omar-kleur.jpg" alt="" width="1066" height="1600" loading="lazy" style="--i:3">
          <img src="../../assets/img/omar-kleur.jpg" alt="" width="1066" height="1600" loading="lazy" style="--i:2">
          <img src="../../assets/img/omar-kleur.jpg" alt="" width="1066" height="1600" loading="lazy" style="--i:1">
          <img src="../../assets/img/omar-kleur.jpg" alt="Omar Bouaali tijdens een training bij OB Gym" width="1066" height="1600" loading="lazy" style="--i:0">
        </div>
        <figcaption>Eén foto van Omar, vijf keer over elkaar gelegd. Een beeldbewerking, geen reeks van verschillende momenten.</figcaption>
      </figure>

      <div class="omar-txt">
        <h3 class="h-sec">Omar Bouaali</h3>
        <p class="omar-lead">Omar Bouaali, de man achter OB Gym, is een gepassioneerde vechtsporter met meer dan 15 jaar ervaring in kickboksen.</p>
        <p>Zijn reis begon op jonge leeftijd, gedreven door discipline, doorzettingsvermogen en een onuitputtelijke passie voor de sport. Omar heeft zich ontwikkeld tot een ervaren trainer die bekend staat om zijn unieke trainingsmethoden en persoonlijke benadering.</p>
        <p>Bij OB Gym trainen we als familie, met respect, discipline en groei. Omar gelooft dat iedereen, ongeacht niveau of achtergrond, de kracht van vechtsporten kan ervaren. Zijn missie? Mensen helpen hun grenzen te verleggen en hun doelen te bereiken in een positieve, inspirerende omgeving.</p>
      </div>

      <figure class="road">
        ${road()}
        <figcaption>
          <span class="road-a">begon op jonge leeftijd</span>
          <span class="road-b"><b>15+ jaar ervaring</b>meer dan 15 jaar ervaring in kickboksen</span>
        </figcaption>
      </figure>
    </div>
  </section>

  <!-- 4 · Discipline -->
  <section class="ch ch4" data-stage="4" aria-labelledby="discipline">${head(3, 'Discipline is niet streng zijn. Het is er zijn: drie vaste dagen, elke week opnieuw.')}

    <div class="rooster" id="rooster">
      <div class="rooster-main">
        <h3 class="h-sec">Rooster</h3>
        <table class="tbl tbl-rooster">
          <caption class="sr">Lesrooster OB Gym</caption>
          <thead><tr><th scope="col">Dag</th><th scope="col">Jeugd <small>t/m 14 jaar · 60 min</small></th><th scope="col">Volwassenen <small>15+ · 90 min</small></th></tr></thead>
          <tbody>
            <tr><th scope="row">Maandag</th><td>18:00 – 19:00</td><td>19:00 – 20:30</td></tr>
            <tr><th scope="row">Woensdag</th><td>18:00 – 19:00</td><td>19:00 – 20:30</td></tr>
            <tr><th scope="row">Zondag</th><td>11:00 – 12:00</td><td>12:00 – 13:30</td></tr>
          </tbody>
        </table>
        <p class="note">Alle lessen worden gegeven door Omar Bouaali.</p>
      </div>
      <figure class="weeks-fig">
        ${week()}
        <figcaption>Maandag, woensdag, zondag. Week na week.</figcaption>
      </figure>
    </div>

    <div class="tarieven" id="tarieven">
      <h3 class="h-sec">Tarieven</h3>
      <table class="tbl tbl-prijs">
        <caption class="sr">Tarieven OB Gym</caption>
        <thead class="sr"><tr><th scope="col">Pakket</th><th scope="col">Prijs</th><th scope="col">Toelichting</th></tr></thead>
        <tbody>
          <tr><th scope="row">Proefles</th><td class="pr">Gratis <small>eenmalig</small></td><td>Kennismaking met Omar, geen verplichtingen, handschoenen aanwezig</td></tr>
          <tr><th scope="row">Jeugd <small>t/m 14 jaar</small></th><td class="pr">€35 <small>per maand</small></td><td>Onbeperkt jeugdtrainingen</td></tr>
          <tr class="top"><th scope="row">Volwassenen <small>15+</small> <span class="badge">Meest gekozen</span></th><td class="pr">€45 <small>per maand</small></td><td>Onbeperkt lessen</td></tr>
          <tr><th scope="row">Strippenkaart</th><td class="pr">€100 <small>voor 10 lessen</small></td><td>1 jaar geldig, persoonlijk</td></tr>
          <tr><th scope="row">Personal training</th><td class="pr">Op aanvraag</td><td>Eén op één met Omar</td></tr>
        </tbody>
      </table>
      <p class="note">Geen inschrijfgeld. ${WA('Gratis proefles via WhatsApp', 'lnk')}</p>
    </div>
  </section>

  <!-- 5 · Zelfvertrouwen -->
  <section class="ch ch5" data-stage="5" aria-labelledby="zelfvertrouwen">${head(4, 'Je leert focussen, doorzetten en grenzen verleggen. Veel sporters merken al snel dat hun zelfvertrouwen groeit, stress afneemt en ze zich energieker voelen in het dagelijks leven.')}

    <div class="erv" id="ervaringen">
      <h3 class="h-sec">Stemmen onderweg</h3>
      <div class="voices">
${quotes.map(([n, q], i) => `        <figure class="voice${i === 0 ? ' voice-lead' : ''}"><blockquote><p>${q}</p></blockquote><figcaption>${n}</figcaption></figure>`).join('\n')}
      </div>
    </div>
  </section>

  <!-- 6 · Jouw doel -->
  <section class="ch ch6" data-stage="6" aria-labelledby="doel">${head(5, 'Wat jouw doel ook is: het begint met één training. Deze pagina eindigt waar jouw eerste hoofdstuk begint.')}

    <div class="wall" aria-hidden="true"><span class="wall-many"></span><span class="wall-one">${mark(1, 6, 'mark wall-mark', false)}<em>jouw eerste</em></span></div>

    <div class="proef" id="proefles">
      <h3 class="h-big">Jouw eerste stap is gratis</h3>
      <div class="proef-main">
        <p class="proef-lede">De eerste les is gratis en zonder verplichtingen. Proefles plannen gaat via WhatsApp; Omar plant hem met je in.</p>
        <p class="you-note" data-you-note hidden></p>
        <p class="proef-cta">${WA('Gratis proefles via WhatsApp', 'btn btn-xl', ' data-you-cta')}</p>
        <p class="proef-alt">Al zeker van je zaak? <a class="lnk" href="#" data-demo="aanmelden">Online aanmelden als lid</a></p>
        <div class="bring">
          <h4>Meenemen</h4>
          <ul><li>sportkleding</li><li>een handdoek</li><li>een waterfles</li></ul>
          <p>Bokshandschoenen en andere materialen zijn in de gym aanwezig.</p>
        </div>
      </div>

      <figure class="omar-bw">
        <img src="../../assets/img/omar-bw.jpg" alt="Omar Bouaali, trainer en eigenaar van OB Gym" width="1066" height="1600" loading="lazy">
        <figcaption>Omar Bouaali geeft alle lessen zelf.</figcaption>
      </figure>

      <form class="form" data-demo-form>
        <h4>Of laat een bericht achter</h4>
        <p class="form-row"><label for="f-naam">Naam</label><input id="f-naam" name="naam" type="text" autocomplete="name" required></p>
        <p class="form-row"><label for="f-wie">Voor wie?</label>
          <select id="f-wie" name="wie">
            <option value="volwassenen">Volwassenen 15+ (90 minuten)</option>
            <option value="jeugd">Jeugd t/m 14 jaar (60 minuten)</option>
            <option value="pt">Personal training</option>
          </select></p>
        <p class="form-row"><label for="f-dag">Voorkeursdag</label>
          <select id="f-dag" name="dag"><option>Maandag</option><option>Woensdag</option><option>Zondag</option></select></p>
        <p class="form-row"><label for="f-msg">Bericht <span>(optioneel)</span></label><textarea id="f-msg" name="bericht" rows="3"></textarea></p>
        <button class="btn" type="submit">Verstuur bericht</button>
        <p class="form-note">Demonstratie: er wordt niets verstuurd of opgeslagen.</p>
      </form>
    </div>

    <div class="contact" id="contact">
      <h3 class="h-sec">Contact</h3>
      <div class="contact-grid">
        <div>
          <h4>Locatie</h4>
          <p>Bewegingscentrum Ipse de Bruggen<br>Achterom 1, 2631 KE Nootdorp</p>
          <p class="small">OB Gym traint in de sportzaal van het bewegingscentrum.</p>
          <p><a class="lnk" href="#" data-demo="route">Routebeschrijving</a></p>
        </div>
        <div>
          <h4>Bellen of appen</h4>
          <p class="tel">06 43966286</p>
          <p class="small">Appen is het snelst.</p>
          <p class="links"><a class="lnk" href="#" data-demo="whatsapp">Stuur een WhatsApp</a> <a class="lnk" href="#" data-demo="bellen">Bel OB Gym</a></p>
        </div>
        <div>
          <h4>Instagram</h4>
          <p><a class="lnk" href="#" data-demo="instagram">@obgym.official</a></p>
          <h4 class="mt">E-mail</h4>
          <p class="small">Via de officiële website.</p>
        </div>
      </div>
    </div>

    <div class="spons" id="sponsoren">
      <h3 class="h-sec">Sponsoren</h3>
      <p class="spons-p">OB Gym is een sportschool waar respect en groei centraal staan. We trainen jong en oud, van beginner tot gevorderd, en bouwen aan een plek waar iedereen zich thuis voelt.</p>
      <ul class="spons-l"><li>JIDAI</li><li>HB Telecom</li><li>BNS Service en Onderhoud</li><li>AHAMI IT Consulting</li><li>Sander Blom</li></ul>
      <p class="small">Interesse om sponsor te worden? Omar bespreekt de mogelijkheden graag in een vrijblijvend gesprek. <a class="lnk" href="#" data-demo="whatsapp">Neem contact op via WhatsApp</a></p>
    </div>

  </section>
</main>
    <footer class="foot" data-stage="6">
      <img class="foot-logo" src="../../assets/img/obgym-logo.png" alt="OB Gym" width="94" height="80" loading="lazy">
      <p class="foot-motto">Train Hard. Fight Easy.</p>
      <p class="foot-a">OB Gym · kickboksschool in Nootdorp<br>Achterom 1, 2631 KE Nootdorp</p>
      <p class="foot-n"><a href="#top">Terug naar de eerste stap</a></p>
      <p class="foot-x">Experimenteel ontwerp uit het OB Gym Design Lab. Dit is niet de officiële website van OB Gym.</p>
    </footer>
</div>
</body>
</html>
`;
writeFileSync(OUT + 'index.html', html);
console.log('index.html', html.length);
