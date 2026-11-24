"""Sculpt an almond aperture with a convex globe and paired lid shapes."""

from math import cos, pi, sin, sqrt

from wardrobe_meshes import Garment

COLUMNS = [-.5, -.466, -.39, -.279, -.146, 0, .146, .279, .39, .466, .5]
SCLERA, SCLERA_SHADE, IRIS_RIM, IRIS, IRIS_LIGHT, PUPIL, GLINT, SKIN, FOLD, EDGE, WATERLINE = range(11)
# Lid lift above and below center, and the roundness of each aperture.
ALMOND = (.316, .304, .79)
ROUND = (.406, .351, .55)

# Aperture, iris radius and globe volume for the more distinct eye silhouettes.
EYE_PROFILES = {
    'fennec': ((.354, .342, .73), (.288, .456), .145),
    'lynx': ((.382, .333, .71), (.270, .447), .119),
    'wayfarer': ((.309, .261, .83), (.224, .397), .096),
    'grave': ((.292, .291, .75), (.235, .383), .098),
}


def arch(u):
    return max(0.0, 1 - (2 * u) ** 2) ** .72


def aperture(u, form):
    top, bottom, curve = form
    span = max(0, 1 - (2 * u) ** 2) ** curve
    corner = .011 + .018 * u
    return corner + .008 + span * top, corner - .007 - span * bottom, corner - span * bottom * .69


def globe_depth(u, v):
    return .002 + .077 * arch(u) ** .83 * sqrt(max(0.0, 1 - (v / .72) ** 2))


def profile_depth(u, v, bulge):
    section = max(0, 1 - (u / .604) ** 2 - (v / .827) ** 2)
    return .002 + bulge * sqrt(section) * arch(u) ** .60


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


def optics(form=ALMOND, *, profile=None):
    mesh = Garment()
    # Iris and sclera are adjacent rings of one convex surface, so they cannot cross.
    if profile is None:
        iris = (.234, .408)
        depth = globe_depth
    else:
        form, iris, bulge = EYE_PROFILES[profile]

        def depth(u, v):
            return profile_depth(u, v, bulge)

    center_x, center_y = (-.030, .019) if profile == 'grave' else (-.023, .027) if profile else (-.030, .024)
    angles = [i * 2 * pi / 24 for i in range(24)]
    directions = [(iris[0] * cos(a), iris[1] * sin(a)) for a in angles]
    limits = []
    for dx, dy in directions:
        lo, hi = 0, 4
        for _ in range(15):
            r = (lo + hi) / 2
            x, y = center_x + dx * r, center_y + dy * r
            top, bottom, _ = aperture(x, form)
            if -.5 <= x <= .5 and bottom <= y <= top:
                lo = r
            else:
                hi = r
        limits.append(lo)
    irises = [min(1, limit * .974) for limit in limits]
    rings = [tuple(radius * edge for edge in irises) for radius in ([.40, .52, .71, .962, 1] if profile else [.38, .50, .66, .967, 1])]
    if profile in ('wayfarer', 'lynx'):
        # The lid crops the iris. Its horizontal aperture must not squash the pupil.
        rings = [tuple(min(radius, cap * margin) for cap in irises)
                 for radius, margin in ((.34, .75), (.44, .81), (.69, .88), (.946, .96), (1, 1))]
    rings.extend(tuple(iris + (limit - iris) * amount for iris, limit in zip(irises, limits, strict=True))
                 for amount in [.42, .74, 1])
    points = []
    for ring in rings:
        for radius, (dx, dy) in zip(ring, directions, strict=True):
            x, y = center_x + dx * radius, center_y + dy * radius
            points.append((x, y, depth(x, y)))
    sides = len(angles)
    faces = [tuple(range(sides))]
    colors = [PUPIL]
    for row, slot in enumerate([PUPIL, IRIS_LIGHT, IRIS, IRIS_RIM, SCLERA, SCLERA, SCLERA]):
        for i, angle in enumerate(angles):
            a = row * sides + i
            b = row * sides + (i + 1) % sides
            faces.extend(((a, a + sides, b + sides), (a, b + sides, b)))
            colors.extend([SCLERA_SHADE if row >= 4 and sin(angle) > .31 else slot] * 2)
    mesh.panel(points, faces, colors)
    if profile == 'lynx':
        disc(mesh, -.077, .155, .025, .034, [.48, .73, 1],
             lambda u, v: depth(u, v) + .0035, [GLINT, IRIS_LIGHT, IRIS], 18)
    else:
        disc(mesh, -.094, .134, .032 if not profile else .026, .045 if not profile else .037, [1],
             lambda u, v: depth(u, v) + .006, [GLINT], 8)
    return mesh


def eyelids(blink, form=ALMOND, *, profile=None):
    mesh = Garment()
    if profile is None:
        depth = globe_depth
    else:
        form, _, bulge = EYE_PROFILES[profile]

        def depth(u, v):
            return profile_depth(u, v, bulge)

    bands = [0, .103, .201, .375, .621, .822, 1] if profile else [0, .085, .25, .45, .69, .86, 1]
    for top in (True, False):
        rows = []
        for t in bands:
            row = []
            for u in COLUMNS:
                upper, lower, contact = aperture(u, form)
                opening = upper if top else lower
                span = arch(u)
                seam = contact + (-.010 if top else .012)
                lip = opening + (seam - opening) * blink
                anchor = opening + (.14 + .29 * span if top else -(.102 + .178 * span))
                v = lip + (anchor - lip) * t
                x = u * (1 + .19 * t)
                # Keep the moving lid over the globe. Only the part outside the
                # opening tapers back into the forehead or cheek.
                outside = max(0, (v - opening) / (anchor - opening))
                fold_volume = (.037 if top else .020) if profile in ('grave', 'wayfarer') else .034 if profile and not top else .010
                volume = (1 - outside) ** 2 * (1 + 2 * outside) * (
                    depth(x, v) + (.024 if top else .016) * span
                    + fold_volume * sin(t * pi) * span)
                z = .002 + volume - .018 * outside ** 8
                row.append((x, v, z))
            rows.append(row)
        swatches = [EDGE, SKIN, SKIN, FOLD, SKIN, SKIN] if top else [WATERLINE, SKIN, SKIN, SKIN, SKIN, SKIN]
        if profile and top:
            swatches = [EDGE, WATERLINE, SKIN, FOLD, SKIN, SKIN]
        if not top:
            rows.reverse()
            swatches.reverse()
        def lid_color(row, col):
            if profile in ('grave', 'wayfarer') and col == 0 and row == (0 if top else len(bands) - 2):
                return WATERLINE
            return swatches[row] if col not in (0, 9) or row == 0 else SKIN

        grid(mesh, rows, lid_color)
    return mesh
