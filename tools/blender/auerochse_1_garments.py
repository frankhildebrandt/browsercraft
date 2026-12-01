"""The surveyor's wrapped wool vest, felt yoke, split indigo skirt and linen forearm wraps."""
from math import cos, pi, sin

import bpy

from hero_garments import lathe, material
from hero_parts import shell
from sculpt_forms import Blob, fuse


def split_skirt():
    """Leave a walking slit at the left side under the overlapping wrap."""
    rings = [(.982, .201, .163, 0), (.86, .243, .184, 0), (.705, .265, .2, .015),
             (.6, .278, .21, .18), (.495, .286, .214, .29)]
    segments = 56
    points, faces = [], []
    for z, width, depth, half_slit in rings:
        for i in range(segments + 1):
            angle = -.46 + half_slit + (2 * pi - 2 * half_slit) * i / segments
            pleat = (1 - z) * .012 * cos(6 * angle)
            points.append(((width + pleat) * cos(angle), (depth + pleat) * sin(angle) - .005, z))
    for row in range(len(rings) - 1):
        for i in range(segments):
            a = row * (segments + 1) + i
            faces.append((a, a + segments + 1, a + segments + 2, a + 1))
    mesh = bpy.data.meshes.new('Rock')
    mesh.from_pydata(points, [], faces)
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    skirt = bpy.data.objects.new('Rock', mesh)
    bpy.context.collection.objects.link(skirt)
    thickness = skirt.modifiers.new('Filz', 'SOLIDIFY')
    thickness.thickness = .009
    bpy.context.view_layer.objects.active = skirt
    bpy.ops.object.modifier_apply(modifier=thickness.name)
    return skirt


def bodice(c):
    """Cut the neck and armholes from a closed torso shell, clear of the lower jaw and wrists."""
    width = .209 + .074 * max(0, min(1, (c.z - 1.075) / .16))
    neck = 1.367 - .037 * max(0, 1 - abs(c.x) / .168) * (c.y < -.035)
    return .966 < c.z < neck and abs(c.x) < width and (c.z < 1.28 or c.y > -.168)


def vest(body):
    """Fit the sleeveless vest, shoulder yoke, raised diagonal lapel and flared basque."""
    wool = material('Weste')
    base = shell(body, 'Weste', wool, bodice, lambda c: .009, .006)
    basque = lathe('Weste', [(1.025, .206, .157, 0), (.976, .226, .18, -.006),
                             (.915, .242, .197, -.007), (.841, .266, .212, -.009)])
    base = fuse([base, basque], 'Weste', voxel=.0035, smooth=2)

    def on_yoke(c):
        hem = 1.215 + (.035 if c.y < 0 else -.022) + .059 * abs(c.x) / .25
        return bodice(c) and c.z > hem

    yoke = shell(body, 'Joch', material('Joch'), on_yoke, lambda c: .015, .006)

    def overlap(c):
        seam = -.15 + (c.z - 1) * .98
        return bodice(c) and c.y < -.045 and seam - .092 < c.x < seam and c.z < 1.33

    lapel = shell(body, 'Besatz', wool, overlap, lambda c: .021, .006)
    return [base, yoke, lapel]


def belt():
    """Close the narrow belt with one pale bone clasp at the overlap."""
    band = lathe('Guertel', [(1.045, .222, .176, .01), (1.037, .226, .186, .01),
                             (1.004, .226, .186, .01), (.998, .222, .176, .01)])
    clasp = Blob('Knebel', .002)
    clasp.capsule((-.027, -.172, 1.02), (.027, -.172, 1.02), .012)
    for x in (-.03, .03):
        clasp.ellipsoid((x, -.172, 1.02), (.011, .009, .019), 3)
    return [band, clasp.mesh()]


def garments(body):
    linen = shell(body, 'Wickel', material('Leinen'),
                  lambda c: .928 < c.z < 1.078 and abs(c.x) > .26,
                  lambda c: .006 + .004 * (abs(c.z - 1.003) > .064), .005)
    return [split_skirt(), *vest(body), *belt(), linen]
