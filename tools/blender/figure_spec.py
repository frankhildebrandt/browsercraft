from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path


@dataclass(frozen=True)
class FigureSpec:
    name: str
    key: str
    file: str
    rig: str | int
    sculpt: Callable
    colours: dict
    material: Callable
    detailed: Callable
    joints: dict[str, tuple[float, float]] | None = None
    thin: tuple = ()
    pins: tuple = ()
    triangles: int = 9000
    views: dict = field(default_factory=lambda: {
        'vorne': (0, -1, 0), 'links': (1, 0, 0), 'hinten': (0, 1, 0), 'rechts': (-1, 0, 0),
    })
    regions: dict[str, int] = field(default_factory=dict)
    fixed: Callable | None = None
    shape_keys: dict[str, Callable] = field(default_factory=dict)

    separate_hands: bool = False
    refine_weights: Callable | None = None
    variants: Callable | None = None
    projection_weight: Callable | None = None
    painting_folder: str | None = None
    material_guides: bool = False
    unique_uvs: bool = False
    mounted_parts: Callable = tuple
    mask_compression: int | None = None
    thin_ratio: float = .15
    bake_apart: tuple[str, ...] = ()
    wrapped_cloth: tuple[str, ...] = ()

    @property
    def paintings(self):
        """Locate this presentation's checked-in paintovers."""
        return Path(__file__).parent / 'textures' / (self.painting_folder or f'{self.key}/uebermalt')
