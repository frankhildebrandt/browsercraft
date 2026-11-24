"""Original cloth and plate constructions in head-joint space, facing +Z."""

from math import cos, pi, sin

from footwear_meshes import cord
from wardrobe_meshes import Garment

SHADOW, BASE, LIGHT, ACCENT, TRIM = range(5)

# The face opening is wider at the temples and tapers toward the chin.
FACE = [
    (0, .873, .609), (.228, .851, .580), (.380, .761, .511), (.448, .605, .405),
    (.451, .421, .373), (.386, .251, .414), (.315, .087, .454), (.200, -.041, .467),
    (0, -.073, .474), (-.200, -.041, .467), (-.315, .087, .454), (-.386, .251, .414),
    (-.451, .421, .373), (-.448, .605, .405), (-.380, .761, .511), (-.228, .851, .580),
]


def panels(mesh, rows, color, *, wrap=False, flip=False, gaps=frozenset(), depth=0):
    """Join draped sections, optionally giving a plate thickness around every opening."""
    count = len(rows[0])
    points = [point for row in rows for point in row]
    faces, colors = [], []
    for row in range(len(rows) - 1):
        for col in range(count if wrap else count - 1):
            if (row, col) in gaps:
                continue
            a, b = row * count + col, row * count + (col + 1) % count
            face = (a, b, b + count, a + count)
            faces.append(tuple(reversed(face)) if flip else face)
            colors.append(color(row, col))
    if depth:
        outer = len(points)
        points += [(x * (1 - depth), y - depth * .11, z * (1 - depth) - depth * .32) for x, y, z in points]
        edges = {(a, b) for face in faces for a, b in zip(face, (*face[1:], face[0]))}
        walls = [(b, a, outer + a, outer + b) for a, b in sorted(edges) if (b, a) not in edges]
        faces += [tuple(outer + i for i in reversed(face)) for face in faces] + walls
        colors += [SHADOW] * (len(faces) - len(colors))
    mesh.panel(points, faces, colors)


def seam(mesh, path, width, color):
    for a, b in zip(path, path[1:]):
        cord(mesh, a, b, width, color)


def badge(mesh, y, z, width, height):
    outline = [(-.5, -.27), (-.36, -.5), (.36, -.5), (.5, -.27),
               (.5, .27), (.36, .5), (-.36, .5), (-.5, .27)]
    n = len(outline)
    points = [(x * width * 1.13, y + v * height * 1.19, z - .073 - .19 * abs(x))
              for x, v in outline]
    points += [(x * width, y + v * height, z) for x, v in outline]
    walls = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    mesh.panel(points, [*walls, tuple(range(n, 2 * n))], [BASE] * n + [SHADOW])


def hood(kind='regular'):
    mesh = Garment()
    # Rolled face hem, a full wrap at the temples, then two converging seams at the nape.
    profiles = [
        (.992, .992, .006, -.052, .00),
        (.986, .990, .003, -.008, .00),
        (1.038, 1.045, .005, .013, .00),
        (1.115, 1.185, .029, -.066, .06),
        (1.248, 1.244, .053, -.285, .095),
        (1.286, 1.183, .037, -.578, .09),
        (1.174, 1.217, .043, -.894, .055),
        (.963, 1.017, .055, -1.094, .033),
        (.608, .691, .016, -1.139, .025),
        (.075, .135, -.045, -1.172, .00),
    ]
    rows = []
    for index, (span, rise, lift, sweep, folds) in enumerate(profiles):
        row = []
        for j, (x, y, z) in enumerate(FACE):
            angle = 2 * pi * j / len(FACE)
            ripple = sin(3 * angle + .47) * folds
            px = x * (span + ripple) + .012 * sin(index * .78) * folds * 12
            py = .43 + (y - .43) * rise + lift + .12 * ripple
            pz = z + sweep + (z - .48) * folds - ripple * .15
            if index >= 3:
                # Give the crown and temple panels room over the skull and keep the face hem close.
                upper = max(0, (py - .63) / .46)
                px *= 1.035 + .16 * upper
                py += .103 * upper
                pz -= .09 * upper * max(0, min(1, (.44 - pz) / .46))
            row.append((px, py, pz))
        rows.append(row)
    gaps = {
        'ears': {(r, j) for r in (3, 4) for j in (3, 12)},
        'horns': {(r, j) for r in (4, 5) for j in (1, 2, 13, 14)},
        'buffalo': {(4, 2), (4, 13)},
    }.get(kind, set())

    def color(row, col):
        if row < 3:
            return [SHADOW, TRIM, ACCENT][row]
        if col in (5, 7, 8, 10) and row in (4, 5, 6) or col in (0, 15) and row > 6:
            return SHADOW
        return LIGHT if col in (0, 1, 3, 6, 10, 14, 15) and row < 7 else BASE

    panels(mesh, rows, color, wrap=True, gaps=gaps)
    mesh.panel(rows[-1], [tuple(range(len(FACE)))], [SHADOW])
    # Reinforce the apertures with a folded binding along their actual edges.
    if gaps:
        edges = set()
        for r, j in gaps:
            face = [(r, j), (r, j + 1), (r + 1, j + 1), (r + 1, j)]
            edges.update(zip(face, (*face[1:], face[0])))
        for a, b in sorted(edges):
            if (b, a) not in edges:
                seam(mesh, [rows[a[0]][a[1]], rows[b[0]][b[1]]], .010, ACCENT)
    for j in (0, 6, 10):
        path = [tuple(value + off for value, off in zip(row[j], (0, .006, -.006))) for row in rows[5:9]]
        seam(mesh, path, .004, ACCENT)
    badge(mesh, .910, .632, .296, .069)
    return mesh


def neck_wrap():
    mesh = Garment()
    angles = [i * 2 * pi / 18 for i in range(18)]
    rows = []
    for index, (y, w, d) in enumerate([
        (-.048, .284, .341), (-.076, .317, .383), (-.130, .328, .390),
        (-.177, .367, .408), (-.237, .453, .442), (-.268, .465, .449), (-.287, .436, .425),
    ]):
        row = []
        for angle in angles:
            roll = sin(angle * 3 + index * .35)
            row.append((sin(angle) * (w + roll * .024),
                        y - max(0, cos(angle)) * .027 + roll * .014,
                        cos(angle) * (d + roll * .027) - .03))
        rows.append(row)
    panels(mesh, rows, lambda r, c: [SHADOW, LIGHT, BASE, LIGHT, ACCENT, TRIM][r], wrap=True, flip=True, depth=.027)
    # Overlapping throat closure, diagonal across the lower gusset.
    angles = [-1.11, -.85, -.56, -.22, .16, .51, .83, 1.10]
    folded = []
    for row, (height, radius) in enumerate([(-.079, .40), (-.105, .435), (-.145, .443), (-.174, .425)]):
        folded.append([(sin(a) * (.32 + row * .018), height - a * .066 + .014 * sin(a * 5),
                        cos(a) * radius + .037) for a in angles])
    panels(mesh, folded, lambda r, c: [LIGHT, BASE, TRIM][r], flip=True, depth=.035)
    # Reinforced central clasp for the trailing overlap.
    cord(mesh, (-.172, -.144, .416), (-.172, -.144, .453), .052, ACCENT)
    cord(mesh, (-.172, -.144, .450), (-.172, -.144, .461), .030, TRIM)
    return mesh


def crown(horned=False, *, buffalo=False):
    mesh = Garment()
    angles = [i * 2 * pi / 24 for i in range(24)]
    rows = []
    for row, (y, rx, rz, skirt, offset) in enumerate([
        (.687, .539, .582, .106, -.014), (.716, .557, .606, .106, -.018),
        (.783, .566, .609, .075, -.020), (.900, .541, .578, .055, -.022),
        (.997, .464, .488, .033, -.034), (1.080, .356, .376, .014, -.055),
        (1.131, .214, .236, .009, -.064), (1.151, .087, .098, 0, -.068),
    ]):
        rows.append([(sin(t) * rx, y - (1 - cos(t)) * skirt + .007 * abs(sin(3 * t)),
                      cos(t) * rz + offset) for t in angles])
    # Leave exit slots at the temples when this shell is fitted to a horned folk.
    if buffalo:
        gaps = {(1, j) for j in (4, 5, 18, 19)}
    else:
        gaps = {(r, j) for r in (2, 3, 4) for j in (3, 4, 5, 6, 17, 18, 19, 20)} if horned else set()
    def color(r, j):
        if r == 0:
            return TRIM
        if j in (0, 5, 11, 12, 18, 23):
            return LIGHT
        return SHADOW if (j in (8, 9, 14, 15) and r < 4) else BASE

    panels(mesh, rows, color, wrap=True, gaps=gaps, depth=.041)
    mesh.panel(rows[-1], [tuple(range(len(angles)))], [LIGHT])
    if buffalo:
        for j in (4, 20):
            seam(mesh, [rows[r][j] for r in (1, 2)], .010, TRIM)
    elif horned:
        for j in (3, 20):
            seam(mesh, [rows[r][j] for r in (2, 3, 4, 5)], .011, TRIM)
    else:
        for j in (0, 12):
            seam(mesh, [(x, y + .010, z + (1 if j == 0 else -1) * .01) for x, y, z in
                        (row[j] for row in rows[2:])], .011, LIGHT)
    badge(mesh, .747, .628, .303, .090)
    return mesh


def helmet_fittings():
    mesh = Garment()
    # Overlapping neck lames run around the nape and leave the center of the throat free.
    for index, (height, radius) in enumerate([(.25, .503), (.12, .489), (-.015, .461)]):
        start = .97 + index * .104
        angles = [start + i * (2 * pi - 2 * start) / 14 for i in range(15)]
        rows = [[(sin(t) * (radius + flare), height + y + .142 * cos(t),
                  cos(t) * (radius + flare + .058) - .026) for t in angles]
                for y, flare in [(.130, -.021), (.080, -.005), (.008, .033), (-.023, .017)]]
        panels(mesh, rows, lambda r, j: [BASE, BASE, LIGHT][r], flip=True, depth=.043)
    for side in (-1, 1):
        # With the visor raised these cheek pieces remain outside the jaw.
        rows = [[(side * x, y, z) for x, z in cross] for y, cross in [
            (.655, [(.553, .114), (.544, .270), (.427, .438)]),
            (.390, [(.551, .051), (.526, .276), (.391, .463)]),
            (.142, [(.481, -.002), (.450, .221), (.338, .394)]),
            (.080, [(.454, -.030), (.409, .194), (.318, .330)]),
        ]]
        panels(mesh, rows, lambda r, j: LIGHT if j == 0 else BASE, flip=side < 0, depth=.05)
        cord(mesh, (side * .534, .688, .104), (side * .578, .688, .104), .072, TRIM)
        cord(mesh, (side * .577, .688, .104), (side * .598, .688, .104), .040, SHADOW)
        cord(mesh, (side * .596, .688, .104), (side * .610, .688, .104), .017, LIGHT)
    return mesh


HINGE_Y, HINGE_Z = .688, .104
RAISE_ANGLE = 1.19


def visor():
    mesh = Garment()
    columns = [-1, -.82, -.59, -.42, -.32, -.19, 0, .19, .32, .42, .59, .82, 1]
    sections = [
        (.588, .536, .885, .198), (.549, .564, .920, .171),
        (.480, .559, .918, .145), (.382, .548, .902, .102),
        (.319, .528, .912, .155), (.255, .490, .919, .165),
        (.171, .452, .881, .175), (.004, .397, .755, .197),
    ]
    rows = [[(u * x, y - .067 * (1 - abs(u)) if r < 2 else y + .074 * abs(u),
              edge + (centre - edge) * (1 - abs(u) ** 3.2))
             for u in columns] for r, (y, x, centre, edge) in enumerate(sections)]
    ports = {(r, c) for r in (3, 5) for c in (2, 4, 7, 9)}
    def color(r, c):
        if r in (0, 6):
            return LIGHT
        if r == 4 and c in (5, 6):
            return ACCENT
        return SHADOW if c in (0, 11) else BASE
    panels(mesh, rows, color, flip=True, gaps=ports, depth=.039)
    for side in (-1, 1):
        # The cheek housing joins the moving face plate to the temple pin.
        latch = [(side * x, y, z) for x, y, z in [(.566, .521, .173), (.558, .649, .080), (.548, .706, .092),
                                                  (.534, .665, .148), (.529, .540, .296)]]
        panels(mesh, [latch, [(x, y - .045, z + .017) for x, y, z in latch]],
               lambda r, j: BASE if j < 2 else LIGHT, flip=side < 0, depth=.065)
    return mesh


def lift_visor(x, y, z):
    dy, dz = y - HINGE_Y, z - HINGE_Z
    return (x, HINGE_Y + cos(RAISE_ANGLE) * dy + sin(RAISE_ANGLE) * dz,
            HINGE_Z - sin(RAISE_ANGLE) * dy + cos(RAISE_ANGLE) * dz)
