"""Model fitted cloth and segmented pauldrons for the customizable game rig."""

from math import cos, radians, sin

import bpy


class Garment:
    """Collect connected panels with a small, reusable palette."""

    def __init__(self):
        self.points = []
        self.faces = []
        self.swatches = []

    def panel(self, points, faces, swatches):
        offset = len(self.points)
        self.points.extend(points)
        self.faces.extend(tuple(offset + index for index in face) for face in faces)
        self.swatches.extend(swatches)

    def ring(self, profile, swatches):
        # Broad front and side planes, with narrow transitions where the cloth turns.
        contour = [(.40, .5), (-.40, .5), (-.5, .27), (-.5, -.24),
                   (-.36, -.5), (.36, -.5), (.5, -.24), (.5, .27)]
        count = len(contour)
        points = [(x * width + shift, y, z * depth + lean)
                  for y, width, depth, shift, lean in profile for x, z in contour]
        faces = [tuple(range(count))]
        colors = [0]
        for row, swatch in enumerate(swatches):
            lower = row * count
            upper = lower + count
            for index in range(count):
                next_index = (index + 1) % count
                faces.append((lower + index, upper + index, upper + next_index, lower + next_index))
                colors.append(swatch[index] if isinstance(swatch, tuple) else swatch)
        last = len(points) - count
        faces.append(tuple(reversed(range(last, last + count))))
        self.panel(points, faces, [*colors, 1])

    def object(self, name, materials):
        # The runtime is Y-up and faces +Z. Blender is Z-up and faces -Y.
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([(x, -z, y) for x, y, z in self.points], [], self.faces)
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        for material in materials:
            mesh.materials.append(material)
        for face, swatch in zip(mesh.polygons, self.swatches, strict=True):
            face.material_index = swatch
        return obj


def tunic():
    garment = Garment()
    garment.ring([
        (-.5, .74, .78, 0, -.012), (-.445, .80, .84, 0, .010),
        (-.265, .81, .88, -.012, 0), (-.05, .91, .96, -.01, 0),
        (.23, 1.01, 1.01, 0, .014), (.385, .99, .88, .012, -.01),
        (.475, .85, .73, .012, -.018), (.51, .33, .60, 0, -.025),
    ], [0, (2, 1, 3, 0, 1, 3, 0, 1), (1, 2, 3, 1, 1, 3, 1, 2),
        (1, 1, 3, 2, 1, 3, 2, 1), (2, 1, 3, 1, 1, 2, 1, 2), 2, 0])
    # Folded placket and diagonal fold at the waist.
    garment.panel([
        (-.026, .25, .519), (.013, .25, .519), (.057, .47, .363),
        (.025, .505, .276), (-.073, .492, .309), (-.022, .445, .411),
    ], [(0, 1, 2, 5), (2, 3, 4, 5)], [0, 0])
    garment.panel([
        (-.367, -.305, .396), (-.156, -.383, .430), (.115, -.398, .434), (-.14, -.352, .435),
    ], [(1, 2, 3), (0, 1, 3)], [0, 0])
    return garment


def sleeve():
    garment = Garment()
    garment.ring([
        (-.5, .88, .91, -.01, -.02), (-.415, .98, 1, -.01, -.02),
        (-.245, .97, 1.01, -.01, -.02), (.17, 1.03, 1.04, 0, 0), (.5, .85, .99, 0, 0),
    ], [0, 2, (1, 2, 3, 1, 1, 3, 2, 1), 1])
    return garment


def trousers():
    garment = Garment()
    garment.ring([
        (-.5, .79, .84, .008, .02), (-.42, .88, .97, -.01, .005),
        (-.285, .92, .96, .009, .025), (-.08, .95, .99, .005, .015),
        (.19, 1.01, 1.01, 0, -.01), (.5, 1, .98, 0, -.02),
    ], [0, (2, 1, 3, 0, 1, 3, 0, 2), (1, 2, 3, 1, 2, 3, 1, 1), 1, 1])
    return garment


def hips():
    garment = Garment()
    garment.ring([
        (-.5, .97, .93, 0, 0), (-.32, 1.01, .99, 0, 0),
        (.17, .98, 1.02, 0, 0), (.5, .85, .91, 0, 0),
    ], [0, 1, (1, 2, 3, 1, 1, 3, 2, 1)])
    return garment


def scale(garment, angle, y, radius, width, height, swatch):
    outline = [(-.50, .24), (-.35, .50), (.35, .50), (.50, .24),
               (.35, -.24), (.05, -.50), (-.26, -.38)]
    outward = (cos(angle), sin(angle))
    tangent = (sin(angle), -cos(angle))
    edge = [(outward[0] * (radius - sy * .16) + tangent[0] * tx * width,
             y + sy * height, outward[1] * (radius - sy * .16) + tangent[1] * tx * width * 1.27)
            for tx, sy in outline]
    ridge = [(outward[0] * (radius + .105), y + height * .195, outward[1] * (radius + .105)),
             (outward[0] * (radius + .075), y - height * .19, outward[1] * (radius + .075))]
    back = [(x - outward[0] * .071, height, z - outward[1] * .071) for x, height, z in edge]
    base = len(outline)
    faces = [tuple(reversed(range(base)))]
    colors = [0]
    for index in range(base):
        next_index = (index + 1) % base
        faces.append((index, next_index, base + next_index, base + index))
        colors.append(0 if index > 2 else swatch)
    faces.extend([(7, 8, 14, 13), (8, 9, 14), (9, 10, 14), (10, 11, 15, 14),
                  (11, 12, 15), (12, 13, 15), (13, 14, 15)])
    garment.panel([*back, *edge, *ridge], [tuple(reversed(face)) for face in faces],
                  [*colors, 3, swatch, 2, swatch, 1, 1, 3])


def pauldron():
    garment = Garment()
    garment.ring([
        (-.59, .81, .87, .025, 0), (-.30, .89, .94, .04, 0),
        (.07, .98, .98, .045, 0), (.40, 1.04, .99, .055, 0),
        (.62, .94, .90, .06, 0), (.72, .59, .65, .055, 0),
    ], [0, 0, 0, 1, 1])
    for y, radius, width, height, angles in [
        (-.34, .58, .53, .61, [-91, -48, 0, 48, 91]),
        (-.01, .66, .57, .65, [-106, -70, -23, 23, 70, 106]),
        (.36, .67, .57, .62, [-91, -48, 0, 48, 91]),
    ]:
        for index, angle in enumerate(angles):
            scale(garment, radians(angle), y, radius, width, height, 2 if index % 3 == 0 else 1)
    return garment
