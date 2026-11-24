import { Block, Item } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import type { PrefabBuilder, PrefabChest } from '../../prefab-builder'

type CellUse = 'reliquary' | 'scriptorium' | 'refuge' | 'vestry'
interface RockCloister { depth: number; rooms: number; stair: number }
type RockCell = { use: 'reliquary'; loot: PrefabChest['loot'] } | { use: Exclude<CellUse, 'reliquary'> }

/** Line the carved floor, shoulders and ceiling and leave a working entry. */
function rockCell(p: PrefabBuilder, room: RockCell) {
  p.box(-2, 0, -2, 2, 3, 2, Block.CryptMasonry)
  p.box(-1, 1, -1, 1, 3, 1, Block.Air)
  p.box(0, 1, 1, 0, 3, 2, Block.Air)
  p.box(-2, 3, 2, 2, 3, 2, Block.LimeRib)
  p.cell(1, 1, -1, Block.Witchglass)
  switch (room.use) {
    case 'reliquary':
      p.treasure(0, 1, -1, room.loot)
      p.cell(-1, 1, -1, Block.SilverRelief)
      break
    case 'scriptorium':
      p.box(-1, 1, -1, -1, 2, 0, Block.Bookcase)
      p.cell(1, 1, 0, Block.DiningTable)
      break
    case 'refuge':
      p.cell(-1, 1, 0, Block.Bench)
      break
    case 'vestry':
      p.cell(-1, 1, -1, Block.FreightCrate)
      p.cell(1, 1, 0, Block.CeramicJug)
      break
  }
}

function descent(p: IslandPrefab, x: number, depth: number) {
  const landing = p.length - depth - 1
  p.box(x - 1, -depth, 1, x + 1, -depth, landing, Block.SlateAshlar)
  p.box(x - 1, -depth + 1, 1, x + 1, -depth + 3, landing, Block.Air)
  for (const edge of [x - 2, x + 2]) {
    p.box(edge, 1, p.length - 4, edge, 1, p.length - 2, Block.IronFence)
    p.cell(edge, 1, p.length - 1, Block.QuartzLantern)
  }
  for (let step = 1; step <= depth; step++) {
    const z = p.length - 1 - step, y = -step
    p.box(x - 1, y - 1, z, x + 1, y - 1, z, Block.SlateAshlar)
    p.box(x - 1, y + 1, z, x + 1, y + 3, z, Block.Air)
    p.box(x - 1, y, z, x + 1, y, z, Block.SlateAshlarStairs + p.rotation)
  }
}

/** Link the optional cells to a central gated passage beneath the hall. */
export function rockCloister(p: IslandPrefab, { depth, rooms, stair }: RockCloister) {
  const y = -depth, side = Math.sign(stair)
  p.box(-7, y, -8, 7, Math.min(y + 4, -1), 7, Block.CryptMasonry)
  p.box(-1, y + 1, -6, 1, y + 3, 5, Block.Air)
  p.box(Math.min(0, stair), y + 1, 0, Math.max(0, stair), y + 3, 2, Block.Air)
  p.place(rockCell, [0, y, -6], { use: 'reliquary', loot: [
    { id: Item.SilverIngot, count: 2 + Math.floor(p.roll(249) * 4) }, { id: Item.Crystal, count: 3 },
  ] })
  p.place(rockCell, [side * 5, y, -5], { use: 'scriptorium' }, side < 0 ? 3 : 1)
  p.box(0, y + 1, -5, side * 2, y + 3, -5, Block.Air)
  if (rooms >= 3) {
    p.place(rockCell, [-side * 5, y, -5], { use: 'refuge' }, side < 0 ? 1 : 3)
    p.box(0, y + 1, -5, -side * 2, y + 3, -5, Block.Air)
  }
  if (rooms === 4) {
    p.place(rockCell, [-side * 5, y, 5], { use: 'vestry' }, side < 0 ? 1 : 3)
    p.box(0, y + 1, 5, -side * 2, y + 3, 5, Block.Air)
  }
  p.box(-1, y + 1, -2, 1, y + 3, -2, Block.LimeRib)
  p.box(0, y + 2, -2, 0, y + 3, -2, Block.Air)
  p.cell(0, y + 1, -2, Block.StoneGate + p.rotation % 2)
  for (const z of [-4, 3]) p.cell(1, y + 2, z, Block.Witchglass)
  descent(p, stair, depth)
}
