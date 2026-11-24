"""Export the sleeve meshes and render an editable two-bone study."""

from math import pi
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).parent))
from sleeve_meshes import leather_cuff, sleeve, sleeve_tab
from wardrobe import aim, export_runtime, palette


def posed_study(cloth, x, bend):
    armature = bpy.data.armatures.new('Ärmelgelenke')
    rig = bpy.data.objects.new('Schulter und Ellenbogen', armature)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    upper = armature.edit_bones.new('Oberarm')
    upper.head, upper.tail = (0, 0, 0), (0, 0, -.230)
    lower = armature.edit_bones.new('Unterarm')
    lower.head, lower.tail = upper.tail, (0, 0, -.354)
    lower.parent = upper
    lower.use_connect = True
    bpy.ops.object.mode_set(mode='OBJECT')
    modifier = cloth.modifiers.new('Stoff folgt dem Ellenbogen', 'ARMATURE')
    modifier.object = rig
    cloth.parent = rig
    shoulder = cloth.vertex_groups.new(name='Oberarm')
    forearm = cloth.vertex_groups.new(name='Unterarm')
    for vertex in cloth.data.vertices:
        weight = min(1, max(0, (-vertex.co.z - .187) / .101))
        weight = weight * weight * (3 - 2 * weight)
        shoulder.add([vertex.index], 1 - weight, 'REPLACE')
        forearm.add([vertex.index], weight, 'REPLACE')
    rig.location.x = x
    elbow = rig.pose.bones['Unterarm']
    elbow.rotation_mode = 'XYZ'
    elbow.rotation_euler.x = bend
    return rig


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cloth = palette('Gewalktes Leinen', ['27404b', '39727b', '559ba0', '8ab6ac', 'dcaa74'])
    leather = palette('Vernähtes Leder', ['482d24', '86533a', 'a87152', 'bf8b6d', 'd9a855'])
    objects = {
        'sleeve': sleeve().object('Stoffärmel vom Schulterbogen bis zum Bündchen', cloth),
        'sleeveTab': sleeve_tab().object('Motivfeld am Oberarm', cloth),
        'viewSleeve': sleeve(view=True).object('Ärmel für die Werkzeugansicht', cloth),
        'buckleCuff': leather_cuff().object('Geformte Schnallenstulpe mit Lederrand', leather),
    }
    project = Path.cwd()
    export_runtime(objects, project / 'src/render/characters/sleeve-mesh-data.ts',
                   script='sleeves.py', symbol='sleeveMeshes')

    straight = objects['sleeve']
    bent = straight.copy()
    bpy.context.collection.objects.link(bent)
    bent.name = 'Stoffärmel in tiefer Ellenbogenbeugung'
    poses = [posed_study(straight, -.284, -.10), posed_study(bent, 0, -1.04)]
    poses[0].rotation_euler.z = -.33
    poses[1].rotation_euler.z = .62
    cuff = objects['buckleCuff']
    cuff.location = (.276, 0, -.14)
    cuff.scale = (.193, .216, .147)
    cuff.rotation_euler = (0, -.17, pi / 16)
    for obj in [straight, cuff]:
        for face in obj.data.polygons:
            face.use_smooth = True
    for name in ['sleeveTab', 'viewSleeve']:
        objects[name].hide_render = True
        objects[name].hide_set(True)

    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.color = (.24, .24, .24)
    bpy.ops.object.camera_add(location=(-.17, -2.35, .54))
    scene.camera = bpy.context.object
    aim(scene.camera, (0, 0, -.124))
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = .96
    for location, energy, size in [((-.70, -1.2, 1.0), 110, .7), ((.60, .50, .56), 62, .6),
                                   ((.40, -.80, .16), 23, .5)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        lamp = bpy.context.object
        lamp.data.energy, lamp.data.size = energy, size
        aim(lamp, (0, 0, -.12))
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y = 1360, 730
    output = project / '.blender' / 'sleeves'
    output.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(output / 'aermelstudie.png')
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(output / 'aermelstudie.blend'))
    bpy.ops.render.render(write_still=True)

    bpy.ops.object.select_all(action='DESELECT')
    for obj in [straight, bent, cuff, *poses]:
        obj.select_set(True)
    glb = output / 'aermelstudie.glb'
    bpy.ops.export_scene.gltf(filepath=str(glb), export_format='GLB', use_selection=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(glb))
    imported = bpy.context.scene.objects
    sleeves = [obj for obj in imported if obj.type == 'MESH' and obj.name.startswith('Stoffärmel')]
    armatures = [modifier.object for obj in sleeves for modifier in obj.modifiers if modifier.type == 'ARMATURE']
    cuff = imported.get('Geformte Schnallenstulpe mit Lederrand')
    if (len(sleeves) != 2 or len(set(armatures)) != 2 or
            any({bone.name for bone in rig.data.bones} != {'Oberarm', 'Unterarm'} for rig in armatures) or
            cuff is None or cuff.type != 'MESH' or not cuff.data.polygons):
        raise ValueError('The sleeve study did not round-trip with both armatures and all three meshes.')
    print('GLB-Rückimport geprüft: beide Ärmelgelenke und alle drei Geometrien.')


if __name__ == '__main__':
    main()
