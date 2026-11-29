"""Funkling copperworker in the shared figure workshop."""
from figure_spec import FigureSpec
from funkling_binding import bind_workwear
from funkling_face import projection_weight
from funkling_head import head
from funkling_styles import parts
from funkling_workwear import workwear
from hero_body import RIGS
from hero_garments import material
from hero_parts import hands
from sculpt_forms import Blob

RIG = 'funkling-1'
JOINTS = {**RIGS[1], **{joint: (.285, RIGS[1][joint][1]) for joint in ('Arm', 'Unterarm', 'Hand')}}
COLOURS = {
    'Haut': (.75, .40, .27), 'Haar': (.55, .31, .075), 'Auge': (.085, .053, .026),
    'Weste': (.044, .095, .10), 'Leinen': (.70, .59, .44), 'Hose': (.38, .20, .053),
    'Schuerze': (.24, .088, .037), 'Guertel': (.16, .063, .029), 'Stiefel': (.13, .078, .045),
    'Kupfer': (.60, .265, .09),
}


def sculpt():
    torso = Blob('Haut', .005)
    torso.ellipsoid((0, 0, 1.15), (.184, .12, .155))
    torso.ellipsoid((0, 0, .977), (.173, .116, .15))
    torso.capsule((0, 0, 1.26), (0, 0, 1.41), .071)
    for side in (-1, 1):
        torso.capsule((side * .15, 0, 1.265), (side * .274, 0, 1.055), .059)
        torso.capsule((side * .274, 0, 1.055), (side * .285, 0, .932), .048)
    return [torso.mesh(), *head(), *workwear()], hands(RIG, material('Haut'), 1.55)


def surface(obj):
    name = obj.name.split('.')[0]
    return 'Haut' if name in ('Hand', 'Ohr') else name


SPEC = FigureSpec(name='Funkling 1', key=RIG, file=RIG, rig=RIG, joints=JOINTS, sculpt=sculpt,
                  projection_weight=projection_weight, triangles=9700,
                  variants=parts, separate_hands=True, refine_weights=bind_workwear, regions={'Haut': 0, 'Haar': 1, 'Weste': 2, 'Hose': 3},
                  painting_folder='funkling/uebermalt-1', colours=COLOURS, material=surface, thin=('Ohr',),
                  detailed=lambda c: c.z > 1.39 or (abs(c.x) > .23 and .68 < c.z < .94))
