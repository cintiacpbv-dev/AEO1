# Render static flora/resource sprites (trees, berry bushes, stone piles, ground decoration).
import sys, math, json, os, random
import bpy, bmesh
from mathutils import Vector, Matrix
sys.path.append('/root/blend/scripts')
import alblib as lib

G = '/root/assets_src/tilak/quaternius/stylized-nature-megakit/glTF/'
PALM = '/root/assets_src/FreeAssetsByKenneyNLandQuaternius/FreeModels by Quaternius[Patreon]/Nature/Desert Pack - Apr 2016/Blend/'
PPB_ISO = 8.18; K = 2.5

def load(path):
    before = set(bpy.data.objects)
    if path.endswith('.gltf') or path.endswith('.glb'):
        bpy.ops.import_scene.gltf(filepath=path)
    else:
        with bpy.data.libraries.load(path) as (src, dst):
            dst.objects = [n for n in src.objects]
        for o in dst.objects:
            if o and o.type == 'MESH': bpy.context.scene.collection.objects.link(o)
        for im in bpy.data.images:
            if im.filepath and 'PalmTree' in im.filepath:
                im.filepath = PALM + 'Textures/PalmTree.png'; im.reload()
    objs = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']
    root = bpy.data.objects.new('root', None); bpy.context.scene.collection.objects.link(root)
    for o in objs:
        mw = o.matrix_world.copy(); o.parent = root; o.matrix_world = mw
    lib.upd()
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    mn = Vector([min(p[i] for p in pts) for i in range(3)]); mx = Vector([max(p[i] for p in pts) for i in range(3)])
    for o in objs:
        o.matrix_world = Matrix.Translation(Vector((-(mn.x + mx.x) / 2, -(mn.y + mx.y) / 2, -mn.z))) @ o.matrix_world
    lib.upd()
    return root, objs, (mx - mn)

LEAF = {'Leaves_NormalTree': ('#4a8a2c', '#b4dc62'), 'Leaves_Pine': ('#2a5a2c', '#7cb04c'), 'Leaves_Birch': ('#6a8a2a', '#d2e070'),
        'Leaves_TwistedTree': ('#3e7a2c', '#9ccc55'), 'Leaves_GiantPine': ('#3a7230', '#94c454'), 'Leaves': ('#4a8a2c', '#b4dc62')}
def leafify(m, cols):
    nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
    tex = None
    for l in b.inputs['Base Color'].links: tex = l.from_node
    vc = nt.nodes.new('ShaderNodeVertexColor')
    bw = nt.nodes.new('ShaderNodeRGBToBW'); nt.links.new(vc.outputs[0], bw.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(bw.outputs[0], ramp.inputs[0])
    ramp.color_ramp.elements[0].color = lib.hexcol(cols[0]); ramp.color_ramp.elements[1].color = lib.hexcol(cols[1])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 0.22
    nt.links.new(ramp.outputs['Color'], mix.inputs[6])
    if tex: nt.links.new(tex.outputs[0], mix.inputs[7])
    else: mix.inputs[7].default_value = (1, 1, 1, 1)
    nt.links.new(mix.outputs[2], b.inputs['Base Color'])

def palmify(m):
    nt = m.node_tree
    out = nt.nodes.get('Material Output'); sh = out.inputs['Surface'].links[0].from_node if out.inputs['Surface'].links else None
    tex = [n for n in nt.nodes if n.type == 'TEX_IMAGE']
    if not tex or not sh: return
    hsv = nt.nodes.new('ShaderNodeHueSaturation'); hsv.inputs['Saturation'].default_value = 0.85; hsv.inputs['Value'].default_value = 0.5
    hsv.inputs['Hue'].default_value = 0.5
    nt.links.new(tex[0].outputs['Color'], hsv.inputs['Color'])
    tgt = sh.inputs.get('Color') or sh.inputs.get('Base Color')
    nt.links.new(hsv.outputs['Color'], tgt)

def fix_mats(objs, tint=None):
    for o in objs:
        for m in o.data.materials:
            if not m or not m.node_tree: continue
            base = m.name.split('.')[0]
            if base in LEAF and m.node_tree.nodes.get('Principled BSDF'): leafify(m, LEAF[base])
            if not m.node_tree.nodes.get('Principled BSDF') and any(n.type == 'TEX_IMAGE' for n in m.node_tree.nodes): palmify(m)
            b = m.node_tree.nodes.get('Principled BSDF')
            if b:
                b.inputs['Roughness'].default_value = 0.85
                try: b.inputs['Specular IOR Level'].default_value = 0.2
                except KeyError: pass
            if tint and m.name.split('.')[0] in tint and b:
                for l in list(b.inputs['Base Color'].links): m.node_tree.links.remove(l)
                b.inputs['Base Color'].default_value = lib.hexcol(tint[m.name.split('.')[0]])

def berries(objs, n, seed):
    rnd = random.Random(seed)
    red = lib.mat('berryRed', '#c0203a', rough=.35)
    dark = lib.mat('berryDark', '#7a1028', rough=.35)
    faces = []
    for o in objs:
        me = o.data
        for p in me.polygons:
            c = o.matrix_world @ p.center; nn = (o.matrix_world.to_3x3() @ p.normal).normalized()
            if nn.z > -0.1 and c.z > 0.25: faces.append((c, nn, p.area))
    out = []
    if not faces: return out
    for i in range(n):
        c, nn, _ = rnd.choice(faces)
        r = rnd.uniform(.11, .15)
        s = lib.sphere('b%d' % i, r, c + nn * r * 0.8, red if i % 3 else dark, sub=1)
        out.append(s)
    return out

def render_one(name, out, cam, sc):
    sc.render.filepath = f'{out}/{name}.png'; bpy.ops.render.render(write_still=True)

def clear_assets():
    for o in list(bpy.data.objects):
        if o.name not in ('cam', 'sun', 'ground'): bpy.data.objects.remove(o, do_unlink=True)

def main():
    out = sys.argv[sys.argv.index('--') + 1]
    only = sys.argv[sys.argv.index('--') + 2].split(',') if len(sys.argv) > sys.argv.index('--') + 2 else None
    os.makedirs(out, exist_ok=True)
    lib.reset()
    RES = 260
    cam, sun, gp = lib.setup_scene(RES, PPB_ISO * K, 3.2 * 0 + 4.0, samples=40)
    sc = bpy.context.scene
    sc.cycles.transparent_max_bounces = 48; sc.cycles.max_bounces = 48
    ax, ay = lib.anchor_px(cam)
    meta = {'K': K, 'res': RES, 'anchor': [ax, ay], 'items': {}}
    # (name, file, target height in iso px, yaw deg, extra)
    TREES = [('tree0', 'CommonTree_1', 62, 10), ('tree1', 'CommonTree_2', 58, 70), ('tree2', 'CommonTree_3', 60, 130),
             ('tree3', 'CommonTree_4', 56, 200), ('tree4', 'CommonTree_5', 60, 300), ('pine0', 'Pine_1', 66, 0),
             ('pine1', 'Pine_2', 62, 90), ('pine2', 'Pine_3', 70, 180), ('pine3', 'Pine_4', 64, 40), ('birch0', 'Birch_1', 70, 30),
             ('birch1', 'Birch_2', 66, 160)]
    jobs = []
    for n, f, h, yaw in TREES: jobs.append((n, G + f + '.gltf', h, yaw, None))
    jobs += [('palm0', PALM + 'BigPalmTree.blend', 64, 30, None), ('palm1', PALM + 'SmallPalmTree.blend', 54, 140, None)]
    for v, f in enumerate(('Bush_Common', 'Bush_Large')):
        for st, nb in ((3, 34), (2, 18), (1, 8), (0, 0)):
            jobs.append((f'bush{v}_{st}', G + f + '.gltf', 20 if v == 0 else 22, 40 + v * 90, ('berries', nb, v)))
    jobs += [('rocks0', 'pile', 22, 0, ('pile', 0)), ('rocks1', 'pile', 22, 0, ('pile', 1))]
    DECO = [('grass0', 'Grass_Common_Short', 9), ('grass1', 'Grass_Common_Tall', 12), ('grass2', 'Grass_Wispy_Short', 10), ('wheat0', 'Grass_Wheat', 12),
            ('flower0', 'Flower_1_Group', 10), ('flower1', 'Flower_2_Group', 10), ('flower2', 'Flower_3_Group', 10), ('flower3', 'Flower_4_Group', 10),
            ('flower4', 'Flower_7_Group', 10), ('fern0', 'Fern_1', 10), ('mush0', 'Mushroom_Common', 6), ('mush1', 'Mushroom_RedCap', 6),
            ('plant0', 'Plant_1', 10), ('plant1', 'Plant_7', 11), ('clover0', 'Clover_1', 6)]
    for n, f, h in DECO: jobs.append((n, G + f + '.gltf', h, 0, None))
    for name, path, h, yaw, extra in jobs:
        if only and not any(name.startswith(o) for o in only): continue
        clear_assets()
        if extra and extra[0] == 'pile':
            rnd = random.Random(extra[1] * 7 + 3)
            parts = []
            layout = [((-.9, .6, 0), 1.0, 'Rock_Medium_1'), ((1.0, .4, 0), .85, 'Rock_Medium_2'), ((.1, -1.0, 0), .9, 'Rock_Medium_3'), ((.2, .3, .0), 1.15, 'Rock_Medium_4')]
            if extra[1] == 1: layout = [((-.8, -.5, 0), 1.1, 'Rock_Medium_2'), ((.9, -.2, 0), .9, 'Rock_Medium_4'), ((0, .9, 0), 1.0, 'Rock_Medium_1'), ((.1, 0, 0), 1.2, 'Rock_Medium_3')]
            for pos, s, f in layout:
                r, objs, dims = load(G + f + '.gltf')
                r.location = Vector(pos) * 1.3; r.scale = (s, s, s * .8); r.rotation_euler = (0, 0, rnd.uniform(0, 6.28))
                fix_mats(objs); parts.append(r)
            lib.upd()
            pts = [o.matrix_world @ Vector(c) for o in bpy.data.objects if o.type == 'MESH' and o.name != 'ground' for c in o.bound_box]
            hz = max(p.z for p in pts)
            k = h / (hz * 0.866 * PPB_ISO)
            for r in parts: r.location *= k; r.scale = tuple(v * k for v in r.scale)
        else:
            root, objs, dims = load(path)
            fix_mats(objs)
            if 'Palm' in path:
                # old blend: make sure it stands upright (largest extent along z expected)
                pass
            k = h / (dims.z * 0.866 * PPB_ISO)
            root.scale = (k, k, k); root.rotation_euler = (0, 0, math.radians(yaw))
            lib.upd()
            if extra and extra[0] == 'berries' and extra[1]:
                bs = berries(objs, extra[1], extra[2] * 13 + 5)
                for b in bs:
                    mw = b.matrix_world.copy(); b.parent = root; b.matrix_world = mw
                lib.upd()
        render_one(name, out, cam, sc)
        meta['items'][name] = True
        print('ITEM', name, flush=True)
    json.dump(meta, open(f'{out}/meta.json', 'w'))

main()
