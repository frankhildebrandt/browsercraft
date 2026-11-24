"""Original portrait forms, in game coordinates (+Y up, +Z forward)."""

from math import cos, exp, pi, sin

from footwear_meshes import loft
from wardrobe_meshes import Garment


def bell(x, center, spread):
    return exp(-((x - center) / spread) ** 2)


HUMAN_MERIDIANS = 48


def skull(jaw=1, cheeks=1, chin=1, crown=1, *, human=None):
    # Height, breadth, facial projection, occipital depth and forward offset.
    sections = [
        (-.035, .41, .22, .35, -.063), (-.009, .48, .331, .398, -.038),
        (.038, .56, .432, .433, -.011), (.082, .66, .466, .455, -.002),
        (.122, .76, .462, .471, .002), (.174, .865, .447, .486, .007),
        (.220, .916, .447, .498, .006), (.266, .916, .455, .502, .005),
        (.313, .927, .455, .507, .005), (.365, .966, .469, .515, .004),
        (.415, .997, .478, .521, .002), (.469, 1, .481, .526, 0),
        (.517, .989, .480, .526, -.003), (.573, .963, .478, .526, -.004),
        (.621, .954, .483, .526, -.004), (.672, .965, .494, .524, -.006),
        (.720, .975, .499, .519, -.008), (.777, .965, .492, .508, -.010),
        (.831, .918, .467, .488, -.019), (.883, .819, .409, .449, -.025),
        (.932, .677, .328, .382, -.036), (.970, .490, .230, .298, -.043),
        (.991, .276, .133, .157, -.047), (.996, .085, .041, .060, -.052),
    ]
    if human:
        # The chin leads the low contour. The mandibular angle and back of
        # the jaw turn upward and join the neck forward of the occiput.
        sections[:10] = [
            (-.068, .43, .277, .183, .029), (-.044, .53, .370, .209, .015),
            (-.006, .602, .422, .239, .011), (.044, .672, .438, .283, .010),
            (.100, .735, .446, .343, .005), (.160, .818, .452, .397, .005),
            (.219, .853, .458, .447, .007), (.273, .869, .462, .481, .007),
            (.322, .912, .467, .500, .005), (.367, .955, .475, .515, .004),
        ]
        jaw_span, chin_span = {'broad': (.955, 1.025), 'balanced': (1, 1.12),
                               'narrow': (1.08, 1.29)}[human]
        # Resolve the orbital hollow and the lip-to-chin turn without subdividing the vault.
        sections = [row for a, b in zip(sections, sections[1:]) for row in
                    ([a, tuple((l + r) * .5 for l, r in zip(a, b))] if .03 < a[0] < .72 else [a])] + sections[-1:]
    steps = HUMAN_MERIDIANS if human else 36
    rows = []
    for y, span, front, back, offset in sections:
        jaw_weight = bell(y, .18, .23)
        cheek_weight = bell(y, .45, .18)
        chin_weight = bell(y, .055, .085)
        crown_weight = bell(y, .9, .16)
        width = span * (1 + (jaw - 1) * jaw_weight + (cheeks - 1) * cheek_weight
                        + (chin - 1) * chin_weight + (crown - 1) * crown_weight)
        if human:
            width *= 1 + (jaw_span - 1) * bell(y, .221, .150) + (chin_span - 1) * bell(y, .057, .110)
        row = []
        for step in range(steps):
            theta = -step * 2 * pi / steps
            x = sin(theta) * .5 * width
            forward = cos(theta)
            z = offset + (-back * abs(forward) ** .85 if forward < 0 else front * forward ** .72)
            lift = 0
            if human:
                rear = max(0, -forward)
                lift = .211 * rear ** .78 * bell(y, -.035, .251)
                # Under the ear the ramus rises sharply; the chin stays forward of the throat.
                lift += .070 * bell(forward, -.015, .42) * bell(y, -.033, .122)
                x *= 1 - .065 * bell(y, .295, .115) * bell(forward, .62, .39)
                x *= 1 + .048 * bell(y, .149, .085) * bell(forward, .17, .26)
                lift -= .023 * bell(forward, .09, .30) * bell(y, .019, .135)
                x *= 1 + .077 * bell(forward, .31, .24) * bell(y, .181, .089)
                x *= 1 - .039 * bell(forward, -.05, .36) * bell(y, .281, .121)
                if human == 'broad':
                    x *= 1 - .036 * bell(forward, .17, .39) * bell(y, .31, .104)
            if forward > 0:
                u = abs(x) / width
                cheekbone = .048 * bell(u, .287, .154) * bell(y, .450 + .37 * (u - .22), .149)
                cheek_pad = .020 * bell(u, .16, .132) * bell(y, .365, .117)
                buccal_plane = -.013 * bell(u, .367, .122) * bell(y, .275 + .34 * (u - .29), .138)
                orbit_y = .576 + .10 * (u - .24)
                orbital_recess = -.070 * bell(u, .228, .116) * bell(y, orbit_y, .074)
                brow = .035 * bell(u, .224, .151) * bell(y, .674 + .072 * (u - .18), .066)
                chin_pad = .037 * bell(u, .025, .173) * bell(y, .093, .079)
                perioral = .032 * bell(u, .025, .215) * bell(y, .231, .109)
                philtrum = (-.012 * bell(u, 0, .036) + .011 * bell(u, .048, .034)) * bell(y, .301, .064)
                if human:
                    # The zygoma runs up and back from the lower orbit. The thin cheek
                    # slopes inward between it and the masseter at the angle of the jaw.
                    cheekbone = .066 * bell(u, .323, .121) * bell(y, .457 + .51 * (u - .26), .105)
                    cheek_pad = .023 * bell(u, .167, .088) * bell(y, .392, .110)
                    buccal_plane = -.045 * bell(u, .342, .114) * bell(y, .302 + .44 * (u - .31), .129)
                    orbital_recess = -.103 * bell(u, .218, .110) * bell(y, .547 + .12 * (u - .21), .074)
                    brow = .072 * bell(u, .207, .158) * bell(y, .642 + .17 * (u - .18), .066)
                    brow += .027 * bell(u, .211, .141) * bell(y, .477 + .11 * (u - .20), .043)
                    # The nasal bones emerge between the orbits and widen onto the maxilla.
                    radix = .039 * bell(u, .010, .089) * bell(y, .649, .110)
                    dorsum = .095 * bell(u, .013, .082) * bell(y, .454, .139)
                    sidewall = .039 * bell(u, .090, .070) * bell(y, .401, .086)
                    chin_pad = .058 * bell(u, .043, .190) * bell(y, .049, .080)
                    chin_pad -= .024 * bell(u, .01, .142) * bell(y, .118, .038)
                    perioral = .050 * bell(u, .020, .196) * bell(y, .224, .096)
                    perioral += .022 * bell(u, .008, .143) * bell(y, .173, .039)
                    philtrum = (-.018 * bell(u, 0, .032) + .016 * bell(u, .045, .033)) * bell(y, .297, .062)
                    z += forward * (radix + dorsum + sidewall)
                z += forward ** .45 * (cheekbone + cheek_pad + buccal_plane + orbital_recess
                                       + brow + chin_pad + perioral + philtrum)
            row.append((x, y + lift, z))
        rows.append(row)
    mold = Garment()
    swatches = [1] * (len(rows) - 1)
    if human:
        # A little warmth on the soft malar pad; the temple and socket turn cooler.
        swatches = []
        for row in rows[:-1]:
            colors = []
            for x, y, z in row:
                warmth = bell(abs(x), .272, .115) * bell(y, .419, .082)
                crease = bell(abs(x), .218, .118) * bell(y, .589, .052)
                colors.append(5 if z > .22 and warmth > .40 else 6 if z > .16 and crease > .46 else 1)
            swatches.append(colors)
    loft(mold, rows, swatches, (1, 1))
    return mold


def panel_rows(mesh, rows, swatch):
    stride = len(rows[0])
    faces, shades = [], []
    for row in range(len(rows) - 1):
        for col in range(stride - 1):
            start = row * stride + col
            faces.append((start, start + 1, start + 1 + stride, start + stride))
            shades.append(swatch(row, col))
    mesh.panel([p for row in rows for p in row], faces, shades)


def wayfarer_nose():
    """Transverse sections of the cartilage over the nasal bones already in the skull."""
    rows = []
    # Axial height, width, rounded tip, lateral ala and nostril vault.
    sections = [(-.46, .67, -.08, 0, 0), (-.425, .87, .19, .24, .09),
                (-.373, .96, .51, .34, .24), (-.306, 1.03, .72, .46, .27),
                (-.229, 1.05, .99, .57, .09), (-.144, .99, 1.10, .46, .016),
                (-.055, .89, 1.035, .20, 0), (.075, .79, .83, .075, 0),
                (.23, .76, .62, .018, 0), (.42, .70, .416, 0, 0),
                (.61, .67, .194, 0, 0), (.79, .72, .045, 0, 0), (.92, .75, -.032, 0, 0)]
    for y, w, ridge, wing, nostril in sections:
        row = []
        for i in range(-12, 13):
            u = i / 12
            tip = ridge * (1 - u * u) ** 1.23 * (1 - .075 * bell(abs(u), .54, .18))
            ala = wing * bell(abs(u), .73, .241) * (1 - u * u) ** .54
            z = tip + ala - nostril * bell(abs(u), .51, .18) - .030
            row.append((w * u * .5, y + .11 * abs(u) ** 1.5 * bell(y, -.39, .14), z))
        rows.append(row)
    mesh = Garment()
    panel_rows(mesh, rows, lambda r, c: 4 if r in (1, 2) and 4.5 < abs(c + .5 - 12) < 7.5 else 1)
    return mesh


def nose(*, human=False):
    # The bridge returns gradually into the forehead. The tip and alae
    # project independently, with a curved underside and two recessed nostrils.
    sections = [
        (-.52, .61, -.05, 0, 0), (-.46, .75, .13, .10, 0),
        (-.38, .94, .30, .27, .057), (-.29, 1, .57, .34, .137),
        (-.21, 1, .77, .33, .054), (-.12, .95, .97, .23, 0),
        (-.042, .84, 1, .09, 0), (.06, .77, .91, .03, 0),
        (.17, .73, .76, 0, 0), (.32, .685, .57, 0, 0),
        (.48, .698, .38, 0, 0), (.63, .735, .20, 0, 0),
        (.78, .80, .060, 0, 0), (.90, .87, -.04, 0, 0),
    ]
    if human:
        # Round the tip over the alae; the nasion falls back between the eyes.
        sections[2:13] = [
            (-.38, .94, .31, .29, .057), (-.29, 1, .59, .37, .137),
            (-.21, .99, .79, .35, .054), (-.12, .94, .92, .25, 0),
            (-.042, .84, .94, .11, 0), (.06, .77, .86, .04, 0),
            (.17, .72, .70, 0, 0), (.32, .66, .49, 0, 0),
            (.48, .63, .28, 0, 0), (.63, .65, .115, 0, 0),
            (.78, .72, .025, 0, 0),
        ]
    u_values = [-1, -.89, -.78, -.66, -.55, -.44, -.29, -.15, 0, .15, .29, .44, .55, .66, .78, .89, 1]
    rows = []
    for y, breadth, tip, ala, hollow in sections:
        row = []
        for u in u_values:
            edge = (1 - u * u) ** 1.25
            depth = tip * edge + ala * bell(abs(u), .68, .18) * edge
            depth -= hollow * bell(abs(u), .57, .14)
            row.append((u * .5 * breadth, y, depth - .023))
        rows.append(row)
    half = len(u_values) // 2
    mold = Garment()
    panel_rows(mold, rows, lambda row, col: 4 if row == 2 and abs(col + .5 - half) == 4.5 else 1)
    return mold


# Corner lift, side-to-side skew, center opening, upper fullness, lower fullness.
MOUTHS = [
    (.035, 0, .055, .121, .145), (.224, .01, .081, .105, .146),
    (-.056, 0, .101, .214, .201), (.29, 0, .285, .077, .126),
    (-.20, 0, .084, .122, .185), (.09, 0, .40, .107, .121),
    (.13, .195, .111, .119, .170), (-.126, .045, .124, .105, .163),
]


def lips(style, teeth=False):
    corner, skew, opening, upper, lower = MOUTHS[style]
    opening *= .76 if style not in (3, 5) else 1
    if teeth:
        opening = max(opening, .285)
    columns = [i / 8 for i in range(-8, 9)]

    def shape(u):
        span = abs(u)
        fade = max(.022, (1 - span * span) ** .88)
        seam = corner * span ** 1.7 + skew * u - .024 * bell(span, .64, .26)
        roll = fade * (.57 + .43 * (1 - span) ** .62)
        cupid = .92 + .17 * bell(span, .29, .20) - .12 * bell(span, 0, .15)
        return fade, seam, roll, cupid

    def lip_row(sign, t, projection):
        row = []
        for u in columns:
            fade, seam, roll, cupid = shape(u)
            fullness = upper * cupid if sign > 0 else lower
            y = seam + sign * (opening * fade * .5 + fullness * roll * t)
            z = fade * projection - abs(u) ** 4 * .055
            row.append((u * .5, y, z))
        return row

    # One skin surface wraps into and away from the central seam.
    lower_roll = [(1.76, -.04), (1.28, .055), (.93, .20), (.62, .36), (.30, .35), (0, .235)]
    upper_roll = [(0, .25), (.29, .33), (.62, .36), (.96, .23), (1.36, .063), (1.89, -.04)]
    rows = [lip_row(-1, t, z) for t, z in lower_roll] + [lip_row(1, t, z) for t, z in upper_roll]
    swatches = [3, 3, 6, 2, 0, 4, 0, 1, 6, 3, 3]
    mold = Garment()
    panel_rows(mold, rows, lambda row, col: swatches[row] if 1 <= col < len(columns) - 2 else 3)

    if teeth or style in (3, 5):
        enamel = []
        for v in (-.053, .35):
            row = []
            for u in columns[2:-2]:
                fade, seam, _, _ = shape(u)
                row.append((u * .5, seam + v * fade * opening, fade * .244 + .052))
            enamel.append(row)
        panel_rows(mold, enamel, lambda row, col: 5)
    return mold


def muzzle():
    # Broad bridge, rounded snout and a flattened lower edge for the mouth.
    sections = [
        (-.52, .63, -.02, 0), (-.44, .82, .28, 0), (-.30, .95, .77, 0),
        (-.15, 1, .96, 0), (.02, 1, 1, .03), (.16, .94, 1.01, .10),
        (.30, .84, .89, .20), (.42, .70, .68, .12), (.54, .57, .41, 0),
        (.66, .53, .16, 0), (.73, .53, -.02, 0),
    ]
    rows = []
    stride = 16
    for y, w, depth, nostril in sections:
        row = []
        for i in range(stride + 1):
            u = 2 * i / stride - 1
            z = depth * (1 - u * u) ** .56 - nostril * bell(abs(u), .55, .15)
            row.append((u * .5 * w, y, z))
        rows.append(row)
    mold = Garment()
    panel_rows(mold, rows,
               lambda row, col: 4 if row == 6 and abs(col + .5 - stride / 2) in (3.5, 4.5, 5.5) else 1)
    return mold


def ear():
    # A concha below a continuous padded rim with a small lower lobe.
    outline = [(.18, -.50), (.43, -.36), (.48, -.11), (.46, .19), (.34, .40),
               (.095, .50), (-.20, .45), (-.34, .27), (-.39, -.02), (-.27, -.29), (-.06, -.45)]
    rows = []
    for spread, shift, height, depth in [(.74, -.12, 0, -.37), (1.0, 0, 0, -.14),
                                         (.87, .018, .01, .18), (.62, .018, .01, .23),
                                         (.33, -.025, -.019, .07), (.13, -.066, -.052, .031)]:
        rows.append([(x * spread + shift, y * spread + height, depth - x * .51 + y * .17)
                     for x, y in outline])
    mold = Garment()
    stride = len(outline)
    faces, colors = [tuple(reversed(range(stride)))], [0]
    for row, color in enumerate([1, 1, 1, 3, 0]):
        for i in range(stride):
            a = row * stride + i
            b = row * stride + (i + 1) % stride
            faces.append((a, b, b + stride, a + stride))
            colors.append(color)
    faces.append(tuple(range((len(rows) - 1) * stride, len(rows) * stride)))
    mold.panel([point for row in rows for point in row], faces, [*colors, 4])
    return mold


def neck(*, human=False):
    mold = Garment()
    rings = [(-.50, 1, .86, -.010), (-.34, .97, .94, -.019), (-.03, .83, .92, -.026),
             (.26, .77, .92, -.038), (.50, .82, .99, -.065)]
    if human:
        rings = [(-.50, 1, .86, -.010), (-.34, .96, .95, -.019), (-.10, .86, .95, -.026),
                 (.13, .80, .94, -.036), (.32, .76, .88, -.031), (.50, .69, .74, -.021)]
    steps = 20
    rows = [[(-sin(i * 2 * pi / steps) * w / 2, y, cos(i * 2 * pi / steps) * d / 2 + shift)
             for i in range(steps)] for y, w, d, shift in rings]
    loft(mold, rows, [1] * (len(rows) - 1), (1, 1))
    return mold
