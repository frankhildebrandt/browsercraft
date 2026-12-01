"""Sculpted fur of the aurochs-folk man: a mane over nape, hump and upper back, a short beard, a forelock
between the horns, bell-shaped fetlock fur over the hooves and a tufted tail.

Fur is a pelt, an offset shell of the body, that ends in a fringe of chunky pointed clumps; strands are left to
the painted texture. Blender coordinates (+Z up, -Y forward).
"""

from math import cos, exp, log1p, pi, sin
import random

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

from auerochse_body import ARM_X, FETLOCK, LEG_X, taper
from hero_garments import material
from hero_parts import shell
from sculpt_clumps import bezier, lock
from sculpt_forms import fuse

DOWN = Vector((0, 0, -1))


class Skin:
    """Finds points on a mesh by casting rays horizontally toward a vertical axis."""

    def __init__(self, obj):
        self.tree = BVHTree.FromObject(obj, bpy.context.evaluated_depsgraph_get())

    def toward(self, axis, angle, z):
        """Surface point and normal around the axis (x, y) at `angle` (0 = front, pi = back) and height z."""
        direction = Vector((sin(angle), -cos(angle), 0))
        origin = Vector((axis[0], axis[1], z)) + direction
        hit, normal, *_ = self.tree.ray_cast(origin, -direction)
        return (hit, normal) if hit else (None, None)


def tuft(root, normal, length, width, thickness, rng, name):
    """One chunky clump hanging straight down from `root`, its tip lifting slightly away from the body."""
    out = Vector((normal.x, normal.y, 0)).normalized()
    sway = Vector((rng.uniform(-.012, .012), rng.uniform(-.012, .012), 0))
    controls = [root - DOWN * .02 - out * .015, root + DOWN * length * .35 + out * .005 + sway,
                root + DOWN * length * .75 + out * .012 + sway * 2, root + DOWN * length + out * .03 + sway * 3]
    return lock(controls, out, out, width, thickness, name, 2, .4, 12)


def fringe(skin, axis, z, angles, length, width, rng, name):
    """Clumps around `axis` at height z, one per angle, hanging from the surface of `skin`."""
    clumps = []
    for angle in angles:
        root, normal = skin.toward(axis, angle + rng.uniform(-.05, .05), z + rng.uniform(-.012, .012))
        if root is not None:
            clumps.append(tuft(root, normal, length * rng.uniform(.85, 1.15), width, width * .4, rng, name))
    return clumps


def spread(centre, half, count):
    """`count` angles evenly from centre - half to centre + half."""
    return [centre + (index / (count - 1) - .5) * 2 * half for index in range(count)]


def _ramp(value, start, width):
    return max(0, min(1, (value - start) / width))


def _head_fade(co):
    """On the head the mane thins out toward its front and side edges, so it blends into the skull."""
    if co.z < 1.5:
        return 1
    return _ramp(co.y, -.06, .07) * _ramp(-abs(co.x), -.12, .05)


def mane(body, rng, crop=0):
    """Follow the withers down to a tapered ridge between the shoulder blades."""
    def hem(c):
        return 1.19 + crop + .14 * min(abs(c.x) / .23, 1)

    def on_back(c):
        if c.z > 1.5:
            return c.y > -.06 and abs(c.x) < .12
        return c.z > hem(c) and c.y > -.035 and abs(c.x) < ARM_X - .1

    def swell(c):
        return .014 * _ramp(c.z, hem(c), .09) * _head_fade(c)

    pelt = shell(body, 'Maehne', material('Maehne'), on_back, swell, .004)
    skin = Skin(pelt)
    clumps = []
    for angle in spread(pi, 1.2, 9):
        flank = abs(sin(angle))
        clumps += fringe(skin, (0, .015), 1.24 + crop + .115 * flank, [angle],
                         .066 - .018 * flank - crop * .35, .046, rng, 'Maehne')
    sides = [*spread(pi * .62, .22, 3), *spread(pi * 1.38, .22, 3)]
    clumps += fringe(skin, (0, -.02), 1.46, sides, .081, .06, rng, 'Maehne')
    return [pelt, *clumps]


def beard(body, rng):
    """A short shaggy beard under the jaw that runs into the dewlap."""
    under_jaw = lambda c: 1.33 < c.z < 1.46 and c.y < -.08 and abs(c.x) < .1
    pelt = shell(body, 'Bart', material('Maehne'), under_jaw, lambda co: .008, .01)
    return [pelt, *fringe(Skin(pelt), (0, -.12), 1.37, spread(0, .9, 6), .08, .06, rng, 'Bart')]


def forelock(rng):
    """A few thick, curly clumps on the crown between the horns, falling forward onto the brow."""
    objects = []
    for index in range(4):
        x = (index - 1.5) * .045 + rng.uniform(-.006, .006)
        controls = [(x, -.04, 1.72), (x * 1.2, -.12, 1.755), (x * 1.3, -.18, 1.71), (x * 1.1, -.19, 1.66)]
        objects.append(lock(controls, (0, 0, 1), (0, -1, .3), .06, .035, 'Stirnlocke', 2, .35, 12))
    return objects


def fetlocks(body, rng, length=.1):
    """Flare the fetlock fur over each hoof and leave a channel between the inner tufts."""
    near_hoof = lambda c: .07 < c.z < .26 and abs(abs(c.x) - LEG_X) < .1
    bell = lambda co: .006 + .03 * max(0, min(1, (.24 - co.z) / .15))
    objects = []
    for side in (1, -1):
        pelt = shell(body, 'Fesselhaar', material('Fell'), lambda c: near_hoof(c) and c.x * side > 0, bell, .015)
        cuff = [pelt, *fringe(Skin(pelt), (side * LEG_X, FETLOCK[0]), .13, spread(pi, pi * 15 / 16, 16),
                              length, .07, rng, 'Fesselhaar')]
        for obj in cuff:
            for vertex in obj.data.vertices:
                inner = side * vertex.co.x
                vertex.co.x = side * (.024 + .012 * log1p(exp((inner - .024) / .012)))
        objects.extend(cuff)
    return objects


def tail(rng, root_height=.93):
    """A long tail from the base of the spine to the calves and the clumps of its tuft."""
    path = bezier([(0, .14, root_height), (0, .26, root_height - .03), (0, .28, .7), (0, .3, .45)], 24)
    shaft = taper(path, (.03, .016), 'Schwanz')
    tip = path[-1]
    clumps = []
    for index in range(8):
        angle = 2 * pi * index / 8
        out = Vector((cos(angle), sin(angle), 0))
        controls = [tip + out * .005 + Vector((0, 0, .04)), tip + out * .03,
                    tip + out * .04 + Vector((0, 0, -.1)), tip + out * .02 + Vector((0, 0, -.2 * rng.uniform(.85, 1.1)))]
        clumps.append(lock(controls, out, out, .045, .022, 'Schwanzquaste', 2, .35, 12))
    return shaft, clumps


def fur(body, seed=7):
    """Mane with beard and forelock, fetlock fur, tail and tail tuft for `body`, each fused into one mass."""
    rng = random.Random(seed)
    hair = fuse([*mane(body, rng), *beard(body, rng), *forelock(rng)], 'Maehne', voxel=.0035, smooth=3)
    hooves = fuse(fetlocks(body, rng), 'Fesselhaar', voxel=.0035, smooth=3)
    shaft, clumps = tail(rng)
    return [hair, hooves, shaft, fuse(clumps, 'Schwanzquaste', voxel=.0035, smooth=2)]
