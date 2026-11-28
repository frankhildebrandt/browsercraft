"""Check each final RGB painting against its guide's alpha silhouette."""
import json
from pathlib import Path

import numpy as np

from figure_paint import image


def main(spec):
    guides = Path.cwd() / '.blender' / spec.key / 'vorlagen'
    paintings = Path(__file__).parent / 'textures' / spec.key / 'uebermalt'
    for view in json.loads((guides / 'ansichten.json').read_text())['views']:
        expected = image(guides / f'{view}.png')[..., 3] > 0
        rgb = image(paintings / f'{view}.png')[..., :3]
        actual = np.any(np.rint(rgb * 255) != 154, axis=2)
        if actual.shape != expected.shape:
            raise ValueError(f'{view}: Bildgröße stimmt nicht mit Vorlage überein')
        union = np.count_nonzero(actual | expected)
        score = np.count_nonzero(actual & expected) / union if union else 0
        print(f'{view}: IoU {score:.4%}')
        if score < .99:
            raise ValueError(f'{view}: Silhouetten-IoU unter 99 %')
