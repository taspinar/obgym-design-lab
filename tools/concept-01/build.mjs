// Bouwt index.html uit index.tpl.html + gegenereerde SVG-fragmenten.
import { readFileSync, writeFileSync } from 'node:fs';
const OUT = new URL('../../site/concepts/concept-01/index.html', import.meta.url).pathname;
const TPL = new URL('./index.tpl.html', import.meta.url);

const f = n => +n.toFixed(2);
const P = (c, r, deg) => { const a = (deg - 90) * Math.PI / 180; return [f(c + r * Math.cos(a)), f(c + r * Math.sin(a))]; };
const arc = (c, r, a0, a1) => {
  if (a1 - a0 >= 359.9) a1 = a0 + 359.9;
  const [x0, y0] = P(c, r, a0), [x1, y1] = P(c, r, a1);
  return `M${x0} ${y0}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`;
};
const ticks = (c, n, r0, r1, rLong, every, attr = i => '') => {
  let s = '';
  for (let i = 0; i < n; i++) {
    const long = i % every === 0;
    const [x0, y0] = P(c, long ? rLong : r0, i * 360 / n), [x1, y1] = P(c, r1, i * 360 / n);
    s += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}"${long ? ' class="t-long"' : ''}${attr(i)}/>`;
  }
  return s;
};

/* ---------- Les als ring: één rondje klok = 60 minuten ---------- */
function lessonRing(total, phases, rounds) {
  const c = 190, R = 118, LAP = 24, V = 380;
  const segs = (m0, m1) => { // splitst op de lapgrens (60 min)
    const out = [];
    let a = m0;
    while (a < m1 - 1e-6) {
      const lap = Math.floor(a / 60 + 1e-6);
      const b = Math.min(m1, (lap + 1) * 60);
      out.push({ r: R - lap * LAP, a0: (a - lap * 60) * 6, a1: (b - lap * 60) * 6 });
      a = b;
    }
    return out;
  };
  let s = `<svg class="ring ring-lesson" viewBox="0 0 ${V} ${V}" aria-hidden="true" focusable="false">`;
  s += `<g class="ticks">${ticks(c, 60, 150, 156, 146, 5)}</g>`;
  s += `<circle class="track" cx="${c}" cy="${c}" r="${R}"/>`;
  if (total > 60) s += `<path class="track" d="${arc(c, R - LAP, 0, (total - 60) * 6)}"/>`;
  let d = 0;
  const G = 0.45; // ruimte tussen fasen, in minuten
  phases.forEach((ph, i) => {
    const m0 = ph.from * total + (i ? G : 0), m1 = ph.to * total - (i < phases.length - 1 ? G : 0);
    if (ph.kind === 'rounds') {
      const g = total > 60 ? 1.5 : 1.3, w = (m1 - m0 - (rounds - 1) * g) / rounds;
      for (let k = 0; k < rounds; k++) {
        const a = m0 + k * (w + g);
        segs(a, a + w).forEach(q => { s += `<path class="ph ph-rounds fade" style="--d:${f(d)}s" d="${arc(c, q.r, q.a0, q.a1)}"/>`; });
        if (k < rounds - 1) segs(a + w + 0.25, a + w + g - 0.25).forEach(q => { s += `<path class="ph ph-gap fade" style="--d:${f(d + .05)}s" d="${arc(c, q.r, q.a0, q.a1)}"/>`; });
        d += 0.09;
      }
    } else {
      segs(m0, m1).forEach(q => {
        s += `<path class="ph ph-${ph.kind} draw" pathLength="1" style="--d:${f(d)}s" d="${arc(c, q.r, q.a0, q.a1)}"/>`;
        d += 0.35;
      });
    }
    // nummer
    const mid = ph.mark ?? (ph.from + ph.to) / 2 * total;
    const lap = Math.floor(mid / 60 + 1e-6);
    const [x, y] = ph.at ? P(c, ph.at[0], ph.at[1]) : P(c, lap ? R - LAP - 30 : 172, (mid - lap * 60) * 6);
    s += `<g class="num"><circle cx="${x}" cy="${y}" r="12"/><text x="${x}" y="${y}" dy=".35em">${i + 1}</text></g>`;
  });
  // start/eind-markering bovenaan
  const [sx0, sy0] = P(c, R - (total > 60 ? LAP + 12 : 12), 0), [sx1, sy1] = P(c, R + 12, 0);
  s += `<line class="start" x1="${sx0}" y1="${sy0}" x2="${sx1}" y2="${sy1}"/>`;
  s += `<text class="big" x="${c}" y="${c}" dy=".1em">${total}</text><text class="unit" x="${c}" y="${c + 44}">minuten</text>`;
  return s + '</svg>';
}
const jeugdRing = lessonRing(60, [
  { kind: 'warm', from: 0, to: .2 }, { kind: 'tech', from: .2, to: .5 },
  { kind: 'rounds', from: .5, to: .88 }, { kind: 'cool', from: .88, to: 1 }], 4);
const volwRing = lessonRing(90, [
  { kind: 'warm', from: 0, to: .17 }, { kind: 'tech', from: .17, to: .5 },
  { kind: 'rounds', from: .5, to: .9, mark: 52 }, { kind: 'cool', from: .9, to: 1, at: [94, 197] }], 6);

/* ---------- Personal training: geen vaste plek op de klok ---------- */
function ptRing() {
  const c = 190, V = 380, R = 118;
  let s = `<svg class="ring ring-pt" viewBox="0 0 ${V} ${V}" aria-hidden="true" focusable="false">`;
  s += `<g class="ticks">${ticks(c, 60, 150, 156, 146, 5)}</g>`;
  s += `<circle class="track" cx="${c}" cy="${c}" r="${R}"/>`;
  [[20, 62], [150, 192], [265, 307]].forEach(([a0, a1], i) => {
    s += `<path class="pt-ghost fade" style="--d:${i * .15}s" d="${arc(c, R, a0, a1)}"/>`;
  });
  s += `<text class="big" x="${c}" y="${c}" dy=".1em">1:1</text><text class="unit" x="${c}" y="${c + 44}">met Omar</text>`;
  return s + '</svg>';
}

/* ---------- Weekwijzerplaten: 12-uursklok, binnenring jeugd, buitenring volwassenen ---------- */
function dayDial(short, j, v) {
  const c = 200, V = 400, RV = 116, RJ = 92;
  const ang = h => (h % 12) * 30;
  const span = ([a, b]) => { const a0 = ang(a); let a1 = ang(b); if (a1 <= a0) a1 += 360; return [a0, a1]; };
  const fmt = h => `${String(Math.floor(h)).padStart(2, '0')}:${h % 1 ? '30' : '00'}`;
  let s = `<svg class="ring ring-day" viewBox="0 0 ${V} ${V}" aria-hidden="true" focusable="false">`;
  s += `<g class="ticks">${ticks(c, 12, 131, 137, 127, 3)}</g>`;
  s += `<circle class="track" cx="${c}" cy="${c}" r="${RV}"/><circle class="track" cx="${c}" cy="${c}" r="${RJ}"/>`;
  const [j0, j1] = span(j), [v0, v1] = span(v);
  s += `<path class="arc-j draw" pathLength="1" d="${arc(c, RJ, j0, j1)}"/><path class="arc-j-in draw" pathLength="1" d="${arc(c, RJ, j0 + 2.2, j1 - 2.2)}"/>`;
  s += `<path class="arc-v draw" pathLength="1" style="--d:.35s" d="${arc(c, RV, v0, v1)}"/>`;
  [j[0], j[1], v[1]].forEach(h => {
    const a = ang(h), sn = Math.sin(a * Math.PI / 180), [x, y] = P(c, sn > .3 || sn < -.3 ? 146 : 154, a);
    const anchor = sn > .3 ? 'start' : sn < -.3 ? 'end' : 'middle';
    s += `<text class="time" style="text-anchor:${anchor}" x="${x}" y="${y}" dy=".35em">${fmt(h)}</text>`;
  });
  s += `<text class="day" x="${c}" y="${c}" dy=".36em">${short}</text>`;
  return s + '</svg>';
}

/* ---------- Hero: live wijzerplaat ---------- */
function heroDial() {
  const c = 230, V = 460, R = 184;
  let s = `<svg class="ring ring-live" viewBox="0 0 ${V} ${V}" aria-hidden="true" focusable="false">`;
  s += `<g class="ticks" id="live-ticks">${ticks(c, 60, 212, 220, 206, 5)}</g>`;
  s += `<circle class="track" cx="${c}" cy="${c}" r="${R}"/>`;
  s += `<circle class="prog" id="live-prog" cx="${c}" cy="${c}" r="${R}" pathLength="1000" transform="rotate(-90 ${c} ${c})" stroke-dasharray="0 1000"/>`;
  s += `<line class="start" x1="${c}" y1="${c - R - 12}" x2="${c}" y2="${c - R + 12}"/>`;
  return s + '</svg>';
}

/* ---------- Rondeklok ---------- */
function timerRing() {
  const c = 200, V = 400, RW = 158, RR = 132;
  let s = `<svg class="ring ring-timer" viewBox="0 0 ${V} ${V}" aria-hidden="true" focusable="false">`;
  s += `<g class="ticks">${ticks(c, 60, 184, 191, 179, 5)}</g>`;
  s += `<circle class="track track-w" cx="${c}" cy="${c}" r="${RW}"/><circle class="track track-r" cx="${c}" cy="${c}" r="${RR}"/>`;
  s += `<circle class="prog-w" id="t-work" cx="${c}" cy="${c}" r="${RW}" pathLength="1000" transform="rotate(-90 ${c} ${c})" stroke-dasharray="0 1000"/>`;
  s += `<circle class="prog-r" id="t-rest" cx="${c}" cy="${c}" r="${RR}" pathLength="1000" transform="rotate(-90 ${c} ${c})" stroke-dasharray="0 1000"/>`;
  s += `<line class="start" x1="${c}" y1="${c - RW - 13}" x2="${c}" y2="${c - RR + 8}"/>`;
  s += `<g id="t-ten-w" class="ten"><line x1="${c}" y1="${c - RW - 13}" x2="${c}" y2="${c - RW + 13}"/></g>`;
  s += `<g id="t-ten-r" class="ten" transform="rotate(300 ${c} ${c})"><line x1="${c}" y1="${c - RR - 8}" x2="${c}" y2="${c - RR + 8}"/></g>`;
  return s + '</svg>';
}

/* ---------- Omar: 15+ jaar op de klok ---------- */
function yearsRing() {
  const c = 110, V = 220, R = 88;
  let s = `<svg class="ring ring-years" viewBox="0 0 ${V} ${V}" aria-hidden="true" focusable="false">`;
  const step = 20; // 15 jaren x 20° = 300°, de rest blijft open: de "+"
  for (let i = 0; i < 15; i++) s += `<path class="yr draw" pathLength="1" style="--d:${f(i * .05)}s" d="${arc(c, R, i * step + 2, (i + 1) * step - 2)}"/>`;
  s += `<path class="yr-plus" d="${arc(c, R, 302, 356)}"/>`;
  s += `<text class="big" x="${c}" y="${c}" dy=".3em">15+</text>`;
  return s + '</svg>';
}

const parts = {
  JEUGD_RING: jeugdRing, VOLW_RING: volwRing, PT_RING: ptRing(),
  DIAL_MA: dayDial('ma', [18, 19], [19, 20.5]), DIAL_WO: dayDial('wo', [18, 19], [19, 20.5]), DIAL_ZO: dayDial('zo', [11, 12], [12, 13.5]),
  HERO_DIAL: heroDial(), TIMER_RING: timerRing(), YEARS_RING: yearsRing(),
};
let html = readFileSync(TPL, 'utf8');
for (const [k, v] of Object.entries(parts)) {
  if (!html.includes(`{{${k}}}`)) console.warn('ongebruikt:', k);
  html = html.replaceAll(`{{${k}}}`, v);
}
const left = html.match(/\{\{[A-Z_]+\}\}/g);
if (left) throw new Error('onbekend: ' + left);
writeFileSync(OUT, html);
console.log('ok', html.length);
