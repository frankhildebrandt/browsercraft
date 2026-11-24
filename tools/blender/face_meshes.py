"""Original portrait forms, in game coordinates (+Y up, +Z forward)."""

from math import cos, exp, pi, sin

from footwear_meshes import loft
from wardrobe_meshes import Garment


def bell(x, center, spread):
    return exp(-((x - center) / spread) ** 2)


def skull(jaw=1, cheeks=1, chin=1, crown=1):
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
    steps = 36
    rows = []
    for y, span, front, back, offset in sections:
        jaw_weight = bell(y, .18, .23)
        cheek_weight = bell(y, .45, .18)
        chin_weight = bell(y, .055, .085)
        crown_weight = bell(y, .9, .16)
        width = span * (1 + (jaw - 1) * jaw_weight + (cheeks - 1) * cheek_weight
                        + (chin - 1) * chin_weight + (crown - 1) * crown_weight)
        row = []
        for step in range(steps):
            theta = -step * 2 * pi / steps
            x = sin(theta) * .5 * width
            forward = cos(theta)
            z = offset + (-back * abs(forward) ** .85 if forward < 0 else front * forward ** .72)
            if forward > 0:
                u = abs(x) / width
                cheekbone = .066 * bell(u, .30, .169) * bell(y, .456 + .10 * (u - .27), .115)
                buccal_plane = -.023 * bell(u, .33, .136) * bell(y, .274 + .13 * u, .092)
                orbital_recess = -.055 * bell(u, .227, .141) * bell(y, .570, .061)
                brow = .040 * bell(u, .237, .186) * bell(y, .686, .062)
                chin_pad = .037 * bell(u, .025, .173) * bell(y, .093, .079)
                perioral = .031 * bell(u, .025, .224) * bell(y, .228, .096)
                philtrum = (-.012 * bell(u, 0, .036) + .009 * bell(u, .044, .032)) * bell(y, .305, .035)
                z += forward ** .45 * (cheekbone + buccal_plane + orbital_recess + brow + chin_pad + perioral + philtrum)
            row.append((x, y, z))
        rows.append(row)
    mold = Garment()
    loft(mold, rows, [1] * (len(rows) - 1), (1, 1))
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


def nose():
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
    if teeth:
        opening = max(opening, .285)
    columns = [i / 8 for i in range(-8, 9)]

    def shape(u):
        span = abs(u)
        fade = max(.015, (1 - span * span) ** .74)
        seam = corner * span ** 1.65 + skew * u - .047 * bell(span, .64, .23)
        roll = fade * (.57 + .43 * (1 - span) ** .62)
        cupid = .86 + .25 * bell(span, .29, .20) - .17 * bell(span, 0, .15)
        return fade, seam, roll, cupid

    mold = Garment()
    for sign, fullness in [(-1, lower), (1, upper)]:
        rows = []
        positions = [.0, .22, .47, .70, .89, 1.]
        for t in positions if sign > 0 else reversed(positions):
            row = []
            for u in columns:
                fade, seam, roll, cupid = shape(u)
                opening_edge = sign * opening * fade / 2
                bow = cupid if sign > 0 else 1
                y = seam + opening_edge + sign * fullness * roll * bow * t
                z = fade * (.60 * (1 - t) + .46 * sin(pi * t)) - .10 * t
                row.append((u * .5, y, z))
            rows.append(row)
        swatches = [0, 1, 1, 0, 3] if sign > 0 else [3, 0, 2, 2, 0]
        panel_rows(mold, rows, lambda row, col: swatches[row])

    def inner(u, v):
        fade, seam, _, _ = shape(u)
        return (u * .5, seam + v * fade * opening, fade * .43 + .008)

    panel_rows(mold, [[inner(u, v) for u in columns] for v in (-.5, .5)],
               lambda row, col: 4)
    if teeth or style in (3, 5):
        rows = [[(u * .5, y, z + .075) for u in columns[2:-2] for _, y, z in [inner(u, v)]]
                for v in (-.048, .311)]
        panel_rows(mold, rows, lambda row, col: 5)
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


def neck():
    mold = Garment()
    rings = [(-.50, 1, .86, -.010), (-.34, .97, .94, -.019), (-.03, .83, .92, -.026),
             (.26, .77, .92, -.038), (.50, .82, .99, -.065)]
    steps = 20
    rows = [[(-sin(i * 2 * pi / steps) * w / 2, y, cos(i * 2 * pi / steps) * d / 2 + shift)
             for i in range(steps)] for y, w, d, shift in rings]
    loft(mold, rows, [1] * (len(rows) - 1), (1, 1))
    return mold
