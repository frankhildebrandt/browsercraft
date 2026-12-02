import { blocks } from '../blocks/catalog'
import { alpineHikeCells, findAlpineHike } from './alpine-hike'
import type { IslandBiome } from './biomes'
import { Block } from './block-ids'
import { trailKey, type GradedTrail, type TrailCell, type TrailGround } from './graded-trail'
import { sameCell, type Vec3 } from './grid'
import type { IslandPrefab } from './prefabs/island/island-prefab'
import { elevationTravel, engineerTrail, sameTrailColumn, trailDistance, trailMaterials, walkingGradeCost } from './trail-engineering'
import { bridgeAccess, destinationPriority, overgrownApproach, perimeterAccess, watersideAccess, type TrailAccess } from './trail-destinations'
import { finishTrail } from './trail-finish'
import { TrailJunctions } from './trail-junctions'
import { lookoutName, lookoutSites } from './trail-lookout'
import { findRockAscent } from './rock-ascent'
import { searchTrail } from './trail-route-search'
import { masonryCrossings, suspensionTrail } from './suspension-trail'
import { trailVerge } from './trail-verge'
import type { CaveEntrance } from './caves/cave-mouth'

export interface TrailDestination {
  readonly name: string
  readonly approach: readonly Vec3[]
  readonly grade: GradedTrail
}

export interface AccessRoute {
  readonly kind: 'building' | 'ridge' | 'lookout' | 'dive' | 'summit' | 'cave' | 'metro'
  readonly name: string
  readonly path: readonly Vec3[]
  readonly cells: readonly TrailCell[]
  readonly from?: string
  readonly overgrown?: boolean
  readonly diveAt?: Vec3
  readonly caveOpening?: Vec3
  readonly bridge?: readonly [arrival: Vec3, departure: Vec3]
  readonly footpath?: true
  readonly local?: true
}

type Footprint = (x: number, z: number, except?: IslandPrefab) => boolean
type TrailCheck = (cell: TrailCell) => boolean

interface TrailSurvey {
  readonly islandSpan: number
  readonly ground: TrailGround
  readonly naturalSurface?: (at: Vec3) => number
  readonly structuralGround: TrailGround
  readonly waterline: (x: number, z: number) => number
  readonly footprint: Footprint
  readonly occupied: (x: number, z: number) => boolean
  readonly cellAt: (x: number, z: number) => TrailCell | undefined
  readonly street?: (x: number, z: number) => TrailCell | undefined
  readonly accept: (route: AccessRoute) => void
}

const keyAt = ([x, , z]: Vec3) => trailKey(x, z)
const contains = (prefab: IslandPrefab, x: number, z: number) =>
  x >= prefab.minX && x <= prefab.maxX && z >= prefab.minZ && z <= prefab.maxZ

/** Plan a small connected network without reserving space for unsuccessful routes. */
export class TrailNetwork {
  readonly routes: AccessRoute[] = []
  readonly connected = new Set<IslandPrefab>()
  private readonly names = new Map<string, number>()
  private readonly budget = { remaining: 4500 }
  private readonly engineering = { remaining: 700 }
  private readonly trunks: (readonly Vec3[])[]
  private readonly junctionIndex = new TrailJunctions()

  constructor(private readonly root: Vec3, private readonly summits: readonly TrailDestination[],
    private readonly survey: TrailSurvey, private readonly biome: IslandBiome, private readonly seed: number,
    private readonly regionalTrails = false, private readonly completeTrails = false, private readonly sharedTrails = false,
    private readonly prefabCrossings = false, private readonly walkingGrade = false) {
    this.trunks = summits.map(summit => [...summit.approach, ...summit.grade.centers.slice(1)])
  }

  *plan(prefabs: readonly IslandPrefab[], limit: number): Generator<void, void> {
    const ground = this.regionalTrails ? this.survey.structuralGround : this.survey.ground
    if (!ground(this.root[0], this.root[2])) return
    if (this.completeTrails) {
      yield* this.connectAll(prefabs)
      yield
      this.connectRidges()
      if (!this.routes.length && !this.summits.length) this.connectLookout()
      return
    }
    this.connectBuildings(prefabs, limit)
    this.connectRidges()
    if (!this.regionalTrails || this.routes.length || this.summits.length) return
    this.connectLookout()
    if (this.trunks.length && prefabs.length) {
      this.budget.remaining = Math.max(900, this.budget.remaining)
      this.engineering.remaining = Math.max(225, this.engineering.remaining)
      this.connectBuildings(prefabs, limit)
    }
  }

  private add(route: AccessRoute) {
    this.routes.push(route)
    this.survey.accept(route)
  }

  *connectAll(prefabs: readonly IslandPrefab[]): Generator<void, void> {
    const pending = new Set(prefabs)
    for (let pass = 0; pass < 2 && pending.size; pass++) {
      let progress = 0
      for (const prefab of [...pending].sort((a, b) => this.accessPriority(a) - this.accessPriority(b))) {
        yield
        const bridge = bridgeAccess(prefab)
        const entries = bridge ?? this.buildingEntrances(prefab)
        const search = { remaining: this.prefabCrossings ? 720 : this.survey.islandSpan > 1024 ? 780 : Infinity }
        for (const entrance of entries) {
          yield
          const plan = this.approach(prefab, entrance, search)
          if (!plan) continue
          const overgrown = overgrownApproach(prefab)
          const cells = plan.footpath ? plan.cells : finishTrail(plan.cells, this.biome, overgrown, this.seed)
          const path = [...plan.prefix.slice(0, -1), ...cells.map(cell => cell.at)]
          const crossing = bridge && this.adoptBridge(prefab, bridge, entrance, path)
          if (this.prefabCrossings && bridge && !crossing) continue
          const title = entrance.dive ? `Tauchplatz · ${prefab.design.name}`
            : String(prefab.configuration.get('Brückenname') ?? prefab.design.name)
          const count = (this.names.get(title) ?? 0) + 1
          this.names.set(title, count)
          const name = count === 1 ? title : `${title} ${count}`
          const [dx, dz] = entrance.outward
          const diveAt: Vec3 | undefined = entrance.dive ? [entrance.at[0] - dx, entrance.at[1], entrance.at[2] - dz] : undefined
          this.add({ kind: entrance.dive ? 'dive' : 'building', name, path: crossing?.path ?? path,
            cells: crossing ? [...cells, crossing.exit] : cells, overgrown, diveAt,
            bridge: this.prefabCrossings && crossing ? [entrance.at, crossing.exit.at] : undefined, footpath: plan.footpath })
          this.trunks.push(path)
          if (crossing) this.trunks.push(crossing.path)
          this.connected.add(prefab)
          if (this.prefabCrossings && prefab.fit) prefab.describe('Brückenname', name)
          prefab.describe('Zugang', entrance.dive ? 'Ausgeschilderter Tauchplatz' : 'Ausgeschilderter Weg vom Bootssteg')
          pending.delete(prefab)
          progress++
          break
        }
      }
      if (!progress) break
    }
  }

  /** A late discovery earns its site only when the network reaches its authored doorway. */
  private *buildingEntrances(prefab: IslandPrefab): Generator<TrailAccess> {
    yield* prefab.accessPoints
    if (prefab.design.infill === 'afterTrails') return
    yield* perimeterAccess(prefab, this.root, this.survey.structuralGround, this.survey.waterline)
    yield* watersideAccess(prefab, this.root, this.survey.structuralGround, this.survey.waterline)
    yield* this.outsideAccess(prefab)
  }

  private distanceToTrunk({ x, y, z }: IslandPrefab) {
    const target: Vec3 = [x, y, z]
    let distance = trailDistance(target, this.root)
    for (const path of this.trunks) {
      distance = Math.min(distance, trailDistance(target, path.at(-1)!))
      for (let i = 20; i < path.length; i += 40) distance = Math.min(distance, trailDistance(target, path[i]))
    }
    return distance
  }

  private accessPriority(prefab: IslandPrefab) {
    return this.distanceToTrunk(prefab) - (this.prefabCrossings && prefab.fit ? 350 : 0)
  }

  connectSummit(name: string, landing: Vec3, open: (x: number, z: number) => boolean, localStarts?: readonly Vec3[]) {
    const allowed = (x: number, z: number) => open(x, z) && !this.survey.footprint(x, z)
    const plan = this.hikeApproach(landing, allowed, true, localStarts?.map(at => [at]))
    if (!plan) return
    const path = [...plan.prefix.slice(0, -1), ...plan.cells.map(cell => cell.at)]
    const route: AccessRoute = { kind: 'summit', name, path, cells: plan.cells, footpath: true, local: localStarts && true }
    this.add(route)
    if (!localStarts) this.trunks.push(path)
    return route
  }

  connectCave(entrance: CaveEntrance, open: (x: number, z: number) => boolean) {
    const { approach, name, opening } = entrance
    const free = (x: number, z: number) => open(x, z) && !this.survey.footprint(x, z)
    const built = this.sharedApproach(approach, free, { remaining: 440 })
    const hike = !built ? this.hikeApproach(approach, free) : undefined
    const plan = built || hike
    if (!plan) return false
    const cells = built ? finishTrail(plan.cells, this.biome, true, this.seed) : plan.cells
    const path = [...plan.prefix.slice(0, -1), ...cells.map(cell => cell.at)]
    this.add({ kind: 'cave', name, path, cells, caveOpening: opening, footpath: hike?.footpath, overgrown: true })
    this.trunks.push(path)
    return true
  }

  /** Reuse the harbor approach already built by the railway. */
  adoptMetroApproach(name: string, cells: readonly TrailCell[]) {
    this.routes.push({ kind: 'metro', name, cells, path: cells.map(cell => cell.at) })
  }

  /** Tie a station into the walking network, or mark a local approach on separate land. */
  connectMetro(name: string, landing: Vec3, localStarts: readonly Vec3[], clearance: (x: number, z: number) => number) {
    const existing = this.survey.cellAt(landing[0], landing[2])
    if (existing) {
      if (!sameCell(existing.at, landing) || existing.stair !== undefined || existing.ladder) return
      const approaches = [...this.trunks, ...this.routes.filter(route => route.local || route.kind === 'ridge').map(route => route.path)]
      const paths = approaches.flatMap(path => {
        const index = path.findIndex(at => sameCell(at, landing))
        return index > 0 ? [path.slice(0, index + 1)] : []
      }).sort((a, b) => Number(!sameCell(a[0], this.root)) - Number(!sameCell(b[0], this.root)) || a.length - b.length)
      const path = paths[0]
      if (path) {
        this.routes.push({ kind: 'metro', name, cells: [existing], path, local: !sameCell(path[0], this.root) || undefined })
        return
      }
    }
    const free = (x: number, z: number) => !this.survey.footprint(x, z) &&
      (x === landing[0] && z === landing[2] || clearance(x, z) < Infinity)
    const valid: TrailCheck = ({ at: [x, y, z], nativeY = y }) =>
      (x === landing[0] && z === landing[2]) || Math.min(y - 1, nativeY) > clearance(x, z)
    if (!free(landing[0], landing[2])) return
    const plan = this.sharedApproach(landing, free, { remaining: 1250 }, this.walkingGrade, valid)
    if (plan) {
      const cells = finishTrail(plan.cells, this.biome, false, this.seed)
      const path = [...plan.prefix.slice(0, -1), ...cells.map(cell => cell.at)]
      this.add({ kind: 'metro', name, cells, path })
      this.trunks.push(path)
      return
    }
    for (const start of localStarts) {
      const path = this.link(start, landing, free, undefined, { remaining: 180 }, false, false, this.walkingGrade, valid)
      if (!path) continue
      const cells = finishTrail(path, this.biome, false, this.seed)
      this.add({ kind: 'metro', name, cells, path: cells.map(cell => cell.at), local: true })
      return
    }
  }

  /** Chart usable bridges away from the harbour network without inventing an approach. */
  markDetachedBridges(prefabs: readonly IslandPrefab[]) {
    for (const prefab of prefabs) {
      if (!prefab.fit || this.connected.has(prefab)) continue
      const name = prefab.configuration.get('Brückenname')
      const entrances = bridgeAccess(prefab)
      if (typeof name !== 'string' || !entrances) continue
      const [from, to] = entrances
      const crossing = this.adoptBridge(prefab, entrances, from, [from.at])
      if (crossing) {
        this.routes.push({ kind: 'building', name, bridge: [from.at, to.at], path: crossing.path, cells: [], local: true })
      }
    }
  }

  connectSummitRidges(peaks: readonly { name: string; path: readonly Vec3[] }[]) {
    let connected = 0
    const pairs = peaks.flatMap((left, i) => peaks.slice(i + 1).map(right => ({
      left, right, distance: trailDistance(left.path.at(-1)!, right.path.at(-1)!),
    }))).filter(({ distance }) => distance >= 24 && distance <= 400).sort((a, b) => a.distance - b.distance)
    for (const { left, right } of pairs.slice(0, 7)) {
      if (connected === 2) break
      if (this.routes.some(route => route.kind === 'ridge' && [left.name, right.name].includes(route.name) &&
        [left.name, right.name].includes(route.from!))) continue
      const a = this.highJunction(left.path), b = this.highJunction(right.path)
      if (!a || !b) continue
      const low = Math.min(a.at[1], b.at[1])
      const altitude = low - Math.max(20, Math.min(85, Math.floor(low * .17)))
      const route = findAlpineHike(a.at, b.at, (x, z) => {
        const ground = this.hikeGround(x, z)
        if (ground && ground[1] >= altitude) return ground
      }, 7000, 3)
      if (!route || route.length > trailDistance(a.at, b.at) * 2.2 + 12) continue
      const cells = this.hikeCells(route)
      this.add({ kind: 'ridge', name: right.name, from: left.name, footpath: true, cells,
        path: [...left.path.slice(a.index).reverse(), ...route.slice(1, -1), ...right.path.slice(b.index)] })
      connected++
    }
  }

  private highJunction(path: readonly Vec3[]) {
    const top = path.at(-1)![1]
    for (let index = path.length - 6; index >= Math.max(1, path.length - 90); index--) {
      const at = path[index], cell = this.survey.cellAt(at[0], at[2])
      if (at[1] >= top - 30 && cell?.at[1] === at[1] && !cell.work && cell.stair === undefined && !cell.ladder) return { at, index }
    }
  }

  private hikeGround(x: number, z: number) {
    if (!this.survey.occupied(x, z) && !this.survey.footprint(x, z)) return this.survey.ground(x, z)
  }

  private hikeCells(path: readonly Vec3[]) {
    return alpineHikeCells(path, this.survey.naturalSurface ?? (() => Block.Granite))
  }

  private hikeApproach(destination: Vec3, allowed: (x: number, z: number) => boolean, summit = false,
    local?: readonly (readonly Vec3[])[]) {
    if (!allowed(destination[0], destination[2])) return
    const bridgeLandings = this.routes.filter(route => route.bridge && !route.local).map(route => route.path)
      .sort((a, b) => trailDistance(a.at(-1)!, destination) - trailDistance(b.at(-1)!, destination))
    const regular = this.junctionIndex.candidates(this.trunks, destination, allowed, this.survey.cellAt).slice(0, 3)
    const prefixes = local ?? [...regular, ...(summit ? bridgeLandings.slice(0, 2) : []), [this.root]]
    const cache = new Map<number, Vec3 | undefined>()
    const ground: TrailGround = (x, z) => {
      const key = trailKey(x, z)
      if (!cache.has(key)) cache.set(key, allowed(x, z) ? this.hikeGround(x, z) : undefined)
      return cache.get(key)
    }
    for (const [index, prefix] of prefixes.entries()) {
      const start = prefix.at(-1)!
      if (sameCell(start, destination)) return { prefix, cells: this.hikeCells([start]), footpath: true as const }
      const walk = findAlpineHike(start, destination, ground, 4000, 3)
      if (walk) return { prefix, cells: this.hikeCells(walk), footpath: true as const }
      if (summit) {
        const style = trailMaterials(this.biome, this.seed, destination)
        const wet = this.survey.waterline
        const tunnel = engineerTrail(start, destination, ground, style, (x, y, z) => y > wet(x, z), 2)
        if (tunnel?.some(cell => cell.work === 'tunnel') && tunnel.every(cell => cell.work !== 'deck' &&
          (cell.nativeY ?? cell.at[1]) >= cell.at[1] - 2)) return { prefix, cells: tunnel, footpath: true as const }
        if (index < 2) {
          const rock = findRockAscent(start, destination, ground, wet)
          if (rock) {
            const cells = alpineHikeCells(rock, () => style.stone).map(cell => {
              const [x, y, z] = cell.at
              const nativeY = ground(x, z)?.[1] ?? y
              return { ...cell, nativeY, work: nativeY - y >= 5 ? 'tunnel' as const : undefined }
            })
            if (cells.some(cell => cell.work)) return { prefix, cells, footpath: true as const }
          }
        }
      }
      const path = findAlpineHike(start, destination, ground)
      if (!path) continue
      const cells = this.hikeCells(path)
      if (cells.filter(cell => cell.ladder).length <= Math.max(5, Math.floor(cells.length * .22))) {
        return { prefix, cells, footpath: true as const }
      }
    }
    if (summit && !local) for (const prefix of bridgeLandings.slice(0, 2)) {
      const path = findAlpineHike(prefix.at(-1)!, destination, ground, 32000, 22)
      if (!path) continue
      const cells = this.hikeCells(path)
      if (cells.filter(cell => cell.ladder).length <= Math.max(6, path.length * .24)) return { prefix, cells, footpath: true as const }
    }
  }

  private outsideAccess(prefab: IslandPrefab): TrailAccess[] {
    const sides = [[prefab.minX - 1, prefab.z, -1, 0], [prefab.maxX + 1, prefab.z, 1, 0],
      [prefab.x, prefab.minZ - 1, 0, -1], [prefab.x, prefab.maxZ + 1, 0, 1]]
    return sides.flatMap(([x, z, dx, dz]) => {
      const ground = this.survey.ground(x, z)
      return ground ? [{ at: ground, outward: [dx, dz] as const }] : []
    })
  }

  private approach(prefab: IslandPrefab, entrance: TrailAccess, search: { remaining: number }):
    { prefix: readonly Vec3[]; cells: readonly TrailCell[]; footpath?: true } | undefined {
    const apron = this.apron(prefab, entrance)
    const allowed = (x: number, z: number) => !this.survey.footprint(x, z, apron.has(trailKey(x, z)) ? prefab : undefined)
    const destination = entrance.at
    if (!allowed(destination[0], destination[2])) return
    const existing = this.survey.cellAt(destination[0], destination[2])
    if (existing && (existing.at[1] !== destination[1] || existing.stair !== undefined)) return
    if (!existing && this.survey.occupied(destination[0], destination[2])) return
    if (this.sharedTrails) return this.sharedApproach(destination, allowed, search, this.walkingGrade && !entrance.dive) ??
      (this.prefabCrossings && prefab.fit ? this.hikeApproach(destination, allowed) : undefined)
    const options = this.junctions(destination)
    const budget = { remaining: 620 }
    for (const [index, prefix] of options.entries()) {
      const start = prefix.at(-1)!
      if (sameTrailColumn(start, destination) && start[1] === destination[1]) {
        return { prefix, cells: [{ at: start, nativeY: start[1] }] }
      }
      const cells = this.link(start, destination, allowed, undefined, budget, index < 2 || index === options.length - 1)
      if (cells) return { prefix, cells }
    }
  }

  private sharedApproach(destination: Vec3, allowed: (x: number, z: number) => boolean, search: { remaining: number },
    walkingGrade = this.walkingGrade, valid?: TrailCheck) {
    const large = this.survey.islandSpan > 1024
    const candidates = this.junctionIndex.candidates(this.trunks, destination, allowed,
      (x, z) => this.survey.cellAt(x, z) ?? this.survey.street?.(x, z))
    const options = large ? candidates.slice(0, 4) : candidates
    let best: { prefix: readonly Vec3[]; cells: readonly TrailCell[] } | undefined
    let score = Infinity
    const consider = (prefix: readonly Vec3[], cells: readonly TrailCell[] | undefined) => {
      if (!cells) return
      const route = this.junctionIndex.join(prefix, cells)
      const cost = route.cells.reduce((total, cell) => total + (cell.work ? 3 : 1), 0)
      if (cost >= score) return
      best = route
      score = cost
    }
    const attempt = (prefix: readonly Vec3[], allowance: number, longSpan: boolean, naturalOnly = false) => {
      const remaining = Math.min(allowance, search.remaining)
      if (!remaining && naturalOnly) return
      const budget = { remaining }
      consider(prefix, this.link(prefix.at(-1)!, destination, allowed, undefined, budget, longSpan, naturalOnly, walkingGrade, valid))
      search.remaining -= remaining - budget.remaining
    }
    for (const [index, prefix] of options.entries()) {
      const start = prefix.at(-1)!
      if (sameTrailColumn(start, destination) && start[1] === destination[1]) {
        return { prefix, cells: [{ at: start, nativeY: start[1] }] }
      }
      attempt(prefix, large ? 95 : index < 3 ? 160 : 90, false, true)
      if (index >= 2 && score <= trailDistance(options[0].at(-1)!, destination) * 1.2 + 5) return best
    }
    if (best) return best
    for (const [index, prefix] of options.entries()) {
      attempt(prefix, large ? 65 : 90, index < (large ? 1 : 3))
      if (best && (large || index >= 2)) return best
    }
    attempt([this.root], large ? 300 : 420, true)
    return best
  }

  private apron(prefab: IslandPrefab, { at: [x, y, z], outward: [dx, dz] }: TrailAccess) {
    const result = new Set<number>()
    for (let i = 0; i < 24 && contains(prefab, x + dx * i, z + dz * i); i++) {
      const px = x + dx * i, pz = z + dz * i
      const native = this.survey.ground(px, pz)
      const blocked = [1, 2].some(offset => {
        const id = prefab.writtenBlock([px, y + offset, pz])
        return id !== undefined && blocks[id]?.solid
      })
      if (!native || Math.abs(native[1] - y) > 2 || blocked) break
      result.add(trailKey(px, pz))
    }
    return result
  }

  private adoptBridge(prefab: IslandPrefab, bridge: readonly TrailAccess[], entrance: TrailAccess, path: readonly Vec3[]) {
    const side = bridge.indexOf(entrance) === 0 ? -1 : 1
    const end = prefab.fit!.halfLength
    const span = Array.from({ length: 2 * end + 1 }, (_, i) => prefab.world(0, 0, side * (end - i)))
    const at = bridge[side < 0 ? 1 : 0].at
    const [x, y, z] = at
    const native = this.survey.structuralGround(x, z)
    const existing = this.survey.cellAt(x, z)
    const alreadyConnected = this.prefabCrossings && existing && sameCell(existing.at, at) && !existing.work
    if (!native || this.survey.footprint(x, z) || (!alreadyConnected && this.survey.occupied(x, z)) || y <= this.survey.waterline(x, z)) return
    const exit: TrailCell = { at, nativeY: native[1], surface: prefab.palette.stone }
    return { path: [...path, ...span, at], exit }
  }

  private connectBuildings(prefabs: readonly IslandPrefab[], limit: number) {
    const rank = (prefab: IslandPrefab) =>
      trailDistance(this.root, [prefab.x, prefab.y, prefab.z]) - (this.regionalTrails ? (destinationPriority(prefab) ?? 0) * 75 : 0)
    const nearest = prefabs.filter(prefab => this.regionalTrails ? destinationPriority(prefab) !== undefined : prefab.accessPoints.length)
      .sort((a, b) => rank(a) - rank(b)).slice(0, limit * 4)
    const names = new Map<string, number>()
    for (const prefab of nearest) {
      if (this.routes.filter(route => route.kind === 'building').length >= limit) break
      const frontage = this.regionalTrails
        ? perimeterAccess(prefab, this.root, this.survey.structuralGround, this.survey.waterline)
        : []
      for (const entrance of [...prefab.accessPoints, ...frontage]) {
        const [x, y, z] = entrance.at
        const ground = this.regionalTrails ? this.survey.structuralGround : this.survey.ground
        if (!ground(x, z) || this.survey.occupied(x, z)) continue
        const apron = new Set<number>()
        const [dx, dz] = entrance.outward
        for (let i = 0; i < 24 && contains(prefab, x + dx * i, z + dz * i); i++) {
          const px = x + dx * i, pz = z + dz * i
          const native = this.survey.ground(px, pz)
          const blocked = (offset: number) => {
            const id = prefab.writtenBlock([px, y + offset, pz])
            return id !== undefined && blocks[id]?.solid
          }
          if (!native || Math.abs(native[1] - y) > 2 || blocked(1) || blocked(2)) break
          apron.add(trailKey(px, pz))
        }
        const allowed = (px: number, pz: number) =>
          !this.survey.footprint(px, pz, apron.has(trailKey(px, pz)) ? prefab : undefined)
        const destination = entrance.at
        const options = this.junctions(destination)
        for (const prefix of options) {
          const start = prefix.at(-1)!
          const link = this.link(start, destination, allowed)
          if (!link) continue
          const overgrown = this.regionalTrails && overgrownApproach(prefab)
          const cells = this.regionalTrails ? finishTrail(link, this.biome, overgrown, this.seed) : link
          const count = (names.get(prefab.design.name) ?? 0) + 1
          names.set(prefab.design.name, count)
          const name = count === 1 ? prefab.design.name : `${prefab.design.name} ${count}`
          const path = [...prefix.slice(0, -1), ...cells.map(cell => cell.at)]
          this.add({ kind: 'building', name, path, cells, ...(this.regionalTrails && { overgrown }) })
          this.trunks.push(path)
          prefab.describe('Zugang', 'Ausgeschilderter Weg vom Bootssteg')
          break
        }
        if (prefab.configuration.has('Zugang')) break
      }
    }
  }

  private connectLookout() {
    const [x, , z] = this.root
    const allowed = (px: number, pz: number) => !this.survey.footprint(px, pz)
    const ground: TrailGround = (px, pz) => allowed(px, pz) ? this.survey.ground(px, pz) : undefined
    const nearby = [12, 8, 5].flatMap(distance => {
      const at = ground(x, z - distance)
      return at ? [at] : []
    })
    const budget = { remaining: 1000 }
    for (const end of [...lookoutSites(this.root, ground, this.seed), ...nearby]) {
      const link = this.link(this.root, end, allowed, undefined, budget)
      const hike = !link && this.prefabCrossings ? this.hikeApproach(end, allowed, false, [[this.root]]) : undefined
      const cells = link ? finishTrail(link, this.biome, false, this.seed) : hike?.cells
      if (!cells) continue
      const path = cells.map(cell => cell.at)
      this.add({ kind: 'lookout', name: lookoutName(this.biome), cells, path, footpath: hike?.footpath })
      this.trunks.push(path)
      return
    }
  }

  private junctions(destination: Vec3) {
    const candidates = new Map<number, { path: readonly Vec3[]; index: number; branch: Vec3[]; distance: number }>()
    for (const path of this.trunks) for (let i = 8; i < path.length - 5; i += 5) {
      const point = path[i]
      const cell = this.survey.cellAt(point[0], point[2])
      if (!cell || cell.stair !== undefined || cell.work) continue
      for (const [dx, dz] of trailVerge(path, i)) for (const side of [-1, 1]) {
        const branch: Vec3[] = [point]
        for (let offset = 1; offset <= 3; offset++) {
          const next = this.survey.cellAt(point[0] + dx * side * offset, point[2] + dz * side * offset)
          if (!next || next.at[1] !== point[1] || next.stair !== undefined || next.work) break
          branch.push(next.at)
        }
        const edge = branch.at(-1)!
        candidates.set(keyAt(edge), { path, index: i, branch,
          distance: trailDistance(edge, destination) + Math.abs(point[1] - destination[1]) })
      }
    }
    if (this.completeTrails) for (const path of this.trunks) {
      const at = path.at(-1)!
      if (this.survey.footprint(at[0], at[2])) continue
      candidates.set(keyAt(at), { path, index: path.length - 1, branch: [at],
        distance: trailDistance(at, destination) + Math.abs(at[1] - destination[1]) })
    }
    return [...[...candidates.values()].sort((a, b) => a.distance - b.distance).slice(0, 5)
      .map(({ path, index, branch }) => [...path.slice(0, index), ...branch]), [this.root]]
  }

  private ridgeEnds(summit: TrailDestination) {
    const rows = summit.grade.rows
    const ends: { at: Vec3; onward: readonly Vec3[] }[] = []
    for (let i = rows.length - 10; i >= Math.max(1, Math.floor(rows.length * .57)); i -= 3) {
      const { center, cells } = rows[i]
      if (cells.some(cell => cell.stair !== undefined)) continue
      for (const edge of new Set([cells[0].at, cells.at(-1)!.at])) {
        const [, y] = center
        const along = cells.map(cell => cell.at).filter(at => y === at[1] &&
          trailDistance(at, edge) <= trailDistance(center, edge) && trailDistance(at, center) <= trailDistance(center, edge))
          .sort((a, b) => trailDistance(a, edge) - trailDistance(b, edge))
        ends.push({ at: edge, onward: [...along, ...summit.grade.centers.slice(i + 1)] })
      }
    }
    return ends
  }

  private connectRidges() {
    for (const [i, left] of this.summits.entries()) for (const right of this.summits.slice(i + 1)) {
      if (this.routes.filter(route => route.kind === 'ridge').length >= 2) return
      const first = this.ridgeEnds(left), second = this.ridgeEnds(right)
      const pairs = first.flatMap(a => second.map(b => ({ a, b, distance: trailDistance(a.at, b.at) })))
        .filter(({ distance, a, b }) => distance >= 8 && distance <= 560 && Math.abs(a.at[1] - b.at[1]) < distance * .6)
        .sort((a, b) => a.distance - b.distance)
      for (const { a, b } of pairs.slice(0, 12)) {
        const min = Math.min(a.at[1], b.at[1]) - 32
        const max = Math.max(a.at[1], b.at[1]) + 42
        const allowed = (x: number, z: number) => !this.survey.footprint(x, z)
        const cells = this.link(a.at, b.at, allowed, [min, max])
        if (!cells || cells.length > trailDistance(a.at, b.at) * 2.5) continue
        const path = [...a.onward.slice().reverse(), ...cells.slice(1, -1).map(cell => cell.at), ...b.onward]
        this.add({ kind: 'ridge', name: right.name, from: left.name, path, cells })
        break
      }
    }
  }

  private link(start: Vec3, end: Vec3, allowed: (x: number, z: number) => boolean, band?: readonly [number, number],
    available = this.budget, longSpan = true, naturalOnly = false, walkingGrade = this.walkingGrade, additionalCheck?: TrailCheck) {
    const distance = trailDistance(start, end)
    if (distance === 0 || (!this.completeTrails && distance > 1900)) return
    const reusable = (x: number, z: number) => {
      if (!this.completeTrails) return
      const cell = this.survey.cellAt(x, z)
      if (cell) return cell.stair === undefined && !cell.work && !cell.ladder ? cell : undefined
      return this.survey.street?.(x, z)
    }
    const free = (x: number, z: number) => allowed(x, z) && (!this.survey.occupied(x, z) || reusable(x, z) ||
      sameTrailColumn([x, 0, z], start) || sameTrailColumn([x, 0, z], end))
    const cached = new Map<number, Vec3 | undefined>()
    const levels = new Map<number, number>()
    const level = (ground: TrailGround, x: number, z: number) => {
      if (!free(x, z)) return
      const native = reusable(x, z)?.at ?? ground(x, z)
      if (native && (!band || (native[1] >= band[0] && native[1] <= band[1]))) return native
    }
    const survey: TrailGround = (x, z) => {
      const key = trailKey(x, z)
      if (!cached.has(key)) cached.set(key, level(this.survey.ground, x, z))
      return cached.get(key)
    }
    const style = trailMaterials(this.biome, this.seed, end)
    const underlay: TrailGround = (x, z) => free(x, z) ? this.survey.structuralGround(x, z) : undefined
    const water = (x: number, z: number) => {
      const key = trailKey(x, z)
      if (!levels.has(key)) levels.set(key, this.survey.waterline(x, z))
      return levels.get(key)!
    }
    const dry = (x: number, y: number, z: number) => y > water(x, z) && (!band || (y >= band[0] && y <= band[1]))
    const foundation = (path: readonly TrailCell[] | undefined) => path && this.regionalTrails ? path.map(cell => {
      const [x, , z] = cell.at
      const level = water(x, z)
      if (!cell.work && cell.nativeY === level + 1 && underlay(x, z)?.[1] === level) return { ...cell, nativeY: level }
      return cell
    }) : path
    const valid = this.regionalTrails ? (cell: TrailCell) => {
      const { at: [x, y, z], stair } = cell
      const existing = reusable(x, z)
      return dry(x, y, z) && (!existing || (y === existing.at[1] && stair === undefined)) && (!additionalCheck || additionalCheck(cell))
    } : undefined
    const build = (a: Vec3, b: Vec3, gentle = false) => {
      const path = engineerTrail(a, b, underlay, style, dry, gentle ? 2 : 1, gentle)
      if (this.prefabCrossings && !gentle && path?.some(cell => cell.work === 'deck')) return
      if (path && (!valid || path.every(valid))) return this.completeTrails ? masonryCrossings(path, style, 'deck') : path
    }
    const bypass = () => distance <= 206
      ? build(start, end) ?? (walkingGrade ? build(start, end, true) : undefined) : undefined
    const suspended = () => {
      if (!this.completeTrails || !longSpan || this.prefabCrossings) return
      const path = suspensionTrail(start, end, underlay, water, style, (x, z) => reusable(x, z)?.at[1], this.sharedTrails)
      if (path?.every(({ at: [x, y, z] }) => dry(x, y, z))) return path
    }
    if (!survey(start[0], start[2]) || !survey(end[0], end[2])) {
      if (naturalOnly) return
      const short = this.regionalTrails && !band ? bypass() : undefined
      return short ?? suspended()
    }
    const budget = { remaining: Math.max(0, Math.min(available.remaining, band ? 190 : 420)) }
    const initial = budget.remaining
    const options = { valid }
    const natural = searchTrail(start, end, survey, distance > 500 ? 24 : 12, budget, options) ??
      searchTrail(start, end, survey, band ? 5 : 7, budget, options)
    available.remaining -= initial - budget.remaining
    const direct = (path: readonly TrailCell[]) => path.length <= distance * (band ? 1.6 : 1.9) + 12
    const route = natural && direct(natural) ? natural : undefined
    const paving = route?.map(cell => ({ ...cell, surface: style.paving,
      stair: cell.stair === undefined ? undefined : style.stairs + cell.stair - Block.StoneStairs }))
    if (walkingGrade && paving && distance <= 206 &&
      elevationTravel(paving) - Math.abs(start[1] - end[1]) >= Math.max(6, distance / 20)) {
      const gentle = build(start, end, true)
      if (gentle && walkingGradeCost(gentle) < walkingGradeCost(paving)) return foundation(gentle)
    }
    if (naturalOnly) return foundation(paving)
    const cells = paving ?? bypass()
    if (cells || natural || !this.regionalTrails) return foundation(cells ?? natural)
    if (band) return suspended()
    const assisted = { remaining: Math.min(225, this.engineering.remaining) }
    const allowance = assisted.remaining
    const result = searchTrail(start, end, survey, 18, assisted, { ...options, engineered: build })
    this.engineering.remaining -= allowance - assisted.remaining
    return foundation(result) ?? suspended()
  }
}

/** Expand where the terrain can carry the width, keeping the graded center intact. */
export function widenNetworkRoute(cells: readonly TrailCell[], ground: TrailGround, available: (x: number, z: number, y: number) => boolean,
  style: ReturnType<typeof trailMaterials>, seed: number) {
  const path = cells.map(cell => cell.at)
  const result = new Map(cells.map(cell => [keyAt(cell.at), cell]))
  for (let i = 1; i < cells.length - 1; i++) {
    const cell = cells[i]
    const [x, y, z] = cell.at
    const straight = trailVerge(path, i)
    if (straight.length !== 1) continue
    const [[dx, dz]] = straight
    for (const side of [-1, 1]) for (let lane = 1; lane <= (style.timber || cell.work ? 1 : 2); lane++) {
      const nx = x + dx * lane * side, nz = z + dz * lane * side
      if (!available(nx, nz, y) || result.has(trailKey(nx, nz))) break
      const native = ground(nx, nz)
      if (!native) break
      const offset = native[1] - y
      if (cell.work === 'tunnel' ? offset < 5 || offset > 45 : cell.work === 'deck' ? offset < -30 || offset > 2 :
        cell.work === 'suspension' ? offset > 2 : Math.abs(offset) > 2) break
      if (lane === 2 && (Math.floor(i / 17) + seed) % 3 === 0) break
      result.set(trailKey(nx, nz), { ...cell, at: [nx, y, nz], nativeY: native[1],
        columnSupport: cell.work === 'suspension' ? cell.columnSupport && native[1] > y - 34 : cell.columnSupport })
    }
  }
  return result.values()
}
