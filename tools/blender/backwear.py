"""Export the original back equipment and save a Blender study of the fitted pieces."""

from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).parent))
from back_meshes import cape_closure, pack_straps, short_cape, woven_pack
from wardrobe import aim, export_runtime, palette


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    wool = palette('Gefalteter Wollstoff', ['2f4140', '35666d', '548b91', '9cb8a4', 'd2af76'])
    wicker = palette('Weidengeflecht und Leder', ['291e19', '805c37', 'cc9e60', 'a17b4b', '49685c'])
    objects = {
        'shortCape': short_cape().object('Kurzmantel mit gefasstem Saum', wool),
        'capeClosure': cape_closure().object('Schulterbänder und Mantelschließe', wool),
        'wovenPack': woven_pack().object('Flechtkörper, Deckel und Verschluss', wicker),
        'packStraps': pack_straps().object('Geschwungene Trageriemen', wicker),
    }
    project = Path.cwd()
    export_runtime(objects, project / 'src/render/characters/back-mesh-data.ts',
                   script='backwear.py', symbol='backMeshes')
    for key, x, yaw in [('shortCape', -.250, -.37), ('capeClosure', -.250, -.37),
                       ('wovenPack', .250, .30), ('packStraps', .250, .30)]:
        obj = objects[key]
        obj.location = (x, .008, .190)
        obj.rotation_euler.z = yaw
        obj.scale = (.429, .304, .480)
    for face in objects['shortCape'].data.polygons:
        face.use_smooth = True
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.color = (.25, .25, .25)
    bpy.ops.object.camera_add(location=(.20, -2.4, .62))
    scene.camera = bpy.context.object
    aim(scene.camera, (0, -.025, .108))
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = 1.30
    for location, energy, size in [((-1.2, -1.7, 2.2), 215, 1.15), ((1, 1, 1.45), 165, .90), ((0, -1.2, .55), 33, .8)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        lamp = bpy.context.object
        aim(lamp, (0, 0, .115))
        lamp.data.energy = energy
        lamp.data.size = size
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 28
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y = 1160, 700

    output = project / '.blender' / 'backwear'
    output.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(output / 'kurzmantel-und-flechtrucksack.png')
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(output / 'kurzmantel-und-flechtrucksack.blend'))
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    main()
