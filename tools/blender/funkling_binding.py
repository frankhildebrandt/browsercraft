"""Keep the hanging hands independent from nearby apron panels and trouser legs."""
import bpy
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

from hand_meshes import hand
from hero_rig import segments, weights


def hand_points(wrist, scale):
    mold = hand(relaxed=True)
    points = KDTree(2 * len(mold.points))
    for side in (-1, 1):
        for x, y, z in mold.points:
            co = (side * (wrist + z * scale), x * scale, y * scale + .924)
            points.insert(co, 0)
    points.balance()
    return points


def bind_workwear(body, high, spec):
    """Constrain proximity weights to the anatomical chain underneath each sculpted surface."""
    deps = bpy.context.evaluated_depsgraph_get()
    sources = [(obj.name.split('.')[0], BVHTree.FromObject(obj, deps)) for obj in high
               if not obj.name.startswith('Hand')]
    bones = segments(spec.rig)
    fingers = hand_points(spec.joints['Hand'][0], 1.55)
    for v in body.data.vertices:
        x, _, z = v.co
        side = 'right' if x > 0 else 'left'
        if fingers.find(v.co)[2] < .00001:
            influences = {f'Hand_{side}': 1}
        elif z > 1.385:
            influences = {'Kopf': 1}
        else:
            source = min(sources, key=lambda item: item[1].find_nearest(v.co)[3])[0]
            if source == 'Schuerze':
                leg = min(.77, max(0, (.95 - z) / .31))
                influences = {'Koerper': 1 - leg, f'Bein_{side}': leg}
            else:
                if source in ('Hose', 'Stiefel'):
                    chain = ('Koerper', f'Bein_{side}', f'Stiefel_{side}', f'Fuss_{side}')
                elif source == 'Leinen' or (source == 'Haut' and abs(x) > .219):
                    chain = ('Oberkoerper', f'Arm_{side}', f'Unterarm_{side}', f'Hand_{side}')
                else:
                    chain = ('Koerper', 'Oberkoerper', 'Kopf')
                influences = weights(v.co, [bone for bone in bones if bone[0] in chain], False)
        for index in [g.group for g in v.groups]:
            body.vertex_groups[index].remove([v.index])
        for name, value in influences.items():
            body.vertex_groups[name].add([v.index], value, 'REPLACE')
