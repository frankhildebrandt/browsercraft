"""Original facial forms for the forest elves and the aurochs folk."""

from math import cos, hypot, pi, sin

from mathutils import Vector

from face_meshes import bell, panel_rows
from footwear_meshes import loft
from wardrobe_meshes import Garment


def auricle(outline, center, sweep):
    # A round outer helix leads to a recessed concha and a smaller inner ridge.
    cx, cy = center
    rings = [
        (.69, -.18, -.025, -.30), (.94, -.04, -.013, -.15), (1, 0, 0, .035),
        (.94, 0, .007, .247), (.79, -.008, .004, .279), (.65, -.020, -.005, .142),
        (.47, -.066, -.015, .078), (.28, -.095, -.021, .118), (.13, -.131, -.026, -.041),
    ]
    rows = []
    for scale, shift_x, shift_y, depth in rings:
        row = []
        for u, v in outline:
            x = cx + (u - cx) * scale + shift_x
            y = cy + (v - cy) * scale + shift_y
            z = depth * (.94 - .35 * max(0, x) ** 1.5) - sweep * x ** 2 + .115 * y
            row.append((x, y, z))
        rows.append(row)
    stride = len(outline)
    faces, swatches = [tuple(reversed(range(stride)))], [0]
    for layer, swatch in enumerate((0, 1, 1, 2, 2, 3, 3, 4)):
        for col in range(stride):
            a, b = layer * stride + col, layer * stride + (col + 1) % stride
            faces.append((a, b, b + stride, a + stride))
            swatches.append(swatch)
    faces.append(tuple(range((len(rows) - 1) * stride, len(rows) * stride)))
    mesh = Garment()
    mesh.panel([point for row in rows for point in row], faces, [*swatches, 4])
    return mesh


def elf_ear():
    # This is the right ear. The lower rim rolls into a small lobe at the jaw.
    outline = [
        (-.24, -.24), (-.13, -.37), (.015, -.412), (.17, -.382), (.34, -.262),
        (.52, -.064), (.70, .181), (.86, .446), (.97, .673), (1.02, .838),
        (1.025, .905), (.975, .891), (.879, .814), (.743, .695), (.575, .543),
        (.408, .409), (.24, .329), (.071, .319), (-.091, .254), (-.219, .129),
        (-.286, -.027), (-.281, -.150),
    ]
    return auricle(outline, (.231, .058), .40)


def ox_ear():
    # Lower, swept to the sides, with a broad oval rather than a tall point.
    outline = [
        (-.20, -.15), (-.09, -.31), (.14, -.422), (.37, -.425), (.60, -.331),
        (.82, -.175), (.94, -.015), (.995, .105), (.929, .177), (.774, .222),
        (.54, .249), (.29, .231), (.086, .152), (-.099, .077), (-.216, -.018),
    ]
    return auricle(outline, (.32, -.117), .28)


def ox_horn():
    # The keratin grows from a thick base, sweeps laterally, then curls upward and forward.
    sections = [
        ((-.05, -.02, -.09), .238, .41), ((.015, .145, -.068), .248, .46),
        ((.14, .271, -.05), .238, .453), ((.326, .393, -.042), .202, .40),
        ((.50, .515, -.020), .164, .322), ((.635, .646, .035), .126, .245),
        ((.738, .784, .103), .090, .18), ((.818, .909, .191), .061, .125),
        ((.868, 1.018, .269), .036, .076), ((.887, 1.082, .313), .014, .028),
        ((.891, 1.102, .332), .006, .011),
    ]
    centers = [Vector(point) for point, _, _ in sections]
    rows = []
    for i, (center, (_, spread, depth)) in enumerate(zip(centers, sections, strict=True)):
        tangent = centers[min(i + 1, len(centers) - 1)] - centers[max(0, i - 1)]
        axis = Vector((tangent.y, -tangent.x, 0)).normalized()
        normal = axis.cross(tangent).normalized()
        rows.append([center + axis * (spread * cos(step * pi / 6)) + normal * (depth * sin(step * pi / 6))
                     for step in range(12)])
    mesh = Garment()
    loft(mesh, rows, [0, 1, 1, 2, 1, 2, 2, 3, 3, 3], (0, 3))
    return mesh


def nostril_distance(u, y):
    lateral = abs(u) - .545
    tilt = .155 + .39 * lateral - .075 * (lateral / .18) ** 2
    return hypot(lateral / .169, (y - tilt) / .092)


def ox_muzzle():
    # Height, width and projection from the lower lip through the bridge.
    profile = [
        (-.63, .382, -.031), (-.56, .542, .194), (-.48, .728, .477), (-.407, .858, .684),
        (-.34, .934, .853), (-.275, .972, .905), (-.216, .992, .966), (-.164, 1, 1.007),
        (-.116, 1.014, 1.025), (-.065, 1.026, 1.04), (-.018, 1.030, 1.040), (.024, 1.029, 1.038),
        (.062, 1.028, 1.030), (.092, 1.021, 1.016), (.118, 1.008, 1.004), (.148, .994, .994),
        (.176, .976, .977), (.204, .949, .956), (.235, .918, .921), (.27, .88, .87),
        (.318, .810, .767), (.38, .698, .598), (.45, .557, .420), (.535, .440, .276),
        (.626, .372, .155), (.715, .341, .073), (.81, .313, .022), (.877, .296, -.025),
    ]
    columns = [i / 18 for i in range(-18, 19)]
    rows = []
    for y, width, projection in profile:
        row = []
        for u in columns:
            bowl = nostril_distance(u, y)
            base = projection * (1 - abs(u) ** 2.8) ** 1.16
            rim = .055 * bell(bowl, 1.01, .32)
            cavity = -.278 * bell(bowl, .0, .76)
            upper_lip = .054 * bell(abs(u), .32, .40) * bell(y, -.194, .066)
            philtrum = -.028 * bell(u, 0, .106) * bell(y, -.132, .085)
            lower_lip = .044 * bell(u, 0, .63) * bell(y, -.387, .079)
            jaw_blend = .265 * bell(y, -.427, .218) * abs(u) ** 3.8
            depth = base + rim + cavity + upper_lip + philtrum + lower_lip - jaw_blend - .027
            row.append((u * width * .5, y, depth))
        rows.append(row)

    def swatch(row, column):
        y = (profile[row][0] + profile[row + 1][0]) / 2
        u = (columns[column] + columns[column + 1]) / 2
        bowl = nostril_distance(u, y)
        pad = hypot(u / .873, (y - .064) / .310)
        if bowl < .63:
            return 4
        if bowl < .92:
            return 5
        if bowl < 1.24 or pad < .91:
            return 3
        return 2 if pad < 1.10 else 1

    mesh = Garment()
    panel_rows(mesh, rows, swatch)
    return mesh


def ox_lips(show_teeth=False):
    # The upper lip spans the entire pad. The lower lip rolls into the chin,
    # and both narrow into skin where the commissure meets the cheeks.
    columns = [i / 12 for i in range(-12, 13)]
    aperture = .125 if show_teeth else .049
    sections = [
        (-.388, -.076), (-.291, .091), (-.192, .285), (-.123 - .38 * aperture, .424),
        (-.06 - .66 * aperture, .365), (-aperture, .216), (aperture, .236),
        (.168, .311), (.239, .230), (.314, .082), (.396, -.076),
    ]
    rows = []
    for y, z in sections:
        row = []
        for u in columns:
            fade = max(.025, (1 - u * u) ** .74)
            seam = .032 * u * u - .019 * bell(abs(u), .66, .27)
            row.append((u / 2, y * fade + seam, z * fade - abs(u) ** 4 * .052))
        rows.append(row)
    swatches = [3, 3, 6, 2, 0, 4, 0, 6, 3, 3]
    mesh = Garment()
    panel_rows(mesh, rows, lambda row, col: swatches[row] if 1 <= col < len(columns) - 2 else 3)
    if show_teeth:
        enamel = [[(u * .5, y * (1 - u * u) ** .74, .254 * (1 - u * u) ** .74 + .012)
                   for u in columns[4:-4]] for y in (-.008, .094)]
        panel_rows(mesh, enamel, lambda row, col: 5)
    return mesh
