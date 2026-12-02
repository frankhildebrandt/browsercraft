import type { Vec3 } from '../grid'
import { mountainSites, summitGoals, summits, valleySites } from './sites'
import { isMountainBiome } from '../mountain-biomes'
import { summitName } from '../summit-name'
import type { Terrain } from '../terrain'
import { approach } from './approach'
import { runningRopes } from './spans'
import type { CablewayRoute } from './route'
import { clearTerminal } from './station-works'
import { cablewaySurvey, horizontal, type CablewaySurvey } from './survey'

const highlands = ['alpen', 'klippen', 'reifgrat', 'windnadeln', 'frostfjord', 'smaragdtal']
function separate(others: CablewayRoute[], a: Vec3, b: Vec3) {
  const gap = horizontal(a, b)
  for (const other of others) {
    const dx = other.mountain[0] - other.valley[0], dz = other.mountain[2] - other.valley[2]
    for (let u = 0; u <= Math.ceil(gap / 8); u++) {
      const t = Math.min(1, u * 8 / gap)
      const x = a[0] + (b[0] - a[0]) * t - other.valley[0], z = a[2] + (b[2] - a[2]) * t - other.valley[2]
      const v = Math.max(0, Math.min(1, (x * dx + z * dz) / (dx * dx + dz * dz)))
      if (Math.hypot(x - v * dx, z - v * dz) < 24) return false
    }
  }
  return true
}

function climb(survey: CablewaySurvey, summit: Vec3, name: string, others: CablewayRoute[]) {
  const upper = mountainSites(survey, summit), goals = summitGoals(survey, summit)
  if (!upper.length || !goals.length) return
  const clearCell = (x: number, z: number) => survey.clearSite(x, z, 0)
  for (const valley of valleySites(survey, summit)) for (const mountain of upper) {
    const run = horizontal(valley, mountain)
    const right = [(mountain[2] - valley[2]) / run, (valley[0] - mountain[0]) / run]
    const goal = goals.find(p => (p[0] + .5 - mountain[0]) * right[0] + (p[2] + .5 - mountain[2]) * right[1] >= 6)
    if (!goal || !separate(others, valley, mountain)) continue
    const top = approach(survey, mountain, right, goal)
    if (!top) continue
    const base = approach(survey, valley, right)
    if (!base) continue
    if (!clearTerminal(valley, right, false, clearCell) || !clearTerminal(mountain, right, true, clearCell)) continue
    const route: CablewayRoute = { id: others.length, name, valley, mountain, summit, nodes: [], approaches: [base, top] }
    if (runningRopes(survey, route)) return route
  }
}

/** Join a low approach to a real peak, retaining room for the cabin, towers and the last walk to the summit. */
export function planCableways(terrain: Terrain): CablewayRoute[] {
  if (!isMountainBiome(terrain.biome) && !highlands.includes(terrain.biome)) return []
  const peaks = summits(terrain)
  if (!peaks.length) return []
  const survey = cablewaySurvey(terrain), routes: CablewayRoute[] = []
  const limit = Math.max(1, Math.min(3, Math.floor(Math.max(terrain.width, terrain.depth) / 1150) + 1))
  const names = new Set<string>()
  for (const peak of peaks) {
    if (routes.some(route => horizontal(route.summit, peak) < 115)) continue
    const named = survey.structures.find(site => site.configuration.has('Gipfelname') &&
      Math.hypot(site.x - peak[0], site.z - peak[2]) < 22)
    const name = String(named?.configuration.get('Gipfelname') ?? summitName(peak, terrain.geology.seed, names))
    const route = climb(survey, peak, name.replace(/^Gipfel /, ''), routes)
    if (!route) continue
    routes.push(route)
    names.add(name)
    if (routes.length >= limit) break
  }
  return routes
}
