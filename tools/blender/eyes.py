"""Export the modeled eyes, render the lid study and verify its GLB morph targets."""

from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).parent))
from eye_meshes import EYE_PROFILES, ROUND, eyelids, optics
from wardrobe import aim, export_runtime, palette


def add_keys(obj, half, closed):
    obj.shape_key_add(name='Offen')
    for name, geometry in [('Halb', half), ('Geschlossen', closed)]:
        key = obj.shape_key_add(name=name)
        for vertex, (x, y, z) in zip(key.data, geometry.points, strict=True):
            vertex.co = (x, -z, y)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    materials = palette('Auge', [
        'ddd3c3', 'c6bbaa', '215063', '38818a', '6899a0', '232339', 'f3e2c7',
        'cf957c', 'c28c77', 'a47162', 'cc937c',
    ])
    open_lid, half_lid, closed_lid = (eyelids(value) for value in [0, .5, 1])
    globe = optics()
    objects = {
        'globe': globe.object('Augapfel mit Iris', materials),
        'lidsOpen': open_lid.object('Lider · offen', materials),
        'lidsHalf': half_lid.object('Lider · halb', materials),
        'lidsClosed': closed_lid.object('Lider · geschlossen', materials),
    }
    project = Path.cwd()
    round_shapes = {
        'roundGlobe': optics(ROUND).object('Runder Augapfel', materials),
        'roundLidsOpen': eyelids(0, ROUND).object('Runde Lider · offen', materials),
        'roundLidsHalf': eyelids(.5, ROUND).object('Runde Lider · halb', materials),
        'roundLidsClosed': eyelids(1, ROUND).object('Runde Lider · geschlossen', materials),
    }
    profile_shapes = {}
    for name in EYE_PROFILES:
        profile_shapes[name + 'Globe'] = optics(profile=name).object(name + ' · Augapfel', materials)
        for label, amount in [('Open', 0), ('Half', .5), ('Closed', 1)]:
            profile_shapes[name + 'Lids' + label] = eyelids(amount, profile=name).object(name + ' · ' + label, materials)
    export_runtime({**objects, **round_shapes, **profile_shapes}, project / 'src/render/characters/eye-mesh-data.ts',
                   script='eyes.py', symbol='eyeMeshes')
    for obj in (*round_shapes.values(), *profile_shapes.values()):
        obj.hide_render = True
        obj.hide_set(True)
    for name in ['lidsHalf', 'lidsClosed']:
        obj = objects[name]
        obj.hide_render = True
        obj.hide_set(True)

    study = []
    for stage, x, label in [(0, -1.38, 'Offen'), (.5, 0, 'Halb'), (1, 1.38, 'Geschlossen')]:
        eye = objects['globe'] if stage == 0 else globe.object(f'Augapfel · {label}', materials)
        lid = objects['lidsOpen'] if stage == 0 else open_lid.object(f'Lider · {label}', materials)
        add_keys(lid, half_lid, closed_lid)
        lid.data.shape_keys.key_blocks['Halb'].value = float(stage == .5)
        lid.data.shape_keys.key_blocks['Geschlossen'].value = float(stage == 1)
        for obj in [eye, lid]:
            obj.location.x = x
            obj.scale = (1, 1, .62)
            for polygon in obj.data.polygons:
                polygon.use_smooth = True
        study.extend([eye, lid])

    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.color = (.21, .21, .21)
    bpy.ops.object.camera_add(location=(.14, -6.2, 1.09))
    scene.camera = bpy.context.object
    aim(scene.camera, (0, -.09, .045))
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = 4.22
    for location, energy, size in [((-2, -3, 3), 330, 2.5), ((2.8, -2.1, 1.24), 150, 2.0),
                                   ((0, -5, -.6), 45, 2.1)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        lamp = bpy.context.object
        lamp.data.energy = energy
        lamp.data.size = size
        aim(lamp, (0, -.07, 0))
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y = 1400, 482
    output = project / '.blender' / 'eyes'
    output.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(output / 'lidstudie.png')
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(output / 'lidstudie.blend'))
    bpy.ops.render.render(write_still=True)

    bpy.ops.object.select_all(action='DESELECT')
    for obj in study:
        obj.select_set(True)
    glb = output / 'lidstudie.glb'
    bpy.ops.export_scene.gltf(filepath=str(glb), export_format='GLB', use_selection=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(glb))
    lids = [obj for obj in bpy.context.scene.objects if obj.type == 'MESH' and obj.name.startswith('Lider')]
    if len(lids) != 3 or any(obj.data.shape_keys is None or
                            not {'Halb', 'Geschlossen'}.issubset(obj.data.shape_keys.key_blocks.keys()) for obj in lids):
        raise ValueError('The three eyes did not round-trip with both eyelid targets.')
    print('GLB-Rückimport geprüft: alle Lidflächen mit beiden Formzielen.')


if __name__ == '__main__':
    main()
