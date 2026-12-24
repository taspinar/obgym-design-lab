# Anime-engine — naslag

Gedeelde basis voor de drie anime-ontwerpen: een animatie-engine
(`site/shared/anime/engine.js`), een effects-engine (`site/shared/anime/effects.js`)
en een ontwikkelomgeving (`site/anime-lab/`). Gewone ES-modules, geen
afhankelijkheden, geen build-stap, geen externe verzoeken.

## 1. Pijplijn

| Stap | Waar |
| --- | --- |
| Bronbestanden (spritesheets, stills) | `assets-src/anime/` |
| Normaliseren | `python3 tools/sprites/normalize.py` (Pillow, numpy, scipy) |
| Resultaat | `site/shared/anime/sprites/*.webp` + `manifest.json` |

De normaliser verwijdert achtergrond en framenummers, knipt de frames los, trekt de
schaal gelijk en lijnt de standvoet uit. De tekeningen zelf worden niet veranderd.
Het manifest wordt gegenereerd: niet met de hand bewerken.

### Manifestvelden (per animatie)

| Veld | Betekenis |
| --- | --- |
| `src`, `frames`, `w`, `h` | strip (horizontaal), aantal frames, celmaat in pixels |
| `ax`, `ay` | anker in de cel: de standvoet op de grondlijn |
| `kind` | `idle` \| `gesture` \| `strike` |
| `frameMs`, `loop` | standaard frametijd en of de animatie herhaalt |
| `impact` | (strike) index van het frame waarop de techniek raakt |
| `hold` | (optioneel) frames waarop het ledemaat gestrekt is |
| `dir` | richting in graden, 0 = naar rechts, negatief = omhoog |
| `reach` | `hand` \| `foot` |
| `hit` | `[x vanaf anker, y vanaf grond]` van vuist/voet op het impactframe (negatieve y = omhoog) |
| `view` | (optioneel) `side` als de sheet een zijaanzicht is |
| `gx`, `head` | (optioneel) uitlijncorrectie en hoofdpunt, zie hieronder |

Stills (`face`, `fullbody`, `highkick-still`, `turn-*`) hebben alleen `src`, `w`, `h`.

### Uitlijning tussen sheets

Binnen één sheet staat het anker altijd op dezelfde plek, dus een trap verspringt
niet. Tussen sheets verschilt het anker echter: `idle`, `jab`, `uppercut` en `welcome`
zijn verankerd op het midden van de stand, de trappen op de standvoet (± 70 px
verschil). De engine corrigeert dat bij het laden: per sheet meet ze in frame 0 het
midden van de voeten en lijnt alle sheets daarop uit (`sprites.align[naam]`,
optie `align: 'stance'`, standaard). Een sheet kan de waarde zelf opgeven met `gx`
in het manifest. `align: 'anchor'` schakelt de correctie uit. `pointFor()` en de
effecten rekenen de correctie mee.

### Een nieuwe spritesheet toevoegen

1. Zet het bronbestand in `assets-src/anime/`.
2. Voeg een regel toe aan `SHEETS` in `tools/sprites/normalize.py` (naam, `kind`,
   `frameMs`, voor technieken `impact`, `dir`, `reach`).
3. Draai de normaliser en controleer de animatie in het Anime Lab (ankerpunt,
   raakpunt, onion skin).

De engine en het lab lezen alles uit het manifest: er is geen codewijziging nodig.
Een onbekende animatienaam geeft een `console.warn` en een vervulde Promise.

## 2. Engine-API (`engine.js`)

```js
import { loadSprites, Actor, Director, prefersReducedMotion } from '../../shared/anime/engine.js';
```

- `loadSprites(baseUrl) → Promise<{ manifest, images, align, baseUrl, stillUrl(name) }>` —
  laadt en decodeert alle strips; gecachet per `baseUrl`. Stills worden niet
  vooraf geladen: gebruik `stillUrl('face')` in een `<img>`.
- `prefersReducedMotion() → boolean`, `onReducedMotionChange(fn) → afmelden`,
  `setReducedMotion(true|false|null)` (alleen voor test/lab).

### `new Actor(canvas, sprites, options)`

Het canvas krijgt zijn maat van de pagina (CSS). De actor regelt de backing store
(devicePixelRatio, max. 2) en past zich aan via ResizeObserver.

| Optie | Standaard | |
| --- | --- | --- |
| `scale` | `'fit'` | CSS-px per spritepixel, of `'fit'` (alle animaties passen) |
| `anchor` | `{ x: .42, y: .92 }` | podiumpunt als fractie van het canvas |
| `flip` | `false` | horizontaal spiegelen |
| `filter` | `'none'` | `'mono'` \| `'ink'` \| `'silhouette'` (met `color`); gecachet per animatie |
| `inkLevels`, `inkMid` | `[52, 150]`, `#8d8d8d` | drempels en middentoon van `ink` |
| `tint` | `null` | kleur of `{ color, amount }` |
| `trail` | `null` | `{ count, alpha, color\|null }`, alleen zichtbaar tijdens een strike |
| `breathing` | `true` | subtiele ademhaling op idle (`breathAmount` ≤ 0.015) |
| `timeScale` | `1` | ook als eigenschap `actor.timeScale` tijdens het draaien |
| `blendMs` | `80` | overvloeier tussen twee animaties; `0` = uit |
| `align` | `'stance'` | zie Uitlijning |
| `onion`, `debug` | uit | `debug: { anchor, hit, cell }` |

Methoden:

- `play(name, { speed, frameMs, holdMs, loop, from, to, blendMs }) → Promise<{ finished, interrupted }>`
- `sequence(steps, { blendMs }) → Promise<{ finished, interrupted }>` — stap:
  `'jab'` \| `{ anim, repeat, speed, frameMs, holdMs, pauseMs }` \| `{ pause: ms }`
- `setIdle(name)`, `stop()`, `pause()`, `resume()`, `destroy()`
- `pose(name, frame)` — één stilstaand frame
- `wait(ms) → Promise<boolean>` — wachten in engine-tijd
- `hitStop(ms)` — het huidige frame even vasthouden
- `set(options)` — opties wijzigen; `refresh()` — opnieuw tekenen
- `on(type, fn) → afmelden`, `off(type, fn)`, `addEvent(anim, frameIndex, naam)`
- `pointFor(anim, 'hit'|'anchor'|'head'|'center'|'support') → { x, y }` in CSS-px t.o.v. het canvas
- `dirFor(anim)` — richting, gecorrigeerd voor spiegeling
- `frameInfo()`, `current`, `playing`, `paused`, `scale`, `has(name)`

Events: `start` `{ anim, kind, idle }`, `frame` `{ anim, index }`,
`impact` `{ anim, index, point, dir, reach }`, `end` `{ anim, interrupted }`,
`sequenceend`, `resize`, en eigen events van `addEvent`.

Gedrag: frames lopen op verstreken tijd via `requestAnimationFrame`. De lus
pauzeert als het canvas buiten beeld is of het tabblad verborgen is, en stopt als
er niets te animeren valt. Een nieuwe `play()` of `sequence()` onderbreekt de
lopende; die Promise wordt vervuld met `interrupted: true`.

### `new Director(actor, options)`

Opties: `combos` (arrays of `{ name, steps }`), `idle` (`'idle'`),
`gestures` (`['welcome']`), `idleMs` (`[1400, 2800]`), `order` (`'cycle'` \| `'shuffle'`),
`gestureEvery` (`3`), `startDelayMs` (`600`).

- `start()`, `stop()`, `running`
- `playNow(comboOfNaam)` — **onderbreekt** wat er speelt en speelt direct; daarna
  gaat de lus verder. Werkt ook als de lus niet draait (reduced motion).
- Events: `combo` `{ name, names, steps }`, `comboend`, `gesture` `{ name }`.

## 3. Effects-API (`effects.js`)

```js
import { Effects, PRESET_CINEMATIC, PRESET_MANGA, PRESET_MINIMAL, PRESETS } from '../../shared/anime/effects.js';
const effects = new Effects(container, { actor, palette, intensity, shakeTarget, backZ, frontZ });
```

De container krijgt een canvaslaag achter (`z-index: 0`) en vóór (`z-index: 3`) het
personage en een DOM-laag voor typografie (`z-index: 4`). Geef het actor-canvas
zelf `position: absolute` (of `relative`) en `z-index: 1`. Coördinaten zijn CSS-px
t.o.v. de container; `effects.fromActor(actor.pointFor('jab', 'hit'))` rekent om.

Elk effect neemt één optie-object en geeft een handle terug: `{ done, stop(), active }`,
ook bruikbaar met `await`. Gemeenschappelijke opties: `x`, `y`, `intensity`,
`delay`, `duration`, `color` (CSS-kleur of paletsleutel), `angle` (graden), `layer`
(`'back'` \| `'front'`).

| Effect | Eigen opties |
| --- | --- |
| `speedLines` | `mode` `'radial'`\|`'parallel'`, `spread`, `count`, `width`, `inner`, `length`, `band`, `alpha` |
| `motionTrail` | `actor`, `count`, `alpha`; `duration: 0` = blijvend |
| `shockwave` | `radius`, `rings`, `width`, `squash`, `alpha` |
| `impactFlash` | `radius`, `alpha` (max. 0,6), `invert` |
| `dust` | `count`, `size`, `spread`, `alpha` |
| `particles` (blijvend) | `count`, `colors`, `size`, `speed`, `twinkle`, `alpha` |
| `aura` (blijvend of `duration`) | `actor`, `blur`, `rise`, `flicker`, `wisps`, `alpha` |
| `cameraShake` | `target`, `amplitude`, `bias`, `frequency` |
| `slowMotion` | `actor`, `scale`, `rampIn`, `rampOut` |
| `hitStop` | `actor`, `duration` |
| `lighting` | `mode` `'spot'`\|`'rim'`, `radius`, `alpha`, `width`, `drift`, `speed`, `flicker`, `blend`; `duration: 0` = blijvend |
| `mangaImpactFrame` | `radius`, `lines`, `freeze`, `inner` |
| `halftone` | `mode` `'burst'`\|`'fill'`, `radius`, `size`, `dot`, `gradientAngle`, `cover`, `alpha` |
| `parallax` (blijvend) | `layers` `[{ el, depth }]` of `[data-parallax="0.5"]`, `strength`, `scroll`, `pointer`, `ease` |
| `shapes` (blijvend) | `count`, `kinds`, `colors`, `size`, `speed`, `spin`, `lineWidth`, `fill`, `alpha` |
| `typeBurst` | `text` (of array), `size`, `stroke`, `strokeWidth`, `font`, `weight`, `drift`, `className` |

`Effects.halftoneCSS({ color, size, dot, angle: 0|45, opacity })` geeft een
`background-image`-waarde (SVG-data-URI, tegelt vanzelf).

Typografie is een DOM-element met klasse `anime-fx-type`: de pagina bepaalt het
lettertype. Er wordt geen Japans weblettertype meegeleverd; katakana gebruikt het
systeemlettertype.

Algemeen: `effects.intensity` (0–1,5), `effects.enabled`, `effects.setPalette({...})`,
`effects.clear()`, `effects.destroy()`, `effects.running`.
`cameraShake` en `parallax` gebruiken de CSS-eigenschap `translate`, zodat een
bestaande `transform` blijft werken; zet ze niet beide op hetzelfde element.

### Koppelen aan keyframes

```js
const off = effects.bind(actor, preset);
```

Een preset is gewone data:

```js
{
  palette: { primary, secondary, accent, light, dark, ink, paper },   // optioneel
  '*strike': { start: [ ... ], impact: [ { fx: 'shockwave', at: 'hit', color: 'primary' }, ... ] },
  highkick:  { impact: [ ... ], 'frame:6': [ { fx: 'dust', at: 'anchor', dx: 50 } ] },
}
```

- Sleutels: animatienaam, `'*strike'`, `'*gesture'`, `'*idle'`, `'*'`. Per event wint de
  meest specifieke sleutel; de lijsten worden niet samengevoegd.
- Events: `start`, `impact`, `end`, `frame:<index>`, of een eigen event.
- Regel: `fx`, `at` (`'hit'` standaard, `'anchor'`, `'head'`, `'center'`, `{ x, y }`),
  `dx`/`dy` in spritepixels, `angle: 'dir'` of graden, `angleOffset`, en verder de
  opties van het effect. Positie en hoek volgen schaal en spiegeling.
- Opnieuw binden vervangt de vorige koppeling; `bind(actor, null)` ontkoppelt.

Meegeleverd: `PRESET_CINEMATIC` (sterk, gekleurd; hit-stop, speed lines, shockwave,
licht, shake, slow motion op de high kick), `PRESET_MANGA` (zwart/wit/rood;
focuslijnen, halftone, impactframe, ドン / バシッ / シュッ) en `PRESET_MINIMAL`
(dunne ring en korte trail). Kopieer en overschrijf per ontwerp:
`{ ...PRESET_CINEMATIC, jab: { impact: [...] } }`.

## 4. Minder beweging

Onder `prefers-reduced-motion: reduce`:

- `Director.start()` doet niets; er blijft een stilstaande pose staan
  (`actor.pose('idle', 0)`). `actor.play()` en `director.playNow()` op verzoek van de
  bezoeker werken wel.
- De idle-lus en de ademhaling draaien niet; er loopt geen `requestAnimationFrame`.
- Geen shake, flits, slow motion, hit-stop, trail, aura, speed lines, shockwave,
  typografie of parallax. `particles`, `shapes`, `halftone` (vlak) en `lighting`
  (blijvend) tekenen één stilstaand beeld.

Fotosensitiviteit: flitsen (`impactFlash`, `mangaImpactFrame`) zijn begrensd tot één
per 400 ms, de gewone flits is een gloed met maximaal 60% dekking en de omgekeerde
flits beslaat een cirkel, nooit het hele vlak.

## 5. Bekende beperkingen

- Bronresolutie: een figuur is ongeveer 300 px hoog. Tot ± 2× blijft het netjes
  (hoge kwaliteit smoothing), groter wordt zacht. Gebruik voor close-ups de stills.
- `uppercut` is een zijaanzicht, de andere sheets zijn frontaal: het aanzicht
  wisselt als hij speelt.
- De idle-sheet beweegt nauwelijks; de ademhaling van de engine maakt hem levend.
- De eindpose van `middlekick` wijkt een paar pixels af van de beginpose; de
  overvloeier (`blendMs`) vangt dat op.
- De omgekeerde flits gebruikt `backdrop-filter`; zonder ondersteuning blijft
  alleen de rest van het effect zichtbaar.
- `ink` is een drempelfilter op de bestaande tekening: de korte broek krijgt wat
  korrel.

## 6. Animated Fight Blueprint (`blueprint.js`)

Gedeeld onderdeel voor de sectie `#blauwdruk` van de drie anime-ontwerpen. Het
bouwt voort op de genummerde aantekeningen uit The Fight Blueprint: een techniek
speelt af, stopt op de belangrijke momenten ("stappen") en toont daar genummerde
rondjes op het lichaam, met lijnen naar de uitleg. Er is ook een fotoweergave met de
drie bestaande aantekeningen bij de echte foto van Omar.

Bestanden: `site/shared/anime/blueprint.js`, `blueprint.css`, `blueprint-data.js`.
Voorbeeld met drie thema's: het Anime Lab (`site/anime-lab/`, onderaan).

### Insluiten

```html
<link rel="stylesheet" href="../../shared/anime/blueprint.css">

<section id="blauwdruk">
  <h2>…</h2>
  <div id="bp" class="mijn-thema">
    <noscript><!-- plak hier de uitvoer van renderStatic('jab') --></noscript>
  </div>
</section>

<script type="module">
  import { FightBlueprint } from '../../shared/anime/blueprint.js';
  const bp = new FightBlueprint(document.getElementById('bp'), {
    technique: 'jab',
    techniques: ['jab', 'teep', 'middlekick', 'highkick', 'uppercut'],
    modes: ['anime', 'photo'],
    headingLevel: 3,          // de staptitel wordt een <h3>
    // sprites,               // hergebruik het resultaat van loadSprites() als de pagina dat al heeft
    // filter: 'ink',         // manga
    // effects: { preset: PRESET_MINIMAL },
  });
  bp.on('step', ({ index, technique, frame }) => { /* bv. de lijn van de pagina laten meebewegen */ });
</script>
```

Het onderdeel vult het element volledig (bestaande inhoud, zoals de `<noscript>`,
wordt vervangen) en zet er de klasse `bp` op. Zonder optie `sprites` laadt het zelf
`./sprites/` naast de module; zonder `photoUrl` gebruikt het
`site/assets/img/omar-kleur.jpg`. Alle URL's zijn relatief aan de module.

### Opties

| Optie | Standaard | |
| --- | --- | --- |
| `sprites` | zelf laden | resultaat of Promise van `loadSprites()` |
| `technique` | `'jab'` | starttechniek |
| `techniques` | `[technique]` | bij meer dan één verschijnt de techniekkiezer |
| `data` | `TECHNIQUES` | eigen gegevens in dezelfde vorm |
| `mode`, `modes` | `'anime'`, `[mode]` | `modes: ['anime', 'photo']` toont de schakelaar Getekend / Foto |
| `photoUrl` | de foto uit `assets/img/` | |
| `headingLevel` | `3` | niveau van de staptitel (2–6) |
| `autoplay` | `true` | speelt één keer af zodra het podium voor 60% in beeld is; nooit bij minder beweging |
| `holdMs` | `2500` | leestijd per stap bij automatisch afspelen |
| `stepMode` | `false` | `true`: op elke stap wachten op "Volgende stap" (de bezoeker kan dit ook zelf aanzetten) |
| `slow`, `slowScale` | `false`, `0.35` | vertraagd afspelen via `actor.timeScale` |
| `filter`, `flip`, `actor` | `'none'`, `false`, `null` | doorgegeven aan de `Actor` |
| `effects` | `null` | `{ preset, instance?, intensity? }`; zonder `instance` maakt het onderdeel zelf een `Effects` op het podium (dynamische import van `effects.js`) |
| `caption` | "Getekende versie van trainer Omar Bouaali." | bijschrift in de getekende weergave; `false` = geen |
| `breakpoint` | `760` | breedte van het onderdeel (px) vanaf waar de uitleg naast het podium staat |

### Methoden, eigenschappen en events

- `play({ restart })`, `pause()`, `next()`, `prev()`, `goTo(stepIndex)`
- `setTechnique(name, { play })`, `setMode('anime' | 'photo')`, `setSlow(bool)`, `setStepMode(bool)`
- `set({ filter, flip, … })` — Actor-opties wijzigen; `refresh()` — lijnen opnieuw plaatsen; `destroy()`
- `on(type, fn) → afmelden`, `off(type, fn)`
- `ready` (Promise), `actor`, `effects`, `stage` (het podiumelement), `technique`, `mode`,
  `stepIndex`, `steps`, `status` (`'idle'` \| `'playing'` \| `'paused'`)
- `renderStatic(technique | 'photo', { headingLevel }) → string` (losse export): alle stappen
  en aantekeningen als HTML, voor `<noscript>`.
- Ook geëxporteerd: `TECHNIQUES`, `PHOTO`, `TECHNIQUE_ORDER`, `CHECK_LABEL`.

| Event | Detail |
| --- | --- |
| `step` | `{ index, step, technique, frame, mode }` — een stap staat stil met zijn aantekeningen |
| `play` | `{ technique, restart }` |
| `pause` | `{ technique }` |
| `end` | `{ technique }` — de laatste stap is bereikt |
| `technique` | `{ technique, data }` |
| `mode` | `{ mode }` |

Gedrag: "Speel af" speelt tot de volgende stap, toont de aantekeningen, wacht
`holdMs` en gaat door tot de laatste stap. "Volgende stap" laat de animatie doorlopen
tot de volgende stap en blijft daar staan; "Vorige stap" en `goTo()` springen direct.
Effecten vuren alleen bij gewoon afspelen op het raakmoment, nooit bij stappen.
Binnen het podium lopen de verbindingslijnen achter het personage langs; de korte
lijn van rondje naar lichaamsdeel ligt erbovenop. Onder de `breakpoint` staat de
uitleg onder het podium en is het cijfer zelf de koppeling.

### Thema: CSS-eigenschappen

Zet ze op het element of een voorouder. Er zijn geen globale stijlen; alle klassen
beginnen met `bp-`. Lettertypen worden geërfd van de pagina.

| Eigenschap | Standaard | |
| --- | --- | --- |
| `--bp-ink` | `#15171c` | tekstkleur (zet deze altijd op een donker thema) |
| `--bp-muted` | 68% van ink | bijschrift, omschrijving, label |
| `--bp-bg`, `--bp-pad` | `transparent`, `0` | achtergrond en binnenruimte van het onderdeel |
| `--bp-accent`, `--bp-accent-ink` | `#c8102e`, `#fff` | hoofdknop, actieve stap, uitgelichte aantekening |
| `--bp-focus` | accent | focusrand |
| `--bp-font`, `--bp-title-font`, `--bp-num-font`, `--bp-btn-font` | geërfd | |
| `--bp-title-size`, `--bp-title-transform`, `--bp-title-tracking` | `1.25rem`, `none`, `normal` | staptitel |
| `--bp-stage-bg`, `--bp-stage-border`, `--bp-stage-ratio`, `--bp-stage-max` | `transparent`, dunne lijn, `10 / 11`, `560px` | podium |
| `--bp-photo-max` | `400px` | breedte van de foto |
| `--bp-stage-col`, `--bp-gap` | `1.1fr`, `clamp(28px, 4vw, 56px)` | kolomverdeling naast elkaar |
| `--bp-radius` | `6px` | podium en knoppen |
| `--bp-rule` | 26% van ink | scheidingslijnen |
| `--bp-line`, `--bp-line-width`, `--bp-line-halo` | ink, `1.5px`, `transparent` | lijn van rondje naar lichaamsdeel; de halo houdt hem leesbaar op de tekening of de foto |
| `--bp-connector`, `--bp-connector-width`, `--bp-connector-opacity` | `--bp-line`, `1px`, `.5` | lijn van rondje naar uitleg |
| `--bp-marker-bg`, `--bp-marker-ink`, `--bp-marker-border`, `--bp-marker-size`, `--bp-marker-radius` | `#fff`, `#111`, marker-ink, `28px`, `50%` | de genummerde rondjes (`0` = vierkant) |
| `--bp-hot-bg` | 12% accent | achtergrond van de uitgelichte aantekening |
| `--bp-btn-bg`, `--bp-btn-ink`, `--bp-btn-border`, `--bp-btn-pressed-ink` | `transparent`, ink, rule, `--bp-stage-bg` | knoppen; `pressed-ink` is de tekstkleur op een ingedrukte knop |
| `--bp-btn-size`, `--bp-btn-transform`, `--bp-btn-tracking` | `.9375rem`, `none`, `normal` | |
| `--bp-check-ink` | muted | label "Nog te controleren door Omar" |

### Gegevens (`blueprint-data.js`)

```js
jab: {
  anim: 'jab', title: 'Jab', sub: 'directe stoot met de voorste hand', intro: '…',
  steps: [{ frame: 2, title: 'De stoot raakt', notes: [{ n: 1, at: [12, -272], m: [42, -300], text: '…', check: true }] }],
}
```

`at` (het lichaamsdeel) en `m` (het midden van het rondje) staan in spritepixels ten
opzichte van het manifest-anker van die animatie: x vanaf `ax`, y vanaf de grond,
negatief is omhoog. Dat is dezelfde conventie als `hit`; het onderdeel rekent om
met `actor.pointFor(anim, 'support')` en `actor.scale`, dus schaal, spiegeling en de
uitlijning tussen sheets kloppen vanzelf. Voor de foto zijn het fotopixels
(1066 × 1600), overgenomen uit The Fight Blueprint.

Een punt plaatsen of verplaatsen: bekijk het frame vergroot (Anime Lab, "Celomtrek"
en frame scrubben), lees de pixel af, trek `ax`/`ay` ervan af en controleer het
resultaat in het lab op 1440 en 390 px. Rondjes minstens ± 35 spritepixels uit
elkaar houden.

Regels voor de tekst: alleen beschrijven wat in dat frame getekend is, in gewone
taal voor een beginner, geen beloften over kracht, veiligheid of resultaat. Nieuwe
tekst krijgt `check: true`; het onderdeel toont dan het label "Nog te controleren
door Omar". De drie teksten bij de foto en de slotzin zijn bestaand en goedgekeurd.
Haal de vlag pas weg als Omar de tekst gezien heeft.

### Toegankelijkheid en minder beweging

- De uitleg is gewone HTML: één `<ol>` per stap (alleen de actieve is zichtbaar),
  met de staptitel als kop. Alleen die kop is `aria-live="polite"`. Canvas, lijnen
  en rondjes zijn `aria-hidden`; de foto heeft een `alt`.
- Alle bediening is een `<button>`; schakelaars hebben `aria-pressed`, de
  stappenbalk `aria-current="step"`. Aantekeningen zijn focusbaar: focus of hover
  licht het bijbehorende rondje en de lijn uit, en andersom.
- Onder `prefers-reduced-motion`: geen automatisch afspelen; het onderdeel start op
  de stap waarop de techniek raakt, als stilstaand beeld met aantekeningen. Stappen
  wisselt de pose direct en zonder lijnanimatie. "Speel af" werkt wel, omdat de
  bezoeker daar zelf om vraagt.
- De lijn- en rondjesanimaties duren samen hooguit 400 ms en lopen één keer; er
  zijn geen oneindige animaties.

### Bekende beperkingen

- De getekende handen dragen bandages, geen bokshandschoenen: de getekende uitleg
  zegt daarom "hand" en "vuist", de foto-uitleg "handschoen".
- Het raakframe van de high kick is van achteren getekend; de uitleg benoemt dat.
- Op een smal scherm is de figuur ongeveer 270 px hoog; de rondjes zijn 28 px.
- De verbindingslijnen zijn recht met één knik. Bij een lage aantekening (voet)
  wordt de lijn lang.
