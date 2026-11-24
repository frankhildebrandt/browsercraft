"""Fit facial details to the sculpted explorer skull."""

from character_pixels import rgb, tint
from explorer_eyes import FITS
from face_meshes import lips, wayfarer_nose
from wardrobe_meshes import Garment


ROUND = [(.5, 0), (.36, .35), (0, .5), (-.36, .35), (-.5, 0), (-.36, -.35), (0, -.5), (.36, -.35)]
BROW = [(-.50, -.10), (-.30, -.40), (.15, -.15), (.48, -.40), (.50, -.20), (.20, .41), (-.20, .52)]
def front_triangles(points, faces):
    for face in faces:
        a = points[face[0]]
        for index in range(1, len(face) - 1):
            b, c = points[face[index]], points[face[index + 1]]
            if max(a[2], b[2], c[2]) > 0:
                yield a, b, c


def front_depth(triangles, x, y):
    depth = 0
    for a, b, c in triangles:
        ux, uy = b[0] - a[0], b[1] - a[1]
        vx, vy = c[0] - a[0], c[1] - a[1]
        determinant = ux * vy - uy * vx
        if abs(determinant) < 1e-8:
            continue
        dx, dy = x - a[0], y - a[1]
        u = (dx * vy - dy * vx) / determinant
        v = (ux * dy - uy * dx) / determinant
        if u >= -1e-6 and v >= -1e-6 and u + v <= 1.000001:
            depth = max(depth, a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]))
    return depth


def decal(portrait, triangles, outline, x, y, width, height, color, lift, relief=0):
    polygon = [(x + u * width, y + v * height) for u, v in outline]
    mx = sum(px for px, _ in polygon) / len(polygon)
    my = sum(py for _, py in polygon) / len(polygon)
    points = [(px, py, front_depth(triangles, px, py) + lift) for px, py in polygon]
    points.append((mx, my, front_depth(triangles, mx, my) + lift + relief))
    count = len(polygon)
    surface = Garment()
    faces = [(index, (index + 1) % count, count) for index in range(count)]
    if width * height < 0:
        faces = [face[::-1] for face in faces]
    surface.panel(points, faces, [0] * count)
    portrait.add(surface, [color])


def relief(shape, triangles, y, size, lift=0, *, x=0):
    width, height, depth = size
    fitted = Garment()
    points = [(x + px * width, y + py * height,
               front_depth(triangles, x + px * width, y + py * height) + pz * depth + lift)
              for px, py, pz in shape.points]
    fitted.panel(points, shape.faces, shape.swatches)
    return fitted


def features(portrait, name, skin, hair, triangles, skin_palette):
    eye_x, eye_y, eye_width, *_ = FITS[name]
    brow_lift = {'runa': .034, 'taro': .031, 'mira': .032}[name]
    nose_size = {'runa': (.075, .101, .038), 'taro': (.085, .107, .047),
                 'mira': (.067, .092, .036)}[name]
    nose_y = {'runa': .150, 'taro': .146, 'mira': .151}[name]
    first = len(portrait.faces)
    portrait.add(relief(wayfarer_nose(), triangles, nose_y, nose_size), skin_palette)
    mouth_width, mouth_pose, mouth_y = {'runa': (.091, 1, .064), 'taro': (.106, 0, .058),
                                       'mira': (.086, 6, .068)}[name]
    lip = tuple(round(channel * .85 + target * .15)
                for channel, target in zip(tint(skin, .88), rgb('925349'), strict=True))
    fade = tuple(round((base + edge) * .5) for base, edge in zip(skin, lip, strict=True))
    lip_palette = [lip, tint(lip, .96), tint(lip, 1.07), skin, tint(skin, .51), rgb('d4bd9f'), fade]
    portrait.add(relief(lips(mouth_pose), triangles, mouth_y, (mouth_width * 1.18, .072, .015), .00016),
                 lip_palette)
    smooth = range(first, len(portrait.faces))
    for side in (-1, 1):
        decal(portrait, triangles, BROW, side * eye_x, eye_y + brow_lift,
              side * eye_width * 1.12, .016, tint(hair, .84), .0041)
    if name == 'runa':
        for side in (-1, 1):
            for offset, y, width in [(.052, .160, .009), (.068, .152, .007), (.083, .160, .006), (.096, .148, .006)]:
                decal(portrait, triangles, ROUND, side * offset, y, width, width * .72, tint(skin, .61), .002)
    return smooth
