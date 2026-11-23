import { hashAt } from './noise'
import type { TreeAnchor } from './tree-crowns'

const headings = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]] as const
const MAX_LEAN = 5
export const PALM_FROND_REACH = 4
export const PALM_REACH = MAX_LEAN + PALM_FROND_REACH

/** Pick a tapering lean that can be laid out as face-connected trunk steps. */
export function palmProfile({ x, y, z, style }: TreeAnchor) {
  const heading = Math.floor(hashAt(x, y, z, Math.floor(style * 0x100000000)) * headings.length)
  const [dx, dz] = headings[heading]
  return { dx, dz, steps: 2 + Math.floor(style * (MAX_LEAN - 1)), curve: .75 + style * 1.25, startX: heading < 4 }
}

export function palmOffset({ dx, dz, startX }: ReturnType<typeof palmProfile>, steps: number): [number, number] {
  if (dx === 0 || dz === 0) return [dx * steps, dz * steps]
  const first = Math.ceil(steps / 2), second = Math.floor(steps / 2)
  return [dx * (startX ? first : second), dz * (startX ? second : first)]
}

export function palmTip(tree: TreeAnchor): [number, number] {
  const profile = palmProfile(tree)
  return palmOffset(profile, profile.steps)
}
