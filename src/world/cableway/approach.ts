import type { Vec3 } from '../grid'
import type { CablewaySurvey } from './survey'

/** Leave a level landing at every turn so a player can use the stairs in either direction. */
function gradeWalk(cells: Vec3[], height: number, entry: number, survey: CablewaySurvey) {
  const turn = (i: number) => i > 0 && i < cells.length - 1 &&
    cells[i - 1][0] !== cells[i + 1][0] && cells[i - 1][2] !== cells[i + 1][2]
  const available = cells.map((_, i) => i >= entry && i < cells.length - 1 && !turn(i) && !turn(i - 1))
  const steps = available.filter(Boolean).length
  const base = cells[0][1]
  if (Math.abs(height - base) > steps) return
  let used = 0
  for (const [i, cell] of cells.entries()) {
    if (available[i]) used++
    const floor = steps ? Math.round(base + (height - base) * used / steps) : base
    const [x, , z] = cell, path = survey.trail(x, z), ground = survey.ground(x, z)
    if (survey.protectedSite(x, z, 0) || path === null || (path && (path.work || path.at[1] !== floor)) ||
      Math.abs(ground - floor) > 8 || ground < survey.terrain.waterlineAt(x, z)) return
    cell[1] = floor
  }
  return cells
}

/** Walk two cardinal flights to the destination and preserve a generous level strip outside the door. */
export function approach(survey: CablewaySurvey, station: Vec3, right: number[], goal?: Vec3) {
  const point = (v: number): Vec3 => [Math.floor(station[0] + right[0] * v), station[1] - 1, Math.floor(station[2] + right[1] * v)]
  const forward = ([x, , z]: Vec3) => (x + .5 - station[0]) * right[0] + (z + .5 - station[2]) * right[1]
  const start = point(4), end = goal ?? point(13)
  const existing = survey.trail(end[0], end[2])
  if (existing === null || existing?.work === 'tunnel') return
  const y = existing?.at[1] ?? survey.ground(end[0], end[2])
  const primary = Math.abs(right[0]) >= Math.abs(right[1]) ? 0 : 2
  for (const first of [primary, 2 - primary]) {
    const cells: Vec3[] = [[...start]]
    for (const axis of [first, 2 - first]) {
      const current = cells.at(-1)!
      const sign = Math.sign(end[axis] - current[axis])
      while (cells.at(-1)![axis] !== end[axis]) {
        const next: Vec3 = [...cells.at(-1)!]
        next[axis] += sign
        cells.push(next)
      }
    }
    if (cells.some(p => forward(p) < forward(start) - .01)) continue
    const entry = cells.findIndex(p => forward(p) >= 6.75)
    const walk = gradeWalk(cells, y, entry < 0 ? cells.length : entry, survey)
    if (walk) return walk
  }
}
