"""Project the painted-over views of the aurochs-folk man back onto his texture.

npm run blender -- tools/blender/auerochse_paint.py [folder with paintings]

Reads the baked maps (.blender/auerochse/karten.npz) and the guides' cameras and silhouettes
(.blender/auerochse/vorlagen/), both from auerochse_export.py, and the paintings over those guides in
tools/blender/textures/auerochse/uebermalt/. Every texel takes the colour of the views that see it, weighted by
how squarely each view faces it; texels no view sees get their material's base colour under painted light.
Writes public/characters/auerochse-0-schatten.png (colour at half value, the layout hero-figure.ts expects) and
auerochse-0-bereiche.png (no tintable regions yet).
"""

import json
from pathlib import Path
import sys

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from auerochse_guides import COLOURS
from hero_paint_layer import bilinear, soft_light
from sculpt_bake import write

PAINTINGS = Path(__file__).parent / 'textures' / 'auerochse' / 'uebermalt'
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


def view_colour(position, normal, name, camera, data, guides, paintings):
    """Colour and weight of every texel from one painting."""
    width, height = data['width'], data['height']
    x, y, depth = project(position, camera, width, height, data['span'])
    seen, row, column = visible(x, y, depth, width, height)
    inside = erode(image(guides / f'{name}.png')[..., 3] > .5, 3)[row, column]
    facing = np.clip(-(normal @ np.array(camera['forward'])), 0, 1) ** 4
    painting = linear(image(paintings / f'{name}.png')[..., :3])
    colour = bilinear(painting, x / width, y / height)
    return colour, facing * seen * inside


def fallback(maps):
    """Each material's base colour under the painted light from occlusion and cavities."""
    codes = np.clip(np.rint(maps['zonen'][..., 0] * 16).astype(int), 0, len(COLOURS) - 1)
    base = np.array(list(COLOURS.values()))[codes]
    return base * soft_light(maps['ao'][..., 0], maps['kavitaet'][..., 0])[..., None]


def paint(maps, guides, paintings):
    """Blend all paintings into one texture; returns colour in linear light (H×W×3)."""
    position, normal = maps['position'][..., :3], maps['richtung'][..., :3] * 2 - 1
    data = json.loads((guides / 'ansichten.json').read_text())
    total = fallback(maps) * FALLBACK
    weight = np.full(position.shape[:2], FALLBACK, np.float32)
    for name, camera in data['views'].items():
        colour, seen = view_colour(position, normal, name, camera, data, guides, paintings)
        total += colour * seen[..., None]
        weight += seen
    return total / weight[..., None]


def main():
    study = Path.cwd() / '.blender' / 'auerochse'
    output = Path.cwd() / 'public' / 'characters'
    maps = dict(np.load(study / 'karten.npz'))
    arguments = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    paintings = Path(arguments[0]).resolve() if arguments else PAINTINGS
    colour = paint(maps, study / 'vorlagen', paintings)
    ones = np.ones(colour.shape[:2])
    write(np.dstack([np.clip(colour / 2, 0, 1), ones]), output / 'auerochse-0-schatten.png')
    write(np.dstack([0 * ones, 0 * ones, 0 * ones, ones]), output / 'auerochse-0-bereiche.png')


if __name__ == '__main__':
    main()
