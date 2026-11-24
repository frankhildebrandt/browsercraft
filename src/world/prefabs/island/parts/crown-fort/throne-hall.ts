import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { slateGable } from '../slate-gable'

/** Frame the royal dais and restore the roof on preserved hall variants. */
export function crownThroneHall(p: IslandPrefab, { breach, tile }: { breach: boolean; tile?: number }) {
  const rear = -p.length + 2
  p.box(-7, 0, rear, 7, 0, -1, Block.CrownPaving)
  p.box(-1, 0, rear, 1, 0, -1, Block.BrambleRelief)
  p.box(-7, 1, rear, 7, 5, rear, Block.CrownAshlar)
  p.box(-5, 2, rear, 5, 3, rear, Block.PilgrimWindow + p.rotation % 2)
  for (const x of [-7, 7]) {
    p.box(x, 1, rear, x, breach && x > 0 ? 2 : 5, -1, Block.CrownAshlar)
    for (const z of [rear + 1, -4]) {
      p.box(x, 1, z, x, 7, z, Block.MossedAshlar)
      p.cell(x, 3, z + 1, Block.BrambleRelief)
    }
    p.box(Math.min(x, 3 * Math.sign(x)), 1, -1, Math.max(x, 3 * Math.sign(x)), 5, -1, Block.CrownAshlar)
  }
  p.box(-3, 5, -1, 3, 6, -1, Block.CrownAshlar)
  p.cell(0, 7, -1, Block.BrambleRelief)
  p.box(-7, 6, rear, 7, 6, rear + 2, Block.MossedAshlar)
  p.box(-2, 1, rear + 1, 2, 1, rear + 3, Block.CrownAshlar)
  p.box(-1, 1, rear + 4, 1, 1, rear + 4, Block.CrownStairs + (p.rotation + 2) % 4)
  p.cell(0, 2, rear + 1, Block.ThronePlinth)
  p.cell(0, 3, rear + 1, Block.BrambleRelief)
  for (const x of [-3, 3]) p.cell(x, 1, rear + 2, Block.WardLantern)
  if (tile !== undefined) {
    const length = Math.floor((-1 - rear) / 2)
    p.place(slateGable, [0, 0, -1 - length], { width: 7, length, eaves: 7,
      wall: Block.CrownAshlar, underlay: Block.CrownAshlar, tile })
  }
}
