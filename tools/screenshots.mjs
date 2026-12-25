// Maakt de previews voor de gallery en de volledige screenshots voor docs/.
// Gebruik: node tools/serve.mjs &  en daarna  node tools/screenshots.mjs [basis-URL]
import { chromium } from '@playwright/test';
// Optioneel: --only=slug1,slug2 om alleen bepaalde pagina's opnieuw te maken.
const args = process.argv.slice(2);
const BASE = args.find(a => !a.startsWith('--')) || 'http://localhost:4173/obgym-design-lab/';
const only = (args.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const SLUGS = ['concept-01', 'concept-02', 'concept-03', 'concept-04', 'concept-05', 'concept-06', 'art-of-movement', 'fight-blueprint', 'evolution-of-a-fighter', 'rhythm-of-the-fight', 'one-corner-one-family', 'beyond-impact', 'art-of-fighting', 'cinematic-anime', 'manga', 'minimal-anime'];
const pages = [['gallery', 'overzicht/'], ['compare', 'compare/'], ...SLUGS.map(s => [s, `concepts/${s}/`])].filter(p => !only.length || only.includes(p[0]));
const browser = await chromium.launch();

async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.7) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); }
    scrollTo(0, 0);
  });
  await page.waitForTimeout(500);
}

for (const [name, path] of pages) {
  for (const [label, vp] of [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }], ['tablet', { width: 768, height: 1024 }]]) {
    // 1. Eerste scherm zoals een bezoeker het ziet (voor de gallery-previews): de Design Lab-strook weggelaten.
    if (!['gallery', 'compare'].includes(name) && label !== 'tablet') {
      const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await page.goto(BASE + path, { waitUntil: 'networkidle' });
      await page.addStyleTag({ content: '.oblab-bar{display:none!important}' });
      await page.waitForTimeout(3500);
      await page.screenshot({ path: `site/gallery/previews/${name}-${label}.jpg`, type: 'jpeg', quality: 82 });
      await ctx.close();
    }
    // 2. Volledige pagina in eindtoestand (reduced motion) voor de documentatie.
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    await settle(page);
    await page.screenshot({ path: `docs/screenshots/${name}-${label}.jpg`, type: 'jpeg', quality: 72, fullPage: true });
    await ctx.close();
  }
  console.log('klaar:', name);
}
await browser.close();
