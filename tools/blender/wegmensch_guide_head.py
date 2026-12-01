"""Mount the actual separate head, haircut and beard on the study and four painting guides."""
from pathlib import Path

import bpy

from hero_body_study import head


def mounted_head():
    objects = head(('Kopf', 'Haar_2', 'Bart_4'))
    for obj in objects:
        face = obj.name.startswith('Kopf')
        mat = bpy.data.materials.new('Vorlage Gesicht' if face else 'Vorlage Kopfhaar')
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        bsdf = nodes['Principled BSDF']
        bsdf.inputs['Roughness'].default_value = .82
        tint = (.48, .25, .143, 1) if face else (.11, .049, .030, 1)
        prefix = 'kopf' if face else 'frisuren'
        folder = Path.cwd() / 'public' / 'characters'
        shade = folder / f'wegmensch-0-{prefix}-schatten.webp'
        texture = nodes.new('ShaderNodeTexImage')
        texture.image = bpy.data.images.load(str(shade), check_existing=True)
        texture.image.colorspace_settings.name = 'Non-Color'
        multiply = nodes.new('ShaderNodeMixRGB')
        multiply.blend_type = 'MULTIPLY'
        multiply.inputs[0].default_value = 1
        multiply.inputs[2].default_value = tuple(v * 2 for v in tint[:3]) + (1,)
        links.new(texture.outputs['Color'], multiply.inputs[1])
        links.new(multiply.outputs[0], bsdf.inputs['Base Color'])
        obj.data.materials.clear()
        obj.data.materials.append(mat)
    return objects
