import { cleatAt, reelAt, shutterAt } from '../../../../../blocks/families/rescue-line'
import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** A pressure stair has a continuous keel, two cheeks and a dry passage through the aft bulkhead. */
function descent(p: PrefabBuilder) {
  for (let step = 0; step < 7; step++) {
    const z = -4 + step, y = 1 - step
    p.box(-2, y - 1, z, 2, y - 1, z, B.TarredTimber)
    p.box(-1, y, z, 1, y, z, B.BirchStairs + (p.rotation + 2) % 4)
    p.box(-1, y + 1, z, 1, Math.max(0, y + 3), z, B.Air)
    for (const x of [-2, 2]) {
      p.box(x, y, z, x, 1, z, B.OxidizedCopper)
      if (step % 3 === 1) p.cell(x, y + 1, z, B.BrassPanel)
    }
  }
}

/** Stow the provisions in the aft bulkhead to keep the view from the drum clear. */
function rescueDesk(p: PrefabBuilder) {
  p.cell(0, -5, 7, B.TarredTimber)
  p.cell(...reelAt, B.RescueReel + p.rotation)
  p.box(-5, -5, 2, -3, -3, 4, B.TarredTimber)
  p.cell(...shutterAt, B.OxidizedCopper)
  p.treasure(-4, -4, 3, [{ id: B.RopeCoil, count: 3 }, { id: B.SeaBeacon, count: 1 }])
  p.cell(-4, -2, 3, B.RopeCoil)
  p.box(2, -5, 7, 3, -5, 7, B.DiningTable)
  p.cell(2, -4, 7, B.PotionBottles)
  p.cell(3, -4, 7, B.CeramicJug)
}

/** The glazed bow widens by whole bays. Seawater and anchored fronds remain beyond every pane. */
export function tideGallery(p: PrefabBuilder, bays: number) {
  const half = 2 * bays
  for (let z = 1; z <= 10; z++) {
    const w = Math.min(half, 3 + (z - 1) * 2)
    p.box(-w, -6, z, w, -6, z, B.BlueSlate)
    p.box(1 - w, -5, z, w - 1, -1, z, B.Air)
    p.box(-w, 0, z, w, 0, z, B.CedarBoards)
    for (const x of [-w, w]) {
      p.box(x, -5, z, x, -1, z, B.TarredTimber)
      if (z > 4 && z % 4 !== 2) p.box(x, -4, z, x, -2, z, B.ClearBasaltWindow + (p.rotation + 1) % 2)
    }
    const last = Math.min(half, 3 + (z - 2) * 2)
    if (z < 2 || w > last) {
      for (const sign of [-1, 1]) p.box(sign * Math.max(0, last), -5, z, sign * w, -1, z, B.OxidizedCopper)
    }
  }
  p.box(-half, -5, 10, half, -1, 10, B.OxidizedCopper)
  for (let bay = 0; bay < bays; bay++) {
    const x = 2 - half + bay * 4
    p.box(x - 1, -5, 10, x + 1, -2, 10, B.ClearBasaltWindow + p.rotation % 2)
    p.cell(x, -1, 10, B.BrassPanel)
  }
  for (const side of [-1, 1]) {
    p.box(2 * side, -6, 3, 2 * side, -6, 9, B.TideMosaic)
    p.cell(4 * side, -1, 5, B.HangingLantern)
    p.cell((half - 1) * side, -5, 6, B.UpholsteredBench)
    p.cell((half - 1) * side, -5, 9, B.CopperLantern)
  }
  p.box(2, 1, 3, 4, 1, 3, B.BirchStairs + (p.rotation + 2) % 4)
  descent(p)
  rescueDesk(p)
}

/** Moor the mark beyond the glass nose, with one low tread on either side of the swimmer's crossing. */
export function lanternFloat(p: PrefabBuilder) {
  p.box(-1, -1, 11, 1, -1, 11, B.BirchStairs + (p.rotation + 2) % 4)
  p.box(-1, -1, 14, 1, -1, 14, B.BirchStairs + p.rotation)
  p.box(-1, 0, 15, 1, 0, 16, B.CedarBoards)
  for (const x of [-1, 1]) {
    p.box(x, -1, 14, x, -1, 17, B.TarredTimber)
    p.cell(x, -1, 16, B.CoralCeramic)
  }
  p.cell(...cleatAt, B.RopeCoil)
  p.box(0, 1, 16, 0, 3, 16, B.CopperFence)
  p.box(0, 4, 15, 0, 4, 16, B.LarchHalf)
  p.cell(0, 4, 16, B.BronzeMedallion)
  p.post(-1, -2, 16, B.HempBridgeHanger)
}
