"""Skin a heroic figure to bones named like the game's character joints.

The runtime rebuilds its own joints with these names (see character-model.ts) and binds the mesh to
them, so only the names, the vertex weights and the rest positions here have to match the game rig.
Weights fall off with the distance to each bone segment; hair follows the head and blends into the
upper body where it falls onto the back.
"""

from math import exp

import bpy
from mathutils import Vector
from mathutils.geometry import intersect_point_line

from hero_body import RIGS


def segments(presentation):
    """Bone name, head and tail in Blender coordinates (+Z up, -Y forward)."""
    joints = RIGS[presentation]
    bones = [('Koerper', (0, 0, .78), (0, 0, .975)), ('Oberkoerper', (0, 0, .975), (0, 0, 1.392)),
             ('Kopf', (0, 0, 1.392), (0, 0, 1.68))]
    for side, label in ((1, 'right'), (-1, 'left')):
        arm, leg = joints['Arm'][0] * side, joints['Bein'][0] * side
        bones += [
            (f'Arm_{label}', (arm, 0, joints['Arm'][1]), (arm, 0, joints['Unterarm'][1])),
            (f'Unterarm_{label}', (arm, 0, joints['Unterarm'][1]), (arm, 0, joints['Hand'][1])),
            (f'Hand_{label}', (arm, 0, joints['Hand'][1]), (arm, 0, joints['Hand'][1] - .2)),
            (f'Bein_{label}', (leg, 0, joints['Bein'][1]), (leg, 0, joints['Stiefel'][1])),
            (f'Stiefel_{label}', (leg, 0, joints['Stiefel'][1]), (leg, 0, joints['Fuss'][1])),
            (f'Fuss_{label}', (leg, 0, joints['Fuss'][1]), (leg, -.17, .03)),
        ]
    return bones


PARENTS = {'Oberkoerper': 'Koerper', 'Kopf': 'Oberkoerper', 'Arm': 'Oberkoerper', 'Unterarm': 'Arm', 'Hand': 'Unterarm',
           'Bein': 'Koerper', 'Stiefel': 'Bein', 'Fuss': 'Stiefel'}


def _distance(point, start, end):
    nearest, t = intersect_point_line(point, Vector(start), Vector(end))
    return (point - Vector(start).lerp(Vector(end), max(0, min(1, t)))).length


def weights(point, bones, hair):
    """Up to three normalized bone weights for one vertex."""
    if hair:
        upper = max(0, min(1, (1.4 - point.z) / .12))
        return {'Kopf': 1 - upper, 'Oberkoerper': upper} if upper else {'Kopf': 1}
    distances = {name: _distance(point, start, end) for name, start, end in bones}
    # Measured from the nearest bone, so far-off parts like horns or a tail keep weights; the ratios are unchanged.
    closest = min(distances.values())
    scores = {name: exp(-(distance ** 2 - closest ** 2) / .055 ** 2) for name, distance in distances.items()}
    best = sorted(scores.items(), key=lambda item: -item[1])[:3]
    total = sum(score for _, score in best) or 1
    return {name: score / total for name, score in best if score / total > .02}


def bind(obj, armature, bones, hair=False, beard=False):
    """Weight `obj` to the bones and parent it to the armature."""
    groups = {name: obj.vertex_groups.new(name=name) for name, _, _ in bones}
    for vertex in obj.data.vertices:
        weighted = {'Kopf': 1} if beard else weights(vertex.co, bones, hair)
        for name, weight in weighted.items():
            groups[name].add([vertex.index], weight, 'REPLACE')
    modifier = obj.modifiers.new('Skelett', 'ARMATURE')
    modifier.object = armature
    obj.parent = armature


def rig(body, presentation, hair=()):
    """Create an armature, then skin the body and the hairstyle and beard meshes to it."""
    bones = segments(presentation)
    data = bpy.data.armatures.new(f'Skelett {presentation}')
    armature = bpy.data.objects.new(f'Skelett {presentation}', data)
    bpy.context.collection.objects.link(armature)
    bpy.context.view_layer.objects.active = armature
    bpy.ops.object.mode_set(mode='EDIT')
    edit = {}
    for name, start, end in bones:
        bone = data.edit_bones.new(name)
        bone.head, bone.tail = start, end
        edit[name] = bone
    for name, bone in edit.items():
        parent = PARENTS.get(name.split('_')[0])
        if parent:
            bone.parent = edit[parent if parent in edit else f"{parent}_{name.split('_')[1]}"]
    bpy.ops.object.mode_set(mode='OBJECT')
    bind(body, armature, bones)
    for obj in hair:
        bind(obj, armature, bones, hair=True, beard=obj.name.startswith('Bart'))
    return armature
