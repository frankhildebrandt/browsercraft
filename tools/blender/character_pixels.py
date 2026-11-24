"""Build pixel-colored surfaces for rigid character meshes."""

import bpy


SIDES = {
    'front': ((0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)),
    'back': ((1, 1, 0), (0, 1, 0), (0, 1, 1), (1, 1, 1)),
    'right': ((1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)),
    'left': ((0, 1, 0), (0, 0, 0), (0, 0, 1), (0, 1, 1)),
    'top': ((0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)),
    'bottom': ((0, 1, 0), (1, 1, 0), (1, 0, 0), (0, 0, 0)),
}
LIGHT = {'front': 1, 'back': .94, 'right': .92, 'left': .92, 'top': 1.04, 'bottom': .78}


def tint(color, factor):
    return tuple(max(0, min(255, round(channel * factor))) for channel in color)


def rgb(code):
    return tuple(int(code[i:i + 2], 16) for i in (0, 2, 4))


class Pixels:
    def __init__(self, color, width, height):
        self.width = width
        self.height = height
        self.rows = [
            [tint(color, (1, .96, 1, 1.04, 1, .91, 1)[(x * 17 + y * 31 + x * y * 7) % 7])
             for x in range(width)]
            for y in range(height)
        ]

    def rect(self, x, y, width, height, color):
        for row in self.rows[y:y + height]:
            row[x:x + width] = [color] * width
        return self


def pixel_material():
    mat = bpy.data.materials.new('Gemeißelte Farbflächen')
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value = .92
    palette = mat.node_tree.nodes.new('ShaderNodeVertexColor')
    palette.layer_name = 'Palette'
    mat.node_tree.links.new(palette.outputs['Color'], shader.inputs['Base Color'])
    return mat


class PixelMesh:
    def __init__(self):
        self.vertices = []
        self.faces = []
        self.colors = []

    def box(self, center, size, color, art=None):
        """Build a flat-shaded cuboid with optional painted faces."""
        for side, corners in SIDES.items():
            pixels = (art or {}).get(side) or Pixels(color, 3, 3)
            origin, right, _, top = corners
            u_axis = tuple(b - a for a, b in zip(origin, right))
            v_axis = tuple(b - a for a, b in zip(origin, top))
            for row, colors in enumerate(pixels.rows):
                left = 0
                while left < pixels.width:
                    right = left + 1
                    while right < pixels.width and colors[right] == colors[left]:
                        right += 1
                    u0, u1 = left / pixels.width, right / pixels.width
                    v0, v1 = 1 - (row + 1) / pixels.height, 1 - row / pixels.height
                    index = len(self.vertices)
                    for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1)):
                        self.vertices.append(tuple(
                            center[i] + (origin[i] + u * u_axis[i] + v * v_axis[i] - .5) * size[i]
                            for i in range(3)
                        ))
                    self.faces.append((index, index + 1, index + 2, index + 3))
                    shade = (*[channel / 255 for channel in tint(colors[left], LIGHT[side])], 1)
                    self.colors.extend(shade * 4)
                    left = right

    def attach(self, pivot, material):
        mesh = bpy.data.meshes.new(pivot.name + '_Farbflächen')
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        colors = mesh.color_attributes.new(name='Palette', type='BYTE_COLOR', domain='CORNER')
        colors.data.foreach_set('color_srgb', self.colors)
        obj = bpy.data.objects.new(pivot.name + '_Form', mesh)
        bpy.context.collection.objects.link(obj)
        obj.parent = pivot
        mesh.materials.append(material)
        return obj
