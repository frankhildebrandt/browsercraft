import { Block } from './block-ids'
import { planCableways } from './cableway/plan'
import type { CablewayRoute } from './cableway/route'
import { CablewayWorks } from './cableway/works'
import { CaveBrush } from './caves/cave-brush'
import type { ColumnVoxels } from './column-voxels'
import { ALPINE_HORNS_GENERATOR_VERSION, ALPINE_RANGES_GENERATOR_VERSION, AREA, BIOME_TRAILS_GENERATOR_VERSION,
  CAVE_GENERATOR_VERSION, CAVE_NETWORK_GENERATOR_VERSION, CITADEL_GENERATOR_VERSION, CONNECTED_PREFABS_GENERATOR_VERSION, CONNECTED_TRAILS_GENERATOR_VERSION, GENERATOR_VERSION, METRO_GENERATOR_VERSION, METRO_NETWORK_GENERATOR_VERSION, METRO_STATIONS_GENERATOR_VERSION, SIZE,
  CABLEWAY_GENERATOR_VERSION, METRO_COVERAGE_GENERATOR_VERSION, METRO_INTERCHANGE_GENERATOR_VERSION, MOON_SITES_GENERATOR_VERSION,
  PREFAB_DISTRIBUTION_GENERATOR_VERSION, TRAIL_NETWORK_GENERATOR_VERSION,
  VARIED_TRAILS_GENERATOR_VERSION, chunkOf, columnIndex, islandMin, playableGenerator } from './grid'
import { alpineRange } from './alpine-ranges'
import type { Vec3 } from './grid'
import { BiomeLandscape } from './biome-landscape'
import { BiomeVariation, REGIONAL_TERRAIN_HEIGHT } from './biome-variation'
import { islandBiome } from './biomes'
import { expeditionDensity, hasRocketPort, islandLayoutSeed, splitExpeditionSeed, type ExpeditionDensity } from './expedition-density'
import type { IslandBiome, WorldBiome } from './biomes'
import { isMoonBiome } from './moon/biomes'
import { LUNAR_GRAVITY } from './moon/gravity'
import { MoonLandscape } from './moon/landscape'
import { foodForBiome } from './foods'
import { DockLayout } from './dock'
import { chooseDockSite } from './dock-site'
import { forageSpot } from './forage'
import { springMoisture } from './steppe-biome'
import { starterFuel, visitVeins } from './geology'
import type { Geology } from './geology'
import { IslandShape } from 'slop3.js/terrain/islands'
import { IslandFlora } from './island-flora'
import { islandDimensions, validIslandSize } from './island-size'
import type { IslandWidth } from './island-size'
import { islandOutline } from './island-outlines'
import type { IslandOutline } from './island-outlines'
import { type TrailFootprint, MountainTrails } from './mountain-trails'
import { planMetro } from './metro/plan'
import { planMetroNetwork } from './metro/regional-network'
import { MetroWorks } from './metro/works'
import { METRO_TRAILS_GENERATOR_VERSION } from './grid'
import { hashAt, noise, seedHash } from './noise'
import { PALM_REACH } from './palm-shape'
import { riverbed, type RiverChannel, type RiverSample } from './river-channel'
import { planRivers } from './river-plan'
import { RIVER_WATER } from './water-level'
import { CROWN_RADIUS, treeKind } from './tree-crowns'
import type { TreeAnchor, TreeKind } from './tree-crowns'
import { chooseCitadelRidge, type CitadelRidge } from './prefabs/ice-citadel/ridge'
import { citadelDesign } from './prefabs/ice-citadel/fortress'
import { IndexedIslandPrefab } from './prefabs/indexed-island-prefab'
import { prefabPalette } from './prefabs/island/palette'
import { BuriedWorks } from './prefabs/buried-works'
import { PrefabColumn } from './prefabs/prefab-column'
import { planBridges } from './prefabs/island/bridge-placement'
import { IslandPrefabs } from './prefabs/island/placement'
import type { IslandPrefab } from './prefabs/island/island-prefab'
import type { PrefabSite } from './prefabs/island/prefab-design'
import { TreePrefab } from './prefabs/tree'
import { placeUplandLakes } from './upland-lakes'
import type { UplandLake } from './upland-lakes'

import { OCEAN_FLOOR, WATERLINE, shore } from './ocean'

export { WATERLINE } from './ocean'
export type TerrainLayout = Terrain['layout']
type StarterTree = readonly [x: number, z: number, kind: TreeKind]
const TREES: readonly StarterTree[] = [[1, 7, 'oak'], [7, 1, 'poplar'], [-7, 3, 'willow'], [9, -5, 'spruce']]
const TREE_GRID = 5
const VEIN_COVER = 5
const inRiver = (sample: RiverSample | undefined, level: number) =>
  sample !== undefined && sample.distance <= sample.width && sample.level === level

export class Terrain {
  readonly moon?: MoonLandscape
  readonly worldBiome: WorldBiome
  /** Terrestrial palette for island-only systems, including the soundtrack. */
  readonly biome: IslandBiome
  readonly width: IslandWidth
  readonly depth: IslandWidth
  readonly shape: IslandOutline
  readonly geology: Geology
  readonly discoveryDensity: ExpeditionDensity
  /** Whether the seed asks for the ocean liner to lie at this island. */
  readonly linerPort: boolean
  private readonly landscape?: BiomeLandscape
  private readonly regional?: BiomeVariation
  private readonly seed: number
  private readonly sourceSeed: string
  private readonly outline: IslandShape
  private readonly ridge: [number, number]
  private readonly lake: [number, number]
  private readonly starterTrees: readonly StarterTree[]
  private readonly flora: IslandFlora
  private uplandLakes?: readonly UplandLake[]
  private riverChannels?: readonly RiverChannel[]
  private islandPrefabs?: IslandPrefabs
  private hayMeadows: { x: number; z: number; radiusX: number; radiusZ: number }[] = []
  private mountainTrails?: MountainTrails
  private trailsPrepared = false
  private metroTrailsPrepared = false
  private planningMetro = false
  private dockLayout?: DockLayout
  private metroWorks?: MetroWorks
  private cableRoutes?: readonly CablewayRoute[]
  private cableWorks?: CablewayWorks
  private buriedWorks?: BuriedWorks
  private readonly citadelRidge?: CitadelRidge

  constructor(seed: string, readonly version = GENERATOR_VERSION, width?: IslandWidth, shape?: IslandOutline,
    readonly biomeOverride?: WorldBiome, depth = width) {
    if (!playableGenerator(version)) throw new Error('Die Insel muss mit dem aktuellen Generator neu erzeugt werden.')
    if (width !== undefined && !validIslandSize(width, depth, version)) throw new Error('Diese Inselgröße ist nicht verfügbar.')
    const layoutSeed = islandLayoutSeed(seed, version)
    this.sourceSeed = seed
    this.seed = seedHash(layoutSeed)
    this.discoveryDensity = isMoonBiome(biomeOverride) ? 'wild' : expeditionDensity(seed)
    this.linerPort = !isMoonBiome(biomeOverride) && splitExpeditionSeed(seed).linerPort
    const dimensions = islandDimensions(seed, version, width, depth)
    this.width = dimensions.width
    this.depth = dimensions.depth
    this.shape = islandOutline(seed, version, shape)
    this.outline = new IslandShape(this.seed, this.width, this.shape, this.depth)
    this.worldBiome = biomeOverride ?? islandBiome(seed, version)
    if (isMoonBiome(this.worldBiome)) {
      this.moon = new MoonLandscape(this.worldBiome, this.seed, this.width, version >= MOON_SITES_GENERATOR_VERSION)
      this.biome = this.moon.palette
      this.uplandLakes = []
      this.riverChannels = []
      this.cableRoutes = []
      this.trailsPrepared = this.metroTrailsPrepared = true
    } else this.biome = this.worldBiome
    this.flora = new IslandFlora(this.biome, this.seed)
    if (!this.moon && this.biome !== 'temperate') this.landscape = new BiomeLandscape(this.biome, this.seed, this.outline, this.discoveryDensity,
      version >= ALPINE_HORNS_GENERATOR_VERSION,
      this.biome === 'alpen' && version >= ALPINE_RANGES_GENERATOR_VERSION ? alpineRange(layoutSeed, this.seed) : undefined)
    this.geology = { seed: this.seed, minerals: this.landscape?.expanded?.minerals }
    this.ridge = this.outline.point(-.42, -.31)
    this.lake = this.outline.point(.43, -.35)
    if (this.biome === 'temperate') {
      this.regional = new BiomeVariation(this.biome, this.seed, this.outline.scale, this.ridge)
    }
    if (!this.moon && version >= CITADEL_GENERATOR_VERSION) {
      this.citadelRidge = chooseCitadelRidge(this.biome, this.discoveryDensity, this.outline,
        this.seed, (x, z) => this.landscapeHeight(x, z))
    }
    const look = this.landscape?.spawnLook
    this.starterTrees = look ? alpineStarterTrees(look.yaw) : TREES
  }

  /** All terrain workers must recreate the world from its actual biome, including on moons. */
  get layout() {
    const { sourceSeed: seed, version: generator, width, depth, shape, worldBiome: biome } = this
    return { seed, generator, width, depth, shape, biome }
  }

  static fromLayout({ seed, generator, width, shape, biome, depth }: TerrainLayout) {
    return new Terrain(seed, generator, width, shape, biome, depth)
  }

  get minX() { return islandMin(this.width) }
  get minZ() { return islandMin(this.depth) }
  get maxX() { return this.minX + this.width - 1 }
  get maxZ() { return this.minZ + this.depth - 1 }

  edgeDistance(x: number, z: number) {
    return Math.min(x - this.minX, this.maxX + 1 - x, z - this.minZ, this.maxZ + 1 - z)
  }

  /** The view from a standing position toward the island's landmark, where the biome has one. */
  lookFrom(position: readonly [number, number, number]) { return this.landscape?.lookFrom(position) }
  get alpineRange() { return this.landscape?.alpineRange }
  get alpineSummitHints() { return this.landscape?.alpineSummitHints ?? [] }
  get summitHints() { return this.landscape?.summitHints ?? [] }
  get harborProfile() { return this.landscape?.harborProfile }
  get fjord() { return this.landscape?.fjord }
  get rift() { return this.landscape?.rift }
  get urban() { return this.landscape?.urban }
  private get coastalDock() {
    return this.version >= VARIED_TRAILS_GENERATOR_VERSION && Boolean(this.harborProfile || this.fjord)
  }

  get dock() {
    if (!this.dockLayout) {
      const surface = (x: number, z: number) => this.surface(x, z)
      const site = this.coastalDock
        ? chooseDockSite(this.seed, this.width, this.maxZ, surface,
          (x, z) => this.outline.inlandDistance(x, z) >= -9) : undefined
      this.dockLayout = new DockLayout(this.sourceSeed, surface, this.depth, site, this.version >= CONNECTED_TRAILS_GENERATOR_VERSION,
        this.moon ? 'moon' : hasRocketPort(this.sourceSeed, this.version) ? 'island' : undefined)
    }
    return this.dockLayout
  }

  reservesDock(minX: number, maxX: number, minZ: number, maxZ: number) {
    return this.coastalDock ? this.dock.reserves(minX, maxX, minZ, maxZ) :
      this.dock.station?.reserves(minX, maxX, minZ, maxZ) ?? false
  }

  regionalPrefabSite(site: PrefabSite, attempt: number, seed: number) {
    return this.fjord?.landmarkSite(site, attempt, seed) ?? this.rift?.landmarkSite(site, attempt, seed)
  }

  get mountainAscents() { return this.landscape?.ascents?.routes ?? [] }
  get hikingTrails() { return this.trailPlan.trails }
  get caveEntrances() {
    this.prepareBaseTrails()
    return this.trailPlan.caves?.entrances ?? []
  }
  get accessRoutes() {
    this.prepareTrails()
    return this.trailPlan.accessRoutes
  }
  trailWorkBlocks() {
    this.prepareTrails()
    return this.trailPlan.workBlocks()
  }
  trailLanternBlocks() {
    this.prepareTrails()
    return this.trailPlan.lanternBlocks()
  }
  trailRailBlocks() { return this.trailPlan.railBlocks() }
  trailSignBlocks() {
    this.prepareTrails()
    return this.trailPlan.signBlocks()
  }
  trailDirections(at: Vec3) {
    this.prepareTrails()
    return this.trailPlan.directions(at)
  }

  /** Resolve routes after prefab placement without adding trail work to site-only surveys. */
  prepareTrails() {
    for (const _ of this.trailPlanningSteps()) { /* Consume the plan synchronously. */ }
  }

  /** Allow the server to service requests while it prepares an unpublished island. */
  *trailPlanningSteps(): Generator<void, void> {
    yield* this.baseTrailPlanningSteps()
    if (this.version >= METRO_TRAILS_GENERATOR_VERSION && !this.planningMetro && !this.metroTrailsPrepared) {
      const metro = this.metro
      if (metro) this.trailPlan.connectMetro(metro)
      this.metroTrailsPrepared = true
    }
  }

  private *baseTrailPlanningSteps() {
    if (this.version < TRAIL_NETWORK_GENERATOR_VERSION || this.trailsPrepared) return
    yield
    const trails = this.trailPlan
    yield
    yield* trails.extend(this.prefabPlan)
    if (this.biome === 'alpen') {
      this.hayMeadows = this.prefabPlan.features.filter(site => site.design.family === 'appenzell-farm').map(site => {
        const verge = 14 + 8 * site.roll(714)
        return { x: (site.minX + site.maxX) / 2, z: (site.minZ + site.maxZ) / 2,
          radiusX: (site.maxX - site.minX) / 2 + verge, radiusZ: (site.maxZ - site.minZ) / 2 + verge }
      })
    }
    this.trailsPrepared = true
  }

  private prepareBaseTrails() {
    for (const _ of this.baseTrailPlanningSteps()) { /* Consume the plan synchronously. */ }
  }
  reservesTrail(prefab: TrailFootprint) {
    return this.version >= CONNECTED_TRAILS_GENERATOR_VERSION && this.trailPlan.intersects(prefab)
  }

  private get trailPlan() { return this.mountainTrails ??= new MountainTrails(this, this.seed) }

  reservesMountainAscent(x: number, z: number, reach: number) {
    return this.landscape?.ascents?.reserves(x, z, reach) ?? false
  }

  get metroIslets() { return this.outline.islets() }

  get cableways(): readonly CablewayRoute[] {
    return this.cableRoutes ??= this.version >= CABLEWAY_GENERATOR_VERSION ? planCableways(this) : []
  }

  installCableways(routes: readonly CablewayRoute[]) {
    this.cableRoutes ??= routes
  }

  *cablewayBlocks() {
    const works = this.cablewayWorks
    if (works) yield* works.overview()
  }

  private get cablewayWorks() {
    if (this.cableways.length) return this.cableWorks ??= new CablewayWorks(this.cableways, (x, z) => this.surface(x, z))
  }

  dockTrailAt(x: number, z: number) { return this.trailPlan.dockAccessAt(x, z) }

  get metro(): MetroWorks | undefined {
    if (this.moon || this.version < METRO_GENERATOR_VERSION) return
    if (this.metroWorks) return this.metroWorks
    // Station placement reads the base walking network. The station paths are added once placement is final.
    this.planningMetro = true
    try {
      return this.metroWorks = new MetroWorks(this.version >= METRO_NETWORK_GENERATOR_VERSION
        ? planMetroNetwork(this, this.seed) : planMetro(this, this.seed, this.version >= METRO_STATIONS_GENERATOR_VERSION),
        this.version >= METRO_COVERAGE_GENERATOR_VERSION ? this : undefined)
    } finally {
      this.planningMetro = false
    }
  }

  get lakes() {
    return this.uplandLakes ??= placeUplandLakes(this.seed, this.width, this.biome, (x, z) => this.landscapeHeight(x, z), this.depth,
      (x, z, reach) => this.reservesMountainAscent(x, z, reach))
  }

  get rivers() {
    return this.riverChannels ??= planRivers(this.seed, this.biome, this.outline, (x, z) => this.landscapeHeight(x, z),
      (x, z, reach) => Math.hypot(x, z) < 37 + reach || (Math.abs(x) < 19 + reach && z > 8) ||
        this.reservesMountainAscent(x, z, reach) || this.lakes.some(lake => Math.hypot(x - lake.x, z - lake.z) < lake.reach + reach))
  }

  /** Rooms and tunnels below the island. Planning them digs into the caves, so ask before carving a chunk. */
  private get buried() {
    if (!this.buriedWorks) {
      const connected = this.version >= CAVE_NETWORK_GENERATOR_VERSION
      this.buriedWorks = new BuriedWorks(this, this.seed, connected ? this.preparedCaves : undefined)
    }
    return this.buriedWorks
  }

  /** Hidden tunnels under inhabited houses. */
  get secretPassages() { return this.moon ? [] : this.buried.passages }

  private get preparedCaves() {
    this.prepareTrails()
    return this.trailPlan.caves
  }

  /** Ground height including the cracks and gorges that open the caves. */
  openGround(x: number, z: number) {
    return Math.min(this.surface(x, z), this.preparedCaves?.surface(x, z) ?? Infinity)
  }

  get prefabs() {
    return this.moon ? this.surfacePrefabs : [...this.surfacePrefabs, ...this.buried.prefabs]
  }

  get surfacePrefabs() {
    if (this.version >= CONNECTED_PREFABS_GENERATOR_VERSION) this.prepareBaseTrails()
    return this.sites.features
  }

  prefabAt(position: Vec3) {
    if (this.version >= CONNECTED_PREFABS_GENERATOR_VERSION) this.prepareBaseTrails()
    const surface = this.sites.featureAt(position)
    if (surface) return surface
    if (!this.moon) return this.buried.at(position)
  }

  nearbyPrefabs(x: number, z: number, reach: number) {
    const sites = this.nearbySurfacePrefabs(x, z, reach)
    if (!this.moon) for (const prefab of this.buried.near(x, z, reach)) sites.add(prefab)
    return sites
  }

  nearbySurfacePrefabs(x: number, z: number, reach: number) {
    const found = new Set<IslandPrefab>()
    this.prepareBaseTrails()
    for (let cz = chunkOf(z - reach); cz <= chunkOf(z + reach); cz++) {
      for (let cx = chunkOf(x - reach); cx <= chunkOf(x + reach); cx++) {
        for (const feature of this.sites.at(cx, cz)) found.add(feature)
      }
    }
    return found
  }

  /** Pull on bodies and loose blocks as a share of the pull on an island. */
  get gravity() { return this.moon ? LUNAR_GRAVITY : 1 }

  /** Moons have no air, so nothing carries a glider there. */
  get airless() { return this.moon !== undefined }

  /** Built places of this world: lunar finds on a moon, the island plan anywhere else. */
  private get sites() { return this.moon?.sites ?? this.prefabPlan }

  private get prefabPlan() {
    if (!this.islandPrefabs) {
      const seed = this.seed ^ seedHash(`${this.biome}:${this.width}:${this.shape}`)
      const crossings = this.discoveryDensity === 'wild' || this.discoveryDensity === 'vereinzelt' ? [] :
        planBridges(this, this.outline.islets(), seed).filter(bridge => !this.trailPlan.intersects(bridge) &&
          !this.reservesDock(bridge.minX, bridge.maxX, bridge.minZ, bridge.maxZ))
      const sites = [...crossings, ...this.trailPlan.features]
      const ridge = this.citadelRidge
      if (ridge) {
        const design = citadelDesign(ridge)
        sites.push(new IndexedIslandPrefab(design, [ridge.x, ridge.base, ridge.z], seed, prefabPalette(this.biome, design, 0),
          (x, z) => this.surface(x, z), undefined, ridge.rotation))
      }
      this.islandPrefabs = new IslandPrefabs(this, seed, undefined, sites)
    }
    return this.islandPrefabs
  }

  surface(x: number, z: number): number {
    if (this.moon) return this.moon.sample(x, z)[0]
    return this.surfaceFromBase(x, z, this.landscapeHeight(x, z), this.riverAt(x, z))
  }

  naturalSurfaceBlock(x: number, z: number, height = this.surface(x, z)) {
    return this.moon?.sample(x, z)[1] ?? this.surfaceLayer(x, z, height)[0]
  }

  /** Return the surface of natural ice only where the column actually generates an ice cap. */
  iceSurface(x: number, z: number, height: number) {
    if (height >= WATERLINE || !this.landscape?.frozen(x, z, height)) return
    const river = this.riverAt(x, z)
    const level = this.waterline(x, z, river)
    return level === WATERLINE && !inRiver(river, level) ? level : undefined
  }

  private riverAt(x: number, z: number) {
    let nearest: RiverSample | undefined
    for (const river of this.rivers) {
      const sample = river.sample(x, z)
      if (sample && (!nearest || sample.distance < nearest.distance)) nearest = sample
    }
    return nearest
  }

  private surfaceFromBase(x: number, z: number, base: number, river: RiverSample | undefined) {
    let height = base
    for (const lake of this.lakes) height = lake.terrain(x, z, height)
    const natural = river ? riverbed(height, river) : height
    return this.citadelRidge?.surface(x, z, natural) ?? natural
  }

  waterlineAt(x: number, z: number) { return this.moon ? 0 : this.waterline(x, z, this.riverAt(x, z)) }

  private waterline(x: number, z: number, river: RiverSample | undefined) {
    return this.lakes.find(lake => lake.covers(x, z))?.level ??
      (river && river.distance <= river.width ? river.level : WATERLINE)
  }

  private landscapeHeight(x: number, z: number, coast = this.outline.inlandDistance(x, z), floor = this.seaFloor(x, z, coast)): number {
    if (floor < OCEAN_FLOOR) return floor
    if (this.landscape) return this.landscape.surface(x, z, coast)
    const broad = noise(x / 64, z / 64, this.seed)
    const hills = noise(x / 25, z / 25, this.seed + 2)
    const detail = noise(x / 9, z / 9, this.seed + 3)
    const lake = Math.max(0, 1 - Math.hypot((x - this.lake[0]) / 30,
      (z - this.lake[1]) / 26))
    const ridge = Math.max(0, 1 - Math.hypot((x - this.ridge[0]) / 65, (z - this.ridge[1]) / 61))
    const base = 25 + broad * 15 + hills * 12 + detail * 4 - lake * 31 + ridge * (19 + hills * 14)
    const natural = this.regional?.height(base, x, z) ?? base
    const clearing = Math.max(0, 1 - Math.hypot(x, z) / 20)
    const shoulder = 37 + x * .08 + z * .13
    const inland = Math.max(12, natural * (1 - clearing) + shoulder * clearing)
    const height = shore.coast(coast, inland)
    return Math.floor(Math.min(REGIONAL_TERRAIN_HEIGHT - SIZE, height))
  }

  private seaFloor(x: number, z: number, distance = this.outline.inlandDistance(x, z)) {
    const outline = this.outline
    const edge = this.edgeDistance(x + .5, z + .5)
    if (distance < -17) {
      const shelf = outline.offshoreShelf(x, z)
      const bank = shelf > 0 ? 2 - noise(x / 39, z / 42, this.seed + 1117) * 21 : 0
      return shore.bed(distance / Math.sqrt(outline.scale), edge, shelf, bank)
    }
    return shore.floor(distance, edge)
  }

  /** Store one seabed height per horizontal cell instead of allocating deep water voxels. */
  underwaterFloors(cx: number, cz: number, surface: Uint16Array) {
    let floors: Int16Array<ArrayBuffer> | undefined
    const hasRail = this.version >= METRO_COVERAGE_GENERATOR_VERSION && this.metro?.has(cx, cz)
    const useSurface = this.version >= METRO_INTERCHANGE_GENERATOR_VERSION
    for (let index = 0; index < AREA; index++) {
      const waterAtZero = surface[index] === Block.Water
      if (!waterAtZero && !hasRail) continue
      const x = cx * SIZE + index % SIZE, z = cz * SIZE + Math.floor(index / SIZE)
      const floor = useSurface ? this.surface(x, z) : this.seaFloor(x, z)
      if (floor < 0 && (waterAtZero || useSurface || this.surface(x, z) < 0)) {
        (floors ??= new Int16Array(AREA))[index] = floor
      }
    }
    return floors
  }

  private temperateSurface(x: number, z: number, height: number) {
    const nearShore = height <= WATERLINE + 3 && this.outline.inlandDistance(x, z) < 17
    if (height <= WATERLINE + 1 || nearShore) return Block.Sand
    if (Math.hypot((x - this.ridge[0]) / 19, (z - this.ridge[1]) / 15) < .72) return Block.Stone
    if (height >= 49 + noise(x / 24, z / 24, this.seed + 5) * 10) return Block.Stone
    return Block.Meadow
  }

  sampleSurface(x: number, z: number): [height: number, block: number] {
    if (this.moon) return this.sampleSurveyedSurface(x, z)
    this.prepareTrails()
    return this.sampleSurveyedSurface(x, z, this.trailPlan.caves?.surface(x, z), this.trailPlan.surface(x, z))
  }

  surveyedPaths() { this.prepareTrails(); return this.trailPlan.surfacePaths() }
  surveyedCuts() { this.prepareTrails(); return this.trailPlan.caves?.surfaceCuts() ?? [] }

  sampleSurveyedSurface(x: number, z: number, cut?: number, trail?: [number, number]): [height: number, block: number] {
    if (this.moon) {
      const [height, block] = this.moon.sample(x, z)
      return [height, block]
    }
    if (cut !== undefined) return [cut, this.landscape?.mountainRock ?? Block.Stone]
    const river = this.riverAt(x, z)
    const height = this.surfaceFromBase(x, z, this.landscapeHeight(x, z), river)
    const level = this.waterline(x, z, river)
    if (trail && this.version >= BIOME_TRAILS_GENERATOR_VERSION && trail[0] > level) return trail
    if (level > WATERLINE && height < level) return [level, Block.Water]
    if (!inRiver(river, level) && this.landscape?.frozen(x, z, height)) return [WATERLINE, Block.Ice]
    return trail ?? [height, this.surfaceLayer(x, z, height)[0]]
  }

  get forestLeaves() { return this.landscape?.profile.leaves ?? Block.Leaves }

  /** Estimate the visible canopy from the same density and treeline as the voxel trees. */
  forestCoverage(x: number, z: number, height: number, block: number) {
    if (this.moon || height <= this.waterlineAt(x, z) || block === Block.Lava || block === Block.Water || this.trailPlan.hasSurfaceTrail(x, z) ||
      this.trailPlan.caves?.surface(x, z) !== undefined ||
      (!this.landscape && block !== Block.Meadow)) return 0
    return this.treeChance(x, z, height) * Math.min(1, Math.max(0, (Math.hypot(x, z) - 14) / 8))
  }

  private treeChance(x: number, z: number, height?: number) {
    for (const meadow of this.hayMeadows) {
      const dx = (x - meadow.x) / meadow.radiusX, dz = (z - meadow.z) / meadow.radiusZ
      if (dx * dx + dz * dz < 1) return 0
    }
    const forest = noise(x / 29, z / 29, this.seed + 8)
    if (!this.landscape) return (forest > .52 ? .72 : .08) * (this.regional?.treeCover(x, z) ?? 1)
    const ground = height ?? this.surface(x, z)
    const density = this.landscape.treeChance(x, z, ground, forest)
    return this.biome === 'grauweite' ? Math.max(density, springMoisture(this.lakes, x, z, ground) * (.38 + .33 * forest)) : density
  }

  private surfaceLayer(x: number, z: number, height: number) {
    if (this.biome === 'grauweite' && springMoisture(this.lakes, x, z, height) > .24) return [Block.SpringLoam, Block.Earth]
    return this.landscape?.layer(x, z, height) ?? this.temperateLayer(x, z, height)
  }

  forbiddenPrefabGround(x: number, z: number, height: number) {
    return Boolean(this.landscape?.frozen(x, z, height)) || this.surfaceLayer(x, z, height)[0] === Block.Lava
  }

  generate(cx: number, cz: number): Uint16Array<ArrayBuffer> {
    return this.generateColumn(cx, cz).data
  }

  /** Survey once how high caves may reach below the ground, the trails and the cellars of a chunk. */
  private caveRoof(cx: number, cz: number, surface: (x: number, z: number) => number) {
    const features = this.version >= CAVE_NETWORK_GENERATOR_VERSION ? this.prefabPlan.at(cx, cz) : []
    const roofs = Int16Array.from({ length: AREA }, (_, index) => {
      const x = cx * SIZE + index % SIZE, z = cz * SIZE + Math.floor(index / SIZE)
      const cellars = features.filter(feature => x >= feature.minX && x <= feature.maxX && z >= feature.minZ && z <= feature.maxZ)
      return Math.min(surface(x, z) - 7, this.trailPlan.caveCeiling(x, z), ...cellars.map(({ minY }) => minY - 4))
    })
    return (x: number, z: number) => roofs[columnIndex(x - cx * SIZE, 0, z - cz * SIZE)]
  }

  /** Rebuild sparse natural sections when a caller supplies only the dense surface. */
  generateSubsurface(cx: number, cz: number, data: ColumnVoxels['data'], oceanFloor?: ColumnVoxels['oceanFloor']) {
    const sections: ColumnVoxels['sections'] = new Map()
    if (this.moon || this.version < CAVE_GENERATOR_VERSION) return sections
    const caves = this.preparedCaves, { buried } = this
    const column = { data, sections, oceanFloor, geology: { ...this.geology, x: cx * SIZE, z: cz * SIZE } }
    const brush = new CaveBrush(column, cx, cz, true)
    caves?.stamp(brush, cx, cz, Block.Stone, this.caveRoof(cx, cz, (x, z) => this.surface(x, z)))
    this.metro?.stamp(brush, cx, cz)
    for (const works of buried.all) works.stamp(brush, cx, cz)
    return sections
  }

  /** Generate the dense surface, seabed and only the deep sections touched by caves. */
  generateColumn(cx: number, cz: number) {
    if (this.moon) return this.moon.column(cx, cz, this.geology)
    const startX = cx * SIZE
    const startZ = cz * SIZE
    const heights = new Int16Array(AREA)
    const water = new Int16Array(AREA)
    const riverbedWater = this.rivers.length ? new Uint8Array(AREA) : undefined
    let oceanFloor: Int16Array<ArrayBuffer> | null = null
    const { buried } = this
    this.prepareTrails()
    const features = this.prefabPlan.at(cx, cz)
    let peak = WATERLINE, veinEnd = 0
    for (let index = 0; index < AREA; index++) {
      const x = startX + index % SIZE, z = startZ + Math.floor(index / SIZE)
      const coast = this.outline.inlandDistance(x, z)
      const floor = this.seaFloor(x, z, coast)
      const river = this.riverAt(x, z)
      heights[index] = this.surfaceFromBase(x, z, this.landscapeHeight(x, z, coast, floor), river)
      const bed = this.version >= METRO_INTERCHANGE_GENERATOR_VERSION ? heights[index] : floor
      if (bed < 0) (oceanFloor ??= new Int16Array(AREA))[index] = bed
      water[index] = this.waterline(x, z, river)
      if (riverbedWater && inRiver(river, water[index])) riverbedWater[index] = 1
      peak = Math.max(peak, heights[index], water[index])
      veinEnd = Math.max(veinEnd, heights[index] - VEIN_COVER)
    }
    let limit = this.landscape?.terrainHeight ?? REGIONAL_TERRAIN_HEIGHT
    if (this.version >= CONNECTED_PREFABS_GENERATOR_VERSION) {
      const trailTop = this.trailPlan.topY(cx, cz)
      peak = Math.max(peak, trailTop)
      limit = Math.max(limit, Math.ceil((trailTop + 1) / SIZE) * SIZE)
    }
    for (const feature of features) {
      const top = feature.columnTop(cx, cz)
      peak = Math.max(peak, top)
      limit = Math.max(limit, Math.ceil((top + 1) / SIZE) * SIZE)
    }
    const city = buried.city?.prefab
    if (city && Math.abs(startX - city.x) <= 32 && Math.abs(startZ - city.z) <= 32) {
      peak = Math.max(peak, city.topY)
      limit = Math.max(limit, Math.ceil((city.topY + 1) / SIZE) * SIZE)
    }
    if (this.citadelRidge) limit = Math.max(limit, Math.ceil((peak + 1) / SIZE) * SIZE)
    const metro = this.metro
    const cableway = this.cablewayWorks
    if (cableway) {
      const top = cableway.topY(cx, cz)
      peak = Math.max(peak, top)
      limit = Math.max(limit, Math.ceil((top + 1) / SIZE) * SIZE)
    }
    if (this.version >= METRO_COVERAGE_GENERATOR_VERSION && metro) {
      const railTop = metro.topY(cx, cz)
      peak = Math.max(peak, railTop)
      limit = Math.max(limit, Math.ceil((railTop + 1) / SIZE) * SIZE)
    }
    const terrainHeight = Math.min(limit, Math.ceil((peak + 32) / SIZE) * SIZE)
    const cells = new Uint16Array(AREA * terrainHeight)
    const food = foodForBiome.get(this.biome)!
    const plants: number[] = []
    const landFlora: [address: number, block: number][] = []
    const rock = this.landscape?.mountainRock ?? Block.Stone
    for (let lz = 0; lz < SIZE; lz++) {
      for (let lx = 0; lx < SIZE; lx++) {
        const x = startX + lx
        const z = startZ + lz
        const index = columnIndex(lx, 0, lz)
        const surface = heights[index]
        const level = water[index]
        const liquid = riverbedWater?.[index] ? RIVER_WATER : Block.Water
        const [top, fill] = level > WATERLINE ? [rock, rock] : this.surfaceLayer(x, z, surface)
        const strata = surface > level ? this.landscape?.rockColumn(x, z) : undefined
        const frozen = liquid === Block.Water && level === WATERLINE && Boolean(this.landscape?.frozen(x, z, surface))
        const dirt = 2 + Math.floor(hashAt(x, 0, z, this.seed) * 3)
        cells[index] = surface < 0 ? Block.Water : surface === 0 ? top : Block.Stone
        for (let y = 1; y < surface - VEIN_COVER; y++) {
          cells[index + y * AREA] = hashAt(x, y, z, this.seed + 18) < .012 ? Block.Ore : strata?.blockAt(y) ?? rock
        }
        for (let y = Math.max(1, surface - VEIN_COVER); y <= surface; y++) {
          const depth = surface - y
          let block: number
          if (!depth) block = top
          else if (surface > level && starterFuel(x, z, depth)) block = Block.BrownCoal
          else if (depth <= dirt) block = fill
          else if (depth === 5 && x >= 3 && x <= 4 && z >= 2 && z <= 3) block = Block.Ore
          else block = strata?.blockAt(y) ?? rock
          cells[index + y * AREA] = block
        }
        for (let y = Math.max(1, surface + 1); y <= level; y++) {
          cells[index + y * AREA] = frozen && y === level ? Block.Ice : liquid
        }
        if (surface < level) {
          const growth = liquid === Block.Water ? this.flora.underwater(x, surface, z, level, frozen) : undefined
          if (growth) for (let offset = 1; offset <= growth.height; offset++) {
            cells[index + (surface + offset) * AREA] = growth.id
          }
        } else if (surface + 1 < terrainHeight) {
          const plant = this.flora.land(x, surface, z, top)
          if (plant !== undefined) landFlora.push([index + (surface + 1) * AREA, plant])
        }
        if (surface < level && level > WATERLINE) continue
        const decoration = this.landscape?.decoration(x, z, surface, top) ?? []
        for (let offset = 0; offset < decoration.length && surface + 1 + offset < terrainHeight; offset++) {
          cells[index + (surface + 1 + offset) * AREA] = decoration[offset]
        }
        if (surface + 1 < terrainHeight && forageSpot(x, z, surface, top, this.biome, this.seed)) {
          plants.push(index + (surface + 1) * AREA)
        }
      }
    }
    visitVeins(this.geology, startX, startZ, 1, veinEnd, (index, y, block) => {
      const address = index + y * AREA
      if (y < heights[index] - VEIN_COVER && cells[address] !== Block.Ore) cells[address] = block
    })
    const column = new PrefabColumn(cells, cx, cz)
    this.placeTrees(column, metro)
    for (const index of plants) if (cells[index] === Block.Air) cells[index] = food.block
    for (const [index, block] of landFlora) if (cells[index] === Block.Air) cells[index] = block
    const sections: ColumnVoxels['sections'] = new Map()
    if (this.trailPlan.caves) {
      const voxels = { data: cells, sections, oceanFloor: oceanFloor ?? undefined, geology: { ...this.geology, x: startX, z: startZ } }
      this.trailPlan.caves.stamp(new CaveBrush(voxels, cx, cz), cx, cz, rock,
        this.caveRoof(cx, cz, (x, z) => heights[columnIndex(x - startX, 0, z - startZ)]))
    }
    this.trailPlan.stamp(column, cx, cz)
    for (const feature of features) column.place(feature)
    cableway?.stamp(column, cx, cz)
    if (metro?.has(cx, cz)) metro.stamp(new CaveBrush({
      data: cells, sections, oceanFloor: oceanFloor ?? undefined, geology: { ...this.geology, x: startX, z: startZ },
    }, cx, cz), cx, cz, this.version >= METRO_COVERAGE_GENERATOR_VERSION
      ? (x, z) => heights[columnIndex(x - startX, 0, z - startZ)] : undefined)
    const digging = new CaveBrush({
      data: cells, sections, oceanFloor: oceanFloor ?? undefined, geology: { ...this.geology, x: startX, z: startZ },
    }, cx, cz)
    for (const works of buried.all) works.stamp(digging, cx, cz)
    if (oceanFloor) {
      const hasRail = this.version >= METRO_COVERAGE_GENERATOR_VERSION && metro?.has(cx, cz)
      for (let i = 0; i < AREA; i++) if (cells[i] !== Block.Water && !(hasRail && heights[i] < 0)) oceanFloor[i] = 0
      if (!oceanFloor.some(height => height < 0)) oceanFloor = null
    }
    return { data: cells, oceanFloor, sections }
  }

  private temperateLayer(x: number, z: number, height: number): [number, number] {
    const top = this.temperateSurface(x, z, height)
    return [top, top === Block.Sand || top === Block.Stone ? top : Block.Earth]
  }

  /** Enumerate natural trunk anchors independently of the loaded columns. */
  visitTrees(minX: number, minZ: number, maxX: number, maxZ: number, visit: (tree: TreeAnchor) => void) {
    if (this.moon) return
    this.prepareTrails()
    const inside = (x: number, z: number) => x >= Math.max(this.minX, minX) && x <= Math.min(this.maxX, maxX) &&
      z >= Math.max(this.minZ, minZ) && z <= Math.min(this.maxZ, maxZ)
    const tomb = this.buried.city?.prefab
    const profile = this.landscape?.profile
    const reach = profile?.tree === 'palm' ? PALM_REACH : CROWN_RADIUS
    const leaves = profile?.leaves ?? Block.Leaves
    const log = this.landscape?.expanded?.log ?? Block.Log
    const snow = this.biome === 'winterlande' || Boolean(this.landscape?.expanded?.frozen)
    const emit = (x: number, z: number, height: number, style: number, starter?: TreeKind) => {
      if (tomb && Math.abs(x - tomb.x) <= 15 && Math.abs(z - tomb.z) <= 15) return
      if (this.cablewayWorks?.reservesTree(x, z) || this.trailPlan.reserveTree(x, z) || this.trailPlan.caves?.surface(x, z) !== undefined ||
        this.reservesDock(x - 2, x + 2, z - 2, z + 2)) return
      const y = this.surface(x, z)
      if (y < this.waterlineAt(x, z)) return
      if (this.landscape ? y <= WATERLINE : this.temperateSurface(x, z, y) !== Block.Meadow) return
      if (this.landscape?.layer(x, z, y)[0] === Block.Lava) return
      if (this.prefabPlan.at(chunkOf(x), chunkOf(z)).some(feature => {
        if (this.version >= PREFAB_DISTRIBUTION_GENERATOR_VERSION && feature.accessPoints.some(
          ({ at }) => Math.abs(x - at[0]) <= reach && Math.abs(z - at[2]) <= reach)) return true
        const margin = feature.design.landmark ? reach : 1
        return x >= feature.minX - margin && x <= feature.maxX + margin && z >= feature.minZ - margin && z <= feature.maxZ + margin
      })) return
      const kind = profile?.tree ?? starter ?? treeKind(y, hashAt(x, 73, z, this.seed))
      if (kind === 'palm' && starter) style = hashAt(x, 84, z, this.seed)
      const trunk = !starter && this.alpineRange === 'graubuenden' && hashAt(x, 3220, z, this.seed) < .56 ? Block.LarchLog : log
      visit({ x, y, z, kind, height: height + (profile ? profile.treeHeight - 4 : 0), style, leaves, snow, log: trunk })
    }
    for (const [x, z, kind] of this.starterTrees) if (inside(x, z)) emit(x, z, 5, .3, kind)
    for (let gz = Math.floor(minZ / TREE_GRID); gz <= Math.floor(maxZ / TREE_GRID); gz++) {
      for (let gx = Math.floor(minX / TREE_GRID); gx <= Math.floor(maxX / TREE_GRID); gx++) {
        const x = gx * TREE_GRID + Math.floor(hashAt(gx, 12, gz, this.seed) * TREE_GRID)
        const z = gz * TREE_GRID + Math.floor(hashAt(gx, 15, gz, this.seed) * TREE_GRID)
        if (!inside(x, z)) continue
        const chance = this.treeChance(x, z)
        if (chance <= 0 || Math.hypot(x, z) < (this.landscape ? 17 : 12) || hashAt(gx, 0, gz, this.seed) > chance) continue
        const style = hashAt(gx, 3, gz, this.seed)
        emit(x, z, 4 + Math.floor(style * 4), style)
      }
    }
  }

  /** Stamp parts from anchors on both sides of each chunk edge. */
  private placeTrees(column: PrefabColumn, metro?: MetroWorks) {
    const reach = this.landscape?.profile.tree === 'palm' ? PALM_REACH : CROWN_RADIUS
    this.visitTrees(column.minX - reach, column.minZ - reach, column.maxX + reach, column.maxZ + reach,
      tree => {
        if (!metro?.reservesSurfaceTree(tree.x, tree.z, reach)) column.place(new TreePrefab(tree, this.seed))
      })
  }
}

/** Keep reachable starter timber behind and to either side of the mountain view. */
function alpineStarterTrees(yaw: number): StarterTree[] {
  const sin = Math.sin(yaw), cos = Math.cos(yaw)
  return [[4, -7], [4, 7], [9, -3], [9, 3]].map(([back, side]) =>
    [Math.round(sin * back + cos * side), Math.round(cos * back - sin * side), 'spruce'])
}
