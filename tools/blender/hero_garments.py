"""Clothing silhouettes for the heroic Wegmensch man: tunic with flared sleeves and skirt, rolled collar,
belt with buckle, bracers, trousers bloused over the boots, and chunky boots with a turned-down cuff.

Only the shapes live here; seams, laces and fabric are painted into the textures. Blender coordinates
(+Z up, -Y forward).
"""

from math import cos, exp, pi, sin

import bmesh
import bpy

from hero_body import RIGS
from hero_parts import shell
from sculpt_forms import Blob, fuse, rounded_box

JOINTS = RIGS[0]
ARM_X = JOINTS['Arm'][0]


def _material(name):
    return bpy.data.materials.get(name) or bpy.data.materials.new(name)


def _is_arm(c):
    return abs(c.x) > ARM_X - .07 and c.z < 1.2


def _lathe(name, rings, wave=0.0, waves=0):
    """A tube through elliptical rings (z, half width, half depth, forward shift), with a wavy lower edge."""
    bm = bmesh.new()
    sides = 48
    loops = []
    for index, (z, rx, ry, shift) in enumerate(rings):
        edge = wave * (index == len(rings) - 1)
        loops.append([bm.verts.new((cos(a) * rx, sin(a) * ry + shift, z + edge * sin(waves * a)))
                      for a in (2 * pi * k / sides for k in range(sides))])
    for upper, lower in zip(loops, loops[1:]):
        for k in range(sides):
            bm.faces.new((upper[k], upper[(k + 1) % sides], lower[(k + 1) % sides], lower[k]))
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    solidify = obj.modifiers.new('Stoff', 'SOLIDIFY')
    solidify.thickness, solidify.offset = .012, 1
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=solidify.name)
    return obj


def tunic(body):
    """Fitted over chest and shoulders, short sleeves flaring at the cuff, a skirt flaring to mid thigh."""
    cloth = _material('Tunika')
    upper = shell(body, 'Tunika oben', cloth,
                  lambda c: .9 < c.z < 1.37 and not (c.z > 1.32 and abs(c.x) < .085) and (not _is_arm(c) or c.z > 1.1),
                  lambda co: .01 + (max(0, 1.15 - co.z) * .25 if abs(co.x) > ARM_X - .07 else 0), .01)
    skirt = _lathe('Rock', [(.97, .175, .135, 0), (.88, .21, .16, .004), (.78, .235, .18, .01), (.68, .255, .19, .014)],
                   .012, 7)
    collar = Blob('Kragen', .003)
    for k in range(24):
        a = 2 * pi * k / 24
        collar.ellipsoid((cos(a) * .085, sin(a) * .08 + .01, 1.315 + .012 * max(0, -sin(a))), (.02, .02, .016), 3)
    return fuse([upper, skirt, collar.mesh()], 'Tunika', voxel=.0025, smooth=8)


def belt(body):
    leather = _material('Leder')
    band = shell(body, 'Guertelband', leather, lambda c: .925 < c.z < .985 and not _is_arm(c), lambda co: .03, .012)
    front = min(v.co.y for v in band.data.vertices if abs(v.co.x) < .02)
    buckle = rounded_box((0, front - .006, .955), (.034, .009, .03), .006, 'Schnalle')
    return fuse([band, buckle], 'Guertel', voxel=.0025, smooth=1)


def bracers(body):
    leather = _material('Leder')
    return shell(body, 'Armschienen', leather, lambda c: _is_arm(c) and .955 < c.z < 1.04,
                 lambda co: .012 + max(0, co.z - 1.0) * .25, .008)


def trousers(body):
    """Loose over the thighs and tucked into the boots."""
    cloth = _material('Hose')
    return shell(body, 'Hose', cloth, lambda c: .36 < c.z < .8 and not _is_arm(c) and abs(c.x) < .26,
                 lambda co: .01 + .01 * exp(-((co.z - .6) / .1) ** 2), .008)


def boot(side):
    x = side * JOINTS['Bein'][0]
    blob = Blob('Stiefel', .003)
    blob.capsule((x, .008, .4), (x, .012, .14), .082, 3)
    blob.capsule((x, .01, .2), (x, .015, .1), .066)
    blob.box((x, -.05, .065), (.086, .15, .062), rounding=.9)
    blob.ellipsoid((x, -.18, .06), (.08, .075, .058))
    blob.ellipsoid((x, .065, .075), (.072, .062, .07), 3)
    sole = rounded_box((x, -.055, .017), (.092, .19, .018), .012, 'Sohle')
    cuff = Blob('Stulpe', .003)
    for k in range(28):
        a = 2 * pi * k / 28
        flare = 1 + .1 * (1 - sin(a)) / 2
        cuff.ellipsoid((x + cos(a) * .094 * flare, sin(a) * .094 * flare + .01, .42), (.026, .026, .05), 3, ('Z', a))
    cuff = cuff.mesh()
    return fuse([blob.mesh(), sole, cuff], 'Stiefel', voxel=.0025, smooth=2)


def garments(body):
    """Every garment as its own high-resolution object, named after its colour region."""
    return [tunic(body), belt(body), bracers(body), trousers(body), *(boot(side) for side in (1, -1))]
