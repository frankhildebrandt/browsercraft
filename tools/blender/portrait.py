"""Export portrait reliefs and save an editable multi-view Blender face study."""

from math import radians
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).parent))
from character_pixels import rgb
from explorer_heads import build_explorer_head
from face_meshes import ear, lips, muzzle, neck, nose, skull, wayfarer_nose
from portrait_meshes import lynx_ear, scalp
from wayfarer_meshes import side_part, wayfarer_ear
from wardrobe import aim, export_runtime, palette


def studio(scene, output):
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.color = (.27, .27, .27)
    bpy.ops.object.camera_add(location=(0, -3, .69))
    scene.camera = bpy.context.object
    aim(scene.camera, (0, 0, .196))
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = 1.92
    for location, energy, size in [((-1.4, -2.3, 2.6), 250, 1.6), ((1.8, .8, 2), 170, 1.45)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        lamp = bpy.context.object
        aim(lamp, (0, 0, .20))
        lamp.data.energy = energy
        lamp.data.size = size
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 36
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1680
    scene.render.resolution_y = 540
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.filepath = str(output)


def study(output, objects):
    forms = bpy.data.collections.new('Originale Gesichtsformen und Farbfelder')
    bpy.context.scene.collection.children.link(forms)
    for obj in objects.values():
        bpy.context.collection.objects.unlink(obj)
        forms.objects.link(obj)
    forms.hide_render = True
    forms.hide_viewport = True
    entries = [
        ('runa', 'Runa · Front', -.68, 0, 'c79174', '734735'),
        ('runa', 'Runa · Dreiviertel', -.23, 42, 'c79174', '734735'),
        ('taro', 'Taro · Dreiviertel', .23, 42, '774733', '343239'),
        ('taro', 'Taro · Profil', .69, 90, '774733', '343239'),
    ]
    for model, name, x, rotation, skin, hair in entries:
        head = bpy.data.objects.new('Kopf', None)
        bpy.context.collection.objects.link(head)
        build_explorer_head(model, head, rgb(skin), rgb(hair), rgb('514d50'), rgb('906d54'),
                            accessories=False)
        head.name = name
        head.location.x = x
        head.rotation_euler.z = radians(rotation)
    studio(bpy.context.scene, output / 'gesichtsstudie.png')
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(output / 'gesichtsstudie.blend'))
    if '--render' in sys.argv:
        bpy.ops.render.render(write_still=True)
    for obj in forms.objects:
        obj.hide_set(True)
    glb = output / 'gesichtsstudie.glb'
    bpy.ops.export_scene.gltf(filepath=str(glb), export_format='GLB', use_visible=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(glb))
    heads = [obj for obj in bpy.data.objects if obj.type == 'MESH' and 'Kopf' in obj.name]
    lids = [obj for obj in bpy.data.objects if obj.type == 'MESH' and obj.name.startswith('Augenlider')]
    assert len(heads) == 4 and len(lids) == 4, (heads, lids)
    assert all(len(obj.data.shape_keys.key_blocks) == 3 for obj in lids)
    print('Gesichtsstudie: vier Kopfformen und Lid-Morphs nach GLB-Rückimport geprüft.')


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    skin = palette('Haut', ['a46b52', 'c89170', 'dba382', 'b67d64', '735041', 'cb8972', 'ae806e'])
    hair = palette('Haar', ['48303a', '67433e', '815543', '533737'])
    ear_palette = palette('Luchs', ['9d6a53', 'ab715a', 'd2a68a', '3b2d39'])
    lip = palette('Lippen', ['b08373', 'ae7d6e', 'bb8a78', 'c89170', '633f36', 'd4bd9f', 'bc8974'])
    objects = {
        'skull': skull().object('Kopfkontur', skin),
        'humanBroad': skull(human='broad').object('Wegmenschen · breiter Schädel', skin),
        'humanBalanced': skull(human='balanced').object('Wegmenschen · ausgewogener Schädel', skin),
        'humanNarrow': skull(human='narrow').object('Wegmenschen · schmaler Schädel', skin),
        'wayfarerPart': side_part().object('Wegmenschen · Seitenscheitel', hair),
        'wayfarerEar': wayfarer_ear().object('Wegmenschen · Ohrmuschel', skin),
        'scalp': scalp().object('Haarkappe', hair),
        'partedScalp': scalp(parted=True).object('Scheitel', hair),
        'nose': nose().object('Nasenrücken und Flügel', skin),
        'wayfarerNose': wayfarer_nose().object('Wegmenschen · Spitze und Flügelknorpel', skin),
        'humanNose': nose(human=True).object('Menschliche Nase mit Nasenwurzel', skin),
        'muzzle': muzzle().object('Schnauze, Wülste und Nüstern', skin),
        'ear': ear().object('Ohrmuschel', skin),
        'neck': neck().object('Halsansatz', skin),
        'humanNeck': neck(human=True).object('Wegmenschen · Halsansatz', skin),
        'lynxEar': lynx_ear().object('Luchsohr', ear_palette),
        **{f'mouth{index}': lips(index).object(f'Mund {index}', lip) for index in range(8)},
        'boneMouth': lips(0, teeth=True).object('Knochengesicht Gebiss', lip),
    }
    for key, obj in objects.items():
        if key not in ('scalp', 'partedScalp', 'lynxEar'):
            for polygon in obj.data.polygons:
                polygon.use_smooth = True
    project = Path.cwd()
    export_runtime(objects, project / 'src/render/characters/portrait-mesh-data.ts',
                   script='portrait.py', symbol='portraitMeshes')
    output = project / '.blender' / 'portrait'
    output.mkdir(parents=True, exist_ok=True)
    study(output, objects)


if __name__ == '__main__':
    main()
