"""Tailor original explorer outfits to their torso, arm, leg and ankle joints."""

from character_pixels import rgb, tint
from explorer_mesh import ExplorerMesh
from face_meshes import neck
from footwear_meshes import walking_foot, walking_shaft
from hand_meshes import glove_panels, hand as sculpted_hand
from wardrobe_meshes import hips, sleeve, trousers, tunic


LEATHER = rgb('674634')
BRASS = rgb('bc8d53')
DARK = rgb('46373b')
OUTFITS = {
    'runa': (.473, .326, .312, '43505a', '675044'),
    'taro': (.529, .354, .341, '505249', '74573e'),
    'mira': (.437, .301, .296, '55485a', '5d453d'),
}


def cloth_dyes(color):
    return [tint(color, .59), color, tint(color, 1.14), tint(color, .83)]


def collar(mesh, name, trim, accent, leather):
    front = .104
    if name == 'runa':
        mesh.soft_box((0, 1.345, .007), (.223, .070, .203), accent)
        mesh.strip([(-.098, 1.33, front), (.023, 1.318, front + .012), (.096, 1.343, front - .002)],
                   .029, .018, tint(accent, .78))
        return
    for side in (-1, 1):
        path = [(side * .061, 1.324, .090), (side * .112, 1.297, .126), (side * .060, 1.215, .164)]
        mesh.strip(path, .055, .018, trim if name == 'taro' else tint(leather, 1.18))
        mesh.cord(path[1], path[2], .004, tint(accent, 1.13))


def pack(mesh, name, jacket, accent, leather):
    sizes = {'runa': (.317, .333, .158), 'taro': (.350, .351, .173), 'mira': (.262, .284, .130)}
    width, height, depth = sizes[name]
    x = .031 if name == 'mira' else 0
    z = -.208
    mesh.soft_box((x, 1.098, z), (width, height, depth), leather)
    back = z - depth / 2
    mesh.soft_box((x, 1.207, back + .004), (width * .95, .108, .036), tint(leather, 1.17))
    mesh.soft_box((x, 1.048, back + .005), (width * .72, .116, .040), tint(jacket, .72))
    for side in (-1, 1):
        strap = x + side * width * .268
        mesh.strip([(strap, 1.265, back + .026), (strap, 1.195, back - .016), (strap, 1.060, back - .016)],
                   .026, .012, tint(LEATHER, .76), -1)
        mesh.soft_box((strap, 1.139, back - .032), (.034, .031, .013), BRASS)
    if name == 'taro':
        mesh.cord((-.205, 1.261, -.247), (.194, 1.289, -.247), .041, tint(accent, .83))
        for side in (-1, 1):
            x = side * .146
            mesh.cord((x - .009, 1.276 + x * .071, -.247), (x + .009, 1.276 + x * .071, -.247), .045, LEATHER)
        mesh.cord((.195, 1.289, -.247), (.202, 1.289, -.247), .030, rgb('d2bd92'))
    if name == 'mira':
        mesh.soft_box((x + .134, 1.114, z - .019), (.093, .138, .091), tint(accent, .73))


def explorer_neck(mesh, skin):
    start = len(mesh.faces)
    mesh.add(neck(human=True), [skin, skin], (0, 1.392, -.006), (.189, .166, .184))
    return range(start, len(mesh.faces))


def explorer_torso(name, upper, material, skin, jacket, trim, accent, rise):
    width, _, depth, _, leather_hex = OUTFITS[name]
    leather = rgb(leather_hex)
    mesh = ExplorerMesh(rise)
    mesh.add(tunic(), cloth_dyes(jacket), (0, 1.089, -.004), (width, .504, depth))
    neck_faces = explorer_neck(mesh, skin)
    collar(mesh, name, trim, accent, leather)
    pack(mesh, name, jacket, accent, leather)

    for side in (-1, 1):
        x = side * width * .295
        harness = [(x, 1.283, .112), (x * 1.09, 1.224, .155), (x * .92, 1.126, .165),
                   (x * .82, 1.025, .154), (x * .74, .867, .142)]
        if name == 'mira' and side > 0:
            harness = [(x, 1.283, .112), (x * .76, 1.234, .159), (0, 1.125, .165),
                       (-x * .55, 1.003, .151), (-x * .82, .882, .141)]
        mesh.strip(harness, .034 if name != 'taro' else .044, .011, tint(leather, .86))
        mesh.soft_box((x * 1.04, 1.209, .171), (.048, .038, .019), BRASS)
        mesh.soft_box((x * 1.04, 1.209, .179), (.028, .018, .010), tint(leather, .61))
    mesh.strip([(0, 1.230, .152), (.012, 1.138, .162), (.005, 1.051, .157), (.016, .941, .146)],
               .022, .008, tint(jacket, .60))
    for index in range(3):
        mesh.soft_box((.011, 1.15 - index * .063, .171 - index * .006), (.016, .018, .012), BRASS)

    for side in (-1, 1):
        x = side * width * .28
        y = .990 if name == 'taro' else 1.025
        mesh.soft_box((x, y, .150), (.105, .108, .037), tint(jacket, .79))
        mesh.soft_box((x, y + .045, .162), (.108, .042, .038), tint(trim, .68))
        mesh.cord((x - .028, y - .024, .170), (x + .029, y - .029, .170), .003, tint(trim, .77))
    torso = mesh.attach(upper, material)
    for index in neck_faces:
        torso.data.polygons[index].use_smooth = True


def explorer_waist(name, body, material, accent):
    width, _, depth, pants_hex, leather_hex = OUTFITS[name]
    leather, pants = rgb(leather_hex), rgb(pants_hex)
    mesh = ExplorerMesh()
    mesh.add(hips(), cloth_dyes(pants), (0, .834, 0), (width * .82, .132, depth * .896))
    mesh.soft_box((0, .890, .003), (width * .845, .063, depth * .951), tint(leather, .80))
    offset = .037 if name == 'mira' else 0
    mesh.soft_box((offset, .890, depth * .48), (.074, .053, .025), BRASS)
    mesh.soft_box((offset, .890, depth * .53), (.043, .031, .014), tint(leather, .69))
    if name == 'mira':
        mesh.strip([(-.147, .911, depth * .482), (-.064, .898, depth * .51), (.131, .857, depth * .48)],
                   .041, .018, accent)
    mesh.attach(body, material)


def explorer_tail(name, pivot, material, accent):
    mesh = ExplorerMesh()
    length, width = {'runa': (.184, .079), 'taro': (.081, .035), 'mira': (.152, .052)}[name]
    mesh.strip([(0, 0, 0), (.009, -length * .42, .018), (-.017, -length, .024)],
               width, .013, accent)
    mesh.cord((-.021, -length + .014, .036), (.022, -length + .023, .035), .004, tint(accent, .73))
    mesh.attach(pivot, material)


def explorer_arm(name, arm, hand, material, skin, jacket, trim, accent, side):
    size = {'runa': 1, 'taro': 1.12, 'mira': .91}[name]
    upper = ExplorerMesh()
    upper.add(sleeve(), cloth_dyes(jacket), (0, -.103, 0), (.192 * size, .251, .225 * size))
    upper.soft_box((side * .055, -.038, .035), (.103 * size, .093, .159), tint(jacket, .88))
    if side < 0:
        upper.soft_box((-.024, -.075, .117 * size), (.073, .069, .019), tint(accent, .80))
        upper.cord((-.043, -.081, .128 * size), (-.007, -.062, .128 * size), .004, trim)
    upper.attach(arm, material)

    lower = ExplorerMesh()
    lower.add(sleeve(), cloth_dyes(jacket), (0, -.057, .008), (.177 * size, .144, .205 * size))
    lower.soft_box((0, -.115, .013), (.176 * size, .040, .194 * size), tint(trim, .84))
    wrist = (0, -.124, .004)
    fit = (side * size, 1, size)
    if name == 'taro':
        hand_dyes = [rgb('473024'), rgb('664433'), rgb('754f3a'), rgb('a67e50'), rgb('eabb55')]
        lower.add(sculpted_hand(leather=True), hand_dyes, wrist, fit)
        lower.add(glove_panels(), hand_dyes, wrist, fit)
    else:
        hand_dyes = [tint(skin, .79), skin, tint(skin, 1.08), tint(skin, 1.16)]
        lower.add(sculpted_hand(), hand_dyes, wrist, fit)
    lower.attach(hand, material)


def explorer_leg(name, leg, shin, ankle, material, side):
    size = {'runa': 1, 'taro': 1.09, 'mira': .93}[name]
    _, _, _, pants_hex, leather_hex = OUTFITS[name]
    leather, pants = rgb(leather_hex), rgb(pants_hex)
    boot_colors = [leather, tint(leather, .83), tint(leather, .57), tint(leather, 1.18),
                   rgb('d4b589'), tint(leather, 1.38), DARK]
    thigh = ExplorerMesh()
    thigh.add(trousers(), cloth_dyes(pants), (0, -.159, 0), (.230 * size, .432, .238 * size))
    thigh.attach(leg, material)
    calf = ExplorerMesh()
    calf.add(trousers(), cloth_dyes(pants), (0, -.064, 0), (.178 * size, .167, .181 * size))
    calf.add(walking_shaft(), boot_colors, scale=(size * side, 1, size))
    calf.attach(shin, material)
    foot = ExplorerMesh()
    foot.add(walking_foot(), boot_colors, (0, .33, 0), (size * side, 1, size))
    foot.attach(ankle, material)
