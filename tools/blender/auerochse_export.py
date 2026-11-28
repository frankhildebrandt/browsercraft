"""Build the aurochs-folk man for the game and prepare the paint-over.

npm run blender -- tools/blender/auerochse_export.py

Sculpts the figure (auerochse_parts.py), reduces it to one game mesh, bakes normals, occlusion, cavities,
material zones, position and direction, skins the mesh to the game rig and renders colour guides for painting.
Writes:
- public/characters/auerochse-0.glb: the skinned body `Auerochse 0` with the game rig's joint names.
- public/characters/auerochse-0-normal.png: tangent normal map.
- .blender/auerochse/karten.npz: the baked maps per texel, for auerochse_paint.py.
- .blender/auerochse/vorlagen/: four colour guides and their cameras (auerochse_guides.py).
"""

from pathlib import Path
import sys

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from auerochse_guides import COLOURS, render_guides
from auerochse_parts import THIN, base_name, material_of, sculpt, smooth_copy
from hero_rig import rig
from sculpt_bake import bake_maps, cavity, constant, direction, join, pixels, position, reduce, unwrap, write

SIZE = 2048
TRIANGLES = 9000
# Each material bakes as its own code into the zone map; auerochse_paint.py reads them back.
CODES = {name: index for index, name in enumerate(COLOURS)}


def zone(obj):
    return constant((CODES[material_of(obj)] / 16, 0, 0))


def copies(objects):
    result = []
    for obj in objects:
        copy = obj.copy()
        copy.data = obj.data.copy()
        bpy.context.collection.objects.link(copy)
        result.append(copy)
    return result


def decimated(obj, ratio):
    bpy.context.view_layer.objects.active = obj
    modifier = obj.modifiers.new('Budget', 'DECIMATE')
    modifier.ratio = ratio
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    return obj


def detailed(c):
    """Face and hands are seen up close: give them more texels."""
    face = c.z > 1.36 and c.y < .02 and abs(c.x) < .2
    hand = c.z < .95 and abs(c.x) > .3
    return face or hand


def game_mesh(high, low_hands):
    """A remeshed hull around body, fur and clothes, decimated horns and tail, and the hands; unwrapped."""
    hull = join(copies([obj for obj in high if base_name(obj) not in THIN]), 'Huelle')
    low = reduce(hull, 'Auerochse 0', .007, TRIANGLES)
    bpy.data.objects.remove(hull)
    thin = [decimated(obj, .15) for obj in copies([obj for obj in high if base_name(obj) in THIN])]
    for hand in low_hands:
        hand.data.materials.clear()
    low = join([low, *thin, *low_hands], 'Auerochse 0')
    low.data.materials.clear()
    for polygon in low.data.polygons:
        polygon.use_smooth = True
    unwrap(low, detailed, 1.7)
    return low


def bake_figure(high, low):
    setups = {
        'normal': ('NORMAL', None), 'ao': ('AO', None), 'kavitaet': ('EMIT', lambda o: cavity),
        'zonen': ('EMIT', zone), 'position': ('EMIT', lambda o: position), 'richtung': ('EMIT', lambda o: direction),
    }
    baked = bake_maps(high, low, setups, SIZE, extrusion=.02, distance=.06)
    return {name: pixels(picture) for name, picture in baked.items()}


def pin(obj, keep, bone):
    """Bind the vertices for which `keep(co)` holds to `bone` alone, like the tail to the hips."""
    groups = obj.vertex_groups
    for vertex in obj.data.vertices:
        if keep(vertex.co):
            for group in groups:
                group.remove([vertex.index])
            groups[bone].add([vertex.index], 1, 'REPLACE')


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
    study = Path.cwd() / '.blender' / 'auerochse'
    study.mkdir(parents=True, exist_ok=True)
    parts, low_hands = sculpt()
    high = [*parts, *(smooth_copy(hand) for hand in low_hands)]
    low = game_mesh(high, low_hands)
    maps = bake_figure(high, low)
    np.savez_compressed(study / 'karten.npz', **maps)
    write(maps['normal'], output / 'auerochse-0-normal.png')
    armature = rig(low, 'auerochse')
    pin(low, lambda co: co.y > .2 and co.z < .95 and abs(co.x) < .07, 'Koerper')
    bpy.ops.wm.save_as_mainfile(filepath=str(study / 'export.blend'))
    export(low, armature, output / 'auerochse-0.glb')
    print('DREIECKE Auerochse', sum(len(p.vertices) - 2 for p in low.data.polygons))
    for obj in (low, armature):
        obj.hide_render = True
    render_guides(high, study / 'vorlagen')


if __name__ == '__main__':
    main()
