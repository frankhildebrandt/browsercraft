"""Paint the heroic Wegmensch man's body texture from its baked maps (numpy only).

Inputs per texel: object-space position and normal, occlusion, cavity and the colour zones of the high
sculpt (R skin, G trousers, B tunic; no weight = leather). The garments' shapes come from
hero_garments.py; the trims here follow the same heights.
Outputs: `shade` (painted light times the fixed colours, at half value) and `regions` (R skin, G hair,
B tunic, A 1 − trousers), the layout hero-figure.ts expects.
"""

from dataclasses import dataclass

import numpy as np

from hero_body import RIGS
from hero_paint_layer import NEUTRAL, around, decal, over, painterly, soft_light, strip, top_light, triplanar

ARM_X = RIGS[0]['Arm'][0]
LEG_X = RIGS[0]['Bein'][0]
# Fixed colours in linear light.
LEATHER = (.09, .042, .02)
SOLE = (.03, .018, .012)
FUR = (.32, .22, .13)
METAL = (.5, .42, .28)
# Trim sheet rows (tools/blender/textures/gemalt/borten.json).
HEM_SEAM, BORDER, STRAP, ROLLED, FUR_EDGE, RIVETED = (0, 127), (384, 511), (512, 639), (640, 767), (768, 895), (896, 1023)


@dataclass
class Textures:
    linen: np.ndarray
    wool: np.ndarray
    leather: np.ndarray
    fur: np.ndarray
    trims: np.ndarray
    buckle: np.ndarray
    lacing: np.ndarray


def _side_axis(position, x):
    return (np.sign(position[..., 0]) * x, 0.0)


def tunic_trims(grey, position, tunic, t):
    """Folk border above the wavy skirt hem, seams at the sleeve cuffs, a rolled collar and the chest lacing."""
    z = position[..., 2]
    angle, radius = around(position, (0, .014))
    hem = .68 + .012 * np.sin(7 * angle)
    paint, cover = strip(t.trims, BORDER, angle, radius, 1 - (z - hem) / .05, .05)
    grey = over(grey, paint, cover * tunic * (z < .82))
    arm = np.abs(position[..., 0]) > ARM_X - .08
    angle, radius = around(position, _side_axis(position, ARM_X))
    paint, cover = strip(t.trims, HEM_SEAM, angle, radius, 1 - (z - 1.095) / .035, .035)
    grey = over(grey, paint, cover * tunic * arm * (z < 1.2))
    angle, radius = around(position, (0, .01))
    paint, cover = strip(t.trims, ROLLED, angle, radius, (1.34 - z) / .045, .045)
    grey = over(grey, paint, cover * tunic * (np.abs(position[..., 0]) < .13))
    paint, cover = decal(t.lacing, position, (0, 1.245), (.065, .09))
    return over(grey, paint, cover * tunic)


def leather_trims(grey, position, normal, leather, t):
    """Belt strap and buckle, riveted bracers, fur cuffs on the boots. Returns grey and the fur and buckle masks."""
    x, z = np.abs(position[..., 0]), position[..., 2]
    belt = leather * (z > .915) * (z < 1.0) * (x < .27)
    angle, radius = around(position, (0, 0))
    paint, cover = strip(t.trims, STRAP, angle, radius, (.992 - z) / .07, .07)
    grey = over(grey, paint, cover * belt)
    paint, buckle = decal(t.buckle, position, (0, .955), (.042, .042))
    buckle = buckle * belt
    grey = over(grey, paint, buckle)
    bracer = leather * (x > ARM_X - .1) * (z > .94) * (z < 1.06)
    angle, radius = around(position, _side_axis(position, ARM_X))
    paint, cover = strip(t.trims, RIVETED, angle, radius, (1.05 - z) / .1, .1)
    grey = over(grey, paint, cover * bracer)
    cuff = leather * (z > .37) * (z < .5)
    fur = triplanar(t.fur, position, normal, .14)
    angle, radius = around(position, _side_axis(position, LEG_X))
    edge, edge_cover = strip(t.trims, FUR_EDGE, angle, radius, (.42 - z) / .06, .06)
    grey = over(grey, over(fur, edge, edge_cover * (z < .42)), cuff)
    return grey, cuff, buckle


def body_grey(position, normal, zones, t):
    """The painted grey of every texel: fabric, leather and trims; skin stays neutral."""
    skin, trousers, tunic = zones[..., 0], zones[..., 1], zones[..., 2]
    leather = np.clip(1 - skin - trousers - tunic, 0, 1)
    grey = (skin * NEUTRAL + tunic * triplanar(t.linen, position, normal, .32)
            + trousers * triplanar(t.wool, position, normal, .3) + leather * triplanar(t.leather, position, normal, .26))
    grey = tunic_trims(grey, position, tunic, t)
    grey, fur, buckle = leather_trims(grey, position, normal, leather, t)
    return grey, leather, fur, buckle


def fixed_colour(position, leather, fur, buckle):
    """Own colours where no editor colour tints: leather, soles, fur and metal; 1 elsewhere."""
    colour = np.ones(position.shape[:2] + (3,))
    sole = (position[..., 2] < .036)[..., None]
    own = np.where(sole, SOLE, LEATHER)
    colour = colour + (own - colour) * leather[..., None]
    colour = colour + (np.array(FUR) - colour) * fur[..., None]
    return colour + (np.array(METAL) - colour) * buckle[..., None]


def bare_skin(zones, position):
    """Zones with skin only where it shows: forearms and hands below the sleeves, and the neck.

    Elsewhere the bake may hit the body beneath a garment; such skin belongs to the tunic.
    """
    x, z = np.abs(position[..., 0]), position[..., 2]
    shows = ((x > ARM_X - .1) & (z < 1.1)) | (z > 1.3)
    hidden = zones[..., 0] * ~shows
    cleaned = zones.copy()
    cleaned[..., 0] -= hidden
    cleaned[..., 2] += hidden
    return cleaned


def paint_body(maps, textures):
    """Return (shade, regions) as H×W×4 arrays in 0..1."""
    position, normal = maps['position'][..., :3], maps['richtung'][..., :3] * 2 - 1
    zones = bare_skin(maps['zonen'][..., :3], position)
    grey, leather, fur, buckle = body_grey(position, normal, zones, textures)
    value = soft_light(maps['ao'][..., 0], maps['kavitaet'][..., 0]) * top_light(normal, position)
    value = value * (grey / NEUTRAL) ** .9
    colour = painterly(value) * fixed_colour(position, leather, fur, buckle)
    shade = np.dstack([np.clip(colour / 2, 0, 1), np.ones(value.shape)])
    regions = np.dstack([zones[..., 0], np.zeros(value.shape), zones[..., 2], 1 - zones[..., 1]])
    return shade, np.clip(regions, 0, 1)
