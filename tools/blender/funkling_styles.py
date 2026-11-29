"""Derive interchangeable caps from the painted scalp, preserving UVs and the hairline."""
from math import cos, exp, sin
import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

from sculpt_bake import join
from sculpt_clumps import clump


def subset(source, indices, keep, name):
    """Copy selected faces with UVs, or remove them from the original body."""
    bm = bmesh.new()
    bm.from_mesh(source.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if (f.index in indices) != keep], context='FACES')
    if keep:
        mesh = bpy.data.meshes.new(name)
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
    else:
        obj = source
    bm.to_mesh(obj.data)
    bm.free()
    return obj


def hairstyle(point, index):
    """Shape the crown and nape; preserve a continuous rim against the face."""
    x, y, z = point
    crown = max(0, (z - 1.63) / .13)
    back = max(0, (y - .095) / .195)
    height = (0, -.018, .018, .066, .012, .006, .012, .008, .025)[index]
    length = (0, -.018, -.02, -.03, -.16, -.12, .02, -.14, .045)[index]
    if index == 3:
        height *= exp(-(x / .058) ** 2) * (.65 + .35 * cos(65 * y))
    if index == 2:
        x += .043 * crown
    if index == 5:
        x *= 1 + .48 * back
    if index == 7:
        x *= 1 + 1.8 * back
        length *= min(1, abs(x) / .035)
    if index == 8:
        x += .039 * back * sin(22 * y)
    return Vector((x, y, z + height * crown + length * back))


def chin_fluff(index, cranium):
    """Short down, a parted moustache, a point, a full fringe and paired twists."""
    counts = (2, 3, 7, 4)
    count = counts[index - 2]
    pieces = []
    for k in range(count):
        t = (2 * k + 1) / count - 1
        x = t * (.066 if index == 4 else .050)
        z = 1.475 if index == 2 else 1.405 + .018 * t * t
        y = cranium.ray_cast((x, -1, z), (0, 1, 0))[0].y - .002
        length = (.011, .045, .034, .055)[index - 2]
        end = x * (2 if index == 2 else .45 if index == 3 else .95)
        path = [Vector((x, y, z)), Vector(((x + end) / 2, y - .009, z - length * .4)),
                Vector((end, y - .006, z - length * (1 - .3 * t * t)))]
        pieces.append(clump(path, [Vector((0, -1, 0))] * 3, .014 if index != 2 else .02,
                            .007, grooves=1))
    return join(pieces, f'Bart_{index}')


def parts(body, high):
    """Split along the baked material boundary, then bind all alternatives to the head."""
    dep = bpy.context.evaluated_depsgraph_get()
    cap = max((o for o in high if o.name.split('.')[0] == 'Haar'), key=lambda o: len(o.data.vertices))
    scalp = BVHTree.FromObject(cap, dep)
    neighbours = [BVHTree.FromObject(o, dep) for o in high if o != cap and
                  any(v.co.z > 1.4 for v in o.data.vertices)]
    indices = set()
    for face in body.data.polygons:
        p = face.center
        if p.z < 1.4:
            continue
        distance = scalp.find_nearest(p)[3]
        if all(tree.find_nearest(p)[3] > distance for tree in neighbours):
            indices.add(face.index)
    skull = next(o for o in high if o.name.startswith('Haut') and o != high[0])
    cranium = BVHTree.FromObject(skull, dep)
    rim_vertices = {v for f in body.data.polygons if f.index in indices for v in f.vertices} & {
        v for f in body.data.polygons if f.index not in indices for v in f.vertices}
    rim = KDTree(len(rim_vertices))
    for index in rim_vertices:
        rim.insert(body.data.vertices[index].co, index)
    rim.balance()
    caps = []
    for index in range(9):
        obj = subset(body, indices, True, f'Haar_{index}')
        for v in obj.data.vertices:
            distance = rim.find(v.co)[2]
            blend = min(1, distance / .038)
            target = hairstyle(v.co, index) if index else cranium.find_nearest(v.co)[0]
            v.co = v.co.lerp(target, blend * blend * (3 - 2 * blend))
        caps.append(obj)
    subset(body, indices, False, body.name)
    return [*caps, *(chin_fluff(i, cranium) for i in range(2, 6))]
