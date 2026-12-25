import { architectureDirections } from '../blocks/geometry'
import { planAlpineExpeditions } from './alpine-expeditions'
import { Block } from './block-ids'
import { connectDockTrail } from './dock-trail-approach'
import { GradedTrail, trailKey as key, type TrailCell } from './graded-trail'
import { BIOME_TRAILS_GENERATOR_VERSION, CONNECTED_PREFABS_GENERATOR_VERSION, CONNECTED_TRAILS_GENERATOR_VERSION, HEIGHT, LANTERN_TRAILS_GENERATOR_VERSION, MOUNTAIN_TRAILS_GENERATOR_VERSION,
  ALPINE_EXPEDITIONS_GENERATOR_VERSION, SHARED_TRAILS_GENERATOR_VERSION, SUMMIT_VARIANTS_GENERATOR_VERSION, TRAIL_NETWORK_GENERATOR_VERSION, VARIED_TRAILS_GENERATOR_VERSION,
  WALKING_GRADE_GENERATOR_VERSION, WIDE_TRAILS_GENERATOR_VERSION,
  chunkOf, columnKey, insideIsland, type Vec3 } from './grid'
import type { MountainAscent } from './mountain-ascent'
import { traceTrail } from './mountain-trail-path'
import { hashAt } from './noise'
import gipfelkreuz from './prefabs/island/definitions/mountain/gipfelkreuz'
import invertedCross, { decorateInvertedSummit } from './prefabs/island/definitions/mountain/inverted-gipfelkreuz'
import almhuette from './prefabs/island/definitions/mountain/wander-almhuette'
import { IslandPrefab } from './prefabs/island/island-prefab'
import { prefabPalette } from './prefabs/island/palette'
import type { IslandPrefabs } from './prefabs/island/placement'
import type { PrefabColumn } from './prefabs/prefab-column'
import { summitName } from './summit-name'
import type { Terrain } from './terrain'
import { engineerTrail, trailMaterials } from './trail-engineering'
import { trailTunnelRoof } from './trail-headroom'
import { TrailLanterns } from './trail-lanterns'
import { TrailNetwork, widenNetworkRoute, type AccessRoute } from './trail-network'
import { TrailRails } from './trail-rails'
import { TrailSigns } from './trail-signs'
import { IslandCaves } from './caves/island-caves'
import { CAVE_GENERATOR_VERSION, CAVE_NETWORK_GENERATOR_VERSION } from './grid'
import { markTrailNetwork } from './trail-wayfinding'
import { trailVerge } from './trail-verge'
import { TrailWorks } from './trail-works'
import type { MetroWorks } from './metro/works'
import { metroWalkingLanding, metroTrailStarts } from './metro/walking-access'

interface MountainTrail {
  readonly ascent: readonly Vec3[]
  readonly hutApproach: readonly Vec3[]
  readonly hut: IslandPrefab
  readonly cross: IslandPrefab
  readonly grade?: GradedTrail
  readonly dockApproach?: readonly Vec3[]
  readonly name?: string
}

export type TrailFootprint = Pick<IslandPrefab, 'minX' | 'maxX' | 'minZ' | 'maxZ'>

const inFootprint = ([x, , z]: Vec3, prefab: TrailFootprint) =>
  x >= prefab.minX && x <= prefab.maxX && z >= prefab.minZ && z <= prefab.maxZ

/** Survey complete trails once per island and index the finished route by column. */
export class MountainTrails {
  readonly trails: readonly MountainTrail[]
  readonly features: readonly IslandPrefab[]
  private readonly cells = new Map<number, TrailCell>()
  private readonly columns = new Map<string, TrailCell[]>()
  private readonly lamps = new TrailLanterns()
  private readonly rails = new TrailRails()
  private readonly signs: TrailSigns
  private readonly works: TrailWorks
  private network?: TrailNetwork
  private metroClearance?: (x: number, z: number) => number
  private metroDockFixture?: (x: number, z: number) => boolean
  caves?: IslandCaves
  private landmarks?: IslandPrefabs
  private hubSign?: Vec3
  private readonly approachBudget = { remaining: 6500 }

  constructor(private readonly terrain: Terrain, private readonly seed: number) {
    this.signs = new TrailSigns(terrain.biome, this.prefabCrossings ? 9 : 0)
    this.works = new TrailWorks(this.sharedTrails, this.walkingGrade ? seed : undefined)
    const trails: MountainTrail[] = []
    const features: IslandPrefab[] = []
    this.trails = trails
    this.features = features
    const density = terrain.discoveryDensity
    if (terrain.version < MOUNTAIN_TRAILS_GENERATOR_VERSION || density === 'wild' || density === 'vereinzelt') return
    const rich = density === 'reich'
    const candidates = [...terrain.mountainAscents.entries()]
    if (this.connected && candidates.length > 1) {
      const [x, , z] = terrain.dock.trailHead
      const distance = ({ points: [[px, pz]] }: MountainAscent) => Math.hypot(px - x, pz - z)
      candidates.sort((a, b) => distance(a[1]) - distance(b[1]))
    }
    for (const [index, route] of candidates) {
      if (this.connected && this.approachBudget.remaining <= 0) break
      if (!rich && hashAt(index, 1391, 0, seed) > .74) continue
      const trail = this.plan(route) ?? (this.varied ? this.plan(route, false) : undefined)
      if (!trail) continue
      trails.push(trail)
      features.push(trail.hut, trail.cross)
      if (trails.length >= (rich ? 3 : 2)) break
    }
    if (this.broad) for (const trail of this.trails) {
      this.widenApproach(trail.dockApproach!)
      this.widenApproach(trail.hutApproach)
    }
    if (this.connected && !this.extended) this.markTrailheads()
    if (this.broad) this.lightTrails()
  }

  /** Connect public station exits after metro placement has finished reading the base trails. */
  connectMetro(metro: MetroWorks) {
    if (!this.network || !metro.network.stops.length) return
    this.metroDockFixture = metro.reservesDockFixture.bind(metro)
    const clearance = new Map<number, number>()
    this.metroClearance = (x, z) => {
      const address = key(x, z)
      let level = clearance.get(address)
      if (level === undefined) {
        level = this.caves?.surface(x, z) !== undefined ? Infinity : metro.trailClearance(x, z)
        clearance.set(address, level)
      }
      return level
    }
    const { stops, dockPath } = metro.network
    for (const stop of stops) {
      if (stop.sharedEntrance !== undefined) continue
      const landing = metroWalkingLanding(stop)
      const name = `U-Bahn · ${stop.name}`
      const dockEnd = stop.dockAccess ? dockPath?.findIndex(({ at }) =>
        at[0] === landing[0] && at[1] === landing[1] && at[2] === landing[2]) ?? -1 : -1
      if (dockPath && dockEnd > 0) {
        this.network.adoptMetroApproach(name, dockPath.slice(0, dockEnd + 1))
        continue
      }
      this.network.connectMetro(name, landing, metroTrailStarts(stop, landing, (x, z) => this.fixtureGround(x, z)),
        this.metroClearance)
    }
    this.works.finish(this.structuralGround.bind(this), this.dressingOccupied, this.cell.bind(this))
    this.markTrailheads()
    this.metroClearance = undefined
    this.metroDockFixture = undefined
  }

  get accessRoutes(): readonly AccessRoute[] { return this.network?.routes ?? [] }

  /**
   * Connect the surveyed summit paths and entrances after prefab footprints are final.
   * Cache walking surfaces and structural ground separately since they differ on ice and in water.
   */
  *extend(landmarks: IslandPrefabs): Generator<void, void> {
    if (!this.extended || this.landmarks || (!this.regionalTrails && this.terrain.discoveryDensity === 'wild')) return
    this.landmarks = landmarks
    const [x, y, z] = this.terrain.dock.trailHead
    if (this.completeTrails) this.hubSign = this.reserveHubSign(x, y, z)
    const surveyedGround = new Map<number, Vec3 | null>()
    const ground = (x: number, z: number, structural = false) => {
      const address = key(x, z) * 2 + Number(structural)
      let at = surveyedGround.get(address)
      if (at === undefined) {
        at = (structural ? this.structuralGround(x, z) : this.approachGround(x, z)) ?? null
        if (surveyedGround.size >= 65_536) surveyedGround.clear()
        surveyedGround.set(address, at)
      }
      return at ?? undefined
    }
    const network = this.network = new TrailNetwork([x, y, z - 1], this.trails.map(trail => ({
      name: trail.name!, approach: trail.dockApproach!, grade: trail.grade!,
    })), {
      islandSpan: Math.max(this.terrain.width, this.terrain.depth),
      ground, structuralGround: (x, z) => ground(x, z, true),
      naturalSurface: ([x, y, z]) => this.terrain.naturalSurfaceBlock(x, z, y),
      waterline: this.terrain.waterlineAt.bind(this.terrain), footprint: this.footprint.bind(this),
      occupied: (px, pz) => this.occupied([px, 0, pz]), cellAt: this.cell.bind(this),
      street: this.completeTrails ? this.street.bind(this) : undefined,
      accept: route => this.buildAccess(route),
    },
    this.terrain.biome, this.seed, this.regionalTrails, this.completeTrails, this.sharedTrails, this.prefabCrossings, this.walkingGrade)
    const density = this.terrain.discoveryDensity
    const destinations = this.completeTrails ? landmarks.features.filter(prefab => !this.features.includes(prefab)) : landmarks.features
    yield* network.plan(destinations, density === 'reich' ? 6 : density === 'vereinzelt' || density === 'wild' ? 1 : 4)
    function* connect(prefab: IslandPrefab) {
      yield* network.connectAll([prefab])
      return network.connected.has(prefab)
    }
    if (this.completeTrails) yield* landmarks.finishConnections(new Set([...this.features, ...network.connected]), connect, this.prefabCrossings)
    yield
    if (this.prefabCrossings) this.network.markDetachedBridges(landmarks.features)
    if (this.prefabCrossings && this.terrain.biome === 'alpen' && (density === 'normal' || density === 'reich')) {
      const old = this.trails.map(trail => ({
        at: trail.ascent.at(-1)!, name: trail.name!, path: [...trail.dockApproach!, ...trail.ascent.slice(1)],
      }))
      planAlpineExpeditions(this.terrain, this.seed, this.network, old,
        (x, z) => this.occupied([x, 0, z]) || this.footprint(x, z),
        prefab => landmarks.addTrailDestination(prefab))
    }
    if (this.terrain.version >= CAVE_GENERATOR_VERSION) {
      yield
      this.caves = new IslandCaves(this.terrain, this.seed,
        (x, z) => this.occupied([x, 0, z]) || this.footprint(x, z) || !!this.street(x, z),
        (entrance, free) => this.network!.connectCave(entrance, free))
    }
    if (this.completeTrails) yield* landmarks.connectTrailInfill(connect)
    this.caves?.openRifts()
    this.works.finish(this.structuralGround.bind(this), this.dressingOccupied, this.cell.bind(this))
    this.markTrailheads()
    surveyedGround.clear()
  }

  private reserveHubSign(x: number, y: number, z: number) {
    for (const back of [1, 2, 3, 5]) for (const dx of [2, -2, 3, -3, 5, -5]) {
      const base = this.fixtureGround(x + dx, z - back)
      if (base && Math.abs(base[1] - y) <= 4) return base
    }
  }

  private buildAccess(route: AccessRoute) {
    if (route.footpath) {
      this.buildFootpath(route)
      return
    }
    const style = trailMaterials(this.terrain.biome, this.seed, route.cells.at(-1)!.at)
    const [endX, , endZ] = route.path.at(-1)!
    const widen = widenNetworkRoute(route.cells, this.structuralGround.bind(this),
      (x, z, y) => !this.occupied([x, 0, z]) && !this.footprint(x, z) && !this.street(x, z) &&
        (!this.metroClearance || Math.min(this.terrain.surface(x, z), y - 1) > this.metroClearance(x, z)) &&
        (!route.caveOpening || Math.hypot(endX - x, endZ - z) >= 4), style, this.seed)
    const placed = new Set<number>()
    for (const cell of widen) {
      const [x, , z] = cell.at
      if (this.street(x, z)) continue
      if (this.completeTrails && !this.cell(x, z)) placed.add(key(x, z))
      this.indexCell(cell)
    }
    this.works.decorate(route.cells, style, this.structuralGround.bind(this),
      this.dressingOccupied, (x, z) => !this.completeTrails || placed.has(key(x, z)) ? this.cell(x, z) : undefined,
      route.overgrown)
    if (route.diveAt) {
      const [x, , z] = route.diveAt
      const ice = this.terrain.iceSurface(x, z, this.terrain.surface(x, z))
      if (ice !== undefined) this.works.openDiveHole(route.diveAt, ice)
    }
    this.lamps.addGuideLights(route.cells.filter(cell => !cell.work).map(cell => cell.at), this.seed,
      this.fixtureGround, (x, z) => this.rails.topAt(x, z), route.overgrown ? 32 : 8)
  }

  private buildFootpath(route: AccessRoute) {
    for (const cell of route.cells) this.indexCell(cell)
    const points = route.cells.map(cell => cell.at)
    for (const [i, cell] of route.cells.entries()) {
      if (cell.work || cell.surface !== Block.LarchBoards) continue
      const [x, y, z] = cell.at
      for (const [dx, dz] of trailVerge(points, i)) for (const side of [-1, 1]) {
        const nx = x + dx * side, nz = z + dz * side
        const ground = this.fixtureGround(nx, nz)
        if (ground && Math.abs(y - ground[1]) <= 3) {
          this.indexCell({ at: [nx, y, nz], nativeY: ground[1], surface: Block.LarchBoards })
        }
      }
    }
    const style = trailMaterials(this.terrain.biome, this.seed, route.cells.at(-1)!.at)
    this.works.decorate(route.cells, style, this.structuralGround.bind(this),
      this.dressingOccupied, this.cell.bind(this), true)
    this.lamps.addGuideLights(route.cells.filter(cell => !cell.work).map(cell => cell.at),
      this.seed, this.fixtureGround, () => undefined, 22)
  }

  private dressingOccupied = (x: number, z: number) => this.occupied([x, 0, z]) || this.footprint(x, z) || this.metroFixtureBlocked(x, z) ||
    (this.walkingGrade && !!this.street(x, z))

  private metroFixtureBlocked(x: number, z: number) {
    return this.metroDockFixture?.(x, z) || (!!this.metroClearance && this.terrain.surface(x, z) <= this.metroClearance(x, z))
  }

  surface(x: number, z: number): [number, number] | undefined {
    const cell = this.cell(x, z)
    if (cell && !cell.work) return [cell.at[1], cell.surface ?? Block.GardenPaving]
  }

  *surfacePaths(): IterableIterator<[number, number, number]> {
    for (const [key, cell] of this.cells) if (!cell.work) yield [key, cell.at[1], cell.surface ?? Block.GardenPaving]
  }

  /** Preserve the footing of both surface paths and excavated trail tunnels. */
  caveCeiling(x: number, z: number) {
    return (this.cell(x, z)?.at[1] ?? Infinity) - 3
  }

  private cell(x: number, z: number) {
    if (Number.isInteger(x) && Number.isInteger(z)) return this.cells.get(key(x, z))
  }

  hasSurfaceTrail(x: number, z: number) {
    const cell = this.cell(x, z)
    return cell !== undefined && cell.work !== 'tunnel'
  }

  dockAccessAt(x: number, z: number) {
    const cell = this.cell(x, z)
    return this.lamps.has(x, z) || this.rails.has(x, z) || this.signs.has(x, z) ? null : cell
  }

  reserveTree(x: number, z: number) {
    return this.hasSurfaceTrail(x, z) || this.lamps.has(x, z) || this.rails.has(x, z) || this.signs.has(x, z)
  }
  *workBlocks(): IterableIterator<[Vec3, number]> {
    for (const cell of this.cells.values()) {
      if (cell.work !== 'deck' && cell.work !== 'suspension') continue
      yield [cell.at, cell.surface ?? Block.Boards]
      if (cell.stair !== undefined) yield [[cell.at[0], cell.at[1] + 1, cell.at[2]], cell.stair]
    }
    yield* this.works.overview()
  }
  topY(cx: number, cz: number) {
    const chunk = columnKey(cx, cz)
    let top = this.works.topY(chunk)
    for (const { at: [, y], ladder } of this.columns.get(chunk) ?? []) {
      top = Math.max(top, y + (this.sharedTrails ? 7 : 4), ladder ? ladder.top + 1 : 0)
    }
    return top
  }
  lanternBlocks() { return this.lamps.overview() }
  railBlocks() { return this.rails.overview() }
  signBlocks() { return this.signs.overview() }
  directions(at: Vec3) { return this.signs.atBlock(at) }

  intersects(prefab: TrailFootprint) {
    if (this.networkCaves && this.caves?.intersects(prefab)) return true
    if (this.features.some(feature =>
      prefab.minX <= feature.maxX && prefab.maxX >= feature.minX &&
      prefab.minZ <= feature.maxZ && prefab.maxZ >= feature.minZ)) return true
    for (let cz = chunkOf(prefab.minZ); cz <= chunkOf(prefab.maxZ); cz++) {
      for (let cx = chunkOf(prefab.minX); cx <= chunkOf(prefab.maxX); cx++) {
        const chunk = columnKey(cx, cz)
        if (this.columns.get(chunk)?.some(cell => inFootprint(cell.at, prefab)) ||
          this.lamps.at(chunk).some(lamp => inFootprint(lamp.base, prefab)) ||
          this.rails.at(chunk).some(rail => inFootprint(rail.base, prefab)) ||
          this.signs.at(chunk).some(sign => inFootprint(sign.base, prefab))) return true
      }
    }
    return false
  }

  stamp(column: PrefabColumn, cx: number, cz: number) {
    const chunk = columnKey(cx, cz)
    const cellAt = this.cell.bind(this)
    for (const cell of this.columns.get(chunk) ?? []) {
      const { at: [x, y, z], stair, ladder, nativeY = y, surface = Block.GardenPaving, work, columnSupport } = cell
      if (nativeY < y && (work !== 'deck' && work !== 'suspension' || columnSupport)) {
        column.fill([x, nativeY + 1, z], [x, y, z], Block.Stone)
      }
      column.write(x, y, z, surface)
      const nextToTunnel = this.sharedTrails && (work === 'tunnel' ||
        architectureDirections.some(([dx, dz]) => this.cell(x + dx, z + dz)?.work === 'tunnel'))
      const ceiling = nextToTunnel ? trailTunnelRoof(cell, cellAt, this.walkingGrade) - 1 : y + (this.wide ? 4 : 3)
      column.fill([x, y + 1, z], [x, work === 'tunnel' ? ceiling : Math.max(nativeY, ceiling), z], Block.Air)
      if (stair !== undefined) column.write(x, y + 1, z, stair)
      // Leave a final rung above the rock lip so the player can step onto the landing.
      if (ladder) column.fill([x, y + 1, z], [x, ladder.top + 1, z], ladder.id)
    }
    this.lamps.stamp(column, chunk)
    this.rails.stamp(column, chunk)
    this.signs.stamp(column, chunk)
    this.works.stamp(column, chunk)
  }

  private get networkCaves() { return this.terrain.version >= CAVE_NETWORK_GENERATOR_VERSION }
  private get wide() { return this.terrain.version >= WIDE_TRAILS_GENERATOR_VERSION }
  private get varied() { return this.terrain.version >= VARIED_TRAILS_GENERATOR_VERSION }
  private get connected() { return this.terrain.version >= CONNECTED_TRAILS_GENERATOR_VERSION }
  private get broad() { return this.terrain.version >= LANTERN_TRAILS_GENERATOR_VERSION }
  private get regionalTrails() { return this.terrain.version >= BIOME_TRAILS_GENERATOR_VERSION }
  private get completeTrails() { return this.terrain.version >= CONNECTED_PREFABS_GENERATOR_VERSION }
  private get sharedTrails() { return this.terrain.version >= SHARED_TRAILS_GENERATOR_VERSION }
  private get walkingGrade() { return this.terrain.version >= WALKING_GRADE_GENERATOR_VERSION }
  private get prefabCrossings() { return this.terrain.version >= ALPINE_EXPEDITIONS_GENERATOR_VERSION }
  private get extended() { return this.terrain.version >= TRAIL_NETWORK_GENERATOR_VERSION }

  private ground = (x: number, z: number): Vec3 | undefined => {
    const terrain = this.terrain
    if (!insideIsland(x, z, terrain.width, terrain.depth) || (Math.abs(x) < 22 && z > 19) ||
      terrain.reservesDock(x, x, z, z)) return
    const y = terrain.surface(x, z)
    if (y <= terrain.waterlineAt(x, z) || y >= HEIGHT - 8 || terrain.forbiddenPrefabGround(x, z, y)) return
    return [x, y, z]
  }

  private plan(route: MountainAscent, winding = true): MountainTrail | undefined {
    const grade = this.wide ? GradedTrail.survey(route.points.map(([x, z]) => [Math.round(x), Math.round(z)]),
      this.ground, this.broad ? 5 : undefined, false, this.varied ? this.seed : undefined, winding) : undefined
    const ascent = this.wide ? grade?.centers : traceTrail(route.points, this.ground)
    if (!ascent || ascent.length < 20 || (grade ? [...grade.cells.values()].some(cell => this.occupied(cell.at)) :
      ascent.some(at => this.occupied(at)))) return
    const summit = ascent.at(-1)!
    if (!this.summitFits(summit)) return
    const hut = this.findHut(ascent, grade)
    if (!hut) return
    const facing = grade ? this.approachBearing(grade) : undefined
    const cross = this.invertedSummit(summit, ascent, hut.prefab, grade) ?? this.prefab(gipfelkreuz, summit, facing)
    const approach = this.connected && grade ? this.dockApproach(grade, hut.prefab, cross) : undefined
    if (this.connected && !approach) return
    cross.describe('Aufstieg', `${ascent.length - 1} m`)
    if (approach) cross.describe('Vom Bootssteg', `${approach.path.length + ascent.length - 2} m`)
    cross.describe('Höhengewinn', `${summit[1] - ascent[0][1]} m`)
    if (grade) {
      for (const cell of grade.cells.values()) this.indexCell(cell)
      for (const cell of hut.branch!.cells.values()) this.indexCell(cell)
      if (approach) for (const cell of approach.cells) this.indexCell(cell)
      if (approach?.cells.some(cell => cell.work)) {
        const style = trailMaterials(this.terrain.biome, this.seed, approach.cells[0].at)
        this.works.decorate(approach.cells, style, this.structuralGround.bind(this),
          (x, z) => this.occupied([x, 0, z]) || inFootprint([x, 0, z], hut.prefab) ||
            inFootprint([x, 0, z], cross), this.cell.bind(this))
      }
      if (this.walkingGrade) {
        this.works.markTrail(ascent.map(([x, , z]) => this.cell(x, z)!))
      }
      const verge = (x: number, z: number) => {
        const ground = this.ground(x, z)
        if (ground && !this.occupied(ground) && !inFootprint(ground, hut.prefab) && !inFootprint(ground, cross)) return ground
      }
      if (!this.broad) this.lamps.addSections(grade, this.seed, verge)
      if (this.varied) {
        this.rails.protect(grade, verge)
        const widths = grade.rows.map(row => row.cells.length)
        const narrowest = Math.min(...widths), widest = Math.max(...widths)
        cross.describe('Wegbreite', narrowest === widest ? `${widest} Blöcke` : `${narrowest}–${widest} Blöcke`)
      }
    } else {
      this.index(ascent)
      this.index(hut.approach)
    }
    const name = this.extended ? summitName(summit, this.seed, new Set(this.trails.map(trail => trail.name!))) : undefined
    if (name) cross.describe('Gipfelname', name)
    return { ascent, hutApproach: hut.approach, hut: hut.prefab, cross, grade, dockApproach: approach?.path, name }
  }

  private approachGround(x: number, z: number): Vec3 | undefined {
    const at = this.structuralGround(x, z, true)
    if (at && at[1] > this.terrain.waterlineAt(x, z)) return at
  }

  private structuralGround(x: number, z: number, standAboveIce = false): Vec3 | undefined {
    const { terrain } = this
    if (!insideIsland(x, z, terrain.width, terrain.depth) || Math.hypot(x, z) < 13 ||
      (z >= terrain.dock.trailHead[2] && terrain.dock.reserves(x, x, z, z))) return
    const y = terrain.surface(x, z)
    const unsafe = this.regionalTrails ? terrain.naturalSurfaceBlock(x, z, y) === Block.Lava : terrain.forbiddenPrefabGround(x, z, y)
    if ((!this.completeTrails && y < 0) || y >= HEIGHT - 8 || unsafe) return
    const ice = this.regionalTrails ? terrain.iceSurface(x, z, y) : undefined
    if (ice !== undefined) return [x, ice + Number(standAboveIce), z]
    return [x, y, z]
  }

  private footprint(x: number, z: number, except?: IslandPrefab) {
    return this.landmarks?.at(chunkOf(x), chunkOf(z)).some(prefab => prefab !== except && inFootprint([x, 0, z], prefab)) ?? false
  }

  private street(x: number, z: number): TrailCell | undefined {
    if (this.completeTrails && this.terrain.urban?.roads.surface(x, z) === Block.Asphalt) {
      const at = this.approachGround(x, z)
      if (at) return { at, surface: Block.Asphalt }
    }
  }

  private fixtureGround = (x: number, z: number) => {
    if (this.occupied([x, 0, z]) || this.footprint(x, z) || this.metroFixtureBlocked(x, z) ||
      this.street(x, z) || this.caves?.surface(x, z) !== undefined) return
    if (!this.regionalTrails) return this.approachGround(x, z)
    const ground = this.structuralGround(x, z)
    if (ground && ground[1] >= this.terrain.waterlineAt(x, z)) return ground
  }

  private widenApproach(path: readonly Vec3[]) {
    // Leave the last cell to the original junction or to the hut's doorway.
    for (let i = 0; i < path.length - 1; i++) {
      const [x, y, z] = path[i]
      const center = this.cell(x, z)
      if (!center || center.at[1] !== y || center.work) continue
      for (const [dx, dz] of trailVerge(path, i)) for (const side of [-1, 1]) {
        const nx = x + dx * side, nz = z + dz * side
        if (this.occupied([nx, y, nz])) continue
        const base = this.approachGround(nx, nz)
        if (base && Math.abs(base[1] - y) <= 3) {
          this.indexCell({ ...center, at: [nx, y, nz], nativeY: base[1] })
        }
      }
    }
  }

  private lightTrails() {
    const verge = (x: number, z: number) => this.occupied([x, 0, z]) ? undefined : this.approachGround(x, z)
    const railing = (x: number, z: number) => this.rails.topAt(x, z)
    for (const trail of this.trails) {
      this.lamps.addGuideLights([...trail.dockApproach!, ...trail.ascent.slice(1)], this.seed, verge, railing)
      this.lamps.addGuideLights(trail.hutApproach, this.seed, verge, railing)
    }
  }

  private dockApproach(grade: GradedTrail, hut: IslandPrefab, cross: IslandPrefab) {
    const cache = new Map<number, Vec3 | undefined>()
    const ground = (x: number, z: number) => {
      const address = key(x, z)
      if (!cache.has(address)) {
        const at = this.approachGround(x, z)
        const blocked = at && (this.lamps.has(x, z) || this.rails.has(x, z) ||
          [hut, cross, ...this.features].some(prefab => inFootprint(at, prefab)))
        cache.set(address, blocked ? undefined : at)
      }
      return cache.get(address)
    }
    return connectDockTrail(this.terrain.dock.trailHead, grade,
      this.trails.flatMap(trail => trail.dockApproach ? [trail.dockApproach] : []),
      (x, z) => this.cell(x, z), ground, this.approachBudget, this.extended
        ? (a, b, available) => {
          const cells = engineerTrail(a, b, available, trailMaterials(this.terrain.biome, this.seed, a))
          if (!this.prefabCrossings || !cells?.some(cell => cell.work === 'deck')) return cells
        }
        : undefined)
  }

  private markTrailheads() {
    markTrailNetwork(this.signs, this.fixtureGround, this.trails, this.accessRoutes, this.extended, this.hubSign,
      this.sharedTrails, this.terrain.biome === 'alpen')
  }

  private approachBearing(grade: GradedTrail) {
    const [x, , z] = grade.centers.at(-1)!
    const [px, , pz] = grade.centers.at(-2)!
    return architectureDirections.findIndex(([dx, dz]) => grade.axis === 0 ? dx === px - x : dz === pz - z)
  }

  private invertedSummit(summit: Vec3, ascent: readonly Vec3[], hut: IslandPrefab, grade?: GradedTrail) {
    const [sx, sy, sz] = summit
    if (this.terrain.version < SUMMIT_VARIANTS_GENERATOR_VERSION || hashAt(sx, sy + 4200, sz, this.seed) >= .19) return
    const path = new Map(ascent.slice(0, -1).map(([x, y, z]) => [key(x, z), y]))
    const [px, , pz] = ascent[ascent.length - 2]
    const facing = grade ? this.approachBearing(grade) : architectureDirections.findIndex(([dx, dz]) => sx + dx === px && sz + dz === pz)
    for (const direction of [facing, (facing + 2) % 4]) {
      const cross = this.prefab(invertedCross, grade ? [sx, sy + 1, sz] : summit, direction)
      const available = (x: number, z: number) => {
        const ground = this.ground(x, z)
        if (ground && !path.has(key(x, z)) && !grade?.cells.has(key(x, z)) &&
          !this.occupied(ground) && !inFootprint(ground, hut)) return ground
      }
      if (decorateInvertedSummit(cross, available) < 3) continue
      const clear = [...cross.overview()].every(([at]) => {
        const [x, y, z] = at
        const floor = path.get(key(x, z))
        return (floor === undefined || y > floor + 4) && !this.occupied(at) && !inFootprint(at, hut)
      })
      if (clear) return cross
    }
  }

  private summitFits([x, y, z]: Vec3) {
    if (Math.hypot(x, z) < 36) return false
    for (let dz = -12; dz <= 12; dz += 3) {
      for (let dx = -12; dx <= 12; dx += 3) {
        if (this.terrain.surface(x + dx, z + dz) > y + 4) return false
      }
    }
    return true
  }

  private findHut(ascent: readonly Vec3[], grade?: GradedTrail) {
    const main = new Set((grade ? [...grade.cells.values()].map(cell => cell.at) : ascent).map(([x, , z]) => key(x, z)))
    const midpoint = Math.floor(ascent.length * .52)
    const reach = Math.min(40, Math.floor(ascent.length * .18))
    const directions = architectureDirections.length
    for (let delta = 0; delta <= reach; delta += 3) {
      for (const offset of delta ? [-delta, delta] : [0]) {
        const row = grade?.rows[midpoint + offset]
        const [x, y, z] = ascent[midpoint + offset]
        const bearing = Math.floor(hashAt(x, 1392, z, this.seed) * directions)
        for (let turn = 0; turn < directions; turn++) {
          const direction = (bearing + turn) % directions
          const [dx, dz] = architectureDirections[direction]
          if (grade && (grade.axis === 0 ? dx !== 0 : dz !== 0)) continue
          const verge = row?.cells[dx + dz > 0 ? row.cells.length - 1 : 0]
          const edge: Vec3 | undefined = verge && [verge.at[0], y + Number(verge.stair !== undefined), verge.at[2]]
          const [startX, , startZ] = edge ?? [x, y, z]
          const porchX = startX + dx * 4, porchZ = startZ + dz * 4
          const branch = edge && GradedTrail.survey([[startX, startZ], [porchX, porchZ]], (px, pz) =>
            px === startX && pz === startZ ? edge : this.ground(px, pz), 1, true)
          const approach = row ? branch?.centers : traceTrail([[x, z], [porchX, porchZ]], this.ground)
          if (!approach || approach.slice(1).some(at => main.has(key(at[0], at[2])) || this.occupied(at))) continue
          const base = approach.at(-1)![1]
          const prefab = this.prefab(almhuette, [porchX + dx * 3, base, porchZ + dz * 3], (direction + 2) % directions)
          if (this.hutFits(prefab, main)) {
            prefab.describe('Zugang', 'Wanderweg zum Gipfel')
            return { prefab, approach, branch }
          }
        }
      }
    }
  }

  private hutFits(prefab: IslandPrefab, main: ReadonlySet<number>) {
    if (Math.hypot(prefab.x, prefab.z) < 36) return false
    for (let z = prefab.minZ; z <= prefab.maxZ; z++) {
      for (let x = prefab.minX; x <= prefab.maxX; x++) {
        const ground = this.ground(x, z)
        if (!ground || ground[1] < prefab.y - 9 || ground[1] > prefab.y + 2 ||
          main.has(key(x, z)) || this.occupied(ground)) return false
      }
    }
    return true
  }

  private prefab(design: IslandPrefab['design'], at: Vec3, facing?: number) {
    const hue = Math.floor(hashAt(at[0], 1393, at[2], this.seed) * 24)
    const palette = prefabPalette(this.terrain.biome, design, hue)
    return new IslandPrefab(design, at, this.seed, palette,
      (x, z) => this.terrain.surface(x, z), undefined, facing)
  }

  private occupied(at: Vec3) {
    const [x, , z] = at
    return (this.hubSign?.[0] === x && this.hubSign[2] === z) ||
      this.cell(x, z) !== undefined || this.reserveTree(x, z) || this.works.occupied(x, z) ||
      this.features.some(feature => inFootprint(at, feature))
  }

  private index(path: readonly Vec3[]) {
    for (const [i, at] of path.entries()) {
      const [x, y, z] = at
      const address = key(x, z)
      if (this.cells.has(address)) continue
      const cell: TrailCell = { at }
      const previous = path[i - 1], next = path[i + 1]
      if (previous && next && (previous[0] === next[0] || previous[2] === next[2])) {
        const higher = [previous, next].filter(neighbor => neighbor[1] === y + 1)
        if (higher.length === 1) {
          const direction = architectureDirections.findIndex(([dx, dz]) => x + dx === higher[0][0] && z + dz === higher[0][2])
          if (direction !== -1) cell.stair = Block.StoneStairs + direction
        }
      }
      this.indexCell(cell)
    }
  }

  private indexCell(cell: TrailCell) {
    const [x, , z] = cell.at
    const address = key(x, z)
    if (this.cells.has(address)) return
    this.cells.set(address, cell)
    const chunk = columnKey(chunkOf(x), chunkOf(z))
    const cells = this.columns.get(chunk)
    if (cells) cells.push(cell)
    else this.columns.set(chunk, [cell])
  }
}
