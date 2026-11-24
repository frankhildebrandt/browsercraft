"""Export portrait reliefs and save the editable Blender face study."""

from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).parent))
from portrait_meshes import lynx_ear, nose, scalp, skull
from wardrobe import aim, export_runtime, palette


def studio(scene, output):
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.color = (.22, .22, .22)
    bpy.ops.object.camera_add(location=(1.28, -3, 1.48))
    scene.camera = bpy.context.object
    aim(scene.camera, (.10, 0, .52))
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = 1.96
    for location, energy, size in [((-2, -4, 4), 580, 2.7), ((2, 2, 3), 345, 1.7)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        lamp = bpy.context.object
        aim(lamp, (0, 0, .5))
        lamp.data.energy = energy
        lamp.data.size = size
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1050
    scene.render.resolution_y = 780
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.filepath = str(output)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    skin = palette('Haut', ['a46b52', 'c89170', 'dba382', 'b67d64'])
    hair = palette('Haar', ['48303a', '67433e', '815543', '533737'])
    ear = palette('Luchs', ['9d6a53', 'ab715a', 'd2a68a', '3b2d39'])
    objects = {
        'skull': skull().object('Kopfkontur', skin),
        'scalp': scalp().object('Haarkappe', hair),
        'partedScalp': scalp(parted=True).object('Scheitel', hair),
        'nose': nose().object('Nase', skin),
        'lynxEar': lynx_ear().object('Luchsohr', ear),
    }
    project = Path.cwd()
    export_runtime(objects, project / 'src/render/characters/portrait-mesh-data.ts',
                   script='portrait.py', symbol='portraitMeshes')
    objects['scalp'].hide_render = True
    objects['skull'].location.x = objects['partedScalp'].location.x = -.26
    objects['partedScalp'].scale = (1.02, 1.105, 1)
    objects['nose'].location = (-.26, -.49, .427)
    objects['nose'].scale = (.175, .24, .185)
    objects['lynxEar'].location = (.66, -.05, .49)
    objects['lynxEar'].scale = (.42, .42, .75)
    output = project / '.blender' / 'portrait'
    output.mkdir(parents=True, exist_ok=True)
    studio(bpy.context.scene, output / 'gesichtsstudie.png')
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(output / 'gesichtsstudie.blend'))
    if '--render' in sys.argv:
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    main()
