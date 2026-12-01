"""Bake the sculpted Wegmensch head with every hairstyle and beard for the game.

npm run blender -- tools/blender/hero_head_export.py

Writes to public/characters/:
- wegmensch-0-kopf.glb: head, neck, brows and eyes in head space (origin at the chin, +Y up, +Z forward).
- wegmensch-0-haar-{1..8}.glb and wegmensch-0-bart-{2..5}.glb: individual choices in the same head space.
- wegmensch-0-kopf-{normal,schatten}.webp: tangent normals and linear shade (painted light times own colour / 2).
- wegmensch-0-kopf-bereiche.png: lossless weights (R skin, G hair, B iris, A 1 − stubble / 2).
- wegmensch-0-frisuren-{normal,schatten}.webp: shared atlases for the eight hairstyles and four beards.
"""

from math import radians
from pathlib import Path
import sys

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from figure_textures import pack
from hero_bust import sculpt_head
from hero_bust_bake import blush, eye_colour, zone
from hero_bust_hair import SKULL_CENTER, brows
from hero_hairstyles import BEARDS, HAIRSTYLES, beard, hairstyle
from hero_paint_layer import painterly, soft_light
from sculpt_bake import (bake_maps, cavity, constant, join, only, pixels, reduce, tint_colour, unwrap, vertex_tint,
                         write)
from sculpt_clumps import Surface
from sculpt_forms import fuse

SIZE = 2048
HEAD_TRIANGLES = 3850


def light(maps):
    return soft_light(maps['ao'][..., 0], maps['kavitaet'][..., 0])


def stubble(co):
    """Where stubble grows: jaw, chin and upper lip, fading toward the cheeks and the neck."""
    x, y, z = co[:, 0], co[:, 1], co[:, 2]
    jaw = np.clip((.105 - z) / .04, 0, 1) * np.clip((z + .01) / .03, 0, 1) * (y < .02)
    lip = np.exp(-((z - .09) / .012) ** 2) * np.exp(-(x / .035) ** 2) * (y < -.08)
    cheeks = np.exp(-((np.abs(x) - .06) / .03) ** 2) * np.clip((.13 - z) / .03, 0, 1) * (y < 0) * .6
    amount = np.clip(np.maximum(np.maximum(jaw, lip), cheeks), 0, 1)
    return np.repeat(amount[:, None], 3, axis=1)


def head_parts():
    head, eyes = sculpt_head(bust=False)
    surface = Surface(head, SKULL_CENTER)
    brow = fuse(brows(surface), 'Brauen', voxel=.0008, smooth=1)
    styles = [hairstyle(head, surface, style) for style in HAIRSTYLES]
    beards = [beard(surface, kind) for kind in BEARDS]
    return head, eyes, brow, styles, beards


def head_maps(head, eyes, brow, output, study):
    vertex_tint(head, blush)
    low_parts = [reduce(head, 'Kopf Spiel', .005, HEAD_TRIANGLES), reduce(brow, 'Brauen Spiel', .003, 400)]
    low_parts += [reduce(eye, f'{eye.name} Spiel', .004, 220) for eye in eyes]
    low = join(low_parts, 'Kopf')
    low.data.materials.clear()
    unwrap(low, lambda c: c.z > .03 and c.y < -.04, unique_uvs=True)
    high = [head, brow, *eyes]
    setups = {
        'normal': ('NORMAL', None), 'ao': ('AO', None), 'kavitaet': ('EMIT', lambda o: cavity),
        'zonen': ('EMIT', zone),
        'augen': ('EMIT', lambda o: eye_colour if o.name.startswith('Auge') else constant((0, 0, 0))),
        'toenung': ('EMIT', lambda o: tint_colour if o.name.startswith('Kopf') else constant((1, 1, 1))),
    }
    maps = {name: pixels(picture) for name, picture in bake_maps(high, low, setups, SIZE).items()}
    vertex_tint(head, stubble)
    stubble_map = pixels(bake_maps(high, low, {'stoppeln': ('EMIT', lambda o: tint_colour if o.name.startswith('Kopf')
                                                                         else constant((0, 0, 0)))}, SIZE)['stoppeln'])
    zones, eye = maps['zonen'], maps['augen']
    skin, hair, eyes_zone = zones[..., 0], zones[..., 1], zones[..., 2]
    # The iris is the only saturated colour on the eye; white and pupil are grey.
    iris = np.clip((eye[..., 0] - eye[..., 1]) / .12, 0, 1)
    own = eye[..., :3]
    lit = light(maps)
    colour = (skin[..., None] * maps['toenung'][..., :3] + hair[..., None]
              + (eyes_zone * iris)[..., None] + (eyes_zone * (1 - iris))[..., None] * own)
    shade = np.dstack([np.clip(painterly(lit) * colour / 2, 0, 1), np.ones(skin.shape)])
    regions = np.dstack([skin, hair, eyes_zone * iris, 1 - stubble_map[..., 0] * skin / 2])
    pack(shade, output / 'wegmensch-0-kopf-schatten.webp', study, 1024, 84)
    mask = regions.reshape(SIZE // 2, 2, SIZE // 2, 2, 4).mean(axis=(1, 3))
    write(mask, output / 'wegmensch-0-kopf-bereiche.png', compression=100)
    pack(maps['normal'], output / 'wegmensch-0-kopf-normal.webp', study, 1024, 86)
    return low


def hair_maps(meshes, output, study):
    """Bake every hairstyle and beard into one shared atlas, one mesh at a time."""
    lows = [reduce(obj, obj.name, .004 if obj.name.startswith('Haar') else .003,
                   2100 if obj.name.startswith('Haar') else 1100) for obj in meshes]
    for low, high in zip(lows, meshes):
        high.name = f'{low.name} hoch'
        low.name = low.name.replace('.001', '')
    bpy.ops.object.select_all(action='DESELECT')
    for low in lows:
        low.select_set(True)
        low.data.materials.clear()
    bpy.context.view_layer.objects.active = lows[0]
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=radians(66), island_margin=.004)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(margin=.005)
    bpy.ops.object.mode_set(mode='OBJECT')
    setups = {'haar-normal': ('NORMAL', None), 'haar-ao': ('AO', None), 'haar-kavitaet': ('EMIT', lambda o: cavity)}
    for index, (low, high) in enumerate(zip(lows, meshes)):
        bake_maps([high], low, setups, SIZE, clear=index == 0)
    maps = {name: pixels(bpy.data.images[name]) for name in setups}
    lit = light({'ao': maps['haar-ao'], 'kavitaet': maps['haar-kavitaet']})
    shade = np.dstack([np.clip(painterly(lit) / 2, 0, 1), np.ones(lit.shape)])
    pack(shade, output / 'wegmensch-0-frisuren-schatten.webp', study, 1024, 84)
    pack(maps['haar-normal'], output / 'wegmensch-0-frisuren-normal.webp', study, 1024, 86)
    return lows


def seat_neck(low):
    """Round the hidden bottom edge into the body neck through the open tunic collar."""
    for vertex in low.data.vertices:
        co = vertex.co
        if co.z >= -.002:
            continue
        depth = min(1.0, (-.002 - co.z) / .026)
        blend = depth * depth * (3 - 2 * depth)
        co.x *= 1 - .11 * blend
        co.y = .016 + (co.y - .016) * (1 - (.18 if co.y > .016 else .11) * blend)
    low.data.update()


def export(obj, path):
    only([obj])
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    obj.data.materials.clear()
    bpy.ops.export_scene.gltf(filepath=str(path), use_selection=True, export_format='GLB', export_image_format='NONE',
                              export_tangents=False, export_animations=False, export_yup=True, export_materials='NONE')


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    output = Path.cwd() / 'public' / 'characters'
    study = Path.cwd() / '.blender' / 'kopf'
    study.mkdir(parents=True, exist_ok=True)
    head, eyes, brow, styles, beards = head_parts()
    low = head_maps(head, eyes, brow, output, study)
    hair = hair_maps([*styles, *beards], output, study)
    seat_neck(low)
    bpy.ops.wm.save_as_mainfile(filepath=str(study / 'kopf.blend'))
    export(low, output / 'wegmensch-0-kopf.glb')
    for obj in hair:
        part = obj.name.lower().replace('_', '-')
        export(obj, output / f'wegmensch-0-{part}.glb')
    print('DREIECKE Kopf', sum(len(p.vertices) - 2 for p in low.data.polygons),
          'Frisuren', {obj.name: sum(len(p.vertices) - 2 for p in obj.data.polygons) for obj in hair})


if __name__ == '__main__':
    main()
