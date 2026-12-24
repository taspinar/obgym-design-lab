// De zes bewegingstekens. Viewbox 160×144, start altijd op x=16 (de doorlopende lijn).
const R = n => Math.round(n * 10) / 10;
const pol = (c, r, deg) => [R(c[0] + r * Math.cos(deg * Math.PI / 180)), R(c[1] - r * Math.sin(deg * Math.PI / 180))];
// boog rond draaipunt, van hoek a0 naar a1 (wiskundige graden, y omhoog); tekenrichting volgt a0→a1
function arc(c, r, a0, a1) {
  const [x0, y0] = pol(c, r, a0), [x1, y1] = pol(c, r, a1);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0, sweep = a1 < a0 ? 1 : 0;
  return `M${x0} ${y0}A${r} ${r} 0 ${large} ${sweep} ${x1} ${y1}`;
}
export const BAR = { x0: 48, x1: 140, y: 132 };
export const G = {
  jab: {
    naam: 'Jab', sub: 'voorste hand, recht',
    s: [16, 50], i: [116, 50], path: 'M16 50L116 50',
    ret: 'M116 50C92 62 44 62 16 50',
    p: [72, 104], rot: [-1, -1, 0], arcD: arc([72, 104], 17, 200, 150), bal: [0.5, 0.62],
  },
  directe: {
    naam: 'Directe', sub: 'achterste hand, recht',
    s: [16, 50], i: [146, 50], path: 'M16 50L146 50',
    ret: 'M146 50C116 64 48 64 16 50',
    p: [44, 104], arcD: arc([44, 104], 17, 200, 40), bal: [0.36, 0.76],
  },
  hoek: {
    naam: 'Hoek', sub: 'korte boog, gebogen arm',
    s: [16, 76], i: [108, 54], path: 'M16 76A58 58 0 0 1 108 54',
    ret: 'M108 54C92 78 44 88 16 76',
    p: [68, 104], arcD: arc([68, 104], 17, 200, 85), bal: [0.5, 0.6],
  },
  lowkick: {
    naam: 'Low kick', sub: 'lage, stijgende boog',
    s: [16, 76], i: [144, 52], path: 'M16 76C52 92 104 86 144 52',
    ret: 'M144 52C112 58 56 56 16 76',
    p: [84, 108], arcD: arc([84, 108], 17, 200, 25), bal: [0.5, 0.72],
  },
  teep: {
    naam: 'Teep', sub: 'knie omhoog, dan recht vooruit',
    s: [16, 100], i: [144, 48], path: 'M16 100C20 68 36 48 62 48L144 48',
    ret: 'M144 48C108 60 58 66 16 100',
    p: [64, 108], arcD: arc([64, 108], 17, 200, 165), bal: [0.5, 0.56],
  },
  knie: {
    naam: 'Knie', sub: 'steil naar voren en omhoog',
    s: [16, 96], i: [112, 20], path: 'M16 96C52 94 90 72 112 20',
    ret: 'M112 20C80 40 40 66 16 96',
    p: [60, 108], arcD: arc([60, 108], 17, 200, 130), bal: [0.5, 0.66],
  },
};
export const ORDER = ['jab', 'directe', 'hoek', 'lowkick', 'teep', 'knie'];

const bx = t => R(BAR.x0 + (BAR.x1 - BAR.x0) * t);
/* opts: cls, title (toegankelijke naam; anders aria-hidden), mini (geen balans/terugkeer), extra (svg-inhoud), draft (baan nog niet getekend) */
export function glyph(k, o = {}) {
  const g = G[k];
  const a11y = o.title ? `role="img" aria-label="${o.title}"` : 'aria-hidden="true" focusable="false"';
  const bar = o.mini ? '' : `<g class="g-bar"><path d="M${BAR.x0} ${BAR.y}H${BAR.x1}M${BAR.x0} ${BAR.y - 4}v8M${BAR.x1} ${BAR.y - 4}v8"/><path class="g-from" d="M${bx(g.bal[0])} ${BAR.y - 4}v8"/><rect class="g-mark" x="${R(bx(g.bal[1]) - 2)}" y="${BAR.y - 6}" width="4" height="12" rx="1" data-from="${bx(g.bal[0])}" data-to="${bx(g.bal[1])}"/></g>`;
  const ret = o.mini ? '' : `<path class="g-ret" d="${g.ret}"/>`;
  return `<svg class="glyph glyph--${k}${o.mini ? ' glyph--mini' : ''}${o.cls ? ' ' + o.cls : ''}" viewBox="0 0 160 ${o.h || (o.mini ? 124 : 144)}" ${a11y}>${bar}<path class="g-arc" pathLength="1" d="${g.arcD}"/><circle class="g-pivot" cx="${g.p[0]}" cy="${g.p[1]}" r="${o.mini ? 6 : 5}"/>${ret}<path class="g-path" pathLength="1" d="${g.path}"/>${o.extra || ''}<circle class="g-start" cx="${g.s[0]}" cy="${g.s[1]}" r="4.5"/><circle class="g-impact" cx="${g.i[0]}" cy="${g.i[1]}" r="5"/></svg>`;
}
