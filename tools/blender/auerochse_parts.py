"""All parts of the aurochs-folk man's high-resolution sculpt and what each part is made of.

Blender coordinates (+Z up, -Y forward).
"""

import bpy

from auerochse_body import eyes, hooves, horns, physique
from auerochse_fur import fur
from auerochse_garments import garments
from hero_parts import hands

HAND_SCALE = 1.9
# Material of each part, by object name without Blender's numeric suffix.
MATERIALS = {
    'Koerper': 'fell', 'Hand': 'fell', 'Maehne': 'maehne', 'Fesselhaar': 'maehne', 'Schwanz': 'fell',
    'Schwanzquaste': 'maehne', 'Horn': 'horn', 'Huf': 'huf', 'Auge': 'auge', 'Rock': 'rock', 'Guertel': 'leder',
    'Knebel': 'knochen', 'Schaerpe': 'schaerpe', 'Wickel': 'leinen',
}
# Thin parts that a coarse voxel remesh would erase; the game mesh decimates them on their own.
THIN = ('Horn', 'Schwanz')


def base_name(obj):
    return obj.name.split('.')[0]


def material_of(obj):
    return MATERIALS[base_name(obj)]


def sculpt():
    """The high-resolution parts without hands, and the low-resolution hands."""
    body = physique()
    parts = [body, *fur(body), *horns(), *eyes(), *(hooves(side) for side in (1, -1)), *garments(body)]
    return parts, hands('auerochse', bpy.data.materials.new('Haut'), HAND_SCALE)


def smooth_copy(obj, levels=2):
    """A subdivided copy of `obj`, used as the high-resolution version of a low mesh."""
    high = obj.copy()
    high.data = obj.data.copy()
    bpy.context.collection.objects.link(high)
    modifier = high.modifiers.new('Glatt', 'SUBSURF')
    modifier.levels = levels
    bpy.context.view_layer.objects.active = high
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    return high
