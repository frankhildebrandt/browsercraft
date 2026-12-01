"""The human route courier, fitted to the shared male head and hand molds."""
from figure_spec import FigureSpec
from wegmensch_binding import bind_workwear
from wegmensch_body import arms, neck
from wegmensch_garments import garments
from wegmensch_guide_head import mounted_head

COLOURS = {'haut': (.48, .25, .143), 'leinen': (.28, .072, .040), 'wolle': (.093, .105, .119),
           'leder': (.110, .057, .028), 'sohle': (.045, .029, .019), 'gamasche': (.31, .245, .145),
           'knochen': (.57, .44, .27), 'messing': (.24, .148, .060),
           'kopf': (.48, .25, .143), 'haar': (.11, .049, .030), 'hals': (.12, .042, .022)}
SURFACES = {'Hand': 'haut', 'Hals': 'hals', 'Leinen': 'leinen', 'Schoss': 'leinen', 'Wolle': 'wolle',
            'Tasche': 'leder', 'Taschendeckel': 'leder', 'Guertel': 'leder', 'Schuh': 'leder', 'Sohle': 'sohle',
            'Gamasche': 'gamasche', 'Knebel': 'knochen', 'Schliesse': 'messing',
            'Kopf': 'kopf', 'Haar_2': 'haar', 'Bart_4': 'haar'}


def sculpt():
    return [neck(), *garments()], arms()


def fixed(name, p):
    """Leave the flax double border on sleeves and lower hem in its painted colour."""
    x, z = abs(p[..., 0]), p[..., 2]
    return (name == 'leinen') & (((x > .25) & (z < 1.116)) | (z < .757))


SPEC = FigureSpec(
    name='Wegmensch 0', key='wegmensch-0', file='wegmensch-0', rig=0, sculpt=sculpt, colours=COLOURS,
    material=lambda obj: SURFACES[obj.name.split('.')[0]], detailed=lambda c: c.z < .95 and abs(c.x) > .265,
    regions={'haut': 0, 'leinen': 2, 'wolle': 3, 'hals': 0}, fixed=fixed, separate_hands=True, refine_weights=bind_workwear,
    triangles=5290, material_guides=True, unique_uvs=True, mounted_parts=mounted_head,
    painting_folder='wegmensch/uebermalt-0', mask_compression=100,
)
