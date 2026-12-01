import shelf from '../../../../../blocks/definitions/doors/archive-shelf'
import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { abbeyLancets } from '../abbey/glazing'
import { table } from '../toolkit'

/** Vault the living archive under the meridian, with a walk-in reserve behind the gilt shelf. */
export function hourArchive(p: PrefabBuilder, cabinet: number) {
  for (let x = -5; x <= 5; x++) {
    const h = 4 + Math.min(2, 5 - Math.abs(x))
    p.box(x, 1, -12, x, h, -2, B.Air)
    p.box(x, h + 1, -12, x, h + 1, -2, B.SandstoneAshlar)
    p.box(x, 1, -12, x, h, -12, B.AmberClay)
    p.box(x, 1, -2, x, h, -2, B.SandstoneAshlar)
    for (const z of [-12, -8, -5, -2]) p.cell(x, h, z, B.SandstoneCarving)
    if (Math.abs(x) >= 3) p.box(x, h + 2, -12, x, h + 2, -2, B.OxidizedCopper)
  }
  for (const side of [-1, 1]) {
    const wall = side * 5
    p.box(wall, 1, -12, wall, 4, -2, B.AmberClay)
    p.place(abbeyLancets, [wall, 1, -9], { panes: [B.VioletAbbeyWindow, B.TealAbbeyWindow, B.AmberAbbeyWindow], height: 3 }, 1)
    p.box(wall, 1, -5, wall, 3, -4, B.Air)
    for (const z of [-6, -3]) {
      p.box(wall + side, 1, z, wall + side, 3, z, B.SandstoneAshlar)
      p.cell(wall + side, 4, z, B.CarvedKeystone)
    }
    p.box(wall + side, 4, -5, wall + side, 4, -4, B.SunstoneBrick)
    p.cell(wall + side, 5, -5, B.BronzeMedallion)
    p.cell(side * 4, 4, -7, B.AcaciaBoards)
    p.cell(side * 4, 3, -7, B.HangingLantern)
    p.cell(wall, 2, -6, B.AmberAbbeyWindow + (p.rotation + 1) % 2)
  }
  for (const x of [-4, 4]) p.box(x, 2, -2, x, 3, -2, B.TealAbbeyWindow + p.rotation % 2)
  for (let x = -2; x <= 2; x++) {
    p.box(x, 2, -2, x, 4, -2, B.BlueCeramic)
    p.cell(x, 4 - Math.abs(x), -2, B.BrassPanel)
  }
  p.cell(0, 3, -2, B.BronzeMedallion)
  p.box(-2, 5, -2, 2, 5, -2, B.MarbleFrieze)
  p.box(-4, 0, -11, 4, 0, -3, B.Terrazzo)
  p.box(-3, 0, -7, 3, 0, -5, B.BlueCeramic)
  p.box(-2, 0, -6, 2, 0, -6, B.IvoryTile)
  p.box(0, 0, -10, 0, 0, -3, B.CompassMosaic)
  p.bed(-3, 1, -3, 2)
  p.place(table, [2, 1, -3], { kind: 'charts', length: 2 })
  p.cell(3, 2, -3, B.PotionBottles)
  p.cell(2, 1, -4, B.WickerStool)
  p.workspot('study', 1, -3, [2, -3], 1)
  p.workspot('watch', -7, -4, [-9, 1], 1)
  p.box(-4, 1, -8, 4, 4, -8, B.Bookcase)
  p.box(-4, 4, -8, 4, 4, -8, B.MarbleFrieze)
  for (const x of [-4, 0, 4]) {
    p.box(x, 1, -8, x, 3, -8, B.WoodPaneling)
    p.cell(x, 3, -8, B.CopperGrille)
  }
  const facing = (2 + p.rotation) % 4
  p.cell(cabinet, 1, -8, shelf.stateId(facing, false, false))
  p.cell(cabinet, 2, -8, shelf.stateId(facing, false, true))
  p.cell(cabinet, 3, -8, B.BronzeMedallion)
  p.cell(0, 5, -8, B.QuartzLantern)
  p.place(abbeyLancets, [0, 2, -12], { panes: [B.TealAbbeyWindow, B.VioletAbbeyWindow, B.AmberAbbeyWindow], height: 4 })
  p.cell(-cabinet, 1, -10, B.FreightCrate)
  p.cell(-cabinet, 2, -10, B.CeramicJug)
  p.cell(0, 2, -11, B.CopperLantern)
  p.treasure(cabinet, 1, -11, [{ id: Item.Sunprism, count: 6 }, { id: Item.CopperIngot, count: 4 }])
}
