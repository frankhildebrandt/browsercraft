"""Brows, moustache, beard and swept-back hair of the clay bust, built from sculpted clumps."""

from math import cos, pi

import bmesh
import bpy
from mathutils import Vector

from sculpt_clumps import Surface, lock
from sculpt_forms import fuse

SKULL_CENTER = (0, -.01, .15)


def _lerp(a, b, t):
    return a + (b - a) * t


def brows(surface):
    """Heavy, spiky brows: a few big tufts per side, the inner ones standing up, the outer ones flicking out."""
    parts = []
    for side in (1, -1):
        for i, t in enumerate((0, .25, .5, .75, 1)):
            x, z = .01 + t * .06, .179 + t * .008 + (i % 2) * .004
            dx, dz = _lerp(.45, .8, t), _lerp(.8, .35, t)
            length = .028 + .01 * t
            # Each tuft is drawn on the face and laid onto the brow, so it hugs the forehead as it rises.
            path = [(x - dx * .006, z - dz * .006, -.003), (x + dx * length * .45, z + dz * length * .45, .007),
                    (min(x + dx * length + .003, .078), z + dz * length + .003, .003)]
            controls, normals = [], []
            for px, pz, lift in path:
                point, normal = surface.front(side * px, pz)
                controls.append(point + normal * lift)
                normals.append(normal)
            parts.append(lock(controls, normals[0], normals[-1], .016, .009, 'Braue', 2, .22))
    return parts


def moustache(surface):
    """A full moustache from under the nose to just past the mouth corners, its tips turning down."""
    parts = []
    for side in (1, -1):
        for i in range(6):
            t = i / 5
            path = [(.003 + t * .022, .102 - t * .005, .002), (.024 + t * .014, .088 - t * .006, .007),
                    (.044 + t * .008, .074 - t * .008, .007), (.05 + t * .004, .062 - t * .008, .004)]
            controls, normals = [], []
            for x, z, lift in path:
                point, normal = surface.front(side * x, z)
                controls.append(point + normal * lift)
                normals.append(normal)
            controls[0] -= normals[0] * .006
            parts.append(lock(controls, normals[0], normals[-1], .016 - t * .003, .01, 'Schnurrbart', 2, .22))
    return parts


def sideburns(surface):
    """Sideburns from the temples down in front of the ears, ending at the angle of the jaw."""
    parts = []
    for side in (1, -1):
        for i in range(5):
            t = i / 4
            # Each lock grows out of the side hair at the temple and runs down in front of the ear.
            theta = side * _lerp(1.66, 1.34, t)
            top, n0 = surface.around(theta * .98, .78 + t * .06)
            mid, nm = surface.around(theta, 1.3 + t * .05)
            low, n1 = surface.around(theta * .97, 1.75 + t * .08)
            parts.append(lock([top - n0 * .005, mid + nm * .003, low + n1 * .0005], n0, n1, .017, .007, 'Koteletten', 2, .3))
    return parts


def hairline(theta):
    """Polar angle of the hairline: high on the forehead, low at the nape."""
    return .5 + 1.05 * (1 - cos(theta)) / 2


def hair(surface):
    """Swept-back hair with volume on top, short at the sides and tucked at the nape."""
    parts = []
    for i in range(13):
        t = i / 12 - .5
        # A raised front that rolls up and back, swept slightly to one side, settling over the crown.
        root, n0 = surface.around(t * 1.8, hairline(t * 1.8) + .03)
        front, n1 = surface.around(t * 1.5 + .2, hairline(t * 1.8) - .12)
        crown, n2 = surface.around(pi - t * 1.4 - .25, .3)
        back, n3 = surface.around(pi - t * 1.2, .95)
        rise = .034 * (1 - abs(t) * 1.4)
        controls = [root - n0 * .004, front + n1 * (rise + .008), crown + n2 * (.016 + rise * .3), back + n3 * .006]
        parts.append(lock(controls, n0, n3, .03, .022, 'Haar', 2, .2, 20))
    for side in (1, -1):
        for i in range(4):
            t = i / 3
            start, n0 = surface.around(side * _lerp(1.2, 1.65, t), _lerp(.8, 1.2, t))
            end, n1 = surface.around(side * _lerp(2.25, 2.55, t), _lerp(.9, 1.3, t))
            middle = (start + end) / 2 + (n0 + n1).normalized() * .006
            parts.append(lock([start - n0 * .004, middle, end + n1 * .002], n0, n1, .03, .014, 'Haar', 2, .25))
    for i in range(7):
        t = i / 6 - .5
        start, n0 = surface.around(pi + t * 1.4, .65)
        middle, nm = surface.around(pi + t * 1.3, 1.1)
        end, n1 = surface.around(pi + t * 1.2, 1.55)
        parts.append(lock([start + n0 * .006, middle + nm * .01, end + n1 * .002], n0, n1, .034, .018, 'Haar', 2, .25))
    return parts


def scalp(head, surface, offset=.004, boundary=hairline, thickness=0):
    """A shell over the skull inside the hairline, so no skin shows between the clumps."""
    bm = bmesh.new()
    bm.from_mesh(head.data)
    bm.normal_update()
    centre = surface.center
    doomed = []
    for face in bm.faces:
        direction = (face.calc_center_median() - centre).normalized()
        phi = Vector((0, 0, 1)).angle(direction)
        theta = Vector((0, -1)).angle_signed(Vector((direction.x, direction.y))) if direction.xy.length > 1e-6 else 0
        if phi > boundary(theta) + .05:
            doomed.append(face)
    bmesh.ops.delete(bm, geom=doomed, context='FACES')
    for vertex in bm.verts:
        direction = (vertex.co - centre).normalized()
        phi = Vector((0, 0, 1)).angle(direction)
        theta = Vector((0, -1)).angle_signed(Vector((direction.x, direction.y))) if direction.xy.length > 1e-6 else 0
        # The shell thins out toward the hairline so its edge does not show as a step.
        edge = min(1.0, max(0.0, (boundary(theta) + .05 - phi) / .15))
        vertex.co += vertex.normal * offset * edge
    mesh = bpy.data.meshes.new('Kopfhaut')
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new('Kopfhaut', mesh)
    bpy.context.collection.objects.link(obj)
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    if thickness:
        bpy.context.view_layer.objects.active = obj
        solid = obj.modifiers.new('Geschlossene Kopfhaube', 'SOLIDIFY')
        solid.thickness, solid.offset = thickness, -1
        bpy.ops.object.modifier_apply(modifier=solid.name)
    return obj


def all_hair(head):
    """Hair and facial hair as two sculpted masses: clumps fused at their roots, free at their tips."""
    surface = Surface(head, SKULL_CENTER)
    top = fuse([scalp(head, surface), *hair(surface), *sideburns(surface)], 'Haar', voxel=.0009, smooth=1)
    face = fuse([*brows(surface), *moustache(surface)], 'Gesichtshaar', voxel=.0008, smooth=1)
    return [top, face]
