"""Clay study of the heroic Wegmensch man: sculpted body, clothing silhouettes, hands and the baked head.

npm run blender -- tools/blender/hero_body_study.py

Renders front, three-quarter, profile and back to .blender/koerper/lehm.png and saves the scene next to it.
Needs public/characters/wegmensch-0-kopf.glb (tools/blender/hero_head_export.py).
"""

from math import radians
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).parent))
from hero_body import RIGS
from hero_bust import clay
from hero_garments import garments
from hero_parts import hands
from hero_physique import physique
from wardrobe import aim

HAND_SCALE = 1.45
# The sculpted head is drawn this much smaller than modelled, for heroic proportions.
HEAD_SCALE = .95
CHIN_DROP = .035
SHOWN = ('Kopf', 'Haar_2', 'Bart_2')


def head():
    """Import the baked game head with one hairstyle and beard and place it on the neck."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(Path.cwd() / 'public' / 'characters' / 'wegmensch-0-kopf.glb'))
    imported = [obj for obj in bpy.data.objects if obj not in before]
    shown = []
    for obj in imported:
        if obj.type == 'MESH' and obj.name.split('.')[0] in SHOWN:
            obj.scale = (HEAD_SCALE,) * 3
            obj.location = (0, 0, RIGS[0]['Kopf'][1] - CHIN_DROP)
            shown.append(obj)
        else:
            bpy.data.objects.remove(obj)
    return shown


def figure():
    body = physique()
    return [body, *garments(body), *hands(0, bpy.data.materials.new('Haut'), HAND_SCALE), *head()]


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
