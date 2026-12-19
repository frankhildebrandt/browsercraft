import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { Side, turned } from '../../drawing/bearings'
import { sculpt } from '../../drawing/sculpt'
import { BULB, LANDING, RING, fromBulb, radial } from './plan'

/** The flat back wall that carries the picture, and the radius of the picture. */
const SCREEN = { z: BULB.z - 5, radius: 5.4 } as const

/** Africa, Europe and Arabia the right way up: land, ice and open sea. */
const globe = [
  '  sssss  ',
  ' ~##~### ',
  '~##~~####',
  '~#####~##',
  '~######~~',
  '~~~###~~~',
  '~~~##~#~~',
  ' ~~##~~~ ',
  '  sssss  ',
]
const tints: Readonly<Record<string, number>> = { s: B.Snow, '#': B.GreenCeramic, '~': B.BlueCeramic }

/** The earth as a pinhole camera shows it, upside down and the wrong way round, in front of dark space. */
const earth = (x: number, y: number) => tints[globe[y - RING.y + 4]?.[4 - x]] ?? B.PolishedObsidian

/** Rows of steps between the landing and the lower floor at the picture. */
const STEPS = 2
const floorAt = (z: number) => BULB.floor - Math.min(STEPS, Math.max(0, LANDING - z))

/** Dark plates with eight silver seams running from the pupil to the nerve. */
function shell(x: number, y: number, z: number) {
  const eighth = Math.atan2(x, y - RING.y) * 4 / Math.PI
  if (Math.abs(eighth - Math.round(eighth)) < .14) return z % 3 === 0 ? B.LitLeyRune : B.SilverRelief
  return z % 4 === 0 ? B.BlackfrostIron : B.PolishedObsidian
}

/** A hollow ball behind the pupil; its floor leads down to the picture, so that nothing hides the lower rim. */
export function bulb(p: PrefabBuilder) {
  const { radius, z } = BULB, { y } = RING, tread = turned(p, B.CryptStairs, Side.front)
  sculpt(p, [-radius, y - radius, z - radius], [radius, y + radius, RING.z - 2], (x, cy, cz) => {
    const r = fromBulb(x, cy, cz)
    if (r >= radius + .5) return
    if (cz === SCREEN.z && radial(x, cy) <= SCREEN.radius) return earth(x, cy)
    if (r >= radius - .7 || cz < SCREEN.z) return shell(x, cy, cz)
    const floor = floorAt(cz)
    if (cy === floor + 1 && cz < LANDING && cz >= LANDING - STEPS) return tread
    if (cy > floor) return B.Air
    return cy === floor ? (Math.abs(x) + Math.abs(cz)) % 2 ? B.SlateMosaic : B.RunePavement : B.CryptMasonry
  })
}

/**
 * Where the picture is watched: lamps under the ceiling and at the foot of the wall light it from the front, a lantern
 * stands at each side, and two low benches face the lens.
 */
export function viewingFloor(p: PrefabBuilder) {
  const y = BULB.floor + 1
  for (const [x, rise, gap] of [[-3, 5, 2], [0, 6, 2], [3, 5, 2], [-4, -5, 1], [4, -5, 1]]) {
    p.cell(x, RING.y + rise, SCREEN.z + gap, B.FrostBeacon)
  }
  for (const x of [-5, 5]) p.cell(x, y, BULB.z, B.QuartzLantern)
  for (const x of [-3, 3]) p.cell(x, y, RING.z - 4, B.UpholsteredBench)
  for (const x of [-2, 2]) p.box(x, y, LANDING + 1, x, y, LANDING + 4, B.IronFence)
  p.box(-1, y, LANDING + 5, 1, y, LANDING + 5, B.IronFence)
}
