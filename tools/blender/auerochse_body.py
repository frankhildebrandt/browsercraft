"""The body of an aurochs-folk man as clay masses: shoulder hump, deep chest, thick neck, long bovine head
with forward-curving horns, digitigrade legs on cloven hooves and a tufted tail.

Blender coordinates (+Z up, -Y forward). The joints are hero_body.RIGS['auerochse'], the game rig's heights
with broader shoulders and hips, so the existing motion clips drive the sculpt.
"""

from math import cos, pi, sin

import bmesh
import bpy
from mathutils import Vector

from hero_body import RIGS
from sculpt_clumps import bezier
from sculpt_forms import Blob, fuse

JOINTS = RIGS['auerochse']
ARM_X, LEG_X = JOINTS['Arm'][0], JOINTS['Bein'][0]
HOCK = (.075, .2)
FETLOCK = (-.035, .075)


def torso():
    """Keep the flanks below the broad chest clear of the wrapped forearms in the rest pose."""
    blob = Blob('Rumpf', .005)
    blob.ellipsoid((0, .005, 1.15), (.27, .16, .16))
    blob.ellipsoid((0, .052, 1.35), (.205, .103, .125), 3)
    blob.capsule((0, .055, 1.36), (0, .073, 1.19), .095)
    blob.capsule((0, .02, 1.25), (0, -.1, 1.43), .11)
    # A broad upper chest that runs into the shoulders: separate or low pectorals read as a bust.
    blob.box((0, -.075, 1.245), (.23, .06, .07), 2, .9)
    blob.ellipsoid((0, -.005, .99), (.17, .125, .11))
    blob.ellipsoid((0, .01, .88), (.2, .135, .1))
    for side in (1, -1):
        blob.capsule((side * .05, .05, 1.37), (side * .3, .02, 1.29), .07, 3)
        blob.ellipsoid((side * .17, .04, 1.12), (.092, .09, .14), 3)
        blob.ellipsoid((side * .08, .07, .87), (.1, .085, .095), 3)
    obj = blob.mesh()
    for vertex in obj.data.vertices:
        z = vertex.co.z
        waist = max(0, min(1, (z - .94) / .06, (1.24 - z) / .1))
        vertex.co.x *= 1 - .13 * waist * waist * (3 - 2 * waist)
    return obj


def arm(side):
    x = side * ARM_X
    blob = Blob('Arm', .005)
    blob.ellipsoid((side * .345, .005, 1.265), (.1, .1, .095), 2.5)
    blob.capsule((x, .005, 1.25), (x, .01, 1.06), .085)
    blob.ellipsoid((x - side * .005, -.04, 1.15), (.065, .06, .085), 3)
    blob.ellipsoid((x + side * .01, .045, 1.16), (.06, .06, .09), 3)
    blob.ellipsoid((x, -.005, .995), (.08, .076, .085), 3)
    blob.capsule((x, 0, 1.04), (x, 0, JOINTS['Hand'][1] + .005), .056)
    return blob.mesh()


def leg(side):
    """Thigh and knee as usual, then the shin runs back to a high hock and forward again to the fetlock."""
    x = side * LEG_X
    knee = JOINTS['Stiefel'][1]
    blob = Blob('Bein', .005)
    blob.capsule((x, 0, .87), (x, -.015, knee + .01), .1)
    blob.ellipsoid((x + side * .01, -.04, .68), (.085, .075, .16), 3)
    blob.ellipsoid((x, -.03, knee), (.065, .065, .055), 3)
    blob.capsule((x, -.015, knee), (x, HOCK[0], HOCK[1]), .066)
    blob.ellipsoid((x, .05, .31), (.085, .085, .12), 3)
    blob.capsule((x, HOCK[0], HOCK[1]), (x, FETLOCK[0], FETLOCK[1]), .052)
    blob.ellipsoid((x, FETLOCK[0], FETLOCK[1]), (.062, .062, .052), 3)
    return blob.mesh()


def hooves(side):
    """Two dark toes of horn below the fetlock, slightly splayed."""
    x = side * LEG_X
    blob = Blob('Huf', .004)
    for toe in (1, -1):
        blob.box((x + toe * .046, -.09, .05), (.044, .085, .05), 4, .5)
        blob.ellipsoid((x + toe * .046, -.15, .048), (.04, .05, .045), 4)
    return blob.mesh()


def head():
    """Broad skull, a short face down to a deep, broad muzzle, heavy brow, cheeks, jaw, dewlap and sideways ears."""
    blob = Blob('Kopf', .004)
    blob.ellipsoid((0, -.07, 1.59), (.15, .13, .13))
    blob.capsule((0, -.15, 1.6), (0, -.25, 1.5), .1)
    blob.ellipsoid((0, -.28, 1.48), (.12, .085, .095), 3)
    blob.ellipsoid((0, -.2, 1.42), (.09, .09, .05), 3)
    blob.ellipsoid((0, -.15, 1.635), (.145, .055, .045), 3)
    blob.ellipsoid((0, -.14, 1.36), (.07, .09, .08), 3)
    for side in (1, -1):
        blob.ellipsoid((side * .095, -.16, 1.52), (.055, .075, .065), 3)
        blob.ellipsoid((side * .055, -.365, 1.48), (.024, .022, .028), 4, negative=True)
        blob.ellipsoid((side * .19, -.06, 1.575), (.09, .022, .042), 3, ('Y', side * -.35))
    return blob.mesh()


def eyes():
    """Two dark eyeballs set into the sides of the face under the brow."""
    objects = []
    for side in (1, -1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.024, location=(side * .112, -.19, 1.58), segments=24, ring_count=12)
        bpy.context.object.name = 'Auge'
        objects.append(bpy.context.object)
    return objects


def taper(points, radii, name, sides=20):
    """A closed tube along `points` whose radius shrinks along `radii` (start, end)."""
    bm = bmesh.new()
    rings = []
    for index, point in enumerate(points):
        t = index / (len(points) - 1)
        tangent = (points[min(index + 1, len(points) - 1)] - points[max(index - 1, 0)]).normalized()
        across = tangent.cross(Vector((0, 0, 1)) if abs(tangent.z) < .9 else Vector((1, 0, 0))).normalized()
        up = across.cross(tangent)
        radius = radii[0] + (radii[1] - radii[0]) * t ** 1.3
        rings.append([bm.verts.new(point + (across * cos(a) + up * sin(a)) * radius)
                      for a in (2 * pi * k / sides for k in range(sides))])
    for lower, upper in zip(rings, rings[1:]):
        for k in range(sides):
            bm.faces.new((lower[k], lower[(k + 1) % sides], upper[(k + 1) % sides], upper[k]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def horns():
    """Long horns growing outward from the skull, then curving forward and up like an aurochs' lyre."""
    objects = []
    for side in (1, -1):
        path = bezier([(side * .08, -.1, 1.66), (side * .32, -.06, 1.67), (side * .45, -.18, 1.73),
                       (side * .39, -.34, 1.82)], 30)
        objects.append(taper(path, (.05, .007), 'Horn'))
    return objects


def physique():
    """Torso, limbs and head as one watertight sculpt."""
    parts = [torso(), *(arm(side) for side in (1, -1)), *(leg(side) for side in (1, -1)), head()]
    return fuse(parts, 'Koerper', voxel=.004, smooth=4)
