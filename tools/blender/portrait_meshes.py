"""Original sculpted haircaps and lynx ears."""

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
