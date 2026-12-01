import { Block, Item } from '../../../../block-ids'
import { regionalBlockIds } from '../../../../regional-block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { houseRoof } from '../toolkit/roofs'

interface Hall { width: number; length: number }
const frame = Block.TarredTimber
const infill = regionalBlockIds.winterlande

/** Frame the snowy hall around a broad, covered entrance and a pair of daylight bays. */
export function weaversHall(p: PrefabBuilder, { width: w, length: l }: Hall) {
  p.box(-w, 0, -l, w, 0, l, Block.LarchParquet)
  p.box(-w, 1, -l, w, 5, l, Block.Air)
  for (const side of [-1, 1]) {
    const z = side * l, x = side * w
    p.box(-w, 1, z, w, 4, z, infill)
    p.box(x, 1, -l, x, 4, l, infill)
    p.box(-w, 1, z, w, 1, z, Block.RimeShale)
    p.box(x, 1, -l, x, 1, l, Block.RimeShale)
    p.box(-w, 4, z, w, 4, z, frame)
    p.box(x, 4, -l, x, 4, l, frame)
    p.box(x, 2, -2, x, 3, 2, Block.BirchWindow + (p.rotation + 1) % 2)
    for (const post of [-w, -w + 4, -2, 2, w - 4, w]) {
      p.box(post, 1, z, post, 4, z, frame)
    }
    for (const end of [-1, 1]) {
      p.box(end * 3, 2, z, end * (w - 5), 3, z, Block.BirchWindow + p.rotation % 2)
    }
  }
  p.place(houseRoof, [0, 5, 0], { halfWidth: l, halfLength: w, covering: 'slate', form: 'gable' }, 1)
  p.box(-1, 1, l, 1, 3, l, Block.Air)
  p.box(-2, 2, -l, 2, 3, -l, Block.BirchWindow + p.rotation % 2)
  for (const x of [-w + 3, w - 3]) {
    p.box(x, 5, -l, x, 5, l, Block.LarchBoards)
    p.cell(x, 4, 1, Block.HangingLantern)
  }
  for (let x = -3; x <= 3; x++) for (let z = l + 1; z <= l + 2; z++) p.post(x, 0, z, Block.LarchBoards)
  for (const x of [-3, 3]) {
    p.box(x, 1, l + 2, x, 4, l + 2, frame)
    p.cell(x, 3, l + 1, Block.PaperLantern)
  }
  p.box(-3, 4, l + 2, 3, 4, l + 2, Block.LarchBoards)
  p.box(-4, 5, l + 1, 4, 5, l + 2, Block.CopperRoof + p.rotation)
}

/** Suspend the warp below the woven strip and keep the working aisle clear to the supply chest. */
export function weavingRoom(p: PrefabBuilder, { width: w, length: l }: Hall) {
  const loom = -l + 2, axis = p.rotation % 2
  for (const x of [-3, 3]) {
    p.cell(x, 4, loom + 1, Block.PaperLantern)
    p.box(x, 1, loom - 1, x, 1, loom + 1, frame)
    p.box(x, 2, loom, x, 4, loom, Block.LarchLog)
  }
  p.box(-3, 5, loom, 3, 5, loom, Block.PaintedCedar)
  p.box(-2, 4, loom, 2, 4, loom, Block.LinenCurtain + axis)
  p.box(-2, 3, loom, 2, 3, loom, Block.AuroraBand + axis)
  p.box(-2, 2, loom, 2, 2, loom, Block.WeightedWarp + axis)
  p.cell(2, 1, loom + 2, Block.WickerStool)
  p.treasure(-4, 1, loom + 1, [{ id: Block.CanvasLinen, count: 4 }, { id: Item.Crystal, count: 2 }])
  p.cell(-w + 2, 1, loom, Block.FreightCrate)
  p.cell(-w + 2, 2, loom, Block.RopeCoil)
  for (const x of [-w + 2, w - 2]) {
    p.box(x, 1, 0, x, 1, 2, Block.DiningTable)
    p.cell(x, 2, 0, Block.CeramicJug)
    p.cell(x, 2, 2, x < 0 ? Block.RopeCoil : Block.PotionBottles)
    p.cell(x, 3, -l + 1, Block.PaperLantern)
    p.cell(x, 1, -l + 1, Block.Bookcase)
    p.cell(x, 2, -l + 1, Block.LarchHalf)
  }
  p.workspot('sweep', -w + 3, loom + 1, [-w + 2, loom], 1)
}
