"""The aurochs field surveyor in the shared figure workshop."""
from functools import partial

import numpy as np

from auerochse_1_body import RIG, coat, horns, physique
from auerochse_1_garments import garments
from auerochse_binding import bind_aurochs
from auerochse_body import eyes, hooves
from auerochse_parts import MATERIALS, THIN, base_name, player_hands
from auerochse_spec import COLOURS, detailed
from figure_spec import FigureSpec

SURFACES = {**MATERIALS, 'Weste': 'weste', 'Besatz': 'weste', 'Joch': 'joch'}
PALETTE = {**COLOURS, 'rock': (.055, .066, .112), 'weste': (.34, .215, .065), 'joch': (.14, .055, .069)}


def sculpt():
    body = physique()
    parts = [body, *coat(body), *horns(), *eyes(), *(hooves(side) for side in (-1, 1)), *garments(body)]
    return parts, player_hands(RIG, 1.65)


def fixed(material, position):
    """Protect the surveyor's muzzle, ochre border above the slit hem, and shoulder yoke."""
    if material == 'fell':
        return np.clip((-.245 - position[..., 1]) / .06, 0, 1) * (position[..., 2] > 1.3)
    return (material == 'rock') & (position[..., 2] < .553)


SPEC = FigureSpec(
    name='Auerochse 1', key=RIG, file=RIG, rig=RIG, sculpt=sculpt, colours=PALETTE,
    material=lambda obj: SURFACES[base_name(obj)], detailed=detailed, thin=THIN, separate_hands=True,
    refine_weights=partial(bind_aurochs, skirt_bottom=.47),
    regions={'fell': 0, 'maehne': 1, 'weste': 2, 'rock': 3}, fixed=fixed,
    painting_folder='auerochse/uebermalt-1', material_guides=True, unique_uvs=True,
)
