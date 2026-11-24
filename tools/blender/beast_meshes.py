"""Sculpt two original, animal-inspired Würfelwild heads in game joint space."""

from math import cos, pi, sin

from face_meshes import bell
from footwear_meshes import loft
from hair_meshes import swept_lock
from wardrobe_meshes import Garment


def beast_skull(*, lynx=False):
    # Height, half breadth, front and rear depths. Both jaws turn up toward the nape.
    fennec = (
        (-.047, .185, .370, .164), (-.027, .242, .449, .211), (.008, .294, .494, .249),
        (.051, .330, .521, .292), (.105, .365, .551, .344), (.161, .400, .588, .392),
        (.215, .432, .629, .439), (.267, .461, .678, .477), (.321, .484, .674, .505),
        (.376, .494, .614, .524), (.430, .491, .550, .538), (.483, .480, .501, .544),
        (.535, .468, .472, .547), (.588, .470, .478, .544), (.645, .479, .491, .533),
        (.705, .478, .488, .517), (.763, .464, .461, .495), (.819, .435, .425, .454),
        (.871, .384, .367, .410), (.921, .319, .303, .347), (.961, .224, .208, .266),
        (.991, .094, .077, .130),
    )
    cat = (
        (-.049, .205, .300, .171), (-.027, .274, .373, .222), (.011, .324, .409, .272),
        (.061, .369, .434, .320), (.113, .405, .450, .362), (.165, .437, .474, .410),
        (.219, .465, .526, .452), (.264, .480, .555, .477), (.313, .492, .560, .504),
        (.368, .499, .553, .524), (.423, .501, .535, .537), (.478, .501, .509, .545),
        (.534, .496, .513, .550), (.590, .494, .526, .550), (.646, .491, .540, .540),
        (.698, .484, .531, .520), (.749, .473, .499, .500), (.805, .443, .461, .471),
        (.860, .400, .408, .432), (.910, .345, .341, .376), (.957, .245, .237, .279),
        (.991, .108, .104, .135),
    )
    steps = 52
    directions = [(sin(-i * 2 * pi / steps), cos(-i * 2 * pi / steps)) for i in range(steps)]
    rows = []
    for y, radius, front, rear in cat if lynx else fennec:
        row = []
        for s, c in directions:
            x = s * radius
            u = abs(x)
            lift = (.186 if lynx else .163) * max(0, -c) ** .8 * bell(y, -.022, .24)
            lift += .055 * bell(c, .03, .45) * bell(y, -.039, .151)
            z = -rear * abs(c) ** .85
            if c > 0:
                ey = .553 if lynx else .525
                eye_x = .229 if lynx else .222
                outer = bell(u, eye_x, .099)
                socket = -.106 * outer * bell(y, ey + .13 * (u - eye_x), .079)
                brow = (.052 if lynx else .068) * bell(u, .210, .128) * bell(y, ey + .094, .081)
                cheek = (.075 if lynx else .069) * bell(u, .319, .139) * bell(y, .419 + .22 * u, .126)
                cheek -= .021 * bell(u, .376, .114) * bell(y, .245, .106)
                chin = .031 * bell(u, 0, .135) * bell(y, .075, .072)
                smile = .016 * bell(u, .107, .083) * bell(y, .178, .050)
                q = bell(y, .281, .126)
                if lynx:
                    # Separate paired whisker pads with a recessed midline under the nose.
                    pads = .118 * bell(u, .103, .071) * bell(y, .258, .076)
                    pads -= .041 * bell(u, 0, .047) * bell(y, .240, .066)
                    z = front * c ** (.74 - .06 * q) + c ** .44 * (pads + socket + brow + cheek + chin + smile)
                else:
                    # The muzzle tapers toward the nose and rolls into an adult cheek.
                    wing = .058 * bell(u, .082, .105) * q
                    z = front * c ** (.76 + 1.26 * q) + c ** .44 * (wing + socket + brow + cheek + chin + smile)
            row.append((x, y + lift, z))
        rows.append(row)

    marks = ((.044, .752, .026, .089), (.112, .707, .027, .055), (.198, .766, .038, .065),
             (.282, .674, .045, .042), (.340, .492, .054, .033), (.295, .421, .039, .028),
             (.384, .389, .040, .026), (.267, .356, .026, .026), (.068, .844, .033, .042))

    def fur_swatch(y, x, c):
        u = abs(x)
        if c > -.13 and y < (.273 if lynx else .205) + (.40 if lynx else .28) * u:
            return 3
        if c > .39:
            if lynx and any(bell(u, px, w) * bell(y, py + .018 * sin(29 * x), h) > .39
                            for px, py, w, h in marks):
                return 5
            y_eye = .553 if lynx else .525
            if bell(u, .225, .137) * bell(y, y_eye, .077) > .46:
                return 4
            if bell(u, .139, .104) * bell(y, y_eye - .112, .105) > .50:
                return 2
        return 0 if c < -.41 else 1

    swatches = []
    for lower, upper in zip(rows, rows[1:]):
        swatches.append([fur_swatch((a[1] + b[1]) * .5, (a[0] + b[0]) * .5, c)
                         for a, b, (_, c) in zip(lower, upper, directions)])
    mesh = Garment()
    loft(mesh, rows, swatches, (3, 1))
    return mesh


def beast_ear(*, lynx=False):
    if lynx:
        outline = (
            (-.478, -.113), (-.185, -.125), (.146, -.101), (.397, -.025), (.561, .119),
            (.596, .306), (.579, .507), (.526, .742), (.465, .952), (.413, .918),
            (.294, .769), (.148, .616), (-.004, .479), (-.195, .355), (-.361, .229), (-.493, .068),
        )
        center, sweep = (.156, .307), .24
    else:
        outline = (
            (-.186, -.101), (-.011, -.098), (.176, -.041), (.390, .080), (.568, .232),
            (.703, .434), (.789, .638), (.837, .822), (.832, .964), (.778, 1.049),
            (.681, 1.063), (.549, 1.009), (.416, .919), (.282, .800), (.143, .660),
            (.009, .512), (-.107, .351), (-.191, .185), (-.219, .036),
        )
        outline = tuple((.53 * y + .096 + (x - .53 * y - .096) * 1.49, y) for x, y in outline)
        center, sweep = (.299, .403), .28
    cx, cy = center
    layers = (
        (.59, -.10, -.11, -.242), (.88, -.025, -.016, -.212), (1, 0, 0, -.056),
        (.98, .003, 0, .102), (.89, 0, .003, .208), (.79, -.005, .023, .165),
        (.65, -.009, .025, .057), (.48, -.027, .006, -.064), (.28, -.044, -.045, -.170),
        (.127, -.057, -.056, -.182),
    )
    rows = []
    for size, dx, dy, base in layers:
        ring = []
        for u, v in outline:
            x, y = cx + (u - cx) * size + dx, cy + (v - cy) * size + dy
            stem = bell(y, .133, .168)
            fold = .121 * bell(x, .14, .16) * bell(y, .204, .202)
            z = base - sweep * y * y + .136 * x + fold + (.058 if lynx else .092) * stem
            ring.append((x, y, z))
        rows.append(ring)
    count = len(outline)
    faces, colors = [tuple(reversed(range(count)))], [0]
    for band, swatch in enumerate((0, 1, 1, 2, 2, 3, 3, 4, 4)):
        for i in range(count):
            a, b = band * count + i, band * count + (i + 1) % count
            faces.append((a, b, b + count, a + count))
            colors.append(swatch)
    faces.append(tuple(range((len(rows) - 1) * count, len(rows) * count)))
    mesh = Garment()
    mesh.panel([p for row in rows for p in row], faces, [*colors, 4])
    if lynx:
        for i in range(3):
            t = i - 1
            start = len(mesh.swatches)
            swept_lock(mesh, [
                (.425 + .026 * t, .888, -.168, .056, .039),
                (.465 + .035 * t, .967, -.210, .041, .033),
                (.493 + .039 * t, 1.036, -.272, .024, .019),
                (.501 + .056 * t, 1.123 - abs(t) * .025, -.342, .008, .012),
            ], 5, 8)
            mesh.swatches[start:] = [5] * (len(mesh.swatches) - start)
    else:
        swept_lock(mesh, [
            (-.030, .037, .052, .112, .081), (.048, .118, .218, .120, .078),
            (.113, .221, .233, .101, .066), (.160, .297, .169, .061, .043),
            (.170, .353, .094, .016, .014),
        ], 1, 10)
    return mesh


def beast_nose():
    outline = (
        (0, -.46), (.15, -.41), (.312, -.266), (.436, -.105), (.494, .054),
        (.470, .207), (.364, .309), (.213, .332), (0, .286), (-.213, .332),
        (-.364, .309), (-.470, .207), (-.494, .054), (-.436, -.105), (-.312, -.266), (-.15, -.41),
    )
    layers = ((1, -.11), (.945, .15), (.85, .53), (.704, .79), (.481, .86), (.19, .865))
    rows = []
    for size, lift in layers:
        row = []
        for u, v in outline:
            cavity = .29 * bell(abs(u * size), .290, .096) * bell(v * size, -.061, .171)
            row.append((u * size, v * size, lift - cavity * max(0, lift)))
        rows.append(row)
    count = len(outline)
    faces, colors = [], []
    for r, index in enumerate((0, 1, 1, 2, 2)):
        for i, (x, y) in enumerate(outline):
            a, b = r * count + i, r * count + (i + 1) % count
            faces.append((a, b, b + count, a + count))
            colors.append(0 if r in (2, 3) and abs(x) > .32 and y < .065 else index)
    faces.append(tuple(range((len(rows) - 1) * count, len(rows) * count)))
    mesh = Garment()
    mesh.panel([p for row in rows for p in row], faces, [*colors, 2])
    return mesh


def cheek_ruff(*, lynx=False):
    # One coat volume with flattened, back-swept tips. The broad leading edge is buried in the cheek.
    outline = (
        (.299, .552, .328), (.394, .617, .254), (.475, .601, .167), (.558, .564, .092),
        (.632, .513, -.046), (.610, .500, .072), (.661, .427, -.056), (.629, .425, .074),
        (.644, .339, -.059), (.610, .341, .078), (.61, .234, -.045), (.575, .246, .085),
        (.561, .128, -.042), (.529, .144, .092), (.487, .027, -.025), (.466, .052, .104),
        (.418, -.041, -.017), (.392, .012, .138), (.342, .014, .225), (.303, .087, .285),
        (.266, .164, .344), (.257, .238, .391), (.273, .327, .412), (.287, .412, .398),
        (.294, .488, .365),
    ) if lynx else (
        (.315, .465, .288), (.411, .483, .217), (.476, .425, .123), (.504, .343, .073),
        (.483, .348, .147), (.488, .257, .103), (.454, .270, .171), (.450, .192, .147),
        (.414, .215, .218), (.388, .133, .212), (.327, .165, .283), (.262, .205, .349),
        (.261, .278, .395), (.296, .353, .366),
    )
    center = (.46, .338, .280) if lynx else (.386, .319, .269)
    layers = ((.68, -.084), (.956, -.039), (1, -.013), (.943, .027), (.794, .064),
              (.609, .087), (.417, .093), (.218, .091), (.089, .085))
    rows = []
    for radius, lift in layers:
        row = []
        for px, py, pz in outline:
            cx = center[0] - .06 * bell(py, .08, .15)
            cy = center[1] + .38 * (py - center[1])
            cz = center[2] - .034 * bell(py, .11, .14)
            x = cx + radius * (px - cx)
            y = cy + radius * (py - cy)
            z = cz + radius * (pz - cz)
            grain = .008 * sin(52 * (y + .28 * (x - .34) + .21 * (x - .39) ** 2))
            z += lift + grain * bell(x, .49 if lynx else .41, .14) * bell(y, .30, .208)
            row.append((x, y, z))
        rows.append(row)
    n = len(outline)
    faces, colors = [tuple(range(n))], [0]
    for r, shade in enumerate((0, 0, 1, 2, 2, 3, 3, 3)):
        for i in range(n):
            a, b = r * n + i, r * n + (i + 1) % n
            faces.append((b, a, a + n, b + n))
            colors.append(shade)
    faces.append(tuple(reversed(range((len(rows) - 1) * n, len(rows) * n))))
    mesh = Garment()
    mesh.panel([p for row in rows for p in row], faces, [*colors, 3])
    return mesh


def fennec_fringe():
    # Curved locks across the crown and over the brow under the short side-part selection.
    mesh = Garment()
    locks = (
        ((-.36, .89, -.19), (-.35, 1.04, .24), (-.43, .72, .39), .094),
        ((-.19, .98, -.27), (-.16, 1.115, .26), (-.28, .707, .505), .119),
        ((.045, 1.007, -.24), (.052, 1.114, .35), (-.20, .676, .529), .129),
        ((.229, .976, -.19), (.270, 1.077, .31), (-.027, .735, .536), .114),
        ((.304, .900, -.173), (.381, 1.007, .25), (.358, .681, .422), .104),
        ((.377, .830, -.225), (.463, .888, .114), (.421, .606, .266), .084),
    )
    for i, (start, bend, end, width) in enumerate(reversed(locks)):
        path = []
        for t, factor in ((0, .72), (.17, .99), (.34, 1), (.51, .90), (.68, .72), (.82, .48), (.93, .24), (1, .059)):
            center = tuple((1 - t) ** 2 * a + 2 * t * (1 - t) * b + t ** 2 * c for a, b, c in zip(start, bend, end))
            x, y, z = center
            path.append((x, y + .034 * sin(pi * t), z + .101 * t, width * factor, width * factor * .73))
        swept_lock(mesh, path, (0, 1, 1, 2, 1, 0)[i], 11)
    for side in (-1, 1):
        for y, spread, tone in ((.817, .267, 1), (.757, .313, 0), (.684, .287, 1)):
            path = [
                (side * spread, y, -.322, .086, .052),
                (side * (spread + .065), y - .036, -.408, .091, .057),
                (side * (spread + .069), y - .126, -.502, .072, .048),
                (side * (spread + .017), y - .235, -.531, .035, .026),
                (side * (spread - .025), y - .305, -.488, .007, .009),
            ]
            swept_lock(mesh, path, tone, 10)
    return mesh
