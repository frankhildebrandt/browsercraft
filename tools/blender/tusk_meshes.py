"""Original head, ear and lower canine sculpts for Karruk and Moorhauer."""

from math import cos, pi, sin

from mathutils import Vector

from face_meshes import bell, panel_rows
from folk_meshes import auricle
from footwear_meshes import loft
from wardrobe_meshes import Garment


def tusked_skull(*, moor=False):
    # Height, breadth, front and back depth. Turn the lower jaw up behind the ear.
    sections = [
        (-.069, .270, .254, .169), (-.051, .323, .345, .2), (-.023, .367, .413, .241),
        (.014, .404, .447, .277), (.060, .436, .461, .320), (.109, .463, .454, .367),
        (.163, .475, .462, .412), (.215, .478, .477, .448), (.271, .478, .468, .473),
        (.326, .475, .459, .500), (.384, .478, .462, .515), (.443, .484, .469, .526),
        (.500, .493, .475, .533), (.554, .493, .482, .534), (.61, .482, .485, .530),
        (.664, .476, .493, .521), (.720, .480, .494, .511), (.778, .477, .489, .501),
        (.831, .454, .458, .478), (.883, .405, .401, .440), (.933, .331, .319, .373),
        (.969, .237, .228, .285), (.991, .133, .133, .152), (.998, .046, .050, .067),
    ]
    eye_y = .566 if moor else .537
    steps = 40
    angles = [(sin(-i * 2 * pi / steps), cos(-i * 2 * pi / steps)) for i in range(steps)]
    rows = []
    for y, span, front, back in sections:
        if moor:
            span -= .068 * bell(y, .091, .241)
            span += .014 * bell(y, .471, .11)
            front -= .014 * bell(y, .078, .080)
        else:
            span -= .041 * bell(y, .225, .138)
        lift_at_nape = (.162 if moor else .131) * bell(y, -.038, .24)
        offset = .023 * bell(y, -.046, .095) - .046 * bell(y, 1.0, .15)
        row = []
        for s, c in angles:
            x = s * span
            x *= 1 + (.061 if moor else .093) * bell(c, .21, .27) * bell(y, .184, .087)
            lift = lift_at_nape * max(0, -c) ** .79
            lift += .047 * bell(c, .04, .40) * bell(y, -.018, .171)
            z = offset + (front * c ** .76 if c > 0 else -back * abs(c) ** .88)
            if c > 0:
                u = abs(x)
                orbit = -.084 * bell(u, .229, .111) * bell(y, eye_y + .12 * (u - .23), .076)
                brow = (.031 if moor else .052) * bell(u, .217, .153) * bell(y, eye_y + .094, .069)
                cheek = .049 * bell(u, .307, .141) * bell(y, eye_y - .112 + .44 * (u - .24), .103)
                cheek -= (.023 if moor else .013) * bell(u, .34, .135) * bell(y, .312, .117)
                jaw = (.016 if moor else .043) * bell(u, .351, .145) * bell(y, .207, .106)
                chin = (.024 if moor else .037) * bell(u, 0, .198) * bell(y, .056, .075)
                chin -= .022 * bell(u, .0, .151) * bell(y, .137, .042)
                lip_roll = .022 * bell(u, .14, .116) * bell(y, .194, .055)
                philtrum = (-.018 * bell(u, 0, .036) + .012 * bell(u, .048, .032)) * bell(y, .295, .061)
                z += c ** .48 * (orbit + brow + cheek + jaw + chin + lip_roll + philtrum)
            row.append((x, y + lift, z))
        rows.append(row)
    mesh = Garment()
    loft(mesh, rows, [1] * (len(rows) - 1), (1, 1))
    return mesh


def tusked_ear(*, moor=False):
    outline = [
        (-.21, -.13), (-.10, -.33), (.10, -.43), (.33, -.40), (.54, -.30),
        (.75, -.16), (.89, .02), (.93, .174), (.79, .265), (.59, .34),
        (.37, .38), (.13, .341), (-.076, .253), (-.207, .118), (-.246, -.008),
    ]
    if moor:
        outline[5:12] = [(.76, -.20), (.95, -.085), (1.07, .05), (1.018, .12),
                         (.849, .18), (.61, .263), (.305, .323)]
    return auricle(outline, (.24, -.064), .40 if moor else .27)


def moor_nose():
    # A long soft bridge opens into broad rounded alae, with two recessed nostrils.
    sections = [
        (-.55, .74, -.06, 0), (-.48, .90, .16, .19), (-.41, 1.04, .34, .40),
        (-.32, 1.10, .61, .55), (-.24, 1.11, .83, .48), (-.16, 1.06, .92, .28),
        (-.045, .94, .96, .13), (.077, .838, .86, .046), (.210, .77, .73, 0),
        (.368, .727, .563, 0), (.532, .737, .36, 0), (.687, .749, .15, 0),
        (.818, .79, .036, 0), (.905, .83, -.029, 0),
    ]
    columns = [i / 12 for i in range(-12, 13)]
    rows = []
    for y, span, ridge, wings in sections:
        row = []
        for u in columns:
            edge = (1 - u * u) ** 1.44
            wing = wings * bell(abs(u), .69, .229)
            cavity = .21 * bell(abs(u), .548, .135) * bell(y, -.36, .066)
            row.append((u * span * .5, y, (ridge + wing) * edge - cavity - .031))
        rows.append(row)
    shape = Garment()
    panel_rows(shape, rows, lambda r, c: 4 if r in (2, 3) and 5.5 < abs(c + .5 - 12) < 7.75 else 1)
    return shape


def canine_seat():
    # A shallow skin roll around the tooth where it emerges next to the lower lip.
    steps = [i / 8 for i in range(-4, 5)]
    rows = [[(x, y, max(0, 1 - 4 * (x * x + y * y)) ** 1.55 - .042)
             for x in steps] for y in steps]
    shape = Garment()
    panel_rows(shape, rows, lambda row, col: 1)
    return shape


def tusk(*, moor=False):
    # One right lower canine. A rounded wedge follows the curve through
    # cross-sections normal to the tooth, with a darker neck near the lip.
    sections = [
        ((0, -.08, -.158), .141, .185), ((.02, .06, -.061), .166, .199),
        ((.06, .206, .091), .173, .185), ((.107, .375, .234), .155, .162),
        ((.131, .537, .374), .130, .131), ((.132, .694, .515), .101, .100),
        ((.115, .827, .658), .068, .066), ((.087, .938, .782), .033, .037),
        ((.064, 1.01, .867), .007, .010),
    ]
    if moor:
        sections = [
            ((0, -.09, -.153), .127, .173), ((.075, .057, -.020), .151, .182),
            ((.169, .200, .238), .158, .157), ((.295, .352, .459), .137, .136),
            ((.403, .502, .502), .114, .114), ((.469, .656, .425), .086, .091),
            ((.484, .792, .274), .062, .062), ((.455, .908, .111), .037, .039),
            ((.396, .992, -.057), .016, .018), ((.335, 1.04, -.174), .004, .006),
        ]
    centers = [Vector(point) for point, _, _ in sections]
    rings = []
    for i, (center, (_, breadth, depth)) in enumerate(zip(centers, sections, strict=True)):
        tangent = centers[min(i + 1, len(centers) - 1)] - centers[max(0, i - 1)]
        cross = Vector((0, 0, 1)).cross(tangent).normalized()
        outward = cross.cross(tangent).normalized()
        rings.append([
            center + cross * (breadth * cos(step * pi / 7))
            + outward * (depth * sin(step * pi / 7)) for step in range(14)
        ])
    mesh = Garment()
    colors = [[0 if ring < 2 else 1 if step in (1, 2, 3, 4, 5) and ring < 6 else 2
               for step in range(14)] for ring in range(len(rings) - 1)]
    loft(mesh, rings, colors, (0, 2))
    return mesh
