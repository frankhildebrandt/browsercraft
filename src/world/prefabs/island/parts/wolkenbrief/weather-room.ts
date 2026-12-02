import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { landwardSteps } from '../signal-station/quarters'
import { weatherStations } from './instruments'

/** The central hut stands on a granite outcrop; leave the projecting terraces open underneath. */
export function weatherRoom(p: PrefabBuilder) {
  for (let z = -9; z <= 9; z++) for (let x = -10; x <= 10; x++) {
    const d = Math.hypot((x + .8 * Math.sin(z)) / 9.5, (z + 1.8) / (z < -2 ? 7.8 : 11))
    const top = Math.floor(2.6 - 24 * Math.max(0, d - .49) ** 1.3 + .8 * Math.cos(x * 1.4 + z))
    const ground = p.ground(x, z)
    if (top < ground) continue
    p.box(x, ground, z, x, top, z, B.Granite)
    p.cell(x, top, z, top >= 1 && (x + z) % 4 !== 0 ? B.SnowyGranite : B.BlueSlate)
    if (top - ground > 5) p.cell(x, top - 4, z, B.Shale)
  }
  for (const x of [-4, 4]) for (const z of [-6, 3]) {
    p.post(x, 1, z, B.GraniteColumn)
    p.box(x - 1, 1, z, x + 1, 1, z, B.GraniteAshlar)
  }
  p.box(-5, 2, -7, 5, 2, 4, B.LimestoneAshlar)
  p.box(-5, 3, -7, 5, 3, 4, B.LarchParquet)
  p.box(-5, 4, -7, 5, 8, 4, B.LimestoneAshlar)
  p.box(-4, 4, -6, 4, 8, 3, B.Air)
  for (const side of [-1, 1]) {
    for (const z of [-5, -1, 2]) {
      p.box(side * 5, 5, z, side * 5, 7, z + 1, B.IronWindow + (p.rotation + 1) % 2)
    }
    p.box(side * 4, 5, 4, side * 2, 7, 4, B.CopperWindow + p.rotation % 2)
    p.box(side * 5, 4, -7, side * 5, 8, -7, B.GraniteAshlar)
    p.box(side * 5, 4, 4, side * 5, 8, 4, B.GraniteAshlar)
    p.cell(side * 2, 7, 5, B.CopperLantern)
  }
  for (const z of [-7, 4]) {
    p.box(-5, 8, z, 5, 8, z, B.StormCopper)
    for (const x of [-4, -2, 0, 2, 4]) p.cell(x, 8, z, B.BrassPanel)
  }
  for (const x of [-3, 0, 3]) {
    p.box(x, 5, -7, x + 1, 7, -7, B.CopperWindow + p.rotation % 2)
  }
  p.box(-2, 7, 5, 2, 7, 5, B.OxidizedCopper)
  p.box(-2, 7, 6, 2, 7, 6, B.CopperRoof + p.rotation)
  p.box(-1, 4, 4, 1, 6, 4, B.Air)
  p.box(-5, 4, -3, -5, 6, -2, B.Air)
  p.box(-4, 4, -6, -2, 4, -5, B.WoodPaneling)
  p.cell(...weatherStations.desk, B.WeatherPress)
  p.cell(-4, 5, -5, B.ScrollCase)
  p.cell(-2, 5, -6, B.PotionBottles)
  p.cell(-4, 4, 1, B.Bookcase)
  p.cell(-4, 5, 1, B.Bookcase)
  p.cell(-3, 4, 2, B.WoodenSeat)
  p.cell(-3, 4, 0, B.DiningTable)
  p.cell(-3, 5, 0, B.CeramicJug)
  p.cell(3, 4, -5, B.Furnace)
  p.cell(3, 5, -5, B.TinPlate)
  p.cell(0, 6, -7, B.CompassMosaic)
  p.cell(-3, 7, -6, B.CopperLantern)
  p.workspot('study', -3, -4, [-3, -5], 4)
  p.box(-2, 3, 5, 2, 3, 6, B.GraniteAshlar)
  p.place(landwardSteps, [0, 3, 6], { run: 1, drop: 18 })
}

/** Open the upper floor above the stair before laying the six ascending treads. */
export function innerStair(p: PrefabBuilder) {
  for (let step = 0; step < 6; step++) {
    const z = 2 - step, y = 4 + step
    p.box(1, y + 1, z, 2, y + 3, z, B.Air)
    if (step > 0) p.box(1, 4, z, 2, y - 1, z, B.WoodPaneling)
    p.box(1, y, z, 2, y, z, B.OakStairs + (p.rotation + 2) % 4)
  }
}
