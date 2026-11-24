import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

interface InspectionTrough {
  gate: number
  width: number
  glass: number
}

/** Contain a finite charge of movable lava and open a sealed, glazed inspection run. */
export function inspectionTrough(p: PrefabBuilder, { gate, width, glass }: InspectionTrough) {
  const rear = gate - 4
  p.box(-width - 1, -2, rear, width + 1, 0, gate, Block.BasaltBricks)
  p.box(-width, -1, rear + 1, width, -1, gate - 2, Block.Lava)
  p.cell(0, -1, gate - 1, Block.Lava)
  p.cell(0, -1, gate, Block.SlagBrick)
  p.cell(0, 0, gate, Block.CopperPanel)
  p.cell(0, 1, gate, Block.GlassworksFlue)

  const window = glass + (p.rotation + 1) % 2
  p.box(-1, -2, gate + 1, 1, -1, 0, Block.BasaltBricks)
  p.box(0, -1, gate + 1, 0, 0, 0, Block.Air)
  p.box(-2, -3, 1, 2, 0, 5, Block.SlagBrick)
  p.box(-1, -2, 1, 1, 0, 4, Block.Air)
  for (const side of [-1, 1]) {
    p.box(side, 0, gate + 1, side, 1, 0, window)
    p.box(side * 2, 1, 1, side * 2, 1, 5, Block.IronFence)
  }
  p.box(-1, 1, 5, 1, 1, 5, Block.IronFence)
  for (const side of [-1, 1]) {
    p.cell(side * 3, 1, 5, Block.CopperPanel)
    p.cell(side * 3, 2, 5, Block.CopperLantern)
  }
}

/** Raise a flue above each functional furnace and leave the surrounding floor walkable. */
export function glassFurnace(p: PrefabBuilder, { height, old }: { height: number; old: boolean }) {
  const facing = old ? Block.SlagBrick : Block.GraphiteClinker
  p.box(-1, 1, -1, 1, 3, 0, facing)
  p.cell(0, 1, 0, Block.Furnace)
  p.cell(0, 2, 0, Block.CopperPanel)
  p.box(-1, 4, -1, 1, 5, 0, Block.BasaltBricks)
  p.box(0, 6, -1, 0, height - 1, 0, facing)
  p.box(-1, height, -2, 1, height, 1, Block.BasaltBricks)
  p.cell(0, height + 1, -1, Block.IronFence)
  for (const x of [-1, 1]) p.cell(x, 1, 1, Block.FreightCrate)
}
