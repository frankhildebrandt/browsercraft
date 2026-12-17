import { islandMin } from './grid'
import { smoothRelief } from 'slop3.js/terrain/relief'
import type { IslandShape } from 'slop3.js/terrain/islands'
import { hashAt } from './noise'
import { WATERLINE } from './ocean'
import { planTownRoad, TownRoads, type RoadPoint } from './town-roads'
import { STREET_GRID, UrbanDistrict, urbanSurface } from './urban-layout'

type Ground = (x: number, z: number) => number
const DISTRICT_APRON = 18

/** Plan one island-wide street system before any individual chunk is requested. */
export class UrbanRegion {
  readonly districts: readonly UrbanDistrict[]
  readonly roads: TownRoads

  constructor(private readonly seed: number, outline: IslandShape, ground: Ground, crowded = false) {
    const span = Math.min(outline.width, outline.depth)
    const growth = Math.min(102, Math.max(0, (span - 384) / 12))
    const radius = 72 + Math.round(growth * (.3 + .7 * hashAt(0, 2320, 0, seed)))
    const capital = new UrbanDistrict(0, 0, radius, 38, 'Hauptort', (crowded ? 14 : 8) + Math.floor((radius - 72) * .38))
    const districts = [capital], paths: RoadPoint[][] = []
    const roll = hashAt(0, 2321, 0, seed)
    const count = span < 512 || (!crowded && roll < .19) ? 1 : Math.min(5, 2 + Math.floor(span / 1800 * roll) + Number(crowded))
    for (let index = 1; index < count; index++) {
      const selected = satellite(seed, index, districts, outline, ground, new TownRoads(paths))
      if (!selected) break
      districts.push(selected.district)
      if (selected.road) paths.push(selected.road)
    }
    this.districts = districts
    this.roads = new TownRoads(paths)
  }

  districtAt(x: number, z: number) { return this.districts.find(district => district.contains(x, z)) }

  height(x: number, z: number, natural: number) {
    if (natural <= WATERLINE) return natural
    let height = natural
    for (const town of this.districts) {
      const reach = town.radius + DISTRICT_APRON
      if (Math.abs(x - town.x) >= reach || Math.abs(z - town.z) >= reach) continue
      const distance = town.distance(x, z)
      if (distance >= reach) continue
      height = town.height + (natural - town.height) * smoothRelief(town.radius, reach, distance)
      break
    }
    return this.roads.height(x, z, height)
  }

  surface(x: number, z: number) {
    const road = this.roads.surface(x, z)
    if (road !== undefined) return road
    const district = this.districtAt(x, z)
    if (district) return urbanSurface(x - district.x, z - district.z, this.seed ^ district.x ^ district.z * 31)
  }

  /** Side roads and wider through roads both need clear land for walking. */
  reserves(x: number, z: number) {
    return this.districtAt(x, z) !== undefined || this.roads.surface(x, z) !== undefined
  }
}

function satellite(seed: number, index: number, placed: readonly UrbanDistrict[], outline: IslandShape, ground: Ground, network: TownRoads) {
  const title = `Nebenort ${index}`
  const radius = 37 + Math.floor(hashAt(index, 2322, 0, seed) * Math.min(41, outline.scale * 9))
  let fallback: UrbanDistrict | undefined
  let alignments = 0
  for (let attempt = 0; attempt < 88; attempt++) {
    const x = STREET_GRID * Math.round((hashAt(attempt, 2330 + index, index, seed) - .5) * outline.width * .84 / STREET_GRID)
    const z = STREET_GRID * Math.round((hashAt(attempt, 2340 + index, index, seed) - .5) * outline.depth * .84 / STREET_GRID)
    if (z + radius > 18 && Math.abs(x) < radius + 24) continue
    if (placed.some(town => town.distance(x, z) < town.radius + radius + 28)) continue
    if (!survey(x, z, radius, outline, ground)) continue
    const height = Math.min(WATERLINE + 34, Math.max(WATERLINE + 7, Math.round(ground(x, z))))
    const district = new UrbanDistrict(x, z, radius, height, title, 5 + Math.floor(radius / 10))
    fallback ??= district
    const neighbors = [...placed].sort((a, b) => a.distance(x, z) - b.distance(x, z))
    for (const town of neighbors) {
      if (Math.abs(town.height - height) > 22 || town.distance(x, z) > 2200) continue
      const road = planTownRoad(town, district, outline, ground, network)
      if (road) return { district, road }
    }
    if (++alignments >= 8) break
  }
  if (fallback) return { district: fallback }
}

function survey(x: number, z: number, radius: number, outline: IslandShape, ground: Ground) {
  const minX = islandMin(outline.width), minZ = islandMin(outline.depth)
  if (x - radius < minX || x + radius >= minX + outline.width || z - radius < minZ || z + radius >= minZ + outline.depth) return false
  const step = Math.floor(radius * .57)
  let low = Infinity, high = -Infinity
  for (const dx of [-step, 0, step]) for (const dz of [-step, 0, step]) {
    if (outline.inlandDistance(x + dx, z + dz) < 13) return false
    const y = ground(x + dx, z + dz)
    if (y <= WATERLINE + 3) return false
    low = Math.min(low, y)
    high = Math.max(high, y)
  }
  return high - low < 37
}
