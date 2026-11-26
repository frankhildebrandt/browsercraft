"""Export the fitted hand meshes and save an editable Blender study."""

from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).parent))
from hand_meshes import bracer, forearm, glove_panels, hand
from wardrobe import aim, export_runtime, palette


def fit_coordinates(mesh, origin, size):
    mesh.points = [tuple((value - offset) / scale for value, offset, scale in zip(point, origin, size, strict=True))
                   for point in mesh.points]
    return mesh


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    skin = palette('Haut', ['9b6048', 'c98e66', 'dfa47b', 'e5b295'])
    work = palette('Leder, Naht und Besatz', ['473024', '82533b', '9f694b', 'b08457', 'e0b66c'])
    steel = palette('Patinierter Stahl', ['343842', '5c6e80', '879dae', '937a51', 'd4a15e'], metal=True)
    hand_origin, hand_size = (0, -.053, .012), (.164, .105, .186)
    bracer_origin, bracer_size = (0, 0, 0), (.167, .118, .185)
    lining, plates = bracer()
    objects = {
        'forearm': forearm().object('Unterarm', skin),
        'skin': hand().object('Hand ausgeruht', skin),
        'skinGrip': hand(gripping=True).object('Hand im Griff', skin),
        'skinRelaxed': hand(relaxed=True).object('Hand locker', skin),
        'leather': fit_coordinates(hand(leather=True), hand_origin, hand_size).object('Arbeitshandschuh', work),
        'leatherGrip': fit_coordinates(hand(leather=True, gripping=True), hand_origin, hand_size).object('Arbeitshandschuh im Griff', work),
        'leatherRelaxed': fit_coordinates(hand(leather=True, relaxed=True), hand_origin, hand_size).object('Arbeitshandschuh locker', work),
        'gloveTrim': fit_coordinates(glove_panels(), hand_origin, hand_size).object('Verstärkung und Nähte', work),
        'lining': fit_coordinates(lining, bracer_origin, bracer_size).object('Lederfutter der Armschiene', work),
        'plates': fit_coordinates(plates, bracer_origin, bracer_size).object('Gelenkte Lamellen und Beschläge', steel),
    }
    project = Path.cwd()
    export_runtime(objects, project / 'src/render/characters/hand-mesh-data.ts', script='hands.py', symbol='handMeshes')

    output = project / '.blender' / 'hands'
    output.mkdir(parents=True, exist_ok=True)
    objects['forearm'].hide_render = True
    objects['skinGrip'].hide_render = True
    objects['leatherRelaxed'].hide_render = True
    objects['skinRelaxed'].location = (-.42, .008, .007)
    for name in ['forearm', 'skin', 'skinGrip', 'skinRelaxed', 'leather', 'leatherGrip', 'leatherRelaxed']:
        for face in objects[name].data.polygons:
            face.use_smooth = True
    objects['skin'].location = (-.265, .008, .007)
    for name, x, angle in [('leather', -.077, -.14), ('leatherGrip', .105, .53)]:
        obj = objects[name]
        obj.scale = (.164, .186, .105)
        obj.location = (x, -.012, -.053)
        obj.rotation_euler.z = angle
        trim = objects['gloveTrim'] if name == 'leather' else objects['gloveTrim'].copy()
        if name != 'leather':
            bpy.context.collection.objects.link(trim)
        trim.matrix_world = obj.matrix_basis
    for name in ['lining', 'plates']:
        obj = objects[name]
        obj.scale = (.167, .185, .118)
        obj.location = (.253, .007, -.022)
        obj.rotation_euler.z = -.35
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.color = (.26, .26, .26)
    bpy.ops.object.camera_add(location=(.05, -1.25, .19))
    scene.camera = bpy.context.object
    aim(scene.camera, (-.012, 0, -.053))
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = .70
    for location, energy, size in [((-.55, -.8, .75), 44, .52), ((.55, .25, .55), 30, .45)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        lamp = bpy.context.object
        lamp.data.energy, lamp.data.size = energy, size
        aim(lamp, (0, 0, -.05))
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1200, 570
    scene.render.film_transparent = True
    scene.render.filepath = str(output / 'haende-und-schiene.png')
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(output / 'haende-und-schiene.blend'))
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    main()
