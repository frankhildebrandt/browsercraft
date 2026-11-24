"""Sculpt original wool, felt and braided headwear for the explorers."""

from math import cos, pi, sin

from character_pixels import rgb, tint
from explorer_face import front_depth, front_triangles
from footwear_meshes import cord
from portrait_meshes import CONTOUR, loft
from wardrobe_meshes import Garment


def headwear(rows, swatches, flex=None):
    loops = [[(x * width + shift, y + (flex(row, x, z) if flex else 0), z * depth + offset)
              for x, z in CONTOUR] for row, (y, width, depth, shift, offset) in enumerate(rows)]
    return loft(loops, lambda row, x, z: swatches[row] if not isinstance(swatches[row], tuple)
                else swatches[row][round((x + .5) * 6) % len(swatches[row])])


def runa(portrait, accent):
    wool = [tint(accent, amount) for amount in (.69, 1, 1.14, .87, 1.05)]
    cap = headwear([
        (.254, .371, .354, 0, -.008), (.265, .397, .390, 0, -.008),
        (.295, .410, .416, -.006, -.006), (.315, .401, .407, -.007, -.008),
        (.350, .397, .395, -.015, -.016), (.383, .339, .337, -.031, -.026),
        (.408, .244, .241, -.044, -.041), (.421, .103, .113, -.049, -.052),
    ], [0, (1, 4, 1, 4, 1), 3, 1, 4, 1, 2],
        lambda row, x, z: .015 * x * min(1, (7 - row) / 2) - max(0, -z) * .012)
    points = portrait.add(cap, wool)
    front = list(front_triangles(points, cap.faces))
    ribs = Garment()
    for index in range(-7, 8):
        x = index * .022
        low, high = .268 + x * .04, .292 + x * .05
        cord(ribs, (x, low, front_depth(front, x, low) + .001),
             (x * 1.018, high, front_depth(front, x * 1.018, high) + .001), .0021, index % 2)
    portrait.add(ribs, [tint(accent, .78), tint(accent, 1.22)])
    scarf = headwear([
        (-.083, .236, .201, 0, 0), (-.067, .336, .280, -.004, 0),
        (-.038, .351, .322, -.006, .012), (-.019, .342, .312, .001, .010),
        (-.004, .298, .287, -.011, .016), (.011, .221, .225, -.004, .010),
    ], [0, 1, 3, 2, 1], lambda row, x, z: .018 * x + .009 * z)
    portrait.add(scarf, wool)


def taro(portrait, trim, accent):
    felt = [tint(accent, amount) for amount in (.62, 1, 1.16, .76)]
    felt.extend([tint(trim, .75), rgb('aa7e56')])
    hat = headwear([
        (.263, .341, .331, 0, -.005), (.263, .458, .479, -.007, .007),
        (.273, .469, .487, -.007, .008), (.281, .459, .461, -.007, .009),
        (.291, .382, .371, -.004, -.005), (.301, .349, .335, .002, -.006),
        (.326, .344, .325, .002, -.008), (.346, .330, .310, .005, -.009),
        (.388, .300, .286, .010, -.014), (.410, .276, .266, .015, -.018),
        (.419, .214, .214, .017, -.020),
    ], [0, 3, 4, 1, 2, 0, 3, 1, 2, 3], lambda row, x, z:
        .015 * x + (.033 * x * x - .014 * max(0, z) if row < 4 else -.037 * max(0, 1 - abs(x) * 3) if row > 8 else 0))
    portrait.add(hat, felt)
    clasp = Garment()
    # A rounded brass pin holds the contrasting hatband in place.
    cord(clasp, (.097, .315, .158), (.098, .315, .170), .010, 0)
    portrait.add(clasp, [felt[5]])


def mira(portrait, hair, accent):
    fabric = [tint(accent, amount) for amount in (.66, 1, 1.25, .84)]
    band = headwear([
        (.274, .366, .369, 0, -.006), (.283, .390, .396, -.006, -.008),
        (.308, .397, .398, -.008, -.008), (.323, .370, .367, -.010, -.010),
    ], [0, 1, 2], lambda row, x, z: .026 * x - .031 * max(0, -z))
    portrait.add(band, fabric)
    pommel = Garment()
    cord(pommel, (.111, .304, .167), (.112, .306, .180), .012, 0)
    portrait.add(pommel, [tint(accent, 1.21)])

    braid_rows = [(.299, .104, -.137), (.255, .144, -.166), (.202, .166, -.164),
                  (.151, .178, -.150), (.102, .193, -.114), (.055, .196, -.071),
                  (.008, .186, -.031), (-.036, .170, -.012), (-.067, .158, .002)]
    for strand in range(3):
        loops = []
        for index, (y, x, z) in enumerate(reversed(braid_rows)):
            twist = strand * 2 * pi / 3 + index * 1.61
            radius = .011 + sin(index / 8 * pi * .82) * .025
            span = .006 + radius * .49
            loops.append([(x + radius * .55 * cos(twist) + u * span * 2, y,
                           z + radius * .55 * sin(twist) + v * span * 2) for u, v in CONTOUR])
        portrait.add(loft(loops, lambda row, x, z: 0 if z < 0 else 1 if x > -.19 else 2),
                     [tint(hair, factor + strand * .031) for factor in (.74, 1.10, 1.25)])
    tie = headwear([
        (-.059, .046, .047, .161, -.003), (-.053, .047, .048, .163, -.005),
        (-.039, .050, .050, .167, -.009), (-.034, .048, .048, .169, -.011),
    ], [0, 1, 3])
    portrait.add(tie, fabric)
