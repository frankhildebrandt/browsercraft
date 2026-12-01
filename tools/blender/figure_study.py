from pathlib import Path

import bpy

from hero_body_study import render
from hero_bust import clay


def close_up(output):
    """Head and chest from the front and in profile, after `render` has set up the views."""
    scene = bpy.context.scene
    camera = scene.camera
    camera.data.ortho_scale = 1.3
    scene.render.resolution_x, scene.render.resolution_y = 1300, 900
    for name, view in (('nah-vorne', 'Ansicht 0'), ('nah-seite', 'Ansicht 2')):
        camera.location.x, camera.location.z = scene.objects[view].location.x, 1.35
        scene.render.filepath = str(output / f'{name}.png')
        bpy.ops.render.render(write_still=True)


def main(spec):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    output = Path.cwd() / '.blender' / spec.key
    output.mkdir(parents=True, exist_ok=True)
    high, hands = spec.sculpt()
    parts = [*high, *hands, *spec.mounted_parts()]
    clay(parts)
    bpy.ops.wm.save_as_mainfile(filepath=str(output / 'lehm.blend'))
    render(parts, output / 'lehm.png', spacing=1.15, height=.95)
    close_up(output)
