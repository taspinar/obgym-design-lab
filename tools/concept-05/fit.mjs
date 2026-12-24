// Meet elke .fit-regel met de echte fonts en bak --r (font-size in cqw) in index.html
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const file = new URL('../../site/concepts/concept-05/index.html', import.meta.url).pathname;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:4205/obgym-design-lab/concepts/concept-05/');
await p.evaluate(async () => { await Promise.all([document.fonts.load('100px Anton'), document.fonts.load('900 100px Archivo'), document.fonts.load('500 100px Archivo')]); await document.fonts.ready; });
const rs = await p.evaluate(() => [...document.querySelectorAll('.fit')].map(el => {
  el.style.fontSize = '100px'; const r = document.createRange(); r.selectNodeContents(el);
  const w = r.getBoundingClientRect().width; el.style.fontSize = ''; return +(100 / w * 100 * 0.992).toFixed(2);
}));
let i = 0; let s = fs.readFileSync(file, 'utf8');
s = s.replace(/(class="fit[^"]*" style="--r:)[\d.]+/g, (m, a) => a + rs[i++]);
if (i !== rs.length) throw new Error(`mismatch ${i} ${rs.length}`);
fs.writeFileSync(file, s); console.log(rs.join(' ')); await b.close();
