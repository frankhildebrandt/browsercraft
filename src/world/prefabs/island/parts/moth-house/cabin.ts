import { Block as B, Item } from '../../../../block-ids'
import { regionalBlockIds } from '../../../../regional-block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Enclose the route to the wick pull with amber bays and a banded, vaulted spine. */
export function mothCabin(p: PrefabBuilder, length: number) {
  const back = -length - 1
  p.box(-4, 0, back, 4, 0, length, B.CedarParquet)
  p.box(-1, 0, back, 1, 0, length, B.BirchParquet)
  p.box(-3, 0, length + 1, 3, 0, length + 2, B.CedarBoards)
  for (const x of [-4, 4]) {
    p.box(x, 1, back, x, 5, length, B.RootWicker)
    p.box(x, 2, back + 1, x, 4, length - 1, B.RootAmberGlass + (p.rotation + 1) % 2)
    for (const z of [back, -3, 1, length]) {
      p.post(x, 0, z, B.MossCobble)
      p.box(x, 1, z, x, 6, z, B.EbonyLog)
      p.box(x + Math.sign(x), 2, z, x + Math.sign(x), 4, z, B.CedarLog)
    }
  }
  for (let x = -4; x <= 4; x++) {
    const y = 8 - Math.floor(Math.abs(x) / 2)
    p.box(x, 1, back, x, y - 1, back, B.RootWicker)
    p.box(x, 1, length, x, y - 1, length, B.RootWicker)
    for (let z = back; z <= length; z++) {
      const skin = (z + length) % 4 === 0 ? B.EbonyBoards : B.CedarBoards
      p.cell(x, y, z, x === 0 ? B.RoofSkylight : skin)
      if (Math.abs(x) % 2 === 0 && x !== 0) {
        p.cell(x, y + 1, z, B.CedarRoof + (p.rotation + (x < 0 ? 3 : 1)) % 4)
      }
    }
  }
  for (let tail = 1; tail <= 5; tail++) {
    const w = Math.ceil((5 - tail) / 2)
    const y = 8 - Math.floor(tail / 2)
    p.box(-w, y - 1, back - tail, w, y, back - tail, tail % 2 ? B.EbonyBoards : B.CedarBoards)
    p.cell(0, y + 1, back - tail, B.CopperRidge + (p.rotation + 1) % 4)
  }
  p.box(-1, 1, length, 1, 4, length, B.Air)
  p.box(-1, 5, length, 1, 5, length, B.BrassPanel)
  p.cell(0, 6, length, B.RootVioletGlass + p.rotation % 2)
  for (const side of [-1, 1]) {
    p.box(side * 2, 1, length, side * 2, 5, length, B.EbonyLog)
    p.box(side * 3, 3, length, side * 3, 5, length, B.RootAmberGlass + p.rotation % 2)
    p.cell(side * 2, 5, length + 1, B.CopperLantern)
    p.post(side * 3, 0, length + 2, B.MossCobble)
    p.cell(side * 3, 1, length + 2, B.ClayPlanter)
    p.cell(side * 3, 2, length + 2, B.Moonbell)
  }
  furnishCabin(p, length)
  countingBoard(p, 1 - length)
}

/** A lamp maker's workbench faces a bunk and a living sample of the moths' forage. */
function furnishCabin(p: PrefabBuilder, length: number) {
  p.box(-3, 1, -3, -3, 1, 0, B.CedarBoards)
  p.cell(-3, 1, -1, B.Bench)
  p.cell(-3, 2, -3, B.CopperLantern)
  p.cell(-3, 2, -2, B.PotionBottles)
  p.cell(-3, 2, 0, B.RopeCoil)
  p.cell(-2, 1, 0, B.WickerStool)
  p.box(-3, 1, 3, -3, 2, 3, B.Bookcase)
  p.cell(-3, 3, 3, B.CeramicJug)
  p.bed(3, 1, 1, 0)
  p.cell(3, 1, 3, B.CedarBoards)
  p.cell(3, 2, 3, B.WardLantern)
  for (const [z, specimen] of [[-4, B.GroundSpore], [-3, B.Moonbell], [-2, B.VeilMushroom]]) {
    p.cell(3, 1, z, B.RootLoam)
    p.cell(3, 2, z, specimen)
  }
  p.box(3, 4, -4, 3, 4, -2, B.RootWicker)
  for (const z of [-4, -2]) p.cell(3, 3, z, B.SilkCocoons)
  p.box(0, 1, -3, 0, 1, length - 2, B.BlueCarpet)
  p.workspot('study', -2, -2, [-3, -2], 1)
}

/** Set the shutter in front of the cache and suspend the pull between the moth's two dark eyes. */
function countingBoard(p: PrefabBuilder, z: number) {
  p.box(-3, 1, z - 1, 3, 5, z, B.WoodPaneling)
  for (const side of [-1, 1]) {
    p.box(side, 3, z, side * 2, 4, z, B.RoyalBrocade)
    p.box(side * 3, 4, z, side * 3, 5, z, B.Rawhide)
    p.cell(side * 2, 5, z, B.RussetHide)
    p.cell(side * 2, 4, z, B.PolishedObsidian)
    p.cell(side, 3, z, B.Rawhide)
    p.cell(side, 2, z, B.TealHide)
    p.cell(side * 2, 2, z, B.TealHide)
    p.cell(side * 2, 1, z, B.RussetHide)
    p.cell(side * 3, 1, z, regionalBlockIds.daemmerhain)
    p.cell(side, 5, z, B.BrassPanel)
  }
  p.box(0, 3, z, 0, 4, z, B.EbonyLog)
  p.cell(0, 2, z, B.MothWickPull + p.rotation % 2)
  p.cell(0, 1, z, B.BrambleRelief)
  p.treasure(0, 1, z - 1, [{ id: B.CopperLantern, count: 2 }, { id: Item.Glowfigs, count: 3 }])
}
