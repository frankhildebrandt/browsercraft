"""Heroic Wegmensch heads: the tuned portrait skull with nose and ears, joined into one mesh.

The skull, nose and ear sources are shared with the runtime portrait heads (face_meshes.py and
wayfarer_meshes.py); here they are proportioned more heroically and joined so a single texture can be
painted over the whole head. Coordinates are Blender's (+Z up, -Y forward) relative to the head joint,
with the chin near the joint.
"""

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

from face_meshes import skull, wayfarer_nose
from wayfarer_meshes import wayfarer_ear

# Head width, height and depth, skull options, and nose size per presentation (0 = man, 1 = woman).
HEADS = {
    0: {'size': (.2, .282, .236), 'skull': {'human': 'balanced', 'jaw': 1.0, 'chin': 1.12, 'cheeks': .92},
        'nose': (.048, .084, .026), 'ear': (.046, .07, .045)},
    1: {'size': (.182, .27, .225), 'skull': {'human': 'narrow', 'jaw': .84, 'chin': .84, 'cheeks': .98},
        'nose': (.038, .07, .02), 'ear': (.04, .064, .04)},
}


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
    mold.points = [(x * width, y * height + lift, z * depth) for x, y, z in mold.points]
    cranium = _object(mold, f'Kopf {presentation}', material)
    tree = BVHTree.FromObject(cranium, bpy.context.evaluated_depsgraph_get())

    def front(x, y):
        hit = tree.ray_cast(Vector((x, -1, y)), Vector((0, 1, 0)))[0]
        return -hit.y if hit else 0

    nose = wayfarer_nose()
    nx, ny, nz = spec['nose']
    base = height * .4 + lift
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
