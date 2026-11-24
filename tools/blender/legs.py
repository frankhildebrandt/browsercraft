"""Export the joint-local leg meshes and render the fitted pieces in Blender."""

from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).parent))
from footwear_meshes import walking_foot, walking_shaft
from leg_meshes import (breeches, calf, cloven_hoof, knee_cuff, scale_knee, scale_lower, scale_upper,
                        trail_knee, trail_lower, trail_upper)
from wardrobe import aim, export_runtime, palette


def copy_at(source, joint, scale):
    obj = source.copy()
    bpy.context.collection.objects.link(obj)
    obj.parent = joint
    obj.scale = scale
    obj.hide_render = False
    obj.hide_set(False)
    return obj


def joint(name, parent=None, location=(0, 0, 0), bend=0):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = location
    obj.rotation_euler.x = bend
    return obj


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cloth = palette('Gewalkte Hose', ['29332f', '51685b', '668477', '8c986f', 'aca174'])
    leather = palette('Leder und Naht', ['382923', '7d5339', 'a6734f', 'b8955c', 'ddb568'])
    steel = palette('Getriebene Lamellen', ['293340', '596f83', '839cae', '91aea6', 'bb9654'], metal=True)
    boot_leather = palette('Wanderstiefel', ['705439', '5c432c', '493522', '9a724b', 'c49e6a', '8d795c', '2d2930'])
    objects = {
        'breeches': breeches().object('Stoffhose', cloth),
        'kneeCuff': knee_cuff().object('Unterer Hosenabschluss', cloth),
        'calf': calf().object('Unterschenkel', leather),
        'hock': calf(True).object('Sprunggelenkkontur', leather),
        'hoof': cloven_hoof().object('Gespaltener Huf', leather),
        'trailUpper': trail_upper().object('Oberer Lederriemen', leather),
        'trailKnee': trail_knee().object('Vernähtes Wanderpolster', leather),
        'trailLower': trail_lower().object('Unterer Lederriemen', leather),
        'scaleUpper': scale_upper().object('Obere Lamellen', steel),
        'scaleKnee': scale_knee().object('Getriebene Kniekappe', steel),
        'scaleLower': scale_lower().object('Untere Lamellen', steel),
    }
    project = Path.cwd()
    export_runtime(objects, project / 'src/render/characters/leg-mesh-data.ts', script='legs.py', symbol='legMeshes')
    for obj in objects.values():
        obj.hide_render = True
        obj.hide_set(True)
    boot = [walking_shaft().object('Wanderstiefelschaft', boot_leather), walking_foot().object('Wanderstiefelfuß', boot_leather)]
    for obj in boot:
        obj.hide_render = True
        obj.hide_set(True)
    for x, scale, bend, upper, cup, lower in [
        (-.188, .92, .26, 'trailUpper', 'trailKnee', 'trailLower'),
        (.180, 1.13, .87, 'scaleUpper', 'scaleKnee', 'scaleLower'),
    ]:
        above = joint('Oberschenkel', location=(x, 0, .47), bend=-.19)
        below = joint('Knie', parent=above, bend=bend)
        cap = joint('Kniekappe', parent=below, bend=-bend * .42)
        for name, pivot in [('breeches', above), ('kneeCuff', below), (upper, above), (cup, cap), (lower, below)]:
            copy = copy_at(objects[name], pivot, (.212 * scale, .211 * scale, .238))
            copy.rotation_euler.z = -.16
        for source in boot:
            copy = copy_at(source, below, (scale, scale, 1))
            copy.rotation_euler.z = -.16
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.color = (.27, .27, .27)
    bpy.ops.object.camera_add(location=(1.3, -3.9, 1.38))
    scene.camera = bpy.context.object
    aim(scene.camera, (0, .08, .478))
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = 1.19
    for location, energy, size in [((-1.7, -2.5, 3.5), 240, 1.6), ((2, 1, 2.5), 185, 1.2)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        lamp = bpy.context.object
        lamp.data.energy, lamp.data.size = energy, size
        aim(lamp, (0, 0, .45))
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 870, 740
    scene.render.film_transparent = True
    output = project / '.blender' / 'legs'
    output.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(output / 'polster-und-lamellen.png')
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(output / 'polster-und-lamellen.blend'))
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    main()
