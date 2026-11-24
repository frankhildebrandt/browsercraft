"""Original horned folk forms in head joint space (+Y up, +Z forward)."""

from math import cos, pi, sin

from mathutils import Vector

from face_meshes import bell
from folk_meshes import auricle
from footwear_meshes import loft
from hair_meshes import lock, sample
from wardrobe_meshes import Garment


# A forward chin, rising jaw, continuous forehead and a quiet occiput.
SECTIONS = (
    (-.057, .220, .297, .198), (-.029, .272, .374, .245), (.018, .320, .435, .296),
    (.078, .359, .458, .345), (.137, .399, .451, .399), (.203, .423, .454, .446),
    (.274, .438, .460, .480), (.346, .460, .471, .503), (.414, .485, .484, .522),
    (.477, .491, .485, .531), (.540, .482, .481, .528), (.607, .477, .485, .524),
    (.667, .476, .499, .513), (.725, .468, .497, .499), (.784, .449, .473, .479),
    (.839, .427, .430, .443), (.892, .370, .371, .400), (.943, .296, .287, .327),
    (.978, .194, .182, .225), (1.0, .080, .070, .100),
)


def hornfolk_skull():
    steps = 32
    rows = []
    for y, width, front, back in SECTIONS:
        row = []
        for i in range(steps):
            theta = -i * 2 * pi / steps
            c = cos(theta)
            x = sin(theta) * width
            u = abs(x)
            z = -.013 + (front * c ** .73 if c >= 0 else -back * abs(c) ** .89)
            turn = .177 * max(0, -c) ** .75 * bell(y, -.021, .241)
            turn -= .014 * bell(y, .065, .14) * bell(c, .03, .37)
            if c > 0:
                cheek = .055 * bell(u, .294, .150) * bell(y, .429 + .40 * (u - .21), .128)
                cheek -= .017 * bell(u, .366, .119) * bell(y, .272, .119)
                orbit = -.066 * bell(u, .221, .108) * bell(y, .548 + .10 * (u - .22), .077)
                brow = .043 * bell(u, .225, .144) * bell(y, .664, .068)
                chin = .046 * bell(u, .011, .163) * bell(y, .067, .064)
                groove = -.017 * bell(u, 0, .158) * bell(y, .140, .040)
                mouth = .028 * bell(u, .024, .190) * bell(y, .219, .092)
                temple = .021 * bell(u, .38, .091) * bell(y, .799, .172)
                z += c ** .48 * (cheek + orbit + brow + chin + groove + mouth + temple)
            row.append((x, y + turn, z))
        rows.append(row)
    mesh = Garment()
    loft(mesh, rows, [1] * (len(rows) - 1), (1, 1))
    return mesh


STAR_UPPER = (
    (.232, .859, .387, .078, .076), (.251, .948, .442, .092, .078),
    (.316, 1.030, .449, .091, .073), (.421, 1.082, .391, .084, .064),
    (.545, 1.120, .303, .072, .050), (.633, 1.185, .216, .057, .040),
    (.663, 1.268, .169, .037, .028), (.638, 1.357, .156, .020, .016),
    (.593, 1.437, .167, .003, .004),
)
STAR_LOWER = (
    (.322, .824, .299, .056, .053), (.371, .906, .346, .064, .053),
    (.463, .963, .287, .060, .050), (.549, .990, .180, .054, .046),
    (.630, 1.014, .076, .048, .036), (.694, 1.067, -.003, .039, .030),
    (.718, 1.129, -.051, .026, .021), (.710, 1.185, -.073, .015, .012),
    (.681, 1.232, -.088, .003, .004),
)
RAM = (
    (.246, .892, .113, .118, .113), (.304, .988, .094, .145, .127),
    (.398, 1.102, .022, .142, .124), (.511, 1.189, -.105, .126, .111),
    (.624, 1.229, -.265, .107, .096), (.727, 1.214, -.412, .086, .077),
    (.809, 1.150, -.545, .068, .063), (.863, 1.067, -.648, .047, .046),
    (.900, .961, -.727, .030, .031), (.915, .851, -.767, .016, .017),
    (.913, .774, -.788, .004, .003),
)


def keratin_horn(kind):
    controls, ribs, sides = {
        'upper': (STAR_UPPER, 10, 10), 'lower': (STAR_LOWER, 8, 9), 'ram': (RAM, 12, 11),
    }[kind]
    if kind != 'ram':
        root_x = controls[0][0]
        controls = tuple((root_x + .82 * (x - root_x), y, z, w * .89, d) for x, y, z, w, d in controls)
    # Three rings per growth fold. Carry most of the cross-section near the root.
    times = [.025, .056] + [.076 + .83 * (i + fraction) / ribs
                           for i in range(ribs) for fraction in (.0, .34, .73)] + [.941, .976, 1.]
    guide = [sample(controls, t) for t in times]
    rows, bands, tones = [], [], []
    reference = Vector((.06, .18, .98)).normalized()
    for i, (x, y, z, width, depth) in enumerate(guide):
        before = Vector(guide[max(0, i - 1)][:3])
        after = Vector(guide[min(i + 1, len(guide) - 1)][:3])
        tangent = (after - before).normalized()
        side = reference.cross(tangent).normalized()
        front = tangent.cross(side)
        t = times[i]
        rib = (0, 1, .34)[(i - 2) % 3] if 2 <= i < len(times) - 3 else 0
        tone = .86 + .22 * t + .29 * rib * (1 - t ** 1.7)
        row = []
        for j in range(sides):
            theta = -2 * pi * j / sides
            offset = .111 * rib * (1 - t) * (.54 + .46 * cos(theta - .26) ** 2)
            cross = 1 + offset + .036 * cos(3 * theta + 5 * t)
            point = Vector((x, y, z)) + cross * (width * cos(theta) * side + depth * sin(theta) * front)
            row.append(tuple(point))
            shade = tone + .077 * sin(3.9 * theta + 16 * t) + .032 * cos(8.2 * theta - 47 * t)
            tones.append(.71 * shade if i < 2 else shade)
        rows.append(row)
        if i < len(guide) - 1:
            bands.append(0 if i < 2 else 2 if t > .71 else 3 if rib > .9 else 1)
    mesh = Garment()
    loft(mesh, rows, bands, (0, 2))
    mesh.tones = tones
    return mesh


def chin_spur():
    mesh = Garment()
    lock(mesh, [(-.014, .116, -.078, .053, .059), (0, .061, -.003, .056, .065),
                (.015, .006, .038, .043, .046), (.027, -.055, .036, .020, .024),
                (.029, -.086, .015, .004, .005)], steps=8, sides=8)
    return mesh


def goat_ear():
    outline = (
        (-.215, -.150), (-.089, -.269), (.141, -.314), (.371, -.255), (.638, -.171),
        (.834, -.042), (1.005, .079), (1.033, .135), (.942, .175), (.748, .192),
        (.529, .249), (.276, .282), (.056, .249), (-.132, .172), (-.229, .063),
    )
    ear = auricle(outline, (.317, -.041), .23)
    turned = []
    for x, y, z in ear.points:
        z += .142 * bell(x, .38, .28) * bell(y, -.173, .11) - .11 * max(0, x)
        turned.append((cos(.57) * x + sin(.57) * z, y + .052 * cos(4.2 * x),
                       cos(.57) * z - sin(.57) * x))
    ear.points = turned
    return ear


def horned_wave(*, full=False):
    mesh = Garment()
    # The silver forelock climbs the center of the skull and leaves the
    # two diagonal forehead wedges around the horn roots clear.
    strands = (-.195, -.124, -.047, .030, .107, .180)
    edges = (.916, .857, .799, .817, .875, .946) if full else (.944, .902, .848, .826, .886, .957)
    for i, (x, edge) in enumerate(zip(strands, edges)):
        start = (x + (.041 * cos(.7 * i) if full else 0), edge, .454 + .047 * (1 - 4 * abs(x)))
        arch = (x * 1.31 - .044, .976 + .051 * cos(i * .63) + (.028 if full else .06), .384 + .031 * sin(i))
        top = (x * 1.74, 1.111 + .019 * cos(i * .7), .071 + .020 * i)
        back = (x * 1.91 + .014, .925 - .017 * (i % 2), -.397)
        r = (.079 if full else .063) + .012 * cos(.9 * i)
        lock(mesh, [(*start, .008 + .006 * (i % 2), .008), (*arch, r, .055),
                    (*top, r * 1.2, .063), (*back, .035, .025)], steps=11, sides=7)
    for outward in (-1, 1):
        for i in range(6 if full else 3):
            t = i / 5
            lateral = .395 + .077 * t
            root = (outward * (.225 + .074 * t), .954 - .073 * t, .226 - .46 * t)
            lap = (outward * (lateral + .036), .841 - .11 * t, .208 - .49 * t)
            high = (outward * (lateral + .026), .745 - .159 * t, -.074 - .42 * t)
            curve = (outward * (lateral - .052), (.609 if full else .74) - .24 * t, -.304 - .18 * t)
            tip = (outward * (lateral + .018 + .034 * sin(i)), (.493 if full else .70) - .32 * t, -.477 - .09 * t)
            lock(mesh, [(*root, .032, .023), (*lap, .071, .045), (*high, .080, .045),
                        (*curve, .053, .034), (*tip, .007, .008)], steps=9, sides=6)
    if full:
        for i in range(5):
            x = (i - 2) * .132
            lock(mesh, [(x, .931, -.370, .083, .039), (x * 1.33, .742, -.492, .095, .072),
                        (x * 1.51 + .047, .432, -.537, .095, .047),
                        (x * 1.38 + .031, .290, -.563, .061, .039),
                        (x * 1.55 + .061, .192 + .035 * cos(i), -.622, .009, .009)], steps=10, sides=6)
    mesh.tones = [1 + .071 * sin(114 * x + 17 * z + 9 * y) + .039 * cos(69 * z + 35 * x - 17 * y)
                  for x, y, z in mesh.points]
    return mesh
