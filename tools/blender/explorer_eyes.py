"""Fit the shared blink sculpt to each classic explorer's face."""

from character_pixels import rgb, tint
from explorer_mesh import ExplorerMesh
from eye_meshes import ALMOND, ROUND, eyelids, optics
from wardrobe_meshes import Garment


FITS = {
    # Center from the midline, center height, width, height, tilt, iris, aperture.
    'runa': (.077, .195, .073, .034, .13, '6b8897', ROUND),
    'taro': (.081, .189, .074, .030, .17, '8a6346', ALMOND),
    'mira': (.075, .194, .072, .034, .08, '587b65', ALMOND),
}


def fit_eyes(mesh, geometry, swatches, front_at, fit, closed=False):
    eye_x, eye_y, width, height, tilt, _, _ = fit
    for side in (-1, 1):
        points = []
        for u, v, depth in geometry.points:
            x = side * (eye_x + width * u * (1.06 if closed else 1))
            y = eye_y + height * (v + tilt * u)
            z = front_at(x, y) + .0007 + width * depth
            points.append((side * x, y, z))
        fitted = Garment()
        fitted.panel(points, geometry.faces, geometry.swatches)
        mesh.add(fitted, swatches, scale=(side, 1, 1))


def build_explorer_eyes(name, head, skin, front_at, material, *, fit=None, profile=None):
    fit = FITS[name] if fit is None else fit
    iris, form = rgb(fit[-2]), fit[-1]
    white = rgb('ddd3c3')
    swatches = [white, tint(white, .89), tint(iris, .69), iris, tint(iris, 1.17),
                rgb('242233'), rgb('f3e2c7'), skin, tint(skin, .96),
                tint(skin, .83), skin]
    if profile == 'grave':
        swatches[0:2] = [rgb('b9aa99'), rgb('a59687')]
        swatches[8:11] = [tint(skin, .82), tint(skin, .69), tint(skin, .89)]
    elif profile in ('lynx', 'fennec'):
        white = tint(iris, .75) if profile == 'lynx' else tint(rgb('a69278'), .84)
        swatches[:2] = [white, tint(white, .83)]
        swatches[8:11] = [tint(skin, .87), tint(skin, .53), tint(skin, .85)]
        if profile == 'lynx':
            swatches[0:7] = [tint(iris, .59), tint(iris, .49), tint(iris, .69), iris, tint(iris, 1.04),
                              rgb('242233'), rgb('ccaf8a')]
    base = ExplorerMesh()
    fit_eyes(base, optics(form, profile=profile), swatches, front_at, fit)
    start = len(base.vertices)
    fit_eyes(base, eyelids(0, form, profile=profile), swatches, front_at, fit)
    obj = base.attach(head, material)
    obj.name = 'Augenlider'
    for face in obj.data.polygons:
        face.use_smooth = True
    obj.shape_key_add(name='Offen')
    for label, amount in [('Halb', .5), ('Geschlossen', 1)]:
        lids = ExplorerMesh()
        fit_eyes(lids, eyelids(amount, form, profile=profile), swatches, front_at, fit, closed=amount == 1)
        key = obj.shape_key_add(name=label)
        key.value = 0
        if amount == 1:
            # Recess the optical layer under the skin at full closure.
            for index, (x, y, z) in enumerate(base.vertices[:start]):
                key.data[index].co = (x, y + .018, z)
        for index, vertex in enumerate(lids.vertices, start):
            key.data[index].co = vertex
    return obj
