"""Sculpted hairstyles and beards for the heroic Wegmenschen, built from clumped locks.

Every lock is a flattened, tapering tube laid over the actual head surface. Its `Straehnen` UV layer runs
around the lock (u) and from root to tip (v), so the baked texture can paint strands along the flow.
Styles follow the editor's order: 1 short, 2 side part, 3 crest, 4 ponytail, 5 shoulder length,
6 bun, 7 double braids, 8 top knot. Beards: 2 moustache, 3 goatee, 4 full beard, 5 braided beard.
Coordinates are Blender's (+Z up, -Y forward).
"""

from math import cos, pi, sin

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

SIDES = 8


def hairline(theta):
    """Polar angle of the hairline: high on the forehead, over the ears at the sides, low at the nape."""
    return .66 + 1.6 * (1 - cos(theta)) / 2


class Skull:
    """Ray-casts onto the head mesh to place locks on its real surface."""

    def __init__(self, head):
        self.tree = BVHTree.FromObject(head, bpy.context.evaluated_depsgraph_get())
        points = [head.matrix_world @ vertex.co for vertex in head.data.vertices]
        low = Vector([min(p[i] for p in points) for i in range(3)])
        high = Vector([max(p[i] for p in points) for i in range(3)])
        self.center = (low + high) / 2 + Vector((0, .01, .02))
        self.size = high - low

    def direction(self, theta, phi):
        """Unit direction at azimuth `theta` (0 = face, positive toward +X) and polar angle `phi` (0 = top)."""
        return Vector((sin(phi) * sin(theta), -sin(phi) * cos(theta), cos(phi)))

    def surface(self, theta, phi, lift=0.0):
        return self.along(self.direction(theta, phi), lift)

    def along(self, direction, lift=0.0):
        """Surface point in a direction from the skull center, lifted outward."""
        direction = direction.normalized()
        hit = self.tree.ray_cast(self.center + direction * .5, -direction)[0]
        point = hit if hit else self.center + direction * self.size.z * .5
        return point + direction * lift, direction


def tube(stations, name):
    """A closed, flattened tube through (point, outward, width, thickness) stations with flow UVs."""
    bm = bmesh.new()
    flow = bm.loops.layers.uv.new('Straehnen')
    rings = []
    count = len(stations)
    for index, (point, outward, width, thickness) in enumerate(stations):
        ahead = stations[min(index + 1, count - 1)][0] - stations[max(index - 1, 0)][0]
        tangent = ahead.normalized() if ahead.length > 1e-6 else Vector((0, 0, -1))
        across = tangent.cross(outward).normalized()
        if across.length < 1e-6:
            across = Vector((1, 0, 0))
        up = across.cross(tangent).normalized()
        rings.append([bm.verts.new(point + across * cos(a) * width + up * sin(a) * thickness)
                      for a in (side * 2 * pi / SIDES for side in range(SIDES))])
    for row in range(count - 1):
        for side in range(SIDES):
            nxt = (side + 1) % SIDES
            face = bm.faces.new((rings[row][side], rings[row + 1][side], rings[row + 1][nxt], rings[row][nxt]))
            for loop, (u, v) in zip(face.loops, ((side, row), (side, row + 1), (side + 1, row + 1), (side + 1, row))):
                loop[flow].uv = (u / SIDES, v / (count - 1))
    for ring in (rings[0], rings[-1]):
        face = bm.faces.new(ring if ring is rings[-1] else list(reversed(ring)))
        for loop in face.loops:
            loop[flow].uv = (.5, 0 if ring is rings[0] else 1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    return obj


def surface_lock(skull, path, width, volume=.012, tip=.25, hang=None):
    """Stations of a lock following the head through (theta, phi) waypoints, then optionally hanging free.

    Waypoints are blended as directions, so a lock can cross the crown or wrap around the head.
    `hang` is (length, forward) of a free end that falls down from the last surface point.
    """
    stations = []
    steps = 10
    directions = [skull.direction(theta, phi) for theta, phi in path]
    for i in range(steps + 1):
        t = i / steps
        segment = min(len(path) - 2, int(t * (len(path) - 1)))
        local = t * (len(path) - 1) - segment
        lift = .004 + volume * sin(pi * min(1, t * 1.2)) ** .7
        point, outward = skull.along(directions[segment].lerp(directions[segment + 1], local), lift)
        taper = 1 if hang else 1 - (1 - tip) * t ** 1.6
        stations.append((point, outward, width * taper, width * .34 * taper + .002))
    if hang:
        length, forward = hang
        point, outward, *_ = stations[-1]
        for i in range(1, 6):
            t = i / 5
            drop = point + Vector((outward.x * .015 * t, outward.y * .015 * t - forward * t, -length * t))
            taper = 1 - t * t * (1 - tip)
            stations.append((drop, outward, width * taper, width * .3 * taper + .002))
    return stations


def braid(top, length, width):
    """A plaited braid hanging from `top`: alternating lobes along a gently swinging line."""
    stations = []
    for i in range(16):
        t = i / 15
        swing = sin(t * pi * 7) * width * .25
        point = top + Vector((swing, .01 * t, -length * t))
        lobe = .75 + .25 * abs(cos(t * pi * 7))
        taper = 1 - .55 * t
        stations.append((point, Vector((0, 1, 0)), width * lobe * taper, width * .8 * lobe * taper))
    return stations


def fan(start, end, count):
    return [start + (end - start) * i / (count - 1) for i in range(count)]


def style_locks(skull, style, man):
    """Lock stations for one hairstyle."""
    w = skull.size.x
    locks = []
    if style in (1, 2, 5):
        part = .38 if style != 1 else 0
        for i, theta in enumerate(fan(-pi + .15, pi - .15, 22)):
            front = cos(theta)
            if style == 1:
                # Swept back from a raised front; the tips flick toward the crown and the nape.
                end = hairline(theta)
                path = [(theta, end), (theta * .9, .45), (theta * .5 + (pi if abs(theta) > 1.6 else 0) * 0, .12)]
                locks.append(surface_lock(skull, path, w * .2, .03 + .02 * max(0, front), .3))
            else:
                side = 1 if theta > part else -1
                start = (part + side * .05, .1)
                if front > .55:
                    # Fringe locks sweep away from the part toward the temple.
                    path = [start, (theta + side * .35, .55), (theta + side * .75, hairline(theta) + .1)]
                    locks.append(surface_lock(skull, path, w * .2, .03, .25))
                else:
                    long = style == 5
                    end = hairline(theta) + (.05 if long else 0)
                    hang = (skull.size.z * (.75 if abs(theta) > 1.2 else .45), .0) if long else None
                    locks.append(surface_lock(skull, [start, (theta, .9), (theta, end)], w * .21, .035, .3, hang))
    elif style == 3:
        for i, phi in enumerate(fan(.95, -1.5, 11)):
            theta = 0 if phi > 0 else pi
            base, outward = skull.surface(theta, abs(phi), .004)
            lean = Vector((0, .05, .03)) if phi > 0 else Vector((0, .05, -.02))
            height = .085 * (1 - abs(phi + .2) * .35)
            stations = [(base + (outward * height + lean) * t, outward, w * .1 * (1 - t * .9) + .002, w * .05 * (1 - t))
                        for t in (0, .35, .7, 1)]
            locks.append(stations)
        for theta in fan(-1.3, 1.3, 7):
            locks.append(surface_lock(skull, [(theta * .2, .2), (theta * .4, .6)], w * .16, .006, .5))
    elif style in (4, 6, 7, 8):
        tie = {4: (pi, 1.35), 6: (pi, 1.05), 7: None, 8: (0, .05)}[style]
        for theta in fan(-pi + .2, pi - .2, 20):
            if style == 7:
                side = 1 if theta >= 0 else -1
                target = (side * 1.85, 1.7)
                path = [(side * .04, .1), (theta, .8), target]
            elif style == 8:
                path = [(theta, hairline(theta)), (theta, .7), (theta * .5, .15)]
            else:
                path = [(theta, hairline(theta)), (theta, .55), tie]
            locks.append(surface_lock(skull, path, w * .19, .016, .55))
        if style == 4:
            point, outward = skull.surface(pi, 1.35, .02)
            tail = [(point + Vector((0, .03 * t + .02 * t * t, -.26 * t)), Vector((0, 1, 0)),
                     w * .13 * (1 - .7 * t) + .004, w * .1 * (1 - .6 * t) + .003) for t in fan(0, 1, 10)]
            locks.append(tail)
        if style == 6:
            point, outward = skull.surface(pi, 1.05, .035)
            for k in range(6):
                angle = k / 6 * 2 * pi
                ring = [(point + Vector((cos(angle + a) * .035, outward.y * .02 + sin(angle + a) * .012, sin(angle + a) * .035)),
                         outward, w * .09, w * .05) for a in fan(0, 2.2, 6)]
                locks.append(ring)
        if style == 7:
            for side in (1, -1):
                top, _ = skull.surface(side * 1.85, 1.75, .01)
                locks.append(braid(top, .3, w * .15))
        if style == 8:
            top, outward = skull.surface(0, .12, .02)
            for k in range(5):
                angle = k / 5 * 2 * pi
                twist = [(top + Vector((cos(angle + t * 3) * .03 * (1 - t * .6), sin(angle + t * 3) * .03 * (1 - t * .6), .07 * t)),
                          Vector((cos(angle), sin(angle), 0)), w * .08 * (1 - t * .5), w * .04) for t in fan(0, 1, 7)]
                locks.append(twist)
    return locks


def beard_locks(skull, beard):
    w = skull.size.x
    locks = []
    if beard in (2, 4, 5):
        for side in (1, -1):
            # Moustache: from under the nose out over the mouth corners.
            path = [(side * .08, 1.95), (side * .45, 2.05), (side * .6, 2.3)]
            locks.append(surface_lock(skull, path, w * .07, .01, .3))
    if beard == 3:
        for side in (-1, 0, 1):
            path = [(side * .12, 2.25), (side * .05, 2.6)]
            locks.append(surface_lock(skull, path, w * .08, .012, .2, (.05, .01)))
    if beard in (4, 5):
        # From the sideburns along the jaw to the chin, leaving the mouth free.
        for theta in fan(-1.45, 1.45, 13):
            outer = abs(theta) > .9
            start = (theta, 1.7) if outer else (theta, 2.42)
            path = [start, (theta * .85, 2.4 if outer else 2.65), (theta * .5, 2.85)]
            hang = (.07 if beard == 4 else .02, .01)
            locks.append(surface_lock(skull, path, w * .15, .02, .35, hang))
        if beard == 5:
            for side in (1, -1):
                top, _ = skull.surface(side * .2, 2.75, .01)
                locks.append(braid(top, .14, w * .06))
    return locks


def scalp(head, skull, style, name):
    """A thin cap over the skull inside the hairline, so no skin shows between the locks."""
    bm = bmesh.new()
    bm.from_mesh(head.data)
    bm.normal_update()
    flow = bm.loops.layers.uv.new('Straehnen')
    keep_low = 2.26
    doomed = []
    for face in bm.faces:
        offset = face.calc_center_median() - skull.center
        offset = Vector((offset.x / skull.size.x, offset.y / skull.size.y, offset.z / skull.size.z))
        theta_cos = -offset.y / max(1e-6, (offset.x ** 2 + offset.y ** 2) ** .5)
        phi = Vector((0, 0, 1)).angle(offset.normalized())
        limit = .66 + (1 - theta_cos) / 2 * (keep_low - .66)
        if phi > limit or face.normal.dot(offset) < 0:
            doomed.append(face)
    bmesh.ops.delete(bm, geom=doomed, context='FACES')
    for vertex in bm.verts:
        vertex.co += vertex.normal * .003
    for face in bm.faces:
        for loop in face.loops:
            loop[flow].uv = (.5, .05)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def join(objects, name, material):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    result = bpy.context.view_layer.objects.active
    result.name = name
    result.data.materials.clear()
    result.data.materials.append(material)
    for polygon in result.data.polygons:
        polygon.use_smooth = True
    return result


def hairstyles(head, material, man):
    """One mesh object per hairstyle (Haar_1 … Haar_8) and, for men, per beard (Bart_2 … Bart_5)."""
    skull = Skull(head)
    meshes = {}
    for style in range(1, 9):
        parts = [scalp(head, skull, style, f'Kopfhaut {style}')]
        parts += [tube(stations, f'Strähne {style}') for stations in style_locks(skull, style, man)]
        meshes[f'Haar_{style}'] = join(parts, f'Haar_{style}', material)
    if man:
        for beard in range(2, 6):
            parts = [tube(stations, f'Bart {beard}') for stations in beard_locks(skull, beard)]
            meshes[f'Bart_{beard}'] = join(parts, f'Bart_{beard}', material)
    return meshes
