# Build brief, round 2 — seven additional concepts

Read `docs/BUILD_BRIEF.md` first: every rule there still applies (files, relative
URLs, demo layer, fonts, accessibility, reduced motion, progressive enhancement,
performance, verification with screenshots you actually inspect, short report).
This file only lists what is different in round 2.

## Context
Round 1 produced six concepts (`site/concepts/concept-01` … `concept-06`). The
owner and the client then wrote six more creative directions together, plus a
combined seventh. You build ONE of those seven. They must stay clearly different
from each other and from round 1. Look at the round-1 gallery previews in
`site/gallery/previews/` so you do not repeat one of them.

Your concept description is a creative starting point, not a pixel spec: make it
stronger, but keep its fundamental identity. English concept names, short slogans
and graphic labels are allowed where they add to the identity; all main content is
Dutch, informal "je".

## Hard lessons from round 1
1. **Do not draw human bodies in code.** No stick figures, mannequins, articulated
   skeletons or hand-coded silhouettes: the client judged those "very bad".
   Show movement with abstract paths, arcs, pivot marks, diagrams, footprints,
   notation, typography — and with the two real photos of Omar.
2. **Photography is scarce.** The briefs ask for premium sports photography,
   documentary photos, training video. None of that exists. The only people
   photos are `assets/img/omar-kleur.jpg` (Omar throwing a punch, warm side light)
   and `assets/img/omar-bw.jpg` (Omar smiling, wrapping his hands). Open both and
   study them. You may crop, mask, duotone, make monochrome, repeat, overlay
   graphics that genuinely follow what is in the photo. Never stretch them beyond
   ~560 px wide on desktop. No stock, no AI-generated people, no children in
   images, no grey "photo placeholder" boxes. The concept must stand on its own
   graphics today and simply get better when real photos arrive.
3. **Graphics over photos are illustrative.** If you draw a trajectory or pivot
   mark over a photo it must match what is visibly happening, and nothing may be
   presented as a measurement or analysis result. No invented numbers, speeds,
   angles-as-data, heart rates, scores or member statistics.
4. **Effects of training are philosophy, not claims.** Use the wording in
   `site/shared/CONTENT.md` (section "Trainingsfilosofie") and the member quotes.

## Folder and ids
Your folder is `site/concepts/<slug>/` (slug given in your prompt). Same files as
round 1. `shared/lab.js` already knows your slug.

Required ids: all round-1 ids — `#top` (only `<h1>`), `#over`, `#omar`, `#aanbod`,
`#jeugd`, `#volwassenen`, `#personal-training`, `#rooster`, `#tarieven`,
`#ervaringen`, `#proefles`, `#contact`, a `<footer>` — plus two new ones:
`#filosofie` (training philosophy) and `#sponsoren` (the five sponsor names from
CONTENT.md, text only, small and calm, near the end). `#proefles` also carries the
"aanmelden" route (`data-demo="aanmelden"`).

The practical sections (rooster, tarieven) must keep your identity without
becoming complicated: a parent must read the times and prices in five seconds.
Keep real `<table>` or list semantics.

## Motion
Scroll-linked motion is allowed in this round where your concept asks for it, but:
60 fps on a mid-range phone, only transform/opacity/stroke properties, nothing that
hijacks or slows native scrolling, no autoplaying sound ever, everything paused
off-screen, and a complete still version under `prefers-reduced-motion`. Any
looping motion needs a visible pause control or must stop within 5 seconds.

## Tests your page must pass
`tests/site.spec.js` will run the same checks as round 1 against your folder: no
console errors or failed/external requests; one `h1`; all ids above; these facts
present in the visible text: Omar Bouaali, "Train Hard. Fight Easy." (any letter
case), 18:00, 19:00, 20:30, 11:00, 12:00, 13:30, €35, €45, €100, Achterom 1,
2631 KE, Jeugdfonds, and the six member names; no "maandelijks opzegbaar"; no
`wa.me`, `tel:`, `mailto:`; every `img` has `alt`; a visible
`[data-demo="whatsapp"]` inside the first mobile viewport (390×844); no horizontal
scroll at 360, 390, 768, 1440; nav anchors resolve; a mobile menu toggle with
`aria-expanded` (and `aria-controls`) that reveals a link to `#rooster`; under
reduced motion every section heading is visible and no infinite animation runs;
without JavaScript rooster, tarieven and ervaringen are readable. Also add
`<link rel="icon" href="../../favicon.svg" type="image/svg+xml">`.

Aim for Lighthouse mobile 100 accessibility: every form control labelled, no
`aria-label` on plain `<p>`/`<div>`, visible text contained in the accessible name
of links and buttons.
