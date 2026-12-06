# Trim + pack rendered frames into atlases; build team-colour overlays from mask passes.
import sys, os, json
from PIL import Image
import numpy as np

TEAM = ['#2f7de1', '#d6452f']
SHEET = 2048

def hex2rgb(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.float32)

def trim(a, thr=6):
    al = a[:, :, 3]
    ys, xs = np.nonzero(al >= thr)
    if len(xs) == 0: return None
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1

class Packer:
    def __init__(self, prefix):
        self.prefix = prefix; self.sheets = []; self.items = []
    def add(self, key, img):
        self.items.append((key, img))
    def pack(self):
        order = sorted(range(len(self.items)), key=lambda i: -self.items[i][1].shape[0])
        pos = {}
        sheet = -1; x = y = rowh = SHEET + 1
        for i in order:
            key, img = self.items[i]; h, w = img.shape[:2]
            if x + w > SHEET: x = 0; y += rowh; rowh = 0
            if y + h > SHEET or sheet < 0:
                sheet += 1; self.sheets.append(np.zeros((SHEET, SHEET, 4), np.uint8)); x = y = 0; rowh = 0
            self.sheets[sheet][y:y + h, x:x + w] = img
            pos[key] = (sheet, x, y, w, h)
            x += w + 1; rowh = max(rowh, h + 1)
        # crop last sheet height
        files = []
        for si, sh in enumerate(self.sheets):
            used = np.nonzero(sh[:, :, 3].max(axis=1))[0]
            hh = int(used.max()) + 2 if len(used) else 2
            hh = min(SHEET, (hh + 3) // 4 * 4)
            fn = f'{self.prefix}{si}.png'
            Image.fromarray(sh[:hh]).save(fn, optimize=True)
            files.append(os.path.basename(fn))
        return pos, files

def tint(rgb, team):
    g = rgb.mean(axis=2, keepdims=True) / 180.0
    c = hex2rgb(team)[None, None, :]
    out = c * np.minimum(g, 1.0)
    hi = np.clip(g - 1.0, 0, 1) * 0.55
    out = out + (255 - c) * hi
    return np.clip(out, 0, 255)

def main(src, dst, name):
    meta = json.load(open(f'{src}/meta.json'))
    ax, ay = meta['anchor']
    base = Packer(f'{dst}/{name}_'); ovs = [Packer(f'{dst}/{name}_t{t}_') for t in range(len(TEAM))]
    frames = {}
    DIRS = meta.get('dirs', list(range(8)))
    for an, info in meta['anims'].items():
        n = info['n']
        for d in DIRS:
            for i in range(n):
                c = np.array(Image.open(f'{src}/{an}/c_{d}_{i}.png').convert('RGBA'))
                c[c[:, :, 3] < 16] = 0
                bb = trim(c, 16)
                if bb is None: frames[(an, d, i)] = None; continue
                x0, y0, x1, y1 = bb
                crop = c[y0:y1, x0:x1].copy()
                mpath = f'{src}/{an}/m_{d}_{i}.png'
                ov = None
                if os.path.exists(mpath):
                    m = np.array(Image.open(mpath).convert('RGBA'))[y0:y1, x0:x1, 3].astype(np.float32)
                    m = np.minimum(m, crop[:, :, 3].astype(np.float32))
                    m[m < 10] = 0
                    mb = trim(np.dstack([crop[:, :, :3], m.astype(np.uint8)]), 10)
                    if mb is not None:
                        mx0, my0, mx1, my1 = mb
                        ov = (mx0, my0, crop[my0:my1, mx0:mx1, :3].astype(np.float32), m[my0:my1, mx0:mx1])
                        # neutralise the grey cloth in the base so edges don't halo
                base.add((an, d, i), crop)
                if ov:
                    mx0, my0, rgb, ma = ov
                    for t, P in enumerate(ovs):
                        img = np.dstack([tint(rgb, TEAM[t]), ma]).astype(np.uint8)
                        P.add((an, d, i), img)
                frames[(an, d, i)] = (x0, y0, ov[0] if ov else None, ov[1] if ov else None)
    bpos, bfiles = base.pack()
    opos = []; ofiles = []
    for P in ovs:
        p, f = P.pack(); opos.append(p); ofiles.append(f)
    out = {'K': meta['K'], 'files': bfiles, 'team': ofiles, 'anims': {}}
    for an, info in meta['anims'].items():
        n = info['n']; F = []; O = []
        for d in range(8):
            fd = []; od = []
            if d not in DIRS: F.append(None); O.append(None); continue
            for i in range(n):
                fr = frames[(an, d, i)]
                if fr is None: fd.append(None); od.append(None); continue
                x0, y0, mx0, my0 = fr
                s, x, y, w, h = bpos[(an, d, i)]
                fd.append([s, x, y, w, h, round(ax - x0, 1), round(ay - y0, 1)])
                if mx0 is not None:
                    s2, x2, y2, w2, h2 = opos[0][(an, d, i)]
                    # overlay sheets share layout across teams (same packing order) -> one entry
                    od.append([s2, x2, y2, w2, h2, int(mx0), int(my0)])
                else: od.append(None)
            F.append(fd); O.append(od)
        out['anims'][an] = {'n': n, 'loop': info['loop'], 'f': F, 'o': O}
    json.dump(out, open(f'{dst}/{name}.json', 'w'), separators=(',', ':'))
    tot = sum(os.path.getsize(f'{dst}/{f}') for f in bfiles + sum(ofiles, []))
    print(name, 'sheets', len(bfiles), 'overlay sheets', [len(f) for f in ofiles], 'bytes', tot)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3])
