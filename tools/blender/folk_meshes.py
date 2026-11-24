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
        (-.28, -.23), (-.18, -.355), (-.027, -.400), (.15, -.371), (.34, -.262),
        (.52, -.064), (.70, .181), (.86, .446), (.97, .673), (1.02, .838),
        (1.025, .905), (.975, .891), (.879, .814), (.743, .695), (.575, .543),
        (.408, .409), (.24, .337), (.068, .340), (-.107, .283), (-.257, .157),
        (-.321, -.027), (-.319, -.140),
    ]
    mesh = auricle(outline, (.235, .058), .53)
    # The upper root fades into the temple and the lower lobe seats behind the cheek.
    mesh.points = [(x, y, z * (1 - .40 * bell(x, -.075, .31))
                    - .049 * bell(x, .04, .27) * bell(y, .084, .34)) for x, y, z in mesh.points]
    return mesh


def elf_skull(*, broad=False):
    # The upper cheek flares out under the outer eye. Lower down, the jaw
    # has its own turn in front of the ear and a rounded chin in front.
    sections = [
        (-.049, .245, .266, .188, .033), (-.027, .293, .349, .216, .022),
        (.003, .326, .404, .252, .012), (.042, .352, .435, .292, .006),
        (.081, .374, .444, .333, .003), (.126, .389, .445, .366, .001),
        (.171, .405, .450, .400, 0), (.215, .425, .458, .434, .004),
        (.265, .440, .462, .461, .005), (.318, .452, .463, .484, .006),
        (.370, .464, .466, .503, .007), (.424, .485, .473, .514, .004),
        (.477, .501, .477, .526, .002), (.526, .503, .475, .531, 0),
        (.575, .486, .474, .531, -.001), (.628, .478, .480, .527, -.003),
        (.678, .480, .496, .522, -.006), (.728, .484, .499, .514, -.009),
        (.781, .478, .493, .502, -.011), (.837, .449, .463, .478, -.018),
        (.887, .400, .401, .440, -.025), (.936, .329, .321, .372, -.033),
        (.970, .237, .233, .290, -.042), (.991, .133, .136, .155, -.048),
        (.998, .047, .052, .070, -.052),
    ]
    steps = 40
    angles = [(sin(-i * 2 * pi / steps), cos(-i * 2 * pi / steps)) for i in range(steps)]
    rows = []
    for y, span, front, back, offset in sections:
        if broad:
            span += .020 * bell(y, .118, .127) - .028 * bell(y, .217, .127) - .010 * bell(y, .49, .103)
            front -= .013 * bell(y, .079, .096)
        else:
            span += .028 * bell(y, .169, .113)
        loop = []
        for s, c in angles:
            x = s * span
            lift = .159 * max(0, -c) ** .76 * bell(y, -.027, .232)
            lift += .042 * bell(c, .06, .42) * bell(y, -.027, .147)
            x *= 1 + (.068 if broad else .061) * bell(c, .22, .26) * bell(y, .176, .100)
            x *= 1 + .028 * bell(c, .04, .36) * bell(y, .510, .135)
            z = offset + (front * c ** .73 if c > 0 else -back * abs(c) ** .88)
            if c > 0:
                u = abs(x)
                cheek_y = .431 + .49 * (u - .21)
                cheek = .054 * bell(u, .302, .144) * bell(y, cheek_y, .104)
                cheek += .017 * bell(u, .173, .118) * bell(y, .380, .126)
                cheek -= .021 * bell(u, .350, .125) * bell(y, .298 + .31 * (u - .23), .124)
                orbit = -.075 * bell(u, .224, .116) * bell(y, .552 + .17 * (u - .23), .071)
                brow = .025 * bell(u, .226, .142) * bell(y, .657 + .12 * (u - .23), .067)
                temple = .021 * bell(u, .423, .079) * bell(y, .593, .125)
                chin = .037 * bell(u, 0, .172) * bell(y, .080, .067)
                chin -= .019 * bell(u, 0, .142) * bell(y, .145, .034)
                mouth = .025 * bell(u, .024, .194) * bell(y, .216, .091)
                groove = (.011 * bell(u, .046, .028) - .017 * bell(u, 0, .032)) * bell(y, .269, .059)
                z += c ** .47 * (cheek + orbit + brow + temple + chin + mouth + groove)
            loop.append((x, y + lift, z))
        rows.append(loop)
    mesh = Garment()
    loft(mesh, rows, [1] * (len(rows) - 1), (1, 1))
    return mesh


def elf_nose():
    # The sidewalls and nasal root disappear into the continuous face plane.
    # The tip turns over the short columella, with separate recessed nostrils.
    sections = [
        (-.52, .68, -.046, 0), (-.46, .84, .131, .10), (-.398, .99, .292, .24),
        (-.327, 1.03, .535, .37), (-.258, 1.043, .747, .47), (-.184, .99, .871, .36),
        (-.101, .926, .926, .20), (-.017, .805, .922, .082), (.094, .726, .797, .023),
        (.215, .678, .654, 0), (.34, .65, .505, 0), (.477, .65, .334, 0),
        (.60, .691, .173, 0), (.719, .751, .062, 0), (.838, .811, -.039, 0),
    ]
    columns = [i / 12 for i in range(-12, 13)]
    rows = []
    for y, breadth, ridge, wings in sections:
        row = []
        for u in columns:
            edge = (1 - u * u) ** 1.48
            tip = ridge * edge
            ala = wings * bell(abs(u), .655, .24) * edge
            nostril = .146 * bell(abs(u), .535, .135) * bell(y, -.352, .059)
            row.append((.5 * breadth * u, y, tip + ala - nostril - .037))
        rows.append(row)

    mesh = Garment()
    panel_rows(mesh, rows, lambda r, c: 4 if r in (2, 3) and 5.5 < abs(c + .5 - 12) < 7.75 else 1)
    return mesh


def ox_ear(*, broad=False):
    # The rim folds forward around the ear canal and thickens toward the root.
    outline = [
        (-.30, -.13), (-.18, -.27), (.01, -.34), (.24, -.40), (.45, -.417),
        (.61, -.386), (.74, -.324), (.88, -.222), (.97, -.093), (.994, .012),
        (.942, .115), (.816, .189), (.66, .259), (.449, .283), (.237, .249),
        (.036, .178), (-.142, .113), (-.273, .014),
    ]
    if broad:
        outline = [(x, y - .62 * max(0, x) ** 1.38) for x, y in outline]
    else:
        outline = [(x, y + .15 * max(0, x)) for x, y in outline]
    ear = auricle(outline, (.282, -.212 if broad else -.073), .17 if broad else .20)
    ear.points = [(x, y, z + .16 * bell(x, .05, .23) * bell(y, -.16, .20) - .07 * x)
                  for x, y, z in ear.points]
    return ear


def ox_horn(*, broad=False):
    # The cattle horn springs from a compact oval root and tapers upward at the tip.
    sections = [
        ((.281, .851, .056), .072, .111), ((.328, .880, .053), .080, .135),
        ((.380, .897, .042), .077, .125), ((.431, .903, .027), .067, .108),
        ((.504, .905, .019), .057, .089), ((.578, .920, .021), .047, .071),
        ((.640, .953, .031), .038, .056), ((.692, .999, .049), .030, .043),
        ((.730, 1.060, .073), .021, .031), ((.752, 1.125, .100), .014, .020),
        ((.755, 1.177, .114), .008, .011), ((.750, 1.203, .125), .004, .006),
    ]
    if broad:
        # Mirrored bosses meet along the forehead. Each continues sideways as a
        # lower sweep and turns back in above the outer ear rim.
        sections = [
            ((.011, .899, .408), .091, .156), ((.050, .900, .414), .109, .176),
            ((.113, .897, .405), .125, .194), ((.183, .881, .390), .131, .200),
            ((.256, .846, .361), .132, .200), ((.326, .805, .330), .126, .190),
            ((.399, .765, .281), .111, .175), ((.482, .732, .220), .097, .148),
            ((.565, .722, .158), .083, .124), ((.647, .745, .112), .072, .101),
            ((.712, .799, .040), .059, .085), ((.763, .871, .029), .046, .069),
            ((.793, .965, .046), .035, .055), ((.793, 1.048, .070), .026, .042),
            ((.765, 1.124, .103), .018, .029), ((.721, 1.185, .126), .009, .014),
            ((.671, 1.222, .148), .004, .006),
        ]
    centers = [Vector(point) for point, _, _ in sections]
    rows, swatches, tones = [], [], []
    sides = 16
    for index, (center, (_, spread, depth)) in enumerate(zip(centers, sections, strict=True)):
        tangent = centers[min(index + 1, len(centers) - 1)] - centers[max(0, index - 1)]
        axis = Vector((tangent.y, -tangent.x, 0)).normalized()
        row = []
        for step in range(sides):
            angle = step * 2 * pi / sides
            cross, front = cos(angle), sin(angle)
            rib = (1 + .022 * cos(5 * angle + .54 * index)
                   + .027 * sin(2 * index + 2.6 * cross) * bell(center.x, .29, .31))
            # Broaden the forward face of the boss while leaving its rear edge oval.
            cheek = cross * (1 + .21 * max(front, 0)) if broad and index < 8 else cross
            point = center + axis * (spread * cheek * rib) + Vector((0, 0, depth * front * rib))
            if broad:
                point.x = max(.006 + .011 * max(front, 0), point.x)
            row.append(point)
            tones.append(1 + .070 * sin(3.7 * angle + index * 1.9) + .024 * cos(7 * angle - 1.2 * index))
        rows.append(row)
        if index + 1 < len(sections):
            swatches.append([ox_horn_swatch(index, step, sides, len(sections), broad) for step in range(sides)])
    mesh = Garment()
    loft(mesh, rows, swatches, (0, 3))
    mesh.tones = tones
    return mesh


def ox_horn_swatch(index, step, sides, length, broad):
    angle = (step + .5) * 2 * pi / sides
    variation = sin(angle * 3.7 + index * 1.9) + .32 * cos(angle * 7 - index * 1.2)
    if broad and index < 6:
        return 0 if sin(angle) < -.24 else 4 if variation < -.72 else 1
    if index >= length - 5:
        return 2 if variation > .75 and index < length - 2 else 3
    if index <= 1:
        return 4 if variation > -.4 else 0
    return 1 if variation < -.29 else 2


def ox_skull(*, broad=False):
    # Cross sections through the chin, nasal roll, nasal bone and poll.
    # Both profiles share the same landmarks; their spans and sagittal contours differ.
    sections = [
        (-.054, .218, .410, .238, .258, .409),
        (-.033, .271, .650, .306, .322, .624),
        (-.003, .317, .787, .357, .383, .766),
        (.035, .353, .890, .398, .423, .860),
        (.075, .370, .933, .430, .441, .900),
        (.107, .375, .928, .447, .446, .904),
        (.139, .379, .939, .461, .449, .915),
        (.171, .389, .979, .473, .457, .946),
        (.202, .402, 1.017, .484, .464, .978),
        (.232, .406, 1.029, .492, .463, .987),
        (.264, .396, 1.022, .501, .450, .977),
        (.293, .374, 1.002, .506, .423, .951),
        (.325, .355, .971, .509, .406, .916),
        (.364, .346, .924, .513, .398, .868),
        (.410, .351, .875, .517, .399, .810),
        (.458, .365, .825, .524, .414, .748),
        (.508, .390, .770, .531, .435, .687),
        (.560, .424, .716, .536, .466, .628),
        (.608, .456, .659, .536, .491, .583),
        (.655, .476, .596, .534, .515, .556),
        (.704, .473, .557, .527, .521, .553),
        (.751, .454, .520, .513, .522, .554),
        (.801, .428, .479, .494, .511, .530),
        (.853, .404, .440, .468, .487, .503),
        (.903, .364, .388, .436, .450, .464),
        (.946, .301, .308, .371, .393, .401),
        (.975, .205, .199, .269, .282, .286),
        (.995, .079, .075, .128, .132, .147),
    ]
    eye_x, eye_y = (.337, .639) if broad else (.352, .651)
    steps = 48

    def nostril(x_ratio, y):
        across = x_ratio - (.577 if broad else .566)
        center = .262 + .23 * across - .93 * across ** 2
        return hypot(across / .175, (y - center) / .056)

    def leather(x_ratio, y):
        return hypot(x_ratio / (.92 if broad else .88), (y - .224) / .112)

    def tone(x_ratio, y, front):
        if front <= 0:
            return 0
        pore = nostril(x_ratio, y)
        pad = leather(x_ratio, y)
        if pore < .60:
            return 4
        if pore < .84:
            return 5
        if pad < 1 or pore < 1.27:
            roll = .205 + .104 * x_ratio
            return 6 if y > roll and pore > .91 else 3
        if pad < 1.14:
            return 2
        if y > .71 and x_ratio < .72:
            return 1
        if .40 < y < .57 and .53 < x_ratio < .87:
            return 7
        return 0

    rows, swatches, tones = [], [], []
    for index, (y, span, projection, back, broad_span, broad_projection) in enumerate(sections):
        if broad:
            span, projection = broad_span, broad_projection
            projection += .083 * bell(y, .657, .149)
            back += .032 * bell(y, .51, .40)
        loop = []
        for step in range(steps):
            theta = -step * 2 * pi / steps
            x, front = span * sin(theta), cos(theta)
            across = abs(sin(theta))
            if front > 0:
                forehead = bell(y, .809, .159)
                power = .88 + .19 * bell(y, .45, .155) - .24 * bell(y, .213, .104)
                power += (-.38 if broad else .10) * forehead
                z = projection * front ** power
                # The nasal flare is part of the skull surface all the way around the alae.
                z += .073 * bell(across, .65, .26) * bell(y, .218, .117)
                pore = nostril(across, y)
                z += .046 * bell(pore, 1.06, .34) - .192 * bell(pore, 0, .73)
                z -= .022 * bell(across, 0, .17) * bell(y, .175, .043)
                z -= .039 * bell(across, 0, .82) * bell(y, .123 + .038 * across ** 2, .023)
                # Side-facing orbit, superciliary ridge, then masseter toward the ear.
                orbit = bell(abs(x), eye_x, .085)
                z -= .124 * orbit * bell(y, eye_y, .057)
                z += .070 * bell(abs(x), eye_x, .125) * bell(y, eye_y + .070, .047)
                z += .023 * orbit * bell(y, eye_y - .070, .054)
                z += (.088 if broad else .079) * bell(across, .842, .24) * bell(y, .403, .194)
                z -= .039 * bell(across, .805, .105) * bell(y, .504, .094)
            else:
                z = -back * abs(front) ** (.78 if broad else .89)
            # Carry the lower lip rearward into a distinct jaw angle and throat.
            jaw = max(0, (.49 - y) / .544)
            lift = .133 * (1 - max(0, front)) ** 1.10 * jaw ** 1.32
            loop.append((x, y + lift, z))
            grain = (sin(37 * across + 2 * sin(43 * y)) + .46 * sin(91 * across + 78 * y)) * .045
            pad = bell(leather(across, y), .36, .76) if front > 0 else 0
            tones.append(1 + pad * grain)
        rows.append(loop)
        if index + 1 < len(sections):
            middle_y = (y + sections[index + 1][0]) * .5
            angles = [(step + .5) * 2 * pi / steps for step in range(steps)]
            swatches.append([tone(abs(sin(theta)), middle_y, cos(theta)) for theta in angles])
    mesh = Garment()
    loft(mesh, rows, swatches, (0, 0))
    mesh.tones = tones
    return mesh


def bovine_lips(show_teeth=False):
    # Both lips wrap back along the lower jaw, with a dark crease between them.
    # The sides sink into the cheek; the crease is part of the sculpted volume.
    columns = [i / 14 for i in range(-14, 15)]
    gape = .111 if show_teeth else .035
    sections = [
        (-.417, -.035), (-.306, .065), (-.213, .205), (-.135 - .31 * gape, .405),
        (-.072 - .60 * gape, .361), (-gape, .170), (gape, .203),
        (.140 + .44 * gape, .351), (.250, .263), (.327, .092), (.415, -.035),
    ]
    rows = []
    for y, z in sections:
        row = []
        for u in columns:
            fade = max(.02, (1 - u * u) ** .60)
            seam = .16 * abs(u) ** 2.4
            row.append((u / 2, y * fade + seam, z * fade - .058 * abs(u) ** 7))
        rows.append(row)
    tones = [3, 3, 6, 2, 0, 4, 0, 6, 3, 3]
    mesh = Garment()
    panel_rows(mesh, rows, lambda row, col: tones[row] if 1 <= col < len(columns) - 2 else 3)
    if show_teeth:
        enamel = [[(u * .5, y * (1 - u * u) ** .60 + .16 * abs(u) ** 2.4,
                    .217 * (1 - u * u) ** .60)
                   for u in columns[6:-6]] for y in (-.040, .062)]
        panel_rows(mesh, enamel, lambda row, col: 5)
    return mesh


def ox_neck():
    # Trapezius and side tendons follow the rear jaw into the shoulders.
    girths = [
        (-.315, .69, .521, -.04), (-.08, .61, .505, -.078),
        (.19, .52, .451, -.091), (.42, .444, .382, -.095),
        (.64, .368, .326, -.091), (.84, .318, .277, -.070),
        (1.04, .283, .228, -.045),
    ]
    steps = 32
    rows, tones = [], []
    for y, span, depth, shift in girths:
        row, colors = [], []
        for step in range(steps):
            theta = -step * 2 * pi / steps
            across, front = sin(theta), cos(theta)
            tendon = .044 * bell(abs(across), .61, .21) * max(0, front) * bell(y, .38, .51)
            row.append((span * across, y, shift + depth * front + tendon))
            colors.append(1 if tendon > .019 else 2 if front < -.44 else 0)
        rows.append(row)
        tones.append(colors)
    mesh = Garment()
    loft(mesh, rows, tones[:-1], (0, 0))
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
