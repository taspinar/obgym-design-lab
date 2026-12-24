import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
for f in sys.argv[1:]:
    im = Image.open(f).convert('RGBA'); a = np.asarray(im).astype(int)
    if a[..., 3].min() < 250: fg = a[..., 3] > 40
    else: fg = a[..., :3].min(axis=2) < 236
    lab, n = ndi.label(fg)
    sizes = ndi.sum(fg, lab, range(1, n + 1)); big = [i + 1 for i, s in enumerate(sizes) if s > 0.15 * sizes.max()]
    sl = ndi.find_objects(lab)
    print(f.split('/')[-1], 'components', n, 'big', len(big))
    for i in big:
        y, x = sl[i - 1]; print('   x %4d-%4d  y %4d-%4d  h %3d w %3d area %d' % (x.start, x.stop, y.start, y.stop, y.stop - y.start, x.stop - x.start, sizes[i - 1]))
