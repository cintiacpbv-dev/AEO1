# Render a human unit set: all anims x 8 dirs, color + team mask passes.
import sys, math, json, os, time
import bpy
from mathutils import Vector, Matrix
sys.path.append('/root/blend/scripts')
import alblib as lib
import albanims as A
from albanims import V

Q = '/root/assets_src/FreeAssetsByKenneyNLandQuaternius/FreeModels by Quaternius[Patreon]/Characters and Animals/'
MALE = Q + 'Animated Men Characters - Feb 2019/FBX/Male_Casual.fbx'
FEMALE = Q + 'Animated Women Characters - Feb 2019/FBX/Female_Dress.fbx'
GRAY = '#b4b4b4'

def act_frames(name, n, loop=True, span=None):
    a = lib.get_action(name); f0, f1 = a.frame_range
    if span: f0, f1 = span
    if loop: return [(a, f0 + (f1 - f0) * i / n) for i in range(n)]
    return [(a, f0 + (f1 - f0) * i / (n - 1)) for i in range(n)]

def build(setname):
    fem = setname.startswith('fem')
    P = 'Female_' if fem else 'Man_'
    model = FEMALE if fem else MALE
    colors = {'Shirt': GRAY, 'Dress': GRAY, 'Pants': '#6b4a2b', 'Socks': '#b98a5e', 'Shoes': '#4a3020', 'Skin': '#c58a5c', 'Hair': '#3a2414', 'HairBase': '#3a2414', 'Eyes': '#1a1410'}
    team = ['Shirt', 'Dress', 'shieldTeam', 'plumeTeam']
    arm, meshes = lib.import_fbx(model)
    lib.fix_materials(colors)
    props = {}
    def prop(kind, bone, local, era=1, key=None):
        o = lib.make_prop(kind, era); o.name = key or kind; lib.attach(o, arm, bone, local); props[o.name] = o; return o
    anims = []   # (name, frames[(base_pose_src, params, two_hand)], visible props, loop)
    idle = act_frames(P + 'Idle', 4); walk = act_frames(P + 'Walk', 8)
    death = act_frames(P + 'Death', 8, loop=False); punch = act_frames(P + 'Punch', 6)
    idle_src = act_frames(P + 'Idle', 1)[0]
    def keyed(keys, n, two=False):
        return [(idle_src, A.interp(keys, i / n), two) for i in range(n)]
    def over(src, params):
        return [(s, params, False) for s in src]
    if setname in ('man', 'fem'):
        g = lambda s: lib.grip_local(arm, s)
        prop('axe', 'Palm.R', g('R')); prop('pick', 'Palm.R', g('R')); prop('hoe', 'Palm.R', g('R')); prop('hammer', 'Palm.R', g('R'))
        prop('basket', 'Hips', Matrix.Translation((0.58, 0.05, -0.05)), key='basketHip')
        prop('basket', 'Palm.L', g('L'), key='basketHand')
        prop('log', 'Torso', Matrix.Translation((-0.40, 0.86, -0.05)) @ Matrix.Rotation(math.radians(55), 4, 'Y') @ Matrix.Rotation(math.radians(-15), 4, 'X'))
        prop('rock', 'Torso', Matrix.Translation((0.0, 0.22, 0.80)))
        anims = [
            ('idle', over(idle, {}), [], True),
            ('walk', over(walk, {}), [], True),
            ('walk_wood', over(walk, A.CARRY_WOOD), ['log'], True),
            ('walk_food', over(walk, A.CARRY_FOOD), ['basketHand'], True),
            ('walk_stone', over(walk, A.CARRY_STONE), ['rock'], True),
            ('chop', keyed(A.CHOP, 8, True), ['axe'], True),
            ('mine', keyed(A.MINE, 8, True), ['pick'], True),
            ('hoe', keyed(A.HOE, 8, True), ['hoe'], True),
            ('hammer', keyed(A.HAMMER, 6), ['hammer'], True),
            ('pick', keyed(A.PICK, 8), ['basketHip'], True),
            ('attack', over(punch, {}), [], True),
            ('death', over(death, {}), [], False),
        ]
    else:  # military: lancero_e1, lancero_e2, hondero
        era = 2 if setname.endswith('e2') or setname == 'hondero' else 1
        lib.fix_materials({**colors, 'Pants': '#5a3c22' if era == 1 else '#7a5a34'})
        if setname.startswith('lancero'):
            prop('spear', 'Palm.R', lib.grip_local(arm, 'R'), era)
            prop('shield', 'Torso', Matrix.Translation((0.52, 0.32, 0.42)) @ Matrix.Rotation(math.radians(90), 4, 'X') @ Matrix.Rotation(math.radians(20), 4, 'Z'), era)
            prop('helmet', 'Head', Matrix.Translation((0, 0.33, 0.0)) @ Matrix.Rotation(math.radians(-90), 4, 'X'), era)
            vis = ['spear', 'shield', 'helmet']
            if era >= 2: prop('plume', 'Head', Matrix.Translation((0, 0.55, 0.0)) @ Matrix.Rotation(math.radians(-90), 4, 'X')); vis.append('plume')
            anims = [
                ('idle', over(idle, A.SPEAR_HOLD), vis, True),
                ('walk', over(walk, A.SPEAR_HOLD), vis, True),
                ('attack', keyed(A.THRUST, 8), vis, True),
                ('death', over(death, {}), vis, False),
            ]
        else:
            prop('sling', 'Palm.R', lib.grip_local(arm, 'R'))
            prop('sack', 'Hips', Matrix.Translation((0.55, 0.1, -0.1)) @ Matrix.Diagonal((.6, .6, .6, 1)))
            vis = ['sling', 'sack']
            anims = [
                ('idle', over(idle, A.SLING_HOLD), vis, True),
                ('walk', over(walk, A.SLING_HOLD), vis, True),
                ('attack', keyed(A.SLING, 8), vis, True),
                ('death', over(death, {}), vis, False),
            ]
    return arm, props, anims, team

def main():
    args = sys.argv[sys.argv.index('--') + 1:]
    setname, outdir = args[0], args[1]
    only = args[2].split(',') if len(args) > 2 and args[2] else None
    dirs = [int(x) for x in args[3].split(',')] if len(args) > 3 else [1, 2, 3, 4, 5]
    lib.reset()
    K = 2.5; RES = 176
    cam, sun, gp = lib.setup_scene(RES, 8.18 * K, 2.5, samples=28)
    bpy.context.scene['color_samples'] = 28
    bpy.context.scene['no_shadow'] = 1; gp.hide_render = True
    arm, props, anims, team = build(setname)
    ax, ay = lib.anchor_px(cam)
    meta = {'set': setname, 'K': K, 'res': RES, 'anchor': [ax, ay], 'dirs': dirs, 'anims': {}}
    sc = bpy.context.scene
    t0 = time.time()
    for name, frames, vis, loop in anims:
        if only and name not in only: continue
        for pn, o in props.items(): o.hide_render = pn not in vis
        os.makedirs(f'{outdir}/{name}', exist_ok=True)
        meta['anims'][name] = {'n': len(frames), 'loop': loop}
        for i, ((act, fr), params, two) in enumerate(frames):
            base = lib.sample_pose(arm, act, fr)
            arm.rotation_euler = (0, 0, 0)
            lib.apply_pose(arm, base)
            if params: A.apply_params(arm, params, two_hand=two)
            else:
                lib.curl_fingers(arm, 'R', -1.2); lib.curl_fingers(arm, 'L', -0.6)
            for d in dirs:
                arm.rotation_euler = (0, 0, -d * math.pi / 4 + math.pi / 2)
                lib.upd()
                sc.render.filepath = f'{outdir}/{name}/c_{d}_{i}.png'; bpy.ops.render.render(write_still=True)
                lib.set_mask_mode(True, team)
                sc.render.filepath = f'{outdir}/{name}/m_{d}_{i}.png'; bpy.ops.render.render(write_still=True)
                lib.set_mask_mode(False, team)
        print('ANIM', name, len(frames), 'frames', round(time.time() - t0, 1), 's', flush=True)
    with open(f'{outdir}/meta.json', 'w') as f: json.dump(meta, f)

if __name__ == '__main__' or 'RUNMAIN' in __import__('os').environ:
    main()
