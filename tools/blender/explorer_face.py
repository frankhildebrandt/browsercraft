"""Fit facial details to the sculpted explorer skull."""

from character_pixels import rgb, tint
from portrait_meshes import nose
from wardrobe_meshes import Garment


ALMOND = [(-.51, -.02), (-.31, -.32), (.15, -.47), (.39, -.26), (.51, -.01),
          (.26, .35), (-.13, .49), (-.36, .28)]
ROUND = [(.5, 0), (.36, .35), (0, .5), (-.36, .35), (-.5, 0), (-.36, -.35), (0, -.5), (.36, -.35)]
BROW = [(-.50, -.10), (-.30, -.40), (.15, -.15), (.48, -.40), (.50, -.20), (.20, .41), (-.20, .52)]
SMILE = [(-.50, .31), (-.28, -.11), (.03, -.32), (.30, -.10), (.50, .34),
         (.26, .13), (0, .05), (-.28, .12)]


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


def features(portrait, name, skin, hair, triangles, skin_palette):
    iris = rgb({'runa': '6b8897', 'taro': '8a6346', 'mira': '587b65'}[name])
    eye_y, eye_height, brow_lift = {'runa': (.205, .027, .034), 'taro': (.194, .023, .030),
                                  'mira': (.200, .029, .032)}[name]
    for side in (-1, 1):
        x = side * .079
        decal(portrait, triangles, ALMOND, x, eye_y, side * .076, eye_height * 1.30, tint(skin, .59), .003)
        decal(portrait, triangles, ALMOND, x, eye_y - .001, side * .070, eye_height, rgb('ebe1cf'), .0047, .002)
        decal(portrait, triangles, ROUND, x - side * .005, eye_y, .029, eye_height * .99, iris, .008, .0014)
        decal(portrait, triangles, ROUND, x - side * .005, eye_y, .014, eye_height * .76, rgb('292633'), .010)
        decal(portrait, triangles, ROUND, x - side * .010, eye_y + .005, .007, .007, rgb('fff7e4'), .012)
        decal(portrait, triangles, BROW, x, eye_y + brow_lift, side * .081, .019, tint(hair, .88), .0025)
    nose_size = {'runa': (.066, .103, .058), 'taro': (.078, .127, .071), 'mira': (.061, .092, .055)}[name]
    nose_y = .157
    portrait.add(nose(), skin_palette, (0, nose_y, front_depth(triangles, 0, nose_y) - .005), nose_size)
    mouth_width = {'runa': .079, 'taro': .090, 'mira': .078}[name]
    mouth_height = {'runa': .017, 'taro': .010, 'mira': .025}[name]
    decal(portrait, triangles, ROUND, 0, .077, mouth_width * .77, .018, tint(skin, .84), .0028, .001)
    decal(portrait, triangles, SMILE, 0, .082, mouth_width, mouth_height, tint(skin, .45), .004)
    if name == 'runa':
        for side in (-1, 1):
            for offset, y, width in [(.052, .160, .009), (.068, .152, .007), (.083, .160, .006), (.096, .148, .006)]:
                decal(portrait, triangles, ROUND, side * offset, y, width, width * .72, tint(skin, .61), .002)
