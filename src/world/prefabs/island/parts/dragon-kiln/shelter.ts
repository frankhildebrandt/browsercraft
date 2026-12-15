import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { KILN_HALF } from './chambers'
import { bayLane, clearAbove, tread, type Bay } from './plan'

export const coverings = {
  Lärchenschindeln: [B.LarchShingles, B.LarchShinglePitch, B.LarchShingleRidge],
  Schiefer: [B.SlateMosaic, B.SlateRoof, B.SlateRidge],
} as const
export type Covering = keyof typeof coverings

/** Columns of the stoking aisles, of the posts beside them and of the eaves. */
export const AISLE = { inner: KILN_HALF + 1, outer: KILN_HALF + 2, post: KILN_HALF + 3, eaves: KILN_HALF + 4 } as const
export const PAVING = { paving: B.GardenPaving as number, stair: B.StoneStairs as number }

/** Height of the roof deck over column `x` for eaves at `y`; the shingles lie one block higher. */
export const deckHeight = (x: number, y: number, half = AISLE.eaves) => y + half - Math.abs(x) - 1

/** A 45-degree saddle roof with its ridge along local Z over the columns `cx - half` to `cx + half`. */
export function saddleAlongZ(p: PrefabBuilder, { cx = 0, half = AISLE.eaves as number, z0, z1, y, covering }: {
  cx?: number; half?: number; z0: number; z1: number; y: number; covering: Covering
}) {
  const [deck, wedge, ridge] = coverings[covering]
  for (let x = -half; x <= half; x++) {
    const h = deckHeight(x, y, half)
    p.box(cx + x, h, z0, cx + x, h, z1, deck)
    const top = x === 0 ? ridge + (p.rotation + 1) % 4 : wedge + (p.rotation + (x < 0 ? 3 : 1)) % 4
    p.box(cx + x, h + 1, z0, cx + x, h + 1, z1, top)
  }
}

/**
 * Stoking aisles on both sides of the kiln under one saddle roof per bay. Each roof laps one row over the
 * lower one, which closes the step between them.
 */
export function stokingShelter(p: PrefabBuilder, { bays, covering }: { bays: readonly Bay[]; covering: Covering }) {
  for (const bay of bays) {
    for (const s of [-1, 1]) {
      for (let z = bay.z0; z <= bay.z1; z++) {
        for (const x of [AISLE.inner, AISLE.outer]) clearAbove(p, s * x, z, bay.floor)
        edge(p, s, z, bay)
      }
      bayLane(p, bay, Math.min(s * AISLE.inner, s * AISLE.outer), Math.max(s * AISLE.inner, s * AISLE.outer), PAVING)
    }
  }
  // Draw uphill so that every roof covers the row it laps over.
  for (const [i, bay] of [...bays.entries()].reverse()) {
    const top = i === 0, lower = bays[i + 1]
    saddleAlongZ(p, { z0: bay.z0 - 1, z1: bay.z1 + (top ? 2 : 0), y: bay.eaves, covering })
    if (lower) lapSkirt(p, bay, lower, covering)
    frame(p, bay, bay.z0)
    if (top) frame(p, bay, bay.z1 + 1)
  }
  gable(p, bays[0], bays[0].z1 + 1)
  gable(p, bays[bays.length - 1], bays[bays.length - 1].z0)
  furnishAisles(p, bays)
}

/** Fill the slit between the sloping shingles of the lower roof and the deck that laps over them. */
function lapSkirt(p: PrefabBuilder, upper: Bay, lower: Bay, covering: Covering) {
  for (let x = -AISLE.eaves; x <= AISLE.eaves; x++) {
    p.box(x, deckHeight(x, lower.eaves), lower.z1, x, deckHeight(x, upper.eaves), lower.z1, coverings[covering][0])
  }
}

/** The outer curb holds the hillside back where it rises above the aisle and carries a rail above a fall. */
function edge(p: PrefabBuilder, s: number, z: number, bay: Bay) {
  const x = s * AISLE.post, { y } = tread(bay, z)
  clearAbove(p, x, z, y)
  p.post(x, y, z, p.palette.stone)
  const bank = Math.min(p.ground(x, z), bay.eaves - 1)
  if (bank > y) p.box(x, y, z, x, bank, z, p.palette.stone)
  else if (p.ground(s * AISLE.eaves, z) < y - 2) p.cell(x, y + 1, z, B.LarchFence)
}

/** Posts on the curbs with tie beams over the aisles. */
function frame(p: PrefabBuilder, { floor, eaves }: Bay, z: number) {
  for (const s of [-1, 1]) {
    p.box(s * AISLE.post, floor + 1, z, s * AISLE.post, eaves - 1, z, B.LarchLog)
    p.box(s * AISLE.inner, eaves, z, s * AISLE.outer, eaves, z, B.LarchLog)
  }
}

/** Board up the roof triangle at an open end and leave a smoke vent below the ridge. */
function gable(p: PrefabBuilder, { eaves, crown }: Bay, z: number) {
  for (let x = -AISLE.outer; x <= AISLE.outer; x++) {
    const from = Math.abs(x) <= KILN_HALF ? crown + 1 : eaves + 1
    const to = deckHeight(x, eaves) - 1
    if (to >= from) p.box(x, from, z, x, to, z, p.palette.wood)
  }
  p.cell(0, deckHeight(0, eaves) - 2, z, B.LarchFence)
}

/** Split wood waits beside the eastern stoke holes; lanterns hang over the western way down. */
function furnishAisles(p: PrefabBuilder, bays: readonly Bay[]) {
  for (const { z0, floor, eaves } of bays) {
    p.box(AISLE.outer, floor + 1, z0 + 1, AISLE.outer, floor + 1, z0 + 2, B.SplitFirewood + (p.rotation + 1) % 2)
    p.cell(AISLE.outer, floor + 2, z0 + 1, B.SplitFirewood + (p.rotation + 1) % 2)
    p.cell(-AISLE.outer, eaves - 1, z0, B.HangingLantern)
  }
  const middle = bays[Math.floor(bays.length / 2)]
  p.workspot('sweep', -AISLE.outer, middle.z0 + 1, [-AISLE.outer, middle.z0], middle.floor + 1)
}
