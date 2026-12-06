# Albor sprite pipeline: helpers for rendering CC0 rigged models as isometric sprites.
import bpy, bmesh, math, os, sys, json
from mathutils import Vector, Matrix, Quaternion, Euler
from bpy_extras.object_utils import world_to_camera_view

EL = math.radians(30.0)   # 2:1 dimetric => camera elevation 30 deg
AZ = math.radians(45.0)
F = Vector((0, -1, 0)); RT = Vector((-1, 0, 0)); UP = Vector((0, 0, 1))   # model space: forward, right, up

def upd():
    bpy.context.view_layer.update()

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def srgb2lin(c):
    c = c / 255.0 if c > 1 else c
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def hexcol(h, a=1.0):
    h = h.lstrip('#')
    return (srgb2lin(int(h[0:2], 16)), srgb2lin(int(h[2:4], 16)), srgb2lin(int(h[4:6], 16)), a)

# ------------------------------------------------------------------ scene
def setup_scene(res, ppb, zc, samples=24, sun_az=-105, sun_el=58, sun_e=3.2, amb=0.6):
    sc = bpy.context.scene
    cd = bpy.data.cameras.new('cam'); cd.type = 'ORTHO'; cd.ortho_scale = res / ppb
    cd.clip_start = 0.1; cd.clip_end = 400
    cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    tgt = Vector((0, 0, zc)); d = 100
    cam.location = tgt + Vector((d * math.cos(EL) * math.sin(AZ), -d * math.cos(EL) * math.cos(AZ), d * math.sin(EL)))
    cam.rotation_euler = (math.radians(90) - EL, 0, AZ)
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun)
    # sun_az: direction the light comes FROM, measured like camera azimuth (0 = from -Y side)
    sa, se = math.radians(sun_az), math.radians(sun_el)
    ldir = Vector((math.cos(se) * math.sin(sa), -math.cos(se) * math.cos(sa), math.sin(se)))
    sun.rotation_euler = ldir.to_track_quat('Z', 'Y').to_euler()
    sun.data.energy = sun_e; sun.data.angle = math.radians(6)
    sun.data.color = (1.0, 0.96, 0.88)
    w = bpy.data.worlds.new('w'); sc.world = w
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.62, 0.70, 0.82, 1); bg.inputs[1].default_value = amb
    sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 3; sc.cycles.diffuse_bounces = 2; sc.cycles.glossy_bounces = 1; sc.cycles.transparent_max_bounces = 4
    sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = res; sc.render.resolution_percentage = 100
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    sc.view_settings.exposure = 0; sc.view_settings.gamma = 1
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    # shadow catcher ground
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0))
    gp = bpy.context.active_object; gp.name = 'ground'; gp.is_shadow_catcher = True
    return cam, sun, gp

def anchor_px(cam, p=Vector((0, 0, 0))):
    sc = bpy.context.scene
    co = world_to_camera_view(sc, cam, p)
    return co.x * sc.render.resolution_x, (1 - co.y) * sc.render.resolution_y

# ------------------------------------------------------------------ materials
def mat(name, col, rough=0.8, metal=0.0, emit=None):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = hexcol(col) if isinstance(col, str) else col
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Alpha'].default_value = 1
    return m

def fix_materials(colors, rough=0.82):
    for m in bpy.data.materials:
        b = m.node_tree.nodes.get('Principled BSDF') if m.node_tree else None
        if not b: continue
        b.inputs['Alpha'].default_value = 1; b.inputs['Roughness'].default_value = rough
        try: b.inputs['Specular IOR Level'].default_value = 0.25
        except KeyError: pass
        base = m.name.split('.')[0]
        if base in colors and colors[base]:
            b.inputs['Base Color'].default_value = hexcol(colors[base])

# mask mode: team materials emit white, everything else holdout
_saved = {}
def set_mask_mode(on, team_mats):
    sc = bpy.context.scene
    hold = bpy.data.materials.get('__hold')
    if not hold:
        hold = bpy.data.materials.new('__hold')
        nt = hold.node_tree; nt.nodes.clear()
        o = nt.nodes.new('ShaderNodeOutputMaterial'); h = nt.nodes.new('ShaderNodeHoldout'); nt.links.new(h.outputs[0], o.inputs[0])
        white = bpy.data.materials.new('__white'); nt = white.node_tree; nt.nodes.clear()
        o = nt.nodes.new('ShaderNodeOutputMaterial'); e = nt.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value = 1
        e.inputs[0].default_value = (1, 1, 1, 1); nt.links.new(e.outputs[0], o.inputs[0])
    white = bpy.data.materials['__white']
    for o in sc.objects:
        if o.type != 'MESH' or o.name == 'ground': continue
        for i, slot in enumerate(o.material_slots):
            key = (o.name, i)
            if on:
                _saved[key] = slot.material
                base = slot.material.name.split('.')[0] if slot.material else ''
                slot.material = white if base in team_mats else hold
            elif key in _saved:
                slot.material = _saved[key]
    sc.objects['ground'].hide_render = on or bool(sc.get('no_shadow'))
    sc.cycles.samples = 8 if on else sc.get('color_samples', 24)

# ------------------------------------------------------------------ characters
def import_fbx(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    arm = [o for o in new if o.type == 'ARMATURE'][0]
    meshes = [o for o in new if o.type == 'MESH']
    return arm, meshes

def get_action(suffix):
    for a in bpy.data.actions:
        if a.name.endswith('|' + suffix) or a.name == suffix:
            return a
    raise KeyError(suffix)

def sample_pose(arm, action, frame):
    ad = arm.animation_data or arm.animation_data_create()
    ad.action = action
    if hasattr(ad, 'action_slot') and len(action.slots): ad.action_slot = action.slots[0]
    bpy.context.scene.frame_set(int(frame));
    if frame != int(frame): bpy.context.scene.frame_set(int(frame), subframe=frame - int(frame))
    pose = {pb.name: pb.matrix_basis.copy() for pb in arm.pose.bones}
    ad.action = None
    return pose

def apply_pose(arm, pose):
    for pb in arm.pose.bones:
        pb.matrix_basis = pose[pb.name] if pose and pb.name in pose else Matrix.Identity(4)
    upd()

def rest_pose(arm):
    for pb in arm.pose.bones: pb.matrix_basis = Matrix.Identity(4)
    upd()

def aim(pb, d):
    d = Vector(d).normalized()
    M = pb.matrix.copy()
    y = M.to_3x3().col[1].normalized()
    q = y.rotation_difference(d)
    R = (q.to_matrix() @ M.to_3x3()).to_4x4(); R.translation = M.translation
    pb.matrix = R
    upd()

def rotate_about_head(pb, q):
    M = pb.matrix.copy(); h = M.translation.copy()
    R = q.to_matrix().to_4x4()
    pb.matrix = Matrix.Translation(h) @ R @ Matrix.Translation(-h) @ M
    upd()

def ik2(arm, upper, lower, target, pole):
    pu, pl = arm.pose.bones[upper], arm.pose.bones[lower]
    upd()
    S = pu.head.copy(); L1 = pu.length; L2 = pl.length
    D = Vector(target) - S; d = max(1e-4, min(D.length, (L1 + L2) * 0.995)); dv = D.normalized()
    ca = max(-1, min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))); A = math.acos(ca)
    pv = Vector(pole); pv = (pv - dv * pv.dot(dv))
    if pv.length < 1e-5: pv = dv.orthogonal()
    pv.normalize()
    elbow = S + dv * (math.cos(A) * L1) + pv * (math.sin(A) * L1)
    aim(pu, elbow - S)
    aim(pl, (S + dv * d) - pl.head)

def orient_palm(arm, side, handle_up, fingers_hint=None):
    """Orient Palm.<side> so the fist's thumb axis points along handle_up."""
    pb = arm.pose.bones['Palm.' + side]
    upd()
    h = Vector(handle_up).normalized()
    fa = fingers_hint if fingers_hint is not None else (arm.pose.bones['LowerArm.' + side].tail - arm.pose.bones['LowerArm.' + side].head)
    fa = Vector(fa); y = fa - h * fa.dot(h)
    if y.length < 1e-5: y = h.orthogonal()
    y.normalize()
    xs = -1 if side == 'R' else 1          # thumb = -X (R) / +X (L)
    X = h * xs
    Z = X.cross(y)
    R = Matrix((X, y, Z)).transposed().to_4x4(); R.translation = pb.matrix.translation
    pb.matrix = R
    upd()

def curl_fingers(arm, side, amt=1.4):
    for n in ('MiddleHand.' + side, 'Fingers.' + side):
        pb = arm.pose.bones.get(n)
        if not pb: continue
        pb.rotation_mode = 'QUATERNION'
        pb.rotation_quaternion = Quaternion((1, 0, 0), amt * (0.5 if n.startswith('Middle') else 1))
    upd()

def spine(arm, pitch=0, yaw=0, roll=0):
    """pitch>0 bends forward, yaw>0 turns toward the character's right, in degrees; split over Abdomen/Torso."""
    for n, k in (('Abdomen', .5), ('Torso', .5)):
        pb = arm.pose.bones[n]
        q = Quaternion(UP, math.radians(-yaw * k)) @ Quaternion(Vector((1, 0, 0)), math.radians(pitch * k)) @ Quaternion(F, math.radians(roll * k))
        rotate_about_head(pb, q)

def torso_frame(arm):
    upd(); return arm.pose.bones['Torso'].matrix.copy()

def hips_drop(arm, dz, fwd=0.0):
    pb = arm.pose.bones['Body']
    M = pb.matrix.copy(); M.translation += Vector((0, 0, -dz)) + F * fwd
    pb.matrix = M; upd()

def plant_legs(arm, feet=None, knee_pole=F):
    """IK legs so feet sit on Foot.L/Foot.R heads (or explicit targets)."""
    for s in ('L', 'R'):
        ft = arm.pose.bones['Foot.' + s]
        tgt = (feet or {}).get(s, ft.head.copy())
        ik2(arm, 'UpperLeg.' + s, 'LowerLeg.' + s, tgt, knee_pole + Vector((0.15 if s == 'L' else -0.15, 0, 0)))

def move_foot(arm, side, offset):
    pb = arm.pose.bones['Foot.' + side]; M = pb.matrix.copy(); M.translation += Vector(offset); pb.matrix = M; upd()

# ------------------------------------------------------------------ props (local: origin=grip, +Z handle up, +Y strike dir)
def _obj(name, bm, material):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(material)
    for p in o.data.polygons: p.use_smooth = False
    return o

def cyl(name, r, z0, z1, material, seg=8, x=0, y=0, r2=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r2 if r2 is not None else r, depth=z1 - z0)
    bmesh.ops.translate(bm, verts=bm.verts, vec=Vector((x, y, (z0 + z1) / 2)))
    return _obj(name, bm, material)

def boxm(name, sx, sy, sz, cx, cy, cz, material):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=Vector((sx, sy, sz)), verts=bm.verts)
    bmesh.ops.translate(bm, vec=Vector((cx, cy, cz)), verts=bm.verts)
    return _obj(name, bm, material)

def poly_prism(name, pts_yz, thick, material, x=0):
    """Extrude a polygon given in the local YZ plane along X."""
    bm = bmesh.new()
    vs = [bm.verts.new((x - thick / 2, y, z)) for y, z in pts_yz]
    f = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    nv = [g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=Vector((thick, 0, 0)), verts=nv)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _obj(name, bm, material)

def sphere(name, r, c, material, sub=1, scale=(1, 1, 1)):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    bmesh.ops.translate(bm, vec=Vector(c), verts=bm.verts)
    return _obj(name, bm, material)

def join(objs, name):
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join(); objs[0].name = name
    return objs[0]

def make_prop(kind, era=1):
    wood = mat('wood', '#7a5230'); woodd = mat('woodDark', '#4e3218')
    metal = mat('metal', '#b9bcc2' if era >= 2 else '#8d9096', rough=0.45, metal=0.8)
    bronze = mat('bronze', '#c89a48', rough=0.4, metal=0.85)
    stonem = mat('stoneProp', '#8e9097', rough=0.95)
    P = []
    if kind == 'axe':
        P.append(cyl('h', .045, -.35, 1.05, wood))
        P.append(poly_prism('b', [(-.06, .80), (.30, .70), (.36, .98), (.30, 1.10), (-.06, 1.02)], .05, metal))
    elif kind == 'pick':
        P.append(cyl('h', .045, -.3, 1.15, wood))
        P.append(poly_prism('b', [(-.55, .98), (-.1, 1.12), (.1, 1.12), (.55, .98), (.1, 1.05), (-.1, 1.05)], .07, metal))
    elif kind == 'hoe':
        P.append(cyl('h', .04, -.5, 1.3, wood))
        P.append(poly_prism('b', [(0, 1.22), (.34, 1.05), (.34, .93), (0, 1.12)], .22, metal))
    elif kind == 'hammer':
        P.append(cyl('h', .04, -.15, .62, wood))
        P.append(boxm('b', .12, .34, .13, 0, .02, .62, metal))
    elif kind == 'spear':
        P.append(cyl('h', .04, -1.6, 2.2, wood))
        P.append(cyl('t', .085, 2.2, 2.6, bronze if era >= 2 else metal, seg=6, r2=0.0))
    elif kind == 'sling':
        P.append(cyl('c', .012, -.75, 0, mat('cord', '#d8c79a'), seg=4))
        P.append(sphere('s', .07, (0, 0, -.78), stonem))
    elif kind == 'knife':
        P.append(cyl('h', .04, -.05, .2, woodd))
        P.append(poly_prism('b', [(-.03, .2), (.04, .2), (0, .62)], .02, metal))
    elif kind == 'basket':   # held by the handle, basket below
        P.append(cyl('k', .22, -.55, -.2, mat('wicker', '#b08a4e', rough=1), seg=10, r2=.27))
        P.append(sphere('f1', .09, (.06, .05, -.2), mat('berry', '#b8263a', rough=.5)))
        P.append(sphere('f2', .08, (-.08, -.03, -.19), mat('berry', '#b8263a', rough=.5)))
        P.append(cyl('a', .015, -.22, .05, mat('wicker', '#b08a4e', rough=1), seg=4))
    elif kind == 'shield':   # round shield, face toward +Y
        P.append(cyl('s', .55, -.03, .03, mat('shieldTeam', '#888888'), seg=16))
        P.append(cyl('r', .58, -.045, -.0, woodd, seg=16))
        P.append(sphere('b', .12, (0, 0, .05), bronze if era >= 2 else metal, scale=(1, 1, .6)))
        for o in P: o.rotation_euler = (math.radians(-90), 0, 0)
    elif kind == 'helmet':
        P.append(sphere('h', .34, (0, 0, 0), bronze if era >= 2 else mat('leather', '#6e4a2c'), sub=2, scale=(1, 1.05, .8)))
        P.append(cyl('r', .36, -.06, .0, bronze if era >= 2 else mat('leather', '#6e4a2c'), seg=12))
    elif kind == 'plume':
        P.append(boxm('p', .07, .5, .22, 0, .05, .3, mat('plumeTeam', '#888888')))
    elif kind == 'log':
        for j, (x, y, L) in enumerate(((0, 0, .85), (.2, .05, .78), (.1, .19, .8))):
            P.append(cyl('l%d' % j, .11, -L, L, mat('bark', '#6b4524', rough=1), seg=7, x=x, y=y))
            P.append(cyl('e%d' % j, .112, L - .01, L + .01, mat('woodEnd', '#d9b07a'), seg=7, x=x, y=y))
            P.append(cyl('f%d' % j, .112, -L - .01, -L + .01, mat('woodEnd', '#d9b07a'), seg=7, x=x, y=y))
    elif kind == 'rock':
        P.append(sphere('r', .36, (0, 0, 0), mat('rockProp', '#74767d', rough=.95), sub=1, scale=(1.15, .9, .85)))
    elif kind == 'sack':
        P.append(sphere('s', .3, (0, 0, 0), mat('sack', '#c2a070', rough=1), sub=2, scale=(1, .8, 1.1)))
    o = join(P, kind) if len(P) > 1 else P[0]
    if kind in ('shield',):
        bpy.context.view_layer.objects.active = o; o.select_set(True)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    return o

def attach(obj, arm, bone, local=Matrix.Identity(4)):
    """Parent obj to bone; `local` is the transform relative to the bone's REST frame at its head."""
    rest_pose(arm)
    b = arm.data.bones[bone]
    obj.parent = arm; obj.parent_type = 'BONE'; obj.parent_bone = bone
    obj.matrix_parent_inverse = Matrix.Identity(4)
    world = arm.matrix_world @ b.matrix_local @ local
    upd()
    obj.matrix_world = world
    upd()
    return obj

def grip_local(arm, side, along=0.06):
    """Transform (in Palm.<side> rest frame) mapping prop local axes: Z->thumb, Y->fingers, origin in fist."""
    b = arm.data.bones['Palm.' + side]
    xs = -1 if side == 'R' else 1
    # in bone-local coords: thumb = X*xs, fingers = +Y, origin near the palm tail, slightly to the palm side (-Z)
    Z = Vector((xs, 0, 0)); Y = Vector((0, 1, 0)); X = Y.cross(Z)
    R = Matrix((X, Y, Z)).transposed().to_4x4()
    R.translation = Vector((0, b.length + along, -0.06))
    return R
