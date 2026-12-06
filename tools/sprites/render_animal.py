# Render animal sets (and the mounted rider set) as 8-direction sprites.
import sys, math, json, os, time
import bpy
from mathutils import Vector, Matrix, Euler
sys.path.append('/root/blend/scripts')
import alblib as lib
import albanims as A
from albanims import V

C = '/root/assets_src/FreeAssetsByKenneyNLandQuaternius/FreeModels by Quaternius[Patreon]/Characters and Animals/'
FARM = C + 'Farm Animals Animated  - Jun 2018/Blends/'
WOLF = C + 'Animal Pack Vol.2 - Jul 2017/Blends/Wolf.blend'
PPB_ISO = 8.18; K = 2.5

def append_blend(path):
    with bpy.data.libraries.load(path) as (src, dst):
        dst.objects = list(src.objects); dst.actions = list(src.actions)
    objs = [o for o in dst.objects if o]
    for o in objs:
        if o.type in ('MESH', 'ARMATURE'): bpy.context.scene.collection.objects.link(o)
    arm = [o for o in objs if o.type == 'ARMATURE'][0]
    meshes = [o for o in objs if o.type == 'MESH']
    acts = {a.name: a for a in dst.actions if a}
    return arm, meshes, acts

def principled(m, col):
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(b.outputs[0], out.inputs[0]); out.is_active_output = True
    for l in list(b.inputs['Base Color'].links): nt.links.remove(l)
    b.inputs['Base Color'].default_value = lib.hexcol(col) if isinstance(col, str) else col
    b.inputs['Roughness'].default_value = 0.9
    try: b.inputs['Specular IOR Level'].default_value = 0.2
    except KeyError: pass

def color_all(meshes, cmap, default=None):
    for o in meshes:
        for m in o.data.materials:
            if not m: continue
            col = cmap.get(m.name, cmap.get(m.name.split('.')[0], default))
            if col is None:
                c = m.diffuse_color; col = (c[0], c[1], c[2], 1)
            principled(m, col)
            print('MAT', m.name, col)

def bbox_h(objs):
    lib.upd(); dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in objs:
        oe = o.evaluated_get(dg); pts += [oe.matrix_world @ Vector(c) for c in oe.bound_box]
    return min(p.z for p in pts), max(p.z for p in pts)

def set_action(arm, act, frame):
    ad = arm.animation_data or arm.animation_data_create()
    ad.action = act
    if hasattr(ad, 'action_slot') and len(act.slots): ad.action_slot = act.slots[0]
    bpy.context.scene.frame_set(int(frame))

SPECS = {
    'oveja': dict(path=FARM + 'Sheep.blend', h=17, colors={'White': '#e9e3d3', 'Black': '#2b2520'},
                  anims=[('idle', 'Idle', 4, True), ('walk', 'Walk', 8, True), ('run', 'Run', 6, True), ('death', 'Death', 8, False)]),
    'jabali': dict(path=FARM + 'Pig.blend', h=15, colors={'Material': '#6a4a34', 'Material.003': '#3e2c20'}, default='#6a4a34',
                   anims=[('idle', 'Idle', 4, True), ('walk', 'Walk', 8, True), ('attack', 'Run', 8, True), ('death', 'Death', 8, False)]),
    'lobo': dict(path=WOLF, h=17, colors={'Wolf': '#7a746c'},
                 anims=[('idle', 'Idle', 4, True), ('walk', 'Walking', 8, True), ('attack', 'Walking', 8, True), ('death', 'Idle', 8, False)]),
}

def main():
    args = sys.argv[sys.argv.index('--') + 1:]
    name, outdir = args[0], args[1]
    yaw0 = math.radians(float(args[2])) if len(args) > 2 else 0.0
    dirs = [int(x) for x in args[3].split(',')] if len(args) > 3 else [1, 2, 3, 4, 5]
    lib.reset()
    RES = 176
    cam, sun, gp = lib.setup_scene(RES, PPB_ISO * K, 1.6, samples=28)
    sc = bpy.context.scene; sc['color_samples'] = 28; sc['no_shadow'] = 1; gp.hide_render = True
    sp = SPECS[name]
    arm, meshes, acts = append_blend(sp['path'])
    color_all(meshes, sp['colors'], sp.get('default'))
    # normalise: root empty holding the armature so facing/lunge transforms are ours
    root = bpy.data.objects.new('root', None); sc.collection.objects.link(root)
    arm.parent = root
    first = acts[sp['anims'][0][1]]
    set_action(arm, first, first.frame_range[0])
    z0, z1 = bbox_h(meshes)
    k = sp['h'] / ((z1 - z0) * 0.866 * PPB_ISO)
    root.scale = (k, k, k); root.location = (0, 0, -z0 * k)
    ax, ay = lib.anchor_px(cam)
    meta = {'set': name, 'K': K, 'res': RES, 'anchor': [ax, ay], 'dirs': dirs, 'anims': {}}
    t0 = time.time()
    for an, src, n, loop in sp['anims']:
        act = acts[src]; f0, f1 = act.frame_range
        os.makedirs(f'{outdir}/{an}', exist_ok=True)
        meta['anims'][an] = {'n': n, 'loop': loop}
        for i in range(n):
            kk = i / n if loop else i / (n - 1)
            set_action(arm, act, round(f0 + (f1 - f0) * kk) if an != 'attack' else round(f0 + (f1 - f0) * ((kk * 2) % 1)))
            lunge = 0.0; roll = 0.0; drop = 0.0
            if an == 'attack': lunge = max(0.0, math.sin(kk * 2 * math.pi)) * 0.55 * (1 if name == 'lobo' else .4)
            if an == 'death' and name == 'lobo': roll = min(1.0, kk * 1.6) * math.radians(88); drop = 0
            for d in dirs:
                face = -d * math.pi / 4 + math.pi / 2
                fwd = Vector((math.cos(face - math.pi / 2), math.sin(face - math.pi / 2), 0))
                root.rotation_euler = Euler((0, 0, face + yaw0), 'XYZ')
                if roll:
                    root.rotation_euler = (Matrix.Rotation(roll, 4, fwd) @ Matrix.Rotation(face + yaw0, 4, 'Z')).to_euler()
                root.location = Vector((0, 0, -z0 * k)) + fwd * lunge
                lib.upd()
                sc.render.filepath = f'{outdir}/{an}/c_{d}_{i}.png'; bpy.ops.render.render(write_still=True)
        print('ANIM', an, n, round(time.time() - t0, 1), flush=True)
    json.dump(meta, open(f'{outdir}/meta.json', 'w'))

MALE = C + 'Animated Men Characters - Feb 2019/FBX/Male_Casual.fbx'
def main_jinete():
    args = sys.argv[sys.argv.index('--') + 1:]
    outdir = args[1]
    dirs = [int(x) for x in args[3].split(',')] if len(args) > 3 else [1, 2, 3, 4, 5]
    lib.reset()
    RES = 200
    cam, sun, gp = lib.setup_scene(RES, PPB_ISO * K, 3.2, samples=28)
    sc = bpy.context.scene; sc['color_samples'] = 28; sc['no_shadow'] = 1; gp.hide_render = True
    horse, hmeshes, acts = append_blend(FARM + 'Horse.blend')
    color_all(hmeshes, {'Material.003': '#6e4526', 'Material.006': '#2a1a10'}, '#6e4526')
    root = bpy.data.objects.new('root', None); sc.collection.objects.link(root)
    horse.parent = root
    kh = 0.86; root.scale = (kh, kh, kh)
    set_action(horse, acts['Idle'], 0)
    # saddle cloth (team colour) on the horse's back
    cloth = lib.mat('blanketTeam', '#888888')
    trim = lib.mat('trim', '#d8b45a', rough=.5)
    parts = [lib.boxm('c0', 1.34, 1.6, .1, 0, 0, 0, cloth), lib.boxm('c1', .08, 1.6, .9, .79, 0, -.42, cloth), lib.boxm('c2', .08, 1.6, .9, -.79, 0, -.42, cloth),
             lib.boxm('c4', .32, 1.6, .1, .63, 0, -.03, cloth), lib.boxm('c5', .32, 1.6, .1, -.63, 0, -.03, cloth),
             lib.boxm('c3', .1, 1.64, .12, .8, 0, -.86, trim), lib.boxm('c6', .1, 1.64, .12, -.8, 0, -.86, trim)]
    blanket = lib.join(parts, 'blanket')
    lib.rest_pose(horse)
    b = horse.data.bones['Torso']
    blanket.parent = horse; blanket.parent_type = 'BONE'; blanket.parent_bone = 'Torso'
    lib.upd(); blanket.matrix_world = root.matrix_world @ Matrix.Translation((0, -0.1, 4.95)); lib.upd()
    # rider
    rider, rmeshes = lib.import_fbx(MALE)
    lib.fix_materials({'Shirt': '#b4b4b4', 'Pants': '#7a5a34', 'Socks': '#b98a5e', 'Shoes': '#4a3020', 'Skin': '#c58a5c', 'Hair': '#3a2414', 'Eyes': '#1a1410'})
    props = {}
    for kind, bone, local in (('spear', 'Palm.R', lib.grip_local(rider, 'R')),
                              ('shield', 'Torso', Matrix.Translation((0.52, 0.32, 0.42)) @ Matrix.Rotation(math.radians(90), 4, 'X') @ Matrix.Rotation(math.radians(20), 4, 'Z')),
                              ('helmet', 'Head', Matrix.Translation((0, 0.33, 0.0)) @ Matrix.Rotation(math.radians(-90), 4, 'X')),
                              ('plume', 'Head', Matrix.Translation((0, 0.55, 0.0)) @ Matrix.Rotation(math.radians(-90), 4, 'X'))):
        o = lib.make_prop(kind, 3); lib.attach(o, rider, bone, local); props[kind] = o
    rider.parent = horse; rider.parent_type = 'BONE'; rider.parent_bone = 'Torso'
    lib.upd()
    rider.matrix_world = Matrix.Translation(root.matrix_world @ Vector((0, -0.2, 4.9)) - Vector((0, 0, 2.05)))
    lib.upd()
    team = ['Shirt', 'shieldTeam', 'plumeTeam', 'blanketTeam']
    idle_src = lib.sample_pose(rider, lib.get_action('Man_Idle'), 1)
    def rider_pose(params):
        lib.apply_pose(rider, idle_src)
        lib.spine(rider, 6, 0, 0)
        # legs straddle the horse
        lib.upd()
        mw_inv = rider.matrix_world.inverted()
        for sd, x in (('L', .95), ('R', -.95)):
            tgt = Vector((x, -0.55, 0.55))
            lib.ik2(rider, 'UpperLeg.' + sd, 'LowerLeg.' + sd, tgt, Vector((0, -1, 0)))
        A.apply_params(rider, params)
    ax, ay = lib.anchor_px(cam)
    meta = {'set': 'jinete', 'K': K, 'res': RES, 'anchor': [ax, ay], 'dirs': dirs, 'anims': {}}
    anims = [('idle', 'Idle', 4, True, None), ('walk', 'Run', 8, True, None), ('attack', 'Idle', 8, True, A.THRUST), ('death', 'Death', 8, False, None)]
    t0 = time.time()
    for an, src, n, loop, keys in anims:
        act = acts[src]; f0, f1 = act.frame_range
        os.makedirs(f'{outdir}/{an}', exist_ok=True)
        meta['anims'][an] = {'n': n, 'loop': loop}
        for i in range(n):
            kk = i / n if loop else i / (n - 1)
            set_action(horse, act, round(f0 + (f1 - f0) * kk) if keys is None else f0)
            params = A.interp(keys, kk) if keys else A.SPEAR_HOLD
            rider_pose(params)
            for d in dirs:
                root.rotation_euler = (0, 0, -d * math.pi / 4 + math.pi / 2)
                lib.upd()
                sc.render.filepath = f'{outdir}/{an}/c_{d}_{i}.png'; bpy.ops.render.render(write_still=True)
                lib.set_mask_mode(True, team)
                sc.render.filepath = f'{outdir}/{an}/m_{d}_{i}.png'; bpy.ops.render.render(write_still=True)
                lib.set_mask_mode(False, team)
        print('ANIM', an, n, round(time.time() - t0, 1), flush=True)
    json.dump(meta, open(f'{outdir}/meta.json', 'w'))

if sys.argv[sys.argv.index('--') + 1] == 'jinete': main_jinete()
else: main()
