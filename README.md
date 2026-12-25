# OB Gym Design Lab

Dertien experimentele, werkende websiteversies voor OB Gym (kickboksschool in
Nootdorp), plus een Design Gallery en een vergelijkingspagina.

Zes richtingen zijn zelfstandig door Claude bedacht (01–06), zes door Ahmet
Taspinar samen met ChatGPT (07–12), en één combineert vier daarvan (13).

> **Dit is niet de officiële website van OB Gym.** De echte website staat op
> [obgym.nl](https://obgym.nl) en is voor dit project niet aangeraakt. Alle
> pagina's hier hebben `noindex`, en knoppen en formulieren zijn demonstraties:
> er wordt niets verstuurd.

## Bekijken
| | |
|---|---|
| Design Gallery | https://taspinar.github.io/obgym-design-lab/overzicht/ (het hoofdadres stuurt door naar ontwerp 14) |
| 01 De Ronde | https://taspinar.github.io/obgym-design-lab/concepts/concept-01/ |
| 02 Slag voor Slag | https://taspinar.github.io/obgym-design-lab/concepts/concept-02/ |
| 03 Jaarringen | https://taspinar.github.io/obgym-design-lab/concepts/concept-03/ |
| 04 De Bandage | https://taspinar.github.io/obgym-design-lab/concepts/concept-04/ |
| 05 Het Affiche | https://taspinar.github.io/obgym-design-lab/concepts/concept-05/ |
| 06 Voetenwerk | https://taspinar.github.io/obgym-design-lab/concepts/concept-06/ |
| 07 The Art of Movement | https://taspinar.github.io/obgym-design-lab/concepts/art-of-movement/ |
| 08 The Fight Blueprint | https://taspinar.github.io/obgym-design-lab/concepts/fight-blueprint/ |
| 09 The Evolution of a Fighter | https://taspinar.github.io/obgym-design-lab/concepts/evolution-of-a-fighter/ |
| 10 Rhythm of the Fight | https://taspinar.github.io/obgym-design-lab/concepts/rhythm-of-the-fight/ |
| 11 One Corner. One Family. | https://taspinar.github.io/obgym-design-lab/concepts/one-corner-one-family/ |
| 12 Beyond Impact | https://taspinar.github.io/obgym-design-lab/concepts/beyond-impact/ |
| 13 The Art of Fighting | https://taspinar.github.io/obgym-design-lab/concepts/art-of-fighting/ |
| 14 Cinematic Anime | https://taspinar.github.io/obgym-design-lab/concepts/cinematic-anime/ |
| 15 Manga | https://taspinar.github.io/obgym-design-lab/concepts/manga/ |
| 16 Minimalistisch Anime | https://taspinar.github.io/obgym-design-lab/concepts/minimal-anime/ |
| Twee versies naast elkaar | https://taspinar.github.io/obgym-design-lab/compare/ |
| Anime-testomgeving | https://taspinar.github.io/obgym-design-lab/anime-lab/ |
| Manga-intro, los | https://taspinar.github.io/obgym-design-lab/concepts/manga/intro/ |

## Documentatie
- [Projectbrief](docs/PROJECT_BRIEF.md)
- [Analyse van obgym.nl](docs/CURRENT_WEBSITE_ANALYSIS.md)
- [Analyse van jidai.nl](docs/JIDAI_DESIGN_ANALYSIS.md)
- [Creatief onderzoek](docs/CREATIVE_RESEARCH.md)
- [De eerste zes concepten](docs/DESIGN_CONCEPTS.md)
- [De zeven aanvullende concepten](docs/DESIGN_CONCEPTS_ROUND2.md)
- [Vergelijking van alle dertien](docs/CONCEPT_COMPARISON_ALL.md) (ronde 1: [zes concepten](docs/CONCEPT_COMPARISON.md))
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
  index.html            doorverwijzing naar ontwerp 14
  overzicht/            Design Gallery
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
