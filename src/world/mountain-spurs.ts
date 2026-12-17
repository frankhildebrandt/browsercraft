import type { IslandShape } from 'slop3.js/terrain/islands'
import type { MountainPoint } from 'slop3.js/terrain/ridge'
import { hashAt } from './noise'

/** Grow side ridges from saddles while keeping valleys and waterways between them. */
export function mountainSpurs(outline: IslandShape, path: MountainPoint[], reach: number, seed: number) {
  if (path.length < 4 || Math.min(outline.width, outline.depth) < 1536) return []
  const spurs: { index: number; path: MountainPoint[] }[] = []
  const count = Math.min(6, Math.max(2, Math.floor(outline.scale / 4)))
  for (let i = 0; i < count; i++) {
    const index = Math.max(1, Math.min(path.length - 2, Math.round((i + 1) * (path.length - 1) / (count + 1))))
    const root = path[index]
    const [ax, az] = path[index - 1], [bx, bz] = path[index + 1]
    const sign = (i + Math.round(hashAt(0, 1009, 0, seed))) % 2 ? -1 : 1
    const azimuth = Math.atan2(bz - az, bx - ax) + sign * Math.PI * .5
    const branch: MountainPoint[] = [root]
    const step = reach * .42
    const coast = Math.max(32, reach * .21)
    const length = 3 + Math.floor(hashAt(i, 1010, 0, seed) * 3)
    for (let j = 0; j < length; j++) {
      const last = branch[branch.length - 1]
      const bend = (hashAt(i, 1011, j, seed) - .5) * .85
      const dx = Math.cos(azimuth + bend) * step, dz = Math.sin(azimuth + bend) * step
      const end: MountainPoint = [last[0] + dx, last[1] + dz]
      if (Math.hypot(...end) < 65 || outline.inlandDistance(...end) < coast ||
        outline.inlandDistance(last[0] + dx * .5, last[1] + dz * .5) < coast * .88) break
      branch.push(end)
    }
    if (branch.length > 1) spurs.push({ index, path: branch })
  }
  return spurs
}
