import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder, PrefabChest } from '../../prefab-builder'
import { bayLane, tread, type Bay } from './plan'

const bricks = {
  Ziegel: [B.Brick, B.BrickStairs],
  Honigklinker: [B.HoneyClinker, B.HoneyStairs],
  'Roter Verband': [B.FlemishBrick, B.FlemishStairs],
} as const
export type KilnBrick = keyof typeof bricks

/** Half-width of the brick vault; the passage inside is three blocks wide. */
export const KILN_HALF = 2
/** The high resonance bowl is the one green bowl among the blocks, and it rings when struck. */
export const GREEN_BOWL = B.ResonanceBowl + 4
/** Soot-black floor and steps, set off against the brick cheeks. */
const SOOTED = { paving: B.GraphiteClinker, stair: B.GraphiteStairs } as const
/** Upper state of a half block, so that ware stands flush on the shelf. */
const SHELF = B.StoneHalf + 1

/**
 * The stepped tunnel: chambers joined by one-block doors in their partitions, the fire head at the foot
 * and the flue behind the uppermost chamber. Stairs in the middle lane lead from each door to the next.
 */
export function kilnBody(p: PrefabBuilder, { bays, brick, loot }: {
  bays: readonly Bay[]; brick: KilnBrick; loot: PrefabChest['loot']
}) {
  const [wall, stair] = bricks[brick]
  for (const bay of bays) {
    shell(p, bay, wall, stair)
    bayLane(p, bay, 0, 0, SOOTED)
    p.box(0, bay.floor + 1, bay.z0, 0, bay.floor + 2, bay.z0, B.Air)
    stokeHoles(p, bay)
  }
  for (const bay of bays.slice(0, -1)) ware(p, bay, wall)
  fireHead(p, bays[bays.length - 1], wall)
  const top = bays[0]
  p.box(-KILN_HALF, 0, top.z1 + 1, KILN_HALF, top.crown, top.z1 + 1, wall)
  p.cell(0, 2, top.z1 + 1, B.CopperGrille)
  p.treasure(0, 1, top.z1, loot)
  chimney(p, top.z1 + 3, wall)
}

/** Brick cheeks and a vault with rounded shoulders, hollowed out down to the level floor. */
function shell(p: PrefabBuilder, { z0, z1, floor, crown }: Bay, wall: number, stair: number) {
  for (let x = -KILN_HALF; x <= KILN_HALF; x++) {
    for (let z = z0; z <= z1; z++) {
      p.post(x, floor, z, p.palette.stone)
      p.box(x, floor, z, x, crown, z, wall)
    }
  }
  for (const s of [-1, 1]) p.box(s * KILN_HALF, crown, z0, s * KILN_HALF, crown, z1, stair + (p.rotation + (s < 0 ? 3 : 1)) % 4)
  p.box(-1, floor + 1, z0 + 1, 1, crown - 1, z1, B.Air)
  p.cell(0, crown - 1, z0 + 2, B.HangingLantern)
}

/** One barred opening on each side lets wood in from the stoking aisles. */
function stokeHoles(p: PrefabBuilder, { z0, floor }: Bay) {
  for (const x of [-KILN_HALF, KILN_HALF]) p.cell(x, floor + 2, z0 + 2, B.CopperGrille)
}

/**
 * Shelves of ware on both sides of the lane, with brick benches climbing beside the stairs. Lower chambers
 * hold jugs and clay saggars; the uppermost, which fires best, is kept for the green bowls.
 */
function ware(p: PrefabBuilder, bay: Bay, wall: number) {
  for (let z = bay.z0 + 1; z <= bay.z1; z++) for (const x of [-1, 1]) {
    const step = tread(bay, z)
    const kind = (Math.abs(z) + (x < 0 ? 1 : 0)) % 3
    if (step.stair) p.box(x, bay.floor + 1, z, x, step.y, z, wall)
    else p.cell(x, bay.floor + 1, z, SHELF)
    const shelf = step.stair ? step.y : bay.floor + 1
    p.cell(x, shelf + 1, z, bay.drop === 0 || kind === 0 ? GREEN_BOWL : kind === 1 ? B.CeramicJug : B.ClayPlanter)
  }
}

/**
 * Campfires on basalt flank the walkable mouth, ready to be lit. Behind them open ember vents glow through
 * the barred draught holes by day and night.
 */
function fireHead(p: PrefabBuilder, { z0, floor, crown }: Bay, wall: number) {
  // The front wall closes square against the boarded gable above it.
  p.box(-KILN_HALF, crown, z0, KILN_HALF, crown, z0, wall)
  for (const x of [-1, 1]) {
    p.cell(x, floor, z0 + 1, B.Basalt)
    p.cell(x, floor + 1, z0 + 1, B.Campfire)
    p.box(x, floor + 1, z0, x, floor + 2, z0, B.CopperGrille)
    p.cell(x, floor + 1, z0 + 2, B.Emberstone)
    p.cell(x, floor + 2, z0 + 2, B.LitGlassworksFlue)
  }
  p.box(-1, floor + 3, z0, 1, floor + 3, z0, B.CutStone)
  p.cell(0, floor + 3, z0, B.CarvedKeystone)
}

/** A squat hollow stack on the terrace, wider at the foot, with a stone cap. */
function chimney(p: PrefabBuilder, z: number, wall: number) {
  const top = 13
  p.box(-1, 1, z - 1, 1, top, z + 1, wall)
  for (const y of [top - 3, top]) p.box(-1, y, z - 1, 1, y, z + 1, B.CutStone)
  p.box(0, 2, z, 0, top, z, B.Air)
  p.box(0, 2, z - 1, 0, 2, z - 1, B.Air)
}
