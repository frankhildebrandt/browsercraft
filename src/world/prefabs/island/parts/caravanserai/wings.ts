import { Block, Item } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { masonryWall } from '../masonry-wall'
import { slateGable } from '../slate-gable'
import type { CaravanseraiPlan, Side } from './plan'

type Room = 'store' | 'guest' | 'stall' | 'market'

function furnish(p: IslandPrefab, room: Room, x: number, z: number) {
  const inward = -Math.sign(x)
  switch (room) {
    case 'store':
      p.treasure(x, 1, z, [{ id: Item.CopperIngot, count: 2 + Math.floor(p.roll(243, x, z) * 4) },
        { id: p.palette.wood, count: 8 }])
      p.box(x, 1, z - 1, x, 2, z - 1, Block.FreightCrate)
      p.cell(x + inward, 1, z - 1, Block.CeramicJug)
      break
    case 'guest':
      p.treasure(x, 1, z, [{ id: Block.Torch, count: 4 }, { id: Block.CeramicJug, count: 1 }])
      p.cell(x, 1, z - 1, Block.UpholsteredBench)
      p.cell(x + inward, 1, z + 1, Block.BlueCarpet)
      break
    case 'stall':
      p.box(x, 1, z - 1, x, 1, z, Block.HayBale)
      p.cell(x + inward, 1, z, Block.OakFence)
      break
    case 'market':
      p.cell(x, 1, z - 1, Block.DiningTable)
      p.cell(x + inward, 1, z, Block.WickerStool)
      p.cell(x, 1, z + 1, Block.FreightCrate)
      break
  }
}

export function caravanseraiWing(p: IslandPrefab, side: Side, plan: CaravanseraiPlan) {
  const { width: w, length: l, palette: { stone } } = p
  const { height, trim, roof, condition, storeLocation } = plan
  const inner = side * (w - 5), outer = side * w
  const rooms = side === -1 ? plan.west : plan.east
  const eaves = height + 1
  const service = storeLocation === 'Am Tor' ? rooms - 1 : 0
  const weathering = { stone: Block.MossCobble, chance: condition === 'Bewirtschaftet' ? 0 : .26,
    sample: (z: number, y: number) => p.roll(241 + y, outer, z) }
  const wall = { halfSpan: l - 1, height, stone, plinth: stone, cornice: trim }
  p.place(masonryWall, [outer, 1, 0], { ...wall, weathering }, 1)
  p.place(masonryWall, [inner, 1, 0], wall, 1)
  p.place(slateGable, [side * (w - 3), 0, 0], { width: 3, length: l, eaves, wall: stone,
    tile: roof, breach: condition === 'Aufgegeben' && side === 1 })

  const boundary = (index: number) => -l + 1 + Math.floor(index * (2 * l - 2) / rooms)
  for (let i = 0; i <= rooms; i++) {
    const z = boundary(i)
    p.box(inner, 1, z, outer, height - 1, z, stone)
    p.box(inner - side, 1, z, inner - side, height, z, trim)
  }
  for (let i = 0; i < rooms; i++) {
    const z = Math.round((boundary(i) + boundary(i + 1)) / 2)
    const room: Room = i === service ? side === plan.storeSide ? 'store' : 'guest' : (i + side) % 2 === 0 ? 'stall' : 'market'
    p.box(inner, 1, z, inner, 3, z, Block.Air)
    if (room === 'store') p.cell(inner, 1, z, Block.StoneGate + (p.rotation + 1) % 2)
    p.cell(inner, 4, z, room === 'store' ? Block.CopperPanel : room === 'guest' ? Block.GlazedTerracotta : Block.CarvedKeystone)
    p.cell(inner + side, 3, z + 1, p.palette.light)
    furnish(p, room, outer - side, z)
  }
}
