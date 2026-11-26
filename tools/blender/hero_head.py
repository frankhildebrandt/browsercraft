"""Heroic Wegmensch heads: the tuned portrait skull with nose and ears, joined into one mesh.

The skull, nose and ear sources are shared with the runtime portrait heads (face_meshes.py and
wayfarer_meshes.py); here they are proportioned more heroically and joined so a single texture can be
painted over the whole head. Coordinates are Blender's (+Z up, -Y forward) relative to the head joint,
with the chin near the joint.
"""

from math import copysign, exp

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

from face_meshes import skull, wayfarer_nose
from wayfarer_meshes import wayfarer_ear

# Head width, height and depth, skull options, and nose size per presentation (0 = man, 1 = woman).
HEADS = {
    0: {'size': (.2, .282, .236), 'skull': {'human': 'balanced', 'jaw': 1.0, 'chin': 1.12, 'cheeks': .92},
        'nose': (.046, .07, .026), 'ear': (.046, .07, .045),
        'planes': {'brow': .05, 'cheekbone': .03, 'hollow': .03, 'jowl': .07, 'jaw': .035, 'chin': .035}},
    1: {'size': (.182, .27, .225), 'skull': {'human': 'narrow', 'jaw': .84, 'chin': .84, 'cheeks': .98},
        'nose': (.036, .06, .02), 'ear': (.04, .064, .04),
        'planes': {'brow': .022, 'cheekbone': .035, 'hollow': .03, 'jowl': .09, 'jaw': 0, 'chin': .01}},
}

# Height of the nose root above the chin, relative to the head height.
NOSE_BASE = .43


def bell(x, center, spread):
    return exp(-((x - center) / spread) ** 2)


def smooth(edge0, edge1, x):
    t = max(0, min(1, (x - edge0) / (edge1 - edge0)))
    return t * t * (3 - 2 * t)


def carve_planes(point, size, planes):
    """Sharpen the stylized planes: brow ridge, cheekbones, the hollow below them, a squarer jaw and chin.

    `point` is in runtime head space (+Y up, +Z forward) with the chin at y = 0.
    """
    width, height, depth = size
    x, y, z = point
    u, v, f = abs(x) / width, y / height, z / depth
    face = smooth(.05, .32, f)
    z += depth * planes['brow'] * bell(v, .645, .04) * bell(u, .2, .17) * face
    x += copysign(width * planes['cheekbone'] * bell(v, .46, .05) * bell(u, .36, .09) * face, x)
    z += depth * planes['cheekbone'] * .5 * bell(v, .46, .05) * bell(u, .3, .1) * face
    x -= copysign(width * planes['hollow'] * bell(v, .3, .07) * bell(u, .38, .1) * smooth(-.1, .25, f), x)
    # The lower cheeks taper into the chin instead of bulging; the jaw angle sits back toward the ear.
    x -= copysign(width * planes['jowl'] * bell(v, .1, .1) * smooth(.12, .32, u), x)
    x += copysign(width * planes['jaw'] * bell(v, .15, .06) * bell(f, -.12, .18), x)
    z += depth * planes['chin'] * bell(v, .05, .05) * bell(u, 0, .14)
    return x, y, z


def _object(garment, name, material):
    obj = garment.object(name, [material] * 8)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    return obj


def head(presentation, material, lift=-.035):
    """Return one joined head object; `lift` shifts the chin relative to the head joint."""
    spec = HEADS[presentation]
    width, height, depth = spec['size']
    mold = skull(**spec['skull'])
    planes = spec['planes']
    mold.points = [carve_planes((x * width, y * height, z * depth), spec['size'], planes) for x, y, z in mold.points]
    mold.points = [(x, y + lift, z) for x, y, z in mold.points]
    cranium = _object(mold, f'Kopf {presentation}', material)
    tree = BVHTree.FromObject(cranium, bpy.context.evaluated_depsgraph_get())

    def front(x, y):
        hit = tree.ray_cast(Vector((x, -1, y)), Vector((0, 1, 0)))[0]
        return -hit.y if hit else 0

    nose = wayfarer_nose()
    nx, ny, nz = spec['nose']
    base = height * NOSE_BASE + lift
    nose.points = [(x * nx, base + y * ny, front(x * nx, base + y * ny) + z * nz) for x, y, z in nose.points]
    parts = [cranium, _object(nose, 'Nase', material)]
    ex, ey, ez = spec['ear']
    for side in (1, -1):
        ear = wayfarer_ear()
        ear.points = [(side * (width * .46 + x * ex), height * .43 + lift + y * ey, -depth * .03 + z * ez)
                      for x, y, z in ear.points]
        part = _object(ear, 'Ohr', material)
        if side < 0:
            for polygon in part.data.polygons:
                polygon.flip()
        parts.append(part)
    bpy.ops.object.select_all(action='DESELECT')
    for part in parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = cranium
    bpy.ops.object.join()
    return cranium
