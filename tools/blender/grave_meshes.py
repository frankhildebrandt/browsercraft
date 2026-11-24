"""A skin-covered, lean head for the Grabwache in the game's head joint space."""

from math import cos, pi, sin

from face_meshes import bell, panel_rows
from footwear_meshes import loft
from wardrobe_meshes import Garment


# Height, half breadth, front projection and occipital depth. The chin
# remains broad in front while the jaw turns up into the neck behind it.
SECTIONS = (
    (-.061, .213, .273, .184), (-.041, .262, .355, .229), (.002, .311, .423, .264),
    (.051, .357, .460, .298), (.105, .382, .449, .350), (.155, .409, .444, .402),
    (.213, .425, .449, .438), (.273, .430, .453, .465), (.327, .440, .464, .484),
    (.383, .457, .474, .505), (.432, .486, .486, .523), (.476, .503, .485, .529),
    (.521, .499, .474, .534), (.572, .485, .465, .534), (.621, .484, .478, .532),
    (.664, .493, .498, .527), (.714, .491, .499, .514), (.764, .480, .480, .491),
    (.823, .443, .431, .456), (.876, .395, .379, .407), (.924, .328, .306, .346),
    (.959, .243, .222, .258), (.984, .153, .134, .168), (1.002, .066, .056, .077),
)


def grave_head():
    steps = 46
    directions = [(sin(-i * 2 * pi / steps), cos(-i * 2 * pi / steps)) for i in range(steps)]
    sections = []
    for a, b in zip(SECTIONS, SECTIONS[1:]):
        sections.append(a)
        if .30 < a[0] < .72:
            sections.append(tuple((v + w) * .5 for v, w in zip(a, b)))
    sections.append(SECTIONS[-1])
    rows, tones, colors = [], [], []
    for y, width, front, rear in sections:
        row, swatches = [], []
        for s, c in directions:
            x = s * width
            u = abs(x)
            jaw = .181 * max(0, -c) ** .73 * bell(y, -.028, .256)
            jaw -= .016 * bell(c, .10, .29) * bell(y, .071, .152)
            exponent = .73 - .15 * bell(y, .055, .101)
            z = -.015 + (front * c ** exponent if c >= 0 else -rear * abs(c) ** .87)
            if c > 0:
                arch = .085 * bell(u, .347, .118) * bell(y, .474 + .62 * (u - .34), .104)
                hollow = -.048 * bell(u, .353, .103) * bell(y, .313 + .60 * (u - .33), .147)
                orbit = -.092 * bell(u, .222, .105) * bell(y, .552 + .15 * (u - .22), .069)
                lid_seat = .029 * bell(u, .229, .129) * bell(y, .489 + .11 * (u - .18), .038)
                brow = .073 * bell(u, .223, .156) * bell(y, .647 + .18 * (u - .18), .063)
                root = .024 * bell(u, .045, .082) * bell(y, .641, .130)
                temple = -.026 * bell(u, .443, .091) * bell(y, .671, .184)
                chin = .067 * bell(u, .093, .223) * bell(y, .061, .076)
                chin -= .025 * bell(u, .019, .153) * bell(y, .143, .050)
                mouth = .025 * bell(u, .020, .168) * bell(y, .224, .082)
                fold = (.014 * bell(u, .047, .039) - .017 * bell(u, 0, .032)) * bell(y, .300, .055)
                z += c ** .46 * (arch + hollow + orbit + lid_seat + brow + root + temple + chin + mouth + fold)
            row.append((x, y + jaw, z))
            tone = 1.014 + .049 * sin(37 * x + 51 * y) * cos(32 * x - 19 * y) + .027 * cos(77 * x + 53 * y)
            tone -= .028 * bell(u, .371, .110) * bell(y, .319 + .69 * (u - .31), .133) * max(0, c)
            tones.append(tone)
            hot = (bell(y, .79, .096) + .9 * bell(y, .067, .072)) * bell(u, .10, .26)
            shade = bell(u, .24, .130) * bell(y, .556, .065)
            swatches.append(0 if c < -.29 else 3 if c > .43 and hot > .53 else
                            4 if c > .31 and shade > .49 else 1)
        rows.append(row)
        colors.append(swatches)
    mesh = Garment()
    loft(mesh, rows, colors[:-1], (0, 1))
    mesh.tones = tones
    return mesh


def grave_hair():
    """A close swept crop over the same contour as the head, with grouped ridges."""
    steps = 44
    rows, colors, tones = [], [], []
    courses = (0, .058, .145, .254, .36, .47, .58, .69, .80, .89, .954, 1)
    for t in courses:
        row, swatches = [], []
        for i in range(steps):
            a = -i * 2 * pi / steps
            s, c = sin(a), cos(a)
            rim = .712 + .166 * max(0, c) - .124 * max(0, -c)
            rim += .025 * sin(3 * a + .55) * max(0, c) - .038 * bell(c, .35, .17)
            rim -= .025 * max(0, c) * (.5 + .5 * cos(12 * a + 1.2)) ** 2
            seat = rim + (1.002 - rim) * t
            lower, upper = next((lo, hi) for lo, hi in zip(SECTIONS, SECTIONS[1:]) if seat <= hi[0])
            mix = (seat - lower[0]) / (upper[0] - lower[0])
            width, front, rear = (v + (w - v) * mix for v, w in zip(lower[1:], upper[1:]))
            sweep = a + 1.08 * t + .24 * sin(2 * a)
            crest = (.5 + .5 * cos(10 * sweep + .54 * sin(4 * sweep))) ** 3
            lofting = sin(pi * t) ** .82
            rise = .012 + (.037 + .047 * crest) * lofting
            y = seat + .027 * lofting + .024 * t
            z = -.015 + (front * c ** .73 if c >= 0 else -rear * abs(c) ** .87)
            row.append((s * (width + rise * .61), y, z + c * rise))
            swatches.append(0 if t == 0 else 1)
            tones.append(.90 + .21 * crest * lofting + .061 * sin(sweep * 14 + t * 19))
        rows.append(row)
        colors.append(swatches)
    mesh = Garment()
    loft(mesh, rows, colors[:-1], (0, 1))
    mesh.tones = tones
    return mesh


def grave_nose():
    # A straight dorsum with its tip projecting in front of rounded alae.
    sections = (
        (-.48, .61, -.034, .0), (-.425, .83, .172, .14), (-.363, .98, .426, .34),
        (-.297, 1, .638, .38), (-.229, .976, .825, .29), (-.152, .878, .937, .132),
        (-.055, .806, .912, .043), (.075, .752, .792, .026), (.214, .706, .648, .010),
        (.361, .664, .491, .002), (.508, .633, .336, 0), (.648, .633, .191, 0),
        (.742, .66, .092, 0), (.846, .715, -.027, 0), (.931, .754, -.052, 0),
    )
    columns = [i / 10 for i in range(-10, 11)]
    rows = []
    for y, width, profile, wing in sections:
        row = []
        for u in columns:
            fall = (1 - u * u) ** 1.39
            nostril = .184 * bell(abs(u), .49, .136) * bell(y, -.363, .061)
            ala = wing * bell(abs(u), .737, .205) * (1 - u * u) ** .70
            relief = profile * fall + ala - nostril
            row.append((u * .5 * width, y, relief - .035))
        rows.append(row)
    mesh = Garment()
    panel_rows(mesh, rows, lambda r, c: 4 if r in (1, 2) and 3.5 < abs(c + .5 - 10) < 6.5 else 1)
    return mesh


def grave_neck():
    sections = [(-.52, 1.00, .94, -.025), (-.41, .986, .971, -.030), (-.27, .924, .982, -.040),
                (-.105, .851, .966, -.036), (.064, .805, .926, -.011), (.222, .763, .886, .002),
                (.36, .748, .854, .001), (.495, .711, .756, -.006)]
    angles = [(-sin(i * 2 * pi / 34), cos(i * 2 * pi / 34)) for i in range(34)]
    rows, swatches = [], []
    for y, width, depth, z_offset in sections:
        row, colors = [], []
        for s, c in angles:
            # The two tendons rise outward toward the jaw joints and fade into the collar.
            tendon = .079 * bell(abs(s), .548 + .45 * y, .158) * bell(y, -.035, .416) if c > 0 else 0
            throat = .031 * bell(s, 0, .19) * bell(y, .07, .325) if c > 0 else 0
            z = c * depth * .50 + z_offset + tendon + throat
            row.append((s * width * .5, y, z))
            colors.append(0 if c < -.29 else 2 if tendon > .035 else 1)
        rows.append(row)
        swatches.append(colors)
    mesh = Garment()
    loft(mesh, rows, swatches[:-1], (0, 1))
    return mesh
