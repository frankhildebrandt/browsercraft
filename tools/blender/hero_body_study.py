"""Clay study of the heroic Wegmensch man: sculpted body, clothing silhouettes, hands and the baked head.

npm run blender -- tools/blender/hero_body_study.py

Renders front, three-quarter, profile and back to .blender/koerper/lehm.png and saves the scene next to it.
Needs the head, selected hairstyle and beard exported by hero_head_export.py.
"""

from math import radians
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).parent))
from hero_body import RIGS
from hero_bust import clay
from wardrobe import aim

HAND_SCALE = 1.45
# The sculpted head is drawn this much smaller than modelled, for heroic proportions.
HEAD_SCALE = .95
CHIN_DROP = .035
SHOWN = ('Kopf', 'Haar_2', 'Bart_2')


def head(parts=SHOWN, presentation=0):
    """Import the baked game head with one hairstyle and beard and place it on the neck."""
    before = set(bpy.data.objects)
    folder = Path.cwd() / 'public' / 'characters'
    for part in parts:
        key = part.lower().replace('_', '-')
        bpy.ops.import_scene.gltf(filepath=str(folder / f'wegmensch-{presentation}-{key}.glb'))
    imported = [obj for obj in bpy.data.objects if obj not in before]
    shown = []
    for obj in imported:
        if obj.type == 'MESH' and obj.name.split('.')[0] in parts:
            obj.scale = (HEAD_SCALE,) * 3
            obj.location = (0, 0, RIGS[presentation]['Kopf'][1] - CHIN_DROP)
            shown.append(obj)
        else:
            bpy.data.objects.remove(obj)
    return shown


def figure():
    from wegmensch_spec import SPEC
    body, arms = SPEC.sculpt()
    return [*body, *arms, *SPEC.mounted_parts()]


def render(objects, output, spacing=.95, height=.85):
    """Front, three-quarter, profile and back of the figure side by side, orthographic."""
    collection = bpy.data.collections.new('Figur')
    for obj in objects:
        for user in obj.users_collection:
            user.objects.unlink(obj)
        collection.objects.link(obj)
    scene = bpy.context.scene
    for index, angle in enumerate((0, -35, -90, 180)):
        instance = bpy.data.objects.new(f'Ansicht {index}', None)
        instance.instance_type = 'COLLECTION'
        instance.instance_collection = collection
        instance.location.x = (index - 1.5) * spacing
        instance.rotation_euler.z = radians(angle)
        scene.collection.objects.link(instance)
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.color = (.035, .035, .04)
    bpy.ops.object.camera_add(location=(0, -9, height))
    scene.camera = bpy.context.object
    aim(scene.camera, (0, 0, height))
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = 4 * spacing / .95
    for location, energy, size in [((-3, -5, 4), 900, 3), ((4, -2, 1.5), 250, 4), ((0, 5, 3), 500, 3)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        lamp = bpy.context.object
        lamp.data.energy, lamp.data.size = energy, size
        aim(lamp, (0, 0, .9))
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 40
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = 'AgX'
    scene.render.resolution_x, scene.render.resolution_y = 1600, 900
    scene.render.filepath = str(output)
    bpy.ops.render.render(write_still=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    output = Path.cwd() / '.blender' / 'koerper'
    output.mkdir(parents=True, exist_ok=True)
    parts = figure()
    clay(parts)
    bpy.ops.wm.save_as_mainfile(filepath=str(output / 'koerper.blend'))
    render(parts, output / 'lehm.png')


if __name__ == '__main__':
    main()
