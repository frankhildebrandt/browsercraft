"""Original wool cape and woven basket pack in torso coordinates, facing out from the back."""

from math import cos, pi, sin
from mathutils import Vector

from footwear_meshes import cord, loft
from wardrobe_meshes import Garment

SHADOW, BASE, LIGHT, SECONDARY, TRIM = range(5)


def band(mesh, points, width, thick, axis, swatch):
    """Sweep a narrow binding or plank around a continuous path."""
    path = [Vector(point) for point in points]
    axis = Vector(axis)
    vertices = []
    for i, point in enumerate(path):
        tangent = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        across = (axis - tangent * axis.dot(tangent)).normalized() * width / 2
        thickness = tangent.cross(across).normalized() * thick / 2
        vertices.extend(tuple(point + across * x + thickness * z) for x, z in [(-1, -1), (1, -1), (1, 1), (-1, 1)])
    faces = [(3, 2, 1, 0)]
    for row in range(len(path) - 1):
        for side in range(4):
            a, b = row * 4 + side, row * 4 + (side + 1) % 4
            faces.append((a, b, b + 4, a + 4))
    end = len(vertices) - 4
    faces.append((end, end + 1, end + 2, end + 3))
    mesh.panel(vertices, faces, [swatch] * len(faces))


def drape(mesh, rows, color, thickness):
    """Close both sides of a cloth panel, including the exposed bound edge."""
    width = len(rows[0])
    points = [point for row in rows for point in row]
    faces, colors = [], []
    for row in range(len(rows) - 1):
        for col in range(width - 1):
            a = row * width + col
            faces.extend(((a, a + width, a + width + 1), (a, a + width + 1, a + 1)))
            colors.extend((color(row, col), color(row, col)))
    length = len(points)
    edges = {(a, b) for face in faces for a, b in zip(face, (*face[1:], face[0]))}
    inside = [tuple(length + i for i in reversed(face)) for face in faces]
    rim = [(b, a, length + a, length + b) for a, b in sorted(edges) if (b, a) not in edges]
    mesh.panel([*points, *((x, y, z - thickness) for x, y, z in points)],
               [*faces, *inside, *rim], [*colors, *([SHADOW] * len(inside)), *([TRIM] * len(rim))])


def short_cape():
    mesh = Garment()
    cols = [-1, -.89, -.75, -.61, -.44, -.28, -.12, .04, .20, .39, .55, .71, .86, 1]
    rows = []
    # Folds fan out from the neckline. Two deeper valleys soften into the rounded hem.
    for y, width, z, curve, fold in [
        (.305, .222, .487, .075, .008), (.265, .343, .573, .141, .016),
        (.182, .451, .640, .168, .029), (.059, .478, .659, .157, .053),
        (-.109, .468, .660, .146, .094), (-.308, .463, .666, .133, .120),
        (-.510, .474, .673, .122, .132), (-.696, .483, .684, .113, .127),
        (-.786, .476, .685, .104, .116), (-.826, .467, .687, .102, .108),
    ]:
        rows.append([(u * width + sin(y * 5.7) * (.010 + fold * .14),
                      y + (.032 + max(0, -y) * .069) * u * u + sin(u * 8.4 + .30) * fold * .17,
                      z - curve * u * u + cos(u * 15.8 + y * 1.54 + .38 * sin(3.1 * y)) * fold) for u in cols])

    def tint(r, c):
        if r == len(rows) - 2 or c in (0, len(cols) - 2):
            return TRIM
        if r == len(rows) - 3:
            return SECONDARY
        return LIGHT if c in (2, 7, 10) else SHADOW if c in (4, 8, 11) else BASE

    drape(mesh, rows, tint, .030)
    # Narrow seam cords follow the hem rather than floating in front of it.
    for index in (1, len(cols) - 2):
        band(mesh, [(row[index][0], row[index][1], row[index][2] + .014) for row in rows[2:]],
             .011, .012, (1, 0, 0), SECONDARY)
    hem = [(x, y + .015, z + .009) for x, y, z in rows[-1]]
    band(mesh, hem, .014, .014, (0, 1, 0), TRIM)
    # A shallow woven rear tab supports the group emblem.
    drape(mesh, [[(-.146, .143, .714), (.137, .143, .714)],
                 [(-.123, -.013, .725), (.124, -.013, .725)]], lambda r, c: BASE, .058)
    return mesh


def cape_closure():
    mesh = Garment()
    for side in (-1, 1):
        strap = [(side * x, y, z) for x, y, z in [
            (.194, .282, .541), (.226, .336, .322), (.229, .347, -.097),
            (.191, .310, -.458), (.106, .230, -.645), (.044, .199, -.673),
        ]]
        band(mesh, strap, .059, .035, (1, 0, 0), BASE)
        band(mesh, [(x + side * .025, y + .007, z) for x, y, z in strap],
             .013, .028, (1, 0, 0), SECONDARY)
    cord(mesh, (0, .203, -.659), (0, .203, -.710), .057, TRIM)
    cord(mesh, (0, .203, -.707), (0, .203, -.725), .036, SHADOW)
    cord(mesh, (-.021, .203, -.726), (.021, .203, -.735), .013, TRIM)
    return mesh


# The inner half is flatter to sit against the back. The belly carries the broken twill.
BASKET = [
    (-.694, .289, .181, .749), (-.654, .337, .246, .781),
    (-.492, .390, .330, .834), (-.234, .422, .363, .860),
    (.016, .423, .349, .862), (.190, .399, .311, .839), (.224, .390, .295, .826),
]


def basket_surface(angle, y, lift=0):
    a, b = next((a, b) for a, b in zip(BASKET, BASKET[1:]) if a[0] <= y <= b[0])
    t = (y - a[0]) / (b[0] - a[0])
    rx, rz, origin = [u + (v - u) * t for u, v in zip(a[1:], b[1:])]
    return (sin(angle) * (rx + lift), y, origin + cos(angle) * (rz + lift))


def basket_rim(mesh, y, width, depth, centre, color):
    angles = [i * 2 * pi / 22 for i in range(23)]
    band(mesh, [(sin(angle) * width, y + .011 * cos(2 * angle), centre + cos(angle) * depth) for angle in angles],
         .059, .047, (0, 1, 0), color)


def woven_pack():
    mesh = Garment()
    angles = [-i * 2 * pi / 22 for i in range(22)]
    rows = [[(sin(t) * w, y, center + cos(t) * d) for t in angles] for y, w, d, center in BASKET]
    loft(mesh, rows, [SHADOW, BASE, SHADOW, SHADOW, SHADOW, BASE], (TRIM, SHADOW))
    # Interlaced ribs alternate elevation at the crossing points. The untouched margins stay smooth.
    angles = [-1.42 + i * .167 for i in range(18)]
    levels = [-.606 + i * .061 for i in range(13)]
    for row, y in enumerate(levels):
        points = [basket_surface(t, y + .007 * sin(i * .85 + row * .7), .013 + (.025 if (i + row) % 2 == 0 else 0))
                  for i, t in enumerate(angles)]
        band(mesh, points, .049, .022, (0, 1, 0), BASE if row % 3 else SECONDARY)
    for i, angle in enumerate(angles):
        points = [basket_surface(angle + (-1) ** row * .008, y, .014 + (.024 if (i + row) % 2 else 0))
                  for row, y in enumerate(levels)]
        band(mesh, points, .032, .025, (cos(angle), 0, -sin(angle)), LIGHT if i % 3 else SECONDARY)
    for angle in (angles[0], angles[-1]):
        binding = [basket_surface(angle, y, .040) for y in levels]
        band(mesh, binding, .041, .032, (cos(angle), 0, -sin(angle)), SECONDARY)
    basket_rim(mesh, -.656, .350, .259, .786, TRIM)
    basket_rim(mesh, .176, .426, .333, .843, SECONDARY)
    # A bound oval lid covers the open mouth, with a central tongue and buckle at the rear.
    lid = [
        [(-.387, .267, .804), (-.220, .331, .957), (.186, .339, .969), (.391, .265, .802)],
        [(-.392, .254, .855), (-.248, .290, 1.112), (.218, .293, 1.119), (.392, .254, .856)],
        [(-.327, .178, .992), (-.218, .174, 1.188), (.205, .174, 1.188), (.330, .179, .989)],
        [(-.278, .093, 1.010), (-.169, .080, 1.205), (.162, .080, 1.205), (.270, .093, 1.016)],
    ]
    drape(mesh, lid, lambda r, c: [[LIGHT, BASE, LIGHT], [BASE, LIGHT, BASE], [TRIM, SECONDARY, TRIM]][r][c], .044)
    band(mesh, [(0, .287, 1.115), (0, .227, 1.200), (0, .112, 1.240),
                (0, -.005, 1.273), (0, -.112, 1.266)], .113, .051, (1, 0, 0), TRIM)
    # Clasp frame surrounds a dyed cloth label on the tongue.
    frame = [(-.093, .048, 1.306), (-.093, -.109, 1.311), (.093, -.109, 1.311), (.093, .048, 1.306)]
    for a, b in zip(frame, (*frame[1:], frame[0])):
        cord(mesh, a, b, .018, TRIM)
    drape(mesh, [[(-.073, .030, 1.319), (.073, .030, 1.319)],
                 [(-.073, -.088, 1.319), (.073, -.088, 1.319)]], lambda r, c: SHADOW, .050)
    return mesh


def pack_straps():
    mesh = Garment()
    for side in (-1, 1):
        path = [(side * x, y, z) for x, y, z in [
            (.246, .168, .568), (.270, .281, .425), (.281, .364, .102), (.285, .328, -.314),
            (.283, .270, -.637), (.268, .151, -.694), (.251, -.073, -.679), (.265, -.354, -.606),
            (.325, -.518, -.376), (.379, -.560, .020), (.360, -.527, .585),
        ]]
        band(mesh, path, .092, .038, (1, 0, 0), TRIM)
        for edge in (-1, 1):
            binding = [(x + edge * .032, y, z - .014) for x, y, z in path[3:9]]
            band(mesh, binding, .013, .013, (1, 0, 0), SECONDARY)
        for offset in [-.059, .053]:
            x = side * .262
            cord(mesh, (x - .062, -.093 + offset, -.715), (x + .062, -.093 + offset, -.715), .014, TRIM)
        for offset in [-.055, .055]:
            x = side * .262 + offset
            cord(mesh, (x, -.152, -.715), (x, -.040, -.715), .014, BASE)
    return mesh
