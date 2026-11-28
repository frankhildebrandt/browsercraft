from hero_rig import rig


def pin(obj, keep, bone):
    """Bind the vertices for which `keep(co)` holds to `bone` alone, like the tail to the hips."""
    groups = obj.vertex_groups
    for vertex in obj.data.vertices:
        if keep(vertex.co):
            for group in groups:
                group.remove([vertex.index])
            groups[bone].add([vertex.index], 1, 'REPLACE')


def bind(obj, spec):
    armature = rig(obj, spec.rig)
    for bone, condition in spec.pins:
        pin(obj, condition, bone)
    return armature
