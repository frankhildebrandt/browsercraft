"""Original head sculpts for the reef folk and ember scales."""

from math import cos, pi, sin

from face_meshes import bell, panel_rows
from footwear_meshes import loft
from wardrobe_meshes import Garment


def coastal_skull(*, scale=False):
    # Height, half breadth, front depth and nape. The jaw rises behind the cheek.
    reef = [
        (-.040, .216, .294, .18), (-.019, .257, .362, .223), (.023, .313, .406, .267),
        (.078, .360, .427, .324), (.134, .395, .431, .375), (.190, .421, .438, .42),
        (.246, .440, .444, .467), (.302, .46, .446, .497), (.36, .48, .453, .512),
        (.420, .488, .460, .527), (.477, .497, .473, .537), (.530, .494, .483, .534),
        (.584, .478, .487, .531), (.639, .468, .492, .528), (.695, .474, .498, .517),
        (.75, .474, .489, .499), (.805, .454, .457, .468), (.86, .419, .409, .425),
        (.908, .359, .344, .375), (.949, .279, .258, .295), (.977, .174, .164, .208),
        (.992, .068, .056, .096),
    ]
    lizard = [
        (-.050, .17, .389, .172), (-.020, .277, .55, .226), (.024, .355, .652, .288),
        (.071, .407, .704, .347), (.121, .446, .742, .408), (.171, .465, .768, .449),
        (.224, .474, .779, .479), (.271, .481, .795, .497), (.321, .488, .793, .515),
        (.371, .492, .769, .531), (.424, .491, .708, .545), (.481, .486, .623, .546),
        (.538, .485, .550, .547), (.592, .483, .516, .534), (.645, .483, .497, .527),
        (.697, .489, .477, .515), (.751, .481, .455, .487), (.809, .456, .419, .455),
        (.865, .406, .363, .415), (.918, .329, .285, .360), (.961, .229, .194, .273),
        (.990, .083, .072, .125),
    ]
    steps = 40
    angles = [(sin(-2 * pi * i / steps), cos(-2 * pi * i / steps)) for i in range(steps)]
    rows = []
    for y, radius, front, back in lizard if scale else reef:
        row = []
        for s, c in angles:
            x = radius * s
            u = abs(x)
            lift = (.221 if scale else .171) * max(0, -c) ** .75 * bell(y, -.037, .24)
            lift += (.093 if scale else .043) * bell(c, .03, .41) * bell(y, 0, .141)
            if c > 0:
                if scale:
                    # The snout widens back into the jaw. Its uninterrupted roof passes
                    # below the eyes, and the outside edge turns toward the cheek shield.
                    jaw = bell(y, .229, .190)
                    orbit = -.118 * bell(u, .266, .103) * bell(y, .588, .082)
                    brow = .076 * bell(u, .264, .138) * bell(y, .687, .077)
                    cheek = .060 * bell(u, .375, .125) * bell(y, .378, .141)
                    z = front * c ** (.76 - .21 * jaw) + c ** .4 * (orbit + brow + cheek)
                else:
                    orbit = -.088 * bell(u, .229, .105) * bell(y, .568, .083)
                    brow = .046 * bell(u, .208, .133) * bell(y, .668, .086)
                    cheek = .059 * bell(u, .305, .138) * bell(y, .475, .116)
                    chin = .021 * bell(u, 0, .145) * bell(y, .081, .073)
                    lip = .025 * bell(u, .04, .134) * bell(y, .235, .071)
                    z = front * c ** .75 + c ** .43 * (orbit + brow + cheek + chin + lip)
            else:
                z = -back * abs(c) ** .89
            row.append((x, y + lift, z))
        rows.append(row)
    mesh = Garment()
    loft(mesh, rows, [1] * (len(rows) - 1), (1, 1))
    return mesh


def reef_gills():
    # Three overlapping shells. Each trailing edge curls under to a narrow slit.
    mesh = Garment()
    across = [1 - i / 7 for i in range(15)]
    for y, behind, span, rise in ((.372, -.175, .356, .080), (.284, -.131, .331, .074),
                                  (.206, -.069, .287, .063)):
        rows = []
        for t, lift in ((0, -.012), (.17, .019), (.36, .037), (.56, .057), (.74, .074),
                        (.88, .077), (.97, .062), (1, .045), (.985, .006), (.960, -.014)):
            row = []
            for v in across:
                taper = .04 + .96 * sin(pi * (.045 + .91 * t)) ** .67
                z = behind + span * (1 - t) + .047 * v * taper * (1 - .55 * t)
                up = y + .102 * t - .043 * sin(pi * t) + v * rise * taper
                outward = lift * (1 - .71 * abs(v) ** 2) - .017 * abs(v) ** 4
                row.append((outward, up, z))
            rows.append(row)
        panel_rows(mesh, rows, lambda r, c: 4 if r >= 7 else 2 if r == 5 and 2 < c < 12 else 1)
    return mesh


def reef_fin():
    # Branching raised ribs grow together at the root, then separate into the web.
    mesh = Garment()
    across = [i / 48 for i in range(49)]
    length = (0, .11, .23, .37, .50, .62, .73, .81, .88, .94, 1)
    rows = []
    for t in length:
        row = []
        for v in across:
            edge = .65 + .35 * sin(pi * (.10 + .80 * v)) + .13 * bell(v, .07, .14) + .12 * bell(v, .88, .082)
            spread = .115 + .885 * t ** .88
            rise = .20 * t + (.57 - 1.16 * v) * spread + .15 * t * (1 - v) ** 3
            branches = 0
            for ray in (.06, .28, .51, .73, .92):
                split = max(0, t - .44)
                branches += bell(v, ray - .081 * split, .018)
                branches += .77 * min(1, split * 5) * bell(v, ray + .106 * split, .017)
            web = .129 * sin(pi * t) * sin(pi * v) - .70 * t ** 1.38 + .12 * v * t
            ridge = .180 * sin(pi * (.12 + .76 * t)) * branches
            scallop = .026 * cos(10 * pi * v) * t ** 3
            row.append((-.14 + t * (edge + scallop), rise, web + ridge))
        rows.append(row)
    panel_rows(mesh, rows, lambda r, c: 2 if r == 0 else 3 if r == len(rows) - 2 else 1)
    # The back has its own shallow camber and closes at the edges of the web.
    back = []
    for i, row in enumerate(rows):
        t = length[i]
        back.append([(x, y, z - .16 * (.17 + sin(pi * t)) * (.05 + sin(pi * v)))
                     for (x, y, z), v in zip(row, across)])
    panel_rows(mesh, [list(reversed(row)) for row in back], lambda r, c: 0)
    edges = [[*rows[0], *[row[-1] for row in rows[1:-1]], *reversed(rows[-1]),
              *[row[0] for row in rows[-2:0:-1]]],
             [*back[0], *[row[-1] for row in back[1:-1]], *reversed(back[-1]),
              *[row[0] for row in back[-2:0:-1]]]]
    mesh.panel([*edges[0], *edges[1]], [
        (i, i + 1, i + 1 + len(edges[0]), i + len(edges[0])) for i in range(len(edges[0]) - 1)
    ] + [(len(edges[0]) - 1, 0, len(edges[0]), len(edges[0]) * 2 - 1)], [0] * len(edges[0]))
    return mesh


def scale_nostril():
    mesh = Garment()
    rings = []
    steps = 20
    for size, lift in ((1, -.10), (.83, .25), (.65, .37), (.50, .28), (.36, .09), (.18, .07)):
        points = []
        for i in range(steps):
            a = 2 * pi * i / steps
            u, v = .55 * cos(a), .41 * sin(a)
            points.append((size * (u - .45 * v), size * (v + .26 * u), lift))
        rings.append(points)
    faces, colors = [], []
    for i, color in enumerate((1, 2, 1, 4, 4)):
        for j in range(steps):
            a, b = i * steps + j, i * steps + (j + 1) % steps
            faces.append((a, b, b + steps, a + steps))
            colors.append(color)
    faces.append(tuple(range((len(rings) - 1) * steps, len(rings) * steps)))
    mesh.panel([p for row in rings for p in row], faces, [*colors, 4])
    return mesh


def scale_shields():
    # Broad flattened scales below the tympanum, tapering toward the lip.
    mesh = Garment()
    shields = [
        (.255, -.073, .151, .199, .034, 2),
        (.311, .105, .100, .119, .017, 1),
        (.417, -.093, .058, .080, .011, 0),
    ]
    steps = 18
    for y, z, h, d, dome, color in shields:
        rings = []
        for scale, relief in ((1, -.015), (.91, .005), (.79, dome * .68), (.58, dome * .95),
                              (.34, dome), (.129, dome * .97)):
            ring = []
            for i in range(steps):
                a = 2 * pi * i / steps
                u, v = cos(a), sin(a)
                ring.append((relief, y + scale * h * (.84 * u + .25 * v),
                             z + scale * d * (v + .13 * u) * (1 + .12 * u)))
            rings.append(ring)
        faces, colors = [], []
        for i, swatch in enumerate((0, 0, color, color, color)):
            for j in range(steps):
                a, b = i * steps + j, i * steps + (j + 1) % steps
                faces.append((a, b, b + steps, a + steps))
                colors.append(swatch)
        faces.append(tuple(range((len(rings) - 1) * steps, len(rings) * steps)))
        mesh.panel([p for ring in rings for p in ring], faces, [*colors, color])
    return mesh


def scale_rostral():
    # A handful of broad, shallow scutes sit on the continuous nose bridge.
    mesh = Garment()
    scutes = (
        (0, .355, .061, .040, .28),
        (0, .451, .077, .056, .26),
        (-.048, .548, .047, .058, .19),
        (.048, .548, .047, .058, .19),
    )
    for x, y, width, height, dome in scutes:
        steps = 16
        rows = []
        for factor, z in ((1, -.07), (.84, .075), (.66, dome * .81), (.38, dome), (.12, dome)):
            row = []
            for i in range(steps):
                a = i * 2 * pi / steps
                u, v = cos(a), sin(a)
                row.append((x + factor * width * u * (1 - .20 * v),
                            y + factor * height * v, z))
            rows.append(row)
        faces, colors = [], []
        for r, color in enumerate((1, 3, 1, 1)):
            for i in range(steps):
                a, b = r * steps + i, r * steps + (i + 1) % steps
                faces.append((a, b, b + steps, a + steps))
                colors.append(color)
        faces.append(tuple(range((len(rows) - 1) * steps, len(rows) * steps)))
        mesh.panel([p for row in rows for p in row], faces, [*colors, 1])
    return mesh


def scale_crest(*, nape_only=False):
    mesh = Garment()
    # Roots are partially embedded along the nape. Each tip points farther back.
    spikes = (
        (.902, -.286, .192, .208, .112), (.813, -.385, .176, .237, .103),
        (.717, -.462, .147, .229, .094), (.617, -.490, .105, .209, .087),
        (.493, -.494, .080, .174, .077), (.365, -.475, .058, .139, .069),
        (.253, -.411, .040, .115, .064),
    )
    for y, z, h, reach, base in spikes[3:] if nape_only else spikes:
        rows = []
        for t, breadth in ((0, 1), (.18, .86), (.38, .70), (.57, .53), (.74, .34), (.89, .18), (1, .064)):
            cy = y + h * (1.31 * t - .34 * t * t)
            cz = z - reach * t ** 1.16
            rows.append([(base * breadth * .41 * sin(-2 * pi * i / 12), cy,
                          cz + base * breadth * (.86 + .14 * (1 - t)) * cos(-2 * pi * i / 12)) for i in range(12)])
        loft(mesh, rows, [0, 1, 1, 1, 2, 2], (0, 2))
    return mesh
