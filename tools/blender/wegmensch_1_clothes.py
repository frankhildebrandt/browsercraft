"""Layer the ferry worker's fitted wool waistcoat over rolled linen sleeves."""
from math import cos, pi, sin

import bmesh
import bpy
from mathutils.bvhtree import BVHTree

from hero_body import RIGS
from sculpt_forms import ellipsoid
from wegmensch_garments import shifted_tube
from wegmensch_1_waistcoat import waistcoat
from wegmensch_shirt import blouse, thicken


def layers():
    """The linen closes at the base of the neck, while the waistcoat opens to the sternum."""
    shirt = blouse(drop=.033, spread=.033, pattern=True)
    width = RIGS[1]['Arm'][0] / RIGS[0]['Arm'][0]
    for vertex in shirt.data.vertices:
        co = vertex.co
        arm = min(1, max(0, (abs(co.x) - .205) / .064))
        below = min(1, max(0, (1.24 - co.z) / .149))
        co.z -= .083 * arm * below
        co.x *= width * (1 - .06 * (1 - arm))
        co.y *= .85
    vest = waistcoat(shirt)
    shirt.data.materials.clear()
    for face in shirt.data.polygons:
        face.material_index = 0
    thicken(shirt)
    rolls = []
    for side in (-1, 1):
        x = side * RIGS[1]['Arm'][0]
        cuff = shifted_tube('Umschlag', x, [(1.061, .057, .065, .004), (1.053, .067, .076, .004),
                                            (1.042, .069, .078, .003), (1.033, .063, .070, .003),
                                            (1.026, .068, .075, .002), (1.014, .069, .075, .002),
                                            (1.004, .063, .069, .002)])
        for vertex in cuff.data.vertices:
            co = vertex.co
            co.z += (co.x - x) * side * .17 + co.y * side * .07
        rolls.append(cuff)
    surface = BVHTree.FromObject(vest, bpy.context.evaluated_depsgraph_get())
    buttons = []
    for z in (1.145, 1.087, 1.033):
        point = surface.ray_cast((.012, -.45, z), (0, 1, 0))[0]
        if point is None:
            raise ValueError(f'No waistcoat surface at button height {z}')
        buttons.append(ellipsoid((point.x, point.y - .003, z), (.010, .004, .010), 'Knopf'))
    return [shirt, vest, *rolls, *buttons]


def apron():
    """Two independent front-to-back panels leave real stride vents at front and back."""
    pieces = []
    rings = [(.982, .145, .121, .004), (.944, .165, .132, .004), (.879, .181, .142, .008),
             (.814, .189, .147, .009), (.742, .196, .152, .011), (.665, .203, .156, .012)]
    for side in (-1, 1):
        bm = bmesh.new()
        rows = []
        for z, width, depth, shift in rings:
            vent = .010 + .078 * min(1, max(0, (.835 - z) / .17))
            row = []
            for k in range(10):
                angle = -pi / 2 + vent + k * (pi - 2 * vent) / 9
                x = side * cos(angle) * width
                y = shift + sin(angle) * depth
                lift = .010 * max(0, (z - .768) / -.103) * (1 - cos(angle) ** 2)
                row.append(bm.verts.new((x, y, z + lift)))
            rows.append(row)
        for top, bottom in zip(rows, rows[1:]):
            for k in range(len(top) - 1):
                corners = (top[k], top[k + 1], bottom[k + 1], bottom[k])
                bm.faces.new(corners if side < 0 else tuple(reversed(corners)))
        mesh = bpy.data.meshes.new('Schuerze')
        bm.to_mesh(mesh)
        bm.free()
        panel = bpy.data.objects.new('Schuerze', mesh)
        bpy.context.collection.objects.link(panel)
        bpy.context.view_layer.objects.active = panel
        thickness = panel.modifiers.new('Leinendicke', 'SOLIDIFY')
        thickness.thickness = .010
        bpy.ops.object.modifier_apply(modifier=thickness.name)
        pieces.append(panel)
    return pieces
