"""Export the folk face sculpts and an editable mounted Blender study."""

from math import radians
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).parent))
from character_pixels import pixel_material, rgb, tint
from explorer_eyes import build_explorer_eyes
from explorer_face import features, front_depth, front_triangles, relief
from explorer_mesh import ExplorerMesh
from face_meshes import skull
from folk_meshes import elf_ear, ox_ear, ox_horn, ox_lips, ox_muzzle
from wardrobe import aim, export_runtime, palette


def mount(kind, label, x, yaw, forms):
    head = bpy.data.objects.new(label, None)
    bpy.context.collection.objects.link(head)
    head.location.x = x
    head.rotation_euler.z = radians(yaw)
    mesh = ExplorerMesh()
    skin = rgb('bd947b' if kind == 'elf' else '928272')
    hair = rgb('68463c' if kind == 'elf' else '4c423a')
    skin_colors = [tint(skin, factor) for factor in (.91, 1., 1.10, .81, .64)]
    width, height, depth = (.345, .365, .329) if kind == 'elf' else (.425, .347, .353)
    crown = skull(.86 if kind == 'elf' else 1.13, 1.04, .87, .98)
    points = mesh.add(crown, skin_colors, (0, 0, 0), (width, height, depth))
    triangles = list(front_triangles(points, crown.faces))
    for side in (-1, 1):
        if kind == 'elf':
            mesh.add(forms['elfEar'], skin_colors, (side * width * .40, height * .515, depth * .168),
                     (side * .193, height * .388, .110))
        else:
            mesh.add(forms['oxEar'], skin_colors, (side * width * .437, height * .502, depth * .10),
                     (side * .108, height * .291, .125))
            mesh.add(forms['oxHorn'], [tint(skin, .72), rgb('b19776'), rgb('bda385'), rgb('d7bf98')],
                     (side * width * .372, height * .821, -depth * .151), (side * .209, .197, .109))
    if kind == 'elf':
        features(mesh, 'mira', skin, hair, triangles, skin_colors)
    else:
        muzzle_y = height * .258
        muzzle_width = width * .83
        muzzle = relief(forms['oxMuzzle'], triangles, muzzle_y, (muzzle_width, height * .438, .135), -.0024)
        muzzle_points = mesh.add(muzzle, [skin, tint(skin, 1.035), tint(skin, .865),
                                         rgb('6f6155'), rgb('44352f'), rgb('584b41')], blend=True)
        muzzle_triangles = list(front_triangles(muzzle_points, muzzle.faces))
        mouth = relief(forms['oxLips'], muzzle_triangles, height * .139,
                       (muzzle_width * .76, height * .139, .009), .00016)
        mesh.add(mouth, [rgb('8d796c'), rgb('886f61'), rgb('978374'), skin,
                         rgb('58493e'), rgb('d4bd9f'), rgb('93806f')])
    material = pixel_material()
    obj = mesh.attach(head, material)
    obj.name = 'Form · ' + label
    for face in obj.data.polygons:
        face.use_smooth = True
    if kind == 'elf':
        build_explorer_eyes('mira', head, skin, lambda x, y: front_depth(triangles, x, y), material)
    else:
        build_explorer_eyes('taro', head, skin, lambda x, y: front_depth(triangles, x, y), material)


def studio(output):
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.color = (.28, .28, .28)
    bpy.ops.object.camera_add(location=(0, -3, .63))
    scene.camera = bpy.context.object
    aim(scene.camera, (0, .012, .244))
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = 2.69
    for location, energy, size in [((-1.9, -3, 2.5), 345, 2.), ((1.7, -.9, 1.7), 146, 1.55)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        lamp = bpy.context.object
        aim(lamp, (0, 0, .24))
        lamp.data.energy = energy
        lamp.data.size = size
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 36
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1710, 520
    scene.render.film_transparent = True
    scene.render.filepath = str(output)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    forms = {'elfEar': elf_ear(), 'oxEar': ox_ear(), 'oxHorn': ox_horn(), 'oxMuzzle': ox_muzzle(),
             'oxLips': ox_lips(), 'oxLipsTeeth': ox_lips(show_teeth=True)}
    ear = palette('Ohrmuschel', ['9d725f', 'b88973', 'c79780', '9c7063', '754c45'])
    horn = palette('Horn', ['705b49', 'b19776', 'bda385', 'd7bf98'])
    muzzle = palette('Schnauze', ['928272', '978778', '887868', '6f6155', '44352f', '584b41'])
    lips = palette('Lippen', ['8d796c', '886f61', '978374', '928272', '58493e', 'd4bd9f', '93806f'])
    materials = {'elfEar': ear, 'oxEar': ear, 'oxHorn': horn, 'oxMuzzle': muzzle,
                 'oxLips': lips, 'oxLipsTeeth': lips}
    parts = {name: shape.object(name, materials[name]) for name, shape in forms.items()}
    project = Path.cwd()
    export_runtime(parts, project / 'src/render/characters/folk-mesh-data.ts', script='folk.py', symbol='folkMeshes')
    templates = bpy.data.collections.new('Blender-Exportformen')
    bpy.context.scene.collection.children.link(templates)
    for obj in parts.values():
        bpy.context.collection.objects.unlink(obj)
        templates.objects.link(obj)
        for face in obj.data.polygons:
            face.use_smooth = True
        obj.hide_render = True
        obj.hide_set(True)
    for kind, label, x, yaw in [
        ('elf', 'Lichthain · 45°', -1.015, 42), ('elf', 'Lichthain · Profil', -.369, 86),
        ('ox', 'Auerochse · 45°', .355, 42), ('ox', 'Auerochse · Profil', 1.00, 86),
    ]:
        mount(kind, label, x, yaw, forms)
    output = project / '.blender' / 'folk'
    output.mkdir(parents=True, exist_ok=True)
    studio(output / 'voelkergesichter.png')
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(output / 'voelkergesichter.blend'))
    if '--render' in sys.argv:
        bpy.ops.render.render(write_still=True)
    glb = output / 'voelkergesichter.glb'
    bpy.ops.export_scene.gltf(filepath=str(glb), export_format='GLB', use_visible=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(glb))
    faces = [obj for obj in bpy.data.objects if obj.type == 'MESH' and obj.name.startswith('Form')]
    eyes = [obj for obj in bpy.data.objects if obj.type == 'MESH' and obj.name.startswith('Augenlider')]
    assert len(faces) == 4 and len(eyes) == 4, (faces, eyes)
    assert all(len(face.data.vertices) > 1000 for face in faces)
    assert all(len(eye.data.shape_keys.key_blocks) == 3 for eye in eyes)
    print('Völkergesichter: vier Kopfansichten mit beiden Lidformen nach GLB-Rückimport geprüft.')


if __name__ == '__main__':
    main()
