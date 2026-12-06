# Procedural keyframed poses for the Quaternius HumanArmature (model space: forward -Y, right -X, up +Z)
import math
from mathutils import Vector
import alblib as lib
from alblib import F, RT, UP, upd

V = lambda x, y, z: Vector((x, y, z))

def smooth(k): return k * k * (3 - 2 * k)

def lerp(a, b, k):
    if a is None or b is None: return b if k > .5 else a
    if isinstance(a, (int, float)): return a + (b - a) * k
    return a.lerp(b, k)

def interp(keys, t):
    """keys: list of (time, dict); cyclic in [0,1]. Returns blended dict."""
    t = t % 1.0
    ks = sorted(keys, key=lambda k: k[0])
    if ks[-1][0] < 1.0: ks = ks + [(1.0, ks[0][1])]
    for (t0, a), (t1, b) in zip(ks, ks[1:]):
        if t0 <= t <= t1:
            k = 0 if t1 == t0 else (t - t0) / (t1 - t0)
            e = b.get('_ease', 'smooth')
            k = smooth(k) if e == 'smooth' else (k * k if e == 'in' else (1 - (1 - k) ** 2 if e == 'out' else k))
            out = {}
            for key in set(a) | set(b):
                if key.startswith('_'): continue
                va, vb = a.get(key), b.get(key)
                if isinstance(va, (int, float)) and not isinstance(va, bool) and vb is None: vb = 0
                if isinstance(vb, (int, float)) and not isinstance(vb, bool) and va is None: va = 0
                if va is None: va = vb
                if vb is None: vb = va
                out[key] = lerp(va, vb, k)
            return out
    return dict(ks[0][1])

def apply_params(arm, p, two_hand=False, grip2=0.32):
    """Apply a parameter dict on top of the current pose."""
    if p.get('drop') or p.get('dfwd'): lib.hips_drop(arm, p.get('drop', 0), p.get('dfwd', 0))
    if p.get('footL') is not None: lib.move_foot(arm, 'L', p['footL'])
    if p.get('footR') is not None: lib.move_foot(arm, 'R', p['footR'])
    if p.get('drop') or p.get('footL') is not None or p.get('footR') is not None or p.get('plant'): lib.plant_legs(arm)
    if p.get('pitch') or p.get('yaw') or p.get('roll'): lib.spine(arm, p.get('pitch', 0), p.get('yaw', 0), p.get('roll', 0))
    if p.get('headp'):
        pb = arm.pose.bones['Head']
        from mathutils import Quaternion
        lib.rotate_about_head(pb, Quaternion(V(1, 0, 0), math.radians(p['headp'])))
    tf = lib.torso_frame(arm) if p.get('torso_space') else None
    def T(v):
        if v is None: return None
        return (tf @ v) if tf is not None else v
    R = T(p.get('R')); L = T(p.get('L'))
    h = p.get('h'); hL = p.get('hL', h)
    if R is not None:
        lib.ik2(arm, 'UpperArm.R', 'LowerArm.R', R, p.get('poleR', V(-0.6, 0.6, -0.3)))
        if h is not None: lib.orient_palm(arm, 'R', h)
    if two_hand and R is not None and h is not None:
        upd()
        grip = arm.pose.bones['Palm.R'].tail
        L = grip - h.normalized() * grip2 - (arm.pose.bones['Palm.R'].tail - arm.pose.bones['Palm.R'].head) * 1.0
    if L is not None:
        lib.ik2(arm, 'UpperArm.L', 'LowerArm.L', L, p.get('poleL', V(0.6, 0.6, -0.3)))
        if hL is not None: lib.orient_palm(arm, 'L', hL)
    lib.curl_fingers(arm, 'R', -1.3 if p.get('fistR', True) else -0.25)
    lib.curl_fingers(arm, 'L', -1.3 if p.get('fistL', True) else -0.25)

# ------------------------------------------------------------------ villager work cycles
CHOP = [
    (0.00, dict(R=V(-.30, -.80, 2.75), h=V(.35, -.9, .25), pitch=8, yaw=0)),
    (0.50, dict(R=V(-.80, .10, 4.30), h=V(-.25, .45, .85), pitch=-4, yaw=38)),
    (0.68, dict(R=V(-.10, -1.10, 3.05), h=V(.6, -.78, .05), pitch=14, yaw=-22, _ease='in')),
    (0.80, dict(R=V(.12, -.95, 2.85), h=V(.75, -.6, -.05), pitch=14, yaw=-28)),
]
MINE = [
    (0.00, dict(R=V(-.20, -.95, 2.55), h=V(0, -.7, -.7), pitch=22)),
    (0.52, dict(R=V(-.25, .05, 5.00), h=V(0, .75, .65), pitch=-8, headp=-10)),
    (0.68, dict(R=V(-.15, -1.15, 2.30), h=V(0, -.45, -.9), pitch=34, _ease='in')),
    (0.82, dict(R=V(-.18, -1.05, 2.35), h=V(0, -.5, -.86), pitch=32)),
]
HOE = [
    (0.00, dict(R=V(-.25, -.70, 2.80), h=V(0, -.55, -.83), pitch=20)),
    (0.52, dict(R=V(-.28, -.20, 4.10), h=V(0, .2, .98), pitch=4)),
    (0.68, dict(R=V(-.20, -1.00, 2.45), h=V(0, -.35, -.94), pitch=30, _ease='in')),
    (0.84, dict(R=V(-.20, -.75, 2.45), h=V(0, -.1, -.99), pitch=26)),
]
HAMMER = [
    (0.00, dict(R=V(-.45, -.85, 2.30), h=V(0, -.98, .2), L=V(.15, -1.0, 1.55), hL=V(0, 0, 1), pitch=34, drop=.55, headp=10)),
    (0.55, dict(R=V(-.55, -.45, 3.35), h=V(0, .5, .86), L=V(.15, -1.0, 1.55), hL=V(0, 0, 1), pitch=30, drop=.55, headp=10)),
    (0.70, dict(R=V(-.35, -1.0, 1.95), h=V(0, -.85, -.5), L=V(.15, -1.0, 1.55), hL=V(0, 0, 1), pitch=36, drop=.55, headp=10, _ease='in')),
]
PICK = [
    (0.00, dict(R=V(-.35, -1.15, 2.85), h=V(0, 0, 1), L=V(.45, -1.0, 3.1), hL=V(0, 0, 1), pitch=22, fistR=False, fistL=True)),
    (0.30, dict(R=V(-.50, -1.25, 3.20), h=V(0, -.3, 1), L=V(.40, -1.05, 3.0), hL=V(0, 0, 1), pitch=22, fistR=True, fistL=True)),
    (0.60, dict(R=V(-.10, -1.30, 2.70), h=V(0, 0, 1), L=V(.30, -1.1, 3.25), hL=V(0, 0, 1), pitch=24, fistR=True, fistL=False)),
    (0.85, dict(R=V(-.55, -.85, 2.55), h=V(0, -.5, .8), L=V(.45, -1.0, 3.05), hL=V(0, 0, 1), pitch=20, fistR=False, fistL=True)),
]

# ------------------------------------------------------------------ overrides applied on top of walk/idle (torso space = Torso bone frame: x=left, y=up the spine, z=forward)
CARRY_WOOD = dict(torso_space=True, R=V(-.40, 1.02, .22), h=V(0, -1, .3), poleR=V(-.8, -.2, -.5))
CARRY_FOOD = dict(torso_space=True, L=V(.62, -.55, .25), hL=V(0, 0, 1), poleL=V(.8, .5, -.2))
CARRY_STONE = dict(torso_space=True, R=V(-.26, .18, .62), L=V(.26, .18, .62), h=V(0, 0, 1), hL=V(0, 0, 1), poleR=V(-1, .3, -.5), poleL=V(1, .3, -.5))
SPEAR_HOLD = dict(R=V(-.62, -.40, 2.95), h=V(0, -.12, 1), poleR=V(-.6, .6, -.4), L=V(.42, -.62, 3.05), hL=V(0, 0, 1), poleL=V(.8, .4, -.4))
SLING_HOLD = dict(R=V(-.58, -.25, 2.55), h=V(0, 0, 1), poleR=V(-.6, .6, -.4))

THRUST = [
    (0.00, dict(R=V(-.55, -.30, 3.35), h=V(0, -1, .08), L=V(.42, -.62, 3.05), hL=V(0, 0, 1), yaw=0)),
    (0.16, dict(R=V(-.50, .25, 3.45), h=V(0, -1, .05), L=V(.42, -.62, 3.05), hL=V(0, 0, 1), yaw=12, pitch=-3)),
    (0.30, dict(R=V(-.25, -1.30, 3.25), h=V(0, -1, -.05), L=V(.40, -.70, 3.05), hL=V(0, 0, 1), yaw=-18, pitch=10, _ease='in')),
    (0.55, dict(R=V(-.55, -.30, 3.35), h=V(0, -1, .08), L=V(.42, -.62, 3.05), hL=V(0, 0, 1), yaw=0)),
]
def _sling_keys():
    ks = []
    c = V(-.25, -.05, 5.05); r = .42
    for i, t in enumerate((0.0, .12, .24, .36, .48)):
        a = i * math.pi / 2
        rad = V(math.cos(a), math.sin(a), 0)
        ks.append((t, dict(R=c + rad * r, h=-(rad * .8 + V(0, 0, -.6)), yaw=8)))
    ks.append((0.62, dict(R=V(-.35, -1.15, 4.0), h=V(0, 0, 1), yaw=-14, pitch=8, _ease='in')))
    ks.append((0.85, dict(R=V(-.55, -.35, 2.9), h=V(0, 0, 1))))
    return ks
SLING = _sling_keys()
