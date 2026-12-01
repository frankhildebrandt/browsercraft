"""Join the courier's exposed forearms directly to the shared first-person palm molds."""
import bmesh

from hero_body import RIGS
from hero_body_study import HAND_SCALE
from hero_garments import lathe, material
from hero_parts import hands

# Height, transverse radius, front-to-back radius and back shift of each section.
FOREARM = [(.958, .064, .0555, 0), (.977, .065, .0615, -.0035), (.998, .067, .066, -.003),
           (1.023, .068, .069, .001), (1.053, .070, .071, .005), (1.068, .066, .068, .005),
           (1.085, .054, .061, .003), (1.110, .048, .055, .002), (1.134, .048, .056, .002)]


def extend_palm(obj, wrist, sections):
    """Share the molded wrist ring with the forearm, retaining its original isolated cap for the grip mesh."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    cap = max(bm.faces, key=lambda face: face.calc_center_median().z)
    rim = list(cap.verts)
    wrist_x = wrist * (1 if rim[0].co.x > 0 else -1)
    rx = max(abs(v.co.x - wrist_x) for v in rim)
    ry = max(abs(v.co.y) for v in rim)
    directions = [((v.co.x - wrist_x) / rx, v.co.y / ry) for v in rim]
    bm.faces.new([bm.verts.new(v.co) for v in rim])
    bm.faces.remove(cap)
    for z, width, depth, shift in sections:
        ring = [bm.verts.new((wrist_x + dx * width, shift + dy * depth, z)) for dx, dy in directions]
        for i in range(len(rim)):
            bm.faces.new((rim[i - 1], rim[i], ring[i], ring[i - 1]))
        rim = ring
    bm.faces.new(rim)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(obj.data)
    bm.free()
    for polygon in obj.data.polygons:
        polygon.use_smooth = True


def arms(presentation=0, hand_scale=HAND_SCALE, sections=FOREARM):
    pair = hands(presentation, material('Haut'), hand_scale)
    for hand in pair:
        extend_palm(hand, RIGS[presentation]['Hand'][0], sections)
    return pair


def neck():
    obj = lathe('Hals', [(1.372, .062, .060, .012), (1.327, .071, .070, .012),
                        (1.280, .078, .082, .010), (1.243, .084, .093, .003)])
    for face in obj.data.polygons:
        face.use_smooth = True
    return obj
