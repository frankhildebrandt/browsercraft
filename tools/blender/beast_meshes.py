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
    steps = 60
    directions = [(sin(-i * 2 * pi / steps), cos(-i * 2 * pi / steps)) for i in range(steps)]
    rows = []
    sections = cat if lynx else fennec
    samples = []
    for a, b in zip(sections, sections[1:]):
        samples.append(a)
        if .025 < a[0] < .91:
            samples.append(tuple((lo + hi) * .5 for lo, hi in zip(a, b)))
    samples.append(sections[-1])
    for y, radius, front, rear in samples:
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
                socket = -.075 * outer * bell(y, ey + .085 * (u - eye_x), .086)
                brow = (.051 if lynx else .054) * bell(u, .214, .150) * bell(y, ey + .105, .085)
                cheek = (.079 if lynx else .073) * bell(u, .319, .149) * bell(y, .406 + .22 * u, .139)
                rim = .025 * bell(u, eye_x, .144) * bell(y, ey - .080, .045)
                cheek += rim
                cheek -= .021 * bell(u, .376, .114) * bell(y, .245, .106)
                chin = .031 * bell(u, 0, .135) * bell(y, .075, .072)
                smile = .016 * bell(u, .107, .083) * bell(y, .178, .050)
                q = bell(y, .281, .126)
                if lynx:
                    # Separate paired whisker pads with a recessed midline under the nose.
                    pads = .138 * bell(u, .105, .092) * bell(y, .251, .079)
                    pads -= .047 * bell(u, 0, .044) * bell(y, .250, .075)
                    z = front * c ** (.74 - .06 * q) + c ** .44 * (pads + socket + brow + cheek + chin + smile)
                else:
                    # The muzzle tapers toward the nose and rolls into an adult cheek.
                    wing = .058 * bell(u, .082, .105) * q
                    z = front * c ** (.76 + 1.26 * q) + c ** .44 * (wing + socket + brow + cheek + chin + smile)
            # The cheek coat is a continuous part of the head. The crest of each
            # shallow wave follows the nape rather than ending in a separate plate.
            side = bell(c, .11 if lynx else .22, .45 if lynx else .36)
            mass = bell(y, .318 if lynx else .343, .212 if lynx else .140)
            sweep = 33 * (y + .147 * c + .036 * c * c) + .42
            wave = .86 + .14 * cos(sweep)
            x *= 1 + (.307 if lynx else .098) * mass * side * wave
            z -= ((.088 if lynx else .026) + (.022 if lynx else .009) * sin(sweep)) * side * mass
            lift -= (.131 if lynx else .051) * side * bell(y, .169, .161)
            row.append((x, y + lift, z))
        rows.append(row)

    marks = ((.038, .707, .020, .058), (.068, .780, .016, .043), (.098, .815, .020, .027),
             (.118, .732, .024, .049), (.169, .778, .027, .037), (.191, .683, .032, .037),
             (.235, .752, .025, .032), (.269, .703, .018, .031), (.310, .644, .038, .027),
             (.344, .627, .026, .021), (.363, .500, .041, .026), (.321, .457, .032, .028),
             (.409, .459, .035, .021), (.288, .405, .025, .022), (.338, .401, .033, .020),
             (.391, .353, .028, .019), (.274, .347, .017, .016), (.212, .408, .018, .019))

    def fur_swatch(y, x, c):
        u = abs(x)
        if lynx and c > .24:
            for i, (px, py, w, h) in enumerate(marks):
                shift = .018 * sin(47 * x + .88 * i)
                slant = .74 * (u - px) if y > .57 else -.50 * (u - px)
                if bell(u, px, w) * bell(y, py + shift + slant, h) > (.31 if i % 3 else .40):
                    return 5
        if c > -.36 and y < (.283 if lynx else .204) + (.391 if lynx else .292) * u:
            if u > (.342 if lynx else .316):
                return 3 if y < .371 + .034 * cos(21 * c + 12 * y) else 6
            return 3
        if c > .34:
            y_eye = .553 if lynx else .525
            orbit = bell(u, .229, .135) * bell(y, y_eye + (.11 if lynx else .04) * (u - .24), .068)
            if orbit > .45:
                return 4
            if bell(u, .135, .126) * bell(y, y_eye - .119, .109) > .48:
                return 2
        return 0 if c < -.38 else 1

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
            x, y = outline[i]
            tone = 6 if band in (4, 5, 6) and (x < cx - .055 or y < .25) else swatch
            if band in (6, 7) and y > .52 and x > cx + .1:
                tone = 7
            colors.append(tone)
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


def beast_neck():
    # Throat stays slim behind the jaw and carries into the shoulder girdle.
    sections = (
        (-.842, .816, .486, .51, -.063), (-.735, .779, .497, .496, -.063),
        (-.605, .723, .513, .477, -.064), (-.495, .678, .541, .461, -.063),
        (-.390, .626, .558, .438, -.064), (-.286, .571, .568, .401, -.053),
        (-.190, .526, .564, .380, -.053), (-.085, .488, .539, .359, -.059),
        (.022, .458, .517, .344, -.075), (.137, .431, .480, .317, -.087),
        (.229, .385, .435, .276, -.083), (.306, .332, .360, .253, -.068),
    )
    steps = 42
    directions = [(sin(-i * 2 * pi / steps), cos(-i * 2 * pi / steps)) for i in range(steps)]
    rows = []
    for y, spread, back, front, shift in sections:
        row = []
        for s, c in directions:
            trap = .044 * bell(abs(s), .95, .18) * bell(y, -.43, .44)
            tendon = .043 * bell(abs(s), .65 + .17 * y, .23) * bell(y, -.24, .67) if c > 0 else 0
            z = shift + (front * c ** .86 + tendon if c >= 0 else -back * abs(c) ** .95)
            row.append(((spread + trap) * s, y + .071 * abs(s) ** 1.7 * bell(y, -.62, .37), z))
        rows.append(row)
    colors = [[3 if c > .83 - .072 * i else 6 if c > .42 - .024 * i else 0 if c < -.31 else 1
               for _, c in directions] for i in range(len(rows) - 1)]
    mesh = Garment()
    loft(mesh, rows, colors, (0, 1))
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
