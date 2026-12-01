"""Mount the actual separate head, haircut and beard on the study and four painting guides."""
from pathlib import Path

import bpy

from hero_body_study import head


def face_tints(material, mask):
    """Apply the game head's separate skin, brow and hazel iris colours; keep the sclera and pupil."""
    nodes, links = material.node_tree.nodes, material.node_tree.links
    image = nodes.new('ShaderNodeTexImage')
    image.image = bpy.data.images.load(str(mask), check_existing=True)
    image.image.colorspace_settings.name = 'Non-Color'
    components = nodes.new('ShaderNodeSeparateColor')
    links.new(image.outputs['Color'], components.inputs['Color'])
    tint = None
    for channel, colour in zip(components.outputs, [(0.584, .271, .133), (.162, .051, .038), (.238, .087, .033)]):
        blend = nodes.new('ShaderNodeVectorMath')
        blend.operation = 'MULTIPLY_ADD'
        links.new(channel, blend.inputs[0])
        blend.inputs[1].default_value = tuple(2 * (value - 1) for value in colour)
        if tint is None:
            blend.inputs[2].default_value = (2, 2, 2)
        else:
            links.new(tint, blend.inputs[2])
        tint = blend.outputs[0]
    return tint


def mounted_head(presentation=0, parts=('Kopf', 'Haar_2', 'Bart_4'), *, colour_regions=False):
    objects = head(parts, presentation)
    for obj in objects:
        face = obj.name.startswith('Kopf')
        mat = bpy.data.materials.new('Vorlage Gesicht' if face else 'Vorlage Kopfhaar')
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        bsdf = nodes['Principled BSDF']
        bsdf.inputs['Roughness'].default_value = .82
        tint = (.48, .25, .143, 1) if face else (.11, .049, .030, 1)
        prefix = 'kopf' if face else 'frisuren'
        folder = Path.cwd() / 'public' / 'characters'
        shade = folder / f'wegmensch-{presentation}-{prefix}-schatten.webp'
        texture = nodes.new('ShaderNodeTexImage')
        texture.image = bpy.data.images.load(str(shade), check_existing=True)
        texture.image.colorspace_settings.name = 'Non-Color'
        multiply = nodes.new('ShaderNodeMixRGB')
        multiply.blend_type = 'MULTIPLY'
        multiply.inputs[0].default_value = 1
        multiply.inputs[2].default_value = tuple(v * 2 for v in tint[:3]) + (1,)
        if colour_regions and face:
            links.new(face_tints(mat, folder / f'wegmensch-{presentation}-kopf-bereiche.png'), multiply.inputs[2])
        links.new(texture.outputs['Color'], multiply.inputs[1])
        links.new(multiply.outputs[0], bsdf.inputs['Base Color'])
        obj.data.materials.clear()
        obj.data.materials.append(mat)
    return objects
