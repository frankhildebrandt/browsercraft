"""Explode a separate garment during baking so nearby hands never emboss its cloth."""
from contextlib import contextmanager

from sculpt_bake import position

GROUP = 'Getrennte Backlage'
OFFSET = 3.0


def mark_bake_layer(obj, parts):
    if obj.name.split('.')[0] in parts:
        group = obj.vertex_groups.new(name=GROUP)
        group.add(list(range(len(obj.data.vertices))), 1, 'REPLACE')


@contextmanager
def separate_bake_layer(high, low, parts):
    """Translate both sides of the selected-to-active bake, keeping the final game mesh exact."""
    layer = low.vertex_groups.get(GROUP)
    if layer is None:
        yield set()
        return
    sources = {obj: obj.location.copy() for obj in high if obj.name.split('.')[0] in parts}
    vertices = [(v, v.co.copy()) for v in low.data.vertices if any(g.group == layer.index for g in v.groups)]
    try:
        for obj in sources:
            obj.location.x += OFFSET
        for vertex, _ in vertices:
            vertex.co.x += OFFSET
        yield sources.keys()
    finally:
        for obj, original in sources.items():
            obj.location = original
        for vertex, original in vertices:
            vertex.co = original
        low.vertex_groups.remove(layer)


def unshifted_position(nodes, links):
    """Restore rest-pose coordinates for projecting the orthographic paintings onto separated cloth."""
    subtract = nodes.new('ShaderNodeVectorMath')
    subtract.operation = 'SUBTRACT'
    links.new(position(nodes, links), subtract.inputs[0])
    subtract.inputs[1].default_value = (OFFSET, 0, 0)
    return subtract.outputs[0]
