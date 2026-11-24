"""Model a folded travel coat and a curved, overlapping scale cuirass."""

from footwear_meshes import cord
from wardrobe_meshes import Garment


SHADOW, MAIN, LIGHT, CONTRAST, BINDING, LINING = range(6)


def relief(garment, points, faces, tones, side=1):
    """Lay a shaped panel on either side of the torso."""
    garment.panel([(x, y, z * side) for x, y, z in points],
                  [tuple(reversed(face)) if side < 0 else face for face in faces], tones)


def wrap_coat():
    garment = Garment()
    garment.ring([
        (-.68, .94, .91, .005, -.007), (-.61, 1.03, 1, 0, 0), (-.36, .94, .964, -.013, .004),
        (-.10, .99, 1.034, -.015, .002), (.23, 1.09, 1.10, -.009, .008),
        (.43, 1.12, 1.02, .006, -.005), (.52, .98, .93, .006, -.026),
    ], [LINING, (MAIN, CONTRAST, SHADOW, MAIN, SHADOW, MAIN, SHADOW, LIGHT),
        (MAIN, MAIN, SHADOW, CONTRAST, MAIN, SHADOW, CONTRAST, MAIN),
        (LIGHT, MAIN, SHADOW, MAIN, MAIN, SHADOW, MAIN, LIGHT), MAIN, LIGHT])

    # Two folds follow the overlap from a high left lapel down to the right hem.
    seam = [(-.34, .47, .469), (-.244, .34, .554), (-.130, .16, .564),
            (-.014, -.04, .540), (.099, -.26, .524), (.235, -.47, .526), (.337, -.634, .462)]
    left = [(x - .08, y + .017, z - .012) for x, y, z in seam]
    crest = [(x + .023, y, z + .046) for x, y, z in seam]
    right = [(x + .079, y - .023, z - .015) for x, y, z in seam]
    points, faces, colors = [], [], []
    for i, rows in enumerate(zip(left, crest, right, strict=True)):
        points.extend(rows)
        if i:
            start = (i - 1) * 3
            faces.extend([(start, start + 3, start + 4, start + 1),
                          (start + 1, start + 4, start + 5, start + 2)])
            colors.extend([CONTRAST if i < 3 else LIGHT, SHADOW])
    relief(garment, points, faces, colors)
    for start, end in zip(crest, crest[1:]):
        cord(garment, start, end, .011, BINDING)

    for side in (-1, 1):
        collar = [(side * .36, .45, .539), (side * .22, .34, .585), (side * .10, .17, .581),
                  (side * .18, .518, .498), (side * .31, .538, .484)]
        face = (0, 1, 2, 3, 4) if side > 0 else (4, 3, 2, 1, 0)
        relief(garment, collar, [face], [LINING if side < 0 else CONTRAST])
    # Ties and stitched pocket lip sit proud of the folded fabric.
    left_tie, right_tie = (.098, -.156, .562), (.277, -.202, .548)
    cord(garment, left_tie, right_tie, .020, BINDING)
    cord(garment, (.268, -.211, .552), (.296, -.382, .548), .012, LINING)
    pocket = [(-.365, -.26, .516), (-.18, -.237, .546), (-.19, -.19, .561), (-.369, -.216, .532)]
    relief(garment, pocket, [(0, 1, 2, 3)], [CONTRAST])
    cord(garment, pocket[3], pocket[2], .009, BINDING)
    relief(garment, [(-.20, -.57, .527), (.05, -.583, .548), (.02, -.665, .500), (-.165, -.673, .504)],
           [(3, 2, 1, 0)], [LINING])
    return garment


def plate_scale(garment, x, y, width, height, depth, side, shade):
    outline = [(-.48, -.15), (-.24, -.43), (.01, -.52), (.27, -.39), (.48, -.13),
               (.48, .34), (.32, .48), (-.32, .48), (-.48, .36)]
    edge = [(x + u * width, y + v * height, depth - v * .077 - abs(x + u * width) ** 2 * .85)
            for u, v in outline]
    back = [(px, py, pz - .055) for px, py, pz in edge]
    ridge = [(x, y - height * .06, depth + .105 - x * x * .80)]
    count = len(outline)
    faces = [tuple(reversed(range(count)))]
    colors = [SHADOW]
    for i in range(count):
        next_i = (i + 1) % count
        faces.append((i, next_i, count + next_i, count + i))
        colors.append(SHADOW)
        faces.append((count + i, count + next_i, 2 * count))
        colors.append(LIGHT if i in (4, 5, 6) and shade == MAIN else shade)
    relief(garment, [*back, *edge, *ridge], faces, colors, side)


def scale_cuirass():
    garment = Garment()
    garment.ring([
        (-.56, .83, .99, 0, 0), (-.40, .92, 1.12, 0, 0), (-.12, 1.00, 1.14, 0, 0),
        (.19, 1.10, 1.14, 0, 0), (.42, 1.112, 1.04, 0, 0), (.54, .91, .91, 0, 0),
    ], [LINING, SHADOW, SHADOW, LINING, LINING])
    for side in (-1, 1):
        for row, (y, depth, columns) in enumerate([
            (-.36, .621, [-.285, -.098, .098, .285]), (-.158, .668, [-.374, -.186, 0, .186, .374]),
            (.061, .716, [-.285, -.098, .098, .285]), (.263, .753, [-.372, -.186, 0, .186, .372]),
        ]):
            for index, x in enumerate(columns):
                shade = CONTRAST if (index + row) % 5 == 0 else MAIN
                plate_scale(garment, x, y - abs(x) * .073, .25, .32, depth, side, shade)
        for x in (-.35, .35):
            cord(garment, (x, .40, side * .57), (x, .31, side * .645), .033, BINDING)
            cord(garment, (x, .31, side * .646), (x, .31, side * .710), .028, BINDING)
        buckle = [(-.105, .227, .875), (.107, .227, .875), (.107, .346, .872), (-.105, .346, .872)]
        relief(garment, buckle, [(0, 1, 2, 3)], [LINING], side)
        cord(garment, (-.106, .232, side * .878), (.106, .232, side * .878), .012, BINDING)
        cord(garment, (-.106, .348, side * .875), (.106, .348, side * .875), .012, BINDING)
    for side in (-1, 1):
        for x, y in [(.53, -.15), (.56, .078)]:
            cord(garment, (side * (x - .06), y, -.39), (side * x, y + .014, -.15), .022, MAIN)
            cord(garment, (side * x, y + .014, -.15), (side * x, y, .15), .022, LINING)
            cord(garment, (side * x, y, .15), (side * (x - .055), y - .013, .42), .022, MAIN)
    return garment
