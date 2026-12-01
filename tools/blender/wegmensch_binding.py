"""Bind free hands, separate boots and belt-mounted leather to the appropriate chains."""
import bpy
from mathutils.interpolate import poly_3d_calc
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


def sleeve_weights(co, bones, side, width, travel=None):
    """Share the yoke between chest and arm continuously from collarbone to sleeve cap."""
    shift = .035 * min(1, max(0, (1.19 - co.z) / .11))
    x = abs(co.x) / width
    span = .154 + .30 * (1 - width)
    t = smooth((x - .155 + .24 * (1 - width) - shift) / span)
    hanging = smooth((1.180 - .16 * (1 - width) - co.z) / .090) * smooth((x - .202) / .034)
    t += (1 - t) * hanging
    if travel is not None:
        t *= smooth((co.z - 1.12) / .12)
        t += (1 - t) * smooth(travel * 1.9)
    chain = (f'Arm_{side}', f'Unterarm_{side}', f'Hand_{side}')
    arm = weights(co, [b for b in bones if b[0] in chain], False)
    torso = weights(co, bones[:2], False)
    return {**{name: value * t for name, value in arm.items()},
            **{name: value * (1 - t) for name, value in torso.items()}}


def apron_weights(co):
    """The vented outer hem follows each thigh; the apron gathers retain the belt's motion."""
    leg = smooth((.956 - co.z) / .30) * (.74 + .15 * smooth(abs(co.x) / .10))
    side = 'right' if co.x > 0 else 'left'
    return {'Koerper': 1 - leg, f'Bein_{side}': leg}


def seat_weights(co, bones, side):
    """Share the rise and its meeting with the inner thighs across the moving trouser seam."""
    chain = (f'Bein_{side}', f'Stiefel_{side}', f'Fuss_{side}')
    weights_here = weights(co, [b for b in bones if b[0] in chain], False)
    hips = smooth((co.z - .64) / .25)
    chest = hips * .8 * smooth((co.z - .945) / .115)
    across = .5 * (1 - hips) * smooth((co.z - .608) / .16) * (1 - smooth(abs(co.x) / .082))
    other = 'left' if side == 'right' else 'right'
    result = {name: value * (1 - hips - across) for name, value in weights_here.items()}
    return {**result, 'Koerper': hips - chest, 'Oberkoerper': chest, f'Bein_{other}': across}


def assign(low, vertex, blend):
    """Store at most four normalized influences, as required by the runtime GLSL skinning path."""
    for index in [group.group for group in vertex.groups]:
        low.vertex_groups[index].remove([vertex.index])
    active = [(name, value) for name, value in blend.items() if value > .0001]
    if len(active) > 4:
        active = sorted(active, key=lambda pair: pair[1], reverse=True)[:4]
        total = sum(value for _, value in active)
        active = [(name, value / total) for name, value in active]
    for name, value in active:
        low.vertex_groups[name].add([vertex.index], value, 'REPLACE')


def on_sleeve(obj, tree, co):
    """Interpolate the tailored pattern distance from armhole to cuff on the nearest linen face."""
    travel = obj.data.attributes.get('Aermelverlauf')
    if travel is None:
        return None
    point, _, index, _ = tree.find_nearest(co)
    indices = obj.data.polygons[index].vertices
    weights_here = poly_3d_calc([obj.data.vertices[i].co for i in indices], point)
    return sum(value * travel.data[i].value for i, value in zip(indices, weights_here))


def bind_workwear(low, high, spec, hand_scale=HAND_SCALE, hand_join=.948, trouser_seat=False):
    """Identify the cloth at each vertex before assigning influences across closely spaced parts."""
    deps = bpy.context.evaluated_depsgraph_get()
    sources = [(obj, BVHTree.FromObject(obj, deps)) for obj in high]
    wrist = RIGS[spec.rig]['Hand'][0]
    width = wrist / RIGS[0]['Hand'][0]
    fingers = hand_points(wrist, hand_scale)
    bones = segments(spec.rig)
    for vertex in low.data.vertices:
        co = vertex.co
        side = 'right' if co.x > 0 else 'left'
        if fingers.find(co)[2] < .00001:
            blend = {f'Hand_{side}': 1}
        else:
            obj, tree = min(sources, key=lambda source: source[1].find_nearest(co)[3])
            name = obj.name.split('.')[0]
            if name in ('Guertel', 'Schliesse', 'Tasche', 'Taschendeckel', 'Schlaufe', 'Seil', 'Spule'):
                blend = {'Koerper': 1}
            elif trouser_seat and name in ('Sitz', 'Wolle'):
                blend = seat_weights(co, bones, side)
            elif name == 'Schuerze':
                blend = apron_weights(co)
            elif name == 'Schoss':
                blend = shirt_weights(co)
            elif name in ('Leinen', 'Umschlag', 'Wams'):
                travel = {'Umschlag': 1., 'Wams': 0.}.get(name)
                if name == 'Leinen':
                    travel = on_sleeve(obj, tree, co)
                blend = sleeve_weights(co, bones, side, width, travel)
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
                t = smooth((co.z - hand_join) / .044)
                blend = {name: value * t for name, value in arm.items()}
                blend[f'Hand_{side}'] = blend.get(f'Hand_{side}', 0) + 1 - t
            else:
                blend = weights(co, bones[:3], False)
        assign(low, vertex, blend)
