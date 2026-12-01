import numpy as np

from auerochse_binding import bind_aurochs
from auerochse_parts import THIN, material_of, sculpt
from figure_spec import FigureSpec

COLOURS = {
    'fell': (.115, .072, .047), 'maehne': (.055, .036, .029), 'horn': (.55, .45, .3), 'huf': (.04, .03, .025),
    'auge': (.02, .012, .01), 'rock': (.1, .12, .035), 'leder': (.12, .05, .022), 'knochen': (.6, .55, .42),
    'schaerpe': (.3, .035, .025), 'leinen': (.55, .5, .38),
}


def detailed(c):
    """Face and hands are seen up close: give them more texels."""
    face = c.z > 1.36 and c.y < .02 and abs(c.x) < .2
    hand = c.z < .95 and abs(c.x) > .3
    return face or hand


def fixed(material, position):
    """Preserve the painted muzzle pad, its pale fur surround and the lower skirt border."""
    y, z = position[..., 1], position[..., 2]
    if material == 'fell':
        return np.clip((-.245 - y) / .06, 0, 1) * (z > 1.3)
    return (material == 'rock') & (z < .59)


SPEC = FigureSpec(
    name='Auerochse 0', key='auerochse', file='auerochse-0', rig='auerochse',
    sculpt=sculpt, colours=COLOURS, material=material_of, detailed=detailed, thin=THIN,
    regions={'fell': 0, 'maehne': 1, 'schaerpe': 2, 'rock': 3}, fixed=fixed,
    painting_folder='auerochse/uebermalt-0', separate_hands=True, refine_weights=bind_aurochs,
)
