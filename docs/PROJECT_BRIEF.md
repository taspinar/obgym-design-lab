# Projectbrief — OB Gym Design Lab

## Doel
Onderzoeken hoe OB Gym (kickboksschool in Nootdorp, eigenaar en trainer Omar
Bouaali) een eigen, inhoudelijk betekenisvolle digitale identiteit kan krijgen.
Niet "een mooiere sportschoolwebsite", maar een beeldtaal die voortkomt uit de
wereld van OB Gym zelf — zoals de beeldtaal van jidai.nl voortkomt uit het werk
van JIDAI.

Deze repository bevat zes werkende, wezenlijk verschillende websiteversies en
een Design Gallery om ze te vergelijken. Er is nog geen richting gekozen en er is
bewust geen gecombineerde eindversie gemaakt.

## Harde grenzen
- De bestaande website (obgym.nl), de bestaande repository, hosting, DNS,
  formulieren en integraties zijn **alleen gelezen**, nooit gewijzigd.
- Geen productiegegevens, persoonsgegevens van leden of credentials.
- Geen echte integraties: WhatsApp, bellen, aanmelden en formulieren zijn
  herkenbare demonstraties (`site/shared/lab.js`).
- Alle pagina's hebben `noindex, nofollow`; de site mag niet concurreren met
  obgym.nl in zoekmachines.
- Geen verzonnen feiten: geen ledenaantallen, beoordelingen, prestaties,
  kwalificaties of jaartallen die niet op de huidige website staan.

## Uitgangspunten uit het onderzoek
| Onderwerp | Besluit in het lab |
|---|---|
| Doelgroep | Eerst volwassen beginners, dan ouders van kinderen t/m 14, dan ervaren kickboksers |
| Toon | Informeel "je", warm, direct; professioneel én familiair; nooit agressief |
| Conversie | Eén hoofdactie: gratis proefles via WhatsApp, altijd bereikbaar |
| Inhoud | Eén bron voor alle zes versies: `site/shared/CONTENT.md` |
| Beeld | Alleen de twee bestaande foto's van Omar en het officiële logo |
| Motto | "Train Hard. Fight Easy." letterlijk (besluit van de eigenaar) |
| Personal training | Nooit een prijs tonen: "op aanvraag" (besluit van de eigenaar) |
| Opzegtermijn | De claim "maandelijks opzegbaar" is weggelaten; zie open punten |

## Techniek
- Statische site zonder buildstap: gewone HTML, CSS en JavaScript, geen
  frameworks, geen externe verzoeken, zelf gehoste fonts (OFL).
- Alleen relatieve URL's, zodat alles werkt onder `/obgym-design-lab/`.
- `site/` is precies wat GitHub Pages publiceert.
- Kwaliteitscontrole met Playwright (`tests/`), lokaal en tegen de live URL.

## Structuur
```
site/
  index.html            Design Gallery
  gallery/              stijl, script en previews van de gallery
  shared/               CONTENT.md (feiten), lab.js + lab.css (demo-laag)
  assets/img/           toegestane foto's en logo's
  concepts/concept-0N/  zes zelfstandige websiteversies
docs/                   analyse, onderzoek, concepten, vergelijking, aanbeveling
tests/                  Playwright-controles
tools/                  lokale server (Pages-basepad), screenshots
```
