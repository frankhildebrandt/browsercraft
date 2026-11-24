"""Attach the three classic explorer heads to their original animation pivot."""

from character_pixels import pixel_material, tint
from explorer_face import features, front_triangles
from explorer_headwear import headwear, mira, runa, taro
from explorer_mesh import ExplorerMesh
from portrait_meshes import scalp, skull


def ears(portrait, width, skin):
    outline = headwear([
        (-.036, .025, .030, -.005, -.004), (-.019, .048, .047, 0, -.002),
        (.010, .061, .060, .004, 0), (.028, .049, .048, .002, .007),
        (.042, .027, .028, -.004, .004),
    ], [0, 1, 3, 2])
    for side in (-1, 1):
        portrait.add(outline, skin, (side * width * .464, .134, .010), (side, 1, 1))


def build_explorer_head(name, head, skin, hair, trim, accent):
    """Model the classic head in local pivot coordinates facing Blender's negative Y."""
    portrait = ExplorerMesh()
    skin_palette = [tint(skin, tone) for tone in (.78, 1, 1.10, .91)]
    hair_palette = [tint(hair, tone) for tone in (.67, 1, 1.25, .83)]
    width, height, depth = {'runa': (.368, .368, .342), 'taro': (.389, .359, .351), 'mira': (.355, .374, .344)}[name]
    skull_form = skull()
    origin = (0, -.009, 0)
    points = portrait.add(skull_form, skin_palette, origin, (width, height, depth))
    hair_fit = 1.013 if name == 'runa' else 1.047
    portrait.add(scalp(parted=name != 'taro'), hair_palette, (0, -.012, -.004), (width, height, depth * hair_fit))
    ears(portrait, width, skin_palette)
    features(portrait, name, skin, hair, list(front_triangles(points, skull_form.faces)), skin_palette)
    if name == 'runa':
        runa(portrait, accent)
    elif name == 'taro':
        taro(portrait, trim, accent)
    else:
        mira(portrait, hair, accent)
    portrait.attach(head, pixel_material())
