"""Model, animate and export original explorers for Browsercraft."""

import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).parent))
from character_pixels import pixel_material, rgb
from explorer_clothes import OUTFITS, explorer_arm, explorer_leg, explorer_tail, explorer_torso, explorer_waist
from explorer_heads import build_explorer_head
from explorer_motion import animations


CHARACTERS = {
    'runa': ('b77f5c', '318476', '6bc5a9', 'db8551', '372b36'),
    'taro': ('c99064', 'bd7b3e', 'f2b665', '4d8582', '38282b'),
    'mira': ('dfa784', '788f54', 'b8c676', '9c577f', '754635'),
}
CHEST_HEIGHT = .975
HIPS_HEIGHT = .830
UPPER_LEG = .395
LOWER_LEG = .330


def joint(name, parent=None, location=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = location
    return obj


def explorer(name, palette):
    skin, jacket, trim, accent, hair = map(rgb, palette)
    width, shoulder, _, _, _ = OUTFITS[name]
    material = pixel_material()

    body = joint('Koerper')
    upper = joint('Oberkoerper', body, (0, 0, CHEST_HEIGHT))
    head = joint('Kopf', upper, (0, 0, 1.422 - CHEST_HEIGHT))
    build_explorer_head(name, head, skin, hair, trim, accent)
    explorer_torso(name, upper, material, skin, jacket, trim, accent, CHEST_HEIGHT)
    explorer_waist(name, body, material, accent)

    x, front, height = {
        'runa': (-.044, -.119, 1.332), 'taro': (.139, -.171, 1.067), 'mira': (-.124, -.148, .916),
    }[name]
    cloth = joint('Stoffende', upper, (x, front, height - CHEST_HEIGHT))
    explorer_tail(name, cloth, material, accent)

    pivots = {'body': body, 'upper_body': upper, 'head': head, 'cloth': cloth}
    for side, label in [(-1, 'left'), (1, 'right')]:
        arm = joint(f'Arm_{label}', upper, (side * shoulder, 0, 1.282 - CHEST_HEIGHT))
        hand = joint(f'Unterarm_{label}', arm, (0, 0, -.23))
        explorer_arm(name, arm, hand, material, skin, jacket, trim, accent, side)

        leg = joint(f'Bein_{label}', body, (side * width * .263, 0, HIPS_HEIGHT))
        shin = joint(f'Stiefel_{label}', leg, (0, 0, -UPPER_LEG))
        ankle = joint(f'Fuss_{label}', shin, (0, 0, -LOWER_LEG))
        explorer_leg(name, leg, shin, ankle, material, side)
        pivots.update({f'arm_{label}': arm, f'hand_{label}': hand, f'leg_{label}': leg,
                       f'foot_{label}': shin, f'ankle_{label}': ankle})
    return pivots


def portrait(scene, output):
    scene.world = bpy.data.worlds.new('Studiolicht')
    scene.world.color = (.46, .46, .46)
    bpy.ops.object.camera_add(location=(2.05, -5.7, 2.11))
    scene.camera = bpy.context.object
    scene.camera.rotation_euler = (Vector((0, 0, .95)) - scene.camera.location).to_track_quat('-Z', 'Y').to_euler()
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = 2.16
    for location, energy in [((-3, -4, 5), 580), ((2, 1, 3), 380), ((1, -3, 2.7), 75)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        light = bpy.context.object
        light.rotation_euler = (Vector((0, 0, 1)) - light.location).to_track_quat('-Z', 'Y').to_euler()
        light.data.energy = energy
        light.data.size = 3
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = scene.render.resolution_y = 224
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.filepath = str(output)


def main():
    assets = Path.cwd() / 'public' / 'characters'
    sources = Path.cwd() / '.blender' / 'characters'
    models_only = '--models-only' in sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else False
    assets.mkdir(parents=True, exist_ok=True)
    sources.mkdir(parents=True, exist_ok=True)
    for name, palette in CHARACTERS.items():
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene = bpy.context.scene
        pivots = explorer(name, palette)
        animations(scene, pivots, name)
        for obj in pivots.values():
            for track in obj.animation_data.nla_tracks:
                track.mute = False
        bpy.ops.export_scene.gltf(filepath=str(assets / f'{name}.glb'), export_format='GLB',
                                  export_animation_mode='NLA_TRACKS', export_frame_range=False,
                                  export_optimize_animation_keep_anim_object=True)
        for obj in pivots.values():
            for track in obj.animation_data.nla_tracks:
                track.mute = track.name != 'Idle'
        scene.frame_set(1)
        portrait(scene, assets / f'{name}.png')
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(sources / f'{name}.blend'))
        if not models_only:
            bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    main()
