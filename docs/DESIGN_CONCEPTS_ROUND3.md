# Ronde 3 — Anime Design Expansion

Drie versies waarin een getekende Omar Bouaali echt beweegt. Ze staan in dezelfde
repository en gallery als de eerste dertien, als vierde groep.

| Nr. | Naam | Map | In één zin |
|---|---|---|---|
| 14 | Cinematic Anime | `site/concepts/cinematic-anime/` | Donker en belicht: Omar speelt combinaties, een lichtbaan loopt door de hele pagina. |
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
| 01 De Ronde | **Hergebruikt:** de smalle kapitalen in koppen, de staalwitte knop, het donkerblauw `#071322`, de prijsregels met grote cijfers. **Aangepast:** het tijdcode-label werd een genummerd label per onderdeel. **Vervangen (versie 2):** de lettertypen zijn nu die van de officiële website (Oswald, Inter). |
| 07 The Art of Movement | **Aangepast:** de lijn die met scrollen wordt getekend werd een lichtbaan. Nieuw: hij steekt bij elke overgang naar de andere kant over, heeft een genummerd punt per scène en krijgt een rode puls bij elke treffer van Omar. **Gecombineerd** met de kantlijn en rondenummers van 13. |
| 08 The Fight Blueprint | **Aangepast (versie 2):** de geanimeerde blauwdruk is vervangen door "Beeld voor beeld": een combinatie in losse beelden naast elkaar, zoals een pagina uit een techniekboek, zonder tekst. Het geanimeerde onderdeel blijft beschikbaar in 15, 16 en de testomgeving. |
| 09 The Evolution of a Fighter | **Aangepast:** de voortgangsbalk met een streepje per onderdeel. Niet gebruikt: de kleur per fase. |
| 11 One Corner. One Family. | **Aangepast, één keer gebruikt:** vier ringtouwen boven de proefles, die uiteenwijken bij het scrollen. Elders niet: meer touwen zouden concurreren met de lichtbaan. |
| 13 The Art of Fighting | **Hergebruikt:** de grond `#0b1320`, de kleine labels, genummerde onderdelen, de balk tussen twee onderdelen (sinds versie 2 zonder tekst). Niet gebruikt: bijschriften bij beelden (in versie 2 verwijderd), de schreefletter en het beige accent (rood is hier het accent). |

#### Versie 2 van ontwerp 14 (na vergelijking met de officiële website)

Op verzoek van de opdrachtgever aangepast aan de teksten en lettertypen van de officiële website:

- **Hero:** "OB GYM" is het grootste woord, de slogan staat er kleiner onder. Onder de animatie staan geen teksten of knoppen meer (dus ook geen Pauze en Rustiger; wie minder beweging wil, krijgt die via de systeeminstelling).
- **Combinaties:** veertien in plaats van vier, in willekeurige volgorde, van twee tot tien technieken, met 0,6 tot 1,3 seconde rust ertussen. Tempo per techniek: jab 1,6×, teep 1,3×, middle kick 1,2×, high kick 0,92×; een jab direct na een jab gaat nog 15% sneller. Alleen jab, teep, middle kick en high kick; de uppercut is van opzij getekend.
- **Filmtaal weg:** geen "Scène", "Take", "Shot", "Still", "Aftiteling", "Einde scène … Volgende …" en geen bijschriften bij beelden. De nummers per onderdeel en de voortgangsbalk zijn gebleven.
- **Fight Blueprint vervangen door "Beeld voor beeld"** (`#techniek`): vijf combinaties, elk opgebouwd uit zes of acht geselecteerde beelden uit meerdere spritesheets (`STRIPS` in `script.js`); beelden die bijna gelijk zijn aan hun buur zijn weggelaten. Zes tekenstijlen, in de browser uit dezelfde sprites berekend: kleur, lijn (alleen contouren), silhouet, blauwdruk (lichtblauwe contouren op ruitjespapier) en blauwdruk wit (witte contouren als werktekening: raster met fijne en grove lijnen en maatstreepjes, kader, grondlijn, middellijn van de stand, op een raakbeeld de hoogte en het punt van de treffer, het vorige beeld als dunne schim en een titelblok met techniek en bladnummer; alle lijnen komen uit de spritegegevens, er staan geen maten of hoeken bij) en blauwdruk pen (dezelfde werktekening zonder schim, met dunne contouren op dubbele resolutie, arcering in de donkere vlakken en een gestippelde boog die de baan van vuist of voet tot aan de treffer laat zien; de punten van die baan zijn met de hand gemeten in de tekeningen, `TRACK` in `script.js`, de boog ertussen is een benadering). Een raakbeeld heeft een rood kader. Er staat geen uitleg bij de beelden, dus hier hoeft Omar geen tekst te controleren.
- **Berichtformulier bij de proefles verwijderd** (een proefles loopt alleen via WhatsApp).
- **Witte openingen tussen arm en romp** zijn weggehaald in de high kick-still, de high kick, de teep, de uppercut, het welkomstgebaar en twee aanzichten van de turnaround. `tools/sprites/normalize.py` herkent ze nu aan de donkere, niet-blauwe contourlijn eromheen; het logo op het shirt blijft staan. Dit raakt de gedeelde sprites, dus ook 15, 16 en de testomgeving.
- **Lettertypen:** Oswald en Inter. Kleuren, knoppen, hoofdletters, vormen, gloed en effecten zijn ongewijzigd.
- **Logo:** het nieuwe ronde logo (`site/assets/img/obgym-logo-2026.png`). De andere vijftien ontwerpen gebruiken nog het oude.
- **Foto's:** beide foto's van Omar naast elkaar.
- **Teksten van de site overgenomen:** "5 t/m 14", "Jeugd Abonnement", "Maandabonnement", "Online lid worden", "Proefles voor je kind?", "Lukt €35 per maand thuis niet?", de welkomstzin bij het aanbod, drie veelgestelde vragen, drie redenen om sponsor te worden, en Personal training en Sponsoren in het menu.
- **Bewust niet overgenomen:** "maandelijks opzegbaar" (ook niet in het antwoord op "Is er inschrijfgeld?"), zolang de opzegtermijn op de site en in de algemene voorwaarden niet gelijk zijn.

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
