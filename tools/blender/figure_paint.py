import json
from pathlib import Path

import bpy
import numpy as np


from hero_paint_layer import bilinear, soft_light
from figure_cloth_paint import fill_wrapped_cloth
from figure_material_guides import matching_material
from sculpt_bake import write
from figure_textures import pack, regions


# How far behind the nearest surface a texel may lie and still count as seen, in metres.
DEPTH_TOLERANCE = .012
# Weight of the fallback colour; views that see a texel only at a grazing angle fade into it.
FALLBACK = .02


def image(path):
    """A PNG as a float array (rows top to bottom), RGBA."""
    picture = bpy.data.images.load(str(path))
    picture.colorspace_settings.name = 'Non-Color'
    width, height = picture.size
    return np.flipud(np.array(picture.pixels[:], np.float32).reshape(height, width, 4))


def linear(srgb):
    return np.where(srgb <= .04045, srgb / 12.92, ((srgb + .055) / 1.055) ** 2.4)


def erode(mask, steps):
    """Shrink a boolean mask by `steps` pixels, so silhouette edges of a painting are not sampled."""
    for _ in range(steps):
        inner = mask.copy()
        inner[1:] &= mask[:-1]
        inner[:-1] &= mask[1:]
        inner[:, 1:] &= mask[:, :-1]
        inner[:, :-1] &= mask[:, 1:]
        mask = inner
    return mask


def project(position, camera, width, height, span):
    """Pixel coordinates (x right, y down) and depth of every texel in one orthographic view."""
    pixel = span / max(width, height)
    relative = position - np.array(camera['origin'])
    x = width / 2 + relative @ np.array(camera['right']) / pixel
    y = height / 2 - relative @ np.array(camera['up']) / pixel
    return x, y, relative @ np.array(camera['forward'])


def visible(x, y, depth, width, height):
    """Texels in front: no more than DEPTH_TOLERANCE behind the nearest texel that falls on the same pixel."""
    column = np.clip(x.astype(int), 0, width - 1)
    row = np.clip(y.astype(int), 0, height - 1)
    nearest = np.full((height, width), np.inf, np.float32)
    np.minimum.at(nearest, (row, column), depth)
    return (depth <= nearest[row, column] + DEPTH_TOLERANCE), row, column


def view_colour(position, normal, name, camera, data, guides, paintings, projection_weight=None, codes=None):
    """Colour and weight of every texel from one painting."""
    width, height = data['width'], data['height']
    x, y, depth = project(position, camera, width, height, data['span'])
    seen, row, column = visible(x, y, depth, width, height)
    inside = erode(image(guides / f'{name}.png')[..., 3] > .5, 3)[row, column]
    if codes is not None:
        seen &= matching_material(image(guides / f'{name}-material.png'), row, column, codes)
    facing = np.clip(-(normal @ np.array(camera['forward'])), 0, 1) ** 4
    if projection_weight:
        facing = projection_weight(name, position, facing)
    painting = linear(image(paintings / f'{name}.png')[..., :3])
    colour = bilinear(painting, x / width, y / height)
    return colour, facing * seen * inside


def fallback(maps, colours):
    """Each material's base colour under the painted light from occlusion and cavities."""
    codes = np.clip(np.rint(maps['zonen'][..., 0] * 16).astype(int), 0, len(colours) - 1)
    base = np.array(list(colours.values()))[codes]
    return base * soft_light(maps['ao'][..., 0], maps['kavitaet'][..., 0])[..., None]


def paint(maps, guides, paintings, colours, projection_weight=None, material_guides=False, wrapped_cloth=()):
    """Blend all paintings into one texture; returns colour in linear light (H×W×3)."""
    position, normal = maps['position'][..., :3], maps['richtung'][..., :3] * 2 - 1
    data = json.loads((guides / 'ansichten.json').read_text())
    total = fallback(maps, colours) * FALLBACK
    codes = np.rint(maps['zonen'][..., 0] * 16).astype(np.int16) if material_guides or wrapped_cloth else None
    weight = np.full(position.shape[:2], FALLBACK, np.float32)
    for name, camera in data['views'].items():
        colour, seen = view_colour(position, normal, name, camera, data, guides, paintings, projection_weight,
                                   codes if material_guides else None)
        total += colour * seen[..., None]
        weight += seen
    result = total / weight[..., None]
    for name in wrapped_cloth:
        fill_wrapped_cloth(result, weight - FALLBACK, position, codes == list(colours).index(name))
    return result


def main(spec):
    study = Path.cwd() / '.blender' / spec.key
    output = Path.cwd() / 'public' / 'characters'
    maps = dict(np.load(study / 'karten.npz'))
    paintings = spec.paintings
    colour = paint(maps, study / 'vorlagen', paintings, spec.colours, spec.projection_weight,
                   spec.material_guides, spec.wrapped_cloth)
    ones = np.ones(colour.shape[:2])
    shade = np.dstack([np.clip(colour / 2, 0, 1), ones])
    if spec.regions:
        rgb = np.clip(colour, 0, 1)
        shade[..., :3] = np.where(rgb <= .0031308, rgb * 12.92, 1.055 * rgb ** (1 / 2.4) - .055)
        pack(shade, output / f'{spec.file}-schatten.webp', study, 1536, 86)
        pack(maps['normal'], output / f'{spec.file}-normal.webp', study, 1024, 90)
    else:
        write(shade, output / f'{spec.file}-schatten.png')
    mask = regions(maps, spec)
    if spec.regions:
        h, w = mask.shape[:2]
        mask = mask.reshape(h // 2, 2, w // 2, 2, 4).mean(axis=(1, 3))
    write(mask, output / f'{spec.file}-bereiche.png', compression=spec.mask_compression)
