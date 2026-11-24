"""Export both fitted chest pieces and render their editable Blender study."""

from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).parent))
from chest_meshes import scale_cuirass, wrap_coat
from wardrobe import aim, export_runtime, palette


def studio(scene, output):
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.color = (.24, .24, .24)
    bpy.ops.object.camera_add(location=(2.05, -5.1, 2.0))
    scene.camera = bpy.context.object
    aim(scene.camera, (0, 0, .46))
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = 2.9
    for location, energy, size in [((-3, -4, 5), 600, 3), ((3, 2, 4), 480, 2.1)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        lamp = bpy.context.object
        aim(lamp, (0, 0, .4))
        lamp.data.energy = energy
        lamp.data.size = size
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1040
    scene.render.resolution_y = 690
    scene.render.film_transparent = True
    scene.render.filepath = str(output)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    textile = palette('Geölter Stoff', ['293d3a', '496b5c', '658b78', '916c47', 'd1a772', '3b5140'])
    steel = palette('Patinierte Schuppen', ['2c3540', '536679', '778f9f', '736b68', 'be9668', '5b4540'], metal=True)
    objects = {
        'wrapCoat': wrap_coat().object('Wickelüberwurf', textile),
        'scaleCuirass': scale_cuirass().object('Schuppenpanzer', steel),
    }
    project = Path.cwd()
    export_runtime(objects, project / 'src/render/characters/chest-mesh-data.ts',
                   script='chest.py', symbol='chestMeshes')
    objects['wrapCoat'].location = (-.67, .02, .51)
    objects['wrapCoat'].rotation_euler.z = -.16
    objects['scaleCuirass'].location = (.65, 0, .49)
    objects['scaleCuirass'].rotation_euler.z = -.25
    for obj in objects.values():
        obj.scale = (.99, .67, 1)
    output = project / '.blender' / 'chest'
    output.mkdir(parents=True, exist_ok=True)
    studio(bpy.context.scene, output / 'wickel-und-schuppen.png')
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(output / 'wickel-und-schuppen.blend'))
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    main()
