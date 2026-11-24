import { Block, Item } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'
import { slateGable } from './slate-gable'

export type SporeRoom = 'archive' | 'garden' | 'drying' | 'lookout'

interface SporeWing {
  room: SporeRoom
  fungus: number
  worn: boolean
  overgrown: boolean
}

/** Furnish a roofed platform with an open passage back to the boardwalk. */
export function sporeWing(p: PrefabBuilder, { room, fungus, worn, overgrown }: SporeWing) {
  const { wood, beam } = p.palette
  p.box(-2, 0, -2, 2, 0, 2, wood)
  for (const x of [-2, 2]) for (const z of [-2, 2]) {
    p.post(x, 0, z, beam)
    p.box(x, 1, z, x, 3, z, beam)
  }
  for (const x of [-2, 2]) p.box(x, 1, -1, x, 1, 1, Block.RootWicker)
  p.box(-1, 1, -2, 1, 1, -2, Block.RootWicker)
  p.place(slateGable, [0, 0, 0], { width: 3, length: 2, eaves: 4,
    tile: fungus === Block.GroundSpore ? Block.OchreCanvasRoof : Block.CanvasRoof,
    wall: Block.RootWicker, underlay: wood, breach: worn })
  p.cell(-1, 1, 1, Block.SporeLantern)
  p.cell(1, 1, 1, fungus)
  if (overgrown) p.cell(0, 6, 0, fungus)
  switch (room) {
    case 'archive':
      for (const x of [-2, 2]) p.box(x, 2, -2, x, 3, 0, Block.RootWicker)
      p.box(-1, 2, -2, 1, 3, -2, Block.RootWicker)
      p.cell(-1, 1, -1, Block.Bookcase)
      p.treasure(1, 1, -1, [{ id: Item.Dewcaps, count: 5 }, { id: Block.SporeLantern, count: 1 }])
      break
    case 'garden':
      p.cell(-1, 1, -1, Block.ClayPlanter)
      p.cell(-1, 2, -1, Block.VeilMushroom)
      p.cell(1, 1, -1, Block.DewcapPatch)
      break
    case 'drying':
      p.cell(-1, 1, -1, Block.DiningTable)
      p.cell(1, 1, -1, Block.FreightCrate)
      break
    case 'lookout':
      p.cell(-1, 1, -1, Block.SurveyStone)
      p.cell(1, 1, -1, Block.WoodenSeat)
      break
  }
}
