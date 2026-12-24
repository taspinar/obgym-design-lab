# Analyse — de huidige website obgym.nl

Bronnen: de live site (bekeken op 24 december 2026) en de broncode en documentatie
van de bestaande repository. Alles is **alleen gelezen**; er is niets gewijzigd.
De site is niet lokaal gebouwd; opmerkingen over contrast en breedtes zijn berekend
of afgeleid uit de code en als zodanig gemarkeerd.

## Wat er staat
- **Techniek:** Next.js, React, Tailwind en Framer Motion, met een
  aanmeldformulier dat per e-mail binnenkomt.
- **Pagina's:** Home, Rooster, Tarieven, Aanmelden, Personal Training, Sponsoren,
  Contact.
- **Identiteit ("Staal op Nacht"):** nachtblauw `#0c1e35`, geborsteld staal
  `#b8b8ba`, Oswald voor koppen en Inter voor tekst, het gestapelde metalen
  OB/GYM-logo. Tekst- en accentkleur zijn bewust dezelfde.
- **Ledenportaal:** de huidige site bevat er geen. Een eerdere versie met login en
  betalingen staat alleen nog in een archieftak. De prototypes bevatten daarom geen
  portaal en raken er ook niets van aan.

## Ontwerpgeschiedenis
| Periode | Wat |
|---|---|
| Eerste versie | Goud `#FFD700`, zilver, bijna-zwart; Bebas Neue en Poppins |
| Februari 2026 | Negen schakelbare thema's (donker/licht × goud/rood/blauw, plus goud-zilver, goud-blauw, zilver-blauw); drie hero-varianten |
| Februari–april 2026 | Banner voor de opening; eerste officiële training op 5 april 2026 |
| Oktober 2026 | Na een kritische ronde wordt zilver-blauw de enige identiteit; de andere thema's vervallen |
| December 2026 | Echt logo in de navigatie, ervaringen van leden, sponsorlogo's, SEO |

De huidige ontwerpdocumentatie wijst goud en extra kleuren expliciet af. Concepten
die een ander palet kiezen, doen dat dus als bewuste afwijking.

## Sterke punten — behouden
- **Eén duidelijke hoofdactie:** gratis proefles via WhatsApp, op elke pagina.
- **Eerlijke, warme toon** en heldere praktische informatie (rooster, tarieven,
  locatie bij elkaar).
- **Echte ervaringen** van zes leden en ouders, letterlijk geciteerd.
- **Zorgvuldig aanmeldformulier:** veldgroepen, foutmeldingen, aparte route voor
  minderjarigen.
- **Technische basis:** reduced-motion, zichtbare focus, eigen gehoste fonts,
  beveiligingsheaders, gestructureerde data.
- **Vaste besluiten van de eigenaar:** motto, logo, geen prijs voor personal
  training, alleen echte bewijzen.

## Zwakke punten — verbeteren
**Identiteit**
- De site heeft geen eigen grafische taal: verlopen tussen twee blauwtinten, een
  donkere sluier over foto's, lijniconen en veel gelijke kaders. Niets ervan kan
  alleen van OB Gym zijn.
- De hero toont wedstrijdbeeld (een ring, een arena) terwijl de school juist geen
  wedstrijdschool wil zijn. Omar verschijnt pas in de tweede sectie.
- Doordat tekst en accent dezelfde kleur hebben, hangt alle hiërarchie aan grootte
  en transparantie.

**Beeld**
- Er zijn maar **twee echte foto's**, beide van Omar alleen (1066 px breed,
  verstuurd via WhatsApp — te klein voor schermvullend gebruik).
- De drie hero-foto's zijn geen foto's van de eigen zaal of groep; ze worden in
  het lab niet gebruikt.
- Er is geen foto van de zaal, de groep of de jeugd. De galerij is leeg.

**Conversie en vertrouwen**
- Geen proefles-knop in de navigatie en geen vaste knop op mobiel.
- Sponsoren staat in de navigatie even zwaar als Rooster.
- Geen eigen onderdeel voor ouders; het Jeugdfonds is een strookje.
- De FAQ telt drie vragen en staat bij Tarieven. Er ontbreekt: vanaf welke leeftijd,
  welk niveau, hoe veilig, hoe ziet een eerste les eruit, waar is de ingang.
- De tekst over opzeggen moet nog worden afgestemd met de algemene voorwaarden;
  in het lab is die claim weggelaten.

**Toegankelijkheid en techniek**
- Witte tekst op WhatsApp-groen `#16a34a` haalt ongeveer 3,3:1 (berekend): te weinig
  voor de kleinere knoppen.
- Geen skiplink; het huisregelvenster houdt de focus niet vast; het mobiele menu
  sluit niet met Escape.
- Zeven grote navigatielinks vanaf 768 px breed: lopen op tabletbreedte
  waarschijnlijk over (afgeleid, niet gemeten).
- Bijna alle secties starten onzichtbaar tot JavaScript draait.
- Prijzen staan op vier plekken los in de code.

Enkele bevindingen over de productieomgeving zelf (privacy, voorwaarden,
herkomst van beeld) horen niet in een openbare repository en zijn apart aan de
eigenaar gemeld.

## Behouden, verbeteren, opnieuw ontwerpen
| Behouden | Verbeteren | Opnieuw ontwerpen |
|---|---|---|
| Motto, logo, toon | Navigatie: minder items, proefles-knop altijd zichtbaar | De hero en het eerste scherm |
| WhatsApp als hoofdactie | Rooster en tarieven als kern, niet als bijlage | De grafische taal (er is er nu geen) |
| De zes echte ervaringen | Een eigen plek voor ouders en jeugd | De presentatie van Omar |
| Aanmeldformulier en de back-end | FAQ, contrast, skiplink, mobiel menu | Het gebruik van beeld: echte foto's of eigen grafiek, geen stock |
| Praktische eerlijkheid | Eén bron voor prijzen en contactgegevens | Het verhaal van de pagina: van losse blokken naar één lijn |

## Gevolgen voor de prototypes
1. Alle zes concepten werken met de twee Omar-foto's, het logo en eigen grafiek.
   Dat is een beperking én een eerlijke test: een beeldtaal die zonder fotografie
   overeind blijft, wordt met echte foto's alleen sterker.
2. Rooster en tarieven staan in elk concept centraal.
3. Elk concept heeft een eigen onderdeel voor jeugd en ouders.
4. De proefles-knop is in elk concept altijd bereikbaar.
