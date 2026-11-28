from auerochse_parts import THIN, material_of, sculpt
from figure_spec import FigureSpec

COLOURS = {
    'fell': (.16, .06, .03), 'maehne': (.07, .025, .018), 'horn': (.55, .45, .3), 'huf': (.04, .03, .025),
    'auge': (.02, .012, .01), 'rock': (.1, .12, .035), 'leder': (.12, .05, .022), 'knochen': (.6, .55, .42),
    'schaerpe': (.3, .035, .025), 'leinen': (.55, .5, .38),
}


def detailed(c):
    """Face and hands are seen up close: give them more texels."""
    face = c.z > 1.36 and c.y < .02 and abs(c.x) < .2
    hand = c.z < .95 and abs(c.x) > .3
    return face or hand


SPEC = FigureSpec(
    name='Auerochse 0', key='auerochse', file='auerochse-0', rig='auerochse',
    sculpt=sculpt, colours=COLOURS, material=material_of, detailed=detailed, thin=THIN,
    pins=(('Koerper', lambda co: co.y > .2 and co.z < .95 and abs(co.x) < .07),),
)
