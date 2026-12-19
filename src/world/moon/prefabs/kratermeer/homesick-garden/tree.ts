import { Block as B } from '../../../../block-ids'
import type { Vec3 } from '../../../../grid'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import { line } from '../../drawing/line'
import { underGlass } from './dome'

interface GardenTree {
  readonly log: number
  readonly leaves: number
  /** Half width and half height of the crown, and the height of its middle. */
  readonly crown: readonly [reach: number, rise: number, middle: number]
}

export const trees = {
  Ahorn: { log: B.MapleLog, leaves: B.MapleLeaves, crown: [4.2, 2.7, 6.6] },
  Birke: { log: B.BirchLog, leaves: B.BirchLeaves, crown: [2.9, 3.4, 7] },
  Apfelbaum: { log: B.Log, leaves: B.Leaves, crown: [4.8, 1.9, 5.8] },
} satisfies Record<string, GardenTree>

const ROOT = { x: -1, z: -2 } as const
/** Ends of the boughs as offsets from the trunk: over the beds, the path and the lawn, but never over the pond. */
const boughs = [[-3, 1], [2, 2], [-1, -3]] as const

/** How much the outline of the crown frays; more than this would cut single leaves loose from it. */
const FRAY = .14

/** A tree grown up to the glass: a trunk, a ragged crown and three boughs with a lantern hung from the end of each. */
export function homeTree(p: IslandPrefab, { log, leaves, crown: [reach, rise, middle] }: GardenTree) {
  const { x, z } = ROOT, fork = Math.round(middle - rise)
  for (let dx = -5; dx <= 5; dx++) for (let y = fork; y <= middle + rise; y++) for (let dz = -5; dz <= 5; dz++) {
    const edge = Math.hypot(dx / reach, (y - middle) / rise, dz / reach) + p.roll(21 + y, dx, dz) * FRAY
    if (edge < 1 && underGlass(x + dx, y, z + dz)) p.cell(x + dx, y, z + dz, leaves)
  }
  p.box(x, 1, z, x, Math.round(middle), z, log)
  for (const [dx, dz] of boughs) {
    const tip: Vec3 = [x + dx, fork, z + dz]
    for (const cell of line([x, fork, z], tip)) p.cell(...cell, log)
    p.cell(tip[0], fork - 1, tip[2], B.HangingLantern)
  }
}
