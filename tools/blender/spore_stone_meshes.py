"""Lamellate crowns and fractured rock portraits in character joint space."""

from math import cos, pi, sin
from random import Random

from face_meshes import bell
from footwear_meshes import loft
from folk_meshes import auricle
from wardrobe_meshes import Garment


# Height, half breadth, front projection, and occipital depth.
SPORE_SECTIONS = (
    (-.068, .211, .306, .199), (-.033, .245, .381, .238), (.014, .289, .434, .293),
    (.063, .336, .451, .342), (.117, .368, .447, .389), (.171, .392, .451, .427),
    (.225, .408, .459, .460), (.280, .423, .466, .484), (.341, .445, .466, .504),
    (.407, .462, .471, .519), (.471, .464, .477, .524), (.538, .458, .471, .520),
    (.604, .462, .481, .514), (.667, .465, .488, .503), (.740, .454, .473, .474),
    (.801, .420, .428, .435), (.861, .374, .374, .389), (.914, .305, .298, .317),
    (.962, .210, .203, .235), (.992, .090, .083, .119), (1.003, .025, .027, .042),
)
STONE_SECTIONS = (
    (-.052, .295, .345, .227), (-.028, .337, .414, .273), (.029, .383, .455, .306),
    (.088, .415, .475, .351), (.152, .442, .479, .394), (.221, .464, .480, .441),
    (.280, .449, .481, .475), (.338, .462, .487, .495), (.398, .475, .503, .514),
    (.457, .479, .511, .533), (.519, .473, .505, .546), (.579, .464, .504, .545),
    (.645, .469, .529, .538), (.705, .477, .537, .530), (.768, .474, .516, .515),
    (.830, .464, .468, .478), (.889, .418, .420, .436), (.943, .343, .330, .354),
    (.984, .235, .236, .272), (1.013, .095, .088, .119), (1.019, .025, .030, .032),
)


def portrait_point(angle, y, half, front, back, stone):
    c = cos(angle)
    x = sin(angle) * half
    u = abs(x)
    z = -.018 + (front * c ** (.51 if stone else .73) if c >= 0 else -back * abs(c) ** .89)
    jaw = (.144 if stone else .173) * max(0, -c) ** .78 * bell(y, -.025, .237)
    if c > 0:
        orbital = -.086 * bell(u, .221, .104) * bell(y, .559 + .14 * (u - .22), .079)
        brow = (.055 if stone else .031) * bell(u, .235, .138) * bell(y, .665, .067)
        cheek = (.071 if stone else .051) * bell(u, .314, .152) * bell(y, .428 + .36 * (u - .235), .134)
        cheek -= (.010 if stone else .018) * bell(u, .352, .134) * bell(y, .290, .144)
        chin = (.047 if stone else .033) * bell(u, .019, .158) * bell(y, .056, .079)
        lips = .032 * bell(u, .034, .162) * bell(y, .229, .105)
        fold = (.012 * bell(u, .057, .043) - .016 * bell(u, 0, .034)) * bell(y, .299, .060)
        z += c ** .45 * (orbital + brow + cheek + chin + lips + fold)
        if not stone:
            roots = bell(y, .881 + .03 * u, .160) * bell(u, .284, .198) * bell(c, .70, .57)
            ribs = .5 + .5 * cos(143 * (u - .88 * (y - .852) ** 2) + 1.9 * sin(9 * y))
            z += roots * (.014 + .025 * ribs)
    if stone:
        z += .011 * cos(7 * angle - .5) * bell(y, .81, .27) * min(1, half / .16)
    return x, y + jaw, z


def interpolate(sections, y):
    for lower, upper in zip(sections, sections[1:]):
        if lower[0] <= y <= upper[0]:
            t = (y - lower[0]) / (upper[0] - lower[0])
            return tuple(a + (b - a) * t for a, b in zip(lower[1:], upper[1:]))
    return (sections[0] if y < sections[0][0] else sections[-1])[1:]


def weather(angle, y, seed=0):
    streak = 63 * (angle + .38 * y + .084 * sin(11 * y)) + 1.3 * sin(19 * y + seed)
    dark = max(0, sin(streak * .47 + .7 * cos(streak))) ** 8
    wash = .16 * cos(9 * angle - 19 * y + seed) * sin(23 * y - 3 * angle)
    grain = .089 * sin(streak) + .064 * cos(31 * angle + 71 * y - seed)
    return .99 + grain + wash - .21 * dark


def radial_loft(mesh, rows, colors, caps):
    start = len(mesh.faces)
    loft(mesh, rows, colors, caps)
    # Dense rims converge on a central vertex to avoid sliver triangles
    # along the edge of a small closure polygon.
    for index in (len(mesh.faces) - 1, start):
        face = mesh.faces[index]
        middle = len(mesh.points)
        mesh.points.append(tuple(sum(mesh.points[v][axis] for v in face) / len(face) for axis in range(3)))
        mesh.tones.append(sum(mesh.tones[v] for v in face) / len(face))
        mesh.faces[index:index + 1] = [(a, b, middle) for a, b in zip(face, (*face[1:], face[0]))]
        mesh.swatches[index:index + 1] = [mesh.swatches[index]] * len(face)


def spore_skull(*, stone=False):
    sections = STONE_SECTIONS if stone else SPORE_SECTIONS
    heights = sorted([section[0] for section in sections] +
                     [(a[0] + b[0]) * .5 for a, b in zip(sections, sections[1:])])
    steps = 82 if stone else 100
    angles = [-i * 2 * pi / steps for i in range(steps)]
    rows, tones, colors = [], [], []
    rng = Random(154)
    spots = [(rng.uniform(-.46, .46), rng.uniform(.352, .83), rng.uniform(.008, .017), rng.uniform(.016, .027))
             for _ in range(187)] if not stone else []
    for y in heights:
        row = []
        for angle in angles:
            point = portrait_point(angle, y, *interpolate(sections, y), stone)
            row.append(point)
            x = point[0]
            c = cos(angle)
            if stone:
                tone = weather(angle, y) - .09 * bell(abs(x), .24, .114) * bell(y, .564, .064)
            else:
                light = 0
                if c > .12 and y > .33:
                    for sx, sy, rx, ry in spots:
                        if abs(x - sx) < rx * 1.4 and abs(y - sy) < ry * 1.4:
                            light = max(light, bell(x, sx, rx) * bell(y, sy, ry))
                tone = 1 + (.42 * light + .014 * sin(75 * x + 55 * y)) * max(0, c) ** .34
            tones.append(tone)
        rows.append(row)
    for y in heights[:-1]:
        colors.append([0 if cos(a) < -.35 else
                       3 if cos(a) > 0 and bell(abs(sin(a)), .46, .29) * bell(y, .565, .075) > .52 else
                       2 if stone and cos(a) > .60 and y > .64 else 1 for a in angles])
    mesh = Garment()
    mesh.tones = tones
    radial_loft(mesh, rows, colors, (0, 1))
    return mesh


def spore_ear():
    outline = (
        (-.265, -.184), (-.138, -.375), (.014, -.426), (.207, -.386), (.387, -.282),
        (.565, -.095), (.701, .151), (.846, .413), (.949, .595), (.955, .669),
        (.902, .664), (.769, .586), (.620, .495), (.442, .390), (.237, .314),
        (.078, .277), (-.079, .271), (-.198, .207), (-.277, .094), (-.301, -.048),
    )
    return auricle(outline, (.237, -.024), .28)


def spore_crown(*, twist=False):
    mesh = Garment()
    mesh.tones = []
    # Eccentric attachments, broad above the brow and staggered along the nape.
    forms = ((-.033, 1.189, .031, .81, .596, .15, .62, .35),
             (.044, .918, -.135, .827, .544, -.42, 2.56, .20),
             (-.038, .701, -.358, .651, .461, .22, 4.61, .14))
    if twist:
        forms = ((-.111, 1.338, -.048, .572, .511, -.48, .46, .085),
                 (.108, 1.017, -.168, .649, .493, .37, 2.35, .22),
                 (-.066, .749, -.295, .570, .437, -.31, 4.21, .14))
    # Root-to-rim underside profile, rolled edge, followed by the upper cap.
    meridian = ((.103, -.319), (.20, -.279), (.305, -.204), (.433, -.142),
                (.576, -.094), (.714, -.045), (.839, -.005), (.932, .021), (.982, .037),
                (1, .058), (.982, .088), (.932, .108), (.838, .143), (.682, .172),
                (.470, .197), (.242, .185), (.062, .157))
    steps = 112
    angles = [-i * 2 * pi / steps for i in range(steps)]
    rng = Random(176)
    for x, y, z, width, length, lean, phase, stem in forms:
        flecks = [[rng.random(), rng.uniform(.28, 1), rng.uniform(.013, .043)] for _ in range(40)]
        rows, colors = [], []
        for band, (radius, up) in enumerate(meridian):
            row = []
            for index, angle in enumerate(angles):
                s, c = sin(angle), cos(angle)
                ripples = sin(4 * angle + phase) + .51 * sin(7 * angle - phase * .72) + .28 * sin(11 * angle + .81)
                rim = radius * (1 + .076 * ripples + .115 * sin(angle + phase))
                spread = .79 + .21 * c
                rx = x + width * s * rim * spread + .19 * width * (radius - .20) * lean
                rz = z + length * (c - .19) * rim + stem * (1 - radius) ** 2.5
                tilt = (.147 * c + .16 * lean * s) * radius
                fan = angle + .18 * sin(angle + .4) * (1 - radius) + .03 * sin(3 * angle + radius * 9)
                gill = (.5 + .5 * cos(23 * fan + phase)) ** 2
                loft_y = y + up + tilt + .042 * ripples * radius ** 1.5
                if band < 9:
                    loft_y -= .026 * gill * bell(radius, .55, .41)
                row.append((rx, loft_y, rz))
                tone = (1.03 + .09 * cos(15 * radius + 3 * angle) + .054 * sin(57 * radius - 13 * angle))
                if band < 9:
                    tone = .86 + .34 * gill + .08 * sin(5 * angle + phase)
                elif band > 10:
                    for sx, sr, width_fleck in flecks:
                        gap = abs(index / steps - sx)
                        gap = min(gap, 1 - gap)
                        if gap < width_fleck and abs(radius - sr) < .083:
                            tone += .50 * bell(gap, 0, width_fleck * .67) * bell(radius, sr, .053)
                mesh.tones.append(tone)
            rows.append(row)
            if band < len(meridian) - 1:
                colors.append(0 if band < 2 else 3 if band < 8 else 2 if band < 11 else 1)
        radial_loft(mesh, rows, colors, (0, 1))
    return mesh


# Ordered outlines in yaw and height. The center row splits above the left eye,
# with irregular side slabs spanning the cheekbone and lower jaw.
STONE_PLATES = (
    ((-.315, .761), (.015, .701), (.298, .782), (.388, .968), (.115, 1.053), (-.208, 1.001), (-.366, .939)),
    ((-.985, .684), (-.711, .650), (-.405, .675), (-.366, .780), (-.441, .922), (-.871, .922), (-1.123, .812)),
    ((.423, .671), (.739, .655), (1.093, .709), (1.184, .839), (.906, .967), (.514, .910), (.394, .768)),
    ((-1.822, .565), (-1.369, .586), (-1.155, .725), (-1.204, .829), (-1.425, .930), (-1.823, .873), (-2.015, .736)),
    ((1.193, .595), (1.650, .563), (1.927, .626), (2.054, .784), (1.767, .887), (1.371, .865), (1.218, .756)),
    ((-2.939, .721), (-2.700, .583), (-2.228, .593), (-1.972, .724), (-2.046, .912), (-2.483, .974), (-2.809, .941)),
    ((1.981, .606), (2.392, .549), (2.956, .626), (3.120, .814), (2.877, .927), (2.332, .933), (2.091, .857)),
    ((.525, .418), (.937, .338), (1.309, .311), (1.417, .449), (1.241, .595), (.953, .539), (.691, .507)),
    ((-1.353, .319), (-.937, .328), (-.549, .402), (-.608, .477), (-.938, .507), (-1.229, .582), (-1.369, .467)),
    ((.612, .134), (.929, .068), (1.329, .168), (1.471, .327), (1.178, .341), (.914, .374), (.667, .287)),
    ((-1.486, .339), (-1.326, .167), (-.996, .075), (-.62, .130), (-.682, .277), (-.903, .342), (-1.181, .377)),
    ((-.340, .019), (0, -.054), (.344, .017), (.368, .104), (.223, .130), (-.199, .125), (-.403, .083)),
)


def stone_relief(*, nape=False):
    mesh = Garment()
    mesh.tones = []
    outlines = STONE_PLATES
    if nape:
        # The shorter low course is fixed to the skull and rises clear of shoulder gear.
        outlines = tuple(tuple((u + offset, y + vertical) for u, y in
                               ((-.78,.158),(-.37,.102),(.29,.096),(.79,.175),(.78,.279),(.46,.329),(-.55,.314)))
                         for offset, vertical in ((2.41, .02), (3.57, 0), (2.37, .195), (3.60, .178)))
    for i, outline in enumerate(outlines):
        center_a = sum(a for a, _ in outline) / len(outline)
        center_y = sum(y for _, y in outline) / len(outline) + .014
        perimeter = []
        for j, (a, y) in enumerate(outline):
            b, k = outline[(j + 1) % len(outline)]
            t = .31 if (i + j) % 3 == 0 else .58
            perimeter.extend([(a, y), (a + (b - a) * t + .016 * sin(j * 19 + i),
                                         y + (k - y) * t + .013 * sin(i * 2 + j * 16))])
        if sum(a * k - y * b for (a, y), (b, k) in zip(outline, (*outline[1:], outline[0]))) > 0:
            perimeter.reverse()

        def point(a, y, relief):
            x, yy, z = portrait_point(a, y, *interpolate(STONE_SECTIONS, y), True)
            if nape:
                yy -= .15 * bell(y, .22, .168)
            return x + relief * sin(a), yy + .25 * relief, z + relief * cos(a)

        seat = point(center_a, center_y, 0)
        outward = (sin(center_a), .048 + .09 * sin(i * 2), cos(center_a))
        rows = []
        palette_index = (1, 4, 1, 2, 4, 1, 4, 2, 1, 4, 1, 2)[i]
        for size, lift in ((1.035, -.030), (1, .013), (.89, .042), (.70, .056), (.36, .052), (.13, .053)):
            row = []
            for j, (a, y) in enumerate(perimeter):
                a = center_a + (a - center_a) * size
                y = center_y + (y - center_y) * size
                fracture = .009 * sin(9 * a + i * 2) + .007 * cos(13 * y - 4 * a)
                vertex = point(a, y, (lift + size * fracture) * (1.48 if nape else 1))
                if size < .90:
                    height = sum((v - base) * axis for v, base, axis in zip(vertex, seat, outward))
                    plane = (.052 + .023 * (a - center_a) + .032 * (y - center_y)) * (1.48 if nape else 1)
                    vertex = tuple(v + (plane - height) * axis * .89 for v, axis in zip(vertex, outward))
                row.append(vertex)
                oxide = .14 * bell(size, .89, .20) * (.25 + .75 * max(0, sin(.9 * j + i *.61)))
                mesh.tones.append(weather(a, y, i * .35) + oxide)
            rows.append(row)
        chipped = [3 if cos(j * .89 + i * 1.61) > .52 else 2 for j in range(len(perimeter))]
        stained = [3 if cos(j * .89 + i * 1.61) > .85 else palette_index for j in range(len(perimeter))]
        loft(mesh, rows, [0, chipped, stained, palette_index, palette_index], (0, palette_index))
    return mesh
