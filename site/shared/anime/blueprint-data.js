// OB Gym — Animated Fight Blueprint: de uitleg per techniek.
// Documentatie: docs/ANIME_ENGINE.md, hoofdstuk 6.
//
// Per techniek: titel, korte omschrijving, één inleidende zin en de stappen waarop de
// animatie stilstaat. Per stap de genummerde aantekeningen.
//
//   frame  index van het frame in de spritesheet waarop de animatie stopt
//   at     [x, y] het lichaamsdeel, in spritepixels t.o.v. het manifest-anker van de animatie
//          (x vanaf `ax`, y vanaf de grond `ay`; negatieve y = omhoog). Zelfde conventie als
//          `hit` in het manifest, dus onafhankelijk van schaal, spiegeling en uitlijning.
//   m      [x, y] het midden van het genummerde rondje, in dezelfde coördinaten
//   check  true = nieuwe tekst, nog te controleren door Omar (het onderdeel toont dat)
//
// Regel voor de teksten: alleen beschrijven wat in dat getekende frame te zien is, in
// gewone taal voor iemand die nog nooit gekickbokst heeft.

export const CHECK_LABEL = 'Nog te controleren door Omar';

export const TECHNIQUES = {
  jab: {
    anim: 'jab',
    title: 'Jab',
    sub: 'directe stoot met de voorste hand',
    intro: 'De jab is een rechte stoot met je voorste hand: kort heen en meteen weer terug.',
    steps: [
      {
        frame: 0,
        title: 'Uitgangshouding',
        notes: [
          { n: 1, at: [-6, -252], m: [-62, -284], text: 'De achterste hand zit bij de kin.', check: true },
          { n: 2, at: [67, -235], m: [108, -264], text: 'De voorste hand staat klaar, iets voor je lichaam.', check: true },
          { n: 3, at: [52, -87], m: [104, -100], text: 'De voeten staan uit elkaar en de knieën zijn licht gebogen. Zo sta je stevig.', check: true },
        ],
      },
      {
        frame: 2,
        title: 'De stoot raakt',
        notes: [
          { n: 1, at: [12, -272], m: [42, -300], text: 'De blik gaat naar het doel, niet naar de eigen vuist.', check: true },
          { n: 2, at: [-8, -250], m: [-62, -284], text: 'De achterste hand blijft bij de kin: dekking terwijl de andere hand stoot.', check: true },
          { n: 3, at: [74, -246], m: [96, -204], text: 'De stotende arm gaat recht naar voren.', check: true },
        ],
      },
      {
        frame: 7,
        title: 'Terug in de dekking',
        notes: [
          { n: 1, at: [-18, -254], m: [-68, -286], text: 'De achterste hand is al die tijd bij de kin gebleven.', check: true },
          { n: 2, at: [68, -236], m: [108, -264], text: 'De stotende hand komt meteen terug voor je lichaam.', check: true },
        ],
      },
    ],
  },

  teep: {
    anim: 'teep',
    title: 'Teep',
    sub: 'voorwaartse trap',
    intro: 'De teep is een voorwaartse trap: je duwt met je voet recht naar voren.',
    steps: [
      {
        frame: 1,
        title: 'Knie omhoog',
        notes: [
          { n: 1, at: [93, -197], m: [136, -188], text: 'De knie komt eerst omhoog. Pas daarna strekt het been.', check: true },
          { n: 2, at: [3, -14], m: [-45, -42], text: 'Je staat op één been. Dat been heet het standbeen.', check: true },
        ],
      },
      {
        frame: 2,
        title: 'De trap raakt',
        notes: [
          { n: 1, at: [13, -274], m: [44, -300], text: 'De blik blijft op het doel.', check: true },
          { n: 2, at: [-7, -247], m: [-52, -276], text: 'De handen blijven hoog terwijl je trapt.', check: true },
          { n: 3, at: [145, -224], m: [150, -272], text: 'Het been strekt recht naar voren. De voetzool wijst naar het doel.', check: true },
        ],
      },
      {
        frame: 7,
        title: 'Terug in de uitgangshouding',
        notes: [
          { n: 1, at: [55, -253], m: [10, -286], text: 'De handen zijn nog steeds hoog.', check: true },
          { n: 2, at: [133, -12], m: [172, -46], text: 'De voet komt terug naar de grond. Je staat weer op twee voeten.', check: true },
        ],
      },
    ],
  },

  middlekick: {
    anim: 'middlekick',
    title: 'Middle kick',
    sub: 'ronde trap naar het middel',
    intro: 'De middle kick is een ronde trap op buikhoogte: het been komt van opzij.',
    steps: [
      {
        frame: 2,
        title: 'Knie omhoog',
        notes: [
          { n: 1, at: [32, -199], m: [78, -246], text: 'De knie komt eerst omhoog.', check: true },
          { n: 2, at: [-5, -9], m: [-52, -36], text: 'Je gewicht staat op het standbeen: het been waarop je staat.', check: true },
        ],
      },
      {
        frame: 4,
        title: 'De trap raakt',
        notes: [
          { n: 1, at: [109, -205], m: [125, -158], text: 'Het been komt van opzij, ongeveer op buikhoogte.', check: true },
          { n: 2, at: [12, -180], m: [62, -118], text: 'De heup draait in: het bovenlichaam staat nu zijwaarts.', check: true },
          { n: 3, at: [-4, -10], m: [-52, -36], text: 'De standvoet staat naar buiten gedraaid: de tenen wijzen weg van het doel.', check: true },
        ],
      },
      {
        frame: 7,
        title: 'Terug in de uitgangshouding',
        notes: [
          { n: 1, at: [50, -241], m: [8, -272], text: 'De handen zijn terug in de dekking.', check: true },
          { n: 2, at: [120, -11], m: [158, -44], text: 'Het been komt terug. Je staat weer stevig op twee voeten.', check: true },
        ],
      },
    ],
  },

  highkick: {
    anim: 'highkick',
    title: 'High kick',
    sub: 'ronde trap naar het hoofd',
    intro: 'De high kick is dezelfde ronde trap als de middle kick, maar dan op hoofdhoogte.',
    steps: [
      {
        frame: 3,
        title: 'Knie hoog',
        notes: [
          { n: 1, at: [4, -249], m: [34, -284], text: 'Eén hand blijft bij het gezicht.', check: true },
          { n: 2, at: [57, -223], m: [100, -240], text: 'De knie komt hoog op, tot boven de heup.', check: true },
          { n: 3, at: [-56, -166], m: [-72, -122], text: 'De andere arm zwaait omlaag. De armen helpen bij de balans.', check: true },
        ],
      },
      {
        frame: 4,
        title: 'De trap raakt',
        notes: [
          { n: 1, at: [193, -288], m: [177, -244], text: 'De voet komt tot hoofdhoogte.', check: true },
          { n: 2, at: [30, -195], m: [86, -164], text: 'Hier zie je Omar van achteren: de heup is helemaal doorgedraaid.', check: true },
          { n: 3, at: [3, -11], m: [50, -40], text: 'De standvoet is meegedraaid: Omar draait op de bal van zijn voet.', check: true },
        ],
      },
      {
        frame: 7,
        title: 'Terug in de uitgangshouding',
        notes: [
          { n: 1, at: [47, -248], m: [5, -280], text: 'De handen zijn terug in de dekking.', check: true },
          { n: 2, at: [131, -11], m: [168, -44], text: 'Het been komt terug. Beide voeten staan weer op de grond.', check: true },
        ],
      },
    ],
  },

  uppercut: {
    anim: 'uppercut',
    title: 'Uppercut',
    sub: 'stoot van onder naar boven',
    intro: 'De uppercut is een stoot van onder naar boven. Je ziet Omar hier van opzij.',
    steps: [
      {
        frame: 1,
        title: 'Iets door de knieën',
        notes: [
          { n: 1, at: [51, -233], m: [92, -262], text: 'Eén hand blijft bij de kin.', check: true },
          { n: 2, at: [41, -146], m: [92, -160], text: 'De stotende vuist begint laag, bij de heup.', check: true },
          { n: 3, at: [58, -93], m: [105, -100], text: 'Je zakt iets door de knieën.', check: true },
        ],
      },
      {
        frame: 4,
        title: 'De stoot gaat omhoog',
        notes: [
          { n: 1, at: [76, -285], m: [115, -264], text: 'De vuist gaat van onder naar boven. De arm blijft gebogen.', check: true },
          { n: 2, at: [38, -256], m: [98, -218], text: 'De andere hand blijft bij de kin.', check: true },
          { n: 3, at: [49, -91], m: [100, -100], text: 'De benen strekken weer. De beweging komt uit de benen, niet alleen uit de arm.', check: true },
        ],
      },
      {
        frame: 7,
        title: 'Terug in de uitgangshouding',
        notes: [
          { n: 1, at: [45, -248], m: [90, -276], text: 'Eén hand zit nog steeds bij de kin.', check: true },
          { n: 2, at: [49, -91], m: [100, -100], text: 'De knieën blijven licht gebogen.', check: true },
        ],
      },
    ],
  },
};

// De foto uit The Fight Blueprint. Coördinaten in fotopixels (1066 × 1600), overgenomen uit
// de SVG van dat ontwerp. Deze drie teksten en de slotzin zijn bestaand en goedgekeurd.
export const PHOTO = {
  src: 'omar-kleur.jpg',
  w: 1066,
  h: 1600,
  alt: 'Omar Bouaali tijdens een training bij OB Gym',
  title: 'Wat je op de foto ziet',
  caption: 'Omar tijdens een training. De cijfers wijzen aan wat je op de foto ziet; het is geen meting.',
  closing: 'Dit zijn de dingen waar Omar in de les op let, en die hij je rustig uitlegt.',
  notes: [
    { n: 1, at: [455, 362], m: [600, 240], text: 'De blik gaat naar het doel, niet naar de eigen handschoen.' },
    { n: 2, at: [262, 478], m: [122, 380], text: 'De achterste handschoen blijft bij de kin: dekking terwijl de andere hand stoot.' },
    { n: 3, at: [604, 760], m: [694, 996], text: 'De stotende arm gaat recht naar voren.' },
  ],
};

export const TECHNIQUE_ORDER = ['jab', 'teep', 'middlekick', 'highkick', 'uppercut'];

export default TECHNIQUES;
