"""Model, animate and export original explorers for Würfelwild."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).parent))
from character_pixels import PixelMesh, Pixels, pixel_material, rgb, tint


CHARACTERS = {
    'runa': ('b77f5c', '318476', '6bc5a9', 'db8551', '372b36'),
    'taro': ('c99064', 'bd7b3e', 'f2b665', '4d8582', '38282b'),
    'mira': ('dfa784', '788f54', 'b8c676', '9c577f', '754635'),
}
TWO_PI = 2 * math.pi


def joint(name, parent=None, location=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = location
    return obj


def face(skin, hair, name):
    light = rgb('f4e8d1')
    eye = rgb({'runa': '343843', 'taro': '47302e', 'mira': '36514b'}[name])
    art = Pixels(skin, 12, 12)
    art.rect(0, 10, 12, 2, tint(skin, .92))
    for x in (2, 7):
        art.rect(x, 4, 3, 1, hair).rect(x, 5, 3, 2, light)
    art.rect(3, 5, 2, 2, eye).rect(7, 5, 2, 2, eye)
    art.rect(1, 7, 2, 1, tint(skin, 1.12)).rect(9, 7, 2, 1, tint(skin, 1.12))
    art.rect(5, 7, 2, 1, tint(skin, 1.16)).rect(5, 9, 2, 1, tint(skin, .62))
    if name == 'mira':
        art.rect(0, 2, 2, 2, hair).rect(2, 2, 1, 1, hair)
    if name == 'taro':
        art.rect(4, 8, 1, 1, tint(skin, .8)).rect(7, 8, 1, 1, tint(skin, .8))
    return art


def clothing(jacket, trim, accent, leather):
    art = Pixels(jacket, 12, 12)
    art.rect(0, 0, 12, 1, trim).rect(0, 10, 12, 2, tint(jacket, .81))
    art.rect(5, 3, 1, 7, tint(jacket, .73)).rect(6, 3, 1, 7, tint(jacket, 1.15))
    for x in (2, 9):
        art.rect(x, 0, 1, 10, leather).rect(x, 1, 1, 1, rgb('bf925c'))
    art.rect(4, 0, 4, 2, accent).rect(5, 2, 3, 1, accent)
    art.rect(7, 5, 2, 3, tint(jacket, .82)).rect(7, 5, 2, 1, trim)
    return art


def head_mesh(name, skin, hair, trim, accent):
    head = PixelMesh()
    head.box((0, 0, .165), (.375, .36, .375), skin, {'front': face(skin, hair, name)})
    head.box((0, .144, .21), (.384, .085, .30), hair)
    head.box((0, 0, -.025), (.398, .372, .092), accent,
             {'front': Pixels(accent, 12, 3).rect(0, 2, 12, 1, tint(accent, .75)).rect(8, 0, 3, 1, tint(accent, 1.26))})
    if name == 'runa':
        band = Pixels(accent, 12, 3).rect(0, 1, 12, 1, tint(accent, .78))
        for x in range(1, 12, 3):
            band.rect(x, 0, 1, 1, tint(accent, 1.19))
        head.box((0, 0, .299), (.412, .39, .081), accent, {'front': band})
        head.box((0, .016, .363), (.356, .335, .082), tint(accent, 1.11))
        head.box((-.04, .038, .413), (.226, .223, .030), tint(accent, 1.18))
    elif name == 'taro':
        head.box((0, -.02, .312), (.483, .439, .049), accent)
        head.box((0, .004, .369), (.335, .326, .091), tint(accent, .73))
        head.box((0, .018, .41), (.29, .297, .058), accent,
                 {'front': Pixels(accent, 8, 2).rect(2, 1, 4, 1, trim)})
    else:
        head.box((0, .026, .335), (.388, .348, .083), hair)
        head.box((0, -.169, .271), (.398, .057, .049), accent)
        head.box((.108, .195, .152), (.113, .13, .26), hair)
        head.box((.127, .205, .015), (.088, .097, .067), accent)
    return head


def explorer(name, palette):
    skin, jacket, trim, accent, hair = map(rgb, palette)
    leather, pants, sole = map(rgb, ('624537', '415460', '35313a'))
    material = pixel_material()

    body = joint('Koerper')
    torso = PixelMesh()
    torso.box((0, 0, 1.092), (.47, .31, .51), jacket, {'front': clothing(jacket, trim, accent, leather)})
    torso.box((0, 0, .884), (.482, .328, .066), leather)
    torso.box((0, -.174, .884), (.073, .029, .049), rgb('d5a465'))
    torso.box((0, .211, 1.119), (.36, .171, .347), leather, {
        'back': Pixels(leather, 10, 10).rect(1, 5, 8, 4, tint(leather, 1.2)).rect(3, 2, 4, 2, accent),
    })
    torso.box((0, .222, 1.264), (.389, .179, .080), trim)
    torso.attach(body, material)

    head = joint('Kopf', body, (0, 0, 1.422))
    head_mesh(name, skin, hair, trim, accent).attach(head, material)
    pivots = {'body': body, 'head': head}
    for side, label in [(-1, 'left'), (1, 'right')]:
        arm = joint(f'Arm_{label}', body, (side * .329, 0, 1.29))
        hand = joint(f'Unterarm_{label}', arm, (0, 0, -.23))
        badge = Pixels(jacket, 6, 7).rect(0, 0, 6, 1, trim).rect(0, 6, 6, 1, tint(jacket, .72))
        if side < 0:
            badge.rect(2, 2, 2, 3, accent).rect(1, 3, 4, 1, accent)
        upper = PixelMesh()
        upper.box((0, 0, -.095), (.182, .221, .258), jacket,
                  {('left' if side < 0 else 'right'): badge})
        upper.attach(arm, material)
        lower = PixelMesh()
        lower.box((0, 0, -.05), (.175, .203, .122), tint(jacket, .89))
        lower.box((0, -.005, -.109), (.179, .204, .048), trim)
        lower.box((0, -.008, -.178), (.154, .176, .13), skin)
        lower.attach(hand, material)

        leg = joint(f'Bein_{label}', body, (side * .124, 0, .83))
        foot = joint(f'Stiefel_{label}', leg, (0, 0, -.395))
        thigh = PixelMesh()
        seam = Pixels(pants, 6, 10).rect(0, 0, 1, 10, tint(pants, .72))
        thigh.box((0, 0, -.178), (.225, .247, .402), pants, {'front': seam})
        thigh.attach(leg, material)

        boot = PixelMesh()
        boot.box((0, 0, -.15), (.217, .238, .309), leather)
        toe = Pixels(leather, 7, 4).rect(2, 0, 3, 1, tint(leather, 1.31))
        boot.box((0, -.05, -.329), (.234, .328, .153), tint(leather, .84), {'top': toe})
        boot.box((0, -.05, -.411), (.237, .331, .047), sole)
        boot.attach(foot, material)
        pivots.update({f'arm_{label}': arm, f'hand_{label}': hand, f'leg_{label}': leg, f'foot_{label}': foot})
    return pivots


def pose(pivots, clip, phase):
    wave = math.sin(phase * TWO_PI)
    lift = math.sin(phase * math.pi)
    body = pivots['body']
    body.location.z = .011 * wave
    body.rotation_euler.x = .03 if clip == 'Idle' else 0
    pivots['head'].rotation_euler.z = .12 * wave if clip == 'Idle' else 0
    for side, label in [(-1, 'left'), (1, 'right')]:
        arm, hand, leg, foot = (pivots[f'{part}_{label}'] for part in ('arm', 'hand', 'leg', 'foot'))
        arm.rotation_euler = (0, side * -.085, 0)
        hand.rotation_euler.x = -.18
        leg.rotation_euler.x = foot.rotation_euler.x = 0
        if clip in ('Walk', 'Run'):
            power = .55 if clip == 'Walk' else .86
            body.location.z = .04 * abs(wave)
            body.rotation_euler.x = -.115 if clip == 'Run' else -.05
            leg.rotation_euler.x = side * power * wave
            foot.rotation_euler.x = max(0, -side * wave) * power * .82
            arm.rotation_euler.x = -side * wave * power
            hand.rotation_euler.x = -.33 if clip == 'Walk' else -.77
        elif clip == 'Jump':
            leg.rotation_euler.x = (-.58 + side * .18) * lift
            foot.rotation_euler.x = .76 * lift
            arm.rotation_euler.x = -.98 * lift
        elif clip == 'Work':
            if side == 1:
                arm.rotation_euler.x = -1.59 * lift
                hand.rotation_euler.x = -.52 - .42 * lift
            body.rotation_euler.x = -.14 * lift
        elif clip == 'Swim':
            arm.rotation_euler.x = -.94 + .67 * wave * side
            arm.rotation_euler.y = side * (-.75 - .21 * wave)
            leg.rotation_euler.x = .26 * side * wave
        elif clip == 'Fly':
            arm.rotation_euler.y = side * (-.45 + .085 * wave)
            leg.rotation_euler.x = -.11
        elif clip == 'Row':
            body.location.z = -.405 + .016 * wave
            body.rotation_euler.x = -.10 + .085 * wave
            leg.rotation_euler.x = -1.32
            foot.rotation_euler.x = 1.03
            arm.rotation_euler.x = -.89 + .32 * wave
            arm.rotation_euler.y = side * (-.44 - .08 * wave)
            hand.rotation_euler.x = -.47 - .22 * wave


def animations(scene, pivots):
    scene.render.fps = 24
    for name, duration in [('Idle', 48), ('Walk', 18), ('Run', 13), ('Jump', 19),
                           ('Work', 9), ('Swim', 24), ('Fly', 30), ('Row', 22)]:
        for frame in range(duration + 1):
            pose(pivots, name, frame / duration)
            for obj in pivots.values():
                obj.keyframe_insert(data_path='rotation_euler', frame=frame + 1)
                if obj is pivots['body']:
                    obj.keyframe_insert(data_path='location', frame=frame + 1)
        for obj in pivots.values():
            data = obj.animation_data
            action = data.action
            action.name = f'{name} · {obj.name}'
            track = data.nla_tracks.new()
            track.name = name
            track.strips.new(name, 1, action)
            track.mute = True
            data.action = None
    pose(pivots, 'Idle', 0)
    scene.frame_set(1)


def portrait(scene, output):
    scene.world = bpy.data.worlds.new('Studiolicht')
    scene.world.color = (.46, .46, .46)
    bpy.ops.object.camera_add(location=(2.05, -5.7, 2.11))
    scene.camera = bpy.context.object
    scene.camera.rotation_euler = (Vector((0, 0, .95)) - scene.camera.location).to_track_quat('-Z', 'Y').to_euler()
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = 2.16
    for location, energy in [((-3, -4, 5), 530), ((2, 1, 3), 310)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        light = bpy.context.object
        light.rotation_euler = (Vector((0, 0, 1)) - light.location).to_track_quat('-Z', 'Y').to_euler()
        light.data.energy = energy
        light.data.size = 3
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 12
    scene.cycles.use_denoising = True
    scene.render.resolution_x = scene.render.resolution_y = 112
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
        animations(scene, pivots)
        for obj in pivots.values():
            for track in obj.animation_data.nla_tracks:
                track.mute = False
        bpy.ops.export_scene.gltf(filepath=str(assets / f'{name}.glb'), export_format='GLB',
                                  export_animation_mode='NLA_TRACKS', export_frame_range=False)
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
