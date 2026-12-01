"""The editor's hairstyles and beards as sculpted clump masses for the heroic Wegmensch head.

Styles follow the editor's order: 1 short, 2 side part, 3 crest, 4 ponytail, 5 shoulder length, 6 bun,
7 double braids, 8 top knot. Beards: 2 moustache with sideburns, 3 goatee, 4 full beard, 5 braided beard.
Stubble (beard 1) is painted, not sculpted. Coordinates are Blender's head space (+Z up, -Y forward).
"""

from math import cos, pi, sin

from mathutils import Vector

from hero_bust_hair import hair as swept_back, hairline, moustache, scalp, sideburns
from sculpt_clumps import lock
from sculpt_forms import ellipsoid, fuse


def _lerp(a, b, t):
    return a + (b - a) * t


def _fan(start, end, count):
    return [_lerp(start, end, i / (count - 1)) for i in range(count)]


def flow(surface, waypoints, width, thickness, grooves=2, swell=.22, hang=(), steps=16):
    """A clump through (theta, phi, lift) waypoints on the head, optionally continuing through free points."""
    controls, normals = [], []
    for theta, phi, lift in waypoints:
        point, normal = surface.around(theta, phi)
        controls.append(point + normal * lift)
        normals.append(normal)
    last = controls[-1]
    controls += [last + Vector(offset) for offset in hang]
    return lock(controls, normals[0], normals[-1], width, thickness, 'Haar', grooves, swell, steps)


def short_crop(surface):
    """Short hair radiating from the crown, a little longer and lifted over the forehead."""
    parts = []
    for theta in _fan(-pi, pi, 23)[:-1]:
        front = max(0.0, cos(theta))
        end = hairline(theta) + .03
        parts.append(flow(surface, [(theta, .12, .006), (theta, (end + .12) / 2, .013 + .01 * front), (theta, end, .004)],
                          .03, .02, 2, .3))
    return parts


def crest(surface):
    """Close-cropped sides and a row of spikes from the forehead over the crown."""
    parts = []
    for theta in _fan(-pi, pi, 15)[:-1]:
        if abs(sin(theta)) < .45:
            continue
        end = hairline(theta) + .02
        parts.append(flow(surface, [(theta, .5, .001), (theta, end, .001)], .03, .008, 2, .3))
    for k, s in enumerate(_fan(-.62, 1.3, 9)):
        theta, phi = (0, -s) if s < 0 else (pi, s)
        point, normal = surface.around(theta, abs(phi))
        lean = Vector((0, .025, -.004 * k))
        height = .055 - .012 * abs(s - .2)
        tip = point + normal * height + lean
        parts.append(lock([point - normal * .006, point + normal * height * .55 + lean * .4, tip],
                          normal, normal, .03, .022, 'Haar', 1, .15))
    return parts


def pulled_back(surface, tie, lift=.004):
    """Hair combed from the hairline to a tie point, lying close to the head."""
    parts = []
    for theta in _fan(-pi + .3, pi - .3, 17):
        if abs(theta) > 2.6:
            continue
        start = hairline(theta) + .03
        # Over the top of the head when the tie is behind, so no waypoints lie opposite each other.
        middle = (theta * .6, .3) if abs(tie[0] - theta) > 1.6 else (_lerp(theta, tie[0], .5), _lerp(start, tie[1], .5))
        parts.append(flow(surface, [(theta, start, .003), middle + (lift + .008,), tie + (lift,)], .032, .016, 2, .2))
    for theta in _fan(2.3, 4.0, 5):
        parts.append(flow(surface, [(theta, hairline(theta) + .03, .003), tie + (lift,)], .03, .014, 2, .2))
    return parts


def ponytail(surface):
    tie = (pi, 1.15)
    parts = pulled_back(surface, tie)
    point, normal = surface.around(*tie)
    parts.append(ellipsoid(point + normal * .01, (.018, .014, .016), 'Haarband'))
    for k, (dx, w) in enumerate(((0, .036), (-.01, .028), (.01, .028))):
        controls = [point + normal * .012, point + Vector((dx, .045, -.04)), point + Vector((dx * 1.5, .05, -.13)),
                    point + Vector((dx, .035, -.21 + .01 * k))]
        parts.append(lock(controls, normal, Vector((0, 1, 0)), w, w * .75, 'Haar', 2, .25, 18))
    return parts


def shoulder_length(surface):
    """Parted at one side, falling past the ears to the shoulders."""
    part = .35
    parts = []
    for theta in _fan(-pi + .2, pi - .2, 17):
        side = 1 if theta > part else -1
        front = cos(theta)
        if front > .6:
            # Bangs sweep away from the part toward the temples.
            parts.append(flow(surface, [(part, .1, .003), (theta + side * .3, .5, .014), (theta + side * .65, .85, .006)],
                              .034, .014, 2, .2))
            continue
        hang = ((0, .01 * (1 - front), -.06), (0, .02 * (1 - front), -.13))
        parts.append(flow(surface, [(part + side * .05, .1, .003), (theta, .8, .016), (theta, 1.45, .014)],
                          .036, .016, 3, .3, hang, 20))
    return parts


def bun(surface, polar=.7, comb=pulled_back):
    tie = (pi, polar)
    parts = comb(surface, tie)
    point, normal = surface.around(*tie)
    centre = point + normal * .03
    parts.append(ellipsoid(centre, (.034, .03, .03), 'Dutt'))
    for k in range(7):
        a = 2 * pi * k / 7
        around = Vector((cos(a), 0, sin(a))) * .034
        controls = [centre + around, centre + around.lerp(Vector((cos(a + 1.2), 0, sin(a + 1.2))) * .036, .5) - normal * .008,
                    centre + Vector((cos(a + 2.2), 0, sin(a + 2.2))) * .03 + normal * .004]
        parts.append(lock(controls, around, around, .022, .014, 'Haar', 2, .3))
    return parts


def braid(top, length, width, name='Zopf'):
    """A plait: overlapping lobes that alternate from side to side, narrowing to a tied end."""
    lobes = []
    count = 13
    for k in range(count):
        t = k / (count - 1)
        side = 1 if k % 2 else -1
        size = width * (1 - .4 * t)
        lobes.append(ellipsoid(top + Vector((side * width * .18, .003 * k, -length * t)), (size * .5, size * .42, size * .85),
                               name, ('Y', side * .6)))
    return lobes


def double_braids(surface):
    parts = []
    for side in (1, -1):
        tie = (side * 1.95, 1.75)
        for theta in _fan(side * .05, side * 2.9, 9):
            start = hairline(theta) + .02 if abs(theta) > .6 else .05
            parts.append(flow(surface, [(theta if abs(theta) > .6 else side * .04, start, .002),
                                        (_lerp(theta, tie[0], .5), _lerp(start, tie[1], .5), .008), tie + (.004,)],
                              .032, .013, 2, .2))
        point, normal = surface.around(*tie)
        parts += braid(point + normal * .01, .24, .045)
    return parts


def top_knot(surface):
    tie = (0, .05)
    parts = pulled_back(surface, tie)
    point, normal = surface.around(*tie)
    for k in range(5):
        a = 2 * pi * k / 5
        controls = [point + Vector((cos(a) * .028, sin(a) * .028, .008)),
                    point + Vector((cos(a + 1.3) * .024, sin(a + 1.3) * .024, .04)),
                    point + Vector((cos(a + 2.6) * .012, sin(a + 2.6) * .012, .07))]
        parts.append(lock(controls, Vector((cos(a), sin(a), 0)), Vector((cos(a + 2.6), sin(a + 2.6), 0)),
                          .024, .016, 'Haar', 2, .3))
    return parts


HAIRSTYLES = {1: short_crop, 2: swept_back, 3: crest, 4: ponytail, 5: shoulder_length, 6: bun,
              7: double_braids, 8: top_knot}


def goatee(surface):
    """A pointed tuft from under the lower lip to below the chin."""
    parts = []
    for x in _fan(-.016, .016, 5):
        controls, normals = [], []
        for z, lift in ((.046, .002), (.025, .008), (.005, .009)):
            point, normal = surface.front(x, z)
            controls.append(point + normal * lift)
            normals.append(normal)
        controls.append(controls[-1] + Vector((-x * .3, -.004, -.026)))
        parts.append(lock(controls, normals[0], normals[-1], .016, .01, 'Bart', 2, .25))
    return parts


def full_beard(surface):
    """Sideburns flowing into a short beard along the jaw and over the chin, leaving the lips free."""
    parts = []
    for side in (1, -1):
        for theta in _fan(side * 1.5, side * .05, 9):
            t = 1 - abs(theta) / 1.5
            root, normal = surface.around(theta, _lerp(1.55, 2.4, t))
            chin, chin_normal = surface.around(theta * .85, _lerp(1.95, 2.6, t))
            tip = chin + chin_normal * .004 + Vector((0, -.004 * t, -.02 - .016 * t))
            controls = [root - normal * .003, (root + chin) / 2 + (normal + chin_normal).normalized() * .01,
                        chin + chin_normal * .009, tip]
            parts.append(lock(controls, normal, chin_normal, .024, .014, 'Bart', 2, .25, 18))
    return parts


def braided_beard(surface):
    parts = full_beard(surface)
    for side in (1, -1):
        point, normal = surface.front(side * .014, .0)
        parts += braid(point + normal * .012 + Vector((0, 0, -.02)), .1, .028, 'Bartzopf')
    return parts


BEARDS = {2: lambda s: [*moustache(s), *sideburns(s)], 3: lambda s: [*moustache(s), *goatee(s)],
          4: lambda s: [*moustache(s), *sideburns(s), *full_beard(s)],
          5: lambda s: [*moustache(s), *sideburns(s), *braided_beard(s)]}


def hairstyle(head, surface, style, cap=scalp, form=None):
    """One fused hairstyle mass over its scalp shell."""
    return fuse([cap(head, surface), *(form or HAIRSTYLES[style])(surface)], f'Haar_{style}', voxel=.0009, smooth=1)


def beard(surface, kind):
    return fuse(BEARDS[kind](surface), f'Bart_{kind}', voxel=.0008, smooth=1)
