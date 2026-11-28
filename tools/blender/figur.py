"""Run a figure workshop step inside Blender."""
import argparse
from importlib import import_module
from pathlib import Path
import sys

folder = Path(__file__).resolve().parent
sys.path.insert(0, str(folder))
parser = argparse.ArgumentParser()
parser.add_argument('step', choices=['study', 'export', 'paint', 'check', 'guides'])
parser.add_argument('figure', choices=[p.stem[:-5] for p in folder.glob('*_spec.py') if p.stem != 'figure_spec'])
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
spec = import_module(f'{args.figure}_spec').SPEC
if spec.joints is not None:
    from hero_body import RIGS
    RIGS[spec.rig] = spec.joints

if args.step == 'guides':
    import bpy
    from figure_export import smooth_copy
    from figure_guides import render_guides
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts, hands = spec.sculpt()
    high = [*parts, *(smooth_copy(hand) for hand in hands)]
    for hand in hands:
        hand.hide_render = True
    render_guides(high, Path.cwd() / '.blender' / spec.key / 'vorlagen', spec)
else:
    import_module(f'figure_{args.step}').main(spec)
