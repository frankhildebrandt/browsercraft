"""Hands, clothing shells and sculpted hair for the heroic Wegmensch figures (Blender, +Z up, -Y forward)."""

from math import cos, pi, sin

import bmesh
import bpy
from mathutils import Vector

from hand_meshes import hand
from hero_body import RIGS

HAND_SCALE = {0: 1.32, 1: 1.12}


def _finish(obj, material):
    obj.data.materials.clear()
    obj.data.materials.append(material)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    return obj


def hands(presentation, material, scale=None):
    """Large, loosely curled hands at both wrists with the thumbs forward and the palms toward the body."""
    x, height = RIGS[presentation]['Hand']
    scale = scale or HAND_SCALE[presentation]
    objects = []
    for side in (1, -1):
        mold = hand(relaxed=True)
        # Turn the runtime hand (thumb at -x, palm toward -z) a quarter around the vertical axis,
        # in runtime coordinates (+Y up, +Z forward) as the shared hand mold uses them.
        mold.points = [(side * (x + z * scale), y * scale + height, -u * scale) for u, y, z in mold.points]
        obj = _finish(mold.object('Hand', [material] * 8), material)
        if side < 0:
            for polygon in obj.data.polygons:
                polygon.flip()
        objects.append(obj)
    return objects


def shell(source, name, material, keep, push, thickness=.007):
    """Copy the faces of `source` for which `keep(center)` holds and push them out to form a garment.

    `push(co)` returns the outward offset of a vertex, which lets hems flare or cuffs roll.
    """
    bm = bmesh.new()
    bm.from_mesh(source.data)
    bm.normal_update()
    doomed = [face for face in bm.faces if not keep(face.calc_center_median())]
    bmesh.ops.delete(bm, geom=doomed, context='FACES')
    for vertex in bm.verts:
        vertex.co += vertex.normal * push(vertex.co)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    solidify = obj.modifiers.new('Stoffstärke', 'SOLIDIFY')
    solidify.thickness = thickness
    solidify.offset = 1
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=solidify.name)
    return _finish(obj, material)


def clothes(body, presentation, materials):
    """Tunic with short sleeves and a flared hem, belt, trousers and turned-down boots."""
    arm_x = RIGS[presentation]['Arm'][0]
    torso = lambda c: abs(c.x) < arm_x - .07 or c.z > 1.13
    tunic = shell(body, 'Tunika', materials['primary'],
                  lambda c: .74 < c.z < 1.39 and torso(c) and not (c.z > 1.33 and abs(c.x) < .09),
                  lambda co: .012 + max(0, .98 - co.z) * .22)
    belt = shell(body, 'Guertel', materials['leather'], lambda c: .91 < c.z < .985 and abs(c.x) < arm_x - .07,
                 lambda co: .03, .012)
    trousers = shell(body, 'Hose', materials['secondary'],
                     lambda c: .3 < c.z < .95 and (abs(c.x) < arm_x - .06 or c.z < .7), lambda co: .007)
    boots = shell(body, 'Stiefel', materials['leather'], lambda c: c.z < .37,
                  lambda co: .014 + max(0, co.z - .3) * .25, .01)
    return [tunic, belt, trousers, boots]


def _lock(elements, points, radii, stiffness=2.0):
    for (a, b), (ra, rb) in zip(zip(points, points[1:]), zip(radii, radii[1:])):
        steps = max(2, int((Vector(b) - Vector(a)).length / (min(ra, rb) * .6)))
        for i in range(steps):
            t = i / steps
            element = elements.new()
            element.co = Vector(a).lerp(Vector(b), t)
            element.radius = ra + (rb - ra) * t
            element.stiffness = stiffness


def hair(presentation, head_size, material, lift=-.035):
    """Chunky, sculpted hair built from metaball locks over the skull and converted into a mesh."""
    width, height, depth = head_size
    base = RIGS[presentation]['Kopf'][1] + lift
    center = Vector((0, .012, base + height * .6))
    radius = Vector((width * .5, depth * .5, height * .45))
    ball = bpy.data.metaballs.new('Haar')
    ball.resolution = .006
    ball.threshold = .6
    elements = ball.elements

    def on_skull(theta, phi, lift_out=0.0):
        direction = Vector((sin(phi) * sin(theta), -sin(phi) * cos(theta), cos(phi)))
        return center + Vector((direction.x * radius.x, direction.y * radius.y, direction.z * radius.z)) * (1 + lift_out)

    if presentation == 0:
        # Short hair swept back from a raised front, with clipped sides.
        for i in range(13):
            theta = -1.75 + i * 3.5 / 12
            front = cos(theta)
            path = [on_skull(theta * .3, .1, .07), on_skull(theta, .6, .06 + .03 * front), on_skull(theta, 1.0 + .35 * (1 - front), .01)]
            _lock(elements, path, [.034, .03, .02])
        for i in range(11):
            theta = pi - 1.7 + i * 3.4 / 10
            _lock(elements, [on_skull(theta * .8, .35, .06), on_skull(theta, 1.2, .05), on_skull(theta, 2.05, -.02)], [.034, .034, .026])
    else:
        # Long hair parted at the side, falling past the shoulders, with framing locks at the temples.
        for i in range(15):
            theta = -2.1 + i * 4.2 / 14
            front = cos(theta)
            start = on_skull(.25 + theta * .1, .08, .1)
            if abs(theta) < .95:
                # Locks over the forehead sweep to the side and stop above the brows.
                sweep = theta + (.5 if theta > -.2 else -.4)
                _lock(elements, [start, on_skull(theta * .8 + sweep * .2, .5, .1), on_skull(sweep, .78, .05)], [.032, .03, .02])
                continue
            mid = on_skull(theta, .9, .12)
            low = on_skull(theta, 1.45, .3)
            fall = (height * .95 if abs(theta) > 1.2 else height * .45) * (1 - max(0, front) * .5)
            end = low + Vector((0, .03 * (1 - front), -fall))
            _lock(elements, [start, mid, low, end], [.032, .034, .032, .02])
        for i in range(11):
            theta = pi - 1.5 + i * 3.0 / 10
            top = on_skull(theta * .9, .35, .1)
            neck = on_skull(theta, 1.5, .25)
            end = neck + Vector((0, .05, -height * 1.1))
            _lock(elements, [top, neck, end], [.038, .04, .024])
    obj = bpy.data.objects.new('Haar', ball)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target='MESH')
    mesh_obj = bpy.context.view_layer.objects.active
    decimate = mesh_obj.modifiers.new('Reduzieren', 'DECIMATE')
    decimate.ratio = .35
    bpy.ops.object.modifier_apply(modifier=decimate.name)
    return _finish(mesh_obj, material)
