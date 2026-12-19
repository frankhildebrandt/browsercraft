import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { Side, turned } from '../../drawing/bearings'
import { column, eachColumn } from '../../drawing/sculpt'
import { layerAt, SHAFT, SHELF, vault } from './plan'

const { stair, wall, flight, flights } = SHAFT

/** Flights in the order of the descent. `along` runs downhill, `reach` is the distance from the shaft's axis. */
const runs = [
  { at: (along: number, reach: number) => [along, reach], rise: Side.left },
  { at: (along: number, reach: number) => [reach, -along], rise: Side.front },
  { at: (along: number, reach: number) => [-along, -reach], rise: Side.right },
  { at: (along: number, reach: number) => [-reach, along], rise: Side.back },
] as const

/** The middle of every landing as [x, feet, z], from the rim down to the shelf at the lake. */
export const landings = Array.from({ length: flights + 1 }, (_, turn) => {
  const [x, z] = runs[turn % 4].at(-stair, stair)
  return { x, z, feet: 1 - turn * flight }
})

/** A lined shaft through the layers of the ice, braced with steel at every landing. */
export function shaft(p: PrefabBuilder, steel: number) {
  eachColumn(wall, (x, z) => {
    const lining = Math.max(Math.abs(x), Math.abs(z)) === wall, corner = Math.abs(x) === wall && Math.abs(z) === wall
    const end = (vault(x, z) ?? SHELF) + 1
    column(p, x, z, end, 0, y => {
      if (!lining) return B.Air
      return corner ? B.HullPlate : y % flight === 0 ? steel : layerAt(-y)
    })
    if (corner) p.box(x, SHELF, z, x, end, z, B.HullPlate)
  })
}

/** Steel flights along the lining down to the shelf. In the open hollow they hang on guarded side beams. */
export function descent(p: PrefabBuilder, steel: number) {
  for (const { x, z, feet } of landings) {
    p.cell(x, feet - 1, z, B.SteelGrating)
    p.cell(Math.sign(x) * wall, feet + 2, z, B.Glow)
  }
  for (let turn = 0; turn < flights; turn++) for (let step = 0; step < flight; step++) {
    const { at, rise } = runs[turn % 4], y = -turn * flight - step
    const [x, z] = at(step - 2, stair), [ox, oz] = at(step - 2, wall)
    p.cell(x, y, z, turned(p, B.StoneStairs, rise))
    if (y > (vault(ox, oz) ?? SHELF)) continue
    p.cell(ox, y, oz, steel)
    p.cell(ox, y + 1, oz, B.IronFence)
  }
}

/** A ledge off the last landing but one, without a rail: from here whale and chest lie in view at once. */
export function lookout(p: PrefabBuilder) {
  const { x, z, feet } = landings[flights - 1]
  p.box(x - 1, feet - 1, z - 1, x, feet - 1, z - 1, B.SteelGrating)
  p.box(x - 1, feet, z - 1, x, feet + 2, z - 1, B.Air)
}

/** The drill string from the derrick down to the bit, which stopped a hand's breadth above the lake. */
export function drillString(p: PrefabBuilder, top: number) {
  p.box(0, SHELF + 3, 0, 0, top, 0, B.EngineCasting)
  for (let y = top; y > SHELF + 4; y -= 6) p.cell(0, y, 0, B.FunnelPlate)
  p.box(-1, SHELF + 3, 0, 1, SHELF + 3, 0, B.BoilerShell)
  p.box(0, SHELF + 3, -1, 0, SHELF + 3, 1, B.BoilerShell)
  p.cell(0, SHELF + 2, 0, B.BoilerShell)
}
