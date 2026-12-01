"""Heroic, continuous Wegmensch bodies built from a joint graph with Blender's Skin modifier.

Coordinates are Blender's (+Z up, -Y forward). The joints match the game rig
(src/render/characters/rig-dimensions.ts and character-model.ts at the default build), so the existing
motion clips and the stride solver drive the new bodies without changes.
"""

import bpy

# Runtime joint positions (x, height) per figure: 0 = Wegmensch man, 1 = woman, 'auerochse'. Mirrored joints use x > 0.
RIGS = {
    0: {'Kopf': (0, 1.392), 'Oberkoerper': (0, .975), 'Arm': (.3236, 1.278), 'Unterarm': (.3236, 1.048),
        'Hand': (.3236, .924), 'Bein': (.1036, .828), 'Stiefel': (.1036, .437), 'Fuss': (.1036, .105)},
    1: {'Kopf': (0, 1.392), 'Oberkoerper': (0, .975), 'Arm': (.2568, 1.278), 'Unterarm': (.2568, 1.048),
        'Hand': (.2568, .924), 'Bein': (.1187, .828), 'Stiefel': (.1187, .437), 'Fuss': (.1187, .105)},
    # The aurochs folk: the same heights with broader shoulders and hips.
    'auerochse': {'Kopf': (0, 1.392), 'Oberkoerper': (0, .975), 'Arm': (.37, 1.278), 'Unterarm': (.37, 1.048),
                  'Hand': (.37, .924), 'Bein': (.125, .828), 'Stiefel': (.125, .437), 'Fuss': (.125, .105)},
    'auerochse-1': {'Kopf': (0, 1.392), 'Oberkoerper': (0, .975), 'Arm': (.35, 1.278), 'Unterarm': (.35, 1.048),
                    'Hand': (.35, .924), 'Bein': (.125, .828), 'Stiefel': (.125, .437), 'Fuss': (.125, .105)},
}

# Body graph: name, parent, (x, forward, z), (half width, half depth). -Y faces forward.
MAN = [
    ('pelvis', None, (0, 0, .92), (.19, .13)),
    ('waist', 'pelvis', (0, .005, 1.0), (.17, .12)),
    ('belly', 'waist', (0, 0, 1.08), (.2, .135)),
    ('chest', 'belly', (0, -.018, 1.17), (.25, .155)),
    ('yoke', 'chest', (0, 0, 1.27), (.23, .13)),
    ('neck', 'yoke', (0, .012, 1.34), (.075, .072)),
    ('nape', 'neck', (0, .01, 1.41), (.07, .066)),
    ('shoulder', 'yoke', (.3, .005, 1.27), (.12, .112)),
    ('biceps', 'shoulder', (.315, .005, 1.15), (.085, .088)),
    ('elbow', 'biceps', (.3236, .01, 1.048), (.068, .07)),
    ('forearm', 'elbow', (.3236, 0, .99), (.074, .066)),
    ('wrist', 'forearm', (.3236, 0, .93), (.05, .044)),
    ('hip', 'pelvis', (.1036, 0, .86), (.125, .13)),
    ('thigh', 'hip', (.1036, -.006, .66), (.105, .11)),
    ('knee', 'thigh', (.1036, -.012, .437), (.08, .085)),
    ('calf', 'knee', (.1036, .004, .3), (.09, .095)),
    ('ankle', 'calf', (.1036, 0, .13), (.075, .08)),
    ('heel', 'ankle', (.1036, .025, .05), (.066, .064)),
    ('toe', 'heel', (.1036, -.16, .04), (.058, .042)),
]
WOMAN = [
    ('pelvis', None, (0, 0, .915), (.2, .135)),
    ('waist', 'pelvis', (0, .004, 1.01), (.128, .1)),
    ('belly', 'waist', (0, 0, 1.08), (.145, .106)),
    ('chest', 'belly', (0, -.028, 1.16), (.175, .14)),
    ('yoke', 'chest', (0, 0, 1.25), (.17, .108)),
    ('neck', 'yoke', (0, .01, 1.33), (.056, .056)),
    ('nape', 'neck', (0, .008, 1.41), (.052, .05)),
    ('shoulder', 'yoke', (.245, .004, 1.255), (.085, .083)),
    ('biceps', 'shoulder', (.252, .004, 1.15), (.064, .066)),
    ('elbow', 'biceps', (.2568, .008, 1.048), (.052, .054)),
    ('forearm', 'elbow', (.2568, 0, .99), (.058, .052)),
    ('wrist', 'forearm', (.2568, 0, .93), (.04, .035)),
    ('hip', 'pelvis', (.1187, 0, .85), (.13, .132)),
    ('thigh', 'hip', (.1187, -.004, .66), (.098, .102)),
    ('knee', 'thigh', (.1187, -.01, .437), (.07, .074)),
    ('calf', 'knee', (.1187, .004, .3), (.078, .084)),
    ('ankle', 'calf', (.1187, 0, .13), (.066, .072)),
    ('heel', 'ankle', (.1187, .022, .05), (.058, .056)),
    ('toe', 'heel', (.1187, -.15, .04), (.05, .038)),
]
GRAPHS = {0: MAN, 1: WOMAN}


def body(presentation):
    """Build the subdivided body mesh object for one presentation."""
    nodes = GRAPHS[presentation]
    mirrored = {name: bool(x) for name, _, (x, _, _), _ in nodes}
    points, radii, edges, index = [], [], [], {}
    for name, parent, (x, forward, z), radius in nodes:
        for side in ([1, -1] if x else [0]):
            index[(name, side)] = len(points)
            points.append((side * x, forward, z))
            radii.append(radius)
            if parent:
                edges.append((index[(parent, side if mirrored[parent] else 0)], index[(name, side)]))
    mesh = bpy.data.meshes.new(f'Koerper {presentation}')
    mesh.from_pydata(points, edges, [])
    obj = bpy.data.objects.new(f'Koerper {presentation}', mesh)
    bpy.context.collection.objects.link(obj)
    skin = obj.modifiers.new('Haut', 'SKIN')
    skin.branch_smoothing = .7
    skin.use_smooth_shade = True
    for vertex, radius in zip(mesh.skin_vertices[0].data, radii, strict=True):
        vertex.radius = radius
    mesh.skin_vertices[0].data[0].use_root = True
    subdivision = obj.modifiers.new('Glätten', 'SUBSURF')
    subdivision.levels = subdivision.render_levels = 2
    bpy.context.view_layer.objects.active = obj
    for modifier in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    return obj
