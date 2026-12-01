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


def player_hands(rig, scale):
    """Keep the original hand vertices identifiable after joining them with the UV-mapped hull."""
    low_hands = hands(rig, bpy.data.materials.new('Haut'), scale)
    for hand in low_hands:
        group = hand.vertex_groups.new(name='Handform')
        group.add(list(range(len(hand.data.vertices))), 1, 'REPLACE')
    return low_hands


def sculpt():
    """The high-resolution parts without hands, and the low-resolution hands."""
    body = physique()
    parts = [body, *fur(body), *horns(), *eyes(), *(hooves(side) for side in (1, -1)), *garments(body)]
    return parts, player_hands('auerochse', HAND_SCALE)
