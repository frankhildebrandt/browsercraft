"""Fit the projecting bovine skull, separate hands and felt wrap to the player rig."""
import bpy
from mathutils.bvhtree import BVHTree

from hero_body import RIGS
from hero_rig import segments, weights


def head_weights(vertex, groups):
    """Blend the sloping neck into the rigid skull, muzzle, ears and long horns."""
    _, y, z = vertex.co
    amount = max(0, min(1, (z - .6 * min(y, .06) - 1.37) / .15))
    if amount == 0:
        return None
    amount = amount ** 2 * (3 - 2 * amount)
    result = {groups[g.group].name: g.weight * (1 - amount) for g in vertex.groups}
    result['Kopf'] = result.get('Kopf', 0) + amount
    return result


def nearest_surface(co, sources):
    """Find the sculpted part closest to a remeshed vertex."""
    return min(sources, key=lambda source: source[1].find_nearest(co)[3])[0]


def waist_weights(co, sources, bones, side, inner_arm):
    """Follow the pelvis at the waistband and increasingly follow the thighs down the felt hem."""
    name = nearest_surface(co, sources)
    if name.startswith('Schwanz'):
        return {'Koerper': 1}
    if name == 'Rock':
        leg = min(.83, max(0, (.92 - co.z) / .39))
        right = min(1, max(0, .5 + co.x / .19))
        return {'Koerper': 1 - leg, 'Bein_right': leg * right, 'Bein_left': leg * (1 - right)}
    if name in ('Guertel', 'Knebel'):
        return {'Koerper': 1}
    if name == 'Wickel' or (name == 'Koerper' and abs(co.x) > inner_arm):
        chain = (f'Arm_{side}', f'Unterarm_{side}', f'Hand_{side}')
    elif name in ('Schaerpe', 'Weste', 'Joch', 'Besatz') or co.z > .93:
        chain = ('Koerper', 'Oberkoerper')
    else:
        chain = ('Koerper', 'Oberkoerper', f'Bein_{side}', f'Stiefel_{side}')
    return weights(co, [b for b in bones if b[0] in chain], False)


def bind_aurochs(body, high, spec, skirt_bottom=.51):
    """Use the sculpt surface to keep the hands, sash, belt and skirt on their own joints."""
    groups = body.vertex_groups
    hands = groups['Handform']
    deps = bpy.context.evaluated_depsgraph_get()
    sources = [(obj.name.split('.')[0], BVHTree.FromObject(obj, deps)) for obj in high
               if not obj.name.startswith('Hand')]
    bones = segments(spec.rig)
    inner_arm = RIGS[spec.rig]['Arm'][0] - .1
    for vertex in body.data.vertices:
        side = 'right' if vertex.co.x > 0 else 'left'
        if any(g.group == hands.index for g in vertex.groups):
            assigned = {f'Hand_{side}': 1}
        elif vertex.co.z >= 1.28:
            assigned = head_weights(vertex, groups)
        elif skirt_bottom < vertex.co.z < 1.18:
            assigned = waist_weights(vertex.co, sources, bones, side, inner_arm)
        elif vertex.co.z <= skirt_bottom:
            if vertex.co.y > .18 and nearest_surface(vertex.co, sources).startswith('Schwanz'):
                assigned = {'Koerper': 1}
            else:
                chain = (f'Bein_{side}', f'Stiefel_{side}', f'Fuss_{side}')
                assigned = weights(vertex.co, [b for b in bones if b[0] in chain], False)
        else:
            continue
        if assigned is None:
            continue
        for index in [g.group for g in vertex.groups]:
            groups[index].remove([vertex.index])
        for name, value in assigned.items():
            if value > 0:
                groups[name].add([vertex.index], value, 'REPLACE')
    groups.remove(hands)
