import { Block, Item } from '../../../block-ids'
import { partition } from './toolkit/furniture'
import type { IslandPrefab } from '../island-prefab'

export function boatsteadRooms(p: IslandPrefab, { height, store, heated }: { height: number; store: number; heated: boolean }) {
  const { width: w, length: l } = p
  const end = -l + 4
  for (const side of [-1, 1]) {
    const inner = side * 2, outer = side * (w - 1)
    const door = side * 4
    p.box(inner, 1, -l + 1, inner, height - 1, end, Block.LarchLog)
    const start = Math.min(inner, outer)
    p.place(partition, [start, 1, end], { width: w - 2, height: height - 1, finish: Block.TarredTimber,
      passage: { start: door - start, width: 1, height: 3 } })
    p.cell(door - side, height - 1, end, Block.KnotworkStone)
    p.cell(outer, 1, -l + 1, Block.FjordBeacon)
    if (side === store) {
      p.cell(door, 1, end, Block.LarchGate + p.rotation % 2)
      p.treasure(side * 3, 1, -l + 1, [{ id: Item.StormRivet, count: 2 + Math.floor(p.roll(345) * 4) },
        { id: Block.TarredTimber, count: 6 }, { id: Block.RopeCoil, count: 2 }])
      p.cell(outer, 1, -l + 2, Block.FreightCrate)
    } else {
      p.cell(side * 3, 1, -l + 1, Block.Bench)
      p.cell(side * 4, 1, -l + 1, Block.CeramicJug)
      if (heated) {
        const partition = side * (w - 2)
        p.box(partition, 1, -l + 1, partition, height - 1, end - 1, Block.LarchLog)
        p.box(outer, 1, end, outer, 3, end, Block.Air)
        p.cell(outer, 1, -l + 2, Block.Furnace)
        p.cell(outer, 1, -l + 3, Block.WickerStool)
      }
    }
  }
}
