import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { Side, turned } from '../../drawing/bearings'
import { SHAFT } from './plan'

/** Steps on one side of the shaft between two corner landings. */
const FLIGHT = 2 * SHAFT - 3
/** Quarter turns that carry each flight to the next side of the shaft. */
const turns = [0, 3, 2, 1] as const

type Flight = { readonly steps: number; readonly last: boolean }

/** A square stair round the heat pipe, from the deck down to the gallery. Four flights make one turn. */
export function descent(p: PrefabBuilder, floor: number) {
  for (let flight = 0, y = 0; y > floor; flight++) {
    const steps = Math.min(FLIGHT, y - floor)
    const last = y - steps === floor
    p.place(side, [0, y, 0], { steps, last }, turns[flight % 4])
    y -= steps
  }
  opening(p)
}

/** One flight along positive X, walked towards negative Z, with its outer string and rail. */
function side(p: PrefabBuilder, { steps, last }: Flight) {
  const start = SHAFT - 2, inner = SHAFT - 1, string = SHAFT + 1
  for (let step = 0; step < steps; step++) {
    const z = start - step
    p.box(inner, -step - 1, z, SHAFT, -step - 1, z, B.ScorchedKeystone)
    p.box(inner, -step, z, SHAFT, -step, z, turned(p, B.BasaltStairs, Side.front))
    p.box(string, -step - 1, z, string, -step, z, B.BlackfrostIron)
    p.cell(string, 1 - step, z, B.IronFence)
  }
  if (last) return
  p.box(inner, -steps, -SHAFT, SHAFT, -steps, 1 - SHAFT, B.BasaltBricks)
  p.box(string, -steps, -string, string, -steps, 1 - SHAFT, B.BlackfrostIron)
  p.box(string, 1 - steps, -string, string, 1 - steps, 1 - SHAFT, B.IronFence)
  p.box(inner, -steps, -string, SHAFT, -steps, -string, B.BlackfrostIron)
  p.box(inner, 1 - steps, -string, SHAFT, 1 - steps, -string, B.IronFence)
}

/** Open the deck above the first flight and fence the three sides nobody enters from. */
function opening(p: PrefabBuilder) {
  const end = -SHAFT
  p.box(SHAFT - 1, 0, end, SHAFT, 0, SHAFT - 3, B.Air)
  p.box(SHAFT + 1, 1, end - 1, SHAFT + 1, 1, SHAFT - 2, B.IronFence)
  p.box(SHAFT - 1, 1, end - 1, SHAFT, 1, end - 1, B.IronFence)
  p.box(SHAFT - 2, 1, end, SHAFT - 2, 1, end + 1, B.IronFence)
}

/** The pipe that draws heat from the embers to the crucible, glowing through its grilles. */
export function heatPipe(p: PrefabBuilder, floor: number, melt: number) {
  const foot = floor - 2
  p.box(-1, foot, -2, 1, -1, 2, B.BoilerShell)
  p.box(-2, foot, -1, 2, -1, 1, B.BoilerShell)
  p.box(-1, foot, -1, 1, -1, 1, B.Air)
  for (let y = -3; y > floor; y -= 4) {
    p.box(-1, y, 0, 1, y, 0, melt)
    p.box(0, y, -1, 0, y, 1, melt)
    for (const x of [-2, 2]) p.cell(x, y, 0, B.CopperGrille)
    for (const z of [-2, 2]) p.cell(0, y, z, B.CopperGrille)
    p.box(-1, y - 2, -2, 1, y - 2, 2, B.BeatenCopper)
    p.box(-2, y - 2, -1, 2, y - 2, 1, B.BeatenCopper)
  }
}
