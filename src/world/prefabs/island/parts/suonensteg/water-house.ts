import { Block as B } from '../../../../block-ids'
import { regionalBlockIds } from '../../../../regional-block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { houseRoof } from '../toolkit/roofs'

/** Carry the headrace beneath two service bridges. Each control releases one meadow's allotment. */
export function waterHouse(p: PrefabBuilder, high: boolean) {
  p.box(1, 6, -7, 8, 14, 3, B.Air)
  p.box(1, 3, -7, 8, 5, 3, B.GraniteAshlar)
  p.box(1, 6, -7, 8, 6, 3, B.LarchParquet)
  for (const x of [1, 4, 8]) for (const z of [-7, 3]) {
    p.post(x, 4, z, B.Granite)
    p.box(x, 6, z, x, 11, z, B.LarchLog)
    p.cell(x, 8, z, regionalBlockIds.alpen)
  }
  p.box(1, 7, -7, 8, 10, -7, B.WoodPaneling)
  p.box(1, 11, 3, 8, 11, 3, B.TarredTimber)
  p.box(3, 7, 3, 7, 7, 3, B.LarchHalf)
  p.place(houseRoof, [5, 12, -2], { halfWidth: 4, halfLength: 5, covering: high ? 'fieldstone' : 'cedar', form: 'gable' })
  p.box(1, 6, -3, 5, 6, -3, B.Water)
  p.box(4, 5, -5, 5, 6, 1, B.Water)
  for (const z of [-5, 1]) {
    p.cell(6, 6, z, B.Water)
    p.cell(7, 6, z, B.WindAshlar)
    p.cell(7, 7, z, B.CopperPanel)
    p.cell(7, 8, z, B.SalternValve)
    p.cell(8, 6, z, B.Air)
  }
  p.box(4, 6, -2, 5, 6, -2, B.CopperGrille)
  p.box(4, 6, -1, 5, 6, -1, B.LarchBoards)
  p.cell(7, 7, -6, B.HayBale)
  p.cell(7, 7, 2, B.CeramicJug)
  for (const x of [2, 3]) p.cell(x, 7, -6, B.DiningTable)
  p.cell(2, 8, -6, B.RopeCoil)
  p.cell(3, 8, -6, B.CeramicJug)
  p.cell(2, 7, -5, B.WickerStool)
  p.treasure(3, 7, 2, [{ id: B.RopeCoil, count: 2 }, { id: B.CeramicJug, count: 1 }])
  p.box(1, 10, -7, 8, 10, -7, B.LarchLog)
  p.box(1, 9, -7, 8, 9, -7, B.IvoryTile)
  for (const x of [2, 4, 6, 8]) p.cell(x, 9, -7, B.LarchLog)
  p.cell(3, 9, -7, B.OakWindow + p.rotation % 2)
  p.cell(7, 9, -7, B.OakWindow + p.rotation % 2)
  for (const x of [1, 8]) p.box(x, 11, -7, x, 11, 3, B.LarchLog)
  p.box(1, 10, -2, 8, 10, -2, B.LarchLog)
  p.cell(5, 9, -2, B.HangingLantern)
  p.workspot('water', 7, -2, [7, 1], 7)
}

/** The two separately embanked terraces each end in a sunken, stone-lined measuring pool. */
export function meadowTerraces(p: PrefabBuilder) {
  for (const z of [-5, 1]) {
    for (let x = 9; x <= 18; x++) {
      const level = Math.max(2, 6 - Math.floor((x - 7) / 2))
      p.box(x, level + 1, z - 2, x, 9, z + 2, B.Air)
      p.box(x, Math.min(-2, p.ground(x, z)), z - 2, x, level - 1, z + 2, B.MossCobble)
      p.box(x, level, z - 2, x, level, z + 2, z < 0 ? B.AlpineTurf : B.Meadow)
      if (x < 18) {
        const half = x >= 15 ? 1 : 0
        p.box(x, level, z - half, x, level, z + half, B.Air)
        p.box(x, level - 1, z - half, x, level - 1, z + half, B.BasinMosaic)
      }
      if (x % 2) {
        p.cell(x, level + 1, z - 2, z < 0 ? B.WindgrainPatch : B.SaltbeanBramble)
        p.cell(x, level + 1, z + 2, z < 0 ? B.WindgrainPatch : B.DewcapPatch)
      }
    }
    p.cell(18, 3, z, z < 0 ? B.HayBale : B.CeramicJug)
  }
}
