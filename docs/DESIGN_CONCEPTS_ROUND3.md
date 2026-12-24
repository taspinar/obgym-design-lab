# Ronde 3 — Anime Design Expansion

Drie versies waarin een getekende Omar Bouaali echt beweegt. Ze staan in dezelfde
repository en gallery als de eerste dertien, als vierde groep.

| Nr. | Naam | Map | In één zin |
|---|---|---|---|
| 14 | Cinematic Anime | `site/concepts/cinematic-anime/` | Een filmtitel die een website wordt: donker, belicht, met een lichtbaan door alle scènes. |
| 15 | Manga | `site/concepts/manga/` | Je eerste les als hoofdstuk van een manga, met een intro van zes seconden. |
| 16 | Minimalistisch Anime | `site/concepts/minimal-anime/` | Eén lijn brengt je van de eerste kennismaking naar je eerste les. |

Daarnaast:

- `site/anime-lab/` — testomgeving voor losse sprites, animaties, combinaties, effecten en de Fight Blueprint.
- `site/concepts/manga/intro/` — de Manga Cinematic Intro, los af te spelen.
- `site/shared/anime/` — gedeelde animatie-engine, effecten-engine, Fight Blueprint en de genormaliseerde sprites. Naslag: `docs/ANIME_ENGINE.md`.

## Wat gedeeld is

- **Sprites.** De aangeleverde bladen staan onbewerkt in `assets-src/anime/`. `tools/sprites/normalize.py` knipt ze los, haalt de achtergrond en de framenummers weg, trekt de schaal gelijk en zet de voeten op één grondlijn. De tekeningen zelf zijn niet veranderd.
- **Animatie-engine** (`engine.js`): losse technieken, combinaties, idle, gebaren, instelbare frametijd, gebeurtenissen per frame, overgangen, pauzes en herhalingen. Een nieuw spriteblad vraagt alleen een regel in de normalisatie.
- **Effecten-engine** (`effects.js`): vijftien effecten, gekoppeld aan het frame waarop een techniek raakt, met drie voorinstellingen (cinematic, manga, minimal).
- **Animated Fight Blueprint** (`blueprint.js`): speelt een techniek af, zet hem stil op de belangrijke momenten en toont genummerde punten met verbindingslijnen naar de uitleg. Opnieuw, stap voor stap en vertraagd afspelen kan. Heeft ook een fotomodus met de drie bestaande aantekeningen uit The Fight Blueprint.

## Hergebruik uit de eerste dertien ontwerpen

De opdrachtgever noemde elementen uit zes bestaande ontwerpen. Per variant is bewust gekozen; niet alles zit overal in.

### 14 Cinematic Anime

| Bron | Wat ermee gedaan is |
|---|---|
| 01 De Ronde | **Hergebruikt:** de lettertypen (Barlow Condensed, Manrope, JetBrains Mono), de smalle kapitalen in koppen, de staalwitte knop, het donkerblauw `#071322`, de prijsregels met grote cijfers. **Aangepast:** het tijdcode-label werd het scènebordje. |
| 07 The Art of Movement | **Aangepast:** de lijn die met scrollen wordt getekend werd een lichtbaan. Nieuw: hij steekt bij elke overgang naar de andere kant over, heeft een genummerd punt per scène en krijgt een rode puls bij elke treffer van Omar. **Gecombineerd** met de kantlijn en rondenummers van 13. |
| 08 The Fight Blueprint | **Hergebruikt** via het gedeelde onderdeel, in het donker, met de drie foto-aantekeningen letterlijk. **Uitgebreid** met vijf geanimeerde technieken. |
| 09 The Evolution of a Fighter | **Aangepast:** de voortgangsbalk werd een filmtijdlijn met een streepje per scène. Niet gebruikt: de kleur per fase. |
| 11 One Corner. One Family. | **Aangepast, één keer gebruikt:** vier ringtouwen boven de proefles, die uiteenwijken bij het scrollen. Elders niet: meer touwen zouden concurreren met de lichtbaan. |
| 13 The Art of Fighting | **Hergebruikt:** de grond `#0b1320`, de kleine labels, genummerde onderdelen, de balk die aankondigt wat volgt, bijschriften die een beeld uitleggen. Niet gebruikt: de schreefletter en het beige accent (rood is hier het accent). |

### 15 Manga

| Bron | Wat ermee gedaan is |
|---|---|
| 01 De Ronde | **Aangepast:** zware smalle kapitalen, genummerde labels (het tijdcode-label werd het paginalabel), grote cijfers voor tijden en prijzen. **Kleuren niet gebruikt:** nachtblauw en brons passen niet in zwart, wit en rood. |
| 07 The Art of Movement | **Hergebruikt en aangepast:** de lijn werd de leeslijn, van paneel naar paneel in leesvolgorde. Nieuw: bij elke sectiewissel wordt hij een paneelsnede met snelheidslijnen, en bij elke treffer loopt er een rode puls doorheen. |
| 08 The Fight Blueprint | **Hergebruikt** via het gedeelde onderdeel als "techniekpagina", in zwart, wit en rood met vierkante markeringen. |
| 09 The Evolution of a Fighter | **Aangepast:** de balk werd een inktstreep over een raster, met een paginalabel ("pag. 03/12"). |
| 11 One Corner. One Family. | **Aangepast en gecombineerd met 07:** de bewegende touwen werden bewegende kaders: beeldpanelen schuiven, kantelen en vallen op hun plek bij het scrollen (tekstpanelen nooit). |
| 13 The Art of Fighting | **Hergebruikt:** Archivo en JetBrains Mono, en de gewoonte om elk beeld een verklarend bijschrift te geven. **Kleuren niet gebruikt**, om dezelfde reden als bij 01. |

### 16 Minimalistisch Anime

| Bron | Wat ermee gedaan is |
|---|---|
| 01 De Ronde | **Aangepast:** het donkerblauw `#0c1e35` is de inktkleur; de zware smalle kop is nagebouwd met Archivo; het label met een lijn erachter is het punt waar de lijn begint. Niet gebruikt: de donkere grond. |
| 07 The Art of Movement | **Hergebruikt en uitgebreid; het hoofdidee.** De lijn loopt van de hero om de rode cirkel, onderstreept elk onderdeel, verbindt de vier stappen van de eerste les en eindigt bij de knop voor de proefles. Hij volgt het scrollen in beide richtingen. |
| 08 The Fight Blueprint | **Hergebruikt** via het gedeelde onderdeel, licht, als "Waar Omar op let". |
| 09 The Evolution of a Fighter | **Aangepast:** teruggebracht tot een rode haarlijn onder de kop. Niet gebruikt: de hoofdstukrail, want de lijn toont al waar je bent. |
| 11 One Corner. One Family. | **Aangepast en gecombineerd met 07:** de touwen werden drie haarlijnen per onderdeel die licht verschuiven; de lijn kleurt er één in. |
| 13 The Art of Fighting | **Letterlijk hergebruikt:** de drie lettertypen en hun rollen, genummerde labels, tabellen met haarlijnen, uitleg naast het beeld. Niet gebruikt: het stippenraster en de stijlwissel. |

## Uitleg die Omar nog moet controleren

Alle uitleg bij de getekende technieken is nieuw en draagt in de pagina het label
"Nog te controleren door Omar". De teksten staan in `site/shared/anime/blueprint-data.js`.
De drie zinnen bij de foto zijn de bestaande en dragen geen label.

Eerst nakijken, omdat ze op een kleine tekening berusten:

- High kick, stap 2: "De standvoet is meegedraaid: Omar draait op de bal van zijn voet."
- Uppercut, stap 2: "De beweging komt uit de benen, niet alleen uit de arm."

## Open punten voor de opdrachtgever

- **De tekeningen bevatten fouten die niet zijn hersteld** (de opdracht verbood het aanpassen van de tekeningen): in de kleine frames is de ster op de broek zespuntig, terwijl de grote tekening een vijfpuntige ster toont; het logo op het shirt staat er in sommige frames verminkt op. In de zwart-witbewerking van de Manga-versie valt dat extra op.
- **De bronresolutie is laag** (een figuur is ongeveer 300 pixels hoog). Omar is daarom nergens groter dan ongeveer 560 pixels getoond; de close-ups in de Manga-intro zijn bij stilstaand beeld zacht.
- **De uppercut is van opzij getekend**, de rest van voren. Hij zit daarom niet in de automatische combinaties van Cinematic en Minimalistisch.
- **Het hoge-trapframe is van achteren getekend.** Dat geeft één frame een andere kijkrichting.
- Dit is een getekende gelijkenis van een bestaand persoon. Omar moet akkoord zijn voordat dit buiten het lab wordt gebruikt.
- Er zijn geen GIF's aangeleverd; de timing volgt de opdracht (acht frames van 100 ms voor technieken, 170 ms voor idle en het welkomstgebaar).
