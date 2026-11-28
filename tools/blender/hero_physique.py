"""The moderately heroic body of the Wegmensch man as clay masses: broad chest and shoulders, a narrower
waist, strong forearms and legs. Blender coordinates (+Z up, -Y forward); the joints are the game rig's
(hero_body.RIGS[0]), so the existing motion clips drive the sculpt unchanged.
"""

from hero_body import RIGS
from sculpt_forms import Blob, fuse

JOINTS = RIGS[0]


def torso():
    blob = Blob('Rumpf', .004)
    blob.ellipsoid((0, .01, 1.14), (.21, .13, .13))
    # One broad, flat chest mass: separate pectorals would read as a bust under the tunic.
    blob.ellipsoid((0, -.06, 1.18), (.17, .05, .07), 2)
    blob.capsule((0, .012, 1.26), (0, .008, 1.39), .068)
    blob.ellipsoid((0, -.01, 1.02), (.14, .11, .12))
    blob.ellipsoid((0, .005, .9), (.172, .125, .1))
    for side in (1, -1):
        blob.ellipsoid((side * .1, .045, 1.17), (.1, .075, .11), 3)
        blob.capsule((side * .04, .03, 1.31), (side * .22, .02, 1.25), .045, 3)
        blob.ellipsoid((side * .07, .06, .88), (.09, .08, .09), 3)
    return blob.mesh()


def arm(side):
    x = side * JOINTS['Arm'][0]
    blob = Blob('Arm', .004)
    blob.ellipsoid((side * .29, .005, 1.225), (.07, .075, .07), 2.5)
    blob.capsule((x, .005, 1.22), (x, .01, 1.06), .066)
    blob.ellipsoid((x - side * .005, -.03, 1.14), (.055, .055, .075), 3)
    blob.ellipsoid((x, -.005, 1.0), (.066, .064, .075), 3)
    blob.capsule((x, 0, 1.04), (x, 0, JOINTS['Hand'][1] + .005), .046)
    return blob.mesh()


def leg(side):
    x = side * JOINTS['Bein'][0]
    knee, ankle = JOINTS['Stiefel'][1], JOINTS['Fuss'][1]
    blob = Blob('Bein', .004)
    blob.capsule((x, 0, .86), (x, -.01, knee + .01), .08)
    blob.ellipsoid((x + side * .008, -.03, .68), (.07, .062, .15), 3)
    blob.ellipsoid((x, -.02, knee), (.065, .065, .06), 3)
    blob.ellipsoid((x, .03, .31), (.07, .07, .11), 3)
    blob.capsule((x, -.005, knee), (x, 0, ankle + .005), .05)
    blob.capsule((x, .02, .07), (x, -.12, .05), .045)
    return blob.mesh()


def physique():
    """The whole body as one watertight sculpt."""
    parts = [torso(), *(arm(side) for side in (1, -1)), *(leg(side) for side in (1, -1))]
    return fuse(parts, 'Koerper', voxel=.0035, smooth=4)
