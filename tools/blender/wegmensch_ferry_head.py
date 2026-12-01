"""The ferrywoman's oval head, mature cheek planes, soft brows and low coiled bun."""
from math import cos, exp, pi, sin

import bpy
import numpy as np

from hero_bust import neck
from hero_bust_hair import SKULL_CENTER, scalp
from hero_hairstyles import bun
from hero_head import head as anatomical_head
from sculpt_clumps import clump
from sculpt_forms import Sculpt, fuse


def bell(offset, spread):
    return np.exp(-(offset / spread) ** 2)


def ramp(value):
    t = np.clip(value, 0, 1)
    return t * t * (3 - 2 * t)


def eye_opening(x, z):
    """The eyelids and their painted margins share a tapered almond-shaped opening."""
    u = (np.abs(x) - .036) / .0168
    line = .1576 + .00135 * u
    fullness = np.clip(1 - u * u, 0, 1) ** .68
    return u, line + .0049 * fullness, line - .0035 * fullness


def mouth_line(x):
    return .071 + .0034 * (x / .035) ** 2 - .0009 * bell(np.abs(x) - .019, .008)


def portrait_depth(x, z):
    """Continuous cheek, orbit, nose and lip planes over the adult female cranium."""
    ax = np.abs(x)
    depth = .106 - .051 * (ax / .087) ** 2.45
    depth += .006 * bell(z - .027, .019) * bell(x, .033)
    depth += .010 * bell(ax - .052, .027) * bell(z - .129 - .18 * (ax - .04), .027)
    depth += .0035 * bell(ax - .060, .021) * bell(z - .062, .045)
    depth -= .003 * bell(ax - .037, .025) * bell(z - .163, .021)
    depth += .004 * bell(ax - .036, .029) * bell(z - .181, .011)
    u, upper, lower = eye_opening(x, z)
    taper = bell(u, .89) ** 2
    depth += .004 * taper * bell(z - .158, .009)
    depth += (.0023 * bell(z - upper - .001, .0030) + .0013 * bell(z - lower + .001, .0032)
              - .0018 * bell(z - upper - .005, .0023)) * taper
    depth += .016 * bell(x, .0125) * bell(z - .146, .038)
    depth += .0195 * bell(x, .014) * bell(z - .118, np.where(z < .118, .017, .014))
    depth += .011 * bell(ax - .0156, .0070) * bell(z - .1105, .0095)
    depth -= .002 * bell(ax - .010, .0045) * bell(z - .106, .0030)
    depth += .0013 * bell(ax - .005, .004) * bell(z - .089, .010)
    seam = mouth_line(x)
    width = np.exp(-(x / .032) ** 4)
    bow = .0038 + .0015 * bell(ax - .009, .005)
    depth += width * (.0042 * bell(z - seam - bow, .0041) + .0050 * bell(z - seam + .0053, .0045)
                      - .0013 * bell(z - seam, .0014))
    depth -= .0017 * bell(ax - (.020 + (.112 - z) * .32), .0045) * bell(z - .092, .021)
    return depth


def face():
    """Reshape the anterior planes; keep the cranium, jaw angle and ears of the female base."""
    base = anatomical_head(1, bpy.data.materials.new('Vorform'), lift=0)
    for vertex in base.data.vertices:
        co = vertex.co
        co.x *= 1 + .10 * exp(-((co.z - .09) / .084) ** 2)
        co.z += .009 * exp(-((co.z - .001) / .042) ** 2) * ramp((-co.y + .012) / .065)
    throat = neck()
    for vertex in throat.data.vertices:
        vertex.co.x *= .86
        vertex.co.y *= .86
    head = fuse([base, throat], 'Kopf', voxel=.0009, smooth=4, subdivide=2)
    clay = Sculpt(head)
    x, y, z = clay.co.T
    influence = (ramp((-y - .023) / .044) * ramp((.088 - np.abs(x)) / .018)
                 * ramp((z - .006) / .024) * ramp((.214 - z) / .028))
    clay.co[:, 1] += (-portrait_depth(x, z) - y) * influence
    clay.commit()
    return fuse([head], 'Kopf', voxel=.0008, smooth=4), []


def hairline(theta):
    """The centre part starts over the forehead; the sides pass behind the ears to the nape."""
    return .93 + .86 * (1 - cos(theta)) / 2 + .26 * sin(theta) ** 2


def hair_cap(head, surface):
    return scalp(head, surface, offset=.0055, boundary=hairline, thickness=.010)


def comb_to_nape(surface, tie):
    """Broad overlapping locks follow the surface all the way from the part to the low tie."""
    locks = []
    for side in (-1, 1):
        for band in range(10):
            width = band / 9
            points, normals = [], []
            for i in range(22):
                t = i / 21
                theta = side * (.06 + (pi - .16) * t)
                polar = (.12 + width * .82) * (1 - t) + tie[1] * t - (.22 - width * .09) * sin(pi * t)
                polar = min(hairline(theta) + .03, polar)
                point, normal = surface.around(theta, polar)
                points.append(point + normal * (.003 + .0045 * sin(pi * t)))
                normals.append(normal)
            locks.append(clump(points, normals, .017 + .002 * width, .006, 'Haar', 2, .40))
    return locks


def low_bun(surface):
    return bun(surface, 1.90, comb_to_nape)
