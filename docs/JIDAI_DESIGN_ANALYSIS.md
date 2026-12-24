# Analyse — waarom jidai.nl werkt

Bronnen: de live site (homepage, bekeken op 24 december 2026) en de broncode en
ontwerpdocumenten van de JIDAI-repository (alleen gelezen). Contrastwaarden zijn de
cijfers uit de eigen documentatie van JIDAI; ze zijn hier niet opnieuw gemeten.

## Kanttekening vooraf
In de projectvraag staat dat de grafiek van JIDAI is geïnspireerd op
Feynman-diagrammen. In de repository zelf komt die term niet voor; het motief heet
daar het **padsysteem** ("Many possible paths. One engineered outcome.", met in het
voorstel de zin "This is the path-integral moment"). De natuurkundige lezing klopt
dus als bedoeling van de maker, maar is niet als ontwerpregel vastgelegd. Voor OB
Gym maakt dat niet uit: het gaat om de methode, niet om de vorm.

## Techniek in het kort
Next.js (statische export), React, Tailwind. Geen animatie-, icoon- of
UI-bibliotheek: alle grafiek is eigen SVG of canvas, alle beweging is CSS,
IntersectionObserver en requestAnimationFrame. Gepubliceerd via GitHub Pages.

## De tien beslissingen die de site onderscheidend maken
1. **Eén zin genereert alle grafiek.** "Veel mogelijke paden, één ontworpen
   uitkomst." Het veld in de methodesectie, de tijdlijn, de procesanimatie, de
   draad langs de pagina en de afsluiting zijn dezelfde zin, steeds opnieuw getekend.
2. **Het diagram ís het proces.** Lijnen splitsen waar werk echt parallel loopt en
   komen samen waar gecontroleerd wordt. Haal de grafiek weg en er gaat informatie
   verloren.
3. **Kleur is grammatica.** Teal betekent werk of signaal, amber betekent
   uitsluitend controle, een ruit betekent dat een mens beslist. Eén accent, één
   betekenis.
4. **Bewijs vervangt illustratie.** Een echte log, echte wegendata, echte
   productschermen. Geen iconen, geen stockbeeld.
5. **De naam wordt architectuur.** 時代 staat reusachtig, afgesneden door
   sectieranden, als structuur — nooit als folklore. In de hero wordt het woord
   geschreven met dezelfde knooppunten en dezelfde controle-puls als de methode.
6. **Eén metafoor voor de lay-out: de tekentafel.** Raster, haarlijnen,
   kantlijn-annotaties en rechte hoeken volgen daaruit.
7. **Twee typografische stemmen met een vaste taak.** Zwaar, strak schreefloos zegt
   het; piepklein, wijd gespatieerd mono annoteert het (ongeveer 10:1 in schaal).
8. **De compositie geeft de grafiek een taak.** Paden laten een rustige kern vrij
   voor de boodschap en komen samen bij de ene knop.
9. **Beweging tekent of controleert, meer niet.** Ze speelt één keer, eindigt in een
   leesbare eindtoestand en toont ook wat misgaat — dat wekt vertrouwen. Er is geen
   parallax, geen scroll-koppeling en geen fade-up.
10. **Terughoudendheid is opgeschreven.** Benoemde regels ("One Signal Rule",
    "Amber Means Verify", "No Glow") en een lijst met verboden sjabloon-clichés
    houden de site samenhangend als er pagina's bij komen.

## Overige observaties
- **Compositie:** linkslijnende hero vanaf kolom twee; secties wisselen tussen
  donker ("het systeem spreekt") en papier ("de uitleg"), op betekenis en niet als
  strepen; genummerde labels ("01 / Het nieuwe tijdperk"); rijen tussen haarlijnen
  in plaats van kaarten; elke case een eigen compositie.
- **Mobiel:** het principe is opnieuw tekenen of weglaten, niet verkleinen. Het
  padveld verdwijnt op mobiel helemaal.
- **Toegankelijkheid:** semantische HTML, decoratieve grafiek verborgen voor
  schermlezers, reduced-motion toont de eindtoestand. Zwakker: geen skiplink, geen
  eigen focusstijl op alle links.
- **Les uit de eigen kritiek van JIDAI:** een betekenisvolle grafiek faalt alsnog
  als het signaal een grijs labeltje is of een puls die verdwijnt. Label het
  belangrijkste signaal permanent en zet gewone taal vóór het diagram.

## Wat we overnemen voor OB Gym — en wat niet
**Niet:** teal op inkt, padbundels, kanji, het 48px-raster. Dat zijn de antwoorden
van JIDAI, niet de methode.

**Wel, als vragen die elk concept moet beantwoorden:**
1. Welke ene zin beschrijft wat hier gebeurt?
2. Welke tekentaal heeft dit vak zelf al (klok, bewegingsstudie, affiche, vloer)?
3. Welk echt materiaal kan illustratie vervangen?
4. Welke één of twee toestanden verdienen een gereserveerde kleur?
5. Wat moet beweging uitleggen?
6. Welke clichés van de sector zijn verboden?

**Toets per grafisch element:** kan een andere sportschool het ongewijzigd
gebruiken? Gaat er informatie verloren als het weg is? Is het begrijpelijk in
stilstand, op een telefoon en zonder kleur?
