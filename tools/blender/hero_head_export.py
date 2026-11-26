"""Bake the sculpted Wegmensch head with every hairstyle and beard for the game.

npm run blender -- tools/blender/hero_head_export.py [--preview]

Writes to public/characters/:
- wegmensch-0-kopf.glb: `Kopf` (head, neck, brows and eyes) and the meshes `Haar_1` … `Haar_8` and
  `Bart_2` … `Bart_5`, all in head space (origin at the chin, +Y up, +Z forward in the file).
- wegmensch-0-kopf-{normal,schatten,bereiche}.png: the head's tangent normal map, its shade (painted light
  times own colour, stored at half value) and its colour regions (R skin, G hair, B iris, A 1 − stubble / 2).
- wegmensch-0-frisuren-{normal,schatten}.png: one atlas for all hairstyles and beards.
With --preview it also renders each hairstyle with a beard to .blender/kopf/frisuren.png.
"""

from math import radians
from pathlib import Path
import sys

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from hero_bust import EYE, sculpt_head
from hero_bust_bake import blush, eye_colour, zone
from hero_bust_hair import SKULL_CENTER, brows
from hero_hairstyles import BEARDS, HAIRSTYLES, beard, hairstyle
from sculpt_bake import bake, cavity, constant, emission, image, join, pixels, reduce, save, tint_colour, unwrap, vertex_tint
from sculpt_clumps import Surface
from sculpt_forms import fuse

SIZE = 2048
HEAD_TRIANGLES = 5000


def light(maps):
    """Painted light from occlusion and cavities: creases dark, ridges light."""
    occlusion = .35 + .7 * maps['ao'][..., 0]
    crease = .55 + .9 * maps['kavitaet'][..., 0]
    return occlusion * crease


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


def only(visible):
    """Render only `visible`, so ambient occlusion is not darkened by hairstyles worn one at a time."""
    for obj in bpy.context.scene.objects:
        if obj.type == 'MESH':
            obj.hide_render = obj not in visible


def bake_maps(high, low, setups, size, clear=True):
    """Bake each named map from `high` onto `low`; `setups` maps a name to (kind, emission builder or None)."""
    only([*high, low])
    bpy.context.scene.render.bake.use_clear = clear
    maps = {}
    for name, (kind, setup) in setups.items():
        if setup:
            for obj in high:
                emission(obj, setup(obj))
        picture = bpy.data.images.get(name) or image(name, size)
        bake(high, low, kind, picture, samples=48 if kind == 'AO' else 8)
        maps[name] = picture
    return maps


def head_maps(head, eyes, brow, output):
    vertex_tint(head, blush)
    low_parts = [reduce(head, 'Kopf Spiel', .005, HEAD_TRIANGLES), reduce(brow, 'Brauen Spiel', .003, 700)]
    low_parts += [reduce(eye, f'{eye.name} Spiel', .004, 300) for eye in eyes]
    low = join(low_parts, 'Kopf')
    low.data.materials.clear()
    unwrap(low, lambda c: c.z > .03 and c.y < -.04)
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
    lit = light(maps)[..., None]
    colour = (skin[..., None] * maps['toenung'][..., :3] + hair[..., None]
              + (eyes_zone * iris)[..., None] + (eyes_zone * (1 - iris))[..., None] * own)
    shade = np.dstack([np.clip(lit * colour / 2, 0, 1), np.ones(skin.shape)])
    regions = np.dstack([skin, hair, eyes_zone * iris, 1 - stubble_map[..., 0] * skin / 2])
    write(shade, output / 'wegmensch-0-kopf-schatten.png')
    write(regions, output / 'wegmensch-0-kopf-bereiche.png')
    write(maps['normal'], output / 'wegmensch-0-kopf-normal.png')
    return low


def hair_maps(meshes, output):
    """Bake every hairstyle and beard into one shared atlas, one mesh at a time."""
    lows = [reduce(obj, obj.name, .004 if obj.name.startswith('Haar') else .003,
                   2600 if obj.name.startswith('Haar') else 1200) for obj in meshes]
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
    write(np.dstack([np.repeat(np.clip(lit / 2, 0, 1)[..., None], 3, axis=2), np.ones(lit.shape)]),
          output / 'wegmensch-0-frisuren-schatten.png')
    write(maps['haar-normal'], output / 'wegmensch-0-frisuren-normal.png')
    return lows


def write(array, path):
    size = array.shape[0]
    picture = bpy.data.images.new(path.stem, size, size, alpha=True)
    picture.colorspace_settings.name = 'Non-Color'
    picture.pixels = np.flipud(array).astype(np.float32).ravel()
    save(picture, path)


def export(objects, path):
    only(objects)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
        obj.data.materials.clear()
    bpy.ops.export_scene.gltf(filepath=str(path), use_selection=True, export_format='GLB', export_image_format='NONE',
                              export_tangents=True, export_animations=False, export_yup=True, export_materials='NONE')


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    output = Path.cwd() / 'public' / 'characters'
    head, eyes, brow, styles, beards = head_parts()
    low = head_maps(head, eyes, brow, output)
    hair = hair_maps([*styles, *beards], output)
    study = Path.cwd() / '.blender' / 'kopf'
    study.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(study / 'kopf.blend'))
    export([low, *hair], output / 'wegmensch-0-kopf.glb')
    print('DREIECKE Kopf', sum(len(p.vertices) - 2 for p in low.data.polygons),
          'Frisuren', {obj.name: sum(len(p.vertices) - 2 for p in obj.data.polygons) for obj in hair})


if __name__ == '__main__':
    main()
