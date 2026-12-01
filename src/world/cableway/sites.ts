import type { Vec3 } from '../grid'
import { summitNear } from '../mountain-summit'
import type { Terrain } from '../terrain'
import { horizontal, type CablewaySurvey } from './survey'

const dial = (i: number, n: number) => i * 2 * Math.PI / n
const polar = (at: Vec3, radius: number, angle: number) =>
  [Math.round(at[0] + radius * Math.cos(angle)), Math.round(at[2] + radius * Math.sin(angle))] as const

export function summits(terrain: Terrain) {
  const alt = (x: number, z: number) => terrain.surface(Math.round(x), Math.round(z))
  const span = Math.min(terrain.width, terrain.depth)
  const hints = [...terrain.summitHints]
  if (!hints.length) {
    const grid: Vec3[] = []
    const stride = Math.max(12, Math.round(span / 28))
    for (let z = terrain.minZ + stride; z <= terrain.maxZ - stride; z += stride)
      for (let x = terrain.minX + stride; x <= terrain.maxX - stride; x += stride) grid.push([x, alt(x, z), z])
    for (const [x, , z] of grid.sort((a, b) => b[1] - a[1])) {
      if (hints.every(p => Math.hypot(p[0] - x, p[1] - z) > span * .17)) hints.push([x, z])
      if (hints.length >= 5) break
    }
  }
  return hints.map(p => {
    const [x, z] = summitNear(p, Math.max(10, Math.min(70, span / 45)), alt)
    return [Math.round(x), alt(x, z), Math.round(z)] as Vec3
  }).filter(p => p[1] >= 68).sort((a, b) => b[1] - a[1])
}

export function mountainSites(survey: CablewaySurvey, summit: Vec3) {
  const candidates: Vec3[] = []
  for (const radius of [9, 15, 23, 32]) for (let i = 0; i < 16; i++) {
    const [x, z] = polar(summit, radius, dial(i, 16))
    const y = survey.ground(x, z)
    if (y > summit[1] + 2 || y < summit[1] - Math.min(25, radius + 2)) continue
    const platform = survey.platform(x, z)
    if (platform) candidates.push(platform)
  }
  return candidates.sort((a, b) => horizontal(a, summit) - horizontal(b, summit) + (b[1] - a[1]) * .7)
}

export function valleySites(survey: CablewaySurvey, summit: Vec3) {
  const { terrain } = survey, candidates: { at: Vec3; score: number }[] = []
  const relief = summit[1] - 33, maxRun = Math.min(1100, Math.max(145, relief * 2.4))
  const consider = (x: number, z: number, bonus: number) => {
    x = Math.round(x)
    z = Math.round(z)
    const y = survey.ground(x, z), at: Vec3 = [x, y, z], gain = summit[1] - y, run = horizontal(at, summit)
    if (run < 47 || run > maxRun * 1.15 || gain < Math.max(28, relief * .27) || gain / run > 1.65) return
    const score = Math.max(0, relief * .5 - gain) + Math.abs(gain / run - .55) * 55 + y * .5 + horizontal(at, terrain.dock.trailHead) * .035 - bonus
    candidates.push({ at, score })
  }
  for (const ascent of terrain.mountainAscents) consider(...ascent.points[0], 14)
  for (const route of terrain.accessRoutes) for (let j = 0; j < route.path.length; j += 44) {
    const [x, , z] = route.path[j]
    for (const [dx, dz] of [[9, 0], [-9, 0], [0, 9], [0, -9]]) consider(x + dx, z + dz, 34)
  }
  for (let i = 0; i < 36; i++) for (const ratio of [.26, .38, .52, .65, .76, .9, 1]) {
    consider(...polar(summit, maxRun * ratio, dial(i, 36)), 0)
  }
  const result: Vec3[] = []
  const sectors = new Map<number, number>()
  for (const { at } of candidates.sort((a, b) => a.score - b.score)) {
    const sector = Math.floor(4 * Math.atan2(at[2] - summit[2], at[0] - summit[0]) / Math.PI)
    if ((sectors.get(sector) ?? 0) >= 6 || result.some(p => horizontal(at, p) < 14)) continue
    const platform = survey.platform(at[0], at[2])
    if (platform) {
      result.push(platform)
      sectors.set(sector, (sectors.get(sector) ?? 0) + 1)
    }
    if (result.length >= 42) break
  }
  return result
}

export function summitGoals(survey: CablewaySurvey, peak: Vec3) {
  if (!survey.protectedSite(peak[0], peak[2], 0)) return [peak]
  const targets: Vec3[] = []
  for (const r of [3, 6, 9, 12]) for (let i = 0; i < 12; i++) {
    const [x, z] = polar(peak, r, dial(i, 12)), y = survey.ground(x, z)
    if (y >= peak[1] - 8 && !survey.protectedSite(x, z, 0)) targets.push([x, y, z])
  }
  return targets.sort((a, b) => Number(!!survey.trail(b[0], b[2])) - Number(!!survey.trail(a[0], a[2])) || horizontal(a, peak) - horizontal(b, peak))
}

