# Catapulta (mangonel) modelled from primitives for the game, rendered as 8-direction sprites with a team-colour mask.
import sys, math, json, os, time
import bpy
from mathutils import Vector, Matrix, Euler
sys.path.append('/root/blend/scripts')
import alblib as lib
PPB_ISO = 8.18; K = 2.5
args = sys.argv[sys.argv.index('--') + 1:]
outdir = args[0]; dirs = [int(x) for x in args[1].split(',')] if len(args) > 1 else [1, 2, 3, 4, 5]
lib.reset()
RES = 200
cam, sun, gp = lib.setup_scene(RES, PPB_ISO * K, 2.6, samples=28)
sc = bpy.context.scene; sc['color_samples'] = 28; sc['no_shadow'] = 1; gp.hide_render = True
wood = lib.mat('woodCat', '#8a5a30'); woodd = lib.mat('woodCatD', '#5a3a1c'); metal = lib.mat('ironCat', '#55585e', rough=.5, metal=.7)
rope = lib.mat('ropeCat', '#b89a64'); stone = lib.mat('stoneCat', '#8e8a84', rough=.95); team = lib.mat('bannerTeam', '#b4b4b4')
root = bpy.data.objects.new('root', None); sc.collection.objects.link(root)
def par(o, p=root):
    mw = o.matrix_world.copy(); o.parent = p; o.matrix_world = mw; return o
parts = []
B = lambda *a: parts.append(par(lib.boxm(*a)))
# chassis
for x in (-1.35, 1.35):
    B('beam', .38, 6.2, .5, x, 0, 1.15, wood)
    for y in (-2.6, 0.2, 2.6): B('band', .42, .14, .56, x, y, 1.15, metal)
    B('cloth', .06, 2.2, .8, x * 1.17, .9, 1.25, team)
for y in (-2.7, 0.0, 2.7): B('cross', 2.6, .34, .34, 0, y, 1.1, woodd)
B('deck', 2.3, 2.0, .12, 0, 1.6, 1.32, woodd)
# uprights + braces + stop bar
for x in (-1.05, 1.05):
    B('post', .32, .32, 2.5, x, -0.55, 2.55, wood)
    br = lib.boxm('brace', .22, .22, 2.6, x, 0, 0, woodd); br.matrix_world = Matrix.Translation((x, -1.6, 2.2)) @ Matrix.Rotation(math.radians(-38), 4, 'X'); parts.append(par(br))
B('stop', 2.5, .36, .36, 0, -0.55, 3.75, wood)
B('pad', 1.0, .5, .3, 0, -0.33, 3.75, rope)
# torsion bundle and axle
tb = lib.cyl('torsion', .42, -1.2, 1.2, rope, seg=12); tb.matrix_world = Matrix.Translation((0, 0.7, 1.75)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'); parts.append(par(tb))
for x in (-1.3, 1.3):
    w = lib.cyl('winch', .22, -.12, .12, metal, seg=10); w.matrix_world = Matrix.Translation((x, 0.7, 1.75)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'); parts.append(par(w))
# throwing arm on a pivot
piv = bpy.data.objects.new('pivot', None); sc.collection.objects.link(piv); piv.location = (0, 0.7, 1.75); piv.parent = root
L = 4.3
arm = lib.boxm('arm', .3, L, .3, 0, L / 2, 0, wood); arm.parent = piv
for k in (.3, .65): b = lib.boxm('armband', .36, .12, .36, 0, L * k, 0, metal); b.parent = piv
cup = lib.boxm('cup', .9, .9, .28, 0, L + .2, .1, woodd); cup.parent = piv
for x in (-.42, .42): c = lib.boxm('cuprim', .08, .9, .3, x, L + .2, .3, woodd); c.parent = piv
ball = lib.sphere('ball', .36, (0, L + .2, .55), stone, sub=2); ball.parent = piv
# wheels with spokes
wheels = []
for x in (-1.78, 1.78):
    for y in (-2.25, 2.25):
        hub = bpy.data.objects.new('hub', None); sc.collection.objects.link(hub); hub.parent = root; hub.location = (x, y, .92)
        rim = lib.cyl('rim', .92, -.14, .14, woodd, seg=14); rim.parent = hub; rim.rotation_euler = (0, math.pi / 2, 0)
        tire = lib.cyl('tire', .96, -.1, .1, metal, seg=14); tire.parent = hub; tire.rotation_euler = (0, math.pi / 2, 0)
        for k in range(4):
            sp = lib.boxm('spoke', .16, .16, 1.7, 0, 0, 0, wood); sp.parent = hub; sp.location = (math.copysign(.18, x), 0, 0); sp.rotation_euler = (k * math.pi / 4, 0, 0)
        cap = lib.cyl('cap', .22, -.22, .22, metal, seg=8); cap.parent = hub; cap.rotation_euler = (0, math.pi / 2, 0)
        wheels.append(hub)
# banner at the rear
pole = lib.cyl('pole', .07, 0, 3.6, woodd, seg=6, x=-1.35, y=3.0); parts.append(par(pole))
B('flag', .06, 1.3, .8, -1.35, 3.62, 3.1, team)
B('flagtip', .1, .1, .1, -1.35, 3.0, 3.65, metal)
lib.upd()
TEAM = ['bannerTeam']
ax, ay = lib.anchor_px(cam)
meta = {'set': 'catapulta', 'K': K, 'res': RES, 'anchor': [ax, ay], 'dirs': dirs, 'anims': {}}
REST = math.radians(10)
def ease(t): return t * t * (3 - 2 * t)
def pose(an, i, n):
    piv.rotation_euler = (REST, 0, 0); ball.hide_render = False
    for w in wheels: w.rotation_euler = (0, 0, 0)
    root.location = (0, 0, 0); roll = 0.0
    for w in wheels: w.location.z = .92
    if an == 'walk':
        for w in wheels: w.rotation_euler = (-i / n * 2 * math.pi / 2, 0, 0)  # 4 spokes -> half turn repeats
        root.location.z = abs(math.sin(i / n * 2 * math.pi)) * .05
    elif an == 'attack':
        k = i / n
        if k < .3: a = REST + ease(k / .3) * math.radians(86)
        elif k < .4: a = REST + math.radians(86)
        else: a = REST + math.radians(86) * (1 - ease((k - .4) / .6))
        piv.rotation_euler = (a, 0, 0); ball.hide_render = .12 < k < .85
        if k < .3 and k > .05: root.location.y = -.06
    elif an == 'death':
        k = i / (n - 1)
        piv.rotation_euler = (REST - k * math.radians(25), 0, 0); ball.hide_render = True
        roll = k * math.radians(14); root.location.z = -k * .55
        wheels[0].location.z = .92 - k * .5; wheels[1].location.z = .92 - k * .5
    return roll
anims = [('idle', 2, True), ('walk', 8, True), ('attack', 8, True), ('death', 8, False)]
for an, n, loop in anims:
    os.makedirs(f'{outdir}/{an}', exist_ok=True); meta['anims'][an] = {'n': n, 'loop': loop}
    for i in range(n):
        roll = pose(an, i, n)
        for d in dirs:
            face = -d * math.pi / 4 + math.pi / 2
            fwd = Vector((math.cos(face - math.pi / 2), math.sin(face - math.pi / 2), 0))
            loc = root.location.copy()
            root.matrix_world = Matrix.Translation(loc) @ Matrix.Rotation(roll, 4, fwd) @ Matrix.Rotation(face, 4, 'Z')
            lib.upd()
            sc.render.filepath = f'{outdir}/{an}/c_{d}_{i}.png'; bpy.ops.render.render(write_still=True)
            lib.set_mask_mode(True, TEAM)
            sc.render.filepath = f'{outdir}/{an}/m_{d}_{i}.png'; bpy.ops.render.render(write_still=True)
            lib.set_mask_mode(False, TEAM)
            root.matrix_world = Matrix.Translation(loc)
    print('ANIM', an, n, flush=True)
json.dump(meta, open(f'{outdir}/meta.json', 'w'))
