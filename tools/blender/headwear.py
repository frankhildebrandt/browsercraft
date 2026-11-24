"""Export the fitted hood and hinged helmet and render their editable Blender study."""

from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).parent))
from headwear_meshes import HINGE_Y, HINGE_Z, RAISE_ANGLE, crown, helmet_fittings, hood, lift_visor, neck_wrap, visor
from wardrobe import aim, export_runtime, palette


def place(obj, x, angle):
    obj.location = (x, 0, -.375)
    obj.rotation_euler.z = angle


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cloth = palette('Wollstoff', ['203b43', '396875', '4f8797', '8cb9ae', 'bfa470'])
    metal = palette('Getriebene Stahlplatten', ['293845', '64788c', '96afc2', '81acb6', 'c99c58'], metal=True)
    raised = visor()
    raised.points = [lift_visor(*point) for point in raised.points]
    objects = {
        'hood': hood().object('Wetterkapuze', cloth),
        'hoodEars': hood('ears').object('Kapuze mit Ohröffnungen', cloth),
        'hoodHorns': hood('horns').object('Kapuze mit Hornöffnungen', cloth),
        'hoodBuffalo': hood('buffalo').object('Kapuze mit tiefen Hornöffnungen', cloth),
        'neckWrap': neck_wrap().object('Gefalteter Halsüberwurf', cloth),
        'crown': crown().object('Getriebene Helmglocke', metal),
        'crownHorns': crown(True).object('Helmglocke mit Hornaussparungen', metal),
        'crownBuffalo': crown(buffalo=True).object('Helmglocke mit tiefen Hornaussparungen', metal),
        'fittings': helmet_fittings().object('Nackenlamellen, Wangenplatten und Scharnier', metal),
        'visor': visor().object('Gesenkter Gesichtsschutz', metal),
        'raisedVisor': raised.object('Hochgeklappter Gesichtsschutz', metal),
    }
    root = Path.cwd()
    runtime_path = root / 'src/render/characters/headwear-mesh-data.ts'
    export_runtime(objects, runtime_path, script='headwear.py', symbol='headwearMeshes')
    with runtime_path.open('a', encoding='utf-8') as runtime:
        runtime.write(f'\nexport const raisedVisorAngle = {RAISE_ANGLE}\n')
        runtime.write(f'export const visorHinge = [{HINGE_Y}, {HINGE_Z}] as const\n')
    for name in ['hoodEars', 'hoodHorns', 'hoodBuffalo', 'crownHorns', 'crownBuffalo']:
        objects[name].hide_render = True
        objects[name].hide_set(True)
    for name in ['hood', 'neckWrap']:
        place(objects[name], -1.27, .29)
    for name in ['crown', 'fittings', 'visor']:
        place(objects[name], 0, .12)
    for name in ['crown', 'fittings']:
        copy = objects[name].copy()
        bpy.context.collection.objects.link(copy)
        place(copy, 1.27, -.57)
    place(objects['raisedVisor'], 1.27, -.57)

    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.color = (.27, .27, .27)
    bpy.ops.object.camera_add(location=(.15, -6.1, 1.35))
    scene.camera = bpy.context.object
    aim(scene.camera, (0, 0, .075))
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = 4.2
    for location, energy, size in [((-3, -4, 5), 620, 3), ((3, 2, 4), 530, 2.2), ((1, -3, .7), 120, 3)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        lamp = bpy.context.object
        lamp.data.energy, lamp.data.size = energy, size
        aim(lamp, (0, 0, .1))
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y = 1200, 600

    output = root / '.blender' / 'headwear'
    output.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(output / 'kapuze-und-visier.png')
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(output / 'kapuze-und-visier.blend'))
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    main()
