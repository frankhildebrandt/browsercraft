"""Extend painted cloth around a garment where a resting hand covers the camera view."""
import numpy as np


def fill_wrapped_cloth(paint, coverage, position, cloth):
    """Continue the neighbouring visible brushwork at the same height around each occluded panel."""
    xyz = position[cloth]
    if not len(xyz):
        return
    rgb, seen = paint[cloth], coverage[cloth]
    rows = np.rint((xyz[:, 2] - xyz[:, 2].min()) * 600).astype(int)
    sectors = 360
    angle = np.mod(np.arctan2(xyz[:, 1], xyz[:, 0]) / (2 * np.pi), 1) * sectors
    cell = sectors * rows + np.floor(angle).astype(int)
    size = sectors * (rows.max() + 1)
    weight = np.where(seen > .25, seen, 0)
    counts = np.bincount(cell, weights=weight, minlength=size)
    samples = np.stack([np.bincount(cell, weights=weight * rgb[:, k], minlength=size)
                        / np.maximum(counts, 1e-8) for k in range(3)], axis=-1).reshape(-1, sectors, 3)
    known = counts.reshape(-1, sectors) > 0
    for row in np.unique(rows[seen < .25]):
        available = np.flatnonzero(known[row])
        target = (rows == row) & (seen < .25)
        if len(available) < 2:
            continue
        x = angle[target]
        neighbours = np.searchsorted(available, x)
        left = available[(neighbours - 1) % len(available)]
        right = available[neighbours % len(available)]
        dl, dr = (x - left) % sectors, (right - x) % sectors
        mix = dl / np.maximum(dl + dr, 1e-8)
        for channel in range(3):
            values = samples[row, available, channel]
            start = np.interp(left - dl, available, values, period=sectors)
            end = np.interp(right + dr, available, values, period=sectors)
            fill = (1 - mix) * start + mix * end
            rgb[target, channel] = fill + (rgb[target, channel] - fill) * seen[target] / .25
    paint[cloth] = rgb
