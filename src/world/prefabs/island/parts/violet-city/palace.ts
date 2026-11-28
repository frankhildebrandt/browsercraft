import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Open arcades lead from the central audience chamber into the two palace wings. */
export function palaceRooms(p: PrefabBuilder, radius: number) {
  const wing = Math.floor(radius * .42)
  for (const side of [-1, 1]) {
    const x = side * wing
    p.box(x, 9, 1 - radius, x, 14, radius - 1, Block.Travertine)
    for (let z = 4 - radius; z < radius - 2; z += 8) {
      p.box(x, 1, z, x, 8, z, Block.Marble)
      p.box(x, 7, z - 1, x, 8, z + 1, Block.Marble)
      p.box(x, 8, z - 2, x, 8, z + 2, Block.Marble)
      p.box(x - 1, 6, z, x + 1, 6, z, Block.BrassPanel)
      p.cell(x - side, 5, z, Block.HangingLantern)
    }
  }
  throneRoom(p, radius)
  banquetHall(p, radius, wing)
}

function throneRoom(p: PrefabBuilder, radius: number) {
  const back = 3 - radius
  p.box(-5, 1, back - 1, 5, 1, back + 5, Block.Marble)
  p.box(-4, 2, back - 1, 4, 2, back + 4, Block.MoonIvory)
  p.box(-1, 3, back + 3, 1, 3, back + 4, Block.RedCarpet)
  p.box(-1, 2, back + 5, 1, 2, back + 5, Block.RedCarpet)
  p.box(-1, 1, back + 6, 1, 1, -4, Block.RedCarpet)
  p.box(-1, 3, back, 1, 3, back + 2, Block.EbonyParquet)
  p.box(0, 4, back + 1, 0, 4, back + 2, Block.RoyalBrocade)
  p.box(-1, 5, back, 1, 7, back, Block.RoyalBrocade)
  for (const s of [-1, 1]) {
    p.cell(s, 7, back, Block.GoldFiligree)
    p.box(s, 4, back + 1, s, 4, back + 2, Block.EbonyParquet)
    p.box(s, 5, back + 1, s, 5, back + 2, Block.TimberCourseHalf)
    p.cell(s, 8, back, Block.GoldFiligree)
    p.box(s * 4, 3, back, s * 4, 10, back, Block.EbonyParquet)
    p.box(s * 3, 7, back, s * 3, 9, back, Block.RoyalBrocade)
    p.box(s * 4, 10, back, s * 4, 10, back + 2, Block.GoldFiligree)
    p.cell(s * 4, 9, back + 2, Block.HangingLantern)
  }
  p.cell(0, 8, back, Block.GoldFiligree)
  p.cell(0, 9, back, Block.LeyLight)
  p.box(-4, 10, back, 4, 10, back, Block.GoldFiligree)
}

function banquetHall(p: PrefabBuilder, radius: number, wing: number) {
  const x = Math.floor((radius + wing) / 2)
  const reach = radius - 9
  p.box(wing + 1, 0, -reach - 1, radius - 1, 0, reach + 1, Block.OakParquet)
  p.box(x - 1, 1, -reach, x + 1, 1, reach, Block.TimberCourseHalf + 1)
  for (let z = -reach; z <= reach; z += 3) {
    p.cell(x, 1, z, Block.CedarBoards)
    p.cell(x, 2, z, (z + reach) % 6 === 0 ? Block.WindgrainLoaf : Block.CeramicJug)
    for (const s of [-1, 1]) {
      p.cell(x + s * 3, 1, z, Block.WoodenSeat)
      p.cell(x + s, 2, z, Block.PlaceSetting)
    }
  }
  for (const z of [-reach + 2, 0, reach - 2]) {
    p.box(wing, 8, z, radius, 8, z, Block.CedarBoards)
    p.box(x, 6, z, x, 7, z, Block.IronFence)
    p.box(x - 2, 5, z, x + 2, 5, z, Block.BrassPanel)
    for (const s of [-1, 1]) p.cell(x + s * 2, 4, z, Block.HangingLantern)
  }
}
