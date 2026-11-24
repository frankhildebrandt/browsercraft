"""Export the fitted waist pieces and save the editable Blender study."""

from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).parent))
from waist_meshes import apron_ties, hip_apron, pouch, pouch_sash
from wardrobe import aim, export_runtime, palette


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sash = palette('Gewalkte Schärpe', ['493541', '755b5a', '987976', '729696', 'c4a86f'])
    leather = palette('Sattelleder mit gefalzter Kante', ['372522', '724f3a', '997459', 'a68365', 'cfad73'])
    apron = palette('Dichter Schürzenstoff', ['553440', '793b50', 'a7697b', 'c3989a', 'd2b577'])
    work = palette('Werkstattköper', ['384a49', '496d68', '61837b', '8b9b7d', 'c7aa72'])
    objects = {
        'pouchSash': pouch_sash().object('Gewickelte Taschenschärpe', sash),
        'pouch': pouch().object('Ledertasche mit Falz und Deckel', leather),
        'apronTies': apron_ties().object('Schürzenband und Rückenknoten', apron),
        'hipApron': hip_apron().object('Gefaltete Hüftschürze', apron),
        'workTies': apron_ties(True).object('Werkstattgurt und Schnallen', work),
        'workApron': hip_apron(True).object('Geteilte Werkstattschürze', work),
    }
    project = Path.cwd()
    export_runtime(objects, project / 'src/render/characters/waist-mesh-data.ts',
                   script='waistwear.py', symbol='waistMeshes')
    for name, x, yaw in [('pouchSash', -.395, -.47), ('pouch', -.395, -.47),
                         ('apronTies', .010, .17), ('hipApron', .010, .17),
                         ('workTies', .430, -.18), ('workApron', .430, -.18)]:
        obj = objects[name]
        obj.location = (x, .025, .181)
        obj.rotation_euler.z = yaw
        obj.scale = (.375, .302, .244)
    for name in ['hipApron', 'workApron', 'pouchSash']:
        for face in objects[name].data.polygons:
            face.use_smooth = True

    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.color = (.24, .24, .24)
    bpy.ops.object.camera_add(location=(.18, -2.82, .75))
    scene.camera = bpy.context.object
    aim(scene.camera, (.04, -.025, .10))
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = 1.43
    for location, energy, size in [((-1.05, -1.55, 2), 230, 1.2), ((1.15, .72, 1.28), 155, 1.0),
                                   ((.45, -1.17, .30), 28, .7)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        lamp = bpy.context.object
        lamp.data.energy, lamp.data.size = energy, size
        aim(lamp, (0, 0, .11))

    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.resolution_x = 1250
    scene.render.resolution_y = 640
    output = project / '.blender' / 'waistwear'
    output.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(output / 'taschenschaerpe-und-schuerzen.png')
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(output / 'taschenschaerpe-und-schuerzen.blend'))
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    main()
