"""Clothing silhouettes of the aurochs-folk man: a knee-length wrap skirt with a wavy hem, a broad girdle with
three bone toggles, a sash across the chest from the left shoulder and cloth wraps around the forearms.

Only shapes live here; weave, borders and ties are painted. Blender coordinates (+Z up, -Y forward).
"""

from auerochse_body import ARM_X
from hero_garments import lathe, material
from hero_parts import shell
from sculpt_forms import Blob, fuse

SASH_FROM, SASH_TO = (.24, 1.37), (-.22, .99)


def skirt():
    rings = [(.99, .215, .165, 0), (.88, .265, .19, -.004), (.72, .3, .21, -.01), (.55, .31, .22, -.012)]
    cloth = lathe('Rock', rings, .018, 6)
    cloth.data.materials.append(material('Rock'))
    return cloth


def girdle():
    """Keep the fitted girdle inside the open space between the forearm wraps."""
    leather = material('Leder')
    belt = lathe('Guertel', [(1.029, .233, .19, -.006), (1.019, .236, .198, -.006),
                             (.949, .24, .198, -.006), (.938, .24, .19, -.006)])
    belt.data.materials.append(leather)
    blob = Blob('Knebel', .003)
    for x in (-.075, 0, .075):
        blob.capsule((x - .022, -.205, .985), (x + .022, -.205, .985), .014)
    toggles = blob.mesh()
    toggles.data.materials.append(material('Knochen'))
    return [belt, toggles]


def _off_sash(c):
    """Distance of a point from the sash's centre line in the x-z plane."""
    (x0, z0), (x1, z1) = SASH_FROM, SASH_TO
    dx, dz = x1 - x0, z1 - z0
    return abs((c.x - x0) * dz - (c.z - z0) * dx) / (dx * dx + dz * dz) ** .5


def sash(body):
    """Tuck the lower end behind the girdle and carry the top over the shoulder."""
    def on_torso(c):
        half_width = .212 + .078 * max(0, min(1, (c.z - 1) / .14))
        return abs(c.x) < half_width and .95 < c.z < 1.42

    band = shell(body, 'Schaerpe', material('Schaerpe'), lambda c: on_torso(c) and _off_sash(c) < .055,
                 lambda co: .016, .01)
    return fuse([band], 'Schaerpe', voxel=.003, smooth=6)


def wraps(body):
    """Forearm wraps from the wrist halfway to the elbow, slightly thicker at both ends."""
    on_forearm = lambda c: abs(c.x) > ARM_X - .1 and .935 < c.z < 1.06
    cloth = shell(body, 'Wickel', material('Wickel'), on_forearm,
                  lambda co: .008 + .004 * (abs(co.z - .997) > .045), .006)
    return fuse([cloth], 'Wickel', voxel=.003, smooth=4)


def garments(body):
    return [skirt(), *girdle(), sash(body), wraps(body)]
