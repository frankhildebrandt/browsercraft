"""One tailored linen upper body: sleeves grow continuously out of the round armholes."""
from math import atan2, cos, exp, pi, sin

import bmesh
import bpy
from mathutils import Vector

STEPS = 32
ARMHOLE = 4
LEVELS = [(.969, .166, .133), (.986, .167, .135), (1.025, .180, .142), (1.10, .201, .148),
          (1.16, .221, .15), (1.22, .255, .143), (1.282, .256, .12),
          (1.308, .158, .098), (1.33, .083, .077), (1.332, .082, .076)]


def shirt_rings(bm, drop, spread, neckline):
    """Elliptical rows define the loose chest and collar, which dips to a V in front."""
    rings = []
    for z, rx, ry in LEVELS:
        ring = []
        for k in range(STEPS):
            angle = 2 * pi * k / STEPS
            x, y = rx * cos(angle), ry * sin(angle)
            split = drop * exp(-(x / spread) ** 2) if y < 0 else 0
            ring.append(bm.verts.new((x, y + .005, z - split * max(0, (z - neckline) / (1.332 - neckline)))))
        rings.append(ring)
    return rings


def sleeve(bm, edge, side, material_index, travel):
    """Round the shoulder from the armhole to its free, slightly tilted cuff."""
    angles = [atan2((v.co.z - 1.221) / .061, (v.co.y - .005) / .1) for v in edge]
    start = [v.co.copy() for v in edge]
    for t in (.26, .60, .94, 1.):
        rim = []
        for i, angle in enumerate(angles):
            cuff = Vector((side * (.321 + .080 * sin(angle)), .004 + .087 * cos(angle), 1.091 + .017 * sin(angle)))
            point = start[i].lerp(cuff, t)
            point.x += side * .020 * sin(pi * t)
            point.z += .037 * sin(pi * t)
            vertex = bm.verts.new(point)
            if travel is not None:
                vertex[travel] = t
            rim.append(vertex)
        for k in range(len(edge)):
            face = bm.faces.new([edge[k - 1], edge[k], rim[k], rim[k - 1]])
            face.material_index = material_index
        edge = rim


def blouse(*, drop=.067, spread=.040, neckline=1.278, pattern=False):
    bm = bmesh.new()
    travel = bm.verts.layers.float.new('Aermelverlauf') if pattern else None
    rings = shirt_rings(bm, drop, spread, neckline)

    def at(j, i):
        return rings[j][i % STEPS]

    for j in range(len(rings) - 1):
        for k in range(STEPS):
            armhole = (k + ARMHOLE) % (STEPS // 2) < 2 * ARMHOLE
            if not (4 <= j < 6 and armhole):
                bm.faces.new([at(j, k), at(j, k + 1), at(j + 1, k + 1), at(j + 1, k)])
    for side, center in ((1, 0), (-1, STEPS // 2)):
        lo, hi = center - ARMHOLE, center + ARMHOLE
        edge = [*(at(6, k) for k in range(lo, hi + 1)), at(5, hi),
                *(at(4, k) for k in range(hi, lo - 1, -1)), at(5, lo)]
        sleeve(bm, edge, side, int(pattern), travel)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new('Leinen')
    bm.to_mesh(mesh)
    bm.free()
    if pattern:
        for name in ('Schnitt Rumpf', 'Schnitt Ärmel'):
            mesh.materials.append(bpy.data.materials.new(name))
    obj = bpy.data.objects.new('Leinen', mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    smooth = obj.modifiers.new('Stofffall', 'SUBSURF')
    smooth.levels = 2
    bpy.ops.object.modifier_apply(modifier=smooth.name)
    if not pattern:
        thicken(obj)
    return obj


def thicken(obj):
    bpy.context.view_layer.objects.active = obj
    layer = obj.modifiers.new('Stoffdicke', 'SOLIDIFY')
    layer.thickness = .008
    bpy.ops.object.modifier_apply(modifier=layer.name)
