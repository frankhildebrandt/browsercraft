"""Sculpt a working sleeve, its cuff and a curved leather bracer."""

from math import cos, pi, sin

from back_meshes import band, drape
from footwear_meshes import cord, loft
from wardrobe_meshes import Garment

SHADOW, BASE, LIGHT, SEAM, TRIM = range(5)
SIDES = 16

# The full sleeve is in arm space with the elbow at -.230 and the wrist at -.354.
# (y, cross-section radii, lateral fullness, front fullness, fold depth)
PROFILE = [
    (-.354, .051, .056, .000, .000, .002),
    (-.343, .060, .066, .002, .000, .003),
    (-.331, .066, .070, .002, .001, .004),
    (-.321, .063, .068, .002, .001, .004),
    (-.303, .070, .075, .003, .002, .004),
    (-.282, .071, .080, .004, .002, .005),
    (-.262, .081, .088, .006, .002, .006),
    (-.245, .083, .092, .006, .002, .005),
    (-.231, .087, .096, .006, .001, .006),
    (-.215, .083, .089, .006, .001, .005),
    (-.200, .088, .097, .006, .000, .006),
    (-.175, .090, .097, .008, -.001, .005),
    (-.141, .097, .103, .010, -.003, .006),
    (-.100, .103, .108, .010, -.004, .004),
    (-.057, .103, .113, .010, -.005, .006),
    (-.019, .105, .111, .006, -.004, .003),
    (.014, .100, .103, .001, -.003, .005),
    (.045, .083, .087, -.007, -.007, .004),
    (.067, .051, .061, -.011, -.008, .004),
    (.078, .032, .039, -.011, -.008, .003),
]


def cross_sections(profile, y_bend):
    rows = []
    for y, width, depth, shift, front, fold in profile:
        ring = []
        for i in range(SIDES):
            angle = -i * 2 * pi / SIDES
            pleat = fold * (sin(angle * 3.0 + y * 13.0) + .48 * cos(angle * 5.0 - y * 17.0))
            ring.append((shift + (width + pleat) * sin(angle),
                         y + y_bend * (.005 * sin(angle * 2 + y * 24) + .007 * cos(angle)),
                         front + (depth + pleat) * cos(angle)))
        rows.append(ring)
    return rows


def follow_edge(mesh, row, width, color):
    path = [(x * 1.010, y + .001 * sin(i * 1.4), z * 1.012) for i, (x, y, z) in enumerate((*row, row[0]))]
    band(mesh, path, width, .0044, (0, 1, 0), color)


def sleeve(view=False):
    mesh = Garment()
    profile = PROFILE[:11] if view else PROFILE
    if view:
        # The hand rig shows only the forearm, extended along the viewmodel's offscreen axis.
        profile = [((y + .354) * 4.15 + .011, w, d, s, z, f) for y, w, d, s, z, f in profile]
        profile.append((.604, .086, .098, .007, .002, .004))
    rows = cross_sections(profile, 1.12 if view else 1)
    colors = []
    for r in range(len(rows) - 1):
        ring = []
        for i in range(SIDES):
            if r in (1, 2):
                color = SEAM if r == 1 else BASE
            elif r in (7, 9) and i in (5, 6, 7, 8, 9, 10):
                color = SHADOW
            elif i in (1, 2, 12, 13, 14) and r != 0:
                color = LIGHT
            else:
                color = BASE
            ring.append(color)
        colors.append(tuple(ring))
    loft(mesh, rows, colors, (SHADOW, BASE))
    follow_edge(mesh, rows[1], .009 if view else .006, TRIM)
    follow_edge(mesh, rows[3], .009 if view else .005, SEAM)
    if not view:
        follow_edge(mesh, rows[15], .008, SEAM)
    seam = [(x * 1.024 + .002, y, z * 1.026) for x, y, z in (row[13] for row in rows[3:-1])]
    band(mesh, seam, .0075, .0055, (0, 0, 1), SEAM)
    for a, b in zip(seam, seam[1:]):
        point = tuple((x + y) / 2 for x, y in zip(a, b))
        x, y, z = point
        d = .0045 if view else .0032
        cord(mesh, (x + .003, y - d, z + .003), (x + .006, y + d, z - .002), .0018, TRIM)
    return mesh


def sleeve_tab():
    mesh = Garment()
    # The woven tab's flat central face takes the existing small embroidery motif.
    drape(mesh, [
        [(-.023, -.077, .117), (.000, -.074, .117), (.023, -.077, .117)],
        [(-.026, -.106, .117), (.000, -.106, .117), (.026, -.106, .117)],
        [(-.023, -.133, .117), (.000, -.136, .117), (.023, -.133, .117)],
    ], lambda row, col: BASE, .011)
    return mesh


def leather_shell(mesh, rows):
    # Leave the wrist and elbow ends open and turn the cut leather back into the lining.
    outer = [point for row in rows for point in row]
    count = len(outer)
    inside = [(x * .84, y, z * .84) for x, y, z in outer]
    faces, swatches = [], []
    for row, tint in enumerate([SHADOW, LIGHT, BASE, BASE, LIGHT, SHADOW]):
        for i in range(SIDES):
            a = row * SIDES + i
            b = row * SIDES + (i + 1) % SIDES
            face = (a, a + SIDES, b + SIDES, b)
            faces.extend((face, tuple(count + point for point in reversed(face))))
            swatches.extend((tint, SHADOW))
    for i in range(SIDES):
        next_i = (i + 1) % SIDES
        a, b = count - SIDES + i, count - SIDES + next_i
        faces.extend(((i, next_i, next_i + count, i + count), (b, a, a + count, b + count)))
        swatches.extend((SEAM, SEAM))
    mesh.panel(outer + inside, faces, swatches)


def leather_cuff():
    mesh = Garment()
    # An oval leather shell grows wider towards the elbow and lips over the wrist.
    rows = cross_sections([
        (-.406, .361, .382, 0, .006, .012),
        (-.352, .408, .425, .010, .013, .010),
        (-.258, .441, .460, .010, .016, .013),
        (.027, .483, .502, .016, .018, .011),
        (.359, .526, .532, .010, .020, .011),
        (.490, .518, .534, .005, .014, .009),
        (.555, .463, .485, 0, .003, .007),
    ], 4.5)
    leather_shell(mesh, rows)
    for i in [1, 5]:
        ring = [(x * 1.016, y, z * 1.019) for x, y, z in (*rows[i], rows[i][0])]
        band(mesh, ring, .049, .022, (0, 1, 0), SEAM)
    # An overlapping pad gives the stamped motif a rounded surface. The buckle is open.
    drape(mesh, [
        [(-.253, .351, .498), (-.080, .385, .562), (.100, .369, .586)],
        [(-.280, .129, .505), (-.086, .153, .581), (.105, .157, .617)],
        [(-.254, -.091, .470), (-.075, -.139, .548), (.106, -.139, .594)],
        [(-.189, -.271, .463), (-.053, -.277, .517), (.107, -.270, .551)],
    ], lambda row, col: BASE if col else LIGHT, .068)
    strap = [(-.306, -.186, .405), (-.169, -.192, .570), (.056, -.183, .640),
             (.296, -.181, .542), (.454, -.168, .382), (.500, -.158, .060)]
    band(mesh, strap, .123, .054, (0, 1, 0), SEAM)
    buckle = [(x, y, z) for x, y, z in [
        (.120, -.306, .648), (.337, -.285, .596), (.344, -.056, .605), (.116, -.059, .658)]]
    for a, b in zip(buckle, (*buckle[1:], buckle[0])):
        cord(mesh, a, b, .018, TRIM)
    cord(mesh, (.115, -.180, .660), (.291, -.163, .635), .012, TRIM)
    for x, z in [(-.286, .503), (.019, .611)]:
        for y in [.281, .165, .052, -.062]:
            cord(mesh, (x - .010, y - .021, z - .014), (x + .019, y + .023, z + .009), .008, SEAM)
    return mesh
