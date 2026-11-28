"""Sculpted hair clumps: leaf-shaped, tapering locks with strand grooves and a pointed, curled tip.

Coordinates are Blender's (+Z up, -Y forward). A clump follows a centre line; each station knows which way
is "out" (away from the skin), so the flat side of the clump lies on the head.
"""

from math import cos, pi, sin

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

SIDES = 14


class Surface:
    """Places clumps on a sculpt by ray casting from the front or from the skull centre."""

    def __init__(self, obj, center):
        self.tree = BVHTree.FromObject(obj, bpy.context.evaluated_depsgraph_get())
        self.center = Vector(center)

    def front(self, x, z):
        """Surface point and normal seen from the front at (x, z)."""
        hit, normal, *_ = self.tree.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)))
        return (hit, normal) if hit else (Vector((x, 0, z)), Vector((0, -1, 0)))

    def side(self, sign, y, z):
        """Surface point and normal seen from the side (sign = +1 right, -1 left) at depth y and height z."""
        hit, normal, *_ = self.tree.ray_cast(Vector((sign, y, z)), Vector((-sign, 0, 0)))
        return (hit, normal) if hit else (Vector((0, y, z)), Vector((sign, 0, 0)))

    def around(self, theta, phi):
        """Surface point and normal in the direction (azimuth theta from the face, polar phi from the top)."""
        direction = Vector((sin(phi) * sin(theta), -sin(phi) * cos(theta), cos(phi)))
        hit, normal, *_ = self.tree.ray_cast(self.center + direction, -direction)
        return (hit, normal) if hit else (self.center + direction * .1, direction)


def width_profile(t, swell=.25):
    """Leaf outline: narrow root, widest at `swell`, tapering to a point."""
    if t < swell:
        return .55 + .45 * sin(t / swell * pi / 2)
    return max(0.0, cos((t - swell) / (1 - swell) * pi / 2)) ** .8


def clump(points, outward, width, thickness, name='Strähne', grooves=2, swell=.25):
    """A closed lock along `points` (Vectors); `outward` gives the direction away from the skin per point."""
    count = len(points)
    bm = bmesh.new()
    rings = []
    for index, (point, out) in enumerate(zip(points, outward)):
        t = index / (count - 1)
        ahead = points[min(index + 1, count - 1)] - points[max(index - 1, 0)]
        tangent = ahead.normalized()
        across = tangent.cross(out).normalized()
        up = across.cross(tangent).normalized()
        w = width * width_profile(t, swell) + 1e-4
        h = thickness * (.35 + .65 * width_profile(t, swell)) + 1e-4
        ring = []
        for k in range(SIDES):
            a = 2 * pi * k / SIDES
            u, v = cos(a), sin(a)
            # Strand grooves cut into the outer face; the inner face lies flat on the head.
            dent = 0.0
            if v > 0:
                for g in range(grooves):
                    centre = (g + 1) / (grooves + 1) * 2 - 1
                    dent += .45 * np.exp(-((u - centre) / .16) ** 2)
            ring.append(bm.verts.new(point + across * (u * w) + up * (v * h * (1 - dent) if v > 0 else v * h * .45)))
        rings.append(ring)
    for lower, upper in zip(rings, rings[1:]):
        for k in range(SIDES):
            n = (k + 1) % SIDES
            bm.faces.new((lower[k], lower[n], upper[n], upper[k]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    return obj


def bezier(controls, steps=14):
    """Points on a smooth curve through quadratic Bézier segments between control-point midpoints."""
    controls = [Vector(c) for c in controls]
    if len(controls) < 3:
        return [controls[0].lerp(controls[-1], i / steps) for i in range(steps + 1)]
    points = []
    segments = len(controls) - 2
    for s in range(segments):
        start = controls[0] if s == 0 else (controls[s] + controls[s + 1]) / 2
        end = controls[-1] if s == segments - 1 else (controls[s + 1] + controls[s + 2]) / 2
        middle = controls[s + 1]
        n = max(2, steps // segments)
        for i in range(n + (1 if s == segments - 1 else 0)):
            t = i / n
            points.append(start * (1 - t) ** 2 + middle * 2 * t * (1 - t) + end * t * t)
    return points


def lock(controls, out_start, out_end, width, thickness, name='Strähne', grooves=2, swell=.25, steps=14):
    """A clump along a Bézier through `controls`, its outward direction blending from start to end."""
    points = bezier(controls, steps)
    outward = [Vector(out_start).lerp(Vector(out_end), i / (len(points) - 1)).normalized() for i in range(len(points))]
    return clump(points, outward, width, thickness, name, grooves, swell)
