"""Sculpt an almond aperture with a convex globe and paired lid shapes."""

from math import cos, pi, sin, sqrt

from wardrobe_meshes import Garment

COLUMNS = [-.5, -.466, -.39, -.279, -.146, 0, .146, .279, .39, .466, .5]
SCLERA, SCLERA_SHADE, IRIS_RIM, IRIS, IRIS_LIGHT, PUPIL, GLINT, SKIN, FOLD, EDGE, WATERLINE = range(11)


def arch(u):
    return max(0.0, 1 - (2 * u) ** 2) ** .72


def aperture(u):
    span = arch(u)
    corner = .011 + .018 * u
    return corner + .014 + span * .493, corner - .012 - span * .379, corner - span * .277


def globe_depth(u, v):
    return .012 + .132 * arch(u) ** .72 * sqrt(max(0.0, 1 - (v / .79) ** 2))


def grid(mesh, rows, mask):
    # Fixed diagonals keep vertex order equal in all exported morph targets.
    width = len(rows[0])
    points = [point for row in rows for point in row]
    triangles, slots = [], []
    for row in range(len(rows) - 1):
        for col in range(width - 1):
            a = row * width + col
            triangles.extend(((a, a + 1, a + width + 1), (a, a + width + 1, a + width)))
            slots.extend([mask(row, col)] * 2)
    mesh.panel(points, triangles, slots)


def disc(mesh, x, y, radius_x, radius_y, rings, depth, colors, sides):
    points = []
    for scale in rings:
        for i in range(sides):
            angle = i * 2 * pi / sides
            u = x + radius_x * scale * cos(angle)
            v = y + radius_y * scale * sin(angle)
            points.append((u, v, depth(u, v)))
    faces = [tuple(range(sides))]
    slots = [colors[0]]
    for row in range(len(rings) - 1):
        for i in range(sides):
            a = row * sides + i
            b = row * sides + (i + 1) % sides
            faces.extend(((a, a + sides, b + sides), (a, b + sides, b)))
            slots.extend([colors[row + 1]] * 2)
    mesh.panel(points, faces, slots)


def optics():
    mesh = Garment()
    # Iris and sclera are adjacent rings of one convex surface, so they cannot cross.
    center_x, center_y = -.030, .025
    angles = [i * 2 * pi / 24 for i in range(24)]
    directions = [(.223 * cos(a), .369 * sin(a)) for a in angles]
    limits = []
    for dx, dy in directions:
        lo, hi = 0, 4
        for _ in range(15):
            r = (lo + hi) / 2
            x, y = center_x + dx * r, center_y + dy * r
            top, bottom, _ = aperture(x)
            if -.5 <= x <= .5 and bottom <= y <= top:
                lo = r
            else:
                hi = r
        limits.append(lo)
    rings = [(radius,) * len(angles) for radius in [.38, .50, .66, .86, 1]]
    rings.extend(tuple(1 + (limit - 1) * amount for limit in limits) for amount in [.46, .76, 1])
    points = []
    for ring in rings:
        for radius, (dx, dy) in zip(ring, directions, strict=True):
            x, y = center_x + dx * radius, center_y + dy * radius
            points.append((x, y, globe_depth(x, y)))
    sides = len(angles)
    faces = [tuple(range(sides))]
    colors = [PUPIL]
    for row, slot in enumerate([PUPIL, IRIS_LIGHT, IRIS, IRIS_RIM, SCLERA, SCLERA, SCLERA]):
        for i, angle in enumerate(angles):
            a = row * sides + i
            b = row * sides + (i + 1) % sides
            faces.extend(((a, a + sides, b + sides), (a, b + sides, b)))
            colors.extend([SCLERA_SHADE if row == 6 and sin(angle) > .50 else slot] * 2)
    mesh.panel(points, faces, colors)
    disc(mesh, -.100, .186, .047, .084, [1],
         lambda u, v: globe_depth(u, v) + .016, [GLINT], 8)
    return mesh


def eyelids(blink):
    mesh = Garment()
    bands = [0, .085, .25, .45, .69, .86, 1]
    for top in (True, False):
        rows = []
        for t in bands:
            row = []
            for u in COLUMNS:
                upper, lower, contact = aperture(u)
                opening = upper if top else lower
                span = arch(u)
                seam = contact + (-.010 if top else .012)
                lip = opening + (seam - opening) * blink
                anchor = opening + (.172 + .132 * span if top else -(.112 + .117 * span))
                v = lip + (anchor - lip) * t
                x = u * (1 + .18 * t)
                outside = max(0, (v - opening) / (anchor - opening))
                volume = (1 - outside ** 1.38) * (
                    globe_depth(x, v) + (.042 if top else .021) + (.020 if top else .012) * sin(t * pi))
                z = .008 + volume - .057 * outside ** 3
                row.append((x, v, z))
            rows.append(row)
        swatches = [EDGE, SKIN, SKIN, FOLD, SKIN, SKIN] if top else [WATERLINE, SKIN, SKIN, SKIN, SKIN, SKIN]
        if not top:
            rows.reverse()
            swatches.reverse()
        grid(mesh, rows, lambda row, col: swatches[row] if col not in (0, 9) or row == 0 else SKIN)
    return mesh
