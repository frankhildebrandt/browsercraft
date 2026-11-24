"""Attach the three classic explorer heads to their original animation pivot."""

from character_pixels import pixel_material, tint
from explorer_face import features, front_depth, front_triangles
from explorer_eyes import build_explorer_eyes
from explorer_headwear import mira, runa, taro
from explorer_mesh import ExplorerMesh
from face_meshes import skull
from portrait_meshes import scalp
from wayfarer_meshes import wayfarer_ear


def build_explorer_head(name, head, skin, hair, trim, accent, *, accessories=True):
    """Model the classic head in local pivot coordinates facing Blender's negative Y."""
    portrait = ExplorerMesh()
    skin_palette = [tint(skin, tone) for tone in (.87, 1, 1.08, .94, .56)]
    skin_palette.extend(tuple(round(channel * factor) for channel, factor in zip(skin, gains))
                        for gains in ((1.02, .954, .94), (.92, .91, .94)))
    hair_palette = [tint(hair, tone) for tone in (.67, 1, 1.25, .83)]
    width, height, depth = {'runa': (.368, .368, .342), 'taro': (.389, .359, .351), 'mira': (.355, .374, .344)}[name]
    proportions = {'runa': (.93, 1.035, .88, .96), 'taro': (1.16, 1, 1.12, .97),
                   'mira': (.83, .98, .76, 1.02)}[name]
    human = {'runa': 'balanced', 'taro': 'broad', 'mira': 'narrow'}[name]
    skull_form = skull(*proportions, human=human)
    origin = (0, -.009, 0)
    points = portrait.add(skull_form, skin_palette, origin, (width, height, depth), blend=True)
    hair_fit = 1.013 if name == 'runa' else 1.047
    if accessories:
        portrait.add(scalp(parted=name != 'taro'), hair_palette, (0, -.012, -.004), (width, height, depth * hair_fit))
    start = len(portrait.faces)
    for side in (-1, 1):
        portrait.add(wayfarer_ear(), skin_palette, (side * width * .446, height * .424, -.008), (side * .080, .103, .084))
    smooth_ears = range(start, len(portrait.faces))
    triangles = list(front_triangles(points, skull_form.faces))
    smooth = features(portrait, name, skin, hair, triangles, skin_palette)
    if accessories:
        if name == 'runa':
            runa(portrait, accent)
        elif name == 'taro':
            taro(portrait, trim, accent)
        else:
            mira(portrait, hair, accent)
    material = pixel_material()
    form = portrait.attach(head, material)
    for index in (*range(len(skull_form.faces)), *smooth_ears, *smooth):
        form.data.polygons[index].use_smooth = True
    build_explorer_eyes(name, head, skin, lambda x, y: front_depth(triangles, x, y), material,
                        profile=None if name == 'runa' else 'wayfarer')
    return form
