"""Tailor breeches, leather pads and articulated plate in knee-joint space."""

from math import cos, pi, sin
from mathutils import Vector

from footwear_meshes import cord, loft
from wardrobe_meshes import Garment

SHADOW, BASE, LIGHT, SECONDARY, TRIM = range(5)
ANGLES = [i * 2 * pi / 14 for i in range(14)]


def section(y, width, depth, sweep=0, folds=0):
    return [(-sin(angle) * (width + folds * sin(3 * angle + y * 6)),
             y + folds * .54 * sin(2 * angle + y * 7),
             cos(angle) * (depth + folds * cos(2 * angle + y * 8)) + sweep)
            for angle in ANGLES]


def wrapped(mesh, profiles, swatches, caps=(SHADOW, BASE)):
    loft(mesh, [section(*values) for values in profiles], swatches, caps)


def breeches():
    mesh = Garment()
    # A narrower hem at the joint leaves room for a rotating lower cuff.
    wrapped(mesh, [
        (-.176, .21, .22, .024), (-.113, .329, .339, .014, .013),
        (.031, .381, .386, .019, .028), (.183, .410, .397, .011, .024),
        (.355, .449, .432, -.008, .028), (.590, .490, .467, -.022, .025),
        (.977, .514, .484, -.012, .016), (1.374, .528, .491, .009, .013),
        (1.718, .511, .483, .004, .010),
    ], [SHADOW, LIGHT, SHADOW, BASE, LIGHT, BASE, BASE, BASE])
    return mesh


def knee_cuff():
    mesh = Garment()
    wrapped(mesh, [
        (-.686, .318, .319, -.002), (-.542, .345, .347, .002),
        (-.390, .376, .373, .006, .018), (-.256, .399, .386, .015, .027),
        (-.059, .390, .407, .022, .021), (.119, .365, .379, .019, .011),
        (.255, .278, .282, .009), (.292, .214, .216, .008),
    ], [SHADOW, BASE, LIGHT, SHADOW, BASE, BASE, LIGHT])
    return mesh


def calf(hoof=False):
    mesh = Garment()
    # The hock sweeps back before returning to the hoof. The ankle hinge stays in place.
    swept = [
        (-1.413, .293, .267, .020), (-1.230, .257, .261, -.052),
        (-1.003, .263, .266, -.139), (-.807, .304, .311, -.111),
        (-.596, .335, .360, -.053), (-.390, .347, .363, .007),
    ]
    human = [
        (-1.412, .300, .303, .007), (-1.161, .315, .320, -.013),
        (-.882, .361, .349, -.022), (-.651, .383, .372, -.016),
        (-.410, .370, .373, .008),
    ]
    profiles = swept if hoof else human
    wrapped(mesh, profiles, [(BASE, BASE, LIGHT, BASE, BASE, SHADOW, SHADOW, SHADOW,
                              SHADOW, SHADOW, BASE, BASE, LIGHT, BASE)] * (len(profiles) - 1))
    return mesh


PAD_OUTLINE = [
    (.467, .080), (.432, .272), (.318, .403), (.136, .445), (-.125, .432), (-.330, .349), (-.447, .223),
    (-.478, .023), (-.420, -.215), (-.310, -.361), (-.127, -.424), (.091, -.414), (.296, -.339), (.426, -.181),
]
PLATE_OUTLINE = [
    (.511, .041), (.449, .227), (.313, .373), (.126, .445), (-.098, .432), (-.305, .337), (-.420, .195),
    (-.460, -.004), (-.394, -.193), (-.275, -.323), (-.105, -.437), (.087, -.454), (.290, -.369), (.439, -.211),
]


def dish(mesh, outline, sections, center=(0, 0), colors=(SHADOW, BASE, LIGHT, BASE)):
    count = len(outline)
    cx, cy = center
    points = [(cx + x * scale, cy + y * scale, z) for scale, z in sections for x, y in outline]
    faces, swatches = [tuple(reversed(range(count)))], [SHADOW]
    for row, color in enumerate(colors[:-1]):
        base = row * count
        for i in range(count):
            a, b = base + i, base + (i + 1) % count
            faces.append((a, b, b + count, a + count))
            swatches.append(color[i] if isinstance(color, tuple) else color)
    faces.append(tuple(range(len(points) - count, len(points))))
    mesh.panel(points, faces, [*swatches, colors[-1]])
    return points


def strap(mesh, y, width, radius, zradius, color):
    wrapped(mesh, [(y - width / 2, radius - .009, zradius - .009),
                   (y - width * .37, radius, zradius),
                   (y + width * .39, radius, zradius),
                   (y + width / 2, radius - .009, zradius - .009)],
            [SHADOW, color, LIGHT], (SHADOW, SHADOW))


def buckle(mesh, x, y, z):
    path = [(x, y - .067, z - .069), (x, y - .067, z + .052),
            (x - .011, y + .066, z + .052), (x - .011, y + .066, z - .069)]
    for a, b in zip(path, (*path[1:], path[0])):
        cord(mesh, a, b, .015, TRIM)
    cord(mesh, (x + .005, y, z - .071), (x + .009, y, z + .059), .010, TRIM)


def trail_upper():
    mesh = Garment()
    strap(mesh, .673, .169, .536, .502, SECONDARY)
    panel = [(px * .86, py * .81, .472 + .107 * (1 - abs(px) * 2),) for px, py in PAD_OUTLINE]
    # The flexible suspension tab ends above the joint.
    panel = [(x, y + .583, z) for x, y, z in panel]
    stretch = [.81, 1, .91]
    rings = [[(x * scale, .58 + (y - .58) * scale, z + offset)
              for x, y, z in panel] for scale, offset in zip(stretch, [-.066, -.003, .025], strict=True)]
    count = len(panel)
    faces, colors = [], []
    for row in range(2):
        for col in range(count):
            a, b = row * count + col, row * count + (col + 1) % count
            faces.append((a, b, b + count, a + count))
            colors.append(SECONDARY if row else SHADOW)
    faces.append(tuple(range(2 * count, 3 * count)))
    mesh.panel([p for ring in rings for p in ring], faces, [*colors, BASE])
    buckle(mesh, .523, .679, .048)
    return mesh


def trail_knee():
    mesh = Garment()
    points = dish(mesh, PAD_OUTLINE, [(1.015, .333), (1.0, .500), (.898, .672), (.540, .769)],
                  (0, .007), (SHADOW, SECONDARY, LIGHT, BASE))
    perimeter = points[2 * len(PAD_OUTLINE):3 * len(PAD_OUTLINE)]
    for a, b in zip(perimeter, (*perimeter[1:], perimeter[0])):
        start, end = Vector(a), Vector(b)
        stitch = end - start
        start.z += .010
        for t in (.20, .57):
            cord(mesh, start + stitch * t, start + stitch * (t + .20), .0085, TRIM)
    return mesh


def trail_lower():
    mesh = Garment()
    strap(mesh, -.229, .149, .458, .420, SECONDARY)
    buckle(mesh, .466, -.228, .044)
    return mesh


def lame(mesh, middle, span, radius, sweep, color):
    angles = [(i / 10 - .5) * span for i in range(11)]
    rows = []
    for dy, flare in [(-.113, -.022), (-.066, .030), (.034, .020), (.126, -.036)]:
        rows.append([(sin(t) * (radius + flare), middle + dy + (1 - cos(t)) * sweep,
                      cos(t) * (radius + flare + .078) + .012 * sin(t)) for t in angles])
    count = len(angles)
    points = [point for ring in rows for point in ring]
    inner = len(points)
    points.extend((x * .938, y, z * .934) for x, y, z in points[:inner])
    faces, colors = [], []
    for row in range(len(rows) - 1):
        for i in range(count - 1):
            a = row * count + i
            b = a + count
            front = (a, a + 1, b + 1, b)
            faces.extend((front, tuple(inner + j for j in reversed(front))))
            colors.extend((LIGHT if row == 0 else color, SHADOW))
    final = (len(rows) - 1) * count
    rim = [*range(count), *range(2 * count - 1, len(rows) * count, count),
           *range(final + count - 2, final - 1, -1), *range(final - count, 0, -count)]
    for a, b in zip(rim, (*rim[1:], rim[0])):
        faces.append((b, a, inner + a, inner + b))
        colors.append(SHADOW)
    mesh.panel(points, faces, colors)
    for theta in [-span * .377, span * .377]:
        x, z = sin(theta) * (radius + .020), cos(theta) * (radius + .098)
        y = middle + .014 + (1 - cos(theta)) * sweep
        cord(mesh, (x * .97, y, z * .98), (x * 1.023, y, z * 1.032), .023, TRIM)


def scale_upper():
    mesh = Garment()
    wrapped(mesh, [(.209, .450, .437), (.315, .479, .469), (.563, .527, .522),
                   (.780, .546, .533), (.838, .530, .519)],
            [SHADOW, SHADOW, BASE, SHADOW])
    strap(mesh, .610, .152, .545, .536, SHADOW)
    for i, (middle, span, radius) in enumerate([(.324, 1.93, .551), (.514, 2.12, .552), (.704, 2.25, .567)]):
        lame(mesh, middle, span, radius, .111, BASE if i % 2 == 0 else LIGHT)
    return mesh


def scale_lower():
    mesh = Garment()
    lame(mesh, -.414, 2.00, .441, .071, BASE)
    lame(mesh, -.248, 2.20, .490, .102, LIGHT)
    return mesh


def scale_knee():
    mesh = Garment()
    dish(mesh, PLATE_OUTLINE, [(1, .256), (1.04, .534), (.857, .734), (.503, .853)],
         (0, .036), (SHADOW, (BASE, BASE, LIGHT, BASE, BASE, LIGHT, BASE,
                            SHADOW, BASE, BASE, SHADOW, BASE, BASE, BASE), LIGHT, BASE))
    # Raised outer wing cups the side of the joint and doubles as the pivot flange.
    wing = [(.404, -.229, .433), (.543, -.211, .347), (.607, -.100, .254), (.596, .103, .251),
            (.521, .251, .325), (.429, .202, .435), (.493, .021, .447)]
    faces = [(0, 1, 6), (1, 2, 6), (2, 3, 6), (3, 4, 6), (4, 5, 6), (5, 0, 6)]
    mesh.panel(wing, faces, [BASE, SHADOW, BASE, LIGHT, LIGHT, BASE])
    cord(mesh, (.490, .025, .418), (.503, .031, .459), .057, TRIM)
    cord(mesh, (.501, .031, .456), (.512, .033, .471), .028, SHADOW)
    return mesh


def cloven_hoof():
    mesh = Garment()
    wrapped(mesh, [
        (-1.825, .392, .362, -.015), (-1.775, .424, .429, -.011),
        (-1.642, .404, .421, -.023), (-1.465, .340, .313, .006), (-1.369, .285, .262, .011),
    ], [SHADOW, BASE, LIGHT, BASE])
    # The common heel divides into two separate rounded weight-bearing toes.
    for side in (-1, 1):
        rows = []
        for y, w, d, sweep in [(-1.825, .169, .467, .193), (-1.789, .204, .518, .216),
                               (-1.711, .208, .528, .212), (-1.584, .190, .466, .161),
                               (-1.476, .137, .328, .106)]:
            row = section(y, w, d, sweep)
            rows.append([(x + side * (.219 - .045 * max(0, (y + 1.7))), py, z) for x, py, z in row])
        loft(mesh, rows, [SHADOW, BASE, LIGHT, BASE], (SHADOW, BASE))
    return mesh
