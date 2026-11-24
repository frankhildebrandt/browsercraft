"""Close-fitting side-part and lateral ear in the Wegmenschen head space."""

from math import cos, floor, pi, sin

from compact_meshes import compact_ear
from face_meshes import HUMAN_MERIDIANS, bell, panel_rows, skull
from footwear_meshes import loft
from wardrobe_meshes import Garment


def wayfarer_ear():
    ear = compact_ear()
    # Turn the open bowl toward the side of the head. The helix sweeps back.
    ear.points = [(.49 * x + .80 * z, y - .031 * x, -.86 * x + .49 * z) for x, y, z in ear.points]
    return ear


def side_part():
    mesh = Garment()
    skull_points = skull(human='balanced').points
    stride = HUMAN_MERIDIANS
    rings = [skull_points[i:i + stride] for i in range(0, len(skull_points), stride)]

    def surface(angle, t, relief=0):
        side, forward = sin(angle), cos(angle)
        rim = .61 + .208 * max(0, forward) - .188 * max(0, -forward)
        rim += .049 * bell(angle % (2 * pi), .43, .32) * max(0, forward)
        rim -= .111 * bell(forward, .28, .166)
        rim += .021 * sin(9 * angle + .72) + .010 * sin(17 * angle)
        y = min(.995, rim + (.995 - rim) * t)
        index = -angle * stride / (2 * pi)
        col = floor(index)
        f = index - col
        # Sample the actual anatomical shell along this meridian.
        line = [tuple(a + (b - a) * f for a, b in zip(r[col % stride], r[(col+1) % stride])) for r in rings]
        low, high = next((a, b) for a, b in zip(line, line[1:]) if a[1] <= y <= b[1])
        v = (y - low[1]) / (high[1] - low[1])
        x, _, z = [a + (b - a) * v for a, b in zip(low, high)]
        ridge = .5 + .5 * cos(12 * angle - 11 * t + 1.1 * sin(3 * angle - 2 * t))
        thickness = .013 + (.026 + .037 * ridge ** 2) * sin(pi * max(0, t)) + relief
        return (x + side * thickness, y + .045 * t + relief * t, z + forward * thickness)

    courses = [i / 12 for i in range(13)]
    angles = [-i * 2 * pi / stride for i in range(stride)]
    rows = [[surface(a, t) for a in angles] for t in courses]
    loft(mesh, rows, [1] * (len(rows) - 1), (0, 1))
    for i in range(17):
        tip = i * 2 * pi / 17
        rows = []
        for j in range(10):
            t = j / 9
            a = tip + (.81 + .17 * cos(2 * tip)) * t
            half_span = .19 * sin(pi * t) ** .62 + .012
            row = []
            for u in (-1, -.56, -.14, .34, .74, 1):
                height = -.037 * (1-t) + t * (.88 + .054 * sin(tip))
                crest = .036 * sin(pi * t) ** .60 * (1 - u*u)
                row.append(surface(a + u * half_span, height, crest - .002))
            rows.append(row)
        panel_rows(mesh, rows, lambda j, k: 3 if k in (0, 4) else 2 if k == 1 else 1)
    return mesh
