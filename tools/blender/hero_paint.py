"""Paint the stylized face layer of the Wegmensch heads in a front projection.

The layer covers u = x / head width in [-.5, .5] and v = height on the head in [0, 1]. It provides the
stroke color with its coverage as alpha, plus masks for strokes that take the hair color (brows), strokes
that keep their own color (eyes) and the stubble, which the game shows only with a beard.
"""

import numpy as np


def smooth(edge0, edge1, x):
    t = np.clip((x - edge0) / (edge1 - edge0), 0, 1)
    return t * t * (3 - 2 * t)


class Canvas:
    def __init__(self, size):
        self.size = size
        v, u = np.mgrid[0:size, 0:size].astype(np.float32)
        self.u = (u + .5) / size - .5
        self.v = 1 - (v + .5) / size
        self.premultiplied = np.zeros((size, size, 3), np.float32)
        self.alpha = np.zeros((size, size), np.float32)
        self.hair = np.zeros((size, size), np.float32)
        self.keep = np.zeros((size, size), np.float32)
        self.stubble = np.zeros((size, size), np.float32)

    @property
    def rgb(self):
        """Stroke color without the coverage, so it can be mixed over the skin by `alpha`."""
        return self.premultiplied / np.maximum(self.alpha, 1e-4)[..., None]

    def paint(self, coverage, color, hair=False, keep=False):
        """Lay one stroke over the layer with soft coverage, like a brush on a separate layer."""
        coverage = np.clip(coverage, 0, 1)
        self.premultiplied = self.premultiplied * (1 - coverage[..., None]) + np.array(color, np.float32) * coverage[..., None]
        self.alpha = self.alpha + coverage * (1 - self.alpha)
        if hair:
            self.hair = np.maximum(self.hair, coverage)
        if keep:
            self.keep = np.maximum(self.keep, coverage)

    def ellipse(self, cu, cv, ru, rv, soft=.35, angle=0.0):
        du, dv = self.u - cu, self.v - cv
        c, s = np.cos(angle), np.sin(angle)
        x, y = (du * c + dv * s) / ru, (-du * s + dv * c) / rv
        d = np.sqrt(x * x + y * y)
        return 1 - smooth(1 - soft, 1, d)

    def stroke(self, points, widths, soft=.5):
        """A tapered brush stroke through points, thickness interpolated along its length."""
        best = np.full(self.u.shape, 1e9, np.float32)
        width = np.zeros(self.u.shape, np.float32)
        for (a, b), (wa, wb) in zip(zip(points, points[1:]), zip(widths, widths[1:])):
            au, av = a
            bu, bv = b
            du, dv = bu - au, bv - av
            t = np.clip(((self.u - au) * du + (self.v - av) * dv) / (du * du + dv * dv), 0, 1)
            d = np.hypot(self.u - (au + du * t), self.v - (av + dv * t))
            w = wa + (wb - wa) * t
            closer = d / np.maximum(w, 1e-5) < best / np.maximum(width, 1e-5)
            best = np.where(closer, d, best)
            width = np.where(closer, w, width)
        return 1 - smooth(1 - soft, 1, best / np.maximum(width, 1e-5))


def almond(canvas, cu, cv, width, height, tilt):
    """Eye opening: a lens shape with a lifted outer corner."""
    du = (canvas.u - cu) * np.sign(cu)
    t = du / width
    top = height * (1 - t * t) * (1.05 + .25 * t) + tilt * t * width
    bottom = -height * .72 * (1 - t * t) + tilt * t * width
    dv = canvas.v - cv
    inside = (np.abs(t) < 1) & (dv < top) & (dv > bottom)
    edge = np.minimum(np.minimum(top - dv, dv - bottom) / (height * .25), (1 - np.abs(t)) / .08)
    return np.where(inside, smooth(0, 1, edge), 0)


def face_paint(presentation, iris=(.3, .2, .12), size=1024):
    man = presentation == 0
    c = Canvas(size)
    # Soft modelling paint first: warm cheeks, cool sockets, darker sides of the nose and the jaw.
    for side in (1, -1):
        c.paint(c.ellipse(side * .27, .41, .12, .08, 1) * .45, (.86, .4, .33))
        c.paint(c.ellipse(side * .21, .57, .12, .06, 1) * (.35 if man else .4), (.5, .32, .3) if man else (.55, .32, .36))
        c.paint(c.ellipse(side * .07, .45, .03, .1, 1) * .3, (.5, .3, .24))
        c.paint(c.stroke([(side * .09, .37), (side * .16, .29), (side * .15, .21)], [.01, .016, .006], 1) * .45, (.45, .26, .22))
        c.paint(c.ellipse(side * .42, .45, .08, .2, 1) * .25, (.6, .38, .3))
    if man:
        # Stubble over jaw, chin and upper lip; the game tints it with the hair color when a beard is chosen.
        jaw = smooth(.36, .2, c.v) * smooth(.46, .3, np.abs(c.u)) + c.ellipse(0, .28, .14, .04, 1) * .8
        c.stubble = np.clip(jaw, 0, 1) * (1 - c.ellipse(0, .23, .1, .04, .6))
    c.paint(c.ellipse(0, .4, .03, .022, 1) * .35, (1, .82, .72))
    # Lips: a darker upper lip, a fuller lower lip with a highlight, and the mouth line.
    lip = (.58, .3, .26) if man else (.74, .22, .28)
    # A shadow under the nose, the cupid's bow of the upper lip and a fuller lower lip.
    c.paint(c.ellipse(0, .29, .07, .025, 1) * .35, (.5, .3, .25))
    bow = c.stroke([(-.11, .24), (-.04, .258), (0, .252), (.04, .258), (.11, .24)], [.012, .02, .016, .02, .012], .6)
    c.paint(bow * (.8 if man else 1), lip)
    c.paint(c.ellipse(0, .212, .1 if man else .1, .03, .6) * (.75 if man else 1), tuple(x * 1.15 for x in lip))
    c.paint(c.ellipse(0, .175, .07, .02, 1) * .3, (.5, .3, .25))
    c.paint(c.ellipse(0, .212, .04, .008, 1) * .3, (1, .85, .8))
    c.paint(c.stroke([(-.11, .238), (-.04, .231), (0, .233), (.04, .231), (.11, .238)], [.003, .008, .008, .008, .003], .7),
            (.3, .12, .11))
    for side in (1, -1):
        eye_u, eye_v = side * .215, .552
        width, height = (.1, .036) if man else (.106, .045)
        opening = almond(c, eye_u, eye_v, width, height, .09 if man else .16)
        # Lid crease and shadow above the eye.
        c.paint(c.stroke([(eye_u - side * .07, eye_v + .03), (eye_u, eye_v + .052), (eye_u + side * .08, eye_v + .034)],
                         [.006, .01, .004], 1) * .5, (.35, .2, .2))
        c.paint(opening, (.93, .9, .86), keep=True)
        iris_disc = c.ellipse(eye_u + side * .004, eye_v - .002, .038, .04, .2) * opening
        c.paint(iris_disc, iris, keep=True)
        c.paint(c.ellipse(eye_u + side * .004, eye_v + .006, .022, .016, 1) * iris_disc * .5, tuple(x * .55 for x in iris), keep=True)
        c.paint(c.ellipse(eye_u + side * .004, eye_v - .002, .012, .013, .3) * opening, (.05, .04, .04), keep=True)
        c.paint(c.ellipse(eye_u - side * .006, eye_v + .008, .006, .006, .3) * opening, (1, 1, 1), keep=True)
        # A strong upper lid line with a short outer flick, and a soft lower lid.
        top = [(eye_u - side * width * 1.02, eye_v + .002), (eye_u - side * width * .4, eye_v + height * 1.05),
               (eye_u + side * width * .45, eye_v + height * 1.08), (eye_u + side * width * 1.12, eye_v + height * .5),
               (eye_u + side * width * 1.32, eye_v + height * .8)]
        c.paint(c.stroke(top, [.006, .013, .014, .01, .004] if man else [.007, .015, .017, .013, .006], .6), (.09, .05, .05), keep=True)
        c.paint(c.stroke([(eye_u - side * width * .8, eye_v - height * .55), (eye_u + side * width * .3, eye_v - height * .8),
                          (eye_u + side * width, eye_v - height * .1)], [.002, .004, .002], 1) * .55, (.4, .22, .2))
        # Brows in the hair color: heavy and level on the man, a cleaner arch on the woman.
        brow = ([(side * .1, .64), (side * .19, .668), (side * .3, .66), (side * .35, .635)] if man else
                [(side * .1, .64), (side * .19, .685), (side * .29, .683), (side * .34, .652)])
        c.paint(c.stroke(brow, [.05, .046, .032, .01] if man else [.03, .028, .02, .007], .45), (.2, .13, .1), hair=True)
    return c
