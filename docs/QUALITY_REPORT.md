# Kwaliteitscontrole

Uitgevoerd op 24 december 2026, lokaal op een server die het GitHub Pages-basepad
(`/obgym-design-lab/`) nabootst, en daarna opnieuw tegen de live URL (zie onderaan).

## Geautomatiseerd — Playwright
`npm test` draait 83 controles in Chromium: 5 voor de gallery en 13 per concept.

| Controle | Wat wordt getest | Resultaat |
|---|---|---|
| Fouten | Geen consolefouten, geen mislukte verzoeken, geen HTTP-fouten | 7/7 pagina's |
| Eigen bronnen | Geen enkel verzoek naar een ander domein | 7/7 |
| Structuur | `lang="nl"`, `noindex`, precies één `h1`, alle twaalf verplichte secties, een voettekst | 6/6 concepten |
| Feiten | Twintig feiten aanwezig: tijden, prijzen, adres, Jeugdfonds, de zes namen | 6/6 |
| Verboden inhoud | Geen "maandelijks opzegbaar", geen `wa.me`, `tel:`, `mailto:` of e-mailadres | 6/6 |
| Afbeeldingen | Alle afbeeldingen laden en hebben een `alt` | 6/6 |
| Demo-laag | De WhatsApp-knop opent de uitleg, Escape sluit, de pagina blijft staan | 6/6 |
| Proefles in beeld | De proefles-knop staat op een telefoon in het eerste scherm | 6/6 |
| Horizontaal scrollen | Geen, op 360, 390, 768 en 1440 px | 7/7 |
| Navigatie | Ankers in het menu wijzen naar bestaande secties | 6/6 |
| Mobiel menu | Opent, zet `aria-expanded`, toont de links | 6/6 |
| Reduced motion | Alle secties zichtbaar, geen oneindige animaties | 6/6 |
| Zonder JavaScript | Rooster, tarieven en ervaringen leesbaar | 6/6 |
| Design Lab-strook | Terug naar de gallery en de melding "experimenteel" aanwezig | 6/6 |

## Lighthouse (mobiel, lokaal)
| Pagina | Performance | Toegankelijkheid | Best practices | LCP | CLS |
|---|:-:|:-:|:-:|:-:|:-:|
| Gallery | 100 | 100 | 100 | 0,9 s | 0 |
| 01 De Ronde | 100 | 100 | 100 | 1,2 s | 0,049 |
| 02 Slag voor Slag | 100 | 100 | 100 | 0,9 s | 0 |
| 03 Jaarringen | 100 | 100 | 100 | 1,1 s | 0,001 |
| 04 De Bandage | 100 | 100 | 100 | 0,9 s | 0,049 |
| 05 Het Affiche | 100 | 100 | 100 | 1,1 s | 0,046 |
| 06 Voetenwerk | 100 | 100 | 100 | 1,2 s | 0 |

Kanttekeningen:
- Dit zijn laboratoriummetingen op een lokale server. Op een echte telefoon en een
  echt netwerk vallen de laadtijden hoger uit.
- De SEO-categorie is bewust niet gemeten: de pagina's hebben `noindex`.
- De kleine verschuiving (CLS rond 0,05) bij drie concepten komt van de Design
  Lab-strook die boven de pagina wordt ingevoegd; in een echte site bestaat die niet.
- Een score van 100 voor toegankelijkheid betekent dat de automatische regels
  slagen. Het is geen volledige WCAG-toets.

Eerste meting en herstel: de eerste ronde gaf vier soorten meldingen — een
ontbrekend favicon, een schuifregelaar zonder naam (02), `aria-label` op gewone
alinea's (04) en knoppen waarvan de zichtbare tekst niet in de toegankelijke naam
zat (03, 05, 06). Alle zijn opgelost en opnieuw gemeten.

## Visuele controle
Elke versie is bekeken op desktop (1440 px, zes posities op de pagina), tablet
(768 px, drie posities) en telefoon (390 px, vijf posities). De bouwers hebben
daarnaast elk minstens twee kijk-en-herstelrondes gedaan, ook op 360, 1024 en
1920 px.

Wat bij het nakijken is aangepast:
- **04 De Bandage:** een bijschrift bij de foto beweerde iets wat niet te
  verifiëren is; ingekort tot "Omar wikkelt zijn handen in."
- **Gallery:** de kop bleef op telefoons vast staan en nam te veel ruimte; staat
  nu los.

Volledige screenshots van elke pagina op drie breedtes staan in
[`screenshots/`](screenshots/).

## Bekende beperkingen
| Concept | Beperking |
|---|---|
| Alle | Alleen getest in Chromium. Safari, Firefox en echte telefoons zijn niet getest. |
| Alle | Niet getest met een schermlezer. |
| Alle | Contrast is door de bouwers berekend uit de kleurwaarden en door Lighthouse gecontroleerd, niet handmatig per element nagemeten. |
| 01 | De bel van de rondeklok is niet op geluid gecontroleerd, alleen op werking. |
| 01 | Op telefoons smaller dan 480 px breken de tijden in de roostertabel over twee regels. |
| 02 | De figuren zijn schematisch. De hoek leest slecht in zijaanzicht; stoten tekenen een bijna rechte lijn. |
| 02 | Op een telefoon staan de fasen dicht op elkaar en zijn de fasenummers klein. Zonder JavaScript zijn er geen platen, alleen tekst. |
| 03 | Zonder JavaScript ontbreken de ringen; alle tekst blijft staan. |
| 04 | De volledig gewikkelde hand (stap 5–7) is druk en niet anatomisch precies. |
| 04 | De controle of het lint nergens over tekst loopt is een eigen script, op tien breedtes; die controle is niet zelf getest met een opzettelijke botsing. |
| 06 | Op een telefoon zijn de voeten in de oefenmat ongeveer 20 px en de letters L en R nauwelijks leesbaar. |
| Inhoud | Verbindende zinnen zijn nieuw geschreven in de toon van elk concept. Feiten komen van de huidige website; de uitleg bij technieken, het wikkelen en het voetenwerk is algemene praktijk en zo benoemd. Omar moet die teksten nog nalezen. |

## Publicatie
Gecontroleerd op 24 december 2026 tegen https://taspinar.github.io/obgym-design-lab/:

- De gallery en alle zes concept-URL's geven HTTP 200, net als de gedeelde
  scripts, afbeeldingen, previews en fonts.
- Dezelfde 83 Playwright-controles slagen tegen de live site
  (`BASE_URL=https://taspinar.github.io/obgym-design-lab/ npm test`).
- Alle pagina's dragen `noindex, nofollow`.
- De deploy loopt via GitHub Actions: eerst de tests, daarna publicatie. Bij een
  falende test wordt er niet gepubliceerd.
- Lighthouse is alleen lokaal gedraaid, niet tegen de live URL.

---

# Ronde 2: dertien versies

Uitgevoerd op 24 december 2026, op dezelfde manier als ronde 1.

## Playwright
`npm test` draait nu 179 controles: 5 voor de gallery, 5 voor de vergelijkingspagina
en 13 per concept (dertien concepten). Lokaal: **179 van 179 geslaagd.**

Nieuw ten opzichte van ronde 1:

- De zeven aanvullende versies moeten ook `#filosofie` en `#sponsoren` bevatten.
- De vergelijkingspagina: twee versies kiezen, wisselen, in beide naar het rooster
  springen, en geen dubbele Design Lab-strook in de vensters.

## Lighthouse (mobiel, lokaal)
| Pagina | Performance | Toegankelijkheid | Best practices | LCP | CLS |
|---|:-:|:-:|:-:|:-:|:-:|
| Gallery | 100 | 100 | 100 | 0,9 s | 0 |
| Vergelijken | 100 | 100 | 100 | 1,4 s | 0 |
| 01 De Ronde | 100 | 100 | 100 | 1,2 s | 0,049 |
| 02 Slag voor Slag | 100 | 100 | 100 | 0,9 s | 0 |
| 03 Jaarringen | 100 | 100 | 100 | 1,1 s | 0,001 |
| 04 De Bandage | 100 | 100 | 100 | 0,9 s | 0,001 |
| 05 Het Affiche | 100 | 100 | 100 | 1,1 s | 0,046 |
| 06 Voetenwerk | 100 | 100 | 100 | 1,2 s | 0,049 |
| 07 The Art of Movement | 99 | 100 | 100 | 2,2 s | 0,049 |
| 08 The Fight Blueprint | 100 | 100 | 100 | 1,2 s | 0,048 |
| 09 The Evolution of a Fighter | 100 | 100 | 100 | 1,1 s | 0,047 |
| 10 Rhythm of the Fight | 100 | 100 | 100 | 1,1 s | 0,049 |
| 11 One Corner. One Family. | 100 | 100 | 100 | 1,1 s | 0,049 |
| 12 Beyond Impact | 100 | 100 | 100 | 0,9 s | 0,049 |
| 13 The Art of Fighting | 100 | 100 | 100 | 1,1 s | 0 |

Gevonden en hersteld:

- **07 The Art of Movement** scoorde eerst 87 met een verspringing van 0,24: de
  cursieve letter in de kop en de labelletter kwamen later binnen en schoven de
  tekst op. De vier letterbestanden worden nu vooraf geladen en vervangen de
  reserve-letter niet meer achteraf.
- **Gedeelde laag:** de Design Lab-strook kreeg zijn opmaak pas wanneer het
  stijlblad binnen was en was tot die tijd hoger. De opmaak staat nu in het script
  zelf. De resterende 0,049 is het invoegen van de strook; die bestaat op een echte
  website niet.

## Visuele controle
Van elk van de zeven nieuwe versies is de volledige pagina bekeken op computer
(1440 px) en als voorvertoning op telefoon (390 px); daarnaast de gallery, de
vergelijkingspagina in drie toestanden, twee donkere hoofdstukken van 09 en de
stijlen B en C van 13 op beide formaten. De bouwers hebben elk daarnaast twee tot
drie rondes op 1440, 768, 390 en 360 px gedaan.

Gevonden en hersteld: in de gallery viel de telefoonvoorvertoning over lange titels
heen ("The Evolution of a Fighter", "One Corner. One Family.").

Niet door mij op beeld bekeken: de zeven nieuwe versies op tabletbreedte (wel door
de bouwers), en de volledige telefoonpagina's (wel de eerste schermen en de tests
op 360 en 390 px).

## Bekende beperkingen, ronde 2
| Concept | Beperking |
|---|---|
| Alle | Zoals ronde 1: alleen Chromium, geen Safari, Firefox, echte telefoons of schermlezer. |
| Alle | Twee foto's van Omar dragen alle dertien versies. De briefings vragen om meer beeld dan er is. |
| 07 | De lijn over de foto is op het oog geplaatst. Op klein formaat lijken de tekens op elkaar. In de kijker is het teken op telefoon klein. |
| 08 | Slepen op het bord is met muisgebaren getest, niet met een vinger op een echte telefoon. Op 360 px zijn de markeringen klein; de schuif en de knoppen werken daar beter. |
| 09 | Het eerste scherm is bewust dun en bleek (lettergewicht 100). Zonder JavaScript staat het menu op telefoon als blok bovenaan. |
| 10 | Het geluid is alleen technisch gecontroleerd (uit tot je het aanzet, stopt als je het uitzet), niet beluisterd. Geel staat op drie plaatsen buiten zijn betekenis. |
| 11 | Bij een gekozen lijn zijn de andere labels in de tekening lichter (68%). Op telefoon zie je het hertekenen van de lijn alleen als je terugscrolt. |
| 12 | Achter de grote koppen lopen ringen op 15–30% dekking. Het Jeugdfonds-logo is zwart-wit gemaakt om bij één accentkleur te blijven. Twee ledencitaten zijn in het impactveld samengevat (met naam); onder Ervaringen staan ze letterlijk. |
| 13 | Het raster en de ritmebalk zijn op telefoon nauwelijks zichtbaar. De grafiek met ledenverhalen bestaat pas vanaf 1180 px; daaronder is het een lijst. Stijl B en C zijn minder uitgewerkt dan A. |
| Inhoud | De uitleg bij technieken, afstanden en combinaties is algemene kickbokskennis en zo benoemd. Omar moet die nalezen. |

## Publicatie, ronde 2
Gecontroleerd op 24 december 2026 tegen https://taspinar.github.io/obgym-design-lab/:

- De gallery, de vergelijkingspagina en alle dertien concept-URL's geven HTTP 200.
- Dezelfde 179 Playwright-controles slagen tegen de live site.
- Alle pagina's dragen `noindex, nofollow`.
- De zes versies van ronde 1 zijn ongewijzigd op twee punten na: de gedeelde
  Design Lab-strook telt nu dertien versies en verspringt niet meer bij het laden.
- Lighthouse is alleen lokaal gedraaid, niet tegen de live URL.

# Ronde 3: drie animeversies

Gecontroleerd op de branch `anime-design-expansion`, lokaal (`tools/serve.mjs`).
De GitHub-workflow draait alleen op `main`, dus niet op deze branch.

## Playwright

`npm test`: **221 geslaagd, 0 mislukt** (Chromium). Dat zijn de 179 bestaande tests,
13 per nieuw ontwerp (39), en 3 nieuwe: de testomgeving, de losse intro en het
overslaan van de intro met Escape. De nieuwe ontwerpen moeten daarbij ook de
onderdelen `#filosofie`, `#sponsoren` en `#blauwdruk` hebben.

## Lighthouse (mobiel, lokaal)

Gemeten door de bouwer van elk ontwerp, kort voor de laatste kleine aanpassingen;
niet opnieuw gemeten op de eindstand.

| Pagina | Prestaties | Toegankelijkheid | Best practices | CLS |
|---|---|---|---|---|
| 14 Cinematic Anime | 98–99 | 100 | 100 | 0 |
| 15 Manga | 100 | 100 | 100 | 0 |
| 16 Minimalistisch Anime | 100 | 100 | 100 | 0 |

De gallery, de vergelijkingspagina en de testomgeving zijn in deze ronde niet met
Lighthouse gemeten.

## Visuele controle

- Sprites: alle 56 frames na normalisatie bekeken op donker en licht, plus een beeld
  met alle frames over elkaar om de voetpositie te controleren.
- Elk ontwerp: eerste scherm op 1440 en 390 breed en meerdere scrollposities, door
  de bouwer (drie of vier rondes van kijken en herstellen, ook op 768) en daarna
  steekproefsgewijs nog eens los daarvan.
- Reeksen van 12 tot 14 beelden met 100 ms ertussen tijdens een combinatie: het
  ankerpunt blijft op zijn plaats.
- Manga-intro: beelden op zeven momenten, desktop en mobiel. Alle vijf fasen zijn
  aanwezig; de bewegende beelden zitten binnen de letters.
- Fight Blueprint: alle 15 stappen op 1440 en 390 bekeken op plaatsing van de
  markeringen; een script controleert dat lijnen aan markering en uitleg vastzitten.

## Gedrag

- `prefers-reduced-motion`: Omar staat stil, geen automatische combinaties, geen
  schudden, flitsen of deeltjes, geen intro; één knop speelt op verzoek een techniek.
- Zonder JavaScript: stilstaand beeld van Omar en alle inhoud.
- Intro: één keer per browsersessie, over te slaan met knop, Escape, klik of scrollen,
  opnieuw af te spelen; speelt niet in de vergelijkingspagina.

## Bekende beperkingen, ronde 3

- Alleen Chromium, zonder beeld (headless). Niet getest: Safari, Firefox, echte
  telefoons, schermlezer. De condensed letters van het intro-logo gebruiken een
  canvasfunctie die buiten Chromium anders kan uitvallen.
- Vloeiendheid is alleen op een desktop gemeten (ongeveer 16,7 ms per beeld), niet
  op een telefoon.
- Alle zeven spritebladen (samen ongeveer 2,3 MB) worden in één keer geladen. Op een
  trage verbinding slaat de Manga-intro zichzelf daardoor bij het eerste bezoek
  meestal over.
- Cinematic: de jab reikt niet tot het doelwit waar de lichtbaan begint; met "Pauze"
  blijven de deeltjes zweven.
- Manga: de zwart-witbewerking maakt dunne lijnen van de kleine sprites rafelig.
- Minimalistisch: bij trappen stapt Omar ongeveer 80 pixels opzij (zo zijn de bladen
  getekend); op mobiel valt bij de hoge trap een stukje rug buiten beeld.
- Zie `docs/DESIGN_CONCEPTS_ROUND3.md` voor de fouten in de tekeningen zelf.

## Ontwerp 14, versie 2 (25 december 2026)

Ontwerp 14 is aangepast aan de teksten en lettertypen van de officiële website; zie
`docs/DESIGN_CONCEPTS_ROUND3.md` voor de lijst.

- Playwright, lokaal in Chromium: 221 geslaagd, 0 mislukt.
- Bekeken op 1440, 1280, 900 en 390 px breed: eerste scherm en acht secties; geen
  horizontaal scrollen, geen fouten in de console.
- De animatie 45 seconden gevolgd: combinaties van drie tot zeven technieken wisselen
  elkaar af, met het welkomstgebaar ertussen.
- Lighthouse is op deze versie niet opnieuw gemeten.
- De knoppen Pauze en Rustiger zijn op verzoek verwijderd. De animatie stopt nog wel
  bij de systeeminstelling voor minder beweging, maar een bezoeker kan haar op de
  pagina zelf niet meer stilzetten (WCAG 2.2.2).

### Aanvulling: langere combinaties en "Beeld voor beeld"

- Playwright, lokaal in Chromium: 222 geslaagd, 0 mislukt (één test erbij voor de nieuwe sectie).
- Combinaties 40 seconden gevolgd: acht combinaties, waaronder reeksen van acht, negen en
  tien technieken; een reeks van acht duurt ongeveer vijf en een halve seconde.
- "Beeld voor beeld" bekeken op 1440 en 390 px in alle vier de tekenstijlen; geen
  horizontaal scrollen op 1280 px met elf menu-items.
- De high kick-still bekeken op donker: de witte openingen tussen arm en romp zijn weg.

### Aanvulling: combinaties in "Beeld voor beeld", blauwdruk wit, witte openingen

- Playwright, lokaal in Chromium: 222 geslaagd, 0 mislukt.
- "Beeld voor beeld" bekeken op 1440 en 390 px: de eerste combinatie in kleur, en op 1440 px
  drie andere combinaties in lijn en blauwdruk wit.
- Alle opnieuw gemaakte sprites bekeken op donker: de openingen tussen arm en romp zijn
  doorzichtig, de logo's op het shirt zijn intact. In de uppercut (eerste en laatste beeld)
  blijft een klein licht vlakje bij de kin staan; dat is geen zuiver wit en valt buiten de regel.

### Aanvulling: blauwdruk wit als werktekening

- Playwright, lokaal in Chromium: 222 geslaagd, 0 mislukt.
- Bekeken op 1440 en 390 px, twee combinaties: geen horizontale overloop, geen consolefouten.
  Het titelblok staat in een strook onder de grondlijn en valt niet over de voeten.

### Aanvulling: blauwdruk pen

- Playwright, lokaal in Chromium: 222 geslaagd, 0 mislukt.
- Bekeken op 1440 en 390 px, twee combinaties: geen horizontale overloop, geen consolefouten.
- Bekend: het raakpunt van de uppercut in `manifest.json` ligt boven het hoofd in plaats van op
  de vuist. De werktekeningen van ontwerp 14 gebruiken daarom het gemeten punt uit `TRACK`;
  het manifest zelf, dat ook de effecten van 15 en 16 voedt, is niet aangepast.

### Aanvulling: Beeld voor beeld als één werktekening van twaalf beelden

- Playwright, lokaal in Chromium: 222 geslaagd, 0 mislukt.
- Bekeken op 1440x900, 1280x720, 900x1100 en 390x844: geen horizontale overloop, geen
  consolefouten. Vanaf 720 px breed passen de drie rijen onder de vaste kop in één scherm;
  op een telefoon staan de beelden in twee kolommen en zes rijen en moet je scrollen.

### Aanvulling: "Op de tekentafel" als extra onderaan

- Playwright, lokaal in Chromium, na de wijziging gedraaid: 222 geslaagd, 0 mislukt.
- De sectie staat na de sponsoren, is hernoemd en staat niet meer in het menu; de secties
  ertussen zijn opnieuw genummerd. Bekeken op 1440 px (de sectie zelf en de overgang van
  filosofie naar aanbod, waar hij eerst stond); op 390 px alleen op overloop en fouten gemeten.

## Aanvulling: ontwerp 14 neemt inhoud en links van de officiële site over

Op verzoek groeit ontwerp 14 van ontwerp naar definitieve versie. Deze stap bevat alles wat niet afhangt van de keuze voor losse pagina's.

- Tarieven: vier pakketkaarten met kenmerken en een eigen WhatsApp-knop, personal training als eigen blok, "maandelijks opzegbaar" in inleiding, kaarten en FAQ.
- Jeugdfonds: links "Vraag het via WhatsApp" en "Meer over het Jeugdfonds".
- Personal training en "Over kickboksen": volledige teksten van de site.
- Sponsoren: logo's van HB Telecom en BNS, links naar jidai.nl en bnsnetwerk.nl, de twee ontbrekende zinnen, "Stuur een e-mail".
- Huisregels: alle zes onderdelen in een venster, te openen bij de proefles en in de voettekst.
- Pdf's: algemene voorwaarden en inschrijfformulier met huisregels in `site/assets/docs/`, gelinkt in de voettekst. Beide zijn gelezen: lege formulieren en voorwaarden, geen persoonsgegevens.
- Voettekst: volledig menu, contactgegevens, copyrightregel.
- Echte links: WhatsApp (met de vooraf ingevulde berichten van de site), bellen, route, Instagram en e-mail. Dit geldt alleen voor ontwerp 14; de andere vijftien ontwerpen houden de demolaag.

Nog niet gedaan: online aanmeldformulier, agenda voor personal training, zoekmachine-instellingen (noindex blijft staan) en de indeling in pagina's. "Online lid worden" is daarom nog een demoknop.

Controle: 223 Playwright-tests lokaal geslaagd in Chromium, waaronder een nieuwe test voor pakketten, sponsoren, huisregels en pdf's. Tarieven, sponsoren, voettekst, huisregels en het Jeugdfonds-blok bekeken op 1440 en 390 px breed; geen horizontale scroll, geen consolefouten. De echte links zijn op adres gecontroleerd, niet aangeklikt.

## Aanvulling: ontwerp 14 in vier pagina's

Ontwerp 14 bestaat nu uit een startpagina en drie losse pagina's: `lid-worden/`, `personal-training/` en `sponsoren/`. De startpagina houdt het lange verhaal; personal training en sponsoren staan daar nog kort, met een verwijzing.

- Lid worden: het volledige aanmeldformulier van de site (mezelf of mijn kind, ouder of verzorger bij minderjarigen, datumgrenzen, eigen foutmelding). Het verstuurt niets: de demolaag vangt het versturen af en dat staat boven het formulier.
- Personal training: volledige teksten, prijs en vorm, en de agenda van Calendly. Die laadt pas na een klik; zonder JavaScript opent de link in een nieuw tabblad.
- Sponsoren: logo's, redenen om te sponsoren, WhatsApp en e-mail.
- Animaties op de losse pagina's: de lichtstraal met een knoop per onderdeel, de voortgangsbalk, de titelkaarten, de opkomende blokken en één getekende Omar per pagina (teep, jab, welkom; vanaf 900 px breed). Het script werkt nu ook zonder hero.
- Zoekmachines: canonieke adressen naar obgym.nl en de gegevens voor zoekmachines staan klaar; noindex blijft staan zolang de site op github.io draait.
- Kop en voettekst staan in elk van de vier bestanden; een wijziging in menu of voettekst moet dus op vier plekken.

Controle: 239 Playwright-tests lokaal geslaagd in Chromium, 1 bewust overgeslagen (de demoknop-test geldt niet meer voor ontwerp 14). Nieuw: per losse pagina laden zonder fouten, straal, voortgang, getekende Omar, werkende onderlinge links en geen horizontale scroll op vier schermmaten; het formulier (controle, kindvariant, niets verstuurd); de agenda (geen verzoek naar Calendly vóór de klik, in de test onderschept). De drie pagina's zijn bekeken op 1440 px; op 390 px alleen Lid worden. De echte agenda van Calendly is niet geopend.

## Aanvulling: ontwerp 14 zonder verwijzingen naar het Design Lab

Op verzoek, om het aan Omar ter goedkeuring te laten zien, lijkt ontwerp 14 nu zoveel mogelijk op de definitieve versie. Op alle vier de pagina's zijn de Design Lab-strook, de regel "Experimenteel ontwerp" in de voettekst en de experimentele titels weg; titels en beschrijving zijn die van de officiële site. De pagina's laden `shared/lab.js` niet meer.

Wat blijft: noindex, de melding bij het aanmeldformulier dat het nog niets verstuurt (het formulier toont na een geldige invoer zelf "niet verstuurd"), en het adres op github.io. De pagina is daardoor op het adres na niet meer van een echte site te onderscheiden, met werkende WhatsApp-, bel- en e-maillinks. Vanuit ontwerp 14 is er geen weg terug naar de gallery; de gallery linkt er nog wel naartoe.

Controle: 239 Playwright-tests lokaal geslaagd, 1 overgeslagen. De tests controleren nu dat de vier pagina's geen strook en geen verwijzing naar het Design Lab bevatten en dat het formulier niets verstuurt en geen gegevens in het adres zet. Startpagina bekeken op 1440 px.
