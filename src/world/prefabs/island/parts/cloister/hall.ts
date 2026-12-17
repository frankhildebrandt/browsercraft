import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { abbeyLancets } from '../abbey/glazing'
import { masonryWall } from '../masonry-wall'
import { slateGable } from '../slate-gable'

interface Hall { panes: readonly [number, number, number]; worn: boolean; breach: boolean }

/** Frame a windowed hall and its open entrance arcade around a paved terrace. */
export function cloisterHall(p: IslandPrefab, { panes, worn, breach }: Hall) {
  const { width: w, length: l, height: h, palette: { stone, trim } } = p
  const wall = { height: h - 1, stone, plinth: Block.GraniteAshlar, cornice: trim,
    weathering: worn ? { stone: Block.MossedAshlar, chance: .48, sample: (x: number, y: number) => p.roll(233 + y, x) } : undefined }
  p.foundation(w, l + 1, stone)
  p.box(-w + 1, 0, -l + 1, w - 1, 0, l + 1, Block.SlateAshlar)
  p.box(-1, 0, -l + 1, 1, 0, l + 1, Block.RunePavement)
  p.place(masonryWall, [0, 1, -l], { ...wall, halfSpan: w })
  p.place(abbeyLancets, [0, 2, -l], { height: 5, panes })
  p.place(masonryWall, [0, 1, l], { ...wall, halfSpan: w })
  for (const x of [-5, 0, 5]) {
    p.box(x - 1, 1, l, x + 1, 3, l, Block.Air)
    p.cell(x, 4, l, trim)
    for (const edge of [x - 2, x + 2]) p.box(edge, 1, l + 1, edge, 4, l + 1, Block.LimeRib)
  }
  p.box(-w, 5, l + 1, w, 5, l + 2, trim)
  for (const x of [-w, w]) {
    p.place(masonryWall, [x, 1, 0], { ...wall, halfSpan: l - 1 }, 1)
    for (const z of [-l + 3, 0, l - 3]) {
      p.place(abbeyLancets, [x, 2, z], { height: 4, panes }, 1)
      p.box(x, 1, z + 2, x, h - 1, z + 2, trim)
    }
  }
  for (const x of [-3, 3]) {
    for (const z of [-l + 3, -2, 2]) p.cell(x, 1, z, Block.Bench)
    for (const z of [-l + 2, 0, l - 2]) {
      p.box(x * 2, 1, z, x * 2, h - 2, z, Block.GraniteColumn)
      p.box(x * 2, h - 2, z, Math.sign(x) * w, h - 2, z, Block.LimeRib)
      p.cell(x * 2 + (x < 0 ? 1 : -1), 4, z, Block.QuartzLantern)
    }
  }
  p.box(-2, 1, -l + 1, 2, 1, -l + 2, Block.ThronePlinth)
  p.cell(0, 2, -l + 1, Block.MourningBell)
  p.place(slateGable, [0, 0, 0], { width: w + 1, length: l, eaves: h, wall: stone, breach })
  p.place(abbeyLancets, [0, 5, l], { height: 3, panes })
}

/** Meet the surveyed slope with a supported exterior stair. */
export function cloisterApproach(p: IslandPrefab) {
  for (let step = 0; step < 9; step++) {
    const z = p.length + 2 + step, y = -step
    if (p.ground(0, z) >= y) {
      p.access(0, z)
      return
    }
    for (const x of [-1, 0, 1]) p.post(x, y - 1, z, Block.SlateAshlar)
    p.box(-1, y, z, 1, y, z, Block.SlateAshlarStairs + (p.rotation + 2) % 4)
    p.box(-1, y + 1, z, 1, y + 2, z, Block.Air)
    if (step % 3 === 0) for (const x of [-2, 2]) {
      p.post(x, y, z, Block.GraniteColumn)
      p.cell(x, y + 1, z, Block.QuartzLantern)
    }
  }
}
