"""Sculpt two original, animal-inspired Browsercraft heads in game joint space."""

from math import cos, pi, sin

from face_meshes import bell, panel_rows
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
        (-.063, .170, .300, .157), (-.044, .229, .361, .199), (-.012, .282, .409, .241),
        (.035, .322, .449, .284), (.078, .346, .461, .326), (.122, .370, .470, .352),
        (.167, .403, .499, .380), (.216, .418, .554, .401), (.269, .430, .578, .422),
        (.316, .442, .581, .443), (.373, .451, .565, .456), (.427, .458, .550, .464),
        (.482, .464, .546, .468), (.536, .468, .551, .471), (.593, .469, .558, .465),
        (.647, .471, .562, .453), (.700, .472, .538, .436), (.753, .461, .506, .416),
        (.808, .428, .460, .388), (.862, .388, .405, .359), (.912, .333, .329, .314),
        (.957, .239, .226, .240), (.991, .109, .101, .124),
    )
    steps = 100 if lynx else 60
    directions = [(sin(-i * 2 * pi / steps), cos(-i * 2 * pi / steps)) for i in range(steps)]
    rows = []
    sections = cat if lynx else fennec
    samples = []
    for a, b in zip(sections, sections[1:]):
        samples.append(a)
        if .025 < a[0] < .91:
            if lynx:
                samples.extend(tuple(lo + amount * (hi - lo) for lo, hi in zip(a, b))
                               for amount in (1 / 3, 2 / 3))
            else:
                samples.append(tuple((lo + hi) * .5 for lo, hi in zip(a, b)))
    samples.append(sections[-1])
    tones = []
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
                    # The central bridge descends to a nasal plane ahead of each cheek.
                    # Paired ovoid pads roll down onto a separate, recessed chin.
                    pads = .203 * bell(u, .128, .113) * bell(y, .245 + .13 * u, .083)
                    pads += .062 * bell(u, .163, .113) * bell(y, .207 + .09 * u, .054)
                    pads -= .048 * bell(u, .238, .079) * bell(y, .188, .059)
                    pads -= .087 * bell(u, 0, .036) * bell(y, .233, .059)
                    nose_bridge = (.112 * bell(y, .464, .206) + .118 * bell(y, .314, .125)) * bell(u, 0, .122)
                    socket -= .046 * outer * bell(y, ey, .087)
                    brow += .073 * bell(u, .216, .140) * bell(y, .640 + .24 * (u - .20), .068)
                    cheek += .028 * bell(u, .316, .111) * bell(y, .450, .133)
                    chin = .156 * bell(u, .026, .169) * bell(y, .068, .091)
                    chin -= .018 * bell(u, 0, .116) * bell(y, .150, .034)
                    z = front * c ** (.76 - .04 * q) + c ** .43 * (
                        pads + nose_bridge + socket + brow + cheek + chin + smile
                    )
                else:
                    # The muzzle tapers toward the nose and rolls into an adult cheek.
                    wing = .058 * bell(u, .082, .105) * q
                    z = front * c ** (.76 + 1.26 * q) + c ** .44 * (wing + socket + brow + cheek + chin + smile)
            if lynx:
                # The fur parts below the cheekbone. Broad roots turn along
                # the jaw into staggered, downward and rearward tips.
                side = bell(c, -.22, .50)
                mass = bell(y, .308, .208)
                trails = sum(bell(c, seed + .63 * (y - .26), .076) * weight
                             for seed, weight in ((-.65, .62), (-.44, .91), (-.18, 1), (.065, .87), (.269, .52)))
                x *= 1 + (.046 + .066 * trails) * side * mass
                z -= (.115 + .158 * trails) * side * mass
                lift -= .057 * bell(u, 0, .204) * bell(y, .016, .087) * max(0, c)
                lift -= (.147 + .195 * trails) * side * bell(y, .143, .159)
                tones.append(lynx_tone(s, c, y, x))
            else:
                side = bell(c, .22, .36)
                mass = bell(y, .343, .140)
                sweep = 33 * (y + .147 * c + .036 * c * c) + .42
                wave = .86 + .14 * cos(sweep)
                x *= 1 + .098 * mass * side * wave
                z -= (.026 + .009 * sin(sweep)) * side * mass
                lift -= .051 * side * bell(y, .169, .161)
            row.append((x, y + lift, z))
        rows.append(row)

    def fur_swatch(y, x, c):
        u = abs(x)
        if lynx:
            pad = bell(u, .112, .134) * bell(y, .246 + .10 * u, .095)
            if c > .66 and pad > .37:
                return 7 if pad > .63 else 3
            if c > .64 and .15 < y < .30 and u < .30:
                return 6
            if c > .68 and bell(u, .020, .167) * bell(y, .081, .082) > .56:
                return 7
            if y < .105 + .41 * u and c > -.72:
                return 3
            if c > .61 and y < .309 - .09 * u - .080 * bell(u, 0, .049):
                return 3
            if c < .39 and y < .422 + .054 * cos(6 * c):
                return 6
        elif c > -.36 and y < .204 + .292 * u:
            if u > .316:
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
    if lynx:
        lynx_ruff(mesh, rows, [section[0] for section in samples], tones, fur_swatch)
        mesh.tones = tones
    return mesh


def lynx_ruff(mesh, shell, heights, tones, fur_swatch):
    """Sweep overlapping cheek locks from embedded roots along the underlying head."""
    meridians = len(shell[0])

    def seat(angle, h):
        col = -angle * meridians / (2 * pi) % meridians
        a, b = int(col), (int(col) + 1) % meridians
        r = next(i for i in range(len(heights) - 1) if heights[i] <= h <= heights[i + 1])
        v = (h - heights[r]) / (heights[r + 1] - heights[r])
        near = [l + (m - l) * (col - a) for l, m in zip(shell[r][a], shell[r][b])]
        far = [l + (m - l) * (col - a) for l, m in zip(shell[r+1][a], shell[r+1][b])]
        return [l + (m - l) * v for l, m in zip(near, far)]

    # Root meridian and height, sweep behind the cheek, end height and drop.
    locks = [(.93, .476, .36, .125, .051), (1.07, .554, .51, .110, .075),
             (1.28, .614, .52, .073, .089), (1.53, .622, .49, .089, .077),
             (1.79, .588, .41, .112, .063), (2.04, .526, .32, .144, .055)]
    for side in (-1, 1):
        for i, (root, top, sweep, bottom, drop) in enumerate(locks):
            rows, swatches = [], []
            for j in range(12):
                t = j / 11
                angle = root + sweep * t + .090 * sin(pi*t)
                h = top + (bottom - top) * t
                fan = .010 + .182 * sin(pi * t) ** .73
                row, pigments = [], []
                for u in (-1, -.68, -.34, 0, .34, .68, 1):
                    bearing = side * angle - u * fan
                    x, y, z = seat(bearing, h)
                    # Seated shoulders above, a convex blade, then an exposed fine tip.
                    crest = .037 * sin(pi * t) ** .77 * (1 - u*u)
                    offset = crest + .018 * t*t - .030 * (1-t)
                    row.append((x + sin(bearing)*offset, y - drop*t*t, z + cos(bearing)*offset - .047*t*t))
                    undercoat = lynx_tone(sin(bearing), cos(bearing), y, x)
                    tones.append(undercoat * (.96 + .09 * sin(8*u + 3*t + i)))
                    pigment = fur_swatch(y, x, cos(bearing))
                    pigments.append(3 if t > .62 and abs(u) < .70 else pigment)
                rows.append(row)
                swatches.append(pigments)
            panel_rows(mesh, rows, lambda r, c: swatches[r][c])


LYNX_FLECKS = (
    (.036, .724, .016, .059), (.067, .789, .015, .045), (.095, .848, .020, .037),
    (.125, .689, .019, .036), (.124, .766, .024, .054), (.158, .812, .018, .042),
    (.182, .725, .021, .038), (.207, .869, .026, .030), (.217, .792, .033, .031),
    (.251, .716, .021, .041), (.263, .846, .022, .040), (.293, .762, .032, .030),
    (.318, .678, .034, .027), (.350, .704, .022, .037), (.281, .606, .026, .020),
    (.342, .543, .038, .019), (.366, .485, .036, .028), (.288, .480, .034, .020),
    (.316, .423, .034, .024), (.387, .433, .039, .023), (.349, .381, .031, .022),
    (.267, .367, .025, .019), (.286, .322, .030, .022), (.418, .391, .026, .015),
)


def lynx_tone(side, forward, height, breadth):
    """Bake directional coat values into the sculpt for any selected fur color."""
    x = abs(breadth)
    face = bell(forward, .96, .47)
    flank = bell(forward, -.02, .67)
    # Upright roots on the forehead, longer strokes angled down behind the jaw.
    upright = 133 * (x + .19 * x * (height - .52)) + 7 * height + .57 * sin(29 * x + 16 * height)
    down = 103 * (height + .36 * forward + .077 * forward ** 2) + 2.2 * sin(14 * forward + 9 * height)
    strands = (.086 * sin(upright) + .058 * sin(upright * 1.93 + .45)) * face
    thickness = .77 + .23 * sin(18 * side + 9 * height)
    strands += (.169 * sin(down) + .068 * cos(down * 1.69 + 2.7 * height)) * flank * thickness
    fine = .045 * cos(118 * height + 89 * side + .91 * sin(49 * side))
    shadow = 0
    if forward > .17 and height > .27:
        for index, (px, py, w, h) in enumerate(LYNX_FLECKS):
            center = py + .031 * (side > 0) * sin(1.67 * index + .4)
            slant = -.61 * (x - px) if py > .60 else .49 * (x - px)
            fleck = bell(x, px, w) * bell(height, center + slant, h)
            shadow = max(shadow, fleck ** 1.24 * (.54 + .10 * sin(index * 2.22)))
    rim = .25 * face * bell(x, .232, .131) * bell(height, .620 + .24 * (x - .232), .026)
    return max(.38, min(1.25, .997 + strands + fine - max(rim, 1.30 * shadow)))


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
        mesh.tones = [max(.47, min(1.22, 1.02 + .125 * sin(46 * x - 20 * y * y + sin(11 * y))
                      + .082 * sin(83 * x - 54 * y * x) - .26 * bell(y, .22, .22) * bell(x, .15, .23)))
                      for x, y, _ in mesh.points]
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


def beast_neck(*, lynx=False):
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
    if lynx:
        mesh.tones = [max(.51, min(1.21, lynx_tone(s, c, y + .67, abs(s) * .434)
                                 - .10 * bell(abs(s), .74, .14) * bell(y, -.48, .31)))
                      for row in rows for (_, y, _), (s, c) in zip(row, directions)]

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
