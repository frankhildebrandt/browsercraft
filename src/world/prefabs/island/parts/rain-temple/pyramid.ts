import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

export interface TempleStone {
  readonly body: number
  /** Cornices, stair cheeks and the comb's outline. */
  readonly band: number
  /** Painted or inlaid accents: the mask, the frieze and the stelae. */
  readonly accent: number
  /** Treads of the grand stair and the approach. */
  readonly stair: number
}

/** Half-widths of the five stacked terraces, each three blocks high, and the platform height on top. */
export const TERRACES = [12, 10, 9, 7, 6] as const
export const RISE = 3
export const PLATFORM = TERRACES.length * RISE
/** The stair climbs one block per row from the plaza to the platform edge. */
export const STAIR = { half: 2, top: TERRACES.at(-1)! + 1, foot: TERRACES.at(-1)! + PLATFORM } as const

type Roll = (tag: number, x: number, z: number) => number

/**
 * A stepped pyramid of five battered terraces. Every terrace carries a projecting cornice under its walkway,
 * and a steep five-wide stair with raised cheeks runs straight up the front to the platform.
 */
export function steppedPyramid(p: PrefabBuilder, stone: TempleStone) {
  const base = TERRACES[0]
  for (let x = -base; x <= base; x++) for (let z = -base; z <= base; z++) p.post(x, 0, z, stone.body)
  for (const [k, h] of TERRACES.entries()) {
    const y0 = k * RISE + 1
    p.box(-h, y0, -h, h, y0 + RISE - 1, h, stone.body)
    // The cornice runs one block proud of the face, over the walkway of the terrace beneath.
    if (k > 0) {
      for (const s of [-1, 1]) {
        p.box(-h - 1, y0 + RISE - 1, s * (h + 1), h + 1, y0 + RISE - 1, s * (h + 1), stone.band)
        p.box(s * (h + 1), y0 + RISE - 1, -h - 1, s * (h + 1), y0 + RISE - 1, h + 1, stone.band)
      }
    }
  }
  grandStair(p, stone)
}

function grandStair(p: PrefabBuilder, stone: TempleStone) {
  const { half, top } = STAIR
  const tread = stone.stair + (p.rotation + 2) % 4
  for (let j = 0; j < PLATFORM; j++) {
    const z = top + j, y = PLATFORM - j
    for (let x = -half - 1; x <= half + 1; x++) p.post(x, y - 1, z, stone.body)
    p.box(-half, y, z, half, y, z, tread)
    p.box(-half, y + 1, z, half, y + 3, z, B.Air)
    for (const x of [-half - 1, half + 1]) p.box(x, y, z, x, y + 1, z, stone.band)
  }
}

/** Moss patches on the faces, ivy hanging off the cornices and shrubs on the walkways, more of each when overgrown. */
export function overgrowth(p: PrefabBuilder, roll: Roll, density: number) {
  const ivy = (dir: number) => B.WallIvy + (p.rotation + dir) % 4
  for (const [k, h] of TERRACES.entries()) {
    const y0 = k * RISE + 1
    for (let a = -h; a <= h; a++) {
      for (const [x, z, out, back] of [[a, h, [0, 1], 2], [a, -h, [0, -1], 0], [h, a, [1, 0], 1], [-h, a, [-1, 0], 3]] as const) {
        if (Math.abs(x) <= STAIR.half + 1 && z > 0) continue
        const r = roll(400 + k, x, z)
        if (r < density * .5) p.cell(x, y0 + Math.floor(r * 7) % RISE, z, B.MossCobble)
        if (r > 1 - density * .35) p.box(x + out[0], y0, z + out[1], x + out[0], y0 + RISE - 2, z + out[1], ivy(back))
        if (k + 1 < TERRACES.length && r > .5 && r < .5 + density * .15) {
          p.cell(x, y0 + RISE, z, B.JungleLeaves)
        }
      }
    }
  }
}
