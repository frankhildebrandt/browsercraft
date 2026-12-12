import { Block as B } from '../../../../block-ids'
import { mangrove, woodVariant } from '../../../../wood-species'
import type { PrefabBuilder } from '../../prefab-builder'
import { TOWER, WORKS, eachColumn, inDisc, onOutline, standards, type WorksStyle } from './plan'

/**
 * The guide frame keeps its height whether the bell is up or down: eight standards, a girder halfway up and a
 * grated ring on top to walk on.
 */
export function guideFrame(p: PrefabBuilder, { beam, rail }: WorksStyle) {
  const { pool, rim, walk, deck } = WORKS
  eachColumn(rim, (x, z) => {
    if (inDisc(pool, x, z)) return
    const edge = onOutline(rim, x, z)
    p.cell(x, deck, z, edge ? beam : B.SteelGrating)
    if (!edge) return
    p.cell(x, deck + 1, z, rail)
    p.cell(x, (walk + deck) / 2, z, rail)
  })
  for (const [i, [x, z]] of standards.entries()) {
    p.cell(x, walk, z, B.CutStone)
    p.box(x, walk + 1, z, x, deck + 1, z, beam)
    p.cell(x, deck + 2, z, i % 2 ? rail : B.CopperLantern)
  }
  p.workspot('watch', 0, 9, [0, 20], deck + 1)
}

/** Treads and landings of one turn in the 3 × 3 well: side cell, the corner after it and the way the tread climbs. */
const turn = [
  { tread: [1, 0], landing: [2, 0], climb: 3 },
  { tread: [2, 1], landing: [2, 2], climb: 0 },
  { tread: [1, 2], landing: [0, 2], climb: 1 },
  { tread: [0, 1], landing: [0, 0], climb: 2 },
] as const

/**
 * A winding stair between four corner posts, from the walk round the basin up to the ring. Each turn climbs four
 * blocks and ends on the landing next to the basin.
 */
export function stairTower(p: PrefabBuilder, { beam, rail }: WorksStyle) {
  const { walk, deck } = WORKS
  const { x0, x1, z0, z1 } = TOWER
  const stair = woodVariant(B.OakStairs, mangrove)
  for (let x = x0; x <= x1; x++) for (let z = z0 + 1; z <= z1; z++) p.post(x, walk, z, p.palette.stone)
  p.post(x1, walk, z0, p.palette.stone)
  p.box(x0 + 1, walk + 1, z0 + 1, x1 - 1, deck + 2, z1 - 1, B.Air)
  for (const [x, z] of [[x1, z0], [x0, z1], [x1, z1]]) p.box(x, walk, z, x, deck + 1, z, beam)
  const place = ([u, v]: readonly [number, number], y: number, block: number) => {
    const x = x0 + 1 + u, z = z0 + 1 + v
    p.cell(x, y, z, block)
    // The rail outside stands on the edge of its own tread, so it climbs with the stair.
    if (u !== 1) p.box(u ? x1 : x0, y, z, u ? x1 : x0, y + 1, z, rail)
    if (v !== 1) p.box(x, y, v ? z1 : z0, x, y + 1, v ? z1 : z0, rail)
  }
  for (let y = walk; y < deck; y++) {
    const { tread, landing, climb } = turn[(y - walk) % turn.length]
    place(tread, y + 1, stair + (p.rotation + climb) % 4)
    place(landing, y + 1, B.SteelGrating)
  }
  p.box(x0 + 2, walk + 1, z0 + 2, x0 + 2, deck + 1, z0 + 2, p.palette.beam)
  p.cell(x0 + 2, deck + 2, z0 + 2, B.CopperLantern)
  p.box(x0 + 2, deck, z0 + 1, x0 + 2, deck + 1, z0 + 1, rail)
  for (const floor of [walk, deck]) {
    p.cell(x0 + 1, floor, z0, floor === walk ? B.Serpentine : beam)
    for (const z of [z0 - 1, z0]) p.box(x0 + 1, floor + 1, z, x0 + 1, floor + 2, z, B.Air)
  }
}
