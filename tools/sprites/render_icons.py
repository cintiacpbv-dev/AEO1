# Icon renders: close-up portraits of the people and 3D props for resources, upgrades and commands.
import sys, math, os
import bpy
from mathutils import Vector, Matrix
sys.path.append('/root/blend/scripts')
import alblib as lib
import albanims as A
import render_human as RH
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT, exist_ok=True)
ONLY = sys.argv[sys.argv.index('--') + 2].split(',') if len(sys.argv) > sys.argv.index('--') + 2 else None
RES = 192

def scene():
    lib.reset(); sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 4; sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = RES
    sc.view_settings.view_transform = 'Standard'
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('w'); sc.world = w; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.62, .68, .8, 1); bg.inputs[1].default_value = .7
    for name, d, e, col in (('key', Vector((-.6, -1, .9)), 3.4, (1, .95, .86)), ('rim', Vector((.9, .8, .5)), 2.2, (.85, .9, 1))):
        s = bpy.data.objects.new(name, bpy.data.lights.new(name, 'SUN')); sc.collection.objects.link(s)
        s.rotation_euler = d.normalized().to_track_quat('Z', 'Y').to_euler(); s.data.energy = e; s.data.color = col; s.data.angle = math.radians(8)
    cd = bpy.data.cameras.new('cam'); cd.type = 'ORTHO'
    cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    return sc, cam

def frame(cam, objs, az=-28, el=12, zfrom=0.0, pad=1.08):
    lib.upd(); dg = bpy.context.evaluated_depsgraph_get(); pts = []
    for o in objs:
        if o.type != 'MESH' or o.hide_render: continue
        oe = o.evaluated_get(dg); me = oe.to_mesh(); pts += [oe.matrix_world @ v.co for v in me.vertices]; oe.to_mesh_clear()
    z0 = min(p.z for p in pts); z1 = max(p.z for p in pts); zc = z0 + (z1 - z0) * zfrom
    pts = [p for p in pts if p.z >= zc]
    mn = Vector([min(p[i] for p in pts) for i in range(3)]); mx = Vector([max(p[i] for p in pts) for i in range(3)])
    c = (mn + mx) / 2; a, e = math.radians(az), math.radians(el)
    d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    cam.location = c + d * 60; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    # projected extent
    M = (-d).to_track_quat('-Z', 'Y').to_matrix(); rx = M.col[0]; ry = M.col[1]
    ext = max(max(abs((p - c).dot(rx)) for p in pts), max(abs((p - c).dot(ry)) for p in pts)) * 2
    cam.data.ortho_scale = ext * pad

def shoot(sc, name):
    sc.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True); print('ICON', name, flush=True)

BLUE = '#3b6fc4'
def people():
    for key, setname in (('recolector', 'man'), ('recolectora', 'fem'), ('lancero', 'lancero_e2'), ('hondero', 'hondero')):
        if ONLY and key not in ONLY: continue
        sc, cam = scene()
        arm, props, anims, team = RH.build(setname)
        for m in bpy.data.materials:
            b = m.node_tree.nodes.get('Principled BSDF') if m.node_tree else None
            if b and m.name.split('.')[0] in ('Shirt', 'Dress', 'shieldTeam', 'plumeTeam'): b.inputs['Base Color'].default_value = lib.hexcol(BLUE)
        for name, frames, vis, loop in anims:
            if name == 'idle': break
        (act, fr), params, two = frames[0]
        lib.apply_pose(arm, lib.sample_pose(arm, act, fr))
        if params: A.apply_params(arm, params, two_hand=two)
        else: lib.curl_fingers(arm, 'R', -1.0); lib.curl_fingers(arm, 'L', -0.6)
        for pn, o in props.items(): o.hide_render = pn not in vis
        if key == 'recolector': props['axe'].hide_render = False
        if key == 'recolectora': props['basketHand'].hide_render = False
        objs = [o for o in bpy.data.objects if o.type == 'MESH']
        pset = set(props.values()); skip = set()
        for o in pset: skip |= {o, *o.children_recursive}
        frame(cam, [o for o in objs if o not in skip], az=-30, el=8, zfrom=.6, pad=1.12)
        shoot(sc, key)

def prop_icon(key, kinds, era=2, az=-30, el=24, extra=None, zfrom=0.0):
    if ONLY and key not in ONLY: return
    sc, cam = scene(); objs = []
    for kind, mw in kinds:
        o = lib.make_prop(kind, era); o.matrix_world = mw; objs.append(o)
        for ch in o.children_recursive: objs.append(ch)
    if extra: objs += extra()
    frame(cam, objs, az=az, el=el, zfrom=zfrom, pad=1.15); shoot(sc, key)

R = lambda ax, deg: Matrix.Rotation(math.radians(deg), 4, ax)
Tr = Matrix.Translation
def berries():
    red = lib.mat('berry', '#c0203a', rough=.35); dark = lib.mat('berryD', '#7a1028', rough=.35); leaf = lib.mat('leafI', '#4f8a2c')
    out = []
    import random; rnd = random.Random(3)
    for i in range(16):
        a = rnd.uniform(0, 6.28); r = rnd.uniform(0, .17)
        out.append(lib.sphere('b', .07, (math.cos(a) * r, math.sin(a) * r, -.08 + rnd.uniform(0, .07)), red if i % 3 else dark, sub=1))
    out.append(lib.sphere('lf', .12, (.12, -.05, -.02), leaf, sub=1, scale=(1.6, .7, .3)))
    return out
def logs():
    bark = lib.mat('barkI', '#6a4424'); ring = lib.mat('ringI', '#d9b27a'); out = []
    for (y, z) in ((-.27, .25), (.27, .25), (0, .7)):
        for o in (lib.cyl('lg', .26, -.85, .85, bark, seg=12), lib.cyl('rg', .22, .85, .87, ring, seg=12), lib.cyl('rg2', .22, -.87, -.85, ring, seg=12)):
            o.matrix_world = Matrix.Translation((0, y, z)) @ R('Y', 90); out.append(o)
    return out
def wheel():
    wd = lib.mat('wheelW', '#6a4424'); mt = lib.mat('wheelM', '#55585e', rough=.5, metal=.7); out = []
    rim = lib.cyl('rim', .9, -.12, .12, wd, seg=18); out.append(rim)
    t = lib.cyl('tire', .95, -.08, .08, mt, seg=18); out.append(t)
    for k in range(4):
        sp = lib.boxm('sp', .14, 1.7, .14, 0, 0, 0, lib.mat('spokeW', '#8a5a30')); sp.rotation_euler = (0, 0, k * math.pi / 4); out.append(sp)
    out.append(lib.cyl('hub', .22, -.2, .2, mt, seg=10))
    for o in out: o.matrix_world = R('X', 70) @ o.matrix_world
    return out
def bricks():
    st = lib.mat('brick', '#c9bfa8', rough=.9); out = []
    for row in range(3):
        for i in range(3 - (row % 2)):
            out.append(lib.boxm('br', .58, .3, .26, -.6 + i * .62 + (.31 if row % 2 else 0), 0, row * .29, st))
    tr = lib.mat('trowel', '#8d9096', rough=.4, metal=.8)
    out.append(lib.boxm('tw', .5, .32, .03, .55, -.35, .9, tr)); out[-1].rotation_euler = (0, math.radians(-25), 0)
    return out
def bowl():
    cl = lib.mat('clay', '#b4693c'); lf = lib.mat('herb', '#5fae3c'); out = [lib.cyl('bowl', .5, 0, .28, cl, seg=16, r2=.62)]
    for i in range(7):
        a = i / 7 * 6.28; o = lib.sphere('h', .1, (math.cos(a) * .3, math.sin(a) * .3, .32), lf, sub=1, scale=(1.8, .6, .4)); o.rotation_euler = (0, 0, a); out.append(o)
    out.append(lib.cyl('steam', .05, .3, .9, lib.mat('stm', '#e8f0e0'), seg=6))
    return out
def crown():
    gd = lib.mat('gold', '#e0b048', rough=.3, metal=.9); out = [lib.cyl('band', .6, 0, .28, gd, seg=20)]
    for i in range(6):
        a = i / 6 * 6.28; out.append(lib.cyl('pt', .13, .28, .62, gd, seg=6, x=math.cos(a) * .55, y=math.sin(a) * .55, r2=.0))
        out.append(lib.sphere('gem', .07, (math.cos(a) * .6, math.sin(a) * .6, .14), lib.mat('gem', '#c02840', rough=.2), sub=1))
    return out
def hourglass():
    wd = lib.mat('hgW', '#6a4424'); gl = lib.mat('sand', '#e8c878'); out = []
    out += [lib.cyl('top', .5, .95, 1.05, wd, seg=12), lib.cyl('bot', .5, -.05, .05, wd, seg=12)]
    out += [lib.cyl('g1', .38, .05, .5, gl, seg=12, r2=.05), lib.cyl('g2', .05, .5, .95, lib.mat('glass', '#d8e6ee', rough=.1), seg=12, r2=.38)]
    for a in (0, 2.1, 4.2): out.append(lib.cyl('rod', .04, 0, 1.0, wd, seg=6, x=math.cos(a) * .44, y=math.sin(a) * .44))
    return out

def xform(objs, M):
    for o in objs: o.matrix_world = M @ o.matrix_world
    return objs
WOOD = lambda: lib.mat('hdlW', '#8a5a30')
IRON = lambda: lib.mat('ironI', '#9aa0a8', rough=.35, metal=.85)
def axe_big():
    out = [lib.cyl('h', .075, -1.0, 1.0, WOOD(), seg=10)]
    out.append(lib.poly_prism('ah', [(0.0, .55), (0.0, .8), (.62, 1.0), (.62, .33)], .14, IRON()))  # local YZ -> rotate to XZ
    out[-1].matrix_world = R('Z', 90) @ out[-1].matrix_world
    return out
def pick_big():
    out = [lib.cyl('h', .075, -1.0, 1.0, WOOD(), seg=10)]
    for sgn in (-1, 1):
        o = lib.cyl('pk', .1, 0, .7, IRON(), seg=8, r2=.02); o.matrix_world = Tr((0, 0, .82)) @ R('Y', sgn * 78) @ o.matrix_world; out.append(o)
    out.append(lib.boxm('pc', .26, .22, .26, 0, 0, .82, IRON()))
    return out
def tools():
    return xform(axe_big(), R('Y', 32)) + xform(pick_big(), R('Y', -32))
def wheat():
    gold = lib.mat('wheat', '#e3b84a', rough=.6); stalk = lib.mat('stalk', '#c9a24a'); tie = lib.mat('tie', '#7a4a22'); out = []
    for i in range(9):
        a = (i - 4) * 7.5
        st = lib.cyl('s', .035, -1.0, .55, stalk, seg=6); hd = lib.sphere('e', .1, (0, 0, .78), gold, sub=2, scale=(1, 1, 2.6))
        for o in (st, hd): o.matrix_world = Tr((0, (i % 3 - 1) * .06, 0)) @ R('Y', a) @ o.matrix_world; out.append(o)
    out.append(lib.cyl('tie', .2, -.32, -.18, tie, seg=12))
    return out
def plow():
    return xform(wheat(), Tr((.25, 0, 0)) @ R('Y', -8)) + xform([lib.cyl('h', .07, -1.0, 1.0, WOOD(), seg=10), lib.boxm('blade', .5, .1, .32, .2, 0, .9, IRON())], Tr((-.35, -.2, 0)) @ R('Y', 30))
def anvil():
    dk = lib.mat('anv', '#4a4e56', rough=.35, metal=.9); out = []
    out.append(lib.boxm('base', .7, .5, .25, 0, 0, -.55, dk)); out.append(lib.boxm('waist', .38, .32, .35, 0, 0, -.27, dk))
    out.append(lib.boxm('top', 1.1, .48, .26, .05, 0, 0, dk))
    hn = lib.cyl('horn', .2, 0, .55, dk, seg=10, r2=.02); hn.matrix_world = Tr((.6, 0, 0)) @ R('Y', 90) @ hn.matrix_world; out.append(hn)
    hm = [lib.cyl('hh', .06, -.1, 1.1, WOOD(), seg=8), lib.boxm('hhd', .5, .24, .24, 0, 0, 1.1, IRON())]
    out += xform(hm, Tr((-.2, -.05, .3)) @ R('Y', -50))
    spark = lib.mat('spark', '#ffb040', emit=6)
    for (x, z) in ((.15, .25), (.32, .34), (.05, .4)): out.append(lib.sphere('sp', .045, (x, -.25, z), spark, sub=1))
    return out
def army():
    out = []
    for sgn in (-1, 1):
        sp = [lib.cyl('sh', .06, -1.1, .9, WOOD(), seg=8), lib.sphere('tip', .13, (0, 0, 1.12), IRON(), sub=1, scale=(1, .35, 2.6))]
        out += xform(sp, Tr((0, .15, 0)) @ R('Y', sgn * 32))
    team = lib.mat('shieldTeamI', '#3b6fc4', rough=.6); rim = lib.mat('rimB', '#b08440', rough=.35, metal=.8)
    sh = lib.cyl('shield', .62, -.05, .05, team, seg=24); r2 = lib.cyl('rim', .68, -.04, .04, rim, seg=24); boss = lib.sphere('boss', .16, (0, 0, .07), rim, sub=2, scale=(1, 1, .6))
    out += xform([sh, r2, boss], Tr((0, -.25, -.15)) @ R('X', 90))
    return out

people()
prop_icon('food', [('basket', Tr((0, 0, 0)))], extra=berries, el=35)
prop_icon('wood', [], extra=logs, az=-40, el=22)
prop_icon('stone', [('rock', Matrix.Identity(4))], el=25)
prop_icon('herramientas', [], extra=tools, az=0, el=8, zfrom=.2)
prop_icon('arado', [], extra=plow, az=0, el=8)
prop_icon('lanzas', [('spear', R('Y', 40))], era=2, az=0, el=5, zfrom=.72)
prop_icon('escudos', [('shield', R('Z', 180))], era=2, az=-25, el=10)
prop_icon('corazas', [('helmet', Matrix.Identity(4)), ('plume', Tr((0, 0, .02)))], era=2, az=-40, el=8)
prop_icon('hierro', [], extra=anvil, az=-20, el=14)
prop_icon('army', [], extra=army, az=0, el=6)
prop_icon('rueda', [], extra=wheel, az=-10, el=10)
prop_icon('albanil', [], extra=bricks, el=22)
prop_icon('medicina', [], extra=bowl, el=30)
prop_icon('era', [], extra=crown, el=28)
prop_icon('time', [], extra=hourglass, el=12)
