"""Transfer the original ferrywoman portrait onto a tintable complexion and paint her eyes."""
from pathlib import Path

import numpy as np

from figure_paint import image
from hero_bust_bake import blush
from hero_paint_layer import bilinear
from wegmensch_ferry_head import bell, eye_opening, mouth_line, ramp


def concept_pigment(x, y, z):
    """Transfer the front portrait from the project's original 1536 × 1024 turnaround in #58.

    Project chin, mouth seam, nose, eyes and brows in head space onto the matching painted
    landmarks. Divide by the painted midtone so the editor remains in charge of skin colour.
    The sculpt provides the socket relief. The editor colours the brows and irises independently.
    """
    picture = image(Path(__file__).parent / 'textures/wegmensch/konzept-1/turnaround.png')
    px = 232.2 + 469 * x
    py = np.interp(z, [.003, .027, .048, .071, .108, .118, .158, .181, .215],
                  [150, 143, 133, 125.8, 113.1, 108.7, 94.1, 84.9, 68])
    sample = bilinear(picture[..., :3], (px + .5) / 1536, (py + .5) / 1024)
    detail = np.clip((sample / np.array((.755, .520, .381))) ** 1.4, .48, 1.38)
    cheek = ramp((.079 - np.abs(x)) / .018) * ramp((-y - .045) / .03)
    skin = cheek * ramp((z - .0005) / .020) * ramp((.214 - z) / .018)
    eyes = bell(np.abs(x) - .036, .020) ** 2
    skin *= 1 - eyes * np.maximum(bell(z - .158, .006), bell(z - .181, .006))
    return 1 + (detail - 1) * skin[:, None] * .86


def skin_tint(co):
    """Muted lip colour and a narrow mouth seam follow the sculpted upper and lower lip."""
    x, y, z = co.T
    seam = mouth_line(x)
    width = np.exp(-(x / .032) ** 4) * ramp((-y - .047) / .032)
    lip = width * np.exp(-((z - seam) / .0070) ** 4)
    fold = width * bell(z - seam, .0011)
    nostril = bell(np.abs(x) - .0115, .0035) * bell(z - .107, .0018) * (y < -.09)
    tint = blush(co) * (1 - lip[:, None] * np.array((.06, .34, .27)))
    return concept_pigment(x, y, z) * tint * (1 - .35 * fold[:, None]) * (1 - .64 * nostril[:, None])


def paint_face(position, shade, regions):
    """Paint the lids, exposed sclera, iris and pupil in continuous face coordinates."""
    x, y, z = (position[..., i] for i in range(3))
    paint_brows(x, y, z, shade, regions)
    u, upper, lower = eye_opening(x, z)
    front = ramp((-y - .045) / .028)
    span = ramp((1 - np.abs(u)) / .045) * front
    opening = ramp((upper - z) / .00065 + .5) * ramp((z - lower) / .00065 + .5) * span
    rim = (bell(z - upper - .0004, .00155) * .84 + bell(z - lower, .00095) * .32) * span
    shade[..., :3] *= (1 - rim[..., None])
    r = np.hypot((np.abs(x) - .0358), (z - .1586))
    iris = ramp((.00735 - r) / .00055 + .5)
    pupil = ramp((.00345 - r) / .00045 + .5)
    glint = bell(np.abs(x - .00125) - .036, .00086) * bell(z - .1604, .00082)
    iris_weight = iris * (1 - pupil) * (1 - glint)
    limbus = 1 - .67 * bell(r - .00710, .00061)
    sclera = np.array((.45, .405, .35))
    # Muted corners and a narrow upper-lid shadow hold the eyeball within the orbit.
    whites = (1 - .32 * np.abs(np.clip(u, -1, 1)) ** 2) * (1 - .42 * bell(z - upper, .0023))
    colour = (whites * (1 - iris))[..., None] * sclera + (iris * limbus * (1 - .97 * pupil))[..., None]
    colour += glint[..., None] * .7
    shade[..., :3] += (colour / 2 - shade[..., :3]) * opening[..., None]
    regions[..., :2] *= (1 - opening[..., None])
    regions[..., 2] += (iris_weight - regions[..., 2]) * opening


def paint_brows(x, y, z, shade, regions):
    """The hair swatch colours a low tapered brow whose arch follows the editor's rest landmarks."""
    u = (np.abs(x) - .0105) / .051
    t = np.clip(u, 0, 1)
    arch = .1753 + .0052 * np.sin(np.pi * t) + .0018 * t - .0045 * t ** 4
    width = (.0036 - .0025 * t) * ramp(t / .12) * ramp((1 - t) / .21)
    distance = np.abs(z - arch)
    pigment = ramp((width - distance) / .0011 + .5) * ramp((-y - .044) / .030)
    pigment *= ramp(t / .05) * ramp((1 - t) / .07)
    grain = .87 + .13 * np.sin(2400 * np.abs(x) - 1250 * (z - arch))
    pigment *= grain
    regions[..., 0] *= 1 - pigment
    regions[..., 1] += (1 - regions[..., 1]) * pigment
    shade[..., :3] += (.46 - shade[..., :3]) * pigment[..., None]
