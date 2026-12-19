import { Block as B, Item } from '../../../../block-ids'
import { resonanceBowlId } from '../../../../../blocks/families/resonance-bowl'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { eachInDisc } from '../../drawing/disc'
import { ivory } from './plan'

export const CHAMBER_FLOOR = -10
const ROOM = 7
const WALL = 8
const SPRINGING = -5
const pilasters = Array.from({ length: 8 }, (_, i) => (i + .5) / 8 * Math.PI * 2)
const bowls = [[-5, -1], [5, 1], [-3, 4]] as const

const resonators = { Stimmgabel: fork, Orgelpfeifen: pipes, Schwebestein: floatingStone }

/** A round vault under the stage whose air shaft ends in the grille above. */
export function chamber(p: PrefabBuilder, stone: number, resonator: keyof typeof resonators) {
  eachInDisc(WALL, (x, z) => {
    const distance = Math.hypot(x, z)
    p.box(x, CHAMBER_FLOOR - 1, z, x, -1, z, stone)
    if (distance > ROOM) return
    p.box(x, CHAMBER_FLOOR + 1, z, x, SPRINGING + Math.floor(3.2 * Math.sqrt(1 - (distance / (ROOM + .1)) ** 2)), z, B.Air)
    p.cell(x, CHAMBER_FLOOR, z, Math.round(distance) % 2 ? ivory : stone)
    if (distance > 2 && distance < 3.4) basin(p, x, z)
  })
  for (const angle of pilasters) {
    const x = Math.round(ROOM * Math.sin(angle)), z = Math.round(ROOM * Math.cos(angle))
    p.box(x, CHAMBER_FLOOR + 1, z, x, SPRINGING, z, ivory)
    p.cell(x, CHAMBER_FLOOR + 4, z, B.QuartzLantern)
  }
  p.box(0, -1, 0, 0, -1, 0, B.Air)
  for (const [x, z] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) p.cell(x, 0, z, B.CopperGrille)
  resonators[resonator](p)
  for (const [pitch, [x, z]] of bowls.entries()) {
    p.cell(x, CHAMBER_FLOOR + 1, z, B.ArcadePier)
    p.cell(x, CHAMBER_FLOOR + 2, z, resonanceBowlId(pitch as 0 | 1 | 2, true))
  }
  p.treasure(0, CHAMBER_FLOOR + 1, 6, [{ id: Item.Opal, count: 2 }, { id: Item.Crystal, count: 5 },
    { id: Item.SilverIngot, count: 4 }, { id: B.MoonIvory, count: 12 }])
}

/** One cell of the water ring; light rises from below it on the four axes. */
function basin(p: PrefabBuilder, x: number, z: number) {
  p.cell(x, CHAMBER_FLOOR - 1, z, x && z ? ivory : B.FrostBeacon)
  p.cell(x, CHAMBER_FLOOR, z, B.Water)
}

/** Two prongs of quartz around a light that only the stone can hear. */
function fork(p: PrefabBuilder) {
  const y = CHAMBER_FLOOR + 1
  p.box(-1, y, 0, 1, y, 0, ivory)
  for (const x of [-1, 1]) p.box(x, y + 1, 0, x, y + 5, 0, B.QuartzPillar)
  p.cell(0, y + 1, 0, B.FrostBeacon)
}

/** Slender pillars of different length on one foot. */
function pipes(p: PrefabBuilder) {
  const y = CHAMBER_FLOOR + 1
  for (const [x, z, height] of [[0, -1, 6], [-1, 0, 4], [1, 0, 5], [0, 1, 2]]) p.box(x, y, z, x, y + height - 1, z, B.QuartzPillar)
  p.box(0, y, 0, 0, y + 1, 0, B.FrostBeacon)
}

/** A heavy stone on a chain, a hand's breadth above its own basin. */
function floatingStone(p: PrefabBuilder) {
  const y = CHAMBER_FLOOR + 2
  p.box(0, y + 3, 0, 0, -1, 0, B.AnchorChain)
  p.box(0, y, 0, 0, y + 2, 0, ivory)
  p.box(-1, y + 1, -1, 1, y + 1, 1, ivory)
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p.cell(x, y + 1, z, B.FrostBeacon)
}
