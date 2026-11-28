"""Bake the sculpted, painted body of the heroic Wegmensch man for the game.

npm run blender -- tools/blender/hero_body_export.py

Sculpts body and clothing (hero_physique.py, hero_garments.py), reduces them to one game mesh with the
hands, bakes occlusion, cavities, normals, colour zones, position and direction, paints the texture
from those maps and the painted textures in tools/blender/textures/gemalt/ (hero_body_paint.py),
skins the mesh to the game rig and writes to public/characters/:
- wegmensch-0.glb: the skinned body `Wegmensch 0` with the game rig's joint names.
- wegmensch-0-{schatten,bereiche,normal}.png: shade, colour regions and tangent normal map.
The scene is saved to .blender/koerper/export.blend.
"""

from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).parent))
from hero_body_paint import Textures, paint_body
from hero_body_study import HAND_SCALE
from hero_garments import garments
from hero_parts import hands
from hero_physique import physique
from hero_rig import rig
from sculpt_bake import (bake_maps, cavity, constant, direction, join, load, pixels, position, reduce, unwrap,
                         write)

SIZE = 2048
TRIANGLES = 8000
ZONES = {'Koerper': (1, 0, 0), 'Hand': (1, 0, 0), 'Tunika': (0, 0, 1), 'Hose': (0, 1, 0)}
TEXTURES = Path(__file__).parent / 'textures' / 'gemalt'


def zone(obj):
    return constant(ZONES.get(obj.name.split('.')[0], (0, 0, 0)))


def sculpt():
    """High-resolution body, garments and hands, and the hands' low meshes."""
    body = physique()
    low_hands = hands(0, bpy.data.materials.new('Haut'), HAND_SCALE)
    high_hands = []
    for low in low_hands:
        high = low.copy()
        high.data = low.data.copy()
        bpy.context.collection.objects.link(high)
        smooth = high.modifiers.new('Glatt', 'SUBSURF')
        smooth.levels = 2
        bpy.context.view_layer.objects.active = high
        bpy.ops.object.modifier_apply(modifier=smooth.name)
        high_hands.append(high)
    return [body, *garments(body)], high_hands, low_hands


def game_mesh(high, low_hands):
    """One closed hull around body and clothes, reduced to the budget, joined with the hands and unwrapped."""
    copies = []
    for obj in high:
        copy = obj.copy()
        copy.data = obj.data.copy()
        bpy.context.collection.objects.link(copy)
        copies.append(copy)
    hull = join(copies, 'Huelle')
    low = reduce(hull, 'Wegmensch 0', .007, TRIANGLES)
    bpy.data.objects.remove(hull)
    for hand in low_hands:
        hand.data.materials.clear()
    low = join([low, *low_hands], 'Wegmensch 0')
    low.data.materials.clear()
    # Hands are seen up close in first person and when held up: give them more texels.
    unwrap(low, lambda c: abs(c.z) < .95 and abs(c.x) > .26, 1.6)
    return low


def textures():
    grey = lambda name: load(TEXTURES / f'{name}.png')
    with_alpha = lambda name: load(TEXTURES / f'{name}.png', 2)
    return Textures(grey('leinen'), grey('wolle'), grey('leder'), grey('fell'), with_alpha('borten'),
                    with_alpha('schnalle'), with_alpha('schnuerung'))


def bake_body(high, low):
    setups = {
        'normal': ('NORMAL', None), 'ao': ('AO', None), 'kavitaet': ('EMIT', lambda o: cavity),
        'zonen': ('EMIT', zone), 'position': ('EMIT', lambda o: position), 'richtung': ('EMIT', lambda o: direction),
    }
    baked = bake_maps(high, low, setups, SIZE, extrusion=.02, distance=.06)
    return {name: pixels(picture) for name, picture in baked.items()}


def export(low, armature, path):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in (low, armature):
        obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(path), use_selection=True, export_format='GLB', export_image_format='NONE',
                              export_materials='NONE', export_tangents=True, export_animations=False,
                              export_skins=True, export_yup=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    output = Path.cwd() / 'public' / 'characters'
    study = Path.cwd() / '.blender' / 'koerper'
    study.mkdir(parents=True, exist_ok=True)
    high, high_hands, low_hands = sculpt()
    low = game_mesh(high, low_hands)
    maps = bake_body([*high, *high_hands], low)
    shade, regions = paint_body(maps, textures())
    write(shade, output / 'wegmensch-0-schatten.png')
    write(regions, output / 'wegmensch-0-bereiche.png')
    write(maps['normal'], output / 'wegmensch-0-normal.png')
    armature = rig(low, 0)
    bpy.ops.wm.save_as_mainfile(filepath=str(study / 'export.blend'))
    export(low, armature, output / 'wegmensch-0.glb')
    print('DREIECKE Koerper', sum(len(p.vertices) - 2 for p in low.data.polygons))


if __name__ == '__main__':
    main()
