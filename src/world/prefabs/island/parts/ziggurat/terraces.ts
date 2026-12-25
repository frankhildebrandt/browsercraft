import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

export interface BrickStyle {
  readonly body: number
  /** Buttresses and stair cheeks. */
  readonly trim: number
  /** Glazed course under every terrace and the walls of the shrine. */
  readonly glaze: number
}

/** Half-widths of the three terraces. Each rises by the same height. */
export const TERRACES = [11, 8, 5] as const
export const RISE = 5
export const SUMMIT = TERRACES.length * RISE
/** The middle stair climbs one block per row from the court to the summit. */
export const STAIR = { half: 1, top: TERRACES[2] + 1, foot: TERRACES[2] + SUMMIT } as const

const treads = B.SandstoneAshlarStairs

/** Three buttressed terraces under glazed courses, with one stair straight up and two along the front wall. */
export function terraces(p: PrefabBuilder, style: BrickStyle) {
  const base = TERRACES[0]
  for (let x = -base; x <= base; x++) for (let z = -base; z <= base; z++) p.post(x, 0, z, style.body)
  for (const [i, half] of TERRACES.entries()) terrace(p, style, half, i * RISE)
  middleStair(p, style)
  for (const side of [-1, 1] as const) wallStair(p, style, side)
}

function terrace(p: PrefabBuilder, { body, trim, glaze }: BrickStyle, half: number, y: number) {
  p.box(-half, y + 1, -half, half, y + RISE, half, body)
  for (const [x0, z0, x1, z1] of [[-half, half, half, half], [-half, -half, half, -half],
    [half, -half, half, half], [-half, -half, -half, half]] as const) {
    p.box(x0, y + RISE - 1, z0, x1, y + RISE - 1, z1, glaze)
  }
  for (let at = -half; at <= half; at += 3) for (const side of [-half, half]) {
    p.box(at, y + 1, side, at, y + RISE - 2, side, trim)
    p.box(side, y + 1, at, side, y + RISE - 2, at, trim)
  }
  for (let at = -half; at <= half; at += 2) for (const side of [-half, half]) {
    p.cell(at, y + RISE + 1, side, B.SandstoneAshlarHalf)
    p.cell(side, y + RISE + 1, at, B.SandstoneAshlarHalf)
  }
}

function middleStair(p: PrefabBuilder, { body, trim }: BrickStyle) {
  const { half, top } = STAIR
  for (let step = 0; step < SUMMIT; step++) {
    const z = top + step, y = SUMMIT - step
    for (let x = -half - 1; x <= half + 1; x++) p.post(x, y - 1, z, body)
    p.box(-half, y, z, half, y, z, treads + (p.rotation + 2) % 4)
    p.box(-half, y + 1, z, half, y + 3, z, B.Air)
    for (const x of [-half - 1, half + 1]) p.cell(x, y, z, trim)
  }
  p.box(-half, SUMMIT + 1, top - 1, half, SUMMIT + 1, top - 1, B.Air)
}

/** Climb along the front wall towards the middle and step onto the first terrace. */
function wallStair(p: PrefabBuilder, { body }: BrickStyle, side: 1 | -1) {
  const wall = TERRACES[0], landing = STAIR.half + 2
  const ascent = side > 0 ? 1 : 3
  for (const z of [wall + 1, wall + 2]) {
    p.post(side * landing, RISE, z, body)
    for (let step = 0; step < RISE; step++) {
      const x = side * (landing + 1 + step), y = RISE - step
      p.post(x, y - 1, z, body)
      p.cell(x, y, z, treads + (p.rotation + ascent) % 4)
    }
  }
  p.box(side * landing, RISE + 1, wall, side * landing, RISE + 3, wall, B.Air)
}
