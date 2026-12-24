// OB Gym — Manga: screentone-filter.
// Zet een tekening om naar drie drukkleuren: inkt, papier en (optioneel) rood; middentonen worden
// een puntraster (halftone) in plaats van vlak grijs. De tekening zelf verandert niet: alleen de
// kleuren worden teruggebracht. Wordt gedeeld door de pagina (panelen) en de intro.

const INK = 13, RED = [230, 0, 18];
const cache = new Map();
// De sprites zijn klein (± 300 px): minder raster, zodat gezicht en contouren leesbaar blijven.
const SPRITE_TONE = { t1: 76, t2: 122, period: 3.2 };
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * @param {CanvasImageSource} img
 * @param {{key?:string, sx?:number, sy?:number, sw?:number, sh?:number, scale?:number, red?:boolean,
 *          t1?:number, t2?:number, period?:number, invert?:boolean}} [o]
 * @returns {HTMLCanvasElement}
 */
export function tone(img, o = {}) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const { sx = 0, sy = 0, sw = iw - sx, sh = ih - sy, scale = 1, red = true, t1 = 64, t2 = 150, period = 4.4 } = o;
  const key = o.key ? [o.key, sx, sy, sw, sh, scale, red, t1, t2, period].join('|') : null;
  if (key && cache.has(key)) return cache.get(key);
  const cv = document.createElement('canvas');
  const w = cv.width = Math.max(1, Math.round(sw * scale)), h = cv.height = Math.max(1, Math.round(sh * scale));
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  const data = g.getImageData(0, 0, w, h), p = data.data;
  const P = period * Math.max(1, scale * 0.8), half = P / 2, soft = 9;
  const K = Math.SQRT1_2;
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i += 4) {
      if (!p[i + 3]) continue;
      const r = p[i], gr = p[i + 1], b = p[i + 2];
      const lum = 0.299 * r + 0.587 * gr + 0.114 * b;
      if (red && r > 118 && r > gr * 1.8 && r > b * 1.6) { p[i] = RED[0]; p[i + 1] = RED[1]; p[i + 2] = RED[2]; continue; }
      let a; // inktdekking 0..1
      if (lum <= t1 - soft) a = 1;
      else if (lum >= t2 + soft) a = 0;
      else {
        const dens = clamp01((t2 - lum) / (t2 - t1)) * 0.72 + 0.06;
        let u = ((x + y) * K) % P, v = ((x - y) * K) % P;
        if (v < 0) v += P;
        u -= half; v -= half;
        const d = Math.sqrt(u * u + v * v);
        a = clamp01(half * 1.3 * Math.sqrt(dens) - d + 0.5);
        if (lum < t1 + soft) a = Math.max(a, (t1 + soft - lum) / (2 * soft));   // zachte rand naar vol zwart
        else if (lum > t2 - soft) a *= (t2 + soft - lum) / (2 * soft);          // zachte rand naar wit
      }
      const c = 255 - (255 - INK) * a;
      p[i] = p[i + 1] = p[i + 2] = c;
    }
  }
  g.putImageData(data, 0, 0);
  if (key) cache.set(key, cv);
  return cv;
}

/** Eén frame uit een spritestrip, getoond op `scale` keer de bronmaat (drempelen ná het opschalen geeft scherpe randen). */
export function toneFrame(sprites, name, index, opts = {}) {
  const def = sprites.manifest.animations[name];
  return tone(sprites.images[name], { key: 'f:' + name + ':' + index, sx: index * def.w, sy: 0, sw: def.w, sh: def.h, ...SPRITE_TONE, ...opts });
}

/**
 * Een sprites-object (zelfde vorm als loadSprites() teruggeeft) waarvan de strips pas bij eerste
 * gebruik in screentone worden omgezet. Te geven aan `new Actor(canvas, tonedSprites(sprites))`.
 */
export function tonedSprites(sprites, opts = {}) {
  const images = {};
  for (const name of Object.keys(sprites.images)) {
    let cv = null;
    Object.defineProperty(images, name, { enumerable: true, get: () => cv || (cv = tone(sprites.images[name], { key: 's:' + name, ...SPRITE_TONE, ...opts })) });
  }
  return { ...sprites, images };
}

export function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Afbeelding niet geladen: ' + url));
    img.src = url;
  });
}
