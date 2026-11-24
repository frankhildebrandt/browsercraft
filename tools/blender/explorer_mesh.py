"""Combine the cloth, leather and fasteners of an explorer joint into one draw surface."""

from math import hypot

from character_pixels import PixelMesh
from footwear_meshes import cord
from wardrobe_meshes import Garment


class ExplorerMesh(PixelMesh):
    def __init__(self, rise=0):
        super().__init__()
        self.rise = rise

    def add(self, shape, colors, origin=(0, 0, 0), scale=(1, 1, 1), *, blend=False, tones=None):
        x, y, z = origin
        width, height, depth = scale
        points = [(x + px * width, y + py * height - self.rise, z + pz * depth)
                  for px, py, pz in shape.points]
        offset = len(self.vertices)
        self.vertices.extend((px, -pz, py) for px, py, pz in points)
        reverse = width * height * depth < 0
        palette = [tuple(channel / 255 for channel in color) + (1,) for color in colors]
        blends = None
        if blend:
            incident = [[] for _ in points]
            for face, slot in zip(shape.faces, shape.swatches, strict=True):
                for index in face:
                    incident[index].append(palette[slot])
            blends = [tuple(sum(channels) / len(shades) for channels in zip(*shades, strict=True))
                      for shades in incident]
            if tones is not None:
                gains = [(round(tone * 128) / 128) ** (1 / 2.2) for tone in tones]
                blends = [(*[min(1, channel * gain) for channel in color[:3]], 1)
                          for color, gain in zip(blends, gains, strict=True)]
        for face, color in zip(shape.faces, shape.swatches, strict=True):
            order = face[::-1] if reverse else face
            self.faces.append(tuple(offset + index for index in order))
            if blends is None:
                self.colors.extend(palette[color] * len(face))
            else:
                for index in order:
                    self.colors.extend(blends[index])
        return points

    def soft_box(self, position, size, color, edge=.17):
        shape = Garment()
        shape.ring([(-.5, 1 - edge, 1 - edge, 0, 0), (-.5 + edge, 1, 1, 0, 0),
                    (.5 - edge, 1, 1, 0, 0), (.5, 1 - edge, 1 - edge, 0, 0)], [0, 0, 0])
        self.add(shape, [color, color], position, size)

    def strip(self, path, width, depth, color, side=1):
        """Lay a strap or binding over a series of fitted points in XY space."""
        shape = Garment()
        edges = []
        for index, (x, y, z) in enumerate(path):
            before, after = path[max(0, index - 1)], path[min(len(path) - 1, index + 1)]
            dx, dy = after[0] - before[0], after[1] - before[1]
            length = hypot(dx, dy)
            nx, ny = -dy / length * width / 2, dx / length * width / 2
            edges.extend([(x - nx, y - ny, z), (x + nx, y + ny, z),
                          (x + nx, y + ny, z + side * depth), (x - nx, y - ny, z + side * depth)])
        faces = [(0, 1, 2, 3)]
        for index in range(len(path) - 1):
            a = index * 4
            for seam in range(4):
                edge = (seam + 1) % 4
                faces.append((a + seam, a + 4 + seam, a + 4 + edge, a + edge))
        end = len(edges) - 4
        faces.append((end + 3, end + 2, end + 1, end))
        if side > 0:
            faces = [tuple(reversed(face)) for face in faces]
        shape.panel(edges, faces, [0] * len(faces))
        self.add(shape, [color])

    def cord(self, start, end, radius, color):
        shape = Garment()
        cord(shape, start, end, radius, 0)
        self.add(shape, [color])
