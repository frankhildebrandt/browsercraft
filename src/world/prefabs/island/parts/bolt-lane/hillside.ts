import { Block as B } from '../../../../block-ids'
import type { LaneFrame } from './frame'
import { Bearing } from './frame'
import { HALF, LANES, ROWS, SLOT, STAIR } from './plan'

const { bank, meadowBack, rockBack, upperFace, lowerFace, parapet } = ROWS

/** Floor of the open cut over row `z`. */
const floorOf = (z: number) => z >= upperFace ? 0 : z >= lowerFace ? LANES.upper : LANES.lower

/**
 * Cut the hillside into a meadow and two lanes. Every column is chalk down to the natural ground, so the same plan
 * stands as a bastion on a steep slope and lies as a trench in a gentle one.
 */
export function carveHillside(f: LaneFrame) {
  for (let x = -HALF; x <= HALF; x++) for (let z = parapet; z <= meadowBack; z++) {
    const floor = floorOf(z), ground = f.ground(x, z)
    f.post(x, floor, z, B.Chalk)
    // One block more than the ground, or wild plants would hover over the cut.
    if (ground >= floor) f.box(x, floor + 1, z, x, ground + 1, z, B.Air)
  }
  // The chambers lie in sound chalk, whatever the natural ground is made of.
  f.box(-HALF, LANES.lower - 1, upperFace, HALF, -1, rockBack, B.Chalk)
  f.box(-HALF, LANES.lower - 1, lowerFace, HALF, LANES.upper, upperFace - 1, B.Chalk)
  f.box(-HALF, 0, upperFace, HALF, 0, meadowBack, B.DryGrass)
  f.box(1 - HALF, LANES.upper, lowerFace + 1, HALF - 1, LANES.upper, upperFace - 1, B.LimestoneAshlar)
  f.box(1 - HALF, LANES.lower, parapet + 1, HALF - 1, LANES.lower, lowerFace - 1, B.LimestoneAshlar)
  endWalls(f)
  edges(f)
  flintSeams(f)
  grassBank(f)
}

/** Wing walls close both lanes at their ends and step down with the slope. Higher natural ground keeps its height. */
function endWalls(f: LaneFrame) {
  for (const x of [-HALF, HALF]) for (let z = parapet; z < upperFace; z++) {
    const wing = z >= lowerFace ? z - 2 : Math.max(LANES.lower + 1, z - 3)
    f.box(x, floorOf(z), z, x, Math.max(wing, f.ground(x, z)), z, B.Chalk)
  }
}

/** Dry stone walls along every edge a walker could step over. */
function edges(f: LaneFrame) {
  for (let x = -HALF; x <= HALF; x++) {
    if (x < SLOT.west || x > SLOT.east) f.cell(x, 1, upperFace, B.StoneFence)
    if (Math.abs(x) === HALF) continue
    if (x !== STAIR.landing) f.cell(x, LANES.upper + 1, lowerFace, B.StoneFence)
    const retained = Math.max(LANES.lower, f.ground(x, parapet))
    f.box(x, LANES.lower, parapet, x, retained, parapet, B.Chalk)
    f.cell(x, retained + 1, parapet, B.StoneFence)
  }
  for (const x of [SLOT.west - 1, SLOT.east + 1]) f.box(x, 1, upperFace, x, 1, SLOT.top, B.StoneFence)
}

/** Broken bands of flint run through the chalk wherever a wall of it stands free above the slope. */
function flintSeams(f: LaneFrame) {
  const seam = (x: number, z: number, top: number) => {
    for (let y = top - (top + 60) % 4; y > f.ground(x, z); y -= 4) {
      if ((x * 7 + z * 5 - y) % 6) f.cell(x, y, z, B.Flint)
    }
  }
  for (let x = -HALF; x <= HALF; x++) seam(x, parapet, LANES.lower - 1)
  for (const x of [-HALF, HALF]) for (let z = parapet; z <= meadowBack; z++) seam(x, z, floorOf(z) - 1)
}

/** Let the meadow run out in a grassy bank where it stands above the ground uphill. */
function grassBank(f: LaneFrame) {
  for (let step = 1; step <= 4; step++) for (let x = -HALF; x <= HALF; x++) {
    const z = meadowBack + step
    if (f.ground(x, z) >= -step) continue
    f.post(x, -step - 1, z, B.Chalk)
    f.cell(x, -step, z, B.DryGrass)
  }
}

/** Two flights of five treads: through a slot in the upper face, then along the lower face. */
export function laneStairs(f: LaneFrame) {
  const { west, east, top, foot } = SLOT
  f.box(west, LANES.upper + 1, upperFace, east, 1, top, B.Air)
  for (let z = top; z >= foot; z--) {
    const y = z - top
    f.box(west, LANES.upper, z, east, y - 1, z, B.Chalk)
    f.box(west, y, z, east, y, z, f.rising(B.LimestoneStairs, Bearing.uphill))
  }
  f.box(west, LANES.upper, upperFace, east, LANES.upper, upperFace, B.LimestoneAshlar)
  const { landing, first, last, front, back, cheek } = STAIR
  for (let x = landing; x <= last; x++) {
    const y = LANES.upper - Math.max(0, x - first)
    f.box(x, LANES.lower, cheek, x, y, back, B.Chalk)
    f.box(x, y, front, x, y, back, x === landing ? B.LimestoneAshlar : f.rising(B.LimestoneStairs, Bearing.west))
    f.cell(x, y + 1, cheek, B.StoneFence)
  }
}

/** Lead steps from the back of the meadow up or down to the natural ground and register the approach there. */
export function meadowSteps(f: LaneFrame, half = 1) {
  let y = 0
  for (let z = bank; z < bank + 8; z++) {
    const ground = f.ground(0, z)
    if (ground === y) {
      f.p.access(0, z)
      return
    }
    const up = ground > y
    const tread = up ? y + 1 : y
    for (let x = -half; x <= half; x++) {
      f.post(x, tread - 1, z, B.Chalk)
      f.box(x, tread + 1, z, x, Math.max(tread + 3, f.ground(x, z) + 1), z, B.Air)
    }
    f.box(-half, tread, z, half, tread, z, f.rising(B.LimestoneStairs, up ? Bearing.uphill : Bearing.downhill))
    y += up ? 1 : -1
  }
}
