import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Full block, wedge and ridge of each covering, and whether the ridge has to follow the roof. Dark tiles stand in for tarred wedges. */
export const coverings = {
  'Silbergraue Schindel': [B.WeatheredShingles, B.ShinglePitch, B.ShingleRidge, true],
  'Rotbraune Schindel': [B.LarchShingles, B.LarchShinglePitch, B.LarchShingleRidge, true],
  Teerbretter: [B.TarredTimber, B.BasaltRoof, B.BasaltHalf, false],
} as const
export type Covering = keyof typeof coverings

/** Top of the cone over each ring, from the axis outwards: steep courses of two blocks between single ones. The last ring is the eave. */
export const CONE = [16, 15, 13, 12, 10, 8, 6, 5, 3, 2] as const
/** Ring of the kerb under the roof, and the outermost ring of the floor. */
export const RADIUS = CONE.length - 2
const EAVE = RADIUS + 1

/** Ring of a column around the whim's axis. The rings are octagons, so every course keeps straight, closed sides. */
export const ringOf = (x: number, z: number) =>
  Math.round(Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * Math.SQRT1_2))
/** Top of the roof over a column, or -1 outside the cone. The eave stops where the headhouse joins on. */
export const coneTop = (x: number, z: number) =>
  ringOf(x, z) > RADIUS && z < 0 && Math.abs(x) <= HOUSE.half + 1 ? -1 : CONE[ringOf(x, z)] ?? -1

/** Lowest shell cell over a column. It reaches down to the lowest neighbour, diagonals included, so no light gets in. */
export function coneFoot(x: number, z: number) {
  const ring = ringOf(x, z)
  if (ring >= RADIUS) return ring === RADIUS ? 1 : CONE[ring]
  let foot: number = CONE[0]
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) foot = Math.min(foot, coneTop(x + dx, z + dz))
  return foot
}

/** The headhouse over the shaft: half-width of its walls, first and last row, eaves, and the row where it enters the cone. */
export const HOUSE = { half: 4, back: -19, throat: -4, eaves: 5 } as const
const shellTop = (x: number) => HOUSE.eaves + HOUSE.half - Math.abs(x)
/** Whether a cell is open room under the headhouse roof, up to the point where it runs into the cone. */
export const inHouse = (x: number, y: number, z: number) =>
  Math.abs(x) < HOUSE.half && z > HOUSE.back && z <= HOUSE.throat && y > 0 && y < shellTop(x)

/**
 * The shingle tent over the horse track: a kerb of stone, then closed octagonal courses up to the axis. Wedges smooth the
 * four straight sides. Boards line the inside and eight rafters run up to the peak.
 */
export function shingleCone(p: PrefabBuilder, { covering }: { covering: Covering }) {
  const [skin, wedge] = coverings[covering]
  for (let x = -EAVE; x <= EAVE; x++) for (let z = -EAVE; z <= EAVE; z++) {
    const ring = ringOf(x, z), top = coneTop(x, z)
    if (top < 0) continue
    const foot = coneFoot(x, z)
    const rafter = !x || !z || Math.abs(x) === Math.abs(z)
    if (foot > 1 && ring < RADIUS) p.box(x, 1, z, x, foot - 1, z, B.Air)
    for (let y = foot; y <= top; y++) {
      if (inHouse(x, y, z)) p.cell(x, y, z, B.Air)
      else p.cell(x, y, z, y === 1 ? B.Shale : y === foot && ring < RADIUS ? rafter ? B.CedarLog : B.WeatheredBarnBoards : skin)
    }
    const side = Math.abs(x) === ring && Math.abs(z) < ring ? x > 0 ? 1 : 3 : Math.abs(z) === ring && Math.abs(x) < ring ? z > 0 ? 2 : 0 : -1
    // The back wedges start above the headhouse ridge; lower ones would stick out of its valley in splinters.
    if (side > 0 || (!side && top > HOUSE.eaves + HOUSE.half)) p.cell(x, top + 1, z, wedge + (p.rotation + side) % 4)
  }
}

/** A saddle roof along Z between two rows, left out wherever the cone already covers the cell. */
export function saddle(p: PrefabBuilder, { half, eaves, from, to, covering }: {
  half: number; eaves: number; from: number; to: number; covering: Covering
}) {
  const [skin, wedge, ridge, turned] = coverings[covering]
  const cap = turned ? ridge + (p.rotation + 1) % 4 : ridge
  for (let x = -half; x <= half; x++) {
    const y = eaves + half - Math.abs(x)
    const slope = x ? wedge + (p.rotation + (x < 0 ? 3 : 1)) % 4 : cap
    for (let z = from; z <= to; z++) {
      if (y - 1 > coneTop(x, z)) p.cell(x, y - 1, z, skin)
      if (y > coneTop(x, z)) p.cell(x, y, z, slope)
    }
  }
}

/** The carriage door in the cone with its little gable, high enough for a horse in harness. */
export function entranceGable(p: PrefabBuilder, { covering }: { covering: Covering }) {
  saddle(p, { half: 3, eaves: 4, from: 5, to: EAVE + 1, covering })
  p.box(-1, 1, 5, 1, 3, EAVE, B.Air)
  for (const x of [-2, 2]) p.box(x, 1, RADIUS, x, 3, RADIUS, B.CedarLog)
  p.box(-2, 4, RADIUS, 2, 4, RADIUS, B.CedarLog)
  p.cell(0, 5, RADIUS, B.CedarBoards)
}

/** Finish the peak with a vane, or with a low louvred hood that lets the horses' steam out. */
export function finial(p: PrefabBuilder, { kind, covering }: { kind: 'Wetterfahne' | 'Rauchhaube'; covering: Covering }) {
  const peak = CONE[0]
  if (kind === 'Wetterfahne') {
    p.cell(0, peak + 1, 0, B.OakFence)
    p.cell(0, peak + 2, 0, B.CobaltVane)
    return
  }
  const [skin, wedge] = coverings[covering]
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    p.box(x, peak, z, x, peak + 1, z, B.OakFence)
    p.cell(x, peak + 2, z, B.OakHalf)
  }
  p.box(0, peak + 1, 0, 0, peak + 2, 0, skin)
  for (const s of [-1, 1]) {
    p.cell(s, peak + 2, 0, wedge + (p.rotation + (s > 0 ? 1 : 3)) % 4)
    p.cell(0, peak + 2, s, wedge + (p.rotation + (s > 0 ? 2 : 0)) % 4)
  }
}
