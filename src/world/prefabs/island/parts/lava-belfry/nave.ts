import { Block as B } from '../../../../block-ids'
import { noise } from '../../../../noise'
import { regionalBlockIds } from '../../../../regional-block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { shoreline } from './flow'
import { NAVE, NICHE_WALL, STREAM, type Ruin } from './plan'

/** Baked cinder brick of the portal, the cornices and the back of the niche. */
export const EMBER_BRICK = regionalBlockIds.vulkan

/**
 * Lowest and highest wall course blackened by the stream. The scorch starts where the crust touches the wall and licks
 * up one or two courses, rising to three at the corners where the heat wrapped round.
 */
function scorch(p: IslandPrefab, x: number, z: number, fromCorner: number) {
  const [low, high] = shoreline(p, x, z)
  const licks = 1 + Math.round(noise((x + z) / 2.2 + 9, (x - z) / 2.2, p.seed + 5))
  return [low, high + Math.max(licks, 3 - fromCorner)]
}

/**
 * A wall column from the old floor up to its crown. Plaster covers it except in the scorched zone above the stream and,
 * if the crown is `broken`, on its topmost courses.
 */
export function ruinColumn(p: IslandPrefab, plaster: number, x: number, z: number, top: number, { broken = true, fromCorner = 3 } = {}) {
  const [low, high] = scorch(p, x, z, fromCorner)
  const bare = broken ? top - Math.round(noise((x + z) / 2 + 40, (x - z) / 2, p.seed + 8)) : top + 1
  p.post(x, 0, z, B.BasaltBricks)
  for (let y = 1; y <= top; y++) {
    p.cell(x, y, z, y >= low && y <= high ? B.BasaltBricks : y >= bare ? B.TuffBricks : plaster)
  }
}

/** The roofless nave: side walls with window heads just above the stream, the portal front and the breached back. */
export function buriedNave(p: IslandPrefab, ruin: Ruin) {
  const { half, back, front } = NAVE
  const crumble = (a: number, b: number) => Math.round(noise(a / 3.5, b, p.seed + 6) * 4)
  for (const x of [-half, half]) {
    for (let z = back; z <= front; z++) ruinColumn(p, ruin.plaster, x, z, 8 + crumble(z, x), { fromCorner: z - back })
    for (const z of [-6, -2, 2]) archedWindow(p, x, z)
  }
  for (let x = -half + 1; x < half; x++) {
    const breach = Math.abs(x)
    ruinColumn(p, ruin.plaster, x, back, breach <= 2 ? STREAM - 1 : STREAM + breach - 2 + Math.min(2, crumble(x, 20)),
      { fromCorner: half - breach })
    if (breach <= 2) p.cell(x, STREAM, back, B.Basalt)
  }
  portalFront(p, ruin, crumble)
  gatheringPlace(p, ruin)
}

function archedWindow(p: IslandPrefab, x: number, z: number) {
  p.box(x, STREAM + 1, z, x, STREAM + 2, z, B.Air)
  p.box(x, STREAM + 3, z - 1, x, STREAM + 3, z + 1, EMBER_BRICK)
  p.cell(x, STREAM + 4, z, EMBER_BRICK)
  p.cell(x, STREAM, z, B.BasaltBricks)
}

/** Only the head of the portal clears the stream. Its gable still leans on the tower and has fallen on the other side. */
function portalFront(p: IslandPrefab, { plaster, side }: Ruin, crumble: (a: number, b: number) => number) {
  const { half, front: z } = NAVE
  for (let x = -half; x <= half; x++) {
    const gable = 15 - Math.ceil(Math.abs(x) * .7), fallen = 12 + Math.round(x * side * .7) + crumble(x, 30) - 1
    ruinColumn(p, plaster, x, z, Math.max(8, Math.min(gable, fallen)))
  }
  p.box(-2, 1, z, 2, STREAM + 3, z, B.BasaltBricks)
  p.box(-1, STREAM + 4, z, 1, STREAM + 4, z, B.BasaltBricks)
  p.box(-1, STREAM + 1, z, 1, STREAM + 2, z, B.Air)
  p.cell(0, STREAM + 3, z, B.Air)
  p.cell(0, STREAM + 4, z, EMBER_BRICK)
  p.box(-1, STREAM + 5, z, 1, STREAM + 7, z, EMBER_BRICK)
  p.cell(0, STREAM + 6, z, B.StuccoRosette)
  p.cell(0, STREAM, z, B.Cinder)
}

/** Stones round a fire on the stream, and the logs on which the bell was rolled to the tower. */
function gatheringPlace(p: IslandPrefab, { side }: Ruin) {
  const x = side * 3, z = -4
  p.cell(x, STREAM + 1, z, B.Campfire)
  for (const [dx, dz] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) p.cell(x + dx, STREAM + 1, z + dz, B.BasaltHalf)
  for (const dz of [0, 1, 3]) p.cell(side * 4, STREAM + 1, 2 + dz, B.Deadwood + p.rotation % 2)
  for (const s of [-1, 1]) p.cell(s * (NAVE.half - 1), STREAM + 1, NAVE.front - 1, B.CopperLantern)
  p.workspot('sweep', 0, -5, [0, -8], STREAM + 1)
}

/**
 * The niche wall has lost the building it belonged to. The stream parted behind it, so a level place stayed free in
 * its lee; villagers keep a lantern and fig bushes there.
 */
export function nicheWall(p: IslandPrefab, { plaster, side }: Ruin) {
  const { half, back, front } = NICHE_WALL
  const crown = STREAM + 8, floor = STREAM + 1
  for (let x = -half; x <= half; x++) {
    const top = crown - Math.max(0, -x * side - 1)
    for (const z of [back, front]) ruinColumn(p, Math.abs(x) === half ? EMBER_BRICK : plaster, x, z, top, { broken: top < crown, fromCorner: half - Math.abs(x) })
    if (top === crown) p.box(x, crown, back, x, crown, front, EMBER_BRICK)
  }
  p.box(-1, floor, front, 1, floor + 2, front, B.Air)
  p.cell(0, floor + 3, front, B.Air)
  p.box(-1, floor, back, 1, floor + 3, back, EMBER_BRICK)
  p.box(-1, floor, front, 1, floor, front, B.TuffBricks)
  p.cell(0, floor + 1, front, B.CopperLantern)
  for (const x of [-1, 1]) p.cell(x, floor + 1, front, B.CeramicJug)
  for (const x of [-3, 3]) {
    p.cell(x, floor, front + 1, B.ClayPlanter)
    p.cell(x, floor + 1, front + 1, p.palette.food.block)
  }
}
