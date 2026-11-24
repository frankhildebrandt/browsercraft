"""Build the leather shaft and foot of a pair of articulated walking boots."""

from math import cos, pi, sin

from mathutils import Vector

from wardrobe_meshes import Garment


LEATHER, SIDE, CREASE, PANEL, THREAD, WELT, SOLE = range(7)

# Joint-space dimensions in meters. The sole leaves room for the toes to flex.
LAST = [(.057, .189), (.005, .194), (-.049, .190), (-.084, .172),
        (-.105, .140), (-.110, .105), (-.098, .059), (-.085, .005),
        (-.079, -.053), (-.066, -.093), (-.044, -.111), (.028, -.116),
        (.064, -.104), (.082, -.082), (.089, -.038), (.100, .018),
        (.111, .069), (.111, .116), (.095, .159), (.081, .178)]
SHAFT = [(.059, .100), (-.061, .100), (-.083, .079), (-.096, .045),
         (-.099, .013), (-.093, -.038), (-.076, -.073), (-.044, -.091),
         (.031, -.094), (.060, -.085), (.084, -.064), (.101, -.032),
         (.105, .019), (.096, .059), (.080, .086)]


def row(outline, y, width=1, length=1, toe_rise=0, z_shift=0):
    return [(x * width, y + toe_rise * max(0, (z - .06) / .134) ** 2, z * length + z_shift)
            for x, z in outline]


def loft(garment, rows, swatches, caps):
    count = len(rows[0])
    faces = [tuple(range(count))]
    colors = [caps[0]]
    for index, swatch in enumerate(swatches):
        low, high = index * count, (index + 1) * count
        for i in range(count):
            next_i = (i + 1) % count
            faces.append((low + i, high + i, high + next_i, low + next_i))
            colors.append(swatch if isinstance(swatch, int) else swatch[i])
    faces.append(tuple(reversed(range(len(rows) * count - count, len(rows) * count))))
    garment.panel([point for section in rows for point in section], faces, [*colors, caps[1]])


def cord(garment, start, end, radius, swatch):
    direction = (Vector(end) - Vector(start)).normalized()
    reference = (0, 0, 1) if abs(direction.x) > .8 else (1, 0, 0)
    side = direction.cross(Vector(reference)).normalized()
    up = direction.cross(side)
    count = 6
    points = [Vector(point) + radius * (cos(i * 2 * pi / count) * side + sin(i * 2 * pi / count) * up)
              for point in (start, end) for i in range(count)]
    faces = [tuple(reversed(range(count))), tuple(range(count, count * 2))]
    for i in range(count):
        next_i = (i + 1) % count
        faces.append((i, next_i, count + next_i, count + i))
    garment.panel(points, faces, [swatch] * len(faces))


def walking_foot():
    garment = Garment()
    loft(garment, [
        row(LAST, -.436, .95, .98, .009),
        row(LAST, -.426, 1, 1, .009),
        row(LAST, -.412, 1, 1, .011),
        row(LAST, -.406, .99, .99, .010),
        row(LAST, -.400, .94, .965, .010),
    ], [SOLE, SOLE, WELT, SIDE], (SOLE, WELT))
    # The front rolls up over the toe while the rear rises around the heel.
    toe = row(LAST, -.372, .90, .92, .003)
    upper = [(x * (.94 - max(0, z) * .56), -.337 - max(0, z) * .12,
              z * (.91 - max(0, z) * .77) - .012) for x, z in LAST]
    ankle = [(x * .73, -.310 - max(0, z) * .12,
              z * (.39 if z > .05 else .79) - .022) for x, z in LAST]
    rise = [(x * .91, y + .015, z * .86) for x, y, z in ankle]
    sides = [SIDE if i in (3, 4, 5, 6, 7, 12, 13, 14, 15, 16, 17) else LEATHER for i in range(len(LAST))]
    welt = row(LAST, -.402, .946, .972, .010)
    lower = row(LAST, -.390, .963, .967, .005)
    loft(garment, [welt, lower, toe, upper, ankle, rise], [SIDE, sides, sides, SIDE, CREASE], (CREASE, PANEL))

    # Small exposed stitches connect the welt to the lower edge of the upper.
    for index in range(0, len(LAST), 2):
        a = Vector(lower[index])
        b = Vector(lower[(index + 1) % len(LAST)])
        start, end = a.lerp(b, .20), a.lerp(b, .63)
        for point in (start, end):
            point.x *= 1.02
            point.z *= 1.02
        cord(garment, start, end, .0019, THREAD)
    return garment


def walking_shaft():
    garment = Garment()
    loft(garment, [
        row(SHAFT, -.345, .78, .78, toe_rise=.08, z_shift=-.013),
        row(SHAFT, -.319, .90, .87, z_shift=-.011),
        row(SHAFT, -.286, .93, .93, z_shift=-.007),
        row(SHAFT, -.247, .98, .97),
        row(SHAFT, -.192),
        row(SHAFT, -.149, 1.028, 1.014),
        row(SHAFT, -.134, 1.07, 1.06),
        row(SHAFT, -.124, 1.02, 1.01),
        row(SHAFT, -.124, .90, .90),
        row(SHAFT, -.139, .891, .89),
    ], [SIDE, SIDE, SIDE, LEATHER, LEATHER, PANEL, WELT, PANEL, CREASE], (CREASE, CREASE))

    # A leather stay follows the outside of the shaft and carries the laces.
    stay = [(.107, -.156, -.044), (.108, -.153, .037), (.112, -.190, .041),
            (.109, -.224, .037), (.103, -.252, .031), (.097, -.268, -.031),
            (.102, -.245, -.048), (.109, -.206, -.052)]
    garment.panel(stay, [(1, 2, 7, 0), (2, 3, 6, 7), (3, 4, 5, 6)], [PANEL] * 3)
    eyelets = [((.111, -.165, -.030), (.112, -.169, .026)),
               ((.113, -.192, -.032), (.114, -.195, .025)),
               ((.111, -.218, -.032), (.113, -.222, .022)),
               ((.107, -.244, -.029), (.107, -.247, .019))]
    for outer, inner in eyelets:
        for x, y, z in (outer, inner):
            cord(garment, (x - .004, y, z), (x + .003, y, z), .0068, WELT)
    for (outer, inner), (next_outer, next_inner) in zip(eyelets, eyelets[1:]):
        cord(garment, outer, next_inner, .0029, THREAD)
        lead = tuple(value + (.005 if axis == 0 else 0) for axis, value in enumerate(inner))
        tail = tuple(value + (.005 if axis == 0 else 0) for axis, value in enumerate(next_outer))
        cord(garment, lead, tail, .0029, THREAD)

    # The flush panel holds the runtime insignia. The bevel sinks back into the leather.
    inset = [(-.033, -.254), (.032, -.254), (.049, -.237), (.049, -.184),
             (.032, -.167), (-.033, -.167), (-.049, -.184), (-.049, -.237)]
    front = [(x, y, .104) for x, y in inset]
    back = [(x * 1.09, -.210 + (y + .210) * 1.08, .095) for x, y in inset]
    faces = [(i, (i + 1) % 8, (i + 1) % 8 + 8, i + 8) for i in range(8)]
    garment.panel([*back, *front], [*faces, tuple(range(8, 16))], [CREASE] * 8 + [SIDE])
    return garment
