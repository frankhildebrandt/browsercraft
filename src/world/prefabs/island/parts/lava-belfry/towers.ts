import { Block as B } from '../../../../block-ids'
import { noise } from '../../../../noise'
import type { IslandPrefab } from '../../island-prefab'
import type { PrefabBuilder } from '../../prefab-builder'
import { gothicSpire } from '../toolkit'
import { EMBER_BRICK, ruinColumn } from './nave'
import { NAVE, STREAM, TOWER, rising, type Ruin } from './plan'

const { half, belfry, eaves, z: cz } = TOWER

/** Visit the wall ring of a tower as offsets from its axis. */
function ring(visit: (u: number, v: number) => void) {
  for (let u = -half; u <= half; u++) for (let v = -half; v <= half; v++) {
    if (Math.max(Math.abs(u), Math.abs(v)) === half) visit(u, v)
  }
}

/** Distance of a wall ring cell from the nearest tower corner. */
const fromCorner = (u: number, v: number) => half - Math.min(Math.abs(u), Math.abs(v))

/**
 * Treads of the stair as offsets from the tower axis, `u` pointing away from the nave. It climbs once round the walls
 * from the old window to the belfry; flat corners turn it, and the middle stays open for the bell rope.
 */
export const treads: readonly { u: number; v: number; y: number; climb?: number }[] = (() => {
  const sides = [
    { run: [[-2, -1]], climb: 2, corner: [-2, -2] },
    { run: [[-1, -2], [0, -2], [1, -2]], climb: 3, corner: [2, -2] },
    { run: [[2, -1], [2, 0], [2, 1]], climb: 0, corner: [2, 2] },
    { run: [[1, 2], [0, 2], [-1, 2]], climb: 1, corner: [-2, 2] },
    { run: [[-2, 1]], climb: 2 },
  ]
  let y = STREAM
  return sides.flatMap(({ run, climb, corner }) => [
    ...run.map(([u, v]) => ({ u, v, y: ++y, climb })),
    ...corner ? [{ u: corner[0], v: corner[1], y }] : [],
  ])
})()

/** The tower that still stands: entered by its old nave window, climbed by a timber stair and open round the bell. */
export function bellTower(p: IslandPrefab, ruin: Ruin) {
  const { plaster, side, helm } = ruin
  const at = (u: number) => side * (TOWER.x + u)
  ring((u, v) => {
    const x = at(u), z = cz + v
    ruinColumn(p, plaster, x, z, eaves - 1, { broken: false, fromCorner: fromCorner(u, v) })
    p.cell(x, belfry, z, EMBER_BRICK)
    p.cell(x, 10, z, EMBER_BRICK)
    const a = Math.abs(u) === half ? Math.abs(v) : Math.abs(u)
    if (a <= 1) p.box(x, belfry + 2, z, x, belfry + (a ? 4 : 5), z, B.Air)
  })
  p.box(at(-2), STREAM + 1, cz - 2, at(2), belfry - 1, cz + 2, B.Air)
  p.box(at(-2), belfry + 1, cz - 2, at(2), eaves - 1, cz + 2, B.Air)
  p.box(at(-2), STREAM, cz - 2, at(2), STREAM, cz + 2, B.Basalt)
  p.box(at(half), 12, cz, at(half), 13, cz, B.Air)
  p.box(at(0), 12, cz + half, at(0), 13, cz + half, B.Air)

  p.box(at(-2), belfry, cz - 2, at(2), belfry, cz + 2, p.palette.wood)
  p.box(at(-2), belfry, cz + 2, at(1), belfry, cz + 2, B.Air)
  p.cell(at(0), belfry, cz, B.Air)
  for (const { u, v, y, climb } of treads) {
    p.cell(at(u), y, cz + v, climb === undefined ? p.palette.wood : B.OakStairs + rising(p, climb, side))
  }
  for (const u of [-1, 0, 1]) p.cell(at(u), belfry + 1, cz + 1, B.OakFence)
  p.cell(at(2), belfry + 1, cz + 2, B.OakFence)
  for (const u of [-1, 1]) p.cell(at(u), belfry - 1, cz, B.HangingLantern)
  windowPassage(p, side)
  p.cell(at(1), STREAM + 1, cz + 1, B.RopeCoil)
  p.cell(at(1), STREAM + 1, cz - 1, B.CopperLantern)
  p.workspot('watch', at(1), cz - 1, [at(1), cz - 8], belfry + 1)
  p.place(helm === 'Offener Glockenstuhl' ? bellFrame : bellChamber, [at(0), 0, cz], ruin)
}

/** The former nave window, now the only way into either tower. */
function windowPassage(p: PrefabBuilder, side: 1 | -1) {
  const inner = side * (TOWER.x - half), outer = side * NAVE.half
  p.box(outer, STREAM, cz, inner, STREAM, cz, B.Cinder)
  p.box(outer, STREAM + 1, cz, inner, STREAM + 2, cz, B.Air)
  p.box(outer, STREAM + 3, cz - 1, outer, STREAM + 3, cz + 1, EMBER_BRICK)
  for (const z of [cz - 1, cz + 1]) p.box(outer, STREAM + 1, z, outer, STREAM + 2, z, EMBER_BRICK)
}

/** The bell under local `y`: sloping shoulders over a body with a cast key bit on each side. Its rope runs down the open middle of the stair. */
function bell(p: PrefabBuilder, y: number) {
  p.cell(0, y, 0, B.HempBridgeHanger)
  p.cell(0, y - 1, 0, B.BeatenCopper)
  p.box(-1, y - 2, -1, 1, y - 2, 1, B.BeatenCopper)
  for (const [x, z, bearing] of [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]]) {
    p.cell(x, y - 1, z, B.CopperPitch + (p.rotation + bearing) % 4)
    p.cell(x, y - 2, z, B.BronzeMedallion)
  }
  p.box(0, STREAM + 2, 0, 0, y - 3, 0, B.HempBridgeHanger)
}

/** Close the belfry with a ceiling on a projecting cornice and set the tiled cap or the slate spire on it. */
function bellChamber(p: PrefabBuilder, { helm }: Ruin) {
  const reach = half + 1
  p.box(-reach, eaves, -reach, reach, eaves, reach, B.BasaltHalf + 1)
  p.box(-half, eaves, -half, half, eaves, half, EMBER_BRICK)
  bell(p, eaves - 1)
  p.place(helm === 'Schieferhelm' ? gothicSpire : tiledCap, [0, eaves + 1, 0], { radius: reach })
}

function tiledCap(p: PrefabBuilder, { radius }: { radius: number }) {
  for (let r = radius; r > 0; r--) {
    const y = radius - r
    p.box(-r, y, -r, r, y, r, B.ClayRoofTile)
    for (const s of [-1, 1]) {
      p.box(1 - r, y, s * r, r - 1, y, s * r, B.ClayRoof + (p.rotation + (s > 0 ? 2 : 0)) % 4)
      p.box(s * r, y, 1 - r, s * r, y, r - 1, B.ClayRoof + (p.rotation + (s > 0 ? 1 : 3)) % 4)
    }
  }
  p.cell(0, radius, 0, B.ClayRoofTile)
  p.cell(0, radius + 1, 0, B.MemorialFinial)
}

/** The cap is gone: four posts on the bare wall heads carry a tie beam, and the bell hangs under the open sky. */
function bellFrame(p: PrefabBuilder) {
  const beam = p.palette.beam, top = eaves + 4
  for (const x of [-half, half]) {
    for (const z of [-half, half]) p.box(x, eaves, z, x, top, z, beam)
    p.box(x, top, -half, x, top, half, beam)
  }
  for (const z of [-half, 0, half]) p.box(-half, top, z, half, top, z, beam)
  bell(p, top - 1)
}

/** The other tower broke off just above the stream. Its filled shaft is a sheltered seat with a view. */
export function towerStump(p: IslandPrefab, { plaster, side }: Ruin) {
  const at = (u: number) => -side * (TOWER.x + u)
  p.box(at(-2), STREAM, cz - 2, at(2), STREAM, cz + 2, B.Basalt)
  p.box(at(-2), STREAM + 1, cz - 2, at(2), eaves, cz + 2, B.Air)
  ring((u, v) => {
    const top = Math.round(9.2 - u * .8 - v * .35 + noise(u / 3, v / 3, p.seed + 7) * 2)
    ruinColumn(p, plaster, at(u), cz + v, Math.max(STREAM + 1, top), { fromCorner: fromCorner(u, v) })
  })
  windowPassage(p, -side as 1 | -1)
  for (const [u, v] of [[2, -2], [2, 2], [1, 2]]) p.cell(at(u), STREAM + 1, cz + v, B.Basalt)
  for (const v of [-1, 1]) p.cell(at(2), STREAM + 1, cz + v, B.WoodenSeat)
  p.cell(at(2), STREAM + 1, cz, B.DiningTable)
  p.cell(at(2), STREAM + 2, cz, B.CopperLantern)
}
