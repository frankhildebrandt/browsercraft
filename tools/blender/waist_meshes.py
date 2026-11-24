"""Sculpt the belt, leather pouch and two apron cuts in waist space."""

from math import copysign, cos, pi, sin

from back_meshes import band, drape
from footwear_meshes import cord, loft
from wardrobe_meshes import Garment

SHADOW, BASE, LIGHT, SECONDARY, TRIM = range(5)


def rounded_corner(value):
    return copysign(abs(value) ** .67, value)


def waist_wrap(mesh, apron=False):
    angles = [-i * 2 * pi / 20 for i in range(20)]
    profiles = [
        (-.083, .501, .557), (-.061, .531, .606), (.025, .550, .630),
        (.132, .538, .620), (.183, .520, .587), (.197, .505, .568),
    ]
    rows = []
    for i, (y, w, d) in enumerate(profiles):
        rows.append([(rounded_corner(sin(t)) * (w + .012 * sin(t * 3 + i)),
                      y + .049 * sin(t - .45) - .028 * cos(t * 2),
                      rounded_corner(cos(t)) * (d + .025 * sin(t * 3 + i * .47))) for t in angles])
    swatches = [SHADOW, BASE, SECONDARY if apron else BASE, LIGHT, BASE]
    # Open at top and bottom. Each binding follows a separate edge of the folded cloth.
    faces, colors = [], []
    n = len(angles)
    for row, swatch in enumerate(swatches):
        for i in range(n):
            a, b = row * n + i, row * n + (i + 1) % n
            faces.append((a, a + n, b + n, b))
            colors.append(swatch)
    mesh.panel([p for row in rows for p in row], faces, colors)
    for row, shade in [(rows[1], SECONDARY), (rows[4], TRIM)]:
        binding = [(x * 1.016, y, z * 1.017) for x, y, z in (*row, row[0])]
        band(mesh, binding, .019, .016, (0, 1, 0), shade)


def folded_tab(mesh, x, size):
    rows = [
        [(x - size, .142, .649), (x + size, .160, .649)],
        [(x - size * .91, -.071, .659), (x + size * .89, -.060, .659)],
    ]
    drape(mesh, rows, lambda r, c: BASE, .041)


def buckle(mesh, x, y, z, width=.132):
    corners = [(x - width / 2, y - .073, z), (x + width / 2, y - .076, z + .005),
               (x + width / 2, y + .071, z + .013), (x - width / 2, y + .075, z)]
    for a, b in zip(corners, (*corners[1:], corners[0])):
        cord(mesh, a, b, .015, TRIM)
    cord(mesh, (x - width * .49, y + .003, z + .006), (x + width * .45, y, z + .010), .010, TRIM)


def pouch():
    mesh = Garment()
    outline = [
        (.64, 1.0), (0, 1.04), (-.64, 1.0), (-.91, .76),
        (-1.0, .20), (-.91, -.64), (-.65, -.91), (0, -1.0),
        (.65, -.91), (.91, -.64), (1.0, .20), (.91, .76),
    ]
    rows = [[(u * w, y, centre + v * depth) for u, v in outline] for y, w, depth, centre in [
        (-.615, .129, .080, .096), (-.572, .158, .105, .110), (-.400, .172, .126, .132),
        (-.227, .168, .110, .128), (-.093, .158, .105, .123), (-.065, .148, .096, .125),
    ]]
    loft(mesh, rows, [SHADOW, BASE, (BASE, BASE, BASE, LIGHT, SECONDARY, LIGHT, SHADOW, SHADOW,
                                     SHADOW, LIGHT, SECONDARY, LIGHT), BASE, LIGHT], (SHADOW, SHADOW))
    # Folded gusset follows the leather thickness on both sides and across the bottom.
    loop = [(x * 1.018, -.554, z * 1.03) for x, _, z in (*rows[1], rows[1][0])]
    band(mesh, loop, .027, .017, (0, 1, 0), SECONDARY)
    for side in (-1, 1):
        seam = [(side * x, y, z) for x, y, z in [(.140, -.103, .185), (.170, -.237, .193), (.174, -.383, .194),
                                                  (.158, -.498, .195), (.117, -.563, .184)]]
        band(mesh, seam, .017, .019, (1, 0, 0), SHADOW)
        for a, b in zip(seam, seam[1:]):
            a, b = a[:2] + (a[2] + .015,), b[:2] + (b[2] + .015,)
            for start in (.18, .60):
                cord(mesh, tuple(x + (y - x) * start for x, y in zip(a, b)),
                     tuple(x + (y - x) * (start + .19) for x, y in zip(a, b)), .005, TRIM)
    flap = [
        [(-.123, -.031, .025), (0, -.020, .035), (.124, -.032, .020)],
        [(-.156, -.033, .170), (-.016, -.028, .216), (.156, -.039, .166)],
        [(-.157, -.110, .231), (0, -.103, .269), (.156, -.124, .231)],
        [(-.124, -.218, .238), (.010, -.278, .265), (.124, -.218, .241)],
    ]
    drape(mesh, flap, lambda row, col: [BASE, LIGHT, SECONDARY][row], .026)
    clasp = [(-.024, -.151, .276), (-.023, -.257, .281), (-.021, -.322, .275)]
    band(mesh, clasp, .063, .023, (1, 0, 0), SHADOW)
    cord(mesh, (-.018, -.273, .267), (-.018, -.273, .304), .026, TRIM)
    # Two leather hangers bridge from the sash to the rear of the pocket.
    for x in [-.103, .103]:
        band(mesh, [(x, .146, -.022), (x, .161, .045), (x, .098, .098), (x, -.096, .100)],
             .048, .034, (1, 0, 0), SHADOW)
    angle = .82
    mesh.points = [(x * cos(angle) + z * sin(angle) + .403, y, -x * sin(angle) + z * cos(angle) + .420)
                   for x, y, z in mesh.points]
    return mesh


def pouch_sash():
    mesh = Garment()
    waist_wrap(mesh)
    folded_tab(mesh, -.254, .112)
    buckle(mesh, -.069, .042, .684, .148)
    # Run the wrapped end past the buckle into a short retaining passage.
    band(mesh, [(-.166, .048, .693), (-.07, .053, .707), (.060, .071, .692), (.220, .095, .631)],
         .078, .022, (0, 1, 0), SECONDARY)
    return mesh


def apron_ties(split=False):
    mesh = Garment()
    waist_wrap(mesh, True)
    # A tied waist stays below the wrap-coat lapels. The loose ends overlap instead of fusing.
    for sign in (-1, 1):
        tie = [(sign * x, y, z) for x, y, z in [
            (.325, .146, -.461), (.190, .105, -.576), (.066, .098, -.660),
            (.134, .026, -.666), (.212, -.117, -.602),
        ]]
        band(mesh, tie, .088, .034, (1, 0, 0), SECONDARY)
    cord(mesh, (-.067, .087, -.675), (.059, .078, -.675), .049, TRIM)
    if split:
        for side in (-1, 1):
            buckle(mesh, side * .278, .051, .612, .098)
    return mesh


def hip_apron(split=False):
    mesh = Garment()
    # The front gathers into the waistband, then curls forward over the thighs.
    params = [
        (.127, .356, .681, .025), (.043, .375, .704, .048),
        (-.137, .418, .726, .089), (-.362, .437, .772, .094),
        (-.555, .426, .808, .096), (-.737, .404, .846, .085), (-.782, .388, .860, .079),
    ]
    panels = [(-1, 1)] if not split else [(-1, -.082), (.081, 1)]
    for left, right in panels:
        cols = [left + i * (right - left) / 10 for i in range(11)]
        rows = []
        for row, (y, w, z, fold) in enumerate(params):
            for_lower = max(0, -y)
            rows.append([(u * w + .022 * sin(y * 4.3),
                          y + (.082 if split else .042) * for_lower
                          + for_lower * (.146 if split else .080) * abs(u)
                          + .033 * sin(4 * u + .8) * for_lower,
                          z - .102 * u * u + fold * cos(u * 13.6 + y * 1.7) * .85) for u in cols])
        def shade(row, col):
            if row == len(rows) - 2 or col in (0, len(cols) - 2):
                return TRIM
            if row == len(rows) - 3:
                return SECONDARY
            return LIGHT if col in (1, 4, 7) else SHADOW if col in (3, 6) else BASE
        drape(mesh, rows, shade, .033)
        hem = [(x, y + .017, z + .011) for x, y, z in rows[-1]]
        band(mesh, hem, .014, .015, (0, 1, 0), TRIM)
    badge_x = .164 if split else .002
    drape(mesh, [[(badge_x - .103, -.205, .848), (badge_x + .103, -.207, .848)],
                 [(badge_x - .100, -.379, .848), (badge_x + .100, -.385, .848)]],
          lambda r, c: BASE, .081)
    return mesh
