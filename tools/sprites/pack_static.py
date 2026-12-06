# Pack static flora sprites (with baked shadows) into an atlas.
import sys, os, json
import numpy as np
from PIL import Image
sys.path.insert(0, '/root/blend')
from pack import Packer, trim
src, dst, name = sys.argv[1], sys.argv[2], sys.argv[3]
meta = json.load(open(f'{src}/meta.json'))
ax, ay = meta['anchor']
P = Packer(f'{dst}/{name}_'); info = {}
for it in sorted(meta['items']):
    c = np.array(Image.open(f'{src}/{it}.png').convert('RGBA'))
    c[c[:, :, 3] < 16] = 0
    bb = trim(c, 16)
    if not bb: continue
    x0, y0, x1, y1 = bb
    P.add(it, c[y0:y1, x0:x1].copy()); info[it] = (x0, y0)
pos, files = P.pack()
out = {'K': meta['K'], 'files': files, 'items': {}}
for it, (x0, y0) in info.items():
    s, x, y, w, h = pos[it]
    out['items'][it] = [s, x, y, w, h, round(ax - x0, 1), round(ay - y0, 1)]
json.dump(out, open(f'{dst}/{name}.json', 'w'), separators=(',', ':'))
print(name, len(info), 'items', files, sum(os.path.getsize(f'{dst}/{f}') for f in files), 'bytes')
