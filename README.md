# OB Gym Design Lab

Zes experimentele, werkende websiteversies voor OB Gym (kickboksschool in
Nootdorp), plus een Design Gallery om ze te vergelijken.

> **Dit is niet de officiële website van OB Gym.** De echte website staat op
> [obgym.nl](https://obgym.nl) en is voor dit project niet aangeraakt. Alle
> pagina's hier hebben `noindex`, en knoppen en formulieren zijn demonstraties:
> er wordt niets verstuurd.

## Bekijken
| | |
|---|---|
| Design Gallery | https://taspinar.github.io/obgym-design-lab/ |
| 01 De Ronde | https://taspinar.github.io/obgym-design-lab/concepts/concept-01/ |
| 02 Slag voor Slag | https://taspinar.github.io/obgym-design-lab/concepts/concept-02/ |
| 03 Jaarringen | https://taspinar.github.io/obgym-design-lab/concepts/concept-03/ |
| 04 De Bandage | https://taspinar.github.io/obgym-design-lab/concepts/concept-04/ |
| 05 Het Affiche | https://taspinar.github.io/obgym-design-lab/concepts/concept-05/ |
| 06 Voetenwerk | https://taspinar.github.io/obgym-design-lab/concepts/concept-06/ |

## Documentatie
- [Projectbrief](docs/PROJECT_BRIEF.md)
- [Analyse van obgym.nl](docs/CURRENT_WEBSITE_ANALYSIS.md)
- [Analyse van jidai.nl](docs/JIDAI_DESIGN_ANALYSIS.md)
- [Creatief onderzoek](docs/CREATIVE_RESEARCH.md)
- [De zes concepten](docs/DESIGN_CONCEPTS.md)
- [Vergelijking](docs/CONCEPT_COMPARISON.md)
- [Aanbeveling](docs/RECOMMENDATIONS.md)
- [Kwaliteitscontrole](docs/QUALITY_REPORT.md)
- Screenshots: [`docs/screenshots/`](docs/screenshots/)

## Lokaal draaien
Er is geen buildstap. `site/` is precies wat gepubliceerd wordt.

```bash
npm install
npm run serve        # http://localhost:4173/obgym-design-lab/
npm test             # Playwright-controles, lokaal
BASE_URL=https://taspinar.github.io/obgym-design-lab/ npm test   # tegen de live site
npm run shots        # previews en screenshots opnieuw maken (server moet draaien)
```

De lokale server gebruikt hetzelfde basepad als GitHub Pages, zodat een fout
pad lokaal al opvalt.

## Opbouw
```
site/
  index.html            Design Gallery
  gallery/              stijl, fonts en previews van de gallery
  shared/CONTENT.md     de feiten die alle zes versies gebruiken
  shared/lab.js         demo-laag: strook "experimenteel", demo-dialoog
  assets/img/           de toegestane foto's en logo's
  concepts/concept-0N/  zes zelfstandige versies (HTML, CSS, JS, fonts)
docs/                   analyse, onderzoek, vergelijking, aanbeveling
tests/                  Playwright
tools/                  lokale server, screenshots
```

## Afspraken
- Geen wijzigingen aan obgym.nl of de bestaande repository.
- Geen verzonnen feiten; ervaringen van leden letterlijk.
- Geen stockfoto's, geen gegenereerde mensen, geen kinderen in beeld.
- Geen externe verzoeken: fonts zijn zelf gehost (OFL, zie `fonts/LICENSES.md`
  per concept).

## Rechten
Het logo, de foto's van Omar Bouaali en de teksten zijn van OB Gym en staan hier
alleen voor deze ontwerpstudie. Niet hergebruiken zonder toestemming.
