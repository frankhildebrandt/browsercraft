import { Block } from '../../../../block-ids'
import type { PrefabBuilder, PrefabChest } from '../../prefab-builder'

/** Add either a dry supply gallery or a side working with visible mineral seams. */
export function crystalChamber(p: PrefabBuilder, { reach, halfWidth: w, gem, gate, loot }: {
  reach: number; halfWidth: number; gem: number; gate: boolean; loot: PrefabChest['loot']
}) {
  const { stone, beam } = p.palette
  p.box(-w, 0, 1, w, 4, reach, stone)
  p.box(1 - w, 1, 1, w - 1, 3, reach - 1, Block.Air)
  p.box(0, 1, 0, 0, 2, 0, Block.Air)
  p.cell(0, 3, 0, beam)
  if (gate) p.cell(0, 1, 0, Block.IronGate + p.rotation % 2)
  p.cell(-1, 2, 2, Block.QuartzLantern)
  for (const side of [-1, 1]) p.cell(side, 1, reach - 1, Block.GlowMoss)
  p.box(-1, 1, reach, -1, 2, reach, gem)
  p.box(0, 2, reach, 1, 2, reach, gem)
  p.cell(1, 3, reach, gem)
  p.cell(w, 2, reach - 1, gem)
  if (loot.length) {
    p.treasure(0, 1, reach - 1, loot)
    p.cell(-1, 1, reach - 2, Block.FreightCrate)
  } else p.cell(0, 2, reach, Block.Ore)
}
