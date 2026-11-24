"""Original short-stature folk heads, ear cups and fitted dwarf facial hair."""

from math import cos, pi, sin

from face_meshes import bell, panel_rows
from folk_meshes import auricle
from footwear_meshes import loft
from hair_meshes import BASE, MID, TIE, lock, swept_lock
from wardrobe_meshes import Garment


def compact_skull(*, gnome=False):
    sections = [
        (-.055, .238, .248, .179), (-.037, .293, .340, .209),
        (-.011, .339, .410, .242), (.028, .380, .449, .281),
        (.069, .411, .464, .324), (.111, .436, .458, .368),
        (.157, .450, .457, .409), (.206, .457, .467, .448),
        (.258, .461, .472, .478), (.311, .466, .470, .498),
        (.367, .475, .472, .515), (.424, .484, .479, .524),
        (.480, .494, .488, .530), (.535, .494, .487, .535),
        (.588, .486, .484, .532), (.642, .477, .483, .527),
        (.699, .479, .495, .519), (.756, .478, .494, .509),
        (.811, .462, .475, .487), (.864, .420, .426, .452),
        (.913, .361, .350, .390), (.954, .281, .268, .321),
        (.982, .189, .181, .216), (.997, .054, .059, .081),
    ]
    steps = 40
    directions = [(sin(-i * 2 * pi / steps), cos(-i * 2 * pi / steps)) for i in range(steps)]
    rows = []
    for y, radius, front, back in sections:
        if gnome:
            radius -= .048 * bell(y, .138, .219)
            radius += .025 * bell(y, .419, .134)
            front -= .019 * bell(y, .062, .108)
        else:
            radius -= .043 * bell(y, .212, .139)
        loop = []
        for s, c in directions:
            lift = (.153 if gnome else .137) * max(0, -c) ** .78 * bell(y, -.019, .245)
            lift += .047 * bell(c, .041, .43) * bell(y, -.020, .154)
            x = s * radius * (1 + (.060 if gnome else .065) * bell(c, .19, .26) * bell(y, .189, .092))
            offset = .018 * bell(y, -.045, .094) - .045 * bell(y, 1, .15)
            z = offset + (front * c ** .72 if c > 0 else -back * abs(c) ** .86)
            if c > 0:
                u = abs(x)
                eye_y = .553 if gnome else .543
                orbit = -.074 * bell(u, .224, .116) * bell(y, eye_y + .10 * (u - .23), .071)
                brow = (.027 if gnome else .047) * bell(u, .222, .145) * bell(y, eye_y + .103, .070)
                cheek = (.052 if gnome else .044) * bell(u, .291, .154) * bell(y, .425 + .36 * (u - .22), .132)
                cheek -= (.010 if gnome else .027) * bell(u, .354, .126) * bell(y, .286 + .23 * (u - .21), .107)
                chin = (.028 if gnome else .045) * bell(u, 0, .197) * bell(y, .069, .079)
                chin -= .022 * bell(u, 0, .151) * bell(y, .151, .035)
                lip = .028 * bell(u, .014, .170) * bell(y, .224, .072)
                lip += (.012 * bell(u, .050, .035) - .016 * bell(u, 0, .038)) * bell(y, .289, .047)
                z += c ** .47 * (orbit + brow + cheek + chin + lip)
            loop.append((x, y + lift, z))
        rows.append(loop)
    mold = Garment()
    loft(mold, rows, [1] * (len(rows) - 1), (1, 1))
    return mold


def compact_ear(*, gnome=False):
    outline = [
        (-.24, -.19), (-.12, -.376), (.098, -.460), (.306, -.431),
        (.51, -.329), (.659, -.175), (.721, .027), (.700, .240),
        (.605, .400), (.441, .489), (.232, .497), (.037, .412),
        (-.118, .261), (-.219, .116), (-.266, -.026),
    ]
    if gnome:
        outline = [(x * 1.35, y * 1.08 + .068 * x) for x, y in outline]
    mold = auricle(outline, (.345 if gnome else .245, -.047), .185 if gnome else .24)
    # The inside ridge climbs from the concha; at the temple the root flattens.
    mold.points = [(x, y, z * (1 - .27 * bell(x, -.151, .187))
                    + .073 * bell(x, .424 if gnome else .295, .189) * bell(y, -.116 + .43 * x, .122))
                   for x, y, z in mold.points]
    return mold


def basalt_moustache():
    columns = [i / 12 for i in range(-12, 13)]
    rows = []
    for t in (0, .12, .26, .43, .61, .80, 1):
        row = []
        for u in columns:
            wing = max(0, 1 - abs(u) ** 2.4) ** .85
            cleft = 1 - .58 * bell(u, 0, .077)
            strands = .053 * sin(21 * u + 6 * t) * wing * cleft
            z = (.76 * sin(pi * t) * wing + strands) * cleft - .058
            row.append((u * .5, t * (.57 + .21 * bell(abs(u), .35, .27)) * max(.017, wing) * cleft, z))
        rows.append(row)
    mold = Garment()
    panel_rows(mold, rows, lambda r, c: 2 if r in (2, 3) and c % 4 == 1 else 0 if r == 0 else 1)
    return mold


def basalt_beard(*, goatee=False):
    columns = [i / 15 for i in range(-15, 16)]
    rows = []
    for t in (0, .08, .18, .30, .44, .59, .72, .84, .94, 1):
        row = []
        for u in columns:
            side = abs(u)
            edge = max(0, 1 - side ** 6)
            top = .118 + (.03 if goatee else .366) * side ** 2.95
            bottom = (-.167 if goatee else -.205) + (.21 if goatee else .477) * side ** 2
            y = bottom + (top - bottom) * t + .019 * sin(17 * u + .53) * (1 - t) * edge
            grain = 1 + .085 * cos(30 * u + 4 * t) + .041 * sin(60 * u - 6 * t)
            relief = .95 * sin(pi * t) ** .72 * edge ** .6 * grain
            row.append((u * .5, y, relief - .064))
        rows.append(row)
    mold = Garment()
    panel_rows(mold, rows, lambda r, c: 0 if r < 2 or c in (0, 29) else 2 if (r + c * 3) % 9 < 2 else 1)
    return mold


def basalt_plait():
    # Same three interleaving strands and sewn hair tie as the scalp braids.
    mold = Garment()
    for strand, swatch in enumerate((BASE, MID, BASE)):
        path = []
        for i in range(28):
            t = i / 27
            angle = (6.8 * t + 2 * strand / 3) * pi
            width = (.135 - .043 * t) * (1 - .43 * bell(t, .979, .096))
            path.append((.09 * t + width * cos(angle), -.92 * t,
                         .26 * sin(pi * t * .78) + width * sin(angle), width, .9 * width))
        swept_lock(mold, path, swatch, 7)
    lock(mold, [(.075, -.77, .204, .173, .173), (.076, -.82, .198, .172, .163),
                (.08, -.86, .191, .143, .133)], 3, TIE, 9)
    lock(mold, [(.08, -.84, .197, .12, .121), (.107, -.934, .166, .109, .099),
                (.135, -1.055, .130, .012, .017)], 5, BASE)
    return mold
