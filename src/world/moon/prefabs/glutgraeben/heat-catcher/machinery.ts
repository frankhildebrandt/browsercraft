import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { HALL } from './plan'

/** The turbine fills the middle of the hall: a ribbed drum with a glass slot over its glowing rotor. */
const TURBINE = { from: -4, to: 4, z: -4, height: 3 } as const
const bands = [TURBINE.from, TURBINE.from + 4, TURBINE.to]

export function turbine(p: PrefabBuilder) {
  const { from, to, z, height } = TURBINE
  p.box(from, 1, z - 1, to + 1, 1, z + 1, B.HullPlate)
  drum(p, from, to, B.EngineCasting)
  for (const x of bands) drum(p, x, x, B.BrassPanel)
  for (const x of [from + 2, to - 2]) {
    p.box(x - 1, height, z, x + 1, height, z, B.LitBoilerFurnace)
    p.box(x - 1, height, z + 2, x + 1, height, z + 2, B.CopperGrille)
    p.box(x - 1, height, z + 1, x + 1, height, z + 1, B.Air)
  }
  p.box(to + 1, height, z, HALL.east - 1, height, z, B.IronCasement)
}

function drum(p: PrefabBuilder, from: number, to: number, block: number) {
  const { z, height: y } = TURBINE
  p.box(from, y - 1, z - 2, to, y + 1, z + 2, block)
  p.box(from, y - 2, z - 1, to, y + 2, z + 1, block)
}

/** Two fire-tube boilers at the western end feed the drum through a copper bend. */
export function boilers(p: PrefabBuilder) {
  for (const z of [-5, -1]) {
    p.box(-9, 1, z - 1, -7, 3, z + 1, B.BoilerShell)
    p.box(-9, 2, z - 1, -7, 2, z + 1, B.IronCasement)
    p.box(-8, 4, z - 1, -8, 4, z + 1, B.BeatenCopper)
    p.cell(-7, 1, z, B.LitBoilerFurnace)
    p.cell(-7, 3, z, B.StaircaseClock)
  }
  p.box(-8, 5, -5, -8, 5, -1, B.BeatenCopper)
  p.box(-8, 5, -4, -4, 5, -4, B.BeatenCopper)
}

/** Dials, valves and Tamo's tools along the window side. */
export function workbench(p: PrefabBuilder) {
  p.box(2, 1, 2, 5, 1, 2, B.TinPlate)
  p.cell(2, 2, 2, B.WeatherGlass)
  p.cell(4, 2, 2, B.Binnacle)
  p.cell(5, 2, 2, B.CopperLantern)
  p.box(5, 1, 0, 5, 3, 0, B.SluiceSeal)
  p.cell(5, 2, 0, B.StaircaseClock)
  p.cell(5, 1, 1, B.RopeCoil)
  p.cell(0, 1, 2, B.FreightCrate)
}
