"""Belt spool, gathered trousers and wrapped walking boots of the ferry worker."""
from math import exp

import bmesh
import bpy
from mathutils import Matrix

from hero_body import RIGS
from hero_garments import lathe
from sculpt_forms import rounded_box
from wegmensch_garments import legwear


def spool_belt():
    belt = lathe('Guertel', [(1.001, .148, .124, 0), (.993, .154, .129, 0),
                            (.966, .157, .132, 0), (.960, .154, .13, 0)])
    buckle = rounded_box((.005, -.138, .981), (.023, .008, .015), .004, 'Schliesse')
    strap = rounded_box((-.122, -.104, .95), (.014, .014, .035), .008, 'Schlaufe')
    # The spindle runs across her right hip, clear of the hand and apron hem.
    mount = Matrix.Translation((-.132, -.110, .911)) @ Matrix.Rotation(-.56, 4, 'Z') @ Matrix.Rotation(1.38, 4, 'Y')
    pieces = []
    for name, z, radius, length in [('Seil', 0, .032, .077), ('Spule', -.042, .040, .008), ('Spule', .042, .040, .008)]:
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=32, radius1=radius, radius2=radius, depth=length)
        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.data.transform(Matrix.Translation((0, 0, z)))
        pieces.append(obj)
    for obj in pieces:
        obj.data.transform(mount)
    return [belt, buckle, strap, *pieces]


def work_trousers():
    parts = [lathe('Sitz', [(.978, .14, .109, .004), (.90, .15, .12, .005),
                          (.837, .153, .119, .006), (.747, .141, .099, .006), (.690, .090, .065, .006)])]
    for side in (-1, 1):
        x = side * RIGS[1]['Bein'][0]
        leg = legwear(side, 1)
        for obj in leg:
            for vertex in obj.data.vertices:
                co = vertex.co
                if obj.name.startswith('Wolle'):
                    fullness = .22 * exp(-((co.z - .436) / .14) ** 2)
                    co.x = x + (co.x - x) * (1 + fullness)
                    co.y *= 1 + .65 * fullness
                    if co.z > .65:
                        # Give the hidden upper thigh room under the slotted panels.
                        co.x = x * .83 + (co.x - x) * .96
                else:
                    co.x = x + (co.x - x) * .92
                    co.y *= .90
        parts.extend(leg)
    return parts
