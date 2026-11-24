"""Export the folk face sculpts and an editable mounted Blender study."""

from math import cos, exp, radians, sin
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).parent))
from beast_meshes import beast_ear, beast_neck, beast_nose, beast_skull, fennec_fringe
from character_pixels import pixel_material, rgb, tint
from coastal_meshes import coastal_skull, reef_fin, reef_gills, scale_crest, scale_nostril, scale_rostral, scale_shields
from compact_meshes import basalt_beard, basalt_moustache, basalt_plait, compact_ear, compact_skull
from explorer_eyes import build_explorer_eyes
from explorer_heads import build_explorer_head
from explorer_face import front_depth, front_triangles, relief
from explorer_mesh import ExplorerMesh
from eye_meshes import ALMOND
from face_meshes import lips as portrait_lips
from face_meshes import neck as portrait_neck
from face_meshes import nose as human_nose
from folk_meshes import bovine_lips, elf_ear, elf_nose, elf_skull, ox_ear, ox_horn, ox_lips, ox_neck, ox_skull
from hornfolk_meshes import chin_spur, goat_ear, horned_wave, hornfolk_skull, keratin_horn
from grave_meshes import grave_hair, grave_head, grave_neck, grave_nose
from spore_stone_meshes import spore_crown, spore_ear, spore_skull, stone_relief
from tusk_meshes import canine_seat, moor_nose, tusk, tusked_ear, tusked_skull
from wardrobe import aim, export_runtime, palette
from wardrobe_meshes import Garment


def mount_grave(head, label, forms):
    skin = rgb('aea08d')
    colors = [rgb(color) for color in ('897d70', 'aea08d', 'b2a690', 'b39d87', '958675')]
    width, height, depth = (.395, .371, .367)
    mesh = ExplorerMesh()
    mesh.add(forms['graveNeck'], colors, (0, -.034, 0), (.151, .212, .190), blend=True)
    skull = forms['graveHead']
    points = mesh.add(skull, colors, scale=(width, height, depth), blend=True, tones=skull.tones)
    triangles = list(front_triangles(points, skull.faces))
    for side in (-1, 1):
        mesh.add(forms['basaltEar'], colors, (side * width * .438, height * .451, -depth * .038),
                 (side * .075, height * .299, .089), blend=True)
    mesh.add(relief(forms['graveNose'], triangles, height * .439, (.059, .095, .039)), colors, blend=True)
    mesh.add(relief(portrait_lips(0), triangles, height * .202, (width * .260, height * .138, .010), .00016),
             [tint(skin, tone) for tone in (.91, .89, .98, 1, .48, 1.20, .95)], blend=True)
    material = pixel_material()
    obj = mesh.attach(head, material)
    obj.name = 'Form · ' + label
    for face in obj.data.polygons:
        face.use_smooth = True
    fit = (width * .221, height * .553, width * .179, height * .100, .20, '747e76', ALMOND)
    eyelids = build_explorer_eyes('taro', head, skin, lambda x, y: front_depth(triangles, x, y), material,
                                  fit=fit, profile='grave')
    if 'Lidschluss' in label:
        eyelids.data.shape_keys.key_blocks['Geschlossen'].value = 1


def mount_hornfolk(head, kind, label, forms):
    star = kind == 'star'
    skin = rgb('777b9e' if star else 'b77d55')
    hair = rgb('b8b5c1' if star else '874e31')
    skin_colors = [tint(skin, f) for f in (.90, 1, 1.10, .81, .63)]
    hair_colors = [tint(hair, f) for f in (.67, .99, 1.18, .85)]
    keratin = [rgb(color) for color in (('68564e', '9c8270', 'b09a85', 'aa927c') if star else
                                        ('68503a', '997754', 'be9771', 'b08d62'))]
    width, height, depth = (.451, .347, .362) if star else (.403, .365, .346)
    mesh = ExplorerMesh()
    mesh.add(portrait_neck(human=True), skin_colors, (0, -.084, 0), (.149, .194, .177), blend=True)
    skull = forms['hornfolkSkull']
    points = mesh.add(skull, skin_colors, scale=(width, height, depth), blend=True)
    triangles = list(front_triangles(points, skull.faces))
    wave = forms['hornWavePart' if star else 'hornWaveFull']
    mesh.add(wave, hair_colors, scale=(width, height, depth), blend=True, tones=wave.tones)
    for side in (-1, 1):
        for key in ('starHornUpper', 'starHornLower') if star else ('thornHorn',):
            horn = forms[key]
            mesh.add(horn, keratin, scale=(side * width, height, depth), blend=True, tones=horn.tones)
        mesh.add(forms['basaltEar' if star else 'thornEar'], skin_colors,
                 (side * width * (.416 if star else .404), height * .468, depth * (.018 if star else -.064)),
                 (side * width * (.190 if star else .357), height * .323, depth * (.278 if star else .343)), blend=True)
        if star:
            x, y = side * width * .153, height * .040
            mesh.add(forms['starChinSpur'], skin_colors,
                     (x, y, front_depth(triangles, x, y) - depth * .010),
                     (side * width * .83, height * .75, depth * .60), blend=True)
    if not star:
        mesh.add(relief(forms['basaltGoatee'], triangles, height * .017, (width * .39, height * .61, .009), .0018),
                 hair_colors, blend=True)
    mesh.add(relief(human_nose(human=True), triangles, height * .465, (.073, .082, .038)), skin_colors, blend=True)
    mesh.add(relief(portrait_lips(0), triangles, height * .201, (width * .267, height * .17, .010), .00016),
             [tint(skin, tone) for tone in (.89, .85, .93, 1, .41, 1.21, .95)], blend=True)
    material = pixel_material()
    obj = mesh.attach(head, material)
    obj.name = 'Form · ' + label
    for face in obj.data.polygons:
        face.use_smooth = True
    fit = (width * .218, height * .553, width * .174, height * .092, .14, '746a71' if star else 'a07442', ALMOND)
    build_explorer_eyes('taro', head, skin, lambda x, y: front_depth(triangles, x, y), material, fit=fit)


def mount_spore_stone(head, kind, label, forms):
    stone = kind == 'stone'
    skin = rgb('6f6b64' if stone else 'bb836f')
    colors = [rgb(color) for color in (('524f48', '6e6862', '8e8274', '967253', '625b54') if stone else
                                      ('a27161', 'bb836f', 'c7917e', 'a5756c', '7b4f4b'))]
    width, height, depth = (.451, .347, .362) if stone else (.358, .360, .336)
    mesh = ExplorerMesh()
    mesh.add(portrait_neck(human=True), colors, (0, -.067, 0), (.162 if stone else .141, .194, .181))
    skull = forms['stoneSkull' if stone else 'sporeSkull']
    points = mesh.add(skull, colors, scale=(width, height, depth), blend=True, tones=skull.tones)
    triangles = list(front_triangles(points, skull.faces))
    if stone:
        for key in ('stonePlates', 'stoneNape'):
            plate = forms[key]
            mesh.add(plate, colors, scale=(width, height, depth), blend=True, tones=plate.tones)
    else:
        crown = forms['sporeFan']
        mesh.add(crown, [rgb(color) for color in ('8b503b', 'ab6a57', 'c0876e', 'ddae84')],
                 scale=(width * 1.12, height, depth), blend=True, tones=crown.tones)
    for side in (-1, 1):
        mesh.add(forms['basaltEar' if stone else 'sporeEar'], colors,
                 (side * width * (.46 if stone else .407), height * (.455 if stone else .488),
                  depth * (-.020 if stone else .039)),
                 (side * width * (.26 if stone else .41), height * (.318 if stone else .351), depth * .284), blend=True)
    mesh.add(relief(human_nose(human=True), triangles, height * .46,
                    (.061 if stone else .052, .080, .031 if stone else .028)), colors, blend=True)
    mesh.add(relief(portrait_lips(0), triangles, height * .201, (width * .267, height * .17, .010), .00016),
             [tint(skin, tone) for tone in (.89, .85, .93, 1, .41, 1.21, .95)], blend=True)
    material = pixel_material()
    obj = mesh.attach(head, material)
    obj.name = 'Form · ' + label
    for face in obj.data.polygons:
        face.use_smooth = True
    fit = (width * .218, height * .553, width * .174, height * .092, .14, '916c49', ALMOND)
    build_explorer_eyes('taro', head, skin, lambda x, y: front_depth(triangles, x, y), material, fit=fit)


def mount_beast(head, kind, label, forms):
    lynx = kind == 'lynx'
    skin = rgb('9d7554' if lynx else 'b47849')
    fur = [rgb(color) for color in (
        ('8c694d', 'a37c57', 'b48c67', 'd6be9e', '806251', '6d5341', 'c0a381', 'e9d3b4') if lynx else
        ('a46944', 'b87c4b', 'c18a59', 'dcb285', '886049', '79523b', 'ceaa80')
    )]
    width, height, depth = (.435, .351, .353) if lynx else (.358, .360, .336)
    mesh = ExplorerMesh()
    neck = forms['lynxNeck' if lynx else 'beastNeck']
    mesh.add(neck, fur, scale=(.191 if lynx else .140, .205, .222), blend=True, tones=getattr(neck, 'tones', None))
    skull = forms['lynxSkull' if lynx else 'fennecSkull']
    points = mesh.add(skull, fur, scale=(width, height, depth), blend=True, tones=getattr(skull, 'tones', None))
    triangles = list(front_triangles(points, skull.faces))
    ear_palette = [fur[0], fur[1], fur[3], rgb('a87963'), rgb('654337'), rgb('443126'), rgb('c9a485'), rgb('895b4b')]
    pinna = forms['lynxEar' if lynx else 'fennecEar']
    span, rise, cup = width * (.372 if lynx else .546), height * (.621 if lynx else .977), depth * (.24 if lynx else .30)
    turn = .52 if lynx else .66
    fitted_ear = Garment()
    fitted_ear.panel([(cos(turn) * x * span + sin(turn) * z * cup, y * rise,
                       cos(turn) * z * cup - sin(turn) * x * span) for x, y, z in pinna.points],
                     pinna.faces, pinna.swatches)
    for side in (-1, 1):
        mesh.add(fitted_ear, ear_palette,
                 (side * width * (.338 if lynx else .382), height * (.793 if lynx else .567),
                  depth * (-.078 if lynx else -.013)), (side, 1, 1), blend=True, tones=getattr(pinna, 'tones', None))
    nose = relief(forms['beastNose'], triangles, height * (.315 if lynx else .273),
                  (width * (.194 if lynx else .201), height * (.151 if lynx else .110),
                   depth * (.061 if lynx else .077)), -.0006)
    mesh.add(nose, [rgb('231916'), rgb('574038'), rgb('70554b')], blend=True)
    lips = portrait_lips(0)
    if lynx:
        lips.points = [(x, y - .101 * exp(-95 * x * x), z) for x, y, z in lips.points]
    mesh.add(relief(lips, triangles, height * (.172 if lynx else .154),
                    (width * (.378 if lynx else .312), height * .112, .0042 if lynx else .0061), .001),
             [tint(fur[3], tone) for tone in (.90, .83, .96, 1, .39, 1.18, .97)])
    if not lynx:
        mesh.add(forms['fennecFringe'], [rgb(color) for color in ('473125', '69442d', '815635', '553923')],
                 scale=(width, height, depth), blend=True)
    material = pixel_material()
    obj = mesh.attach(head, material)
    obj.name = 'Form · ' + label
    for face in obj.data.polygons:
        face.use_smooth = True
    fit = (width * (.225 if lynx else .22), height * (.553 if lynx else .525),
           width * (.214 if lynx else .194), height * (.130 if lynx else .108),
           .20 if lynx else .14, 'b2894d' if lynx else '875835', ALMOND)
    build_explorer_eyes('taro', head, skin, lambda x, y: front_depth(triangles, x, y), material, fit=fit,
                        profile='lynx' if lynx else 'fennec')


def mount_coastal(head, kind, label, forms):
    reptile = kind == 'scale'
    skin = rgb('a35947' if reptile else '588c7b')
    skin_colors = [tint(skin, tone) for tone in (.78, 1, 1.15, .93, .28)]
    width, height, depth = (.449, .346, .362) if reptile else (.358, .385, .336)
    mesh = ExplorerMesh()
    skull = forms['scaleSkull' if reptile else 'reefSkull']
    points = mesh.add(skull, skin_colors, scale=(width, height, depth))
    triangles = list(front_triangles(points, skull.faces))
    side_triangles = list(front_triangles([(-z, y, x) for x, y, z in points], skull.faces))
    panel = forms['scaleShields' if reptile else 'reefGills']
    fitted = Garment()
    fitted.panel([(front_depth(side_triangles, -z * depth, y * height) + x * width,
                   y * height, z * depth) for x, y, z in panel.points], panel.faces, panel.swatches)
    if reptile:
        nostril = relief(forms['scaleNostril'], triangles, height * .371,
                         (width * .085, height * .099, .015), x=width * .17)
        mesh.add(relief(forms['scaleRostral'], triangles, 0, (width, height, .012)), skin_colors, blend=True)
    for side in (-1, 1):
        mesh.add(fitted, skin_colors, scale=(side, 1, 1), blend=reptile)
        if reptile:
            mesh.add(nostril, skin_colors, scale=(side, 1, 1), blend=True)
        else:
            y, z = height * .586, -depth * .031
            x = front_depth(side_triangles, -z, y) + .011
            mesh.add(forms['reefFin'], [rgb(color) for color in ('714e47', 'b17d64', '588c7b', 'd59d7e')],
                     (side * x, y, z), (side * .142, height * .48, depth * .31), blend=True)
    lips = forms['oxLips'] if reptile else portrait_lips(0)
    mesh.add(relief(lips, triangles, height * .225,
                    (width * (.669 if reptile else .302), height * (.092 if reptile else .17),
                     .006 if reptile else .009), .00016),
             [tint(skin, tone) for tone in (.91, .88, 1.07, 1, .43, 1.20, .97)])
    if reptile:
        mesh.add(forms['scaleCrest'], [rgb(color) for color in ('935341', '9e653f', 'bc794f')],
                 scale=(width, height, depth), blend=True)
    else:
        mesh.add(relief(human_nose(human=True), triangles, height * .433, (.075, .084, .031)),
                 skin_colors, blend=True)
    material = pixel_material()
    obj = mesh.attach(head, material)
    obj.name = 'Form · ' + label
    for face in obj.data.polygons:
        face.use_smooth = True
    fit = (width * (.253 if reptile else .225), height * (.587 if reptile else .569),
           width * .184, height * .083, .20, 'aa823e', ALMOND)
    build_explorer_eyes('taro', head, skin, lambda x, y: front_depth(triangles, x, y), material, fit=fit)


def mount_compact(head, kind, label, forms):
    dwarf = kind == 'basalt'
    skin = rgb('aa6f53' if dwarf else 'c99475')
    colors = [tint(skin, tone) for tone in (.94, 1, 1.07, .84, .62)]
    width, height, depth = (.4505, .337, .362) if dwarf else (.358, .348, .336)
    mesh = ExplorerMesh()
    skull = forms['basaltSkull' if dwarf else 'funklingSkull']
    points = mesh.add(skull, colors, scale=(width, height, depth))
    triangles = list(front_triangles(points, skull.faces))
    nose = human_nose(human=True)
    mesh.add(relief(nose, triangles, height * .464, (.103, .078, .039) if dwarf else (.048, .075, .032)),
             colors, blend=True)
    lips = portrait_lips(0)
    mesh.add(relief(lips, triangles, height * .223, (width * .315, height * .17, .010), .00016),
             [tint(skin, tone) for tone in (.89, .85, .96, 1, .43, 1.21, .97)])
    for side in (-1, 1):
        mesh.add(forms['basaltEar' if dwarf else 'funklingEar'], colors,
                 (side * width * .421, height * (.466 if dwarf else .464), depth * (.012 if dwarf else .059)),
                 (side * (.071 if dwarf else .117), height * (.281 if dwarf else .311), .088 if dwarf else .107),
                 blend=True)
    material = pixel_material()
    obj = mesh.attach(head, material)
    obj.name = 'Form · ' + label
    for face in obj.data.polygons:
        face.use_smooth = True
    fit = (width * (.224 if dwarf else .223), height * (.544 if dwarf else .554),
           width * (.176 if dwarf else .167), height * (.072 if dwarf else .089), .074, '886440', ALMOND)
    build_explorer_eyes('taro', head, skin, lambda x, y: front_depth(triangles, x, y), material, fit=fit)


def mount_tusked(head, kind, label, forms):
    moor = kind == 'moor'
    skin = rgb('5c7585' if moor else '728354')
    colors = [tint(skin, shade) for shade in (.93, 1, 1.08, .86, .55)]
    width, height, depth = (.3072, .408, .3072) if moor else (.4505, .347, .362)
    mesh = ExplorerMesh()
    skull = forms['moorSkull' if moor else 'karrukSkull']
    points = mesh.add(skull, colors, scale=(width, height, depth))
    triangles = list(front_triangles(points, skull.faces))
    nose = forms['moorNose'] if moor else human_nose(human=True)
    mesh.add(relief(nose, triangles, height * (.469 if moor else .459),
                    (.101, .087, .034) if moor else (.097, .079, .033)), colors, blend=True)
    lips = portrait_lips(0)
    mouth_y = height * (.218 if moor else .219)
    mouth_width = width * (.329 if moor else .342)
    mouth_height = height * .17
    mesh.add(relief(lips, triangles, mouth_y, (mouth_width, mouth_height, .010), .00016),
             [tint(skin, shade) for shade in (.88, .83, .95, 1, .42, 1.2, .93)])
    for side in (-1, 1):
        mesh.add(forms['moorEar' if moor else 'karrukEar'], colors,
                 (side * width * .431, height * (.537 if moor else .503), depth * .10),
                 (side * (.146 if moor else .060), height * (.306 if moor else .248), .112 if moor else .082),
                 blend=True)
        x = side * (.375 * mouth_width + (.034 * width if moor else 0))
        lip_bottom = min(y for u, y, _ in lips.points if u == side * .375)
        y = mouth_y + lip_bottom * mouth_height - (.014 if moor else .004)
        z = front_depth(triangles, x, y) - .010
        seat = relief(forms['canineSeat'], triangles, y + .018, (.049 if moor else .04, .051, .010), -.0015, x=x)
        mesh.add(seat, colors)
        mesh.add(forms['moorTusk' if moor else 'karrukTusk'],
                 [rgb('b39b75'), rgb('d3b988'), rgb('ead8b4')], (x, y, z),
                 (side * (.106 if moor else .083), .114 if moor else .071, .068 if moor else .052),
                 blend=True)
    material = pixel_material()
    obj = mesh.attach(head, material)
    obj.name = 'Form · ' + label
    for face in obj.data.polygons:
        face.use_smooth = True
    fit = (width * (.232 if moor else .222), height * (.568 if moor else .538),
           width * .177, height * (.089 if moor else .066), .08, '876d42', ALMOND)
    build_explorer_eyes('taro', head, skin, lambda x, y: front_depth(triangles, x, y), material, fit=fit)


def mix_color(start, end, fraction):
    return tuple(a + (b - a) * fraction for a, b in zip(start, end, strict=True))


def mount(kind, label, x, yaw, forms):
    head = bpy.data.objects.new(label, None)
    bpy.context.collection.objects.link(head)
    head.location.x = x
    head.rotation_euler.z = radians(yaw)
    if kind in ('karruk', 'moor'):
        return mount_tusked(head, kind, label, forms)
    if kind == 'wayfarer':
        face = build_explorer_head('mira', head, rgb('c98e66'), rgb('704037'), rgb('514d50'), rgb('906d54'),
                                   accessories=False)
        face.name = 'Form · ' + label
        return
    if kind in ('fennec', 'lynx'):
        return mount_beast(head, kind, label, forms)
    if kind in ('spore', 'stone'):
        return mount_spore_stone(head, kind, label, forms)
    if kind in ('star', 'thorn'):
        return mount_hornfolk(head, kind, label, forms)
    if kind == 'grave':
        return mount_grave(head, label, forms)
    if kind in ('reef', 'scale'):
        return mount_coastal(head, kind, label, forms)
    if kind in ('basalt', 'funkling'):
        return mount_compact(head, kind, label, forms)

    mesh = ExplorerMesh()
    elf = kind.startswith('elf')
    narrow = kind == 'elf-narrow'
    broad = kind == 'buffalo'
    skin = rgb('654034' if narrow else 'd9ad8c' if elf else '928272')
    skin_colors = [tint(skin, factor) for factor in (.91, 1., 1.10, .81, .64)]
    if elf:
        width, height, depth = (.3072, .385, .3072) if narrow else (.4505, .3471, .36225)
        crown = forms['elfSlender' if narrow else 'elfBroad']
    else:
        width, height, depth = (.451, .347, .362) if broad else (.339, .397, .336)
        crown = forms['oxBroad' if broad else 'oxLong']
    surface_colors = skin_colors if elf else [skin, tint(skin, 1.10), tint(skin, .94), rgb('514035'),
                                               rgb('231a17'), rgb('382820'), rgb('6d5644'), rgb('9b806a')]
    if not elf:
        mesh.add(forms['oxNeck'], [skin, tint(skin, 1.065), tint(skin, .89)],
                 (0, -.190, 0), ((.190 if broad else .167), .218, .190), blend=True)
    points = mesh.add(crown, surface_colors, (0, 0, 0), (width, height, depth),
                      blend=not elf, tones=getattr(crown, 'tones', None))
    triangles = list(front_triangles(points, crown.faces))
    for side in (-1, 1):
        if elf:
            mesh.add(forms['elfEar'], skin_colors,
                     (side * width * .414, height * (.516 if narrow else .514), depth * (.096 if narrow else .108)),
                     (side * .171, height * .344, .110), blend=True)
        else:
            ear_inner = mix_color(tint(skin, .75), tint(rgb('a65e50'), .83), .26)
            ear_colors = [tint(skin, .91), skin, tint(skin, 1.09), ear_inner, tint(ear_inner, .72)]
            mesh.add(forms['oxBroadEar' if broad else 'oxEar'], ear_colors,
                     (side * width * (.445 if broad else .429), height * (.522 if broad else .693),
                      depth * (-.08 if broad else -.107)),
                     (side * (.145 if broad else .129), height * (.415 if broad else .325), .157 if broad else .132), blend=True)
            root = mix_color(tint(skin, .64), tint(rgb('89755f'), .84), .44)
            base = mix_color(root, tint(rgb('8d7862' if broad else 'b19776'), .95), .52 if broad else .73)
            mesh.add(forms['oxBroadHorn' if broad else 'oxHorn'],
                     [root, base, rgb('786d61' if broad else 'bda385'), rgb('514a44' if broad else '9a8a75'),
                      mix_color(base, root, .34)],
                     (0, 0, 0), (side * width, height, depth), blend=True,
                     tones=forms['oxBroadHorn' if broad else 'oxHorn'].tones)
    if elf:
        nose_fit = (.0585, .097, .033) if narrow else (.09856, .0743, .0286)
        mesh.add(relief(forms['elfNose'], triangles, height * (.444 if narrow else .461), nose_fit),
                 skin_colors, blend=True)
        mesh.add(relief(portrait_lips(0), triangles, height * .205,
                        (width * (.324 if narrow else .309), height * .17, .008), .00016),
                 [tint(skin, factor) for factor in (.89, .86, .96, 1, .42, 1.22, .97)])
    else:
        mouth = relief(forms['bovineLips'], triangles, height * (.128 if broad else .121),
                       (width * (.90 if broad else .80) * .86, height * .168, .017), .00016)
        mesh.add(mouth, [rgb('745a4c'), rgb('806a5a'), rgb('8e7867'), skin,
                         rgb('382a24'), rgb('d4bd9f'), rgb('8d7d70')], blend=True)
    material = pixel_material()
    obj = mesh.attach(head, material)
    obj.name = 'Form · ' + label
    for face in obj.data.polygons:
        face.use_smooth = True
    if elf:
        fit = (width * (.226 if narrow else .224), height * (.564 if narrow else .559),
               width * .171, height * .086, .25, '64875d', ALMOND)
        build_explorer_eyes('mira', head, skin, lambda x, y: front_depth(triangles, x, y), material, fit=fit)
    else:
        fit = (width * (.337 if broad else .352), height * (.639 if broad else .651),
               width * .16, height * .065, .061, '55634b', ALMOND)
        build_explorer_eyes('taro', head, skin, lambda x, y: front_depth(triangles, x, y), material, fit=fit)


def studio(output):
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.color = (.28, .28, .28)
    bpy.ops.object.camera_add(location=(0, -3, .63))
    scene.camera = bpy.context.object
    aim(scene.camera, (0, .012, .244))
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = 2.69
    for location, energy, size in [((-1.9, -3, 2.5), 345, 2.), ((1.7, -.9, 1.7), 146, 1.55)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        lamp = bpy.context.object
        aim(lamp, (0, 0, .24))
        lamp.data.energy = energy
        lamp.data.size = size
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 36
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1710, 520
    scene.render.film_transparent = True
    scene.render.filepath = str(output)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    forms = {'elfEar': elf_ear(), 'elfBroad': elf_skull(broad=True), 'elfSlender': elf_skull(), 'elfNose': elf_nose(),
             'oxEar': ox_ear(), 'oxBroadEar': ox_ear(broad=True),
             'oxHorn': ox_horn(), 'oxBroadHorn': ox_horn(broad=True),
             'oxLong': ox_skull(), 'oxBroad': ox_skull(broad=True),
             'oxLips': ox_lips(), 'oxLipsTeeth': ox_lips(show_teeth=True),
             'bovineLips': bovine_lips(), 'bovineLipsTeeth': bovine_lips(show_teeth=True), 'oxNeck': ox_neck(),
             'karrukSkull': tusked_skull(), 'moorSkull': tusked_skull(moor=True),
             'karrukEar': tusked_ear(), 'moorEar': tusked_ear(moor=True),
             'karrukTusk': tusk(), 'moorTusk': tusk(moor=True), 'moorNose': moor_nose(),
             'canineSeat': canine_seat(),
             'basaltSkull': compact_skull(), 'funklingSkull': compact_skull(gnome=True),
             'basaltEar': compact_ear(), 'funklingEar': compact_ear(gnome=True),
             'basaltMoustache': basalt_moustache(), 'basaltBeard': basalt_beard(),
             'basaltGoatee': basalt_beard(goatee=True), 'basaltPlait': basalt_plait(),
             'reefSkull': coastal_skull(), 'reefGills': reef_gills(), 'reefFin': reef_fin(),
             'scaleSkull': coastal_skull(scale=True), 'scaleNostril': scale_nostril(),
             'scaleShields': scale_shields(), 'scaleRostral': scale_rostral(), 'scaleCrest': scale_crest(),
             'scaleNape': scale_crest(nape_only=True), 'fennecSkull': beast_skull(),
             'lynxSkull': beast_skull(lynx=True), 'fennecEar': beast_ear(), 'lynxEar': beast_ear(lynx=True),
             'beastNose': beast_nose(), 'beastNeck': beast_neck(), 'lynxNeck': beast_neck(lynx=True),
             'fennecFringe': fennec_fringe(),
             'sporeSkull': spore_skull(), 'sporeEar': spore_ear(),
             'sporeFan': spore_crown(), 'sporeKnot': spore_crown(twist=True),
             'stoneSkull': spore_skull(stone=True), 'stonePlates': stone_relief(), 'stoneNape': stone_relief(nape=True),
             'hornfolkSkull': hornfolk_skull(), 'starHornUpper': keratin_horn('upper'),
             'starHornLower': keratin_horn('lower'), 'thornHorn': keratin_horn('ram'),
             'starChinSpur': chin_spur(), 'thornEar': goat_ear(),
             'hornWavePart': horned_wave(), 'hornWaveFull': horned_wave(full=True),
             'graveHead': grave_head(), 'graveNose': grave_nose(), 'graveNeck': grave_neck(),
             'graveHair': grave_hair()}
    ear = palette('Ohrmuschel', ['9d725f', 'b88973', 'c79780', '9c7063', '754c45'])
    horn = palette('Horn', ['705b49', 'b19776', 'bda385', 'd7bf98'])
    ox_keratin = palette('Rinderhorn und Hornwurzel', ['5d4d40', '8d7862', 'bda385', '665c52', '765e4b'])
    muzzle = palette('Schnauze', ['928272', '9e8d7b', '8a7a6a', '514035', '231a17', '382820', '6d5644', '9b806a'])
    lips = palette('Lippen', ['8d796c', '886f61', '978374', '928272', '58493e', 'd4bd9f', '93806f'])
    enamel = palette('Zahnschmelz', ['b39b75', 'd3b988', 'ead8b4'])
    hair = palette('Barthaar und Bindungen', ['50362b', '724d39', '936849', '614131', '9c704b', 'b2855b'])
    reef = palette('Kiemen und Riffhaut', ['467362', '588c7b', '70a08a', '4e8074', '263f3b'])
    fin = palette('Flossenhaut und Strahlen', ['714e47', 'b17d64', '588c7b', 'd59d7e'])
    scale = palette('Glutschuppen', ['805441', 'a35947', 'b8745d', '955240', '50332e'])
    crest = palette('Nackenstacheln', ['935341', '9e653f', 'bc794f'])
    tawny = palette('Fell', ['8c694d', 'a37c57', 'b48c67', 'd6be9e', '806251', '6d5341', 'c0a381', 'e9d3b4'])
    pinna = palette('Ohrmuschel und Pinsel', ['8c694d', 'a37c57', 'd6be9e', 'a87963', '654337', '443126', 'c9a485', '895b4b'])
    leather = palette('Nasenleder', ['231916', '574038', '70554b'])
    fringe = palette('Scheitel', ['473125', '69442d', '815635', '553923'])
    mushroom = palette('Schirmhaut, Rand und Lamellen', ['8b503b', 'ab6a57', 'c0876e', 'ddae84'])
    rock = palette('Basalt und Verwitterung', ['524f48', '6e6862', '8e8274', '967253', '625b54'])
    ash = palette('Grabwache', ['897d70', 'aea08d', 'b2a690', 'b39d87', '958675'])
    materials = {'elfEar': ear, 'elfBroad': ear, 'elfSlender': ear, 'elfNose': ear,
                 'oxEar': ear, 'oxBroadEar': ear, 'oxHorn': ox_keratin, 'oxBroadHorn': ox_keratin,
                 'oxLong': muzzle, 'oxBroad': muzzle,
                 'oxLips': lips, 'oxLipsTeeth': lips,
                 'bovineLips': lips, 'bovineLipsTeeth': lips, 'oxNeck': muzzle,
                 'karrukSkull': ear, 'moorSkull': ear, 'karrukEar': ear, 'moorEar': ear, 'moorNose': ear,
                 'karrukTusk': enamel, 'moorTusk': enamel, 'canineSeat': ear,
                 'basaltSkull': ear, 'funklingSkull': ear, 'basaltEar': ear, 'funklingEar': ear,
                 'basaltMoustache': hair, 'basaltBeard': hair, 'basaltGoatee': hair, 'basaltPlait': hair,
                 'reefSkull': reef, 'reefGills': reef, 'reefFin': fin, 'scaleSkull': scale,
                 'scaleNostril': scale, 'scaleShields': scale, 'scaleRostral': scale,
                 'scaleCrest': crest, 'scaleNape': crest, 'fennecSkull': tawny, 'lynxSkull': tawny,
                 'fennecEar': pinna, 'lynxEar': pinna, 'beastNose': leather,
                 'beastNeck': tawny, 'lynxNeck': tawny, 'fennecFringe': fringe,
                 'sporeSkull': ear, 'sporeEar': ear, 'sporeFan': mushroom, 'sporeKnot': mushroom,
                 'stoneSkull': rock, 'stonePlates': rock, 'stoneNape': rock,
                 'hornfolkSkull': ear, 'starHornUpper': horn, 'starHornLower': horn, 'thornHorn': horn,
                 'starChinSpur': ear, 'thornEar': ear, 'hornWavePart': hair, 'hornWaveFull': hair,
                 'graveHead': ash, 'graveNose': ash, 'graveNeck': ash, 'graveHair': hair}
    parts = {name: shape.object(name, materials[name]) for name, shape in forms.items()}
    project = Path.cwd()
    export_runtime(parts, project / 'src/render/characters/folk-mesh-data.ts', script='folk.py', symbol='folkMeshes',
                   point_tones={name: form.tones for name, form in forms.items() if hasattr(form, 'tones')})
    templates = bpy.data.collections.new('Blender-Exportformen')
    bpy.context.scene.collection.children.link(templates)
    for obj in parts.values():
        bpy.context.collection.objects.unlink(obj)
        templates.objects.link(obj)
        for face in obj.data.polygons:
            face.use_smooth = True
        obj.hide_render = True
        obj.hide_set(True)
    narrow_elf = [('elf-narrow', 'Schmal · Dreiviertel', -1.015, 45), ('elf-narrow', 'Schmal · Profil', -.369, 90)]
    buffalo = [('buffalo', 'Büffeltyp · 45°', .355, 42), ('buffalo', 'Büffeltyp · Profil', 1.00, 86)]
    if '--wayfarer-lynx-study' in sys.argv:
        views = [('wayfarer', 'Wegmensch · Dreiviertel', -1.015, 45), ('wayfarer', 'Wegmensch · Profil', -.369, 90),
                 ('lynx', 'Dämmerluchs · Dreiviertel', .355, 45), ('lynx', 'Dämmerluchs · Profil', 1.00, 90)]
    elif '--grave-study' in sys.argv:
        views = [('grave', 'Grabwache · Frontal', -1.015, 0), ('grave', 'Grabwache · Dreiviertel', -.369, 45),
                 ('grave', 'Grabwache · Profil', .355, 90), ('grave', 'Grabwache · Lidschluss', 1.00, 0)]
    elif '--horn-study' in sys.argv:
        views = [('star', 'Sterngeweihter · Dreiviertel', -1.015, 45), ('star', 'Sterngeweihter · Profil', -.369, 90),
                 ('thorn', 'Dorngänger · Dreiviertel', .355, 41), ('thorn', 'Dorngänger · Profil', 1.00, 90)]
    elif '--spore-stone-study' in sys.argv:
        views = [('spore', 'Pilzhütler · Dreiviertel', -1.015, 45), ('spore', 'Pilzhütler · Profil', -.369, 90),
                 ('stone', 'Felsgeborener · Dreiviertel', .355, 45), ('stone', 'Felsgeborener · Profil', 1.00, 90)]
    elif '--beast-study' in sys.argv:
        views = [('fennec', 'Stollenwichtel · Dreiviertel', -1.015, 45), ('fennec', 'Stollenwichtel · Profil', -.369, 90),
                 ('lynx', 'Dämmerluchs · Dreiviertel', .355, 45), ('lynx', 'Dämmerluchs · Profil', 1.00, 90)]
    elif '--coastal-study' in sys.argv:
        views = [('reef', 'Korallenleute · Dreiviertel', -1.015, 45), ('reef', 'Korallenleute · Profil', -.369, 90),
                 ('scale', 'Glutschuppen · Dreiviertel', .355, 45), ('scale', 'Glutschuppen · Profil', 1.00, 90)]
    elif '--compact-study' in sys.argv:
        views = [('basalt', 'Basaltzwerg · Dreiviertel', -1.015, 45), ('basalt', 'Basaltzwerg · Profil', -.369, 90),
                 ('funkling', 'Funkling · Dreiviertel', .355, 45), ('funkling', 'Funkling · Profil', 1.00, 90)]
    elif '--tusk-study' in sys.argv:
        views = [('karruk', 'Karruk · Dreiviertel', -1.015, 45), ('karruk', 'Karruk · Profil', -.369, 90),
                 ('moor', 'Moorhauer · Dreiviertel', .355, 45), ('moor', 'Moorhauer · Profil', 1.00, 90)]
    elif '--elf-study' in sys.argv:
        views = [*narrow_elf, ('elf-broad', 'Breit · Dreiviertel', .355, 45), ('elf-broad', 'Breit · Profil', 1.00, 90)]
    elif '--ox-study' in sys.argv:
        views = [('cattle', 'Rindertyp · 45°', -1.015, 45), ('cattle', 'Rindertyp · Profil', -.369, 90),
                 ('buffalo', 'Büffeltyp · 45°', .355, 45), ('buffalo', 'Büffeltyp · Profil', 1.00, 90)]
    else:
        views = [*narrow_elf, *buffalo]
    for kind, label, x, yaw in views:
        mount(kind, label, x, yaw, forms)
    output = project / '.blender' / 'folk'
    output.mkdir(parents=True, exist_ok=True)
    studio(output / 'voelkergesichter.png')
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(output / 'voelkergesichter.blend'))
    if '--render' in sys.argv:
        bpy.ops.render.render(write_still=True)
    glb = output / 'voelkergesichter.glb'
    bpy.ops.export_scene.gltf(filepath=str(glb), export_format='GLB', use_visible=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(glb))
    faces = [obj for obj in bpy.data.objects if obj.type == 'MESH' and obj.name.startswith('Form')]
    eyes = [obj for obj in bpy.data.objects if obj.type == 'MESH' and obj.name.startswith('Augenlider')]
    assert len(faces) == 4 and len(eyes) == 4, (faces, eyes)
    assert all(len(face.data.vertices) > 1000 for face in faces)
    assert all(len(eye.data.shape_keys.key_blocks) == 3 for eye in eyes)
    print('Völkergesichter: vier Kopfansichten mit beiden Lidformen nach GLB-Rückimport geprüft.')


if __name__ == '__main__':
    main()
