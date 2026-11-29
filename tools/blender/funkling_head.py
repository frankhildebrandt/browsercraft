"""Adapt the folk's existing skull and ear cups to the copperworker's larger head."""
from compact_meshes import compact_ear, compact_skull
from funkling_face import sculpt_face
from hero_garments import material
from sculpt_forms import Blob, ellipsoid


def molded(mold, name, transform, mirror=False):
    mold.points = [transform(*point) for point in mold.points]
    obj = mold.object(name, [material(name)] * 8)
    for face in obj.data.polygons:
        if mirror:
            face.flip()
        face.use_smooth = True
    return obj


def head():
    skull = molded(compact_skull(gnome=True), 'Haut', lambda x, y, z: (x * .33, 1.38 + y * .35, z * .32))
    surface = sculpt_face(skull)
    parts = [skull]
    for side in (-1, 1):
        parts.append(molded(compact_ear(gnome=True), 'Ohr',
                            lambda x, y, z: (side * (.149 + x * .16), 1.56 + y * .105, z * .09),
                            mirror=side < 0))
        parts.append(ellipsoid((side * .07, surface(side * .07, 1.571) + .003, 1.571), (.031, .016, .012), 'Auge'))
    hair = Blob('Haar', .004)
    hair.ellipsoid((0, .017, 1.65), (.168, .163, .108))
    hair.ellipsoid((-.056, -.105, 1.654), (.108, .066, .041), rotation=('Y', -.35))
    hair.ellipsoid((0, .147, 1.585), (.123, .085, .093))
    hair.ellipsoid((0, .214, 1.526), (.095, .073, .082))
    return [*parts, hair.mesh()]
