// Kwaliteitscontrole voor de gallery, de vergelijkingspagina en alle zestien concepten.
// Lokaal: npm test — tegen GitHub Pages: BASE_URL=https://taspinar.github.io/obgym-design-lab/ npm test
import { test, expect } from '@playwright/test';

const ROUND1 = ['concept-01', 'concept-02', 'concept-03', 'concept-04', 'concept-05', 'concept-06'];
const ROUND2 = ['art-of-movement', 'fight-blueprint', 'evolution-of-a-fighter', 'rhythm-of-the-fight', 'one-corner-one-family', 'beyond-impact', 'art-of-fighting'];
const ROUND3 = ['cinematic-anime', 'manga', 'minimal-anime'];
const BLUEPRINT = ['manga', 'minimal-anime']; // ontwerp 14 heeft de blauwdruk op verzoek niet meer
const LIVE = ['cinematic-anime']; // groeit naar de definitieve versie: echte links, e-mailadres en voorwaarden van de site
const CONCEPTS = [...ROUND1, ...ROUND2, ...ROUND3];
const IDS = ['top', 'over', 'omar', 'aanbod', 'jeugd', 'volwassenen', 'personal-training', 'rooster', 'tarieven', 'ervaringen', 'proefles', 'contact'];
const FACTS = ['Omar Bouaali', 'Train Hard. Fight Easy.', '18:00', '19:00', '20:30', '11:00', '12:00', '13:30', '€35', '€45', '€100', 'Achterom 1', '2631 KE', 'Jeugdfonds', 'Kamali Abali', 'Taoufik El Bojaddaini', 'Joesefien S.', 'Sander Blom', 'Boaz', 'Ahmet Taspinar'];
const VIEWPORTS = { mobiel: { width: 390, height: 844 }, klein: { width: 360, height: 740 }, tablet: { width: 768, height: 1024 }, desktop: { width: 1440, height: 900 } };

function watch(page) {
  const problems = [];
  page.on('console', m => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
  page.on('pageerror', e => problems.push('pageerror: ' + e.message));
  page.on('requestfailed', r => problems.push('requestfailed: ' + r.url()));
  page.on('response', r => { if (r.status() >= 400) problems.push(`http ${r.status()}: ${r.url()}`); });
  const own = new URL(test.info().project.use.baseURL).origin;
  page.on('request', r => {
    const u = new URL(r.url());
    if (!['data:', 'blob:', 'about:'].includes(u.protocol) && u.origin !== own) problems.push('extern verzoek: ' + r.url());
  });
  return problems;
}

async function scrollThrough(page) {
  await page.evaluate(async () => {
    const step = innerHeight * 0.8;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); }
    scrollTo(0, 0);
  });
}

test.describe('gallery', () => {
  test('toont alle concepten, noindex en werkende links', async ({ page }) => {
    const problems = watch(page);
    await page.goto('overzicht/');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.locator('h1')).toHaveCount(1);
    for (const c of CONCEPTS) await expect(page.locator(`a[href*="concepts/${c}/"]`).first()).toBeVisible();
    await expect(page.getByText(/niet de officiële website/i).first()).toBeVisible();
    await scrollThrough(page);
    expect(problems).toEqual([]);
  });
  for (const [name, vp] of Object.entries(VIEWPORTS)) {
    test(`geen horizontale scroll (${name})`, async ({ page }) => {
      await page.setViewportSize(vp);
      await page.goto('overzicht/');
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    });
  }
});

test('het hoofdadres toont het overzicht niet en stuurt door naar ontwerp 14', async ({ page, request }) => {
  const html = await (await request.get('./')).text();
  expect(html).toMatch(/noindex/);
  expect(html).not.toMatch(/overzicht|compare|anime-lab|gallery|design lab/i);
  expect(html.match(/concepts\/[a-z0-9-]+\//g).every(m => m === 'concepts/cinematic-anime/')).toBe(true);
  await page.goto('./');
  await page.waitForURL(/concepts\/cinematic-anime\/$/);
  await expect(page.locator('h1')).toHaveCount(1);
});

test.describe('vergelijken', () => {
  test('twee concepten naast elkaar, wisselen en naar een onderdeel springen', async ({ page }) => {
    const problems = watch(page);
    await page.goto('compare/');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('iframe')).toHaveCount(2);
    await page.selectOption('#kies-a', 'concept-04');
    await page.selectOption('#kies-b', 'art-of-fighting');
    await expect(page.locator('#frame-a')).toHaveAttribute('src', /concepts\/concept-04\//);
    await expect(page.locator('#frame-b')).toHaveAttribute('src', /concepts\/art-of-fighting\//);
    await expect(page.frameLocator('#frame-b').locator('h1')).toHaveCount(1);
    await expect(page.frameLocator('#frame-b').locator('.oblab-bar')).toHaveCount(0); // geen dubbele strook
    await page.getByRole('button', { name: 'Rooster' }).click();
    await expect.poll(() => page.frameLocator('#frame-a').locator('html').evaluate(() => scrollY)).toBeGreaterThan(200);
    await page.waitForTimeout(400);
    expect(problems).toEqual([]);
  });
  for (const [name, vp] of Object.entries(VIEWPORTS)) {
    test(`geen horizontale scroll (${name})`, async ({ page }) => {
      await page.setViewportSize(vp);
      await page.goto('compare/');
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    });
  }
});

for (const c of CONCEPTS) {
  test.describe(c, () => {
    const url = `concepts/${c}/`;

    test('laadt zonder fouten, alleen eigen bronnen', async ({ page }) => {
      const problems = watch(page);
      await page.goto(url);
      await scrollThrough(page);
      await page.waitForTimeout(400);
      expect(problems).toEqual([]);
    });

    test('structuur, feiten en demo-regels', async ({ page }) => {
      await page.goto(url);
      await expect(page.locator('html')).toHaveAttribute('lang', 'nl');
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
      await expect(page.locator('h1')).toHaveCount(1);
      for (const id of [...IDS, ...(ROUND1.includes(c) ? [] : ['filosofie', 'sponsoren']), ...(BLUEPRINT.includes(c) ? ['blauwdruk'] : [])]) await expect(page.locator(`#${id}`), `#${id}`).toHaveCount(1);
      await expect(page.locator('footer')).not.toHaveCount(0);
      const text = (await page.locator('body').innerText()).replace(/\s+/g, ' ').toLowerCase();
      for (const f of FACTS) expect(text, `feit ontbreekt: ${f}`).toContain(f.toLowerCase());
      const html = await page.content();
      if (LIVE.includes(c)) {
        expect(text).toContain('maandelijks opzegbaar');
        for (const h of ['https://wa.me/31643966286?text=', 'tel:+31643966286', 'mailto:ob-gym@hotmail.com', 'https://instagram.com/obgym.official', 'https://www.google.com/maps/search/']) await expect(page.locator(`a[href^="${h}"]`).first(), h).toBeAttached();
        for (const a of await page.locator('a[target="_blank"]').all()) await expect(a).toHaveAttribute('rel', /noopener/);
      } else {
        expect(text).not.toContain('maandelijks opzegbaar');
        expect(html).not.toMatch(/wa\.me|href="tel:|href="mailto:|hotmail/i);
      }
      expect(await page.locator('img:not([alt])').count()).toBe(0);
      if (!LIVE.includes(c)) await expect(page.locator('[data-demo="whatsapp"]').first()).toBeAttached();
      // Design Lab-strook met weg terug naar de gallery
      if (LIVE.includes(c)) {
        // ziet eruit als de definitieve site: geen strook, geen verwijzing naar het Design Lab
        await expect(page.locator('.oblab-bar')).toHaveCount(0);
        expect(html).not.toMatch(/lab\.js|experimenteel|design lab|cinematic anime/i);
      } else {
        await expect(page.locator('.oblab-bar .oblab-back')).toBeVisible();
        await expect(page.locator('.oblab-bar')).toContainText(/niet de officiële website|Experimenteel/i);
      }
    });

    test('afbeeldingen zijn geladen', async ({ page }) => {
      await page.goto(url);
      // Lazy afbeeldingen laden pas in beeld: forceer laden en wacht per afbeelding op het resultaat.
      const broken = await page.evaluate(() => Promise.all([...document.images].map(i => {
        i.loading = 'eager';
        const done = () => (i.naturalWidth === 0 ? i.src : null);
        return i.complete ? done() : new Promise(r => { i.onload = i.onerror = () => r(done()); });
      })).then(list => list.filter(Boolean)));
      expect(broken).toEqual([]);
    });

    test('demo-laag: demoknop opent uitleg en verstuurt niets', async ({ page }) => {
      test.skip(LIVE.includes(c), 'echte links; de demolaag zit hier alleen nog op het aanmeldformulier');
      await page.goto(url);
      const btn = page.locator('[data-demo="whatsapp"]:visible').first();
      await btn.scrollIntoViewIfNeeded();
      await btn.click();
      await expect(page.locator('dialog.oblab-dialog')).toBeVisible();
      await expect(page.locator('dialog.oblab-dialog')).toContainText('Demonstratie');
      await page.keyboard.press('Escape');
      await expect(page.locator('dialog.oblab-dialog')).toBeHidden();
      expect(page.url()).toContain(c);
    });

    test('proefles-CTA zichtbaar in eerste scherm op mobiel', async ({ page }) => {
      await page.setViewportSize(VIEWPORTS.mobiel);
      await page.goto(url);
      await page.waitForTimeout(600);
      const visible = await page.evaluate(sel => [...document.querySelectorAll(sel)].some(el => {
        const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight && s.visibility !== 'hidden' && +s.opacity > 0.5;
      }), LIVE.includes(c) ? 'a[href^="https://wa.me/"]' : '[data-demo="whatsapp"]');
      expect(visible).toBe(true);
    });

    for (const [name, vp] of Object.entries(VIEWPORTS)) {
      test(`geen horizontale scroll (${name})`, async ({ page }) => {
        await page.setViewportSize(vp);
        await page.goto(url);
        await scrollThrough(page);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
      });
    }

    test('navigatie: ankers werken op desktop', async ({ page }) => {
      await page.setViewportSize(VIEWPORTS.desktop);
      await page.goto(url);
      const hrefs = await page.locator('nav a[href^="#"]:visible').evaluateAll(as => [...new Set(as.map(a => a.getAttribute('href')))]);
      expect(hrefs.length).toBeGreaterThanOrEqual(4);
      for (const h of hrefs) if (h.length > 1) await expect(page.locator(h), `doel ${h}`).toHaveCount(1);
    });

    test('mobiel menu is te openen en bevat links', async ({ page }) => {
      await page.setViewportSize(VIEWPORTS.mobiel);
      await page.goto(url);
      const toggle = page.locator('button[aria-expanded][aria-controls]:visible, nav button[aria-expanded]:visible, header button[aria-expanded]:visible').first();
      await expect(toggle).toBeVisible();
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      await expect(page.locator('nav a[href="#rooster"]:visible, a[href="#rooster"]:visible').first()).toBeVisible();
    });

    test('reduced motion: inhoud is zichtbaar', async ({ browser }) => {
      const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: VIEWPORTS.desktop, baseURL: test.info().project.use.baseURL });
      const page = await ctx.newPage();
      await page.goto(url);
      await page.waitForTimeout(500);
      const hidden = await page.evaluate(ids => ids.filter(id => {
        const el = document.getElementById(id); if (!el) return true;
        const h = el.querySelector('h1,h2,h3') || el;
        const s = getComputedStyle(h);
        return +s.opacity < 0.9 || s.visibility === 'hidden';
      }), IDS);
      expect(hidden).toEqual([]);
      const running = await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity).length);
      expect(running).toBe(0);
      await ctx.close();
    });

    test('zonder JavaScript is de inhoud leesbaar', async ({ browser }) => {
      const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: test.info().project.use.baseURL });
      const page = await ctx.newPage();
      await page.goto(url);
      for (const id of ['rooster', 'tarieven', 'ervaringen']) {
        const op = await page.locator(`#${id}`).evaluate(el => { const h = el.querySelector('h2,h3') || el; const s = getComputedStyle(h); return s.visibility === 'hidden' ? 0 : +s.opacity; });
        expect(op, id).toBeGreaterThan(0.9);
      }
      await ctx.close();
    });
  });
}

test.describe('anime: testomgeving en losse intro', () => {
  test('ontwerp 14: pakketten, sponsoren, huisregels en documenten van de site', async ({ page }) => {
    const problems = watch(page);
    await page.goto('concepts/cinematic-anime/');
    await expect(page.locator('#tarieven .pack')).toHaveCount(4);
    await expect(page.locator('#tarieven .pack a[href^="https://wa.me/"]')).toHaveCount(4);
    await expect(page.locator('#tarieven .pack.is-pick')).toContainText('Maandabonnement');
    await expect(page.locator('#jeugdfonds a[href^="https://jeugdfondssportencultuur.nl/"]')).toHaveCount(1);
    await expect(page.locator('#sponsoren .sponsors > li')).toHaveCount(5);
    await expect(page.locator('#sponsoren .sponsors img')).toHaveCount(2);
    await expect(page.locator('a[href="./lid-worden/"]').first()).toBeAttached();
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
    for (const f of ['algemene-voorwaarden-ob-gym.pdf', 'ob-gym-inschrijfformulier.pdf']) {
      const r = await page.request.get(new URL(await page.locator(`footer a[href$="${f}"]`).getAttribute('href'), page.url()).href);
      expect(r.status(), f).toBe(200);
      expect(r.headers()['content-type'], f).toContain('pdf');
    }
    const open = page.locator('footer [data-open="huisregels"]');
    await open.scrollIntoViewIfNeeded();
    await open.click();
    const dlg = page.locator('dialog#huisregels');
    await expect(dlg).toBeVisible();
    await expect(dlg.locator('h3')).toHaveCount(6);
    await expect(dlg).toContainText('Geen buitenschoenen op de mat.');
    await page.keyboard.press('Escape');
    await expect(dlg).toBeHidden();
    expect(problems).toEqual([]);
  });

  for (const [slug, scenes] of [['personal-training', 3], ['sponsoren', 4], ['lid-worden', 3]]) {
    test(`ontwerp 14, pagina ${slug}: laadt zonder fouten, met straal, voortgang en getekende Omar`, async ({ page }) => {
      const problems = watch(page);
      await page.setViewportSize(VIEWPORTS.desktop);
      await page.goto(`concepts/cinematic-anime/${slug}/`);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('.nav a[aria-current="page"]')).toHaveCount(1);
      await expect(page.locator('main [data-scene]')).toHaveCount(scenes);
      await expect(page.locator('.oblab-bar')).toHaveCount(0);
      expect(await page.content()).not.toMatch(/lab\.js|experimenteel|design lab|cinematic anime/i);
      await scrollThrough(page);
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await expect(page.locator('.beam.is-built')).toHaveCount(1);
      await expect(page.locator('.beam-nodes .node.on')).toHaveCount(scenes);
      await expect(page.locator('.tl-ticks i')).toHaveCount(scenes);
      await expect(page.locator('.mini.ready')).toHaveCount(1);
      expect(await page.evaluate(() => [...document.querySelectorAll('.head, [data-rise]')].filter(e => e.offsetParent && !e.classList.contains('in')).length)).toBe(0);   // de Omar voor het andere schermformaat is verborgen
      // elke link naar de startpagina of een andere pagina van het ontwerp bestaat
      const hrefs = await page.locator('a[href^="../"]').evaluateAll(as => [...new Set(as.map(a => a.href.split('#')[0]))]);
      for (const h of hrefs) expect((await page.request.get(h)).status(), h).toBe(200);
      const broken = await page.evaluate(() => [...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.src));
      expect(broken).toEqual([]);
      expect(problems).toEqual([]);
    });
    for (const [name, vp] of Object.entries(VIEWPORTS)) {
      test(`ontwerp 14, pagina ${slug}: geen horizontale scroll (${name})`, async ({ page }) => {
        await page.setViewportSize(vp);
        await page.goto(`concepts/cinematic-anime/${slug}/`);
        await scrollThrough(page);
        // één getekende Omar per pagina: naast de titel op een smal scherm, in de kolom ernaast op een breed
        await expect(page.locator('.page-top .mini:visible')).toHaveCount(1);
        await expect(page.locator(vp.width < 900 ? '.title-row .mini-title' : '.head-split > .mini')).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
      });
    }
  }

  test('ontwerp 14: aanmeldformulier controleert de invoer en verstuurt niets', async ({ page }) => {
    const sent = [];
    page.on('request', r => { if (r.method() !== 'GET') sent.push(r.url()); });
    await page.goto('concepts/cinematic-anime/lid-worden/');
    const form = page.locator('form[data-signup]');
    await expect(form.locator('[data-guard]')).toBeHidden();
    await form.locator('button[type="submit"]').click();
    await expect(form.locator('[data-form-error]')).toContainText('velden vragen nog aandacht');
    await expect(form.locator('[data-form-done]')).toBeHidden();
    // voor een kind: andere teksten en de ouder of verzorger tekent mee
    await form.getByText('Mijn kind').click();
    await expect(form.locator('[data-guard]')).toBeVisible();
    await expect(form.locator('legend').nth(1)).toHaveText('Gegevens van je kind');
    await expect(form.locator('[name="naam_ouder_verzorger"]')).toHaveAttribute('required', '');
    for (const [n, v] of Object.entries({ voornaam: 'Test', achternaam: 'Persoon', geboortedatum: '2016-05-04', adres: 'Teststraat 1', postcode: '1234 AB', woonplaats: 'Nootdorp', telefoon: '0600000000', email: 'test@example.com', naam_ouder_verzorger: 'Test Ouder', handtekening_ouder: 'Test Ouder', naam_lid: 'Test Persoon', handtekening: 'Test Ouder' })) await form.locator(`[name="${n}"]`).fill(v);
    await form.locator('[name="abonnement"]').selectOption({ index: 2 });
    await form.locator('[name="startdatum"]').fill(await form.locator('[name="startdatum"]').getAttribute('min'));
    for (const n of ['gezondheid_verklaring', 'akkoord_huisregels', 'akkoord_algemene_voorwaarden']) await form.locator(`[name="${n}"]`).check();
    await form.locator('button[type="submit"]').click();
    await expect(form.locator('[data-form-error]')).toBeHidden();
    await expect(form.locator('[data-form-done]')).toBeVisible();
    await expect(form.locator('[data-form-done]')).toContainText('niet verstuurd');
    expect(page.url()).not.toContain('?');
    expect(page.url()).toContain('lid-worden');
    expect(sent).toEqual([]);
  });

  test('ontwerp 14: de agenda voor personal training laadt pas na een klik', async ({ page }) => {
    await page.route('https://calendly.com/**', r => r.fulfill({ contentType: 'text/html', body: '<p>agenda</p>' }));
    const ext = [];
    page.on('request', r => { if (r.url().includes('calendly')) ext.push(r.url()); });
    await page.goto('concepts/cinematic-anime/personal-training/');
    await scrollThrough(page);
    expect(ext).toEqual([]);
    await page.locator('a[data-embed]').click();
    const frame = page.locator('iframe.agenda-frame');
    await expect(frame).toHaveAttribute('src', /^https:\/\/calendly\.com\/ob-gym\/60min/);
    await expect(frame).toHaveAttribute('title', 'Boek een personal training sessie');
    expect(page.url()).toContain('personal-training');
  });

  test('ontwerp 14: op de tekentafel toont één combinatie in twaalf beelden, die samen in één scherm passen', async ({ page }) => {
    const problems = watch(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('concepts/cinematic-anime/');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.locator('#tekentafel').scrollIntoViewIfNeeded();
    const frames = page.locator('#tekentafel .frames > li');
    await expect(frames).toHaveCount(12);
    await expect(page.locator('#tekentafel figcaption')).toHaveCount(0);
    await expect(page.locator('#tekentafel button')).toHaveCount(0);
    await expect(page.locator('#tekentafel svg.dw')).toHaveCount(12);
    await expect(page.locator('#tekentafel .is-hit')).toHaveCount(5);
    await expect(page.locator('#tekentafel .dw-hit')).toHaveCount(5);
    await expect(page.locator('#tekentafel .dw-title').last()).toHaveText(/Rust\s*Blad 12\/12/i);
    await expect(page.locator('#tekentafel .dw-title').nth(6)).toHaveText(/Rust\s*Blad 7\/12/i);   // rusthouding midden in de combinatie
    const grid = await page.locator('#tekentafel .frames').evaluate(el => {
      const r = el.getBoundingClientRect();
      return { h: r.height, cols: getComputedStyle(el).gridTemplateColumns.split(' ').length };
    });
    expect(grid.cols).toBe(4);
    expect(grid.h).toBeLessThanOrEqual(800 - 96);
    expect(await page.locator('#tekentafel canvas').first().evaluate(c => c.toDataURL().length)).toBeGreaterThan(2000);
    expect(problems).toEqual([]);
  });

  for (const [name, path, heading] of [['testomgeving', 'anime-lab/', 'Anime Lab'], ['losse Manga-intro', 'concepts/manga/intro/', null]]) {
    test(`${name} laadt zonder fouten, noindex, alleen eigen bronnen`, async ({ page, baseURL }) => {
      const errors = []; const foreign = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('request', (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith(new URL(baseURL).origin)) foreign.push(r.url()); });
      const res = await page.goto(path);
      expect(res.status()).toBe(200);
      await page.waitForTimeout(1500);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
      await expect(page.locator('h1')).toHaveCount(1);
      if (heading) await expect(page.locator('h1')).toContainText(heading);
      expect(errors, errors.join('\n')).toEqual([]);
      expect(foreign, foreign.join('\n')).toEqual([]);
    });
  }

  test('Manga-intro: geforceerd afspelen is over te slaan met Escape', async ({ page }) => {
    await page.goto('concepts/manga/?intro=1');
    const skip = page.getByRole('button', { name: /sla intro over/i });
    await expect(skip).toBeVisible({ timeout: 8000 });
    await page.keyboard.press('Escape');
    await expect(skip).toBeHidden({ timeout: 3000 });
    await expect(page.locator('h1')).toBeVisible();
  });
});
