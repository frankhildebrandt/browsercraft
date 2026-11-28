"""Sculpt the hand, leather work glove and pin-fastened forearm lames in rig space."""

from math import cos, pi, sin
from mathutils import Matrix, Vector

from footwear_meshes import cord
from wardrobe_meshes import Garment


def loft(mesh, profile, sides, color):
    """Sweep oval sections through the joints of a digit or limb."""
    centres = [Vector(row[:3]) for row in profile]
    points = []
    for i, (centre, (*_, width, depth)) in enumerate(zip(centres, profile, strict=True)):
        tangent = (centres[min(i + 1, len(centres) - 1)] - centres[max(i - 1, 0)]).normalized()
        across = (Vector((1, 0, 0)) - tangent * tangent.x).normalized()
        dorsal = tangent.cross(across)
        for j in range(sides):
            angle = j * 2 * pi / sides
            points.append(tuple(centre + across * (cos(angle) * width) + dorsal * (sin(angle) * depth)))
    faces = [tuple(reversed(range(sides)))]
    colors = [color(0, 0)]
    for row in range(len(profile) - 1):
        start = row * sides
        for j in range(sides):
            a, b = start + j, start + (j + 1) % sides
            faces.append((a, b, b + sides, a + sides))
            colors.append(color(row, j))
    faces.append(tuple(range(len(points) - sides, len(points))))
    mesh.panel(points, faces, [*colors, color(len(profile) - 2, 0)])


def forearm():
    mesh = Garment()
    loft(mesh, [
        (0, .014, 0, .061, .070),
        (0, -.014, 0, .071, .080),
        (.003, -.053, 0, .069, .076),
        (.002, -.091, .001, .054, .061),
        (0, -.125, 0, .043, .050),
        (0, -.143, 0, .040, .040),
    ], 12, lambda row, j: (2 if j in (2, 3) else 0 if j in (7, 8) else 1))
    return mesh


# Centres and length of the four fingers, from the index to the little finger.
DIGITS = [
    (-.041, -.065, .010, .015, .081, -.005),
    (-.011, -.073, .008, .0152, .089, -.001),
    (.018, -.071, .005, .0143, .080, .003),
    (.044, -.061, .001, .0121, .067, .007),
]


# Relaxed curl at the knuckle, middle and end joint, increasing toward the little finger.
RELAXED_CURL = [(.16, .30, .12), (.22, .36, .15), (.28, .42, .18), (.34, .48, .2)]


def curl(path, joints):
    """Bend a digit path toward the palm (-z) around the given joint indices."""
    points = [Vector(point[:3]) for point in path]
    for index, angle in joints:
        pivot = points[index].copy()
        rotation = Matrix.Rotation(angle, 3, 'X')
        for k in range(index + 1, len(points)):
            points[k] = pivot + rotation @ (points[k] - pivot)
    return [(*point, *row[3:]) for point, row in zip(points, path, strict=True)]


def finger_profile(digit, gripping, padding, relaxed=None):
    x, y, z, radius, length, splay = digit
    if gripping:
        # The four digits fold around a shaft running across the palm at y=-.065, z=-.058.
        bend = 1 if length > .075 else .89
        y = -.066 + (y + .068) * .36
        z = .009
        path = [(0, .006, .002, .95, .83), (0, -.010, -.002, 1, .94),
                (.001, -.029, -.020, .90, .86), (.001, -.035, -.043, .86, .84),
                (0, -.025, -.067, .78, .76), (-.002, -.009, -.081, .70, .72),
                (-.003, .005, -.081, .62, .64), (-.004, .013, -.074, .23, .25)]
        return [(x + dx, y + dy * bend, z + dz * bend, radius * w + padding, radius * d + padding)
                for dx, dy, dz, w, d in path]
    path = [(0, .10, 0, .96, .86), (.08, -.07, -.015, 1, .94),
            (.30, -.28, -.065, .88, .83), (.54, -.49, -.140, .93, .88),
            (.77, -.68, -.228, .75, .73), (.9, -.84, -.328, .73, .69),
            (1, -.94, -.405, .64, .63), (1, -1, -.445, .24, .25)]
    profile = [(x + splay * spread, y + length * dy, z + length * dz, radius * w + padding, radius * d + padding)
               for spread, dy, dz, w, d in path]
    if relaxed:
        knuckle, middle, end = relaxed
        profile = curl(profile, [(1, knuckle), (3, middle), (5, end)])
    return profile


def hand(leather=False, gripping=False, relaxed=False):
    mesh = Garment()
    padding = .0026 if leather else 0
    palm = [
        (0, .017, 0, .039, .043),
        (0, .005, 0, .043, .039),
        (-.003, -.015, .001, .046, .033),
        (-.004, -.035, .002, .057, .031),
        (-.001, -.057, .001, .062, .027),
        (.002, -.069, .001, .054, .019),
        (.001, -.076, .001, .038, .012),
    ]
    loft(mesh, [(x, y, z, w + padding, d + padding) for x, y, z, w, d in palm], 12,
         lambda row, j: 2 if j in (2, 3) else 0 if j in (6, 7, 8) else 1)
    for digit in DIGITS:
        def digit_color(row, j):
            if j in (1, 2, 3):
                if leather and row in (1, 2):
                    return 4 if row == 2 else 3
                if not leather and row == 5:
                    return 3
                return 2
            return 0 if j in (5, 6) else 1
        pose = RELAXED_CURL[DIGITS.index(digit)] if relaxed else None
        loft(mesh, finger_profile(digit, gripping, padding, pose), 8, digit_color)

    if gripping:
        thumb = [(-.028, -.020, -.004), (-.052, -.025, -.022), (-.068, -.036, -.043),
                 (-.075, -.053, -.069), (-.067, -.074, -.089), (-.051, -.084, -.092)]
    elif relaxed:
        # The thumb rests against the side of the curled index finger.
        thumb = [(-.028, -.020, -.004), (-.052, -.028, -.016), (-.069, -.045, -.027),
                 (-.075, -.065, -.037), (-.074, -.084, -.050), (-.070, -.095, -.054)]
    else:
        thumb = [(-.028, -.020, -.004), (-.052, -.029, -.013), (-.070, -.048, -.022),
                 (-.078, -.069, -.030), (-.083, -.089, -.045), (-.083, -.101, -.049)]
    loft(mesh, [(x, y, z, w + padding, d + padding) for (x, y, z), (w, d) in zip(
        thumb, [(.028, .026), (.022, .023), (.018, .019), (.014, .015), (.013, .013), (.004, .005)], strict=True)],
        10, lambda row, j: (3 if leather and row == 2 and j < 5 else
                            2 if j in (1, 2, 3) else 0 if j in (6, 7) else 1))
    return mesh


def stitched_edge(mesh, path, radius):
    for a, b in zip(path, path[1:]):
        cord(mesh, a, b, radius, 3)
        start = Vector(a)
        step = Vector(b) - start
        stitch_count = max(1, round(step.length / .009))
        for i in range(stitch_count):
            p = start + step * ((i + .19) / stitch_count)
            q = start + step * ((i + .68) / stitch_count)
            cord(mesh, p, q, radius * 1.45, 4)


def pad(mesh, outline, center, thickness, top, edge, facing=1):
    """Bevel a sewn panel onto the hand, with a broad face for the dye pattern."""
    n = len(outline)
    cx, cy, cz = center
    points = [(x, y, z - facing * thickness) for x, y, z in outline] + list(outline)
    points.extend((cx + (x - cx) * .82, cy + (y - cy) * .82, cz) for x, y, z in outline)
    faces = [tuple(range(n - 1, -1, -1)), tuple(range(n * 2, n * 3))]
    for row in range(2):
        base = row * n
        for i in range(n):
            a, b = base + i, base + (i + 1) % n
            faces.append((a, b, b + n, a + n))
    if facing < 0:
        faces = [tuple(reversed(face)) for face in faces]
    mesh.panel(points, faces, [edge, top, *([edge] * n), *([top] * n)])


def glove_panels():
    mesh = Garment()
    loft(mesh, [(0, .019, 0, .045, .046), (0, .013, 0, .049, .048),
                (-.001, -.004, 0, .048, .045), (-.002, -.013, .001, .045, .040)], 12,
         lambda row, j: 3 if row != 1 else 0)

    dorsal = [(-.043, -.051, .027), (-.028, -.066, .029), (.024, -.065, .029), (.046, -.051, .024),
              (.040, -.020, .027), (.023, -.008, .035), (-.025, -.009, .035), (-.042, -.023, .027)]
    pad(mesh, dorsal, (0, -.036, .041), .009, 1, 0)
    stitched_edge(mesh, [*dorsal, dorsal[0]], .0009)

    palm = [(-.050, -.051, -.018), (-.025, -.064, -.025), (.022, -.064, -.025), (.048, -.051, -.017),
            (.042, -.033, -.024), (.021, -.022, -.032), (-.018, -.023, -.032), (-.041, -.033, -.025)]
    pad(mesh, palm, (0, -.043, -.036), .009, 3, 0, -1)
    stitched_edge(mesh, [*palm, palm[0]], .00085)
    for y in (-.049, -.041, -.033):
        cord(mesh, (-.027, y, -.036), (.030, y + .006, -.036), .00135, 0)
    return mesh


def lame(mesh, centre, width, swatch):
    # Each curved plate rolls out towards its lower edge and narrows toward the wrist.
    steps = 8
    angles = [(i / steps - .5) * width for i in range(steps + 1)]
    rows = [(.014, .078, .082), (.008, .085, .091), (-.006, .091, .099), (-.019, .091, .100), (-.024, .085, .094)]
    points = []
    for dy, rx, rz in rows:
        for angle in angles:
            y = centre + dy + (1 - cos(angle)) * (.020 if dy < 0 else .010)
            points.append((sin(angle) * rx, y, cos(angle) * rz))
    front = len(points)
    points.extend((x * .93, y, z * .91) for x, y, z in points[:front])
    faces, colors = [], []
    for row in range(len(rows) - 1):
        for i in range(steps):
            a = row * (steps + 1) + i
            b = a + steps + 1
            faces.extend([(a, b, b + 1, a + 1), (front + a + 1, front + b + 1, front + b, front + a)])
            colors.extend([2 if row == 3 else swatch, 0])
    last = (len(rows) - 1) * (steps + 1)
    rim = [*range(steps + 1), *range(2 * steps + 1, last + steps + 1, steps + 1),
           *range(last + steps - 1, last - 1, -1), *range(last - steps - 1, 0, -(steps + 1))]
    for a, b in zip(rim, [*rim[1:], rim[0]]):
        faces.append((b, a, a + front, b + front))
        colors.append(0)
    mesh.panel(points, faces, colors)


def bracer():
    leather = Garment()
    loft(leather, [(0, .059, 0, .070, .077), (0, .051, 0, .077, .084),
                   (0, .014, 0, .071, .080), (0, -.019, 0, .066, .075),
                   (0, -.056, 0, .056, .066), (0, -.064, 0, .053, .061)], 12,
         lambda row, j: 3 if row in (0, 4) else 1 if j < 6 else 0)
    for y, radius in ((.030, .080), (-.035, .067)):
        loft(leather, [(0, y + .009, 0, radius - .005, radius + .004),
                       (0, y + .006, 0, radius, radius + .008),
                       (0, y - .006, 0, radius, radius + .008),
                       (0, y - .010, 0, radius - .005, radius + .004)], 12,
             lambda row, j: 4 if row == 0 else 3)
    steel = Garment()
    for y, arc, color in [(-.039, 2.10, 1), (-.004, 2.43, 2), (.031, 2.68, 1)]:
        lame(steel, y, arc, color)
    face = [(-.025, .015, .100), (.025, .015, .100), (.029, .022, .099),
            (.026, .045, .093), (-.026, .045, .093), (-.029, .022, .099)]
    pad(steel, face, (0, .030, .104), .016, 1, 0)
    for x in (-.050, .052):
        for y, z in ((.034, .078), (-.003, .081), (-.043, .074)):
            cord(steel, (x * .94, y, z - .007), (x, y, z + .004), .0050, 4)
    # Open rectangular strap hardware on the inside of the forearm.
    for y, x, z in ((.030, -.028, -.083), (-.035, -.024, -.070)):
        loop = [(x - .016, y - .010, z), (x + .017, y - .010, z - .008),
                (x + .017, y + .009, z - .008), (x - .016, y + .009, z)]
        for a, b in zip(loop, [*loop[1:], loop[0]]):
            cord(steel, a, b, .0035, 4)
        cord(steel, loop[0], (x + .006, y, z - .007), .0022, 4)
    return leather, steel
