# Compose the icon atlas: framed tiles with 3D renders, sprite crops and drawn glyphs.
import sys, json, os, math
from PIL import Image, ImageDraw, ImageFilter
SRC = '/root/blend/out/icons'; OUTD = sys.argv[1]
C = 96; S = 4  # supersampling for drawn shapes
def tile_bg():
    big = Image.new('RGBA', (C * S, C * S), (0, 0, 0, 0)); d = ImageDraw.Draw(big)
    r = 16 * S
    # radial dark background
    bg = Image.new('RGBA', (C * S, C * S))
    px = bg.load(); cx = cy = C * S / 2
    for y in range(C * S):
        for x in range(C * S):
            t = min(1, math.hypot(x - cx, y - cy * .8) / (C * S * .72))
            px[x, y] = (int(70 - 44 * t), int(54 - 36 * t), int(36 - 24 * t), 255)
    mask = Image.new('L', (C * S, C * S), 0); ImageDraw.Draw(mask).rounded_rectangle((3 * S, 3 * S, C * S - 3 * S, C * S - 3 * S), r, fill=255)
    big.paste(bg, (0, 0), mask)
    d.rounded_rectangle((3 * S, 3 * S, C * S - 3 * S, C * S - 3 * S), r, outline=(201, 162, 90, 255), width=3 * S)
    d.rounded_rectangle((6 * S, 6 * S, C * S - 6 * S, C * S - 6 * S), r - 3 * S, outline=(90, 62, 28, 255), width=S)
    return big.resize((C, C), Image.LANCZOS)
BG = tile_bg()
def fit(im, box=78, yoff=2):
    im = im.convert('RGBA'); bb = im.getbbox(); im = im.crop(bb)
    k = box / max(im.size); im = im.resize((max(1, round(im.size[0] * k)), max(1, round(im.size[1] * k))), Image.LANCZOS)
    t = BG.copy()
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); sh.putalpha(im.split()[3].point(lambda a: a * .55)); sh = sh.filter(ImageFilter.GaussianBlur(2))
    x = (C - im.size[0]) // 2; y = (C - im.size[1]) // 2 + yoff
    t.alpha_composite(sh, (x + 2, y + 3)); t.alpha_composite(im, (x, y))
    return t
def glyph(fn):
    big = Image.new('RGBA', (C * S, C * S), (0, 0, 0, 0)); fn(ImageDraw.Draw(big), lambda v: v * S)
    t = BG.copy(); g = big.resize((C, C), Image.LANCZOS)
    sh = Image.new('RGBA', g.size, (0, 0, 0, 0)); sh.putalpha(g.split()[3].point(lambda a: a * .6)); sh = sh.filter(ImageFilter.GaussianBlur(2))
    t.alpha_composite(sh, (2, 3)); t.alpha_composite(g); return t
GOLD = (240, 214, 150, 255); RED = (214, 69, 47, 255); BLUE = (59, 111, 196, 255); WHITE = (248, 238, 216, 255)
def g_cancel(d, s): [d.line((s(30), s(30), s(66), s(66)), fill=RED, width=s(10)), d.line((s(66), s(30), s(30), s(66)), fill=RED, width=s(10))]
def g_ok(d, s): d.line((s(26), s(50), s(42), s(66), s(72), s(32)), fill=(110, 200, 100, 255), width=s(11), joint='curve')
def g_stop(d, s):
    pts = [(s(48 + 26 * math.cos(math.pi / 8 + i * math.pi / 4)), s(48 + 26 * math.sin(math.pi / 8 + i * math.pi / 4))) for i in range(8)]
    d.polygon(pts, fill=RED, outline=WHITE, width=s(3)); d.rectangle((s(34), s(44), s(62), s(52)), fill=WHITE)
def g_rally(d, s):
    d.line((s(34), s(76), s(34), s(20)), fill=(120, 84, 44, 255), width=s(5))
    d.polygon([(s(36), s(22)), (s(70), s(28)), (s(60), s(38)), (s(70), s(48)), (s(36), s(46))], fill=BLUE, outline=(30, 60, 120, 255))
    d.ellipse((s(30), s(16), s(38), s(24)), fill=GOLD)
def g_box(d, s):
    for i in range(6):
        d.line((s(22 + i * 9), s(24), s(27 + i * 9), s(24)), fill=WHITE, width=s(4)); d.line((s(22 + i * 9), s(72), s(27 + i * 9), s(72)), fill=WHITE, width=s(4))
        d.line((s(22), s(24 + i * 9), s(22), s(29 + i * 9)), fill=WHITE, width=s(4)); d.line((s(72), s(24 + i * 9), s(72), s(29 + i * 9)), fill=WHITE, width=s(4))
    d.polygon([(s(52), s(46)), (s(52), s(80)), (s(60), s(72)), (s(66), s(84)), (s(71), s(81)), (s(65), s(70)), (s(76), s(70))], fill=GOLD, outline=(60, 40, 10, 255))
def g_pause(d, s): d.rectangle((s(32), s(26), s(43), s(70)), fill=WHITE); d.rectangle((s(53), s(26), s(64), s(70)), fill=WHITE)
def g_speed(d, s): d.polygon([(s(22), s(28)), (s(48), s(48)), (s(22), s(68))], fill=WHITE); d.polygon([(s(48), s(28)), (s(74), s(48)), (s(48), s(68))], fill=WHITE)
def g_trade(d, s):
    d.line((s(26), s(38), s(66), s(38)), fill=GOLD, width=s(7)); d.polygon([(s(62), s(26)), (s(78), s(38)), (s(62), s(50))], fill=GOLD)
    d.line((s(70), s(60), s(30), s(60)), fill=WHITE, width=s(7)); d.polygon([(s(34), s(48)), (s(18), s(60)), (s(34), s(72))], fill=WHITE)
def g_hp(d, s):
    d.ellipse((s(20), s(26), s(50), s(56)), fill=(208, 48, 56, 255)); d.ellipse((s(46), s(26), s(76), s(56)), fill=(208, 48, 56, 255))
    d.polygon([(s(22), s(47)), (s(74), s(47)), (s(48), s(76))], fill=(208, 48, 56, 255)); d.ellipse((s(28), s(32), s(40), s(42)), fill=(255, 170, 170, 255))
def g_atk(d, s):
    for a, b in (((24, 72), (70, 26)), ((72, 72), (26, 26))):
        d.line((s(a[0]), s(a[1]), s(b[0]), s(b[1])), fill=(220, 226, 236, 255), width=s(8))
    for x, y in ((30, 66), (66, 66)): d.line((s(x - 8), s(y - 8), s(x + 8), s(y + 8)) if x < 48 else (s(x + 8), s(y - 8), s(x - 8), s(y + 8)), fill=GOLD, width=s(7))
    for x, y in ((22, 74), (74, 74)): d.ellipse((s(x - 5), s(y - 5), s(x + 5), s(y + 5)), fill=(140, 90, 50, 255))
def g_arm(d, s):
    pts = [(s(48), s(20)), (s(74), s(28)), (s(70), s(56)), (s(48), s(78)), (s(26), s(56)), (s(22), s(28))]
    d.polygon(pts, fill=BLUE, outline=GOLD, width=s(5)); d.line((s(48), s(26), s(48), s(70)), fill=GOLD, width=s(4)); d.line((s(28), s(42), s(68), s(42)), fill=GOLD, width=s(4))
def sprite_crop(setname, d=2, an='idle', f=0):
    p = f'/root/blend/out/{setname}/{an}/c_{d}_{f}.png'
    return Image.open(p) if os.path.exists(p) else None
tiles = {}
for k in ('recolector', 'recolectora', 'lancero', 'hondero'): tiles[k] = fit(Image.open(f'{SRC}/{k}.png'), 82, 6)
for k in ('food', 'wood', 'stone', 'herramientas', 'arado', 'lanzas', 'escudos', 'corazas', 'hierro', 'army', 'rueda', 'albanil', 'medicina', 'era', 'time'):
    tiles[k] = fit(Image.open(f'{SRC}/{k}.png'), 70)
for k, sname, d in (('jinete', 'jinete', 2), ('catapulta', 'catapulta', 2), ('oveja', 'oveja', 2), ('jabali', 'jabali', 2), ('lobo', 'lobo', 2)):
    im = sprite_crop(sname, d)
    if im:
        if k in ('jabali', 'lobo'):
            from PIL import ImageEnhance
            im = ImageEnhance.Brightness(im).enhance(1.6 if k == 'jabali' else 1.45)
        tiles[k] = fit(im, 80)
idle = fit(Image.open(f'{SRC}/recolector.png'), 82, 6); dd = ImageDraw.Draw(idle)
for i, (x, y, sz) in enumerate(((60, 18, 14), (72, 8, 11))):
    dd.text((x, y), 'z', fill=(200, 220, 255, 255), font_size=sz + 6, stroke_width=2, stroke_fill=(20, 30, 60, 255))
tiles['idle'] = idle
tiles['pop'] = tiles['recolector']
for k, fn in (('cancel', g_cancel), ('ok', g_ok), ('stop', g_stop), ('rally', g_rally), ('box', g_box), ('pause', g_pause), ('speed', g_speed), ('trade', g_trade), ('hp', g_hp), ('atk', g_atk), ('arm', g_arm)):
    tiles[k] = glyph(fn)
keys = list(tiles); cols = 8; rows = math.ceil(len(keys) / cols)
atlas = Image.new('RGBA', (cols * C, rows * C), (0, 0, 0, 0)); idx = {}
for i, k in enumerate(keys):
    atlas.alpha_composite(tiles[k], ((i % cols) * C, (i // cols) * C)); idx[k] = [i % cols, i // cols]
os.makedirs(OUTD, exist_ok=True)
atlas.save(f'{OUTD}/icons.png', optimize=True)
open(f'{OUTD}/icons.js', 'w').write('window.ICONS=' + json.dumps({'cols': cols, 'rows': rows, 'map': idx}, separators=(',', ':')) + ';\n')
print(len(keys), atlas.size, os.path.getsize(f'{OUTD}/icons.png'))
