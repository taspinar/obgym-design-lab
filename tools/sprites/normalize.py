"""Normaliseert de aangeleverde anime-spritesheets van Omar.

Per sheet: achtergrond verwijderen, framenummers verwijderen, frames losknippen,
schaal gelijktrekken, standvoet uitlijnen, en wegschrijven als één horizontale
strip met transparantie plus een manifest voor de animatie-engine.

De getekende houdingen worden niet veranderd: alleen uitgesneden, geschaald en
verschoven.

Gebruik (vanuit de hoofdmap):  python3 tools/sprites/normalize.py
Vereist: Pillow, numpy, scipy.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'assets-src' / 'anime'
OUT = ROOT / 'site' / 'shared' / 'anime' / 'sprites'

GUARD_H = 300          # hoogte van de vechthouding na normalisatie, in pixels
STAND_H = 335          # hoogte rechtop staand (verhouding gemeten in de bronbestanden)
PAD = 6

# support: op welke voet de figuur blijft staan, gezien in het beeld.
#   'center' = midden tussen beide voeten, 'left'/'right' = die voet in beeld.
# impact: index (vanaf 0) van het frame waarop de techniek raakt.
# dir: richting van de techniek in beeld, voor effecten (graden, 0 = naar rechts).
SHEETS = [
    dict(name='idle', file='idle.png', ref=GUARD_H, support='center', kind='idle', frameMs=170, loop=True),
    dict(name='welcome', file='welcome.png', ref=STAND_H, support='center', kind='gesture', frameMs=170),
    dict(name='jab', file='jab.png', ref=GUARD_H, support='center', kind='strike', frameMs=100, impact=2, hold=[2, 3, 4], dir=0, reach='hand'),
    dict(name='uppercut', file='uppercut-rear.png', ref=GUARD_H, support='center', kind='strike', frameMs=100, impact=4, dir=-70, reach='hand', view='side'),
    dict(name='teep', file='teep.png', ref=GUARD_H, support='left', kind='strike', frameMs=100, impact=2, hold=[2, 3], dir=0, reach='foot'),
    dict(name='middlekick', file='middlekick-left.png', ref=GUARD_H, support='left', kind='strike', frameMs=100, impact=4, dir=0, reach='foot'),
    dict(name='highkick', file='highkick-right.png', ref=GUARD_H, support='left', kind='strike', frameMs=100, impact=4, dir=-25, reach='foot'),
]
STILLS = [
    dict(name='face', file='master-face.png', maxh=900),
    dict(name='fullbody', file='master-fullbody.png', maxh=900),
    # clear: punten (x, y in de bron) in ingesloten wit dat de vaste regel laat staan omdat de rand
    # eromheen vooral donkere contourlijn is: de openingen tussen arm en romp.
    dict(name='highkick-still', file='highkick-impact-still.png', maxh=700, clear=[(430, 210), (275, 257)]),
]
TURNAROUND = dict(file='master-turnaround.png', names=['turn-front', 'turn-threequarter', 'turn-side', 'turn-back'], maxh=700)


def cutout(path, clear=()):
    """Geeft RGBA als float-array (0..1) met de witte achtergrond transparant."""
    im = Image.open(path).convert('RGBA')
    a = np.asarray(im).astype(np.float32)
    rgb, alpha = a[..., :3], a[..., 3]
    if alpha.min() < 250:                      # bron heeft al transparantie: op wit leggen en gelijk behandelen
        k = alpha[..., None] / 255
        rgb = rgb * k + 255 * (1 - k)
    low = rgb.min(axis=2)
    white = low > 236
    # 1. alles wat via wit met de rand verbonden is, is achtergrond
    lab, _ = ndi.label(white)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bg = np.isin(lab, edge[edge > 0])
    # 2. ingesloten wit (tussen arm en romp) is ook achtergrond, tenzij het in het
    #    donkerblauwe shirt ligt (logo, rugtekst) of heel klein is (ogen, tanden)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    skin = (r > 165) & (r > b + 55) & (g > 70)          # huid en de rode broek
    holes = white & ~bg
    hl, n = ndi.label(holes)
    for i, sl in enumerate(ndi.find_objects(hl), start=1):
        reg = hl[sl] == i
        if reg.sum() < 26:                               # ogen en tanden blijven
            continue
        ys, xs = sl
        y0, y1 = max(ys.start - 3, 0), min(ys.stop + 3, hl.shape[0])
        x0, x1 = max(xs.start - 3, 0), min(xs.stop + 3, hl.shape[1])
        big = hl[y0:y1, x0:x1] == i
        ring = ndi.binary_dilation(big, iterations=3) & ~big
        if skin[y0:y1, x0:x1][ring].mean() > 0.10:       # het logo ligt alleen in donkerblauw en wit
            bg[sl] |= reg
    for x, y in clear:                                   # met de hand aangewezen openingen
        i = hl[y, x]
        if not i:
            raise SystemExit(f'{path.name}: geen ingesloten wit op ({x}, {y})')
        bg |= hl == i
    # 3. zachte rand: pixels naast de achtergrond krijgen een alfa naar hun helderheid
    near = ndi.binary_dilation(bg, iterations=2) & ~bg
    al = np.where(bg, 0.0, 1.0).astype(np.float32)
    soft = np.clip((250 - low) / 110, 0, 1)
    al[near] = np.minimum(al[near], soft[near])
    safe = np.maximum(al, 1e-3)[..., None]
    col = np.clip((rgb / 255 - (1 - al[..., None])) / safe, 0, 1)   # wit uit de randkleur halen
    col[al == 0] = 0
    return np.dstack([col, al])


def figures(rgba, expect):
    """Losse figuren (grote samenhangende vormen); cijfers en losse vlekjes vallen af."""
    fg = rgba[..., 3] > 0.25
    lab, n = ndi.label(fg, structure=np.ones((3, 3)))
    sizes = ndi.sum(fg, lab, range(1, n + 1))
    keep = [i + 1 for i, s in enumerate(sizes) if s > 0.15 * sizes.max()]
    assert len(keep) == expect, f'verwacht {expect} figuren, gevonden {len(keep)}'
    sls = ndi.find_objects(lab)
    out = []
    for i in keep:
        ys, xs = sls[i - 1]
        crop = rgba[ys, xs].copy()
        crop[..., 3] *= (lab[ys, xs] == i)          # buren en cijfers binnen de uitsnede weg
        crop[crop[..., 3] == 0] = 0
        out.append((ys.start + ys.stop, xs.start, crop))
    h = rgba.shape[0]
    out.sort(key=lambda t: (t[0] > h, t[1]))        # bovenste rij eerst, dan van links naar rechts
    return [c for _, _, c in out]


def resize(crop, s):
    h, w = crop.shape[:2]
    nw, nh = max(1, round(w * s)), max(1, round(h * s))
    pre = crop.copy()
    pre[..., :3] *= pre[..., 3:4]                   # voorvermenigvuldigd schalen: geen lichte randjes
    im = Image.fromarray((pre * 255).round().astype(np.uint8), 'RGBA').resize((nw, nh), Image.Resampling.LANCZOS)
    a = np.asarray(im).astype(np.float32) / 255
    al = a[..., 3:4]
    a[..., :3] = np.where(al > 0, a[..., :3] / np.maximum(al, 1e-3), 0)
    return np.clip(a, 0, 1)


def foot_anchor(crop, support):
    """x van het steunpunt op de grond: het midden van de voet(en) die de grond raken."""
    al = crop[..., 3] > 0.5
    h = al.shape[0]
    # voor 'center' een hogere strook: ook een voet op de tenen telt mee
    depth = max(7, int(h * (0.085 if support == 'center' else 0.035)))
    band = al[h - depth:].any(axis=0)
    xs = np.flatnonzero(band)
    runs, start = [], xs[0]
    for a, b in zip(xs, xs[1:]):
        if b - a > 8:
            runs.append((start, a)); start = b
    runs.append((start, xs[-1]))
    mids = [(a + b) / 2 for a, b in runs]
    if support == 'left':
        return mids[0]
    if support == 'right':
        return mids[-1]
    return (mids[0] + mids[-1]) / 2


def save(arr, path):
    Image.fromarray((arr * 255).round().astype(np.uint8), 'RGBA').save(path, 'WEBP', lossless=True, method=6)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = dict(note='Gegenereerd door tools/sprites/normalize.py. Niet met de hand bewerken.', animations={}, stills={})
    for cfg in SHEETS:
        frames = figures(cutout(SRC / cfg['file']), 8)
        s = cfg['ref'] / frames[0].shape[0]
        frames = [resize(f, s) for f in frames]
        ax = [foot_anchor(f, cfg['support']) + cfg.get('nudge', {}).get(i, 0) for i, f in enumerate(frames)]
        left = int(np.ceil(max(ax))) + PAD
        right = int(np.ceil(max(f.shape[1] - a for f, a in zip(frames, ax)))) + PAD
        top = max(f.shape[0] for f in frames) + PAD
        cw, ch = left + right, top + PAD
        strip = np.zeros((ch, cw * len(frames), 4), np.float32)
        for i, (f, a) in enumerate(zip(frames, ax)):
            x = i * cw + left - int(round(a)); y = ch - PAD - f.shape[0]      # voeten op dezelfde grondlijn
            strip[y:y + f.shape[0], x:x + f.shape[1]] = f
        save(strip, OUT / f"{cfg['name']}.webp")
        meta = dict(src=f"{cfg['name']}.webp", frames=len(frames), w=cw, h=ch, ax=left, ay=ch - PAD,
                    kind=cfg['kind'], frameMs=cfg['frameMs'], loop=cfg.get('loop', False))
        for k in ('impact', 'hold', 'dir', 'reach', 'view'):
            if k in cfg:
                meta[k] = cfg[k]
        if 'impact' in cfg:                           # waar de vuist of voet zit op het raakmoment, t.o.v. het anker
            f = frames[cfg['impact']]; al = f[..., 3] > 0.5
            ys, xs = np.nonzero(al)
            a = ax[cfg['impact']]
            if cfg['name'] == 'uppercut':             # hoogste punt van de vuist
                top_rows = ys < ys.min() + 14
                px, py = xs[top_rows].mean(), ys.min() + 8
            else:                                     # verste punt in de richting van de techniek
                far = xs > xs.max() - 12
                px, py = xs.max() - 6, ys[far].mean()
            meta['hit'] = [round(float(px - a), 1), round(float(py - f.shape[0]), 1)]   # x vanaf anker, y vanaf de grond (negatief = omhoog)
        manifest['animations'][cfg['name']] = meta
        print(f"{cfg['name']:11s} schaal {s:.3f}  cel {cw}x{ch}  anker {left},{ch - PAD}  {meta.get('hit', '')}")

    def still(name, crop, maxh):
        s = min(1, maxh / crop.shape[0])
        crop = resize(crop, s) if s < 1 else crop
        save(crop, OUT / f'{name}.webp')
        manifest['stills'][name] = dict(src=f'{name}.webp', w=crop.shape[1], h=crop.shape[0])
        print(f'{name:18s} {crop.shape[1]}x{crop.shape[0]}')

    for cfg in STILLS:
        still(cfg['name'], figures(cutout(SRC / cfg['file'], cfg.get('clear', ())), 1)[0], cfg['maxh'])
    for name, crop in zip(TURNAROUND['names'], figures(cutout(SRC / TURNAROUND['file']), 4)):
        still(name, crop, TURNAROUND['maxh'])
    (OUT / 'manifest.json').write_text(json.dumps(manifest, indent=1) + '\n')


if __name__ == '__main__':
    main()
