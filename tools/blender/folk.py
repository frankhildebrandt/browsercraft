"""Export the folk face sculpts and an editable mounted Blender study."""

from math import radians
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).parent))
from character_pixels import pixel_material, rgb, tint
from explorer_eyes import build_explorer_eyes
from explorer_face import front_depth, front_triangles, relief
from explorer_mesh import ExplorerMesh
from eye_meshes import ALMOND
from face_meshes import lips as portrait_lips
from folk_meshes import elf_ear, elf_nose, elf_skull, ox_ear, ox_horn, ox_lips, ox_skull
from wardrobe import aim, export_runtime, palette


def mount(kind, label, x, yaw, forms):
    head = bpy.data.objects.new(label, None)
    bpy.context.collection.objects.link(head)
    head.location.x = x
    head.rotation_euler.z = radians(yaw)
    mesh = ExplorerMesh()
    elf = kind.startswith('elf')
    narrow = kind == 'elf-narrow'
    broad = kind == 'buffalo'
    skin = rgb('654034' if narrow else 'd9ad8c' if elf else '928272')
    skin_colors = [tint(skin, factor) for factor in (.91, 1., 1.10, .81, .64)]
    if elf:
        width, height, depth = (.3072, .385, .3072) if narrow else (.4505, .3471, .36225)
        crown = forms['elfSlender' if narrow else 'elfBroad']
    else:
        width, height, depth = (.451, .347, .362) if broad else (.339, .397, .336)
        crown = forms['oxBroad' if broad else 'oxLong']
    surface_colors = skin_colors if elf else [skin, tint(skin, 1.055), tint(skin, .87), rgb('766859'),
                                               rgb('49392f'), rgb('5c4d3f')]
    points = mesh.add(crown, surface_colors, (0, 0, 0), (width, height, depth), blend=not elf)
    triangles = list(front_triangles(points, crown.faces))
    for side in (-1, 1):
        if elf:
            mesh.add(forms['elfEar'], skin_colors,
                     (side * width * .414, height * (.516 if narrow else .514), depth * (.096 if narrow else .108)),
                     (side * .171, height * .344, .110), blend=True)
        else:
            mesh.add(forms['oxBroadEar' if broad else 'oxEar'], skin_colors,
                     (side * width * .443, height * (.568 if broad else .674), depth * (-.132 if broad else -.147)),
                     (side * (.146 if broad else .126), height * (.349 if broad else .287), .124))
            mesh.add(forms['oxBroadHorn' if broad else 'oxHorn'],
                     [tint(skin, .72), rgb('b19776'), rgb('bda385'), rgb('d7bf98')],
                     (side * width * (.339 if broad else .363), height * (.842 if broad else .867),
                      depth * (-.03 if broad else -.134)),
                     (side * (.242 if broad else .180), .211 if broad else .199, .164 if broad else .109), blend=True)
    if elf:
        nose_fit = (.0585, .097, .033) if narrow else (.09856, .0743, .0286)
        mesh.add(relief(forms['elfNose'], triangles, height * (.444 if narrow else .461), nose_fit),
                 skin_colors, blend=True)
        mesh.add(relief(portrait_lips(0), triangles, height * .205,
                        (width * (.324 if narrow else .309), height * .17, .008), .00016),
                 [tint(skin, factor) for factor in (.89, .86, .96, 1, .42, 1.22, .97)])
    else:
        mouth = relief(forms['oxLips'], triangles, height * (.126 if broad else .118),
                       (width * (.80 if broad else .73) * .76, height * .139, .009), .00016)
        mesh.add(mouth, [rgb('8d796c'), rgb('886f61'), rgb('978374'), skin,
                         rgb('58493e'), rgb('d4bd9f'), rgb('93806f')])
    material = pixel_material()
    obj = mesh.attach(head, material)
    obj.name = 'Form · ' + label
    for face in obj.data.polygons:
        face.use_smooth = True
    if elf:
        fit = (width * (.226 if narrow else .224), height * (.564 if narrow else .559),
               width * .171, height * .086, .25, '64875d', ALMOND)
        build_explorer_eyes('mira', head, skin, lambda x, y: front_depth(triangles, x, y), material, fit=fit)
    else:
        fit = (width * (.331 if broad else .342), height * (.639 if broad else .651),
               width * .16, height * .065, .061, '55634b', ALMOND)
        build_explorer_eyes('taro', head, skin, lambda x, y: front_depth(triangles, x, y), material, fit=fit)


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
    forms = {'elfEar': elf_ear(), 'elfBroad': elf_skull(broad=True), 'elfSlender': elf_skull(), 'elfNose': elf_nose(),
             'oxEar': ox_ear(), 'oxBroadEar': ox_ear(broad=True),
             'oxHorn': ox_horn(), 'oxBroadHorn': ox_horn(broad=True),
             'oxLong': ox_skull(), 'oxBroad': ox_skull(broad=True),
             'oxLips': ox_lips(), 'oxLipsTeeth': ox_lips(show_teeth=True)}
    ear = palette('Ohrmuschel', ['9d725f', 'b88973', 'c79780', '9c7063', '754c45'])
    horn = palette('Horn', ['705b49', 'b19776', 'bda385', 'd7bf98'])
    muzzle = palette('Schnauze', ['928272', '978778', '887868', '6f6155', '44352f', '584b41'])
    lips = palette('Lippen', ['8d796c', '886f61', '978374', '928272', '58493e', 'd4bd9f', '93806f'])
    materials = {'elfEar': ear, 'elfBroad': ear, 'elfSlender': ear, 'elfNose': ear,
                 'oxEar': ear, 'oxBroadEar': ear, 'oxHorn': horn, 'oxBroadHorn': horn,
                 'oxLong': muzzle, 'oxBroad': muzzle,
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
    narrow_elf = [('elf-narrow', 'Schmal · Dreiviertel', -1.015, 45), ('elf-narrow', 'Schmal · Profil', -.369, 90)]
    buffalo = [('buffalo', 'Büffeltyp · 45°', .355, 42), ('buffalo', 'Büffeltyp · Profil', 1.00, 86)]
    if '--elf-study' in sys.argv:
        views = [*narrow_elf, ('elf-broad', 'Breit · Dreiviertel', .355, 45), ('elf-broad', 'Breit · Profil', 1.00, 90)]
    elif '--ox-study' in sys.argv:
        views = [('cattle', 'Rindertyp · 45°', -1.015, 42), ('cattle', 'Rindertyp · Profil', -.369, 86), *buffalo]
    else:
        views = [*narrow_elf, *buffalo]
    for kind, label, x, yaw in views:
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
