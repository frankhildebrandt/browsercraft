"""The ferry worker's fitted waistcoat, slotted apron and bare forearms under rolled linen."""
from functools import partial

import numpy as np

from figure_spec import FigureSpec
from wegmensch_1_skin import bind_ferry_worker
from wegmensch_body import arms, neck
from wegmensch_1_clothes import apron, layers
from wegmensch_1_parts import spool_belt, work_trousers
from wegmensch_guide_head import mounted_head

HAND_SCALE = 1.12
FOREARM = [(.951, .048, .044, 0), (.965, .050, .047, -.002), (.985, .054, .052, -.002),
           (1.004, .056, .054, .001), (1.026, .057, .055, .004), (1.050, .054, .053, .005),
           (1.074, .049, .049, .004)]
COLOURS = {'haut': (.48, .25, .143), 'wams': (.33, .183, .041), 'wolle': (.050, .078, .080),
           'leder': (.103, .052, .026), 'sohle': (.041, .026, .017), 'gamasche': (.155, .174, .121),
           'leinen': (.48, .390, .266), 'messing': (.24, .148, .060), 'kopf': (.48, .25, .143),
           'haar': (.11, .049, .030), 'hals': (.12, .042, .022), 'schuerze': (.252, .074, .038),
           'holz': (.248, .143, .063), 'seil': (.333, .241, .123)}
SURFACES = {'Hand': 'haut', 'Hals': 'hals', 'Leinen': 'leinen', 'Umschlag': 'leinen', 'Wams': 'wams',
            'Sitz': 'wolle', 'Wolle': 'wolle', 'Guertel': 'leder', 'Schuh': 'leder', 'Sohle': 'sohle',
            'Gamasche': 'gamasche', 'Schliesse': 'messing', 'Schlaufe': 'leder', 'Seil': 'seil', 'Spule': 'holz',
            'Schuerze': 'schuerze', 'Knopf': 'holz', 'Kopf': 'kopf', 'Haar_6': 'haar'}


def sculpt():
    throat = neck()
    for vertex in throat.data.vertices:
        vertex.co.x *= .90
        vertex.co.y *= .92
    body = [throat, *layers(), *apron(), *spool_belt(), *work_trousers()]
    for obj in body:
        for face in obj.data.polygons:
            face.use_smooth = True
    return body, arms(1, HAND_SCALE, FOREARM)


def fixed(name, p):
    """Keep the woven V-neck and lower waistcoat trim when the editor changes the wool colour."""
    x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]
    front = np.clip((-y - .015) / .046, 0, 1)
    neckline = 1.345 - .175 * front + 1.94 * x * front
    lower = .998 + .022 * np.exp(-(x / .042) ** 2) * (y < -.04)
    return (name == 'wams') & (((y < -.012) & (x < .078) & (np.abs(z - neckline) < .021))
                               | (np.abs(z - lower) < .016))


SPEC = FigureSpec(
    name='Wegmensch 1', key='wegmensch-1', file='wegmensch-1', rig=1, sculpt=sculpt, colours=COLOURS,
    material=lambda obj: SURFACES[obj.name.split('.')[0]], detailed=lambda c: c.z < .95 and abs(c.x) > .212,
    thin=('Schuerze',), thin_ratio=1, bake_apart=('Schuerze',), wrapped_cloth=('schuerze',),
    regions={'haut': 0, 'wams': 2, 'wolle': 3, 'hals': 0}, fixed=fixed, separate_hands=True,
    refine_weights=partial(bind_ferry_worker, hand_scale=HAND_SCALE), triangles=4900, material_guides=True,
    unique_uvs=True, mounted_parts=partial(mounted_head, 1, ('Kopf', 'Haar_6'), colour_regions=True),
    painting_folder='wegmensch/uebermalt-1', mask_compression=100,
)
