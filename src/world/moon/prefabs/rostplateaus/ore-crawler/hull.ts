import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { pane, Side, turned } from '../../drawing/bearings'
import { sculpt } from '../../drawing/sculpt'
import { BOW, BULKHEADS, DECK, HULL, LOWER, ROOF, STERN, UPPER, type Paint } from './plan'
import { isDrop, type TiltedBuilder } from './tilted-builder'

const QUARTERS_END = BULKHEADS[0]
const FRAME = 4

/** Painted plates between dark frames; storms have scoured some of them down to bare metal. */
const plating = (site: IslandPrefab, { plate, stripe }: Paint) => (y: number, z: number, line: number) =>
  z !== STERN && (z - STERN) % FRAME === 0 ? B.EngineCasting : y === line ? stripe
    : site.roll(80 + y, z >> 1) < .08 ? B.TinPlate : plate

/** The lower hull between the tracks: belly, floor, side walls and three bulkheads with doorways. */
export function lowerHull(p: TiltedBuilder, site: IslandPrefab, paint: Paint) {
  const skin = plating(site, paint)
  p.box(-4, 2, STERN + 1, 4, LOWER - 1, BOW - 1, B.BoilerShell)
  sculpt(p, [-HULL, LOWER, STERN], [HULL, UPPER - 1, BOW], (x, y, z) => {
    if (y === LOWER) return Math.abs(x) < 2 ? B.SteelGrating : B.EngineCasting
    const end = z === STERN || z === BOW
    if (Math.abs(x) === HULL || end) return skin(y, z, UPPER - 2)
    return z === BULKHEADS[0] || z === BULKHEADS[1] ? B.TinPlate : B.Air
  })
  for (const z of [STERN, ...BULKHEADS, BOW]) p.box(-1, LOWER + 1, z, 1, LOWER + 3, z, B.Air)
  treads(p, [-1, 1], LOWER, [STERN, BOW])
  for (const z of [-6, -2, 6, 13]) for (const x of [-HULL, HULL]) p.cell(x, LOWER + 3, z, pane(p, B.Porthole, true))
}

/** The wide upper deck rests on brackets above the tracks; its rear half is the crew's quarters. */
export function upperDeck(p: TiltedBuilder, site: IslandPrefab, paint: Paint) {
  const skin = plating(site, paint)
  p.box(-DECK, UPPER, STERN, DECK, UPPER, BOW, B.EngineCasting)
  p.box(-DECK + 1, UPPER, STERN + 1, DECK - 1, UPPER, QUARTERS_END - 1, B.PineDeck)
  for (let z = STERN; z <= BOW; z += FRAME) for (const side of [-1, 1]) {
    p.box(side * (HULL + 1), UPPER - 2, z, side * (HULL + 1), UPPER - 1, z, B.EngineCasting)
    p.cell(side * DECK, UPPER - 1, z, B.EngineCasting)
  }
  sculpt(p, [-DECK, UPPER + 1, STERN], [DECK, ROOF, QUARTERS_END], (x, y, z) => {
    if (y === ROOF) return Math.abs(x) === DECK ? undefined : skin(y, z, 0)
    return Math.abs(x) === DECK || z === STERN || z === QUARTERS_END ? skin(y, z, UPPER + 1) : B.Air
  })
  for (const z of [-6, -5, -2, -1]) for (const x of [-DECK, DECK]) p.cell(x, UPPER + 3, z, pane(p, B.PromenadeWindow, true))
  for (const x of [-5, -4, 0, 4, 5]) p.cell(x, UPPER + 3, STERN, pane(p, B.PromenadeWindow))
  for (const x of [-DECK, DECK]) p.box(x, UPPER + 1, STERN, x, ROOF - 1, STERN, B.EngineCasting)
  treads(p, [-6, 6], UPPER, [STERN, BULKHEADS[1] - 1])
  p.box(4, UPPER + 1, QUARTERS_END, 5, UPPER + 3, QUARTERS_END, B.Air)
  for (const side of [-1, 1]) p.box(side * DECK, UPPER + 1, QUARTERS_END + 1, side * DECK, UPPER + 1, BULKHEADS[1], B.IronBridgeGuard)
}

/** Half-height treads along a floor wherever the tilt drops it by a block. */
export function treads(p: TiltedBuilder, [x0, x1]: readonly [number, number], floor: number, [z0, z1]: readonly [number, number]) {
  for (let z = z0; z <= z1; z++) if (isDrop(z)) p.box(x0, floor + 1, z, x1, floor + 1, z, B.GraphiteHalf)
}

/** The tail gate hangs open as a ramp down to the plateau. */
export function tailGate(p: PrefabBuilder) {
  for (let drop = 0; drop < LOWER; drop++) {
    const z = STERN - 1 - drop, y = LOWER - drop
    p.box(-1, y, z, 1, y, z, turned(p, B.GraphiteStairs, Side.front))
    for (const x of [-2, 2]) p.cell(x, y, z, B.FunnelPlate)
    if (drop % 2 === 0) for (const x of [-2, 2]) p.box(x, 0, z, x, y - 1, z, B.EngineCasting)
  }
  p.access(0, STERN - 1 - LOWER)
}
