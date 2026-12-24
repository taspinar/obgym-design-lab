// Legt een volledige-pagina-screenshot in kolommen naast elkaar, om hem in één oogopslag te beoordelen.
// Gebruik: node tools/contact-sheet.mjs <in.jpg> <uit.jpg> [kolomhoogte=2400] [schaal=0.5]
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const [src, out, colH = '2400', scale = '0.5'] = process.argv.slice(2);
const b64 = readFileSync(src).toString('base64');
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
await page.setContent(`<body style="margin:0;background:#888"><img id="i" src="data:image/jpeg;base64,${b64}"></body>`);
const { w, h } = await page.evaluate(() => { const i = document.getElementById('i'); return { w: i.naturalWidth, h: i.naturalHeight }; });
const H = +colH, s = +scale, n = Math.ceil(h / H);
await page.setContent(`<body style="margin:0;background:#888;display:flex;gap:6px;width:max-content">${Array.from({ length: n }, (_, k) =>
  `<div style="width:${w * s}px;height:${H * s}px;background:url(data:image/jpeg;base64,${b64}) 0 ${-k * H * s}px / ${w * s}px auto no-repeat #fff"></div>`).join('')}</body>`);
await page.setViewportSize({ width: Math.ceil(n * (w * s + 6)), height: Math.ceil(H * s) });
await page.screenshot({ path: out, type: 'jpeg', quality: 78 });
await browser.close();
console.log(out, `${n} kolommen`, `${w}x${h}`);
