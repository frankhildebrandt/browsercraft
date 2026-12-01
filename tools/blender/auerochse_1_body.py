"""Silhouette, swept poll and slender lyre horns of the aurochs surveyor."""
import random

from auerochse_body import ARM_X, arm, head, leg, taper, torso
from auerochse_fur import fetlocks, mane, tail
from hero_body import RIGS
from sculpt_clumps import bezier, lock
from sculpt_forms import fuse

RIG = 'auerochse-1'


def physique():
    """Build the lighter shoulders and forearms around her rig while preserving the standing hock line."""
    chest = torso()
    for v in chest.data.vertices:
        shoulder = max(0, min(1, (v.co.z - .89) / .27))
        v.co.x *= .97 - .075 * shoulder
        v.co.y *= .98 - .04 * shoulder
    skull = head()
    for v in skull.data.vertices:
        jaw = max(0, min(1, (1.58 - v.co.z) / .12))
        v.co.x *= 1 - .12 * jaw
    limbs = []
    for side in (-1, 1):
        upper = arm(side)
        for v in upper.data.vertices:
            v.co.x = side * RIGS[RIG]['Arm'][0] + (v.co.x - side * ARM_X) * .79
            v.co.y *= .82
        lower = leg(side)
        for v in lower.data.vertices:
            axis = side * RIGS[RIG]['Bein'][0]
            v.co.x = axis + (v.co.x - axis) * .88
        limbs.extend((upper, lower))
    return fuse([chest, skull, *limbs], 'Koerper', voxel=.004, smooth=4)


def horns():
    """Rise in a tight lyre, taper and hook forward and inward at the tip."""
    objects = []
    for side in (-1, 1):
        curve = [(side * x, y, z) for x, y, z in
                 ((.09, -.1, 1.66), (.285, -.066, 1.687), (.375, -.14, 1.79), (.245, -.305, 1.902))]
        objects.append(taper(bezier(curve, 32), (.036, .0035), 'Horn'))
    return objects


def forelock():
    """Sweep four broad locks across the crown, clear of the ears and the eyes."""
    objects = []
    for i, x in enumerate((-.072, -.035, .006, .045)):
        controls = [(x, -.037, 1.704), (x + .04, -.073, 1.79 - i * .008),
                    (x + .077, -.162, 1.747 - i * .01), (x + .04, -.19, 1.651 + i * .007)]
        objects.append(lock(controls, (0, 0, 1), (0, -1, .3), .046, .024, 'Stirnlocke', 2, .4, 12))
    return objects


def coat(body):
    """Crop the mane at the shoulders, leaving the chin bare, and taper the fetlock fringe."""
    rng = random.Random(26)
    hair = fuse([*mane(body, rng, crop=.052), *forelock()], 'Maehne', voxel=.0035, smooth=3)
    cuffs = fuse(fetlocks(body, rng, .071), 'Fesselhaar', voxel=.0035, smooth=3)
    shaft, clumps = tail(rng, root_height=.842)
    return [hair, cuffs, shaft, fuse(clumps, 'Schwanzquaste', voxel=.0035, smooth=2)]
