import type { PrefabBuilder } from '../prefab-builder'

interface MasonryWall {
  halfSpan: number
  height: number
  stone: number
  plinth: number
  cornice: number
  weathering?: { stone: number; chance: number; sample: (x: number, y: number) => number }
}

/** Lay a wall along the local x axis with a plinth, cornice and optional weathered courses. */
export function masonryWall(p: PrefabBuilder, { halfSpan, height, stone, plinth, cornice, weathering }: MasonryWall) {
  p.box(-halfSpan, 0, 0, halfSpan, height - 1, 0, stone)
  p.box(-halfSpan, 0, 0, halfSpan, 0, 0, plinth)
  p.box(-halfSpan, height - 1, 0, halfSpan, height - 1, 0, cornice)
  if (!weathering) return
  for (let x = -halfSpan; x <= halfSpan; x++) {
    for (let y = 1; y < height - 1; y++) {
      if (weathering.sample(x, y) < weathering.chance / y) p.cell(x, y, 0, weathering.stone)
    }
  }
}
