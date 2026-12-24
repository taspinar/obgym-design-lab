# Build brief, round 3 — three animated anime designs

Read `docs/BUILD_BRIEF.md` and `docs/BUILD_BRIEF_ROUND2.md` first: their rules on
files, relative URLs, the demo layer (`shared/lab.js`, `data-demo`), self-hosted
OFL fonts, accessibility, performance, required section ids (round 2 list,
including `#filosofie` and `#sponsoren`), facts from `site/shared/CONTENT.md` and
the test suite all still apply. This file lists what is different in round 3.

## What changed
The client supplied an anime character of trainer Omar Bouaali as sprite sheets.
Round 3 adds three designs that **really move**: Omar is an animated character on
the page, performing kickboxing combinations with anime effects synchronised to
the hits. A static page with pictures and text is a failure.

The round-2 rule "do not draw human bodies in code" stays: you never draw Omar
yourself. You only use the supplied sprites through the shared engine. The two
real photos of Omar may be used where they fit — in particular in the Fight
Blueprint section, where the photo version and the animated version explain the
same thing — but never side by side with the animated character in the hero.

## Shared foundation — use it, do not fork it
- `site/shared/anime/sprites/` + `manifest.json`: animations `idle`, `welcome`,
  `jab`, `uppercut`, `teep`, `middlekick`, `highkick`; stills `face`, `fullbody`,
  `highkick-still`, `turn-front`, `turn-threequarter`, `turn-side`, `turn-back`.
- `site/shared/anime/engine.js`: `loadSprites`, `Actor`, `Director`.
- `site/shared/anime/effects.js`: `Effects`, presets.
- Reference: `docs/ANIME_ENGINE.md`. Try things in the lab page `site/anime-lab/`.

Import them as ES modules with relative URLs (`../../shared/anime/engine.js`).
If the engine lacks something you need, build it in your own `script.js` on top
of the public API; do not edit the shared files (three builders work in parallel).
Report what you missed so it can be moved into the engine afterwards.

## Things to know about the sprites
- Source resolution is low: a figure is about 300 px tall. Showing Omar at
  420–560 px tall is fine; much larger gets soft. Prefer effects, cropping and
  composition over sheer size. For big close-ups use the stills (`face` is 900 px).
- All sheets are frontal/three-quarter, except `uppercut` (side view): the view
  changes when it plays. Use it deliberately (as a cut, a panel change, a flash)
  or leave it out of automatic combinations.
- The kick sheets step around the supporting foot; the engine anchors the foot.
- `idle` barely moves; the engine adds subtle breathing.
- The logo on the shirt and the star on the shorts are small and imperfect in the
  sprite frames. Do not zoom the animated sprite far enough to make that the
  subject; do not "fix" the drawings.
- Never recolour skin, never distort proportions. Filters allowed: the engine's
  `mono`, `ink`, `silhouette`, and cropping.

## Behaviour required in all three
- Omar performs automatic combinations, alternating with idle and the inviting
  `welcome` gesture (use `Director`). The page shows, as text, which technique is
  being performed (and that text is not announced on every change: no aria-live
  spam; `aria-live="off"` or a visually updated label only).
- Effects are synchronised to the impact keyframes via `Effects.bind`.
- A visible control to pause/resume the animation and, where effects are strong,
  to reduce them ("Rustiger"). Persist for the session.
- `prefers-reduced-motion`: no automatic combinations, no shake/flash/particles;
  Omar stands in a still pose; one explicit button may play a single combination.
  The test suite requires: every section heading visible, and **no animation with
  infinite iterations running** (check `document.getAnimations()`), so do not use
  infinite CSS animations under reduced motion.
- Navigation and call-to-actions stay usable at all times: effects never cover or
  move them, nothing blocks scrolling, the WhatsApp CTA is visible in the first
  mobile viewport (390×844) from the first paint (the test waits 600 ms).
- Performance: canvas work pauses off-screen; no layout shift when the sprites
  load (reserve the stage size in CSS with `aspect-ratio`); sprites for animations
  that are not in the first combination may load lazily. Aim for Lighthouse mobile
  ≥ 90 performance, 100 accessibility. Canvas elements need `role="img"` with an
  `aria-label`, or `aria-hidden="true"` next to a text alternative.
- Without JavaScript: show a still of Omar (`<img>` of a still inside `<noscript>`
  or as the default that the script replaces) and all content.
- Flashing: never more than three flashes per second, never a full-viewport white
  flash.

## Content
Same facts and required sections as round 2. Omar's biography verbatim. The six
member quotes verbatim with names. Dutch main text; Japanese onomatopoeia and
short English labels are allowed as graphic elements when they are `aria-hidden`
or have a Dutch text alternative. Do not present the drawn character as a photo
or as evidence of anything; caption it once as "getekende versie van trainer Omar
Bouaali" (or similar).

## Build on what the client liked in the existing thirteen designs
The client reviewed all thirteen designs and named the elements below as good.
The three anime designs must be built from them: **not a generic anime site that
ignores the lab.** Study each named design in the browser AND in its source before
you design (open the page, scroll it, read its `style.css` and `script.js`).

| Source | Folder | What the client liked |
|---|---|---|
| Design 01 De Ronde | `site/concepts/concept-01/` | colour palette, typography, overall look. Main reference for graphic identity. |
| Design 07 The Art of Movement | `site/concepts/art-of-movement/` | the continuous line that guides the visitor through the site |
| Design 08 The Fight Blueprint | `site/concepts/fight-blueprint/` | the numbered annotations on the photo with plain technical explanation ("Wat je op de foto ziet": 1 de blik gaat naar het doel, niet naar de eigen handschoen; 2 de achterste handschoen blijft bij de kin: dekking terwijl de andere hand stoot; 3 de stotende arm gaat recht naar voren. "Dit zijn de dingen waar Omar in de les op let, en die hij je rustig uitlegt.") |
| Design 09 The Evolution of a Fighter | `site/concepts/evolution-of-a-fighter/` | the progress bar at the top |
| Design 11 One Corner. One Family. | `site/concepts/one-corner-one-family/` | the moving, continuous lines (ropes) |
| Design 13 The Art of Fighting | `site/concepts/art-of-fighting/` | palette, typography, lines, informative explanation, composition, coherence between graphics and content. Second main reference for overall quality. |

Rules for using them:
- Do not put every element in every design. Each variant makes **deliberate
  choices** that fit its character; your prompt says which ones are yours.
- The principles run through the **whole page** — offer, explanation, trainer,
  trial lesson, section transitions — not only the hero.
- A line is never only decoration: it guides (shows where you are and what comes
  next), connects (graphics to content) and reacts (to scroll and to Omar's
  strikes). Combine it with scroll-driven animation, the anime effects, moving
  geometric shapes and section transitions.
- A subtle scroll-progress indicator, styled for your variant.
- You may copy and adapt code from those designs into your own folder (same
  repository, same author). Do not edit the originals.

## Shared component: Animated Fight Blueprint
`site/shared/anime/blueprint.js` (+ `blueprint.css`), documented in
`docs/ANIME_ENGINE.md`. It plays a technique as animation, stops on the relevant
keyframes, shows numbered annotations on the relevant body parts with connector
lines to the explanation, and lets the visitor replay it, step through it and
play it slowed down. It also has a photo mode with the three annotations of the
real photo from The Fight Blueprint. Every one of the three designs has a section
built on it (`id="blauwdruk"`), themed through its CSS custom properties. The
explanation texts live in `site/shared/anime/blueprint-data.js`; texts that are
new carry the flag "nog te controleren door Omar" and the component shows that.

## Document your reuse
End your report with a table: for each of 01, 07, 08, 09, 11, 13 — what you
reused, what you adapted, what you combined, or "not used, because …".
