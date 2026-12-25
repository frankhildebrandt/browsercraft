import { carpetHatchId } from '../../../../../blocks/families/carpet-hatch'
import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { SUMMIT, type BrickStyle } from './terraces'

const WALL = 3
const ROOF = SUMMIT + 5
/** The hatch before the altar, straight above the burial hall. */
export const HATCH = { x: 1, z: 0 } as const
/** Burial hall inside the lowest terrace, at the height of the court. */
export const HALL = { half: 7, back: -8, front: 3, height: 3 } as const

/** A glazed cella on the summit. The rug before its altar hides the way down. */
export function shrine(p: PrefabBuilder, { glaze, trim }: BrickStyle) {
  const floor = SUMMIT + 1
  p.box(-WALL, floor, -WALL, WALL, ROOF, WALL, glaze)
  p.box(-WALL + 1, floor, -WALL + 1, WALL - 1, ROOF - 1, WALL - 1, B.Air)
  p.box(0, floor, WALL, 0, floor + 2, WALL, B.Air)
  for (const x of [-1, 1]) p.box(x, floor, WALL, x, floor + 3, WALL, trim)
  p.cell(0, floor + 3, WALL, B.GoldFiligree)
  for (let at = -WALL; at <= WALL; at += 2) for (const side of [-WALL, WALL]) {
    p.cell(at, ROOF + 1, side, trim)
    p.cell(side, ROOF + 1, at, trim)
  }
  p.box(-1, floor, -2, 1, floor, -2, B.SandstoneCarving)
  p.cell(0, floor + 1, -2, B.BronzeMedallion)
  for (const x of [-1, 1]) p.cell(x, floor + 1, -2, B.CopperLantern)
  p.box(HATCH.x, 1, HATCH.z, HATCH.x, SUMMIT - 1, HATCH.z, B.OakLadder + (p.rotation + 3) % 4)
  p.cell(HATCH.x, SUMMIT, HATCH.z, carpetHatchId(p.rotation + 3))
  p.workspot('study', 0, 1, [0, -2], floor)
}

/** Rows of columns lead to a sarcophagus between grave goods. */
export function burialHall(p: PrefabBuilder, { glaze, trim }: BrickStyle) {
  const { half, back, front, height } = HALL
  p.box(-half, 1, back, half, height, front, B.Air)
  p.box(-1, 0, back, 1, 0, front, glaze)
  p.box(HATCH.x + 1, 1, HATCH.z, HATCH.x + 1, height, HATCH.z, trim)
  for (const x of [-4, 4]) for (const z of [-6, -2, 2]) {
    p.box(x, 1, z, x, height, z, trim)
    p.cell(x, 2, z, B.SandstoneCarving)
  }
  p.box(-1, 1, -6, 1, 1, -5, B.SandstoneAshlar)
  p.box(-1, 2, -6, 1, 2, -5, B.GoldFiligree)
  p.cell(0, 3, -7, B.CopperLantern)
  for (const x of [-half, half]) {
    p.cell(x, 2, 0, B.CopperLantern)
    p.cell(x, 1, 0, B.SandstoneCarving)
    p.cell(x, 1, -3, B.CeramicJug)
    p.cell(x, 1, -4, B.CeramicJug)
  }
  p.treasure(-half, 1, back, [{ id: Item.GoldIngot, count: 3 }, { id: Item.Sapphire, count: 1 }, { id: B.CarpetHatch, count: 1 }])
}
