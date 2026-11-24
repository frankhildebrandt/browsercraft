"""Original facial forms for the forest elves and the aurochs folk."""

from math import cos, hypot, pi, sin

from mathutils import Vector

from face_meshes import bell, panel_rows
from footwear_meshes import loft
from wardrobe_meshes import Garment


def auricle(outline, center, sweep):
    # A round outer helix leads to a recessed concha and a smaller inner ridge.
    cx, cy = center
    rings = [
        (.69, -.18, -.025, -.30), (.94, -.04, -.013, -.15), (1, 0, 0, .035),
        (.94, 0, .007, .247), (.79, -.008, .004, .279), (.65, -.020, -.005, .142),
        (.47, -.066, -.015, .078), (.28, -.095, -.021, .118), (.13, -.131, -.026, -.041),
    ]
    rows = []
    for scale, shift_x, shift_y, depth in rings:
        row = []
        for u, v in outline:
            x = cx + (u - cx) * scale + shift_x
            y = cy + (v - cy) * scale + shift_y
            z = depth * (.94 - .35 * max(0, x) ** 1.5) - sweep * x ** 2 + .115 * y
            row.append((x, y, z))
        rows.append(row)
    stride = len(outline)
    faces, swatches = [tuple(reversed(range(stride)))], [0]
    for layer, swatch in enumerate((0, 1, 1, 2, 2, 3, 3, 4)):
        for col in range(stride):
            a, b = layer * stride + col, layer * stride + (col + 1) % stride
            faces.append((a, b, b + stride, a + stride))
            swatches.append(swatch)
    faces.append(tuple(range((len(rows) - 1) * stride, len(rows) * stride)))
    mesh = Garment()
    mesh.panel([point for row in rows for point in row], faces, [*swatches, 4])
    return mesh


def elf_ear():
    # This is the right ear. The lower rim rolls into a small lobe at the jaw.
    outline = [
        (-.24, -.24), (-.13, -.37), (.015, -.412), (.17, -.382), (.34, -.262),
        (.52, -.064), (.70, .181), (.86, .446), (.97, .673), (1.02, .838),
        (1.025, .905), (.975, .891), (.879, .814), (.743, .695), (.575, .543),
        (.408, .409), (.24, .329), (.071, .319), (-.091, .254), (-.219, .129),
        (-.286, -.027), (-.281, -.150),
    ]
    return auricle(outline, (.231, .058), .40)


def ox_ear(*, broad=False):
    # Lower, swept to the sides, with a broad oval rather than a tall point.
    outline = [
        (-.20, -.15), (-.09, -.31), (.14, -.422), (.37, -.425), (.60, -.331),
        (.82, -.175), (.94, -.015), (.995, .105), (.929, .177), (.774, .222),
        (.54, .249), (.29, .231), (.086, .152), (-.099, .077), (-.216, -.018),
    ]
    if broad:
        outline = [(x, y - .59 * max(0, x) ** 1.4) for x, y in outline]
    return auricle(outline, (.32, -.221 if broad else -.117), .31 if broad else .28)


def ox_horn(*, broad=False):
    # The keratin grows from a thick base, sweeps laterally, then curls upward and forward.
    sections = [
        ((-.05, -.02, -.09), .238, .41), ((.015, .145, -.068), .248, .46),
        ((.14, .271, -.05), .238, .453), ((.326, .393, -.042), .202, .40),
        ((.50, .515, -.020), .164, .322), ((.635, .646, .035), .126, .245),
        ((.738, .784, .103), .090, .18), ((.818, .909, .191), .061, .125),
        ((.868, 1.018, .269), .036, .076), ((.887, 1.082, .313), .014, .028),
        ((.891, 1.102, .332), .006, .011),
    ]
    if broad:
        sections = [
            ((-.25, .11, -.10), .221, .49), ((-.13, .09, -.065), .237, .53),
            ((.08, .041, -.008), .237, .49), ((.35, -.05, -.06), .196, .402),
            ((.58, -.05, -.125), .158, .320), ((.76, .09, -.092), .123, .242),
            ((.84, .29, -.025), .093, .174), ((.82, .50, .089), .064, .107),
            ((.72, .68, .214), .037, .061), ((.56, .806, .32), .014, .026),
            ((.49, .834, .369), .005, .010),
        ]
    centers = [Vector(point) for point, _, _ in sections]
    rows = []
    for i, (center, (_, spread, depth)) in enumerate(zip(centers, sections, strict=True)):
        tangent = centers[min(i + 1, len(centers) - 1)] - centers[max(0, i - 1)]
        axis = Vector((tangent.y, -tangent.x, 0)).normalized()
        normal = axis.cross(tangent).normalized()
        rows.append([center + axis * (spread * cos(step * pi / 6)) + normal * (depth * sin(step * pi / 6))
                     for step in range(12)])
    mesh = Garment()
    loft(mesh, rows, [0, 1, 1, 2, 1, 2, 2, 3, 3, 3], (0, 3))
    return mesh


def ox_skull(*, broad=False):
    # Height, half-span, bridge/nose projection and depth at the back of the head.
    # Each loop continues through the jaw. The nose pad has no separate skin seam.
    sections = [
        (-.072, .210, .413, .198), (-.046, .260, .583, .251),
        (-.014, .293, .696, .293), (.023, .318, .771, .326),
        (.061, .337, .824, .370), (.094, .350, .854, .404),
        (.124, .357, .875, .425), (.152, .363, .904, .440),
        (.182, .368, .929, .454), (.209, .370, .944, .464),
        (.236, .371, .953, .473), (.263, .371, .952, .482),
        (.288, .372, .943, .489), (.315, .376, .915, .494),
        (.350, .382, .880, .500), (.396, .392, .828, .508),
        (.451, .414, .762, .515), (.510, .436, .693, .524),
        (.568, .455, .626, .531), (.622, .481, .570, .533),
        (.675, .480, .526, .532), (.730, .471, .489, .525),
        (.785, .453, .454, .514), (.845, .416, .411, .495),
        (.898, .361, .358, .454), (.943, .294, .281, .381),
        (.977, .205, .170, .265), (.998, .074, .057, .113),
    ]
    eye_x, eye_y = (.331, .639) if broad else (.342, .651)
    steps = 48

    def bowl(x_ratio, y):
        across = x_ratio - .585
        center_y = .274 + .19 * across - 1.32 * across ** 2
        return hypot(across / .167, (y - center_y) / .057)

    def tone(x_ratio, y, front):
        if front <= 0:
            return 0
        nostril = bowl(x_ratio, y)
        pad = hypot(x_ratio / .87, (y - .224) / .124)
        if nostril < .70:
            return 4
        if nostril < .96:
            return 5
        if nostril < 1.22 or pad < .95:
            return 3
        if pad < 1.12:
            return 2
        return 1 if y >= .70 and x_ratio < .56 else 0

    def angle(step):
        theta = -step * 2 * pi / steps
        return abs(sin(theta)), cos(theta)

    rows, tones = [], []
    for index, (y, span, projection, back) in enumerate(sections):
        if broad:
            span += .034 * bell(y, .73, .22) + .039 * bell(y, .34, .23)
            projection -= .091 * bell(y, .28, .27)
            projection += .033 * bell(y, .78, .14)
            back += .030 * bell(y, .48, .24)
        loop = []
        for step in range(steps):
            s, front = angle(step)
            x = span * sin(-step * 2 * pi / steps)
            if front > 0:
                # Broad alae and a solid bridge. The orbit sits outside the ridge.
                nasal_round = .76 + .32 * bell(y, .37, .29)
                z = projection * front ** nasal_round
                z += .019 * bell(s, .63, .25) * bell(y, .235, .082)
                z += .030 * bell(bowl(s, y), .98, .29) - .156 * bell(bowl(s, y), 0, .75)
                z -= .017 * bell(s, 0, .17) * bell(y, .175, .041)
                z -= .024 * bell(s, 0, .75) * bell(y, .134, .023)
                z -= .086 * bell(abs(x), eye_x, .104) * bell(y, eye_y, .091)
                z += .040 * bell(abs(x), eye_x, .133) * bell(y, eye_y + .099, .067)
                z += (.075 if broad else .046) * bell(s, .87, .20) * bell(y, .377, .150)
                z -= .043 * bell(s, .825, .15) * bell(y, .487 - .22 * (s - .65), .102)
            else:
                z = -back * abs(front) ** .88
            # The lower mandible rises toward the throat and behind the ear.
            lift = .124 * max(0, -front) ** .78 * bell(y, -.045, .25)
            loop.append((x, y + lift, z))
        rows.append(loop)
        if index + 1 < len(sections):
            middle_y = (y + sections[index + 1][0]) * .5
            tones.append([tone(s, middle_y, front) for s, front in (angle(step + .5) for step in range(steps))])
    mesh = Garment()
    loft(mesh, rows, tones, (0, 0))
    return mesh


def ox_lips(show_teeth=False):
    # The upper lip spans the entire pad. The lower lip rolls into the chin,
    # and both narrow into skin where the commissure meets the cheeks.
    columns = [i / 12 for i in range(-12, 13)]
    aperture = .125 if show_teeth else .049
    sections = [
        (-.388, -.076), (-.291, .091), (-.192, .285), (-.123 - .38 * aperture, .424),
        (-.06 - .66 * aperture, .365), (-aperture, .216), (aperture, .236),
        (.168, .311), (.239, .230), (.314, .082), (.396, -.076),
    ]
    rows = []
    for y, z in sections:
        row = []
        for u in columns:
            fade = max(.025, (1 - u * u) ** .74)
            seam = .043 * u * u - .018 * bell(abs(u), .61, .26)
            row.append((u / 2, y * fade + seam, z * fade - abs(u) ** 4 * .052))
        rows.append(row)
    swatches = [3, 3, 6, 2, 0, 4, 0, 6, 3, 3]
    mesh = Garment()
    panel_rows(mesh, rows, lambda row, col: swatches[row] if 1 <= col < len(columns) - 2 else 3)
    if show_teeth:
        enamel = [[(u * .5, y * (1 - u * u) ** .74, .254 * (1 - u * u) ** .74 + .012)
                   for u in columns[4:-4]] for y in (-.008, .094)]
        panel_rows(mesh, enamel, lambda row, col: 5)
    return mesh
