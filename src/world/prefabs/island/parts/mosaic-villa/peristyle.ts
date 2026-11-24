import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { arch } from '../arch'
import { slateGable } from '../slate-gable'

/** Frame an open mosaic court with a rim of walkable shaded galleries. */
export function villaPeristyle(p: PrefabBuilder, { trim, roof, length, gate }: { trim: number; roof: number; length: number; gate: number }) {
  for (const side of [-1, 1]) {
    const x = side * 5
    p.box(x, 0, -length + 1, x, 0, length - 1, trim)
    for (let z = -length + 2; z < length - 1; z += 3) {
      p.cell(x, 1, z, Block.MarbleFrieze)
      p.box(x, 2, z, x, 4, z, Block.GraniteColumn)
      p.cell(x + side, 1, z, Block.CopperLantern)
    }
    p.box(x, 5, -length + 1, x, 5, length - 1, trim)
    p.place(slateGable, [side * 6, 0, 0], { width: 1, length: length - 1, eaves: 6,
      wall: Block.LimestoneAshlar, underlay: trim, tile: roof })
  }
  p.place(arch, [gate, 0, length - 1], { halfWidth: 3, height: 3, material: Block.LimestoneAshlar })
  p.place(slateGable, [gate, 0, length - 1], { width: 3, length: 1, eaves: 5,
    wall: Block.LimestoneAshlar, underlay: trim, tile: roof })
  for (const x of [gate - 3, gate + 3]) {
    p.cell(x, 1, length, Block.MarbleFrieze)
    p.cell(x, 2, length, Block.CopperLantern)
  }
}
