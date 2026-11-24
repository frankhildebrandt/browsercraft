"""Model grouped locks, three-strand plaits and a wrapped knot in rig head space."""

from math import cos, pi, sin

from mathutils import Vector

from footwear_meshes import loft as loft_rings
from portrait_meshes import CONTOUR, loft
from wardrobe_meshes import Garment

SHADE, BASE, LIGHT, MID, TIE, TIE_LIGHT = range(6)


def sample(controls, t):
    """Interpolate rounded guide curves with width and thickness at each control."""
    index = min(int(t * (len(controls) - 1)), len(controls) - 2)
    u = t * (len(controls) - 1) - index
    a, b, c, d = (controls[min(max(i, 0), len(controls) - 1)] for i in range(index - 1, index + 3))
    return tuple(.5 * ((2 * v) + (-w + x) * u + (2 * w - 5 * v + 4 * x - y) * u ** 2
                       + (-w + 3 * v - 3 * x + y) * u ** 3) for w, v, x, y in zip(a, b, c, d))


def swept_lock(mesh, path, material=BASE, sides=7):
    """Sweep a solid oval around a curved guide, with its seam on the hidden side."""
    rows = []
    for index, (*point, width, depth) in enumerate(path):
        previous = Vector(path[max(0, index - 1)][:3])
        following = Vector(path[min(index + 1, len(path) - 1)][:3])
        tangent = (following - previous).normalized()
        reference = Vector((1, 0, 0)) if abs(tangent.x) < .92 else Vector((0, 1, 0))
        side = (reference - tangent * reference.dot(tangent)).normalized()
        up = tangent.cross(side)
        rows.append([Vector(point) + width * cos(2 * pi * i / sides) * side
                     + depth * sin(2 * pi * i / sides) * up for i in range(sides)])
    faces = [tuple(reversed(range(sides)))]
    colors = [material]
    for row in range(len(rows) - 1):
        for i in range(sides):
            a = row * sides + i
            b = row * sides + (i + 1) % sides
            faces.append((a, b, b + sides, a + sides))
            if material == TIE:
                colors.append(TIE_LIGHT if row == 1 or i == 2 else TIE)
            else:
                colors.append(LIGHT if i == 2 and row < len(rows) - 2 else MID if i >= 5 else material)
    faces.append(tuple(range((len(rows) - 1) * sides, len(rows) * sides)))
    mesh.panel([point for row in rows for point in row], faces, [*colors, material])


def lock(mesh, controls, steps=9, material=BASE, sides=7):
    swept_lock(mesh, [sample(controls, i / steps) for i in range(steps + 1)], material, sides)


def scalp(style):
    short = style == 'crest'
    sections = [
        (.833, .978, .983), (.880, 1.047, 1.040), (.939, 1.055, 1.022),
        (.984, .918, .881), (1.026, .647, .657), (1.045, .293, .331),
    ]
    rows = []
    for row, (y, width, depth) in enumerate(sections):
        ring = []
        for i, (x, z) in enumerate(CONTOUR):
            sideburn = max(0, .405 - z) * (.28 if short else .49)
            part = max(0., 1 - abs(x - .035) * 7) * max(0, z) * (.062 if short else .164)
            groove = .026 * sin(i * 1.31 + row * .42) * (1 - row / 7)
            nape = max(0, -z - .16) * .125 * (1 - row * .05)
            ring.append((x * (width + groove), y - (sideburn - part) * (1 - row / 5) ** 2,
                         z * (depth + groove) - .020 - nape))
        rows.append(ring)
    return loft(rows, lambda row, x, z: SHADE if z < -.31 and row == 0 else
                LIGHT if (x > .2 and row >= 2) or (z >= .39 and x > 0) else MID if x < -.28 else BASE)


def crest():
    mesh = Garment()
    # Each lock leaves the scalp at a different height and bends back to a pointed tip.
    for x, y, z, rise, reach, radius in [
        (.030, .939, .344, .403, .211, .119), (-.046, .976, .193, .374, .233, .116),
        (.021, 1.000, .046, .310, .245, .126), (-.039, .976, -.091, .272, .221, .115),
        (.042, .924, -.235, .235, .198, .106), (-.023, .865, -.344, .212, .200, .077),
    ]:
        lock(mesh, [(x, y, z, radius * .51, .060),
                    (x, y + rise * .34, z - reach * .17, radius, .129),
                    (x + .029, y + rise * .75, z - reach * .51, radius * .69, .088),
                    (x + .092, y + rise, z - reach, .015, .015)], 9)
    for side in [-1, 1]:
        lock(mesh, [(side * .31, .851, .346, .034, .022),
                    (side * .274, .971, .301, .063, .038),
                    (side * .190, 1.041, .146, .060, .035),
                    (side * .114, 1.120, -.042, .012, .014)], 8, MID)
    return mesh


def braids():
    mesh = Garment()
    for side, drop in [(-1, .022), (1, -.039)]:
        guide = [(side * .34, .778, -.298, .040), (side * .449, .597, -.321, .052),
                 (side * .503, .379, -.224, .054), (side * .525, .195, .050, .055),
                 (side * .517, .024, .320, .052), (side * .504, -.155 + drop, .502, .042),
                 (side * .464, -.305 + drop, .578, .028)]
        lock(mesh, [(side * .30, .812, -.236, .055, .047),
                    (side * .406, .747, -.325, .077, .050),
                    (side * .464, .614, -.347, .064, .055),
                    (side * .476, .533, -.308, .035, .034)], 8, MID)
        for strand, material in enumerate([BASE, BASE, MID]):
            path = []
            for i in range(38):
                t = i / 37
                x, y, z, radius = sample(guide, t)
                angle = side * t * 7.4 * pi + strand * 2 * pi / 3 + .47
                path.append((x + radius * cos(angle), y, z + radius * .87 * sin(angle),
                             radius * 1.12, radius * .99))
            swept_lock(mesh, path, material, 7)
        x, y, z, _ = sample(guide, .94)
        lock(mesh, [(x + side * .010, y + .055, z - .022, .063, .060),
                    (x + side * .004, y + .036, z - .012, .072, .071),
                    (x, y + .006, z + .009, .069, .068),
                    (x - side * .005, y - .019, z + .022, .055, .055)], 3, TIE, 9)
        lock(mesh, [(x, y + .013, z + .010, .049, .052),
                    (x - side * .008, y - .035, z + .036, .064, .047),
                    (x - side * .066, y - .111, z + .065, .012, .016)], 6)
    return mesh


def twist():
    mesh = Garment()
    # Combed side locks converge on a tied base. The spiral sits behind the skull.
    for side in [-1, 1]:
        for level in range(3):
            shift = level * .089
            lock(mesh, [(side * (.457 - shift * .17), .680 + shift, -.067, .038, .043),
                        (side * (.404 - shift * .23), .694 + shift, -.326, .051, .058),
                        (side * .241, .725 + shift * .63, -.490, .067, .055),
                        (side * .096, .771, -.579, .030, .033)], 9, BASE if level % 2 else MID)
    lock(mesh, [(.004, .791, -.448, .139, .137), (.005, .801, -.506, .172, .150),
                (.006, .809, -.565, .161, .140)], 4, TIE, 11)
    lock(mesh, [(.013, .807, -.488, .125, .129), (.017, .816, -.572, .203, .186),
                (.024, .817, -.662, .170, .151), (.022, .817, -.726, .122, .113),
                (.016, .817, -.776, .063, .061)], 10, MID, 11)
    for index, swatch in enumerate([BASE, MID]):
        path = []
        for i in range(41):
            t = i / 40
            angle = 2 * pi * 1.42 * t + index * .36 + .67
            radius = .214 * (1 - t) + .025
            path.append((.020 + radius * cos(angle), .819 + radius * .88 * sin(angle),
                         -.529 - .204 * sin(t * pi * .70) - index * .044,
                         .089 * (1 - .79 * t), .063 * (1 - .72 * t)))
        swept_lock(mesh, path, swatch, 8)
    return mesh


def spore_whorl():
    mesh = Garment()
    # A compact stem rises into a fluted, turned-over mushroom crown.
    rings = [(.003, .410, .395), (.063, .600, .544), (.121, .632, .555),
             (.192, .539, .491), (.260, .370, .392), (.295, .168, .226), (.304, .075, .102)]
    sides = 24
    rows = []
    for row, (y, width, depth) in enumerate(rings):
        ring = []
        for i in range(sides):
            angle = -i * 2 * pi / sides
            frill = sin(4 * angle + .38 * row)
            ring.append((.015 * row + (width + .025 * frill) * sin(angle),
                         y + .017 * frill * (1 - row / 9),
                         -.030 - row * .009 + (depth + .027 * frill) * cos(angle)))
        rows.append(ring)
    loft_rings(mesh, rows, [SHADE, MID, BASE, LIGHT, BASE, LIGHT], (SHADE, LIGHT))
    for x, y, z, size in [(-.29, .158, .422, .062), (.02, .203, .458, .077),
                           (.33, .143, .390, .050), (.24, .253, .260, .061)]:
        lock(mesh, [(x - size, y - .013, z - .008, .016, .011),
                    (x, y, z, .036, .019),
                    (x + size, y + .027, z - .019, .015, .012)], 4, TIE, 7)
    return mesh
