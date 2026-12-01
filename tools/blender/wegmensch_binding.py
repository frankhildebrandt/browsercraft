"""Bind free hands, separate boots and belt-mounted leather to the appropriate chains."""
import bpy
from mathutils.bvhtree import BVHTree

from funkling_binding import hand_points
from hero_body import RIGS
from hero_body_study import HAND_SCALE
from hero_rig import segments, weights


def shirt_weights(co):
    """The short linen skirts drape from the pelvis, with softer thigh motion at the hem."""
    blend = min(1, max(0, .5 + co.x / .16))
    leg = min(.60, max(0, (.92 - co.z) / .32))
    chest = min(1, max(0, (co.z - .94) / .13))
    return {'Koerper': 1 - chest - leg, 'Oberkoerper': chest,
            'Bein_left': leg * (1 - blend), 'Bein_right': leg * blend}


def smooth(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


def sleeve_weights(co, bones, side):
    """Share the yoke between chest and arm continuously from collarbone to sleeve cap."""
    shift = .035 * min(1, max(0, (1.19 - co.z) / .11))
    t = smooth((abs(co.x) - .155 - shift) / .154)
    hanging = smooth((1.180 - co.z) / .090) * smooth((abs(co.x) - .202) / .034)
    t += (1 - t) * hanging
    chain = (f'Arm_{side}', f'Unterarm_{side}', f'Hand_{side}')
    arm = weights(co, [b for b in bones if b[0] in chain], False)
    torso = weights(co, bones[:2], False)
    return {**{name: value * t for name, value in arm.items()},
            **{name: value * (1 - t) for name, value in torso.items()}}


def bind_courier(low, high, spec):
    """Identify the cloth at each vertex before assigning influences across closely spaced parts."""
    deps = bpy.context.evaluated_depsgraph_get()
    sources = [(obj.name.split('.')[0], BVHTree.FromObject(obj, deps)) for obj in high]
    fingers = hand_points(RIGS[0]['Hand'][0], HAND_SCALE)
    bones = segments(spec.rig)
    for vertex in low.data.vertices:
        co = vertex.co
        side = 'right' if co.x > 0 else 'left'
        if fingers.find(co)[2] < .00001:
            blend = {f'Hand_{side}': 1}
        else:
            name = min(sources, key=lambda source: source[1].find_nearest(co)[3])[0]
            if name in ('Guertel', 'Schliesse', 'Tasche', 'Taschendeckel'):
                blend = {'Koerper': 1}
            elif name == 'Schoss':
                blend = shirt_weights(co)
            elif name == 'Leinen':
                blend = sleeve_weights(co, bones, side)
            elif name in ('Sohle', 'Schuh'):
                shin = .85 * smooth((co.z - .09) / .12)
                blend = {f'Fuss_{side}': 1 - shin, f'Stiefel_{side}': shin}
            elif co.z < .86:
                chain = (f'Bein_{side}', f'Stiefel_{side}', f'Fuss_{side}')
                leg = weights(co, [b for b in bones if b[0] in chain], False)
                hips = .4 * smooth((co.z - .765) / .10)
                blend = {**{name: value * (1 - hips) for name, value in leg.items()}, 'Koerper': hips}
            elif name == 'Hand':
                chain = (f'Arm_{side}', f'Unterarm_{side}', f'Hand_{side}')
                arm = weights(co, [b for b in bones if b[0] in chain], False)
                t = smooth((co.z - .948) / .044)
                blend = {name: value * t for name, value in arm.items()}
                blend[f'Hand_{side}'] = blend.get(f'Hand_{side}', 0) + 1 - t
            else:
                blend = weights(co, bones[:3], False)
        for index in [group.group for group in vertex.groups]:
            low.vertex_groups[index].remove([vertex.index])
        for name, value in blend.items():
            if value > .0001:
                low.vertex_groups[name].add([vertex.index], value, 'REPLACE')
