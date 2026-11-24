"""Export walking boots for the character rig and render the leather study."""

from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).parent))
from footwear_meshes import walking_foot, walking_shaft
from wardrobe import aim, export_runtime, palette


def studio(scene, boots, output):
    alternate = palette('Weathered green leather', ['526653', '465849', '303d39', '58685a', 'e0bc83', '896b51', '302c33'])
    for boot in boots.values():
        boot.location = (-.144, -.034, .436)
        second = boot.copy()
        second.data = boot.data.copy()
        bpy.context.collection.objects.link(second)
        second.location = (.159, .046, .436)
        second.rotation_euler.z = -.77
        for index, material in enumerate(alternate):
            second.data.materials[index] = material

    bpy.ops.mesh.primitive_plane_add(size=200)
    bpy.context.object.data.materials.append(palette('Studio ground', ['344545'])[0])
    bpy.ops.object.camera_add(location=(.78, -1.34, .67))
    scene.camera = bpy.context.object
    aim(scene.camera, (0, 0, .152))
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = .775
    for location, energy, size in [((.4, -.55, .74), 26, .65), ((-.7, .5, .70), 22, .53), ((-.6, -.65, .30), 8, .60)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        lamp = bpy.context.object
        aim(lamp, (0, 0, .15))
        lamp.data.energy = energy
        lamp.data.size = size
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.color = (.23, .23, .23)
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = 'AgX'
    scene.render.resolution_x = 1050
    scene.render.resolution_y = 710
    scene.render.resolution_percentage = 100
    scene.render.filepath = str(output)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    leather = palette('Brown leather and waxed thread', ['956547', '7b513a', '543a30', 'b58261', 'e8ba75', 'a37953', '302c33'])
    objects = {
        'shaft': walking_shaft().object('Schaft mit Seitenschnürung', leather),
        'foot': walking_foot().object('Fußteil mit Rahmensohle', leather),
    }
    project = Path.cwd()
    export_runtime(objects, project / 'src/render/characters/trail-boot-mesh-data.ts',
                   script='footwear.py', symbol='trailBootMeshes')
    output = project / '.blender' / 'footwear'
    output.mkdir(parents=True, exist_ok=True)
    studio(bpy.context.scene, objects, output / 'wanderstiefel.png')
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(output / 'wanderstiefel.blend'))
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    main()
