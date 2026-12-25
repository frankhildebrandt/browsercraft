import { trailKey } from '../../graded-trail'
import { chunkOf, type Vec3 } from '../../grid'
import { hashAt } from '../../noise'
import type { Terrain } from '../../terrain'
import { IslandPrefab } from '../island/island-prefab'
import { prefabPalette } from '../island/palette'
import type { PrefabDesign } from '../island/prefab-design'
import { PrefabVolumeIndex } from '../volume-index'
import { hatchSites, type HatchSite } from './hatch-site'
import { CAVE_REACH, HIDEOUT_REACH, secretPassage, type Hideout, type PassagePlan } from './passage'
import { along, connectingRoutes, escapeRoutes, type PassageRoute, type Point } from './route'

/** Whether other works already use the ground around a tunnel floor. */
export type Reserved = (x: number, z: number, level: number) => boolean
/** Start of a natural tunnel towards the caves. Returns whether the caves below can be reached. */
export type TapCaves = (from: Vec3) => boolean

export interface SecretPassage {
  readonly houses: readonly IslandPrefab[]
  readonly works: PrefabVolumeIndex
}

const COVER = 9
const CLEARANCE = 6
const NEAREST = 14
const FARTHEST = 120
const DEEPEST_SHAFT = 46
const afloat = new Set(['shallows', 'reef'])

/**
 * Dig hidden tunnels between inhabited houses, and escape tunnels from those that stand alone.
 */
export function planSecretPassages(terrain: Terrain, seed: number, reserved: Reserved, tap: TapCaves): SecretPassage[] {
  const density = terrain.discoveryDensity
  if (density !== 'normal' && density !== 'reich') return []
  return new PassagePlanner(terrain, seed, reserved, tap, density === 'reich' ? 5 : 3).plan()
}

class PassagePlanner {
  private readonly passages: SecretPassage[] = []
  private readonly dug = new Set<number>()
  private readonly sites = new Map<IslandPrefab, HatchSite[]>()
  private readonly ceilings = new Map<number, number>()

  constructor(private readonly terrain: Terrain, private readonly seed: number, private readonly reserved: Reserved,
    private readonly tap: TapCaves, private readonly most: number) {}

  plan() {
    const { terrain } = this
    const houses = terrain.surfacePrefabs.filter(({ design, x, z }) => design.residents?.length && secretive(design) &&
      !afloat.has(design.site) && terrain.surface(x, z) > terrain.waterlineAt(x, z))
    const joined = new Set<IslandPrefab>()
    for (const [a, b] of neighbors(houses)) {
      if (this.passages.length >= this.most) break
      if (joined.has(a) || joined.has(b) || !this.dig([a, b], this.between(a, b))) continue
      joined.add(a).add(b)
    }
    for (const house of houses) {
      if (this.passages.length >= this.most) break
      if (!joined.has(house)) this.dig([house], this.away(house))
    }
    return this.passages
  }

  private hatches(house: IslandPrefab) {
    let sites = this.sites.get(house)
    if (!sites) this.sites.set(house, sites = hatchSites(house, (x, z) => this.terrain.surface(x, z)))
    return sites
  }

  private *between(a: IslandPrefab, b: IslandPrefab) {
    for (const from of this.hatches(a)) for (const to of this.hatches(b)) yield* connectingRoutes(from, to)
  }

  private *away(house: IslandPrefab) {
    for (const site of this.hatches(house)) {
      yield* escapeRoutes(site, 22 + Math.floor(hashAt(site.at[0], 5201, site.at[2], this.seed) * 16))
    }
  }

  private dig(houses: readonly IslandPrefab[], routes: Iterable<PassageRoute>) {
    for (const route of routes) {
      const plan = this.survey(route)
      if (!plan) continue
      const { terrain } = this
      const [x, , z] = route.shafts[0].at
      const design = secretPassage(plan)
      const prefab = new IslandPrefab(design, [x, plan.level, z], this.seed, prefabPalette(terrain.biome, design, 0),
        (px, pz) => terrain.surface(px, pz), undefined, 0)
      this.passages.push({ houses, works: new PrefabVolumeIndex(prefab) })
      for (const point of [...tunnelStrip(route), ...hideoutStrip(plan.hideout)]) this.dug.add(trailKey(...point))
      return true
    }
    return false
  }

  /** Find a tunnel height with enough rock above, then a side where the hidden room fits. */
  private survey(route: PassageRoute): PassagePlan | undefined {
    const highest = Math.min(...route.shafts.map(({ at }) => at[1])) - CLEARANCE
    const strip = tunnelStrip(route)
    for (const [door, side] of hideoutDoors(route)) {
      const room: Hideout = { door, side, cave: false }
      const level = Math.min(highest, ...[...strip, ...hideoutStrip(room)].map(([x, z]) => this.ceiling(x, z)))
      if (route.shafts.some(({ at }) => at[1] - level > DEEPEST_SHAFT)) continue
      if ([...strip, ...hideoutStrip(room)].some(([x, z]) => !this.free(x, z, level))) continue
      const [x, z] = along(door, side, CAVE_REACH)
      return { ...route, level, hideout: { ...room, cave: this.tap([x, level + 3, z]) } }
    }
  }

  /** Highest tunnel floor that keeps clear of the ground, open caves and other people's cellars. */
  private ceiling(x: number, z: number) {
    const key = trailKey(x, z)
    let level = this.ceilings.get(key)
    if (level === undefined) this.ceilings.set(key, level = this.surveyCeiling(x, z))
    return level
  }

  private surveyCeiling(x: number, z: number) {
    const { terrain } = this
    const cellars = [...terrain.nearbySurfacePrefabs(x, z, 0)]
      .filter(({ minX, maxX, minZ, maxZ }) => x >= minX - 2 && x <= maxX + 2 && z >= minZ - 2 && z <= maxZ + 2)
      .map(({ minY }) => minY - CLEARANCE)
    return Math.min(terrain.openGround(x, z) - COVER, ...cellars)
  }

  private free(x: number, z: number, level: number) {
    const { terrain } = this
    if (terrain.edgeDistance(x, z) < 12 || this.dug.has(trailKey(x, z))) return false
    if (terrain.metro?.has(chunkOf(x), chunkOf(z)) && terrain.metro.trailClearance(x, z) > level - 3) return false
    return !this.reserved(x, z, level)
  }
}

/** Town houses, temples and ordinary homes hide tunnels. Other landmarks keep the rooms they were drawn with. */
const secretive = ({ landmark, site, family }: PrefabDesign) => !landmark || site === 'urban' || family === 'ancient-temple'

function neighbors(houses: readonly IslandPrefab[]) {
  const pairs = houses.flatMap((a, i) => houses.slice(i + 1).map(b =>
    ({ a, b, distance: Math.abs(a.x - b.x) + Math.abs(a.z - b.z) })))
  return pairs.filter(({ distance }) => distance >= NEAREST && distance <= FARTHEST)
    .sort((a, b) => a.distance - b.distance).map(({ a, b }) => [a, b] as const)
}

/** Every column a tunnel and its lining take up. */
function tunnelStrip({ legs }: PassageRoute) {
  const strip: Point[] = []
  for (const { from, side, length } of legs) for (let step = -2; step <= length + 2; step++) {
    for (let across = -2; across <= 2; across++) strip.push(along(along(from, side, step), side + 1 & 3, across))
  }
  return strip
}

function hideoutStrip({ door, side }: Hideout) {
  const strip: Point[] = []
  for (let depth = 3; depth <= HIDEOUT_REACH; depth++) for (let across = -4; across <= 4; across++) {
    strip.push(along(along(door, side, depth), side + 1 & 3, across))
  }
  return strip
}

/** Try both walls of the longest stretch, away from its ends. */
function* hideoutDoors({ legs }: PassageRoute): Generator<readonly [Point, number]> {
  const leg = legs.reduce((longest, next) => next.length > longest.length ? next : longest)
  if (leg.length < 14) return
  for (const share of [.5, .7]) {
    const door = along(leg.from, leg.side, Math.min(leg.length - 5, Math.max(6, Math.round(leg.length * share))))
    for (const turn of [1, 3]) yield [door, (leg.side + turn) % 4]
  }
}
