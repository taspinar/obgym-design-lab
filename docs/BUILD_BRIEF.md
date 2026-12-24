# Build brief — shared rules for every concept prototype

You are building ONE of six fundamentally different website prototypes for OB Gym,
a kickboxing school in Nootdorp (NL) run by one trainer, Omar Bouaali. The six are
shown side by side in a Design Gallery so the owner can choose a creative direction.

## The design principle (why this project exists)
The owner admires jidai.nl. What makes that site work is not its look but its method:
**one sentence about the company generates every graphic**, the graphics carry real
information (remove one and information is lost), colour has a fixed meaning, real
material replaces illustration, and motion only explains. Your concept applies that
method to OB Gym's own world. It must NOT look like jidai.nl (no teal-on-ink, no path
bundles, no kanji, no drawing-table grid).

Test every graphic you make: could another gym use it unchanged? Does removing it
lose information? Is it understandable when still, on a phone, and without colour?

## Who must feel welcome
1. Adults who have never done a martial art (primary). 2. Parents choosing a school
for a child up to 14. 3. Existing kickboxers. OB Gym is professional *and* familial:
respect, discipline, perseverance, personal growth, technique, belonging, personal
attention. It is NOT an aggressive fight gym. Originality may never cost clarity or trust.

Banned clichés: flames, grunge/scratch textures, neon glows, blood/sweat macho copy,
"beast mode"-style slogans, stock photos, AI-generated people, a centred hero with
two pill buttons over a darkened photo, rows of identical icon cards, fade-up-on-scroll
as the only motion, invented numbers or claims.

## Content
`site/shared/CONTENT.md` is the single source of facts (Dutch). Read it first and use
it verbatim where it says so. All visible copy is Dutch, informal "je". You may write
short connecting copy in the concept's voice, but never new facts.

## Files (touch nothing outside your concept folder)
`site/concepts/concept-0N/index.html`, `style.css`, `script.js`, optional `fonts/`,
`img/` (your own SVGs). One long page is fine. Do not edit `site/shared/*`,
`site/assets/*`, other concepts, or anything outside this repository. Do not run git
commands that change state. Never touch the existing OB Gym repository.

Technical rules:
- Plain HTML, CSS and vanilla JS. No frameworks, no CDN, no external requests at all.
- **Only relative URLs** (`../../assets/img/omar-bw.jpg`, `../../shared/lab.js`,
  `./style.css`). The site is served from `/obgym-design-lab/` on GitHub Pages.
- `<html lang="nl">`, `<meta name="viewport" content="width=device-width, initial-scale=1">`,
  `<meta name="robots" content="noindex, nofollow">`,
  `<title>OB Gym — {concept name} (experimenteel ontwerp)</title>`, a meta description.
- Include `<script src="../../shared/lab.js" defer></script>`. It prepends a 36px
  black "Design Lab" strip above your page (static, scrolls away) and handles the demo
  layer: use `data-demo="whatsapp|aanmelden|pt|bellen|instagram|route"` on links/buttons
  and `data-demo-form` on forms. No `wa.me`, `tel:`, `mailto:` or real form actions.
- Fonts: self-host, max 3 families, OFL-licensed. Get them with
  `npm pack @fontsource-variable/<name>` (or `@fontsource/<name>`) in your scratch
  directory, copy only the latin (and latin-ext if needed) woff2 files into `fonts/`,
  write your own `@font-face` with `font-display: swap`, preload the one used in the hero.
  Add a `fonts/LICENSES.md` listing each family and its licence.

## Required sections and ids (tests rely on these ids)
`#top` (hero, contains the only `<h1>`), `#over` (intro to OB Gym), `#omar`,
`#aanbod` (training offer) with inside or right after it `#jeugd`, `#volwassenen`,
`#personal-training`, then `#rooster`, `#tarieven`, `#ervaringen` (all six quotes,
verbatim, with names), `#proefles` (trial lesson + sign-up: what to bring, WhatsApp
CTA, a short demo form with `data-demo-form`), `#contact`, and a `<footer>`.
A `<nav>` reaches these on desktop and on mobile (a real, keyboard-operable mobile
menu). The primary action everywhere is "Gratis proefles via WhatsApp"
(`data-demo="whatsapp"`); it must be visible in the first viewport on mobile and
reachable at any scroll position (in the nav or a sticky element). The order of
sections may follow your concept's story.

## Quality bar
- Responsive at 360, 390, 768, 1024, 1440 and 1920 px. No horizontal scrolling. The
  Omar photos are 1066 px wide: never stretch them full-bleed on desktop.
- Accessibility: one `<h1>`, logical heading order, landmark elements, a skip link,
  visible focus styles, text contrast ≥ 4.5:1 (≥ 3:1 for large text), tap targets
  ≥ 44 px, everything operable by keyboard, `aria-*` on custom widgets, decorative
  SVG `aria-hidden`, informative SVG with a text alternative, real `<table>` or list
  semantics for the schedule and prices.
- `prefers-reduced-motion: reduce`: show the final state, no looping or scroll-driven
  motion, interactions still work.
- Progressive enhancement: add a `js` class to `<html>` in an inline script before
  hiding anything for animation; without JS all content is visible.
- Performance: animate only transform/opacity/stroke-dashoffset where possible, use
  IntersectionObserver, pause anything off-screen, cap canvas DPR at 2, `loading="lazy"`
  and explicit `width`/`height` on images below the fold, no layout shift.
- At least one substantial interaction that is unique to your concept and carries its
  idea (specified in your concept brief) — it must really work, by mouse, touch and keyboard.

## Verify before you report (mandatory)
Start a server on your own port: `PORT=<your port> node tools/serve.mjs &` (kill it by
PID when done) and open `http://localhost:<port>/obgym-design-lab/concepts/concept-0N/`.
Write a small Playwright script in your scratch directory (import from the repo's
`node_modules/@playwright/test`, `chromium.launch()`), and:
1. Take screenshots at 1440×900 (viewport slices at several scroll positions AND a
   full page), 768×1024 and 390×844 (deviceScaleFactor 1). **Open the screenshots with
   the Read tool and look at them critically**: overlap, clipped text, weak hierarchy,
   empty-looking areas, unreadable contrast, broken mobile nav.
2. Collect console errors and failed requests (must be zero), check
   `document.documentElement.scrollWidth <= innerWidth` at 360 and 390.
3. Exercise the mobile menu, the demo dialog and your concept's interaction.
4. Emulate `reducedMotion: 'reduce'` and confirm content is visible and still.
Fix what you find and repeat; do at least two full look-and-fix rounds. The result
should look designed by a strong studio, not generated.

## Report back (keep it short)
What you built, the concept interaction and how to trigger it, fonts used, anything
you could not get right, and anything in the brief you deliberately deviated from.
