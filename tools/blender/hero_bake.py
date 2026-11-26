"""Bake the painted look of a heroic figure into two textures with Cycles.

`shade` holds lighting and painted detail as a multiplier (stored at half value so it can brighten);
`regions` says which editor color tints each texel: R skin, G hair, B tunic, A trousers. Texels whose
weights sum below one keep the shade as their own color, which is how eyes and leather stay fixed.
At runtime: albedo = (R·skin + G·hair + B·tunic + A·trousers + (1 − ΣRGBA)) · 2 · shade.
"""

import bpy
import numpy as np

from hero_paint import face_paint

SIZE = 1024
SKIN = (.72, .44, .3)
LEATHER = (.3, .17, .1)


def linear(rgb):
    return tuple(c ** 2.2 for c in rgb)


class Nodes:
    """Small helper to wire shader nodes with less ceremony."""

    def __init__(self, material):
        self.tree = material.node_tree
        self.tree.nodes.clear()

    def new(self, kind, **inputs):
        node = self.tree.nodes.new(kind)
        for key, value in inputs.items():
            if key.startswith('_'):
                setattr(node, key[1:], value)
            else:
                node.inputs[key if not key.isdigit() else int(key)].default_value = value
        return node

    def link(self, output, node, socket):
        self.tree.links.new(output, node.inputs[socket])
        return node

    def math(self, operation, a, b=None, clamp=False):
        node = self.new('ShaderNodeMath', _operation=operation, _use_clamp=clamp)
        for index, value in enumerate([a, b]):
            if value is None:
                continue
            if isinstance(value, (int, float)):
                node.inputs[index].default_value = value
            else:
                self.link(value, node, index)
        return node.outputs[0]

    def vmath(self, operation, a, b):
        node = self.new('ShaderNodeVectorMath', _operation=operation)
        for index, value in enumerate([a, b]):
            if isinstance(value, tuple):
                node.inputs[index].default_value = value
            else:
                self.link(value, node, index)
        return node.outputs[0]

    def remap(self, value, low, high, out_low, out_high):
        node = self.new('ShaderNodeMapRange', **{'1': low, '2': high, '3': out_low, '4': out_high})
        self.link(value, node, 0)
        return node.outputs[0]

    def mix(self, factor, a, b):
        node = self.new('ShaderNodeMix', _data_type='RGBA')
        # The color variant of the mix node uses the factor at 0 and the color sockets at 6 and 7.
        for socket, value in ((0, factor), (6, a), (7, b)):
            if isinstance(value, (tuple, float, int)):
                node.inputs[socket].default_value = value if not isinstance(value, tuple) else (*value, 1)
            else:
                self.link(value, node, socket)
        return node.outputs[2]


def image(name, pixels=None):
    picture = bpy.data.images.new(name, SIZE, SIZE, alpha=True, float_buffer=True)
    picture.colorspace_settings.name = 'Non-Color'
    if pixels is not None:
        picture.pixels = np.flipud(pixels).astype(np.float32).ravel()
    return picture


def lighting(n):
    """Shared painted lighting: occlusion, crevices, edge highlights, a top light and a darker lower body."""
    # Only the figure itself may occlude; the other figure is baked in the same scene.
    ao = n.new('ShaderNodeAmbientOcclusion', _samples=24, _only_local=True, Distance=.12)
    occlusion = n.remap(ao.outputs['AO'], 0, 1, .38, 1.04)
    geometry = n.new('ShaderNodeNewGeometry')
    edge = n.remap(geometry.outputs['Pointiness'], .5, .56, 0, .22)
    crevice = n.remap(geometry.outputs['Pointiness'], .5, .44, 0, .25)
    coords = n.new('ShaderNodeTexCoord')
    split = n.new('ShaderNodeSeparateXYZ')
    n.link(coords.outputs['Object'], split, 0)
    height = n.remap(split.outputs['Z'], 0, 1.7, .72, 1.08)
    normal = n.new('ShaderNodeSeparateXYZ')
    n.link(geometry.outputs['Normal'], normal, 0)
    top = n.remap(normal.outputs['Z'], -1, 1, .84, 1.12)
    value = n.math('MULTIPLY', occlusion, height)
    value = n.math('MULTIPLY', value, top)
    value = n.math('ADD', value, edge)
    value = n.math('SUBTRACT', value, crevice)
    return value, split, normal, coords


def output(n, color):
    emission = n.new('ShaderNodeEmission')
    n.link(color, emission, 'Color')
    out = n.new('ShaderNodeOutputMaterial')
    n.link(emission.outputs[0], out, 'Surface')


def target(n, picture):
    node = n.new('ShaderNodeTexImage', _image=picture)
    n.tree.nodes.active = node


def face_images(presentation):
    canvas = face_paint(presentation, size=512)
    paint = np.dstack([canvas.rgb, canvas.alpha])
    masks = np.dstack([canvas.hair, canvas.keep, np.zeros_like(canvas.hair), np.ones_like(canvas.hair)])
    images = []
    for name, pixels in (('Gesicht', paint), ('Gesichtsmasken', masks)):
        picture = bpy.data.images.new(f'{name} {presentation}', 512, 512, alpha=True, float_buffer=True)
        picture.colorspace_settings.name = 'Non-Color'
        picture.pixels = np.flipud(pixels).astype(np.float32).ravel()
        images.append(picture)
    return images


def face_layer(n, split, normal, head):
    """Sample the painted face in a front projection, limited to the front of the head."""
    paint, masks, width, base, height = head
    u = n.math('MULTIPLY_ADD', split.outputs['X'], 1 / width)
    u.node.inputs[2].default_value = .5
    v = n.math('MULTIPLY_ADD', split.outputs['Z'], 1 / height)
    v.node.inputs[2].default_value = -base / height
    uv = n.new('ShaderNodeCombineXYZ')
    n.link(u, uv, 0)
    n.link(v, uv, 1)
    samples = []
    for picture in (paint, masks):
        node = n.new('ShaderNodeTexImage', _image=picture, _extension='CLIP', _interpolation='Cubic')
        n.link(uv.outputs[0], node, 'Vector')
        samples.append(node)
    facing = n.remap(normal.outputs['Y'], -.15, -.5, 0, 1)
    coverage = n.math('MULTIPLY', samples[0].outputs['Alpha'], facing)
    split_masks = n.new('ShaderNodeSeparateColor')
    n.link(samples[1].outputs['Color'], split_masks, 0)
    hair = n.math('MULTIPLY', split_masks.outputs['Red'], facing)
    keep = n.math('MULTIPLY', split_masks.outputs['Green'], facing)
    return samples[0].outputs['Color'], coverage, hair, keep


def skin_material(material, presentation, head, light, passes):
    n = Nodes(material)
    value, split, normal, _ = light(n)
    color, coverage, hair, keep = face_layer(n, split, normal, head)
    # Paint as a multiplier on the skin: the stroke color relative to the default skin, in linear light.
    gamma = n.new('ShaderNodeGamma', Gamma=2.2)
    n.link(color, gamma, 'Color')
    ratio = n.vmath('DIVIDE', gamma.outputs[0], linear(SKIN))
    painted = n.mix(coverage, (1, 1, 1), ratio)
    light_color = painterly(n, value)
    shaded = n.vmath('MULTIPLY', painted, light_color)
    tinted = n.mix(hair, shaded, n.vmath('MULTIPLY', light_color, (.42, .42, .42)))
    # Painted eyes keep most of their own brightness instead of sinking into the socket's occlusion.
    own = n.vmath('MULTIPLY', gamma.outputs[0], n.mix(.35, (1, 1, 1), light_color))
    final = n.mix(keep, tinted, own)
    passes['shade'](n, final)
    skin = n.math('SUBTRACT', n.math('SUBTRACT', 1, keep), hair, clamp=True)
    rgb = n.new('ShaderNodeCombineColor')
    n.link(skin, rgb, 'Red')
    n.link(hair, rgb, 'Green')
    passes['regions'](n, rgb.outputs[0], 0)


def hair_material(material, head, light, passes):
    n = Nodes(material)
    value, split, normal, coords = light(n)
    _, _, width, base, height = head
    # Strands run down the head: stripes vary quickly around it and slowly with height.
    around = n.new('ShaderNodeTexGradient', _gradient_type='RADIAL')
    n.link(coords.outputs['Object'], around, 'Vector')
    vector = n.new('ShaderNodeCombineXYZ')
    n.link(n.math('MULTIPLY', around.outputs['Fac'], 70), vector, 0)
    n.link(n.math('MULTIPLY', split.outputs['Z'], 9), vector, 1)
    noise = n.new('ShaderNodeTexNoise', Scale=1.0, Detail=3.0, Roughness=.55)
    n.link(vector.outputs[0], noise, 'Vector')
    strands = n.remap(noise.outputs['Fac'], .3, .7, .62, 1.22)
    band = n.remap(n.math('ABSOLUTE', n.math('SUBTRACT', split.outputs['Z'], base + height * .84)), 0, height * .12, 1.3, 1)
    value = n.math('MULTIPLY', n.math('MULTIPLY', value, strands), band)
    passes['shade'](n, painterly(n, value))
    passes['regions'](n, (0, 1, 0), 0)


def band(n, z, low, high, soft=.006):
    """1 inside the height band [low, high] with soft edges, else 0."""
    rise = n.remap(z, low - soft, low + soft, 0, 1)
    fall = n.remap(z, high + soft, high - soft, 0, 1)
    return n.math('MULTIPLY', rise, fall)


def sewn_details(n, region, split, normal, arm_x):
    """Painted trims: darker hems on the tunic, a light rolled cuff on the boots, a brass buckle on the belt.

    Returns a brightness factor and, for the buckle, a coverage of its own fixed color.
    """
    z = split.outputs['Z']
    if region == 'primary':
        side = n.remap(n.math('ABSOLUTE', split.outputs['X']), arm_x - .09, arm_x - .06, 0, 1)
        hems = n.math('MAXIMUM', band(n, z, .7, .79), n.math('MULTIPLY', band(n, z, 1.1, 1.17), side))
        hems = n.math('MAXIMUM', hems, band(n, z, 1.355, 1.42))
        return n.remap(hems, 0, 1, 1, .6), None
    if region == 'leather':
        cuff = band(n, z, .33, .4)
        front = n.remap(normal.outputs['Y'], -.3, -.7, 0, 1)
        middle = n.remap(n.math('ABSOLUTE', split.outputs['X']), .032, .024, 0, 1)
        buckle = n.math('MULTIPLY', n.math('MULTIPLY', band(n, z, .925, .97, .003), middle), front)
        return n.remap(cuff, 0, 1, 1, 1.25), buckle
    return None, None


def painterly(n, value):
    """Cool, slightly violet shadows and warm lights, as in hand-painted game textures."""
    color = n.new('ShaderNodeCombineColor')
    for channel, (shadow, light) in zip(('Red', 'Green', 'Blue'), ((.86, 1.05), (.88, 1.0), (1.05, .9))):
        tint = n.remap(value, .4, 1.1, shadow, light)
        n.link(n.math('MULTIPLY', value, tint), color, channel)
    return color.outputs[0]


def cloth_material(material, region, light, passes, arm_x, own=None):
    n = Nodes(material)
    value, split, normal, coords = light(n)
    noise = n.new('ShaderNodeTexNoise', Scale=7.0, Detail=2.0)
    n.link(coords.outputs['Object'], noise, 'Vector')
    folds = n.remap(noise.outputs['Fac'], .35, .65, .86, 1.1)
    value = n.math('MULTIPLY', value, folds)
    trim, buckle = sewn_details(n, region, split, normal, arm_x)
    if trim:
        value = n.math('MULTIPLY', value, trim)
    color = painterly(n, value)
    if own:
        color = n.vmath('MULTIPLY', color, linear(own))
    if buckle:
        color = n.mix(buckle, color, n.vmath('MULTIPLY', color, (2.4, 1.7, .55)))
    passes['shade'](n, color)
    passes['regions'](n, {'primary': (0, 0, 1), 'secondary': (0, 0, 0), 'leather': (0, 0, 0)}[region],
                      1 if region == 'secondary' else 0)


def bake(figure, presentation, head, materials, arm_x):
    """Bake `figure` (one joined, UV-unwrapped mesh) and return shade and region pixel arrays."""
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 32
    scene.render.bake.margin = 8
    results = {}
    for pass_name in ('shade', 'regions', 'trousers'):
        picture = image(f'{pass_name} {presentation}')

        def shade(n, color, picture=picture):
            if pass_name == 'shade':
                output(n, half(n, color))
            target(n, picture)

        def regions(n, color, trousers, picture=picture):
            if pass_name == 'regions':
                output(n, color if not isinstance(color, tuple) else constant(n, color))
            elif pass_name == 'trousers':
                output(n, constant(n, (trousers, trousers, trousers)))
            target(n, picture)

        passes = {'shade': shade, 'regions': regions}
        skin_material(materials['skin'], presentation, head, lighting, passes)
        hair_material(materials['hair'], head, lighting, passes)
        cloth_material(materials['primary'], 'primary', lighting, passes, arm_x)
        cloth_material(materials['secondary'], 'secondary', lighting, passes, arm_x)
        cloth_material(materials['leather'], 'leather', lighting, passes, arm_x, LEATHER)
        bpy.ops.object.select_all(action='DESELECT')
        figure.select_set(True)
        bpy.context.view_layer.objects.active = figure
        bpy.ops.object.bake(type='EMIT')
        results[pass_name] = np.flipud(np.array(picture.pixels[:], np.float32).reshape(SIZE, SIZE, 4))
    shade_pixels = results['shade'].copy()
    shade_pixels[..., 3] = 1
    region_pixels = results['regions'].copy()
    region_pixels[..., 3] = results['trousers'][..., 0]
    return np.clip(shade_pixels, 0, 1), np.clip(region_pixels, 0, 1)


def half(n, color):
    node = n.new('ShaderNodeVectorMath', _operation='SCALE', Scale=.5)
    n.link(color, node, 0)
    return node.outputs[0]


def constant(n, rgb):
    node = n.new('ShaderNodeRGB')
    node.outputs[0].default_value = (*rgb, 1)
    return node.outputs[0]
