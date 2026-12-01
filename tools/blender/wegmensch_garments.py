"""The courier's linen tunic, small belt pouch and wool trousers over wrapped walking boots."""
from math import cos, exp, sin

from mathutils import Matrix

from hero_body import RIGS
from hero_garments import lathe
from sculpt_forms import capsule, fuse, rounded_box
from wegmensch_shirt import blouse


def shifted_tube(name, x, rings):
    obj = lathe(name, rings)
    obj.data.transform(Matrix.Translation((x, 0, 0)))
    return obj


def shirt():
    """Drape one loose shoulder yoke over both open sleeves and cut the central neck split."""
    upper = blouse()
    lower = lathe('Schoss', [(1.005, .162, .129, -.002), (.977, .169, .139, .001),
                            (.925, .179, .145, .004), (.835, .199, .16, .006),
                            (.735, .219, .166, .007)], .007, 6)
    toggle = capsule((-.023, -.111, 1.273), (.023, -.111, 1.271), .008, .0065, 'Knebel')
    return [upper, lower, toggle]


def belt():
    band = lathe('Guertel', [(1.0, .170, .142, 0), (.992, .178, .148, 0),
                            (.965, .18, .150, 0), (.960, .178, .148, 0)])
    buckle = rounded_box((-.014, -.158, .98), (.029, .006, .018), .005, 'Schliesse')
    # The pouch lies against the left front hip, clear of the swinging hand.
    mount = Matrix.Translation((.158, -.103, .901)) @ Matrix.Rotation(.69, 4, 'Z')
    bag = rounded_box((0, -.009, 0), (.061, .031, .067), .020, 'Tasche')
    flap = rounded_box((0, -.033, .027), (.062, .018, .035), .014, 'Taschendeckel')
    for obj in (bag, flap):
        obj.data.transform(mount)
    return [band, buckle, bag, flap]


def legwear(side, presentation=0):
    """Wool gathers below each knee, over crossed flax gaiters and a welted leather shoe."""
    x = side * RIGS[presentation]['Bein'][0]
    wool = shifted_tube('Wolle', x, [(.847, .08, .086, .005), (.727, .086, .095, .003),
                                      (.57, .091, .105, -.003), (.448, .081, .085, -.009),
                                      (.380, .082, .086, .008), (.337, .077, .081, .013),
                                      (.314, .059, .066, .013)])
    for vertex in wool.data.vertices:
        co = vertex.co
        t = exp(-((co.z - .365) / .075) ** 2)
        co.z += t * (.009 * sin(29 * co.x + side * 17 * co.y) + .008 * cos(26 * co.y))
    gaiter = shifted_tube('Gamasche', x, [(.344, .067, .076, .012), (.318, .072, .077, .012),
                                         (.264, .065, .072, .015), (.204, .060, .065, .013),
                                         (.143, .051, .059, .01), (.135, .055, .061, .01)])
    shaft = shifted_tube('Schaft', x, [(.171, .057, .065, .012), (.16, .062, .071, .01),
                                      (.115, .063, .078, .004), (.061, .068, .092, -.007)])
    leather = rounded_box((x, -.064, .061), (.072, .134, .044), .038, 'Schuh')
    vamp = capsule((x, -.015, .068), (x, -.124, .058), .064, .062, 'Vorderblatt')
    shoe = fuse([shaft, leather, vamp], 'Schuh', voxel=.003, smooth=2)
    sole = rounded_box((x, -.063, .018), (.074, .138, .017), .012, 'Sohle')
    return [wool, gaiter, shoe, sole]


def garments():
    parts = [*shirt(), *belt(), *(part for side in (-1, 1) for part in legwear(side))]
    for part in parts:
        for polygon in part.data.polygons:
            polygon.use_smooth = True
    return parts
