"""Bake the clay bust onto a game mesh and render it in colour.

npm run blender -- tools/blender/hero_bust_bake.py

Writes the low-resolution bust and its maps (normal, ambient occlusion, cavities, colour zones and eye colour)
to .blender/bust/ and renders front, three-quarter and profile views to .blender/bust/farbe.png.
"""

from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).parent))
from hero_bust import head, render
import numpy as np

from sculpt_bake import bake, cavity, constant, emission, image, join, reduce, save, tint_colour, unwrap, vertex_tint

SIZE = 2048
# Triangle budget per sculpt part, with the voxel size of the coarse remesh it starts from.
BUDGET = {'Kopf': (.006, 8000), 'Haar': (.004, 3000), 'Gesichtshaar': (.003, 1500)}
# Default editor colours for the preview: skin, hair and the iris.
PREVIEW = {'skin': (0xc9, 0x8e, 0x66), 'hair': (0x49, 0x30, 0x39), 'iris': (0x86, 0x53, 0x33)}


def linear(rgb):
    return tuple((c / 255) ** 2.2 for c in rgb)


def eye_colour(nodes, links):
    """White of the eye, an iris facing forward, and a dark pupil."""
    geometry = nodes.new('ShaderNodeNewGeometry')
    split = nodes.new('ShaderNodeSeparateXYZ')
    links.new(geometry.outputs['Normal'], split.inputs[0])
    ramp = nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'CONSTANT'
    elements = ramp.color_ramp.elements
    # Positions are 1 + normal.y: 0 looks straight ahead. A large iris reads at game distance; the white stays muted.
    elements[0].position, elements[0].color = 0, (.02, .015, .012, 1)
    elements[1].position, elements[1].color = .035, (*linear(PREVIEW['iris']), 1)
    sclera = elements.new(.2)
    sclera.color = (.55, .53, .5, 1)
    facing = nodes.new('ShaderNodeMath')
    facing.operation = 'ADD'
    facing.inputs[1].default_value = 1
    links.new(split.outputs['Y'], facing.inputs[0])
    links.new(facing.outputs[0], ramp.inputs[0])
    return ramp.outputs[0]


def low_poly(parts):
    named = {obj.name.split('.')[0]: obj for obj in parts}
    lows = [reduce(named[name], f'{name} Spiel', voxel, faces) for name, (voxel, faces) in BUDGET.items()]
    for obj in parts:
        if obj.name.startswith('Auge'):
            lows.append(reduce(obj, f'{obj.name} Spiel', .004, 300))
    low = join(lows, 'Bueste Spiel')
    low.data.materials.clear()
    # The face is seen close up: it gets twice the texel density of the rest.
    unwrap(low, lambda c: c.z > .03 and c.y < -.04)
    return low


def zone(obj):
    name = obj.name.split('.')[0]
    if name == 'Kopf':
        return constant((1, 0, 0))
    if name.startswith('Auge'):
        return constant((0, 0, 1))
    return constant((0, 1, 0))


def blush(co):
    """Warm, slightly redder skin on the nose, ears, cheeks and lips; a cooler tone under the eyes and on the neck."""
    tint = np.ones_like(co)

    def zone(center, radius, colour):
        weight = np.exp(-np.sum((co - center) ** 2, axis=1) / radius ** 2)[:, None]
        nonlocal tint
        tint = tint * (1 - weight) + tint * np.asarray(colour) * weight

    zone((0, -.15, .12), .028, (1.12, .82, .78))
    zone((0, -.11, .062), .018, (1.08, .78, .78))
    for side in (1, -1):
        zone((side * .096, 0, .13), .032, (1.14, .8, .76))
        zone((side * .062, -.1, .125), .03, (1.08, .88, .84))
        zone((side * .036, -.1, .142), .014, (.92, .9, .98))
    neck = np.clip((.02 - co[:, 2]) / .12, 0, 1)[:, None]
    return tint * (1 - .12 * neck * np.array((1, 1.05, .9)))


def bake_all(parts, low, output):
    for obj in parts:
        if obj.name.startswith('Kopf'):
            vertex_tint(obj, blush)
    maps = {}
    for name, kind, setup in (('normal', 'NORMAL', None), ('ao', 'AO', None), ('kavitaet', 'EMIT', lambda o: cavity),
                              ('zonen', 'EMIT', zone), ('augen', 'EMIT', lambda o: eye_colour if o.name.startswith('Auge') else constant((0, 0, 0))),
                              ('toenung', 'EMIT', lambda o: tint_colour if o.name.startswith('Kopf') else constant((1, 1, 1)))):
        if setup:
            for obj in parts:
                emission(obj, setup(obj))
        picture = image(f'Büste {name}', SIZE)
        bake(parts, low, kind, picture, samples=64 if kind == 'AO' else 8)
        save(picture, output / f'bueste-{name}.png')
        maps[name] = picture
    return maps


def preview_material(maps):
    """Colour zones times occlusion and cavities, lit through the baked normal map."""
    material = bpy.data.materials.new('Büste Farbe')
    nodes, links = material.node_tree.nodes, material.node_tree.links
    bsdf = nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = .7
    texture = {name: nodes.new('ShaderNodeTexImage') for name in maps}
    for name, node in texture.items():
        node.image = maps[name]
    normal = nodes.new('ShaderNodeNormalMap')
    links.new(texture['normal'].outputs['Color'], normal.inputs['Color'])
    links.new(normal.outputs['Normal'], bsdf.inputs['Normal'])
    zones = nodes.new('ShaderNodeSeparateColor')
    links.new(texture['zonen'].outputs['Color'], zones.inputs[0])

    def scaled(weight, rgb):
        node = nodes.new('ShaderNodeVectorMath')
        node.operation = 'SCALE'
        node.inputs[0].default_value = linear(rgb)
        links.new(weight, node.inputs['Scale'])
        return node.outputs[0]

    def add(a, b):
        node = nodes.new('ShaderNodeVectorMath')
        links.new(a, node.inputs[0])
        links.new(b, node.inputs[1])
        return node.outputs[0]

    def multiply(a, b):
        node = nodes.new('ShaderNodeVectorMath')
        node.operation = 'MULTIPLY'
        links.new(a, node.inputs[0])
        links.new(b, node.inputs[1])
        return node.outputs[0]

    eyes = nodes.new('ShaderNodeVectorMath')
    eyes.operation = 'SCALE'
    links.new(texture['augen'].outputs['Color'], eyes.inputs[0])
    links.new(zones.outputs['Blue'], eyes.inputs['Scale'])
    skin = multiply(scaled(zones.outputs['Red'], PREVIEW['skin']), texture['toenung'].outputs['Color'])
    albedo = add(add(skin, scaled(zones.outputs['Green'], PREVIEW['hair'])), eyes.outputs[0])
    occlusion = nodes.new('ShaderNodeMapRange')
    occlusion.inputs[3].default_value, occlusion.inputs[4].default_value = .35, 1.05
    links.new(texture['ao'].outputs['Color'], occlusion.inputs[0])
    crease = nodes.new('ShaderNodeMapRange')
    crease.inputs[3].default_value, crease.inputs[4].default_value = .55, 1.45
    links.new(texture['kavitaet'].outputs['Color'], crease.inputs[0])
    shade = nodes.new('ShaderNodeMath')
    shade.operation = 'MULTIPLY'
    links.new(occlusion.outputs[0], shade.inputs[0])
    links.new(crease.outputs[0], shade.inputs[1])
    gray = nodes.new('ShaderNodeCombineXYZ')
    for axis in range(3):
        links.new(shade.outputs[0], gray.inputs[axis])
    links.new(multiply(albedo, gray.outputs[0]), bsdf.inputs['Base Color'])
    return material


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    output = Path.cwd() / '.blender' / 'bust'
    output.mkdir(parents=True, exist_ok=True)
    parts = head()
    low = low_poly(parts)
    maps = bake_all(parts, low, output)
    low.data.materials.clear()
    low.data.materials.append(preview_material(maps))
    for obj in parts:
        obj.hide_render = True
    print('DREIECKE', sum(len(p.vertices) - 2 for p in low.data.polygons))
    bpy.ops.wm.save_as_mainfile(filepath=str(output / 'bueste-spiel.blend'))
    render([low], output / 'farbe.png')


if __name__ == '__main__':
    main()
