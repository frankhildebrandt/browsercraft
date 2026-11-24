"""Sculpt a faceted skull, scalp and nose for the customizable characters."""

from wardrobe_meshes import Garment


# Samples follow the forehead, temple and round back of the skull.
CONTOUR = [
    (0, .50), (-.19, .50), (-.34, .475), (-.445, .395), (-.50, .238),
    (-.50, .024), (-.47, -.232), (-.365, -.418), (-.19, -.49), (0, -.50),
    (.19, -.49), (.365, -.418), (.47, -.232), (.50, .024),
    (.50, .238), (.445, .395), (.34, .475), (.19, .50),
]


def loft(loops, color):
    garment = Garment()
    count = len(loops[0])
    faces = [tuple(range(count))]
    swatches = [0]
    for row in range(len(loops) - 1):
        for index, (x, z) in enumerate(CONTOUR):
            next_index = (index + 1) % count
            a, b = row * count + index, row * count + next_index
            faces.append((a, a + count, b + count, b))
            swatches.append(color(row, x, z))
    start = (len(loops) - 1) * count
    faces.append(tuple(reversed(range(start, start + count))))
    garment.panel([point for loop in loops for point in loop], faces, [*swatches, 2])
    return garment


def skull():
    # z is positive toward the face. Each row defines the jaw, cheek or brow line.
    sections = [
        (-.035, .47, .70, .69, -.054), (.027, .68, .87, .79, -.017),
        (.144, .84, .98, .89, .008), (.274, .96, .99, .96, .004),
        (.425, 1, 1.024, 1.018, .003), (.569, .97, .96, 1.035, -.006),
        (.690, .97, 1.028, 1.031, -.006), (.811, .965, .977, .997, -.014),
        (.906, .83, .80, .90, -.025), (.971, .60, .58, .66, -.044),
        (.99, .31, .31, .36, -.048),
    ]
    loops = [[(x * width, y, z * (front if z > 0 else back) + offset)
              for x, z in CONTOUR] for y, width, front, back, offset in sections]

    def color(row, x, z):
        if z < -.23 or (row < 2 and abs(x) > .19):
            return 0
        if abs(x) >= .445:
            return 3
        if (row == 4 and abs(x) > 0 and z > .39) or row >= 7:
            return 2
        return 1

    return loft(loops, color)


def scalp(parted=False):
    sections = [
        (.838, .948, 1.02), (.887, 1.045, 1.063), (.944, 1.015, 1.008),
        (.996, .860, .845), (1.035, .590, .593), (1.047, .288, .329),
    ]
    def hairline(x, z):
        rear = max(0, .39 - z) * .49
        if not parted or z < .28:
            return rear
        sweep = max(0, 1 - abs(x + .17) * 3.7) * .13 if x <= 0 else .032 + .047 * x
        return rear + sweep * (z - .28) / .22

    loops = [[(x * width, y - hairline(x, z) * (1 - row / 5) ** 2, z * depth - .014)
              for x, z in CONTOUR] for row, (y, width, depth) in enumerate(sections)]
    return loft(loops, lambda row, x, z: 0 if z < -.23 else 2 if row > 1 else 3 if x <= -.34 else 1)


def nose():
    sections = [
        (-.50, .54, .26, -.16), (-.355, .94, .78, -.02),
        (-.142, 1, 1.04, .04), (.067, .82, .91, .015),
        (.323, .57, .58, -.10), (.61, .35, .34, -.17),
    ]
    loops = [[(x * width, y, z * depth + offset)
              for x, z in CONTOUR] for y, width, depth, offset in sections]
    return loft(loops, lambda row, x, z: 0 if row <= 1 and z < .4 else 2 if z > .39 else 3 if x < -.1 else 1)


def lynx_ear():
    garment = Garment()
    outline = [(-.48, -.45), (.31, -.39), (.51, -.06), (.42, .26),
               (.23, .62), (-.06, .30), (-.39, .04)]
    back = [(x * .83, y, -.37 + y * .27) for x, y in outline]
    rim = [(x, y, .23 + y * .21) for x, y in outline]
    inner = [(x * .62 + .02, y * .70, .14 + y * .21) for x, y in outline]
    count = len(outline)
    faces = [tuple(reversed(range(count)))]
    colors = [0]
    for row, color in [(0, 1), (1, 3)]:
        for index in range(count):
            a = row * count + index
            b = row * count + (index + 1) % count
            faces.append((a, b, b + count, a + count))
            colors.append(color)
    faces.append(tuple(range(count * 2, count * 3)))
    colors.append(2)
    garment.panel([*back, *rim, *inner], faces, colors)
    tuft = [(0, .34, .19), (.39, .36, .21), (.49, .96, .34), (.24, .72, .29),
            (.175, .88, .12), (.21, .46, -.02)]
    garment.panel(tuft, [(0, 1, 3), (1, 2, 3), (0, 3, 4), (3, 2, 4),
                         (0, 4, 5), (4, 2, 5), (2, 1, 5), (1, 0, 5)], [3] * 8)
    return garment
