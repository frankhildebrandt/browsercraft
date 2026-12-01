"""Cut a sleeveless waistcoat from the shaped shirt pattern, following its shoulders precisely."""
from math import exp

import bmesh
import bpy

from wegmensch_shirt import thicken


def clip(points, distance):
    """Clip a cloth face at the cut line, interpolating both the position and the surface normal."""
    result = []
    for i, current in enumerate(points):
        previous = points[i - 1]
        a, b = distance(previous[0]), distance(current[0])
        if (a < 0) != (b < 0):
            t = a / (a - b)
            result.append(tuple(p.lerp(q, t) for p, q in zip(previous, current)))
        if b >= 0:
            result.append(current)
    return result


def opening(co):
    """The front V opens below the shirt neckline, with a round back collar and full shoulder straps."""
    if co.y > -.015:
        return 1
    front = min(1, max(0, (-co.y - .015) / .046))
    return 1.345 - .175 * front + 1.94 * abs(co.x) * front - co.z


def hem(co):
    notch = .018 * exp(-(co.x / .037) ** 2) if co.y < -.035 else 0
    return co.z - .998 - notch


def waistcoat(shirt):
    bm = bmesh.new()
    shirt.data.update()
    for face in shirt.data.polygons:
        if face.material_index != 0:
            continue
        points = [(shirt.data.vertices[i].co.copy(), shirt.data.vertices[i].normal.copy()) for i in face.vertices]
        points = clip(clip(points, opening), hem)
        if len(points) < 3:
            continue
        surface = []
        for co, normal in points:
            offset = .003 + .006 * min(1, max(0, (1.26 - co.z) / .12))
            surface.append(bm.verts.new(co + normal.normalized() * offset))
        bm.faces.new(surface)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.00008)
    mesh = bpy.data.meshes.new('Wams')
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new('Wams', mesh)
    bpy.context.collection.objects.link(obj)
    thicken(obj)
    return obj
