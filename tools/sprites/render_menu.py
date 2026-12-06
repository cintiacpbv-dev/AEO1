# Key art for the start menu: dawn over a river valley, built only from the CC0 models used in the game.
import sys, math, random, os
import bpy
from mathutils import Vector, Matrix, Euler
sys.path.append('/root/blend/scripts')
import alblib as lib
import albanims as A

def exec_head(path, stop):
    src = open(path).read(); src = src[:src.index(stop)]
    g = {'__name__': 'x'}; exec(compile(src, path, 'exec'), g); return g
FL = exec_head('/root/blend/scripts/render_flora.py', '\ndef render_one')
AN = exec_head('/root/blend/scripts/render_animal.py', '\nSPECS')
import render_human as RH

OUT = sys.argv[sys.argv.index('--') + 1]
RX, RY, SAMPLES = [int(v) for v in sys.argv[sys.argv.index('--') + 2].split(',')]
rnd = random.Random(7)
lib.reset()
sc = bpy.context.scene
HEX = lib.hexcol
BLUE = '#3b6fc4'

def recolor_team():
    for m in bpy.data.materials:
        base = m.name.split('.')[0]
        b = m.node_tree.nodes.get('Principled BSDF') if m.node_tree else None
        if b and base in ('Shirt', 'Dress', 'shieldTeam', 'plumeTeam', 'blanketTeam'):
            b.inputs['Base Color'].default_value = HEX(BLUE)

def pose_char(arm, props, anims, anim_name, idx):
    for name, frames, vis, loop in anims:
        if name == anim_name: break
    (act, fr), params, two = frames[idx]
    loc, rot = arm.location.copy(), arm.rotation_euler.copy()
    arm.location = (0, 0, 0); arm.rotation_euler = (0, 0, 0); lib.upd()
    lib.apply_pose(arm, lib.sample_pose(arm, act, fr))
    if params: A.apply_params(arm, params, two_hand=two)
    else: lib.curl_fingers(arm, 'R', -1.2); lib.curl_fingers(arm, 'L', -0.6)
    for pn, o in props.items(): o.hide_render = pn not in vis
    arm.location = loc; arm.rotation_euler = rot; lib.upd()

def yaw_to(fx, fy):  # rotation that turns the model's -Y forward into (fx, fy)
    return math.atan2(fx, -fy)

def place(obj, x, y, yaw, z=0.0):
    obj.location = (x, y, z); obj.rotation_euler = (0, 0, yaw); lib.upd()

# ---------------------------------------------------------------- characters (built first: fix_materials touches every material)
chars = []
arm, props, anims, team = RH.build('man'); pose_char(arm, props, anims, 'chop', 2); chars.append(('man', arm))
place(arm, -12.0, -13.0, yaw_to(-0.75, -0.45))
arm2, props2, anims2, _ = RH.build('fem'); pose_char(arm2, props2, anims2, 'walk_food', 1)
place(arm2, -5.0, -17.5, yaw_to(0.75, -0.6))
arm3, props3, anims3, _ = RH.build('lancero_e2'); pose_char(arm3, props3, anims3, 'idle', 0)
place(arm3, 16.5, -3.0, yaw_to(-0.7, -0.7))
H = 0
lib.upd(); dg = bpy.context.evaluated_depsgraph_get()
for o in bpy.data.objects:
    if o.type == 'MESH' and o.parent == arm3:
        oe = o.evaluated_get(dg); H = max(H, max((oe.matrix_world @ Vector(c)).z for c in oe.bound_box))
print('HUMAN H', H)

# horse + rider (same set-up as the jinete sprites)
horse, hmeshes, acts = AN['append_blend'](AN['FARM'] + 'Horse.blend')
AN['color_all'](hmeshes, {'Material.003': '#6e4526', 'Material.006': '#2a1a10'}, '#6e4526')
hroot = bpy.data.objects.new('hroot', None); sc.collection.objects.link(hroot)
horse.parent = hroot; kh = 0.86; hroot.scale = (kh, kh, kh)
lib.rest_pose(horse)
cloth = lib.mat('blanketTeam', '#888888'); trim = lib.mat('trim', '#d8b45a', rough=.5)
parts = [lib.boxm('c0', 1.34, 1.6, .1, 0, 0, 0, cloth), lib.boxm('c1', .08, 1.6, .9, .79, 0, -.42, cloth), lib.boxm('c2', .08, 1.6, .9, -.79, 0, -.42, cloth),
         lib.boxm('c4', .32, 1.6, .1, .63, 0, -.03, cloth), lib.boxm('c5', .32, 1.6, .1, -.63, 0, -.03, cloth),
         lib.boxm('c3', .1, 1.64, .12, .8, 0, -.86, trim), lib.boxm('c6', .1, 1.64, .12, -.8, 0, -.86, trim)]
blanket = lib.join(parts, 'blanket')
blanket.parent = horse; blanket.parent_type = 'BONE'; blanket.parent_bone = 'Torso'
lib.upd(); blanket.matrix_world = hroot.matrix_world @ Matrix.Translation((0, -0.1, 4.95)); lib.upd()
rider, _ = lib.import_fbx(AN['C'] + 'Animated Men Characters - Feb 2019/FBX/Male_Casual.fbx')
lib.fix_materials({'Shirt': '#b4b4b4', 'Pants': '#7a5a34', 'Socks': '#b98a5e', 'Shoes': '#4a3020', 'Skin': '#c58a5c', 'Hair': '#3a2414', 'Eyes': '#1a1410'})
for kind, bone, local in (('spear', 'Palm.R', lib.grip_local(rider, 'R')),
                          ('shield', 'Torso', Matrix.Translation((0.52, 0.32, 0.42)) @ Matrix.Rotation(math.radians(90), 4, 'X') @ Matrix.Rotation(math.radians(20), 4, 'Z')),
                          ('helmet', 'Head', Matrix.Translation((0, 0.33, 0.0)) @ Matrix.Rotation(math.radians(-90), 4, 'X')),
                          ('plume', 'Head', Matrix.Translation((0, 0.55, 0.0)) @ Matrix.Rotation(math.radians(-90), 4, 'X'))):
    o = lib.make_prop(kind, 3); lib.attach(o, rider, bone, local)
rider.parent = horse; rider.parent_type = 'BONE'; rider.parent_bone = 'Torso'
lib.upd(); rider.matrix_world = Matrix.Translation(hroot.matrix_world @ Vector((0, -0.2, 4.9)) - Vector((0, 0, 2.05))); lib.upd()
lib.apply_pose(rider, lib.sample_pose(rider, lib.get_action('Man_Idle'), 1)); lib.spine(rider, 6, 0, 0)
for sd, x in (('L', .95), ('R', -.95)):
    lib.ik2(rider, 'UpperLeg.' + sd, 'LowerLeg.' + sd, Vector((x, -0.55, 0.55)), Vector((0, -1, 0)))
A.apply_params(rider, A.SPEAR_HOLD)
recolor_team()

# sheep grazing by the river
sheep = []
for i, (x, y, fx, fy) in enumerate(((3.0, 4.0, -1, -.3), (6.5, 6.5, .4, -1), (0.5, 8.0, 1, .2), (8.5, 2.5, -.6, -.8))):
    s, smeshes, sacts = AN['append_blend'](AN['FARM'] + 'Sheep.blend')
    AN['color_all'](smeshes, {'White': '#e9e3d3', 'Black': '#2b2520'})
    r = bpy.data.objects.new('sroot%d' % i, None); sc.collection.objects.link(r); s.parent = r
    act = next(a for n, a in sacts.items() if n.split('.')[0] == 'Idle'); f0, f1 = act.frame_range
    lib.apply_pose(s, lib.sample_pose(s, act, f0 + (f1 - f0) * (0.2 + 0.2 * i)))
    z0, z1 = AN['bbox_h'](smeshes)
    k = 0.46 * H / (z1 - z0); r.scale = (k, k, k)
    r.location = (x, y, -z0 * k); r.rotation_euler = (0, 0, yaw_to(fx, fy))
    sheep.append(r)
# the horse pose comes last because set_action keeps the action live
hidle = next(a for n, a in acts.items() if n.split('.')[0] == 'Idle')
AN['set_action'](horse, hidle, hidle.frame_range[0] + 6)
hroot.location = (10.5, -9.0, 0); hroot.rotation_euler = (0, 0, yaw_to(-0.85, -0.55)); lib.upd()

# ---------------------------------------------------------------- flora
def mk_template(path, tint=None):
    root, objs, dims = FL['load'](path); FL['fix_mats'](objs, tint)
    lib.upd()
    for o in objs:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
    bpy.data.objects.remove(root, do_unlink=True)
    ob = lib.join(objs, os.path.basename(path)) if len(objs) > 1 else objs[0]
    ob.hide_render = True; ob.location = (0, 0, -1000)
    return ob, dims.z
def inst(t, x, y, h, yaw=None):
    ob, hz = t; o = ob.copy(); sc.collection.objects.link(o); o.hide_render = False
    k = h / hz; o.matrix_world = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(yaw if yaw is not None else rnd.uniform(0, 6.28), 4, 'Z') @ Matrix.Diagonal((k, k, k, 1))
    return o
GL = FL['G']
T = {n: mk_template(GL + n + '.gltf') for n in ('CommonTree_1', 'CommonTree_2', 'CommonTree_3', 'CommonTree_5', 'Pine_1', 'Pine_2', 'Pine_3', 'Birch_1',
                                                'Bush_Common', 'Bush_Large', 'Grass_Common_Short', 'Grass_Common_Tall', 'Grass_Wispy_Short', 'Flower_3_Group',
                                                'Flower_4_Group', 'Fern_1', 'Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3', 'Plant_1')}
# framing trees
inst(T['CommonTree_1'], -27, -4, 4.4 * H, 0.6)
inst(T['CommonTree_3'], -17.5, -8.5, 3.2 * H, 2.0)   # the one being chopped
inst(T['Pine_2'], 30, 2, 4.6 * H)
inst(T['CommonTree_2'], 24, -3, 3.4 * H)
inst(T['Birch_1'], -34, 12, 4.0 * H)
# berry bushes and rocks
for x, y, h in ((-21, -15, .55), (-24.5, -12.5, .7), (-8, -6, .45)):
    o = inst(T['Bush_Common'], x, y, h * H)
    for b in FL['berries']([o], 16, int(x * 7)):
        mw = b.matrix_world.copy(); b.parent = o; b.matrix_world = mw
for x, y, h, n in ((23.5, -19, .42, 'Rock_Medium_1'), (25.5, -17.5, .3, 'Rock_Medium_2'), (-30, -16, .35, 'Rock_Medium_3'), (14, 8, .25, 'Rock_Medium_2')):
    inst(T[n], x, y, h * H)
# forest belt behind the river
for i in range(110):
    x = rnd.uniform(-170, 170); y = rnd.uniform(60, 170)
    if abs(x) < 20 + (170 - y) * .45: continue
    inst(T[rnd.choice(['Pine_1', 'Pine_2', 'Pine_3', 'Pine_3', 'CommonTree_5'])], x, y, rnd.uniform(3.0, 4.8) * H)
for i in range(22):
    side = rnd.choice((-1, 1)); x = side * rnd.uniform(30, 80); y = rnd.uniform(-5, 50)
    inst(T[rnd.choice(['CommonTree_1', 'CommonTree_2', 'CommonTree_5', 'Pine_1', 'Birch_1'])], x, y, rnd.uniform(3.0, 4.4) * H)
# shrubs on the far plain
for i in range(40):
    x = rnd.uniform(-90, 90); y = rnd.uniform(30, 75)
    if abs(y - (21 + 7 * math.sin(x * .045) + 3 * math.sin(x * .11 + 1))) < 9: continue
    inst(T[rnd.choice(['Bush_Common', 'Bush_Large', 'Grass_Common_Tall'])], x, y, rnd.uniform(.4, .8) * H)
# ground cover
for i in range(700):
    x = rnd.uniform(-45, 45); y = rnd.uniform(-32, 13)
    n = rnd.choice(['Grass_Common_Short'] * 5 + ['Grass_Common_Tall'] * 2 + ['Grass_Wispy_Short'] * 3 + ['Flower_3_Group', 'Flower_4_Group', 'Fern_1'])
    inst(T[n], x, y, rnd.uniform(.12, .22) * H * (1.4 if n.startswith(('Fern', 'Plant')) else 1))

# ---------------------------------------------------------------- terrain, river, hills
def principled(name, col, rough=.9, **kw):
    m = bpy.data.materials.new(name); b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = HEX(col); b.inputs['Roughness'].default_value = rough
    for k, v in kw.items(): b.inputs[k].default_value = v
    return m, b
gm, gb = principled('groundM', '#5d8a3a', .95)
nt = gm.node_tree
tc = nt.nodes.new('ShaderNodeTexCoord')
n1 = nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = .035; n1.inputs['Detail'].default_value = 6
nt.links.new(tc.outputs['Object'], n1.inputs['Vector'])
r1 = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(n1.outputs['Fac'], r1.inputs[0])
r1.color_ramp.elements[0].position = .35; r1.color_ramp.elements[0].color = HEX('#4b7a2e')
r1.color_ramp.elements[1].position = .7; r1.color_ramp.elements[1].color = HEX('#86ad4c')
n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = .5; n2.inputs['Detail'].default_value = 3
nt.links.new(tc.outputs['Object'], n2.inputs['Vector'])
mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = .25
nt.links.new(r1.outputs['Color'], mx.inputs[6]); nt.links.new(n2.outputs['Color'], mx.inputs[7])
nt.links.new(mx.outputs[2], gb.inputs['Base Color'])
bpy.ops.mesh.primitive_plane_add(size=900, location=(0, 300, 0)); g = bpy.context.active_object; g.data.materials.append(gm)

def band(name, pts, w, z, m):
    import bmesh
    bm = bmesh.new(); prev = None
    for i, p in enumerate(pts):
        q = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]; nrm = Vector((-q.y, q.x, 0)).normalized()
        a = bm.verts.new((p.x + nrm.x * w / 2, p.y + nrm.y * w / 2, z)); b = bm.verts.new((p.x - nrm.x * w / 2, p.y - nrm.y * w / 2, z))
        if prev: bm.faces.new((prev[0], prev[1], b, a))
        prev = (a, b)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(m)
    return o
river = [Vector((t, 21 + 7 * math.sin(t * .045) + 3 * math.sin(t * .11 + 1), 0)) for t in range(-160, 161, 4)]
band('bank', river, 15, .02, principled('bankM', '#9c8a5c', .95)[0])
band('bank2', river, 11, .04, principled('mudM', '#6e5f40', .9)[0])
wm, wb = principled('waterM', '#16455a', .03, **{'IOR': 1.33})
nt = wm.node_tree; nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.2; nz.inputs['Detail'].default_value = 4
bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .12
nt.links.new(nz.outputs['Fac'], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], wb.inputs['Normal'])
band('water', river, 9, .07, wm)
for x, y, sx, sy, sz, col in ((-150, 230, 120, 50, 26, '#5f8a4e'), (20, 260, 140, 60, 30, '#6a8c5c'), (180, 240, 110, 50, 24, '#5f8a4e'),
                              (-90, 420, 200, 80, 46, '#7d86a6'), (140, 450, 220, 90, 40, '#8590ae'), (30, 520, 180, 70, 38, '#8a94b4')):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, location=(x, y, 0)); o = bpy.context.active_object
    o.scale = (sx, sy, sz); hm, hb = principled('hill', col, .95)
    hb.inputs['Emission Color'].default_value = HEX('#e8c6b0'); hb.inputs['Emission Strength'].default_value = .0 if y < 300 else .14
    o.data.materials.append(hm)
    for p in o.data.polygons: p.use_smooth = True

# ---------------------------------------------------------------- sky, light, camera
w = bpy.data.worlds.new('sky'); sc.world = w; nt = w.node_tree; nt.nodes.clear()
out = nt.nodes.new('ShaderNodeOutputWorld'); bg = nt.nodes.new('ShaderNodeBackground')
tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sep.inputs[0])
mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -.05; mr.inputs['From Max'].default_value = .4
nt.links.new(sep.outputs['Z'], mr.inputs['Value'])
ramp = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(mr.outputs['Result'], ramp.inputs[0])
cr = ramp.color_ramp
cr.elements[0].position = 0; cr.elements[0].color = HEX('#ffc27a'); cr.elements[1].position = 1; cr.elements[1].color = HEX('#33528f')
for pos, col in ((.12, '#f49c78'), (.32, '#c39ab4'), (.6, '#7590c8')):
    e = cr.elements.new(pos); e.color = HEX(col)
dot = nt.nodes.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
nt.links.new(tc.outputs['Generated'], dot.inputs[0]); dot.inputs[1].default_value = Vector((0.33, 0.94, 0.04)).normalized()
gl = nt.nodes.new('ShaderNodeMapRange'); gl.inputs['From Min'].default_value = .9; gl.inputs['To Max'].default_value = .75; gl.inputs['From Max'].default_value = 1.0
nt.links.new(dot.outputs['Value'], gl.inputs['Value'])
pw = nt.nodes.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 2.2; nt.links.new(gl.outputs['Result'], pw.inputs[0])
glow = nt.nodes.new('ShaderNodeMix'); glow.data_type = 'RGBA'; glow.blend_type = 'ADD'
nt.links.new(pw.outputs[0], glow.inputs['Factor']); nt.links.new(ramp.outputs['Color'], glow.inputs[6]); glow.inputs[7].default_value = HEX('#fff0c8')
nt.links.new(glow.outputs[2], bg.inputs['Color'])
lp = nt.nodes.new('ShaderNodeLightPath'); st = nt.nodes.new('ShaderNodeMix'); st.data_type = 'FLOAT'
nt.links.new(lp.outputs['Is Camera Ray'], st.inputs['Factor']); st.inputs[2].default_value = .8; st.inputs[3].default_value = 1.0
nt.links.new(st.outputs[0], bg.inputs['Strength']); nt.links.new(bg.outputs[0], out.inputs[0])

sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun)
ldir = Vector((0.82, 0.42, 0.38)).normalized()
sun.rotation_euler = ldir.to_track_quat('Z', 'Y').to_euler()
sun.data.energy = 6.0; sun.data.angle = math.radians(3); sun.data.color = (1.0, 0.80, 0.58)

# rising sun with a soft halo behind the far hills
sp = Vector((330, 1300, 150))
bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=26, location=sp); sd = bpy.context.active_object
smm = bpy.data.materials.new('sunDisc'); nt2 = smm.node_tree; nt2.nodes.clear()
o2 = nt2.nodes.new('ShaderNodeOutputMaterial'); em = nt2.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = HEX('#fff3d6'); em.inputs[1].default_value = 8
nt2.links.new(em.outputs[0], o2.inputs[0]); sd.data.materials.append(smm)
bpy.ops.mesh.primitive_plane_add(size=2, location=sp + Vector((0, 30, 0))); halo = bpy.context.active_object
halo.scale = (420, 420, 1); halo.rotation_euler = (math.radians(90), 0, math.atan2(-sp.x, sp.y))
hm2 = bpy.data.materials.new('halo'); nt2 = hm2.node_tree; nt2.nodes.clear()
o2 = nt2.nodes.new('ShaderNodeOutputMaterial'); tc2 = nt2.nodes.new('ShaderNodeTexCoord'); grd = nt2.nodes.new('ShaderNodeTexGradient'); grd.gradient_type = 'SPHERICAL'
nt2.links.new(tc2.outputs['Object'], grd.inputs[0])
pw2 = nt2.nodes.new('ShaderNodeMath'); pw2.operation = 'POWER'; pw2.inputs[1].default_value = 2.4; nt2.links.new(grd.outputs['Fac'], pw2.inputs[0])
em2 = nt2.nodes.new('ShaderNodeEmission'); em2.inputs[0].default_value = HEX('#ffd9a8')
mul = nt2.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 2.2; nt2.links.new(pw2.outputs[0], mul.inputs[0]); nt2.links.new(mul.outputs[0], em2.inputs[1])
tr = nt2.nodes.new('ShaderNodeBsdfTransparent'); add = nt2.nodes.new('ShaderNodeAddShader')
nt2.links.new(tr.outputs[0], add.inputs[0]); nt2.links.new(em2.outputs[0], add.inputs[1]); nt2.links.new(add.outputs[0], o2.inputs[0])
halo.data.materials.append(hm2)
for ob in (sd, halo):
    ob.visible_shadow = False; ob.visible_diffuse = False

cd = bpy.data.cameras.new('cam'); cd.lens = 30; cd.sensor_fit = 'HORIZONTAL'; cd.clip_end = 2000
cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (0, -40, 5.8)
tgt = Vector((0, 30, 8.0)); cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()

sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES
sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 2; sc.cycles.glossy_bounces = 2; sc.cycles.transparent_max_bounces = 48
try:
    sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'
except Exception as e: print('NO DENOISE', e)
sc.render.film_transparent = False
sc.render.resolution_x = RX; sc.render.resolution_y = RY; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'
sc.view_settings.exposure = 0.55
try: sc.view_settings.look = 'AgX - Punchy'
except Exception: pass
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGB'
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print('MENU DONE', OUT)
