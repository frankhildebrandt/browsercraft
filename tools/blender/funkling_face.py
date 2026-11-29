"""Sculpt connected facial planes onto the subdivided folk skull in Blender rest space."""
from math import exp

import bpy
import numpy as np
from mathutils.bvhtree import BVHTree


def bell(distance, width):
    return exp(-(distance / width) ** 2)


def profile(x, z):
    """Build the brow shelf, recessed orbit, malar plane and lower face."""
    eye = abs(x) - .069
    brow = .030 * bell(eye, .046) * bell(z - 1.605 + .14 * eye, .018)
    socket = -.017 * bell(eye, .036) * bell(z - 1.573, .020)
    cheek = .030 * bell(abs(x) - .092, .047) * bell(z - 1.535 - .20 * eye, .035)
    hollow = -.013 * bell(abs(x) - .094, .040) * bell(z - 1.478, .031)
    chin = .034 * bell(x, .058) * bell(z - 1.414, .024)
    opening = max(0, 1 - (eye / .036) ** 2)
    lids = bell(eye, .036) * (.014 * bell(z - 1.572 - .013 * opening, .006)
                              + .009 * bell(z - 1.572 + .010 * opening, .006))
    return brow + socket + lids + cheek + hollow + chin


def nose(x, z):
    """Project the continuous bridge, tip and nostril wings from the glabella."""
    bridge = .028 * bell(x, .021) * bell(z - 1.563, .051)
    tip = .026 * exp(-((x / .030) ** 2 + ((z - 1.529) / .019) ** 2) ** 1.5)
    wing = .021 * bell(abs(x) - .025, .012) * bell(z - 1.518, .013)
    nostril = .009 * bell(abs(x) - .018, .008) * bell(z - 1.512, .006)
    return bridge + tip + wing - nostril


def mouth(x, z):
    """Raise the lips around a shallow smile and carry their base into the muzzle."""
    width = bell(x, .050)
    seam = 1.465 + .009 * min(1, (x / .054) ** 2)
    bow = .003 * bell(abs(x) - .012, .009)
    upper = .015 * bell(z - seam - .006 - bow, .008)
    lower = .018 * bell(z - seam + .009, .010)
    groove = .007 * bell(z - seam, .0035)
    return width * (.016 * bell(z - seam, .030) + upper + lower - groove)


def sculpt_face(skull):
    """Sample all features on one smooth surface and return its front depth for the lids."""
    sub = skull.modifiers.new('Gesichtsebenen', 'SUBSURF')
    sub.levels = 2
    bpy.context.view_layer.objects.active = skull
    bpy.ops.object.modifier_apply(modifier=sub.name)
    for vertex in skull.data.vertices:
        x, y, z = vertex.co
        front = min(1, max(0, (-y - .014) / .073))
        vertex.co.y -= front * (profile(x, z) + nose(x, z) + mouth(x, z))
    skull.data.update()
    tree = BVHTree.FromObject(skull, bpy.context.evaluated_depsgraph_get())

    def surface(x, z):
        hit = tree.ray_cast((x, -1, z), (0, 1, 0))[0]
        return hit.y

    return surface


def projection_weight(view, position, facing):
    """Keep one pair of painted eyes on the recessed orbital and nasal surfaces."""
    x, y, z = (position[..., i] for i in range(3))
    face = np.clip((.146 - np.abs(x)) / .035, 0, 1) * np.clip((-.074 - y) / .036, 0, 1)
    face *= np.clip((z - 1.407) / .037, 0, 1) * np.clip((1.657 - z) / .033, 0, 1)
    return facing * (1 - face) + (face if view == 'vorne' else 0)
