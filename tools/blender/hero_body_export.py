"""Rebuild the fully painted body of the Wegmensch man with the shared figure workshop.

npm run blender -- tools/blender/hero_body_export.py
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).parent))
from figure_check import main as check
from figure_export import main as export
from figure_paint import main as paint
from wegmensch_spec import SPEC


if __name__ == '__main__':
    export(SPEC)
    check(SPEC)
    paint(SPEC)
