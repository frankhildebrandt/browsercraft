import { Block as B } from '../../../../block-ids'
import type { Vec3 } from '../../../../grid'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { eachInDisc } from '../../drawing/disc'
import { RED } from './livery'
import { HULL, cellsAround, heading, lengthOf, locate, stern } from './plan'

const FIN = { root: 8, tip: 2, reach: 6 } as const
const finAngles = [Math.PI / 2, -.7, Math.PI + .7]
const BELL = { length: 4, throat: .9, mouth: 2.1, orbit: 2.4 } as const
const bellAngles = [Math.PI / 2, Math.PI / 2 + Math.PI * 2 / 3, Math.PI / 2 - Math.PI * 2 / 3]

/** Share of an offset that points along an angle, and how far it strays from that angle's plane. */
function spoke([, y, z]: Vec3, angle: number) {
  return { out: y * Math.sin(angle) + z * Math.cos(angle), aside: Math.abs(y * Math.cos(angle) - z * Math.sin(angle)) }
}

/** Three swept fins; the lower two carry the stern, a rescue light still burns on the upper one. */
export function fins(p: PrefabBuilder) {
  const length = lengthOf(stern)
  let tip = stern.far
  for (const cell of cellsAround(stern, HULL + FIN.reach)) {
    const { along, offset } = locate(stern, cell), share = (along - length + FIN.root) / (FIN.root + FIN.tip)
    if (share < 0 || share > 1) continue
    for (const angle of finAngles) {
      const { out, aside } = spoke(offset, angle), edge = HULL + FIN.reach * share
      if (aside > .6 || out < HULL - .6 || out > edge || out < HULL + FIN.reach * (share - .62) * 1.6) continue
      p.cell(...cell, out > edge - 1.2 ? B.WhiteStrake : RED)
      if (cell[1] > tip[1]) tip = cell
    }
  }
  p.cell(tip[0], tip[1] + 1, tip[2], B.LitCoastLens)
}

/** A scorched end plate and the bells still bolted to it. */
export function engines(p: PrefabBuilder, remaining: number) {
  const length = lengthOf(stern), axis = heading(stern)
  for (const cell of cellsAround(stern, HULL + BELL.length)) {
    const { along, offset, distance } = locate(stern, cell), behind = along - length
    if (behind > -1 && behind <= .4 && distance <= HULL - .4) p.cell(...cell, B.BoilerShell)
    if (behind <= .4 || behind > BELL.length) continue
    for (const angle of bellAngles.slice(0, remaining)) {
      const gap = Math.hypot(offset[1] - BELL.orbit * Math.sin(angle), offset[2] - BELL.orbit * Math.cos(angle))
      const radius = BELL.throat + (BELL.mouth - BELL.throat) * behind / BELL.length
      if (gap <= radius && (gap > radius - 1.4 || behind < 1.4)) p.cell(...cell, behind > 3 ? B.BeatenCopper : B.EngineCasting)
    }
  }
  const tip = stern.far.map((v, i) => Math.round(v + axis[i])) as Vec3
  p.cell(...tip, B.LitGlassworksFlue)
}

/** Half widths of a lost bell from its throat to its mouth. */
const lostRows = [1, 1, 1, 2, 2] as const

/** A bell torn off on impact lies on its side, rests on the highest ground below it and shows its copper mouth. */
export function lostBell(p: PrefabBuilder, x: number, z: number) {
  const axis = Math.max(...lostRows.map((radius, row) => p.ground(x, z + row) + 1 + radius))
  for (const [row, radius] of lostRows.entries()) eachInDisc(radius, (dx, dy) => {
    if (Math.hypot(dx, dy) < radius - (row < lostRows.length - 1 ? .7 : 0)) return
    p.cell(x + dx, axis + dy, z + row, row > 2 ? B.BeatenCopper : B.EngineCasting)
  })
}
