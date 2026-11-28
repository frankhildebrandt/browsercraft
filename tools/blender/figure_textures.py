"""Package painted figures for the browser; cwebp comes from libwebp."""
from subprocess import run

import numpy as np
from sculpt_bake import write


def pack(array, destination, study, size, quality):
    source = study / (destination.stem + '.png')
    write(array, source)
    run(['cwebp', '-quiet', '-resize', str(size), str(size), '-q', str(quality),
         str(source), '-o', str(destination)], check=True)


def regions(maps, spec):
    """Encode editor zones; unassigned materials and painted accents retain their own colors."""
    codes = np.rint(maps['zonen'][..., 0] * 16).astype(int)
    weights = np.zeros((*codes.shape, 4), np.float32)
    for material, channel in spec.regions.items():
        mask = codes == list(spec.colours).index(material)
        if spec.fixed is not None:
            mask = mask * (1.0 - spec.fixed(material, maps['position']))
        weights[..., channel] += mask
    weights[..., 3] = 1 - weights[..., 3]
    return weights
