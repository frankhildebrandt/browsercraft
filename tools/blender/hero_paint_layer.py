"""The painted layer of the heroic figures, computed per texel from baked maps with numpy.

Every function takes texel arrays: `position` and `normal` (H×W×3, object space, from the high sculpt),
occlusion and cavity (H×W). Textures are greyscale arrays with values around .55, from
tools/blender/textures/gemalt/. Light is painted softly: occlusion, creases, a gentle top light and
cool shadows against warm lights. The game adds its own, real light on top.
"""

import numpy as np

# Painted texture grey that leaves the light unchanged.
NEUTRAL = .55


def soft_light(occlusion, cavity):
    """Painted light from occlusion and cavities: creases dark, ridges light. Shared by head and body."""
    return (.35 + .7 * occlusion) * (.55 + .9 * cavity)


def top_light(normal, position, height=1.7):
    """Upward faces and the upper body a little lighter, like light falling from above."""
    up = .9 + .14 * normal[..., 2]
    fall = .82 + .22 * np.clip(position[..., 2] / height, 0, 1)
    return up * fall


def painterly(value):
    """Cool, slightly violet shadows and warm lights, as in hand-painted game textures; H×W×3."""
    t = np.clip((value - .4) / .7, 0, 1)[..., None]
    shadow, light = np.array((.88, .9, 1.06)), np.array((1.04, 1.0, .92))
    return value[..., None] * (shadow + (light - shadow) * t)


def bilinear(texture, u, v):
    """Sample a texture (H×W or H×W×C) with wrapping at texture coordinates in tiles; v runs downward."""
    height, width = texture.shape[:2]
    x, y = (u % 1) * width - .5, (v % 1) * height - .5
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - x0, y - y0
    if texture.ndim == 3:
        fx, fy = fx[..., None], fy[..., None]
    pick = lambda yy, xx: texture[yy % height, xx % width]
    top = pick(y0, x0) * (1 - fx) + pick(y0, x0 + 1) * fx
    bottom = pick(y0 + 1, x0) * (1 - fx) + pick(y0 + 1, x0 + 1) * fx
    return top * (1 - fy) + bottom * fy


def triplanar(texture, position, normal, tile):
    """A tiling texture projected along the three axes and blended by the surface direction; `tile` in metres."""
    weights = np.abs(normal) ** 4
    weights /= np.maximum(weights.sum(axis=-1, keepdims=True), 1e-6)
    x, y, z = (position[..., k] / tile for k in range(3))
    # Each projection keeps +Z as "up" in the texture where it can, so fur and folds hang downward.
    along_x = bilinear(texture, y, -z)
    along_y = bilinear(texture, x, -z)
    along_z = bilinear(texture, x, y)
    return weights[..., 0] * along_x + weights[..., 1] * along_y + weights[..., 2] * along_z


def around(position, axis):
    """Angle around a vertical axis (x, y) and the distance to it, per texel."""
    dx, dy = position[..., 0] - axis[0], position[..., 1] - axis[1]
    return np.arctan2(dy, dx), np.hypot(dx, dy)


def strip(sheet, rows, angle, radius, v, height):
    """Sample one horizontal strip of a trim sheet wrapped around a vertical axis.

    `v` runs from 0 (top of the strip) to 1 (bottom); `height` is the strip's height on the model in metres,
    which also sets how often the strip repeats around the axis. Returns grey and coverage (0 outside).
    """
    first, last = rows
    span = (last - first + 1) / sheet.shape[0]
    aspect = sheet.shape[1] / (last - first + 1)
    u = angle * radius / (height * aspect)
    inside = (v >= 0) & (v <= 1)
    sample = bilinear(sheet, u, first / sheet.shape[0] + np.clip(v, 0, 1) * span * .999)
    return sample[..., 0], sample[..., 1] * inside


def decal(image, position, centre, half):
    """A front-facing decal (grey, alpha) placed on the x-z plane around `centre` with half sizes `half`."""
    u = (position[..., 0] - centre[0]) / (2 * half[0]) + .5
    v = (centre[1] - position[..., 2]) / (2 * half[1]) + .5
    inside = (u >= 0) & (u <= 1) & (v >= 0) & (v <= 1) & (position[..., 1] < 0)
    sample = bilinear(image, np.clip(u, 0, .999), np.clip(v, 0, .999))
    return sample[..., 0], sample[..., 1] * inside


def over(base, grey, coverage):
    """Lay a painted grey over a base grey."""
    return base + (grey - base) * coverage
