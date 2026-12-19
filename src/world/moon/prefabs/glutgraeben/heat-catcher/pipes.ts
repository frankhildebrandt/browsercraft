import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { Side, turned } from '../../drawing/bearings'
import { limb, type Joint } from '../limb'
import { BORE, HALL } from './plan'

interface Main { readonly axis: readonly Point[]; readonly collars: readonly Collar[] }
type Point = readonly [x: number, y: number, z: number]
/** Where a flange sits and the axis the pipe follows there. */
type Collar = readonly [...Point, axis: 'x' | 'y' | 'z']

/** Axes run between the blocks, which gives a round section four blocks across. */
const RADIUS = 1.7

/** Two mains bend from the hall down into the bore, a third arches over the crew's path into the ground. */
const mains: readonly Main[] = [
  { axis: [[HALL.west, 3.5, -2.5], [-13.5, 3.5, -2.5], [-15, 3.5, -1.5], [-15.5, 3.5, 0], [-15.5, 3.5, 4], [-15.5, 2.5, 6.5], [-15.5, 0, 7.5], [-15.5, -6, 7.5]],
    collars: [[-12, 3.5, -2.5, 'x'], [-15.5, 3.5, 1, 'z'], [-15.5, -3, 7.5, 'y']] },
  { axis: [[-8.5, 3.5, 3], [-8.5, 4, 5.5], [-9.5, 5.5, 8], [-10.8, 5.5, 10.2], [-11.5, 3.5, 11.5], [-11.5, -6, 11.5]],
    collars: [[-8.5, 3.5, 4, 'z'], [-11.5, 1, 11.5, 'y'], [-11.5, -4, 11.5, 'y']] },
  { axis: [[2.5, 7, -2.5], [2.5, 11, -1], [1.5, 12.5, 3], [.5, 12.5, 8], [.5, 11.3, 11], [.5, 8.5, 12.5], [.5, -1, 12.5]],
    collars: [[.5, 6, 12.5, 'y'], [.5, 1, 12.5, 'y']] },
]

/** A square shaft with hot rock at the bottom; everything that dives into it is lit from below. */
export function bore(p: PrefabBuilder) {
  const { x, z, half, depth } = BORE, rim = half + 1
  p.box(x - rim, -depth, z - rim, x + rim, 0, z + rim, B.IronCasement)
  p.box(x - half, 1 - depth, z - half, x + half, 0, z + half, B.Air)
  p.box(x - half, -depth, z - half, x + half, -depth, z + half, B.Emberstone)
  for (const [dx, dz] of [[-4, 1], [3, -3], [0, 0]]) p.cell(x + dx, 1 - depth, z + dz, B.LitCoastLens)
  for (const side of [-rim, rim]) {
    p.box(x + side, 1, z - rim, x + side, 1, z + rim, B.IronFence)
    p.box(x - rim, 1, z + side, x + rim, 1, z + side, B.IronFence)
  }
  climb(p)
}

/** The ladder on the front wall of the bore, with a lit gap in the fence above it. */
function climb(p: PrefabBuilder) {
  const { x, z, half, depth } = BORE, column = x - 3, rim = z + half + 1
  p.box(column, 1 - depth, rim - 1, column, 0, rim - 1, turned(p, B.IronLadder, Side.front))
  p.cell(column, 1, rim, B.Air)
  p.cell(column - 1, 2, rim, B.CopperLantern)
}

/** Thick insulated pipes, bolted together at bright flanges. */
export function pipework(p: PrefabBuilder, finish: number) {
  for (const { axis, collars } of mains) {
    limb(p, axis.map((at): Joint => [...at, RADIUS]), finish)
    for (const collar of collars) flange(p, collar)
  }
  trestle(p, -15.5, 3)
  stores(p)
}

/** A round collar six blocks across that stands a block proud of the pipe. */
function flange(p: PrefabBuilder, [x, y, z, axis]: Collar) {
  for (const [wide, high] of [[2.5, 1.5], [1.5, 2.5]]) {
    const dx = axis === 'x' ? 0 : wide, dy = axis === 'y' ? 0 : high, dz = axis === 'z' ? 0 : axis === 'x' ? wide : high
    p.box(x - dx, y - dy, z - dz, x + dx, y + dy, z + dz, B.IronCasement)
  }
}

/** Crates fill the corner between the bends to the height of a step, so that nobody gets stuck behind the pipes. */
const stores = (p: PrefabBuilder) => p.box(-14, 1, -1, -13, 3, 0, B.FreightCrate)

/** A timber trestle under a pipe that had started to sag. */
function trestle(p: PrefabBuilder, x: number, z: number) {
  for (const side of [-2.5, 2.5]) p.box(x + side, 1, z, x + side, 5, z, B.TarredTimber)
  for (const y of [1, 6]) p.box(x - 2.5, y, z, x + 2.5, y, z, B.TarredTimber)
}
