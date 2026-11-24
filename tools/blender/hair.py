"""Export the hairstyle meshes and render the editable Blender study."""

from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).parent))
from hair_meshes import braids, crest, scalp, spore_whorl, twist
from portrait_meshes import skull
from wardrobe import aim, export_runtime, palette


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    auburn = palette('Rotbraunes Haar', ['513036', '984b39', 'bb6646', '793a37', '246473', '459b9d'])
    blonde = palette('Flachsblondes Haar', ['95633f', 'c29150', 'e4b972', 'ab7843', '872f4f', 'b55a76'])
    chestnut = palette('Kastanienbraunes Haar', ['332339', '6f3b44', 'a25c5e', '593343', '549484', '91c7a0'])
    mushroom = palette('Pilzkrone', ['71334b', 'a84a68', 'd97c96', '91415c', 'eadaae', 'f5e9c7'])
    skin = palette('Kopfstudie', ['8b5d4b', 'b4846e', 'cf9d7f', 'a67363'])
    objects = {
        'crestScalp': scalp('crest').object('Kurz geschorene Schläfen', auburn),
        'crest': crest().object('Gestaffelte Kammsträhnen', auburn),
        'partedScalp': scalp('part').object('Gescheitelte Haarbasis', blonde),
        'braids': braids().object('Zwei Dreistrangflechten und Bindungen', blonde),
        'twistedKnot': twist().object('Gedrehter Nackenknoten', chestnut),
        'sporeWhorl': spore_whorl().object('Eingerollter Pilzschirm', mushroom),
    }
    root = Path.cwd()
    export_runtime(objects, root / 'src/render/characters/hair-mesh-data.ts', script='hair.py', symbol='hairMeshes')

    knot_scalp = scalp('part').object('Haarbasis des Drehknotens', chestnut)
    groups = [
        (-1.93, -.85, [objects['crestScalp'], objects['crest']]),
        (-.68, -.34, [objects['partedScalp'], objects['braids']]),
        (.68, -2.40, [knot_scalp, objects['twistedKnot']]),
        (1.91, .34, [objects['sporeWhorl']]),
    ]
    for x, yaw, parts in groups:
        for part in [skull().object('Kopfkontur', skin), *parts]:
            part.location.x = x
            part.rotation_euler.z = yaw
            part.scale = (1, 1, 1.0 if part != objects['sporeWhorl'] else .99)
            if part == objects['sporeWhorl']:
                part.location.z = .973
            else:
                part.scale.y = .93
            for polygon in part.data.polygons:
                polygon.use_smooth = part in parts

    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.color = (.24, .24, .24)
    bpy.ops.object.camera_add(location=(.10, -7.4, 2.26))
    scene.camera = bpy.context.object
    aim(scene.camera, (0, 0, .55))
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = 5.18
    for location, energy, size in [((-3, -4, 5), 550, 2.2), ((2, 2.0, 4), 480, 2.5), ((1, -3, 1.2), 110, 2.0)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        lamp = bpy.context.object
        lamp.data.energy = energy
        lamp.data.size = size
        aim(lamp, (0, 0, .65))
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y = 1475, 635

    output = root / '.blender' / 'hair'
    output.mkdir(parents=True, exist_ok=True)
    scene.render.filepath = str(output / 'frisurenstudie.png')
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(output / 'frisurenstudie.blend'))
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    main()
