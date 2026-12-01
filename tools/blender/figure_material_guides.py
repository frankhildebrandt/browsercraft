"""Use the material seen by each guide camera to reject paint from occluding surfaces."""
import bpy
import numpy as np


def _label(name, number):
    material = bpy.data.materials.new(f'Projektionsmaske {name}')
    nodes = material.node_tree.nodes
    emission = nodes.new('ShaderNodeEmission')
    grey = number / 16
    emission.inputs['Color'].default_value = (grey, grey, grey, 1)
    material.node_tree.links.new(emission.outputs[0], nodes['Material Output'].inputs['Surface'])
    return material


def render_labels(objects, folder, spec, camera):
    """Render the foremost sculpt material through the same orthographic cameras as the paint guides."""
    scene = bpy.context.scene
    palette = {name: _label(name, index) for index, name in enumerate(spec.colours)}
    for obj in objects:
        obj.data.materials.clear()
        obj.data.materials.append(palette[spec.material(obj)])
    scene.view_settings.view_transform = 'Raw'
    scene.render.dither_intensity = 0
    scene.cycles.samples = 1
    scene.cycles.use_denoising = False
    for view, direction in spec.views.items():
        camera(scene, direction)
        scene.render.filepath = str(folder / f'{view}-material.png')
        bpy.ops.render.render(write_still=True)


def matching_material(guide, row, column, codes):
    """Reject mixed boundary pixels as well as a cuff, hand or tail in front of a different texel."""
    labels = np.rint(guide[..., 0] * 16).astype(np.int16)
    labels[guide[..., 3] < .99] = -1
    interior = np.ones(labels.shape, dtype=bool)
    interior[1:] &= labels[1:] == labels[:-1]
    interior[:-1] &= labels[:-1] == labels[1:]
    interior[:, 1:] &= labels[:, 1:] == labels[:, :-1]
    interior[:, :-1] &= labels[:, :-1] == labels[:, 1:]
    return interior[row, column] & (labels[row, column] == codes)
