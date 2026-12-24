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
