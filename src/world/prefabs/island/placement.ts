import { Block } from '../../block-ids'
import type { IslandBiome } from '../../biomes'
import type { ExpeditionDensity } from '../../expedition-density'
import { HEIGHT, OCEAN_LINER_GENERATOR_VERSION, PREFAB_DISTRIBUTION_GENERATOR_VERSION, chunkOf, columnKey } from '../../grid'
import type { Vec3 } from '../../grid'
import { hashAt, seedHash } from '../../noise'
import { WATERLINE } from '../../ocean'
import type { UplandLake } from '../../upland-lakes'
import type { UrbanRegion } from '../../urban-region'
import { PALM_REACH } from '../../palm-shape'
import { islandPrefabCatalog, prefabSites, type PrefabCatalog } from './catalog'
import type { PrefabDesign, PrefabSite } from './prefab-design'
import { DiscoveryMix } from './discovery-mix'
import { IslandPrefab } from './island-prefab'
import { prefabPalette } from './palette'
import type { PrefabProfile } from './prefab-profile'
import { violetCity, violetCityAppears, violetCityAnchor, violetCityHalfFor } from './definitions/field/landmarks/violetter-kranz'
import { skyDeckHeight } from './parts/violet-city/sky-island'
import { IndexedIslandPrefab } from '../indexed-island-prefab'
import { ExteriorIslandPrefab } from '../exterior-island-prefab'
import { bluffFloor } from './parts/totem-city/site'
import totemstadt, { TOTEM_CITY_HALF, totemCityAppears } from './definitions/field/landmarks/totemstadt'
import { planTown } from './urban-placement'
import oceanLiner, { linerAppears } from './definitions/shallows/landmarks/ozeandampfer'
import { berthFootprint, linerBerths, type Footprint } from './liner-berth'
import { LINER_ISLAND } from '../../liner-port'

interface PrefabTerrain {
  readonly width: number
  readonly depth: number
  readonly minX: number
  readonly minZ: number
  readonly maxX: number
  readonly maxZ: number
  readonly biome: IslandBiome
  readonly discoveryDensity?: ExpeditionDensity
  readonly linerPort?: boolean
  readonly version?: number
  regionalPrefabSite?(site: PrefabSite, attempt: number, seed: number): [number, number] | undefined
  readonly lakes: readonly UplandLake[]
  readonly urban?: UrbanRegion
  reservesMountainAscent?(x: number, z: number, reach: number): boolean
  reservesDock?(minX: number, maxX: number, minZ: number, maxZ: number): boolean
  reservesTrail?(prefab: IslandPrefab): boolean
  surface(x: number, z: number): number
  waterlineAt(x: number, z: number): number
  forbiddenPrefabGround(x: number, z: number, height: number): boolean
  forestCoverage(x: number, z: number, height: number, block: number): number
}

const STARTER_CLEARING_HALF = 10
const REGIONAL_ATTEMPTS = 310
const GROUND_PROBES = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]] as const
const nativeLandmarks = new Set<IslandBiome>(['urban', 'nebelkrone', 'grauweite', 'kronenfall'])
const divingBiomes = new Set<IslandBiome>(['mondseen', 'leuchtmoor', 'kelpkueste', 'perlenlagune',
  'nebelwald', 'sumpf', 'mangroven', 'suedsee', 'smaragdtal', 'kristallhochland', 'flutgarten', 'sturmwerften', 'sporendelta', 'sonnengeoden', 'windklamm'])

function nearHarbor(x: number, z: number, reach: number) {
  return Math.abs(x) < reach + 19 && z + reach > 20
}

function freshwaterBank(lake: UplandLake, bearing: number, spacing: number): [number, number, number] {
  const angle = bearing * Math.PI * 2
  const radius = 1.37 + spacing * .65
  const x = lake.x + Math.cos(angle) * lake.rx * radius
  const z = lake.z + Math.sin(angle) * lake.rz * radius
  const facing = Math.round(Math.atan2(x - lake.x, lake.z - z) / (Math.PI / 2) + 4) % 4
  return [x, z, facing]
}

export class IslandPrefabs {
  private placed: readonly IslandPrefab[]
  private readonly columns = new Map<string, IslandPrefab[]>()

  constructor(private readonly terrain: PrefabTerrain, private readonly seed: number,
    private readonly catalog: PrefabCatalog = islandPrefabCatalog, crossings: readonly IslandPrefab[] = []) {
    this.placed = this.planFeatures(crossings)
    this.index()
  }

  get features() { return this.placed }

  private get balanced() { return (this.terrain.version ?? PREFAB_DISTRIBUTION_GENERATOR_VERSION) >= PREFAB_DISTRIBUTION_GENERATOR_VERSION }

  addTrailDestination(prefab: IslandPrefab) {
    this.placed = [...this.placed, prefab]
    this.indexSite(prefab)
  }

  /** Try nearby sites for drafts the network could not reach in their original locations. */
  *finishConnections(connected: ReadonlySet<IslandPrefab>, connect: (prefab: IslandPrefab) => Generator<void, boolean>,
    keepUnlinked = false): Generator<void, void> {
    if (this.placed.every(prefab => connected.has(prefab))) return
    const initial = this.placed
    const missed = initial.filter(prefab => !connected.has(prefab) && !prefab.design.fixedSite)
    const sites = initial.filter(prefab => connected.has(prefab) || prefab.design.fixedSite)
    const relocated = new Map<IslandPrefab, IslandPrefab>()
    this.placed = sites
    this.columns.clear()
    this.index()
    for (const draft of missed) {
      yield
      let placed = false
      let attempts = 0
      for (const candidate of this.connectionSites(draft)) {
        if (keepUnlinked && attempts++ >= 4) break
        if (!this.fits(candidate, sites)) continue
        this.indexSite(candidate)
        if (yield* connect(candidate)) {
          sites.push(candidate)
          relocated.set(draft, candidate)
          placed = true
          break
        }
        this.removeFromIndex(candidate)
      }
      if (keepUnlinked && !placed && this.fits(draft, sites)) {
        sites.push(draft)
        this.indexSite(draft)
      }
    }
    if (keepUnlinked) {
      const available = new Set(sites)
      this.placed = initial.map(prefab => relocated.get(prefab) ?? prefab).filter(prefab => available.has(prefab))
    }
  }

  /**
   * Keep late discoveries out of every relocation and route search for the established sites.
   * Designs of a newer generator take the ground that the earlier ones leave.
   */
  *connectTrailInfill(connect: (site: IslandPrefab) => Generator<void, boolean>) {
    const { biome, discoveryDensity, width, depth } = this.terrain
    if (discoveryDensity === 'wild' || discoveryDensity === 'vereinzelt') return
    const placed = [...this.placed]
    const repeatLimit = Math.min(4, 1 + Number(discoveryDensity === 'reich') + Math.floor(Math.sqrt(width * depth) / 650))
    const designs = this.catalog.regionalFor(biome).filter(d => d.infill === 'afterTrails' && (d.since ?? 0) <= (this.terrain.version ?? 0))
    if (this.balanced) {
      const priority = (d: PrefabDesign) => (d.since ? 2 : d.repeatable ? 1 : 0) + hashAt(0, 3011, 0, this.seed ^ seedHash(d.id))
      designs.sort((a, b) => priority(a) - priority(b))
    }
    for (const design of designs) {
      if (design.islandChance !== undefined && hashAt(0, 0, 0, this.seed ^ seedHash(design.id)) >= design.islandChance) continue
      const target = design.repeatable ? repeatLimit : 1
      const alternatives = this.balanced ? 5 : design.islandChance !== undefined ? 4 : 1
      const candidates = design.repeatable ? target * 3 : alternatives
      let connected = 0
      for (const site of this.regionalCandidates(design, placed, candidates)) {
        this.indexSite(site)
        if ((yield* connect(site)) || design.fixedSite) {
          placed.push(site)
          this.placed = placed
          if (++connected >= target) break
        } else this.removeFromIndex(site)
      }
    }
  }

  /**
   * Moor the ocean liner before anything else is sited, on her own roll or on every island whose seed is
   * marked as a liner port. She takes the cheapest stretch of coast that the dock and the crossings leave free.
   */
  private planLiner(placed: IslandPrefab[]) {
    const { terrain } = this
    const called = Boolean(terrain.linerPort)
    if ((terrain.version ?? 0) < OCEAN_LINER_GENERATOR_VERSION || Math.min(terrain.width, terrain.depth) < LINER_ISLAND) return
    const sparse = terrain.discoveryDensity === 'wild' || terrain.discoveryDensity === 'vereinzelt'
    if (!called && (sparse || !linerAppears(this.seed))) return
    const ground = (x: number, z: number) => terrain.surface(x, z)
    const built = (x: number, z: number) => Boolean(terrain.urban?.reserves(x, z))
    const palette = prefabPalette(terrain.biome, oceanLiner, 0)
    for (const berth of linerBerths(terrain, built, called).slice(0, called ? 24 : 8)) {
      if (!this.vacant(berthFootprint(berth), placed, true)) continue
      const liner = new ExteriorIslandPrefab(oceanLiner, [berth.x, WATERLINE, berth.z], this.seed, palette, ground, undefined, berth.rotation)
      if (!this.fits(liner, placed)) continue
      placed.push(liner)
      return
    }
  }

  private index() {
    for (const feature of this.features) this.indexSite(feature)
  }

  private *siteColumns(feature: IslandPrefab) {
    const protectEntrance = this.balanced && feature.accessPoints.length > 0
    const margin = protectEntrance ? PALM_REACH + 1 : feature.design.landmark ? PALM_REACH : 5
    for (let z = chunkOf(feature.minZ - margin); z <= chunkOf(feature.maxZ + margin); z++) {
      for (let x = chunkOf(feature.minX - margin); x <= chunkOf(feature.maxX + margin); x++) yield columnKey(x, z)
    }
  }

  private indexSite(feature: IslandPrefab) {
    for (const key of this.siteColumns(feature)) {
      const cached = this.columns.get(key)
      if (cached) cached.push(feature)
      else this.columns.set(key, [feature])
    }
  }

  private removeFromIndex(feature: IslandPrefab) {
    for (const key of this.siteColumns(feature)) {
      const list = this.columns.get(key)!
      if (list.length === 1) this.columns.delete(key)
      else list.splice(list.indexOf(feature), 1)
    }
  }

  private *connectionSites(draft: IslandPrefab) {
    yield draft
    if (draft.fit || draft.design.site === 'urban') return
    const { design } = draft
    for (const distance of [16, 32, 64]) for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const x = draft.x + dx * distance, z = draft.z + dz * distance
      const y = design === totemstadt ? bluffFloor(this.terrain, x, z) : this.findBase(design, x, z)
      if (y === undefined) continue
      const facing = design.profile.faceWater || design.profile.faceUphill || design.site === 'mountain'
        ? this.siteFacing(design, x, z) : draft.rotation
      if (facing === null) continue
      const prefab = this.make(design, x, y, z, Math.floor(draft.roll(50) * 24), facing)
      if (design.site === 'reef' && !this.submerged(prefab)) continue
      if (design.landmark && !this.usable(prefab)) continue
      yield prefab
    }
  }

  at(cx: number, cz: number): readonly IslandPrefab[] { return this.columns.get(columnKey(cx, cz)) ?? [] }

  featureAt(position: Vec3) {
    return this.at(chunkOf(position[0]), chunkOf(position[2])).find(prefab => prefab.contains(position))
  }

  private make(design: PrefabDesign, x: number, y: number, z: number, hue: number, facing?: number) {
    return new IslandPrefab(design, [x, y, z], this.seed, prefabPalette(this.terrain.biome, design, hue),
      (px, pz) => this.terrain.surface(px, pz), undefined, facing)
  }

  private planFeatures(crossings: readonly IslandPrefab[]) {
    const { discoveryDensity = 'normal', biome } = this.terrain
    const berthed: IslandPrefab[] = [...crossings]
    this.planLiner(berthed)
    if (discoveryDensity === 'wild') return berthed.slice(crossings.length)
    if (discoveryDensity === 'vereinzelt') {
      if (!berthed.length) this.planRegional(berthed, discoveryDensity)
      return berthed.length ? berthed : this.plan(berthed, 1)
    }
    const dense = discoveryDensity === 'reich'
    const features = [...berthed, ...this.planCity(berthed)]
    this.planVioletCity(features)
    this.planTotemCity(features)
    this.planRegional(features, discoveryDensity)
    const result = this.plan(features, undefined, dense)
    this.planUnderwater(result, dense)
    if (!nativeLandmarks.has(biome)) this.planLandmarks(result, dense)
    for (const design of this.catalog.regionalFor(biome)) {
      if (design.infill === true) this.placeRegional(design, result, 1)
    }
    return result
  }

  /** One circular mage city, on its own roll, so the ordinary prefab pools stay put. */
  private planVioletCity(placed: IslandPrefab[]) {
    if (!violetCityAppears(this.seed) || this.terrain.urban) return
    if (placed.some(prefab => prefab.design.id === 'violet-ring-city')) return
    const { width, depth } = this.terrain
    const half = violetCityHalfFor(width, depth, this.seed)
    if (!half) return
    const z = violetCityAnchor(half, depth)
    for (const x of [0, Math.floor(width / 6), -Math.floor(width / 6)]) {
      if (x - half < this.terrain.minX + 4 || x + half >= this.terrain.maxX - 4) continue
      const surface = this.terrain.surface(x, z)
      if (surface <= this.terrain.waterlineAt(x, z)) continue
      const design = violetCity(half)
      const ground = (wx: number, wz: number) => this.terrain.surface(wx, wz)
      const deck = skyDeckHeight(half, x, z, hashAt(x, 8951, z, this.seed), ground)
      const prefab = new IndexedIslandPrefab(design, [x, deck, z], this.seed,
        prefabPalette(this.terrain.biome, design, 0), ground, undefined, 0)
      if (!this.fits(prefab, placed, true)) continue
      placed.push(prefab)
      return
    }
  }

  /** A 100-by-100 hide camp. It stays south of the harbor and skips the violet city's roll. */
  private planTotemCity(placed: IslandPrefab[]) {
    if (violetCityAppears(this.seed) || !totemCityAppears(this.seed) || this.terrain.urban) return
    if (placed.some(prefab => prefab.design.id === totemstadt.id)) return
    const half = TOTEM_CITY_HALF
    const { terrain } = this
    const spacing = Math.max(16, Math.floor(terrain.width / 16))
    for (const dz of [0, -1, -2, -3, 1, 2, 3]) for (const dx of [0, 2, -2, 3, -3, 4, -4]) {
      const x = dx * spacing, z = -40 + dz * Math.max(16, Math.floor(terrain.depth / 16))
      if (x - half < terrain.minX + 4 || x + half > terrain.maxX - 4 ||
        z - half < terrain.minZ + 4 || z + half + 4 > terrain.maxZ) continue
      const y = bluffFloor(terrain, x, z)
      if (y === undefined) continue
      const prefab = this.make(totemstadt, x, y, z, 0, 0)
      if (!this.fits(prefab, placed, true)) continue
      placed.push(prefab)
      return
    }
  }

  /** Give an expedition biome a characteristic site before spending the generic placement budget. */
  private planRegional(placed: IslandPrefab[], density: ExpeditionDensity) {
    const { biome } = this.terrain
    const authored = this.catalog.regionalFor(biome).filter(design => !design.infill)
    if (this.balanced && density === 'normal' && authored.length > 2) {
      const first = Math.floor(hashAt(0, 3002, 0, this.seed) * authored.length)
      authored.push(...authored.splice(0, first))
    }
    const signatures = this.catalog.signaturesFor(biome)
    const alternatives = hashAt(0, 3001, 0, this.seed) < .5 ? signatures : [...signatures].reverse()
    const existingBudget = Math.min(2, authored.length)
    const designs = density === 'normal'
      ? [...authored.slice(0, existingBudget), ...alternatives, ...authored.slice(existingBudget)]
      : [...authored, ...alternatives]
    const normalBudget = Math.max(2, existingBudget + Number(signatures.length > 0))
    let remaining = density === 'vereinzelt' ? 1 : density === 'normal' ? normalBudget : designs.length
    for (const design of designs) {
      remaining -= this.placeRegional(design, placed, designs.length === 1 ? remaining : 1)
      if (!remaining) return
    }
  }

  private placeRegional(design: PrefabDesign, placed: IslandPrefab[], target: number) {
    const before = placed.length
    for (const candidate of this.regionalCandidates(design, placed, target)) placed.push(candidate)
    return placed.length - before
  }

  private *regionalCandidates(design: PrefabDesign, placed: readonly IslandPrefab[], limit: number) {
    const { width, depth, lakes } = this.terrain
    const lateSite = design.repeatable || design.islandChance !== undefined
    const extra = this.balanced && design.infill === 'afterTrails'
    const siteSeed = this.seed ^ seedHash(design.id)
    const localSeed = lateSite || design.family === 'regional' ? siteSeed : this.seed
    const attempts = REGIONAL_ATTEMPTS * (lateSite || extra ? limit : 1)
    const spacing = design.repeatable ? 64 : 95
    let found = 0
    for (let attempt = 0; attempt < attempts && found < limit; attempt++) {
      const roll = (tag: number) => hashAt(attempt, tag, found, attempt < REGIONAL_ATTEMPTS ? localSeed : siteSeed)
      const waterBody = design.profile.waterBody
      if (waterBody === 'freshwater' && !lakes.length) return
      const lake = waterBody === 'freshwater' || (waterBody !== 'ocean' && design.site === 'reef' && roll(2411) < .32)
        ? lakes[Math.floor(roll(2412) * lakes.length)] : undefined
      const approach = lake && waterBody === 'freshwater' && design.site === 'shore'
        ? freshwaterBank(lake, roll(2413), roll(2414)) : undefined
      const regional = roll(2416) < .85 ? this.terrain.regionalPrefabSite?.(design.site, attempt, this.seed) : undefined
      const lakeSpread = waterBody === 'freshwater' ? 1.42 : 1
      const x = Math.floor(approach?.[0] ?? regional?.[0] ??
        (lake ? lake.x + (roll(2413) - .5) * lake.rx * lakeSpread : (roll(2413) - .5) * (width - 30)))
      const z = Math.floor(approach?.[1] ?? regional?.[1] ??
        (lake ? lake.z + (roll(2414) - .5) * lake.rz * lakeSpread : (roll(2414) - .5) * (depth - 30)))
      if (Math.hypot(x, z) < 44 || nearHarbor(x, z, 12) ||
        placed.some(p => p.design === design && Math.hypot(p.x - x, p.z - z) < spacing)) continue
      const y = this.findBase(design, x, z)
      if (y === undefined) continue
      const facing = approach?.[2] ?? this.siteFacing(design, x, z)
      if (facing === null) continue
      const prefab = this.make(design, x, y, z, Math.floor(roll(2415) * 24), facing)
      if (!this.fits(prefab, placed) || !this.usable(prefab)) continue
      yield prefab
      found++
    }
  }

  private planCity(crossings: readonly IslandPrefab[]): IslandPrefab[] {
    const { urban } = this.terrain
    if (!urban) return []
    const city: IslandPrefab[] = []
    for (const district of urban.districts) {
      const town = planTown(this.catalog.landmarksFor('urban'), this.seed, district, (design, [x, z, facing], placed) => {
        const y = this.findBase(design, x, z)
        if (y === undefined) return
        const candidate = this.make(design, x, y, z, Math.floor(hashAt(x, 2104, z, this.seed) * 24), facing)
        if (candidate.minX <= 5 && candidate.maxX >= -5 && candidate.minZ <= 5 && candidate.maxZ >= -5) return
        if (!this.fits(candidate, [...crossings, ...city, ...placed]) || !this.usable(candidate)) return
        candidate.describe('Ort', district.title)
        return candidate
      })
      city.push(...town)
    }
    return city
  }

  /** Feature-sized discoveries use the same bounded placement budget on large and small islands. */
  private planLandmarks(placed: IslandPrefab[], dense: boolean) {
    const { biome, width, depth, lakes } = this.terrain
    if (!dense && hashAt(0, 2110, 0, this.seed) < .3) return
    const target = Math.min(dense ? 6 : 5, (dense ? 2 : 1) + Math.floor(Math.sqrt(width * depth) / 720))
    const sites = prefabSites(biome)
    const used = new Set<PrefabSite>()
    for (let attempt = 0; attempt < 92 + target * 36 && used.size < target; attempt++) {
      const roll = (tag: number) => hashAt(attempt, tag, 0, this.seed)
      const site = sites[Math.floor(roll(2111) * sites.length)]
      if (used.has(site)) continue
      const pool = this.catalog.landmarksFor(site)
      if (!pool.length) continue
      const design = pool[Math.floor(roll(2112) * pool.length)]
      const aquatic = site === 'reef' || site === 'shallows' || site === 'shore'
      const lake = aquatic ? lakes[Math.floor(roll(2113) * lakes.length)] : undefined
      const byLake = Boolean(lake && roll(2114) < .5)
      const radius = site === 'shore' ? 1.15 + roll(2116) * .35 : roll(2116) * .8
      const x = Math.floor(byLake ? lake!.x + lake!.rx * Math.cos(roll(2115) * Math.PI * 2) * radius
        : (roll(2115) * 2 - 1) * (width / 2 - 17))
      const z = Math.floor(byLake ? lake!.z + lake!.rz * Math.sin(roll(2115) * Math.PI * 2) * radius
        : (roll(2117) * 2 - 1) * (depth / 2 - 17))
      if (Math.hypot(x, z) < 50 || nearHarbor(x, z, 15)) continue
      const y = this.findBase(design, x, z)
      if (y === undefined) continue
      const facing = this.siteFacing(design, x, z)
      if (facing === null) continue
      const candidate = this.make(design, x, y, z, Math.floor(roll(2118) * 24), facing)
      if (!this.fits(candidate, placed) || !this.usable(candidate)) continue
      placed.push(candidate)
      used.add(site)
    }
  }

  private uphillFacing(x: number, z: number, reach: number) {
    const heights = [this.terrain.surface(x, z + reach), this.terrain.surface(x - reach, z),
      this.terrain.surface(x, z - reach), this.terrain.surface(x + reach, z)]
    return heights.indexOf(Math.max(...heights))
  }

  private siteFacing(design: PrefabDesign, x: number, z: number) {
    if (design.profile.faceWater) return this.waterFacing(x, z, design.profile)
    if (design.profile.faceUphill) {
      const uphill = this.uphillFacing(x, z, design.profile.length + 5)
      return (uphill + (design.profile.faceUphill === 'back' ? 2 : 0)) % 4
    }
    if (design.site === 'mountain') return this.uphillFacing(x, z, design.profile.length + 3)
  }

  /** Survey the closest ocean frontage for coastal sites and the lowest ground for other waterside sites. */
  private waterFacing(x: number, z: number, { length: reach, faceWater }: PrefabProfile) {
    const directions = [[0, 1], [-1, 0], [0, -1], [1, 0]]
    if (faceWater === 'coast') {
      const shores = directions.map(([dx, dz]) => [3, 11, 19, 27, 35, 43].find(offset => {
        const distance = reach + offset, px = x + dx * distance, pz = z + dz * distance
        return this.terrain.waterlineAt(px, pz) === WATERLINE && this.terrain.surface(px, pz) < WATERLINE
      }) ?? Infinity)
      const nearest = Math.min(...shores)
      return Number.isFinite(nearest) ? shores.indexOf(nearest) : null
    }
    const scores = directions.map(([dx, dz]) =>
      [reach + 3, reach + 11, reach + 19].reduce((score, distance) => {
        const px = x + dx * distance, pz = z + dz * distance
        return score + this.terrain.surface(px, pz) - this.terrain.waterlineAt(px, pz)
      }, 0))
    return scores.indexOf(Math.min(...scores))
  }

  private usable(prefab: IslandPrefab) {
    const { design: { site, profile }, y, minX, minZ, maxX, maxZ } = prefab
    if (site === 'reef') return this.submerged(prefab)
    if (site === 'shallows') return true
    const [frontX, , frontZ] = prefab.world(0, 0, prefab.length + 5)
    if (!profile.faceWater && this.terrain.surface(frontX, frontZ) < y - 5) return false
    for (let z = minZ; z <= maxZ; z++) for (let x = minX; x <= maxX; x++) {
      const ground = this.terrain.surface(x, z)
      if (ground > y || ground <= this.terrain.waterlineAt(x, z)) return false
      if (this.terrain.urban?.roads.surface(x, z) === Block.Asphalt) return false
    }
    return true
  }

  private plan(crossings: readonly IslandPrefab[], limit?: number, dense = false) {
    const { width, depth, biome } = this.terrain
    if (limit === undefined && !dense && hashAt(0, 601, 0, this.seed) < .13) return [...crossings]
    const size = Math.sqrt(width * depth)
    const baseline = 1 + Math.floor(hashAt(0, 602, 0, this.seed) * Math.min(24, 5 + size / 100))
    const target = limit ?? (dense ? Math.min(42, baseline + 6 + Math.floor(size / 300)) : baseline)
    const sites = prefabSites(biome)
    const result: IslandPrefab[] = [...crossings]
    const mix = new DiscoveryMix(this.catalog, biome, target, this.balanced)
    for (let attempt = 0; attempt < mix.attempts && result.length < target + crossings.length; attempt++) {
      const roll = (id: number) => hashAt(attempt, id, 0, this.seed)
      const site = sites[Math.floor(roll(603) * sites.length)]
      const design = mix.candidate(site, attempt, roll)
      if (!design) continue
      const lake = this.terrain.lakes[Math.floor(roll(606) * this.terrain.lakes.length)]
      const inLake = lake && (site === 'reef' || site === 'shallows' || site === 'shore') && roll(607) < .37
      const insetX = width / 2 - 15, insetZ = depth / 2 - 15
      const angle = roll(608) * Math.PI * 2
      const r = site === 'shore' ? 1.15 + roll(609) * .29 : roll(609) * 1.03
      const x = Math.floor(inLake ? lake.x + Math.cos(angle) * lake.rx * r : (roll(608) * 2 - 1) * insetX)
      const z = Math.floor(inLake ? lake.z + Math.sin(angle) * lake.rz * r : (roll(610) * 2 - 1) * insetZ)
      if (Math.hypot(x, z) < 36 || nearHarbor(x, z, 11) || result.some(p => Math.hypot(p.x - x, p.z - z) < 28)) continue
      const y = this.findBase(design, x, z)
      if (y === undefined) continue
      const hue = Math.floor(hashAt(x, y, z, this.seed + 611) * 24)
      const facing = this.siteFacing(design, x, z)
      if (facing === null) continue
      const prefab = this.make(design, x, y, z, hue, facing)
      if (!this.fits(prefab, result) || (site === 'reef' && !this.submerged(prefab))) continue
      result.push(prefab)
      mix.accept(design)
    }
    return result
  }

  /** Search both freshwater basins and coastal shelves for structures that stay entirely submerged. */
  private planUnderwater(placed: IslandPrefab[], dense: boolean) {
    const { biome, width, depth, lakes } = this.terrain
    const pool = this.catalog.underwater
    if (!pool.length || !divingBiomes.has(biome) || (!dense && hashAt(0, 1400, 0, this.seed) < .19)) return
    const target = (width >= 768 ? 2 : 1) + Number(dense)
    let count = 0
    for (let attempt = 0; attempt < 220 && count < target; attempt++) {
      const roll = (tag: number) => hashAt(attempt, tag, 0, this.seed)
      const design = pool[Math.floor(roll(1401) * pool.length)]
      if (this.balanced && placed.some(p => p.design === design || (attempt < 110 && p.design.family === design.family))) continue
      const lake = lakes[Math.floor(roll(1402) * lakes.length)]
      const inland = lake && roll(1403) < .58
      const angle = roll(1404) * 2 * Math.PI
      const radius = roll(1405) * .57
      const halfX = width / 2 - 13, halfZ = depth / 2 - 13
      const x = Math.floor(inland ? lake.x + Math.cos(angle) * lake.rx * radius : (roll(1404) * 2 - 1) * halfX)
      const z = Math.floor(inland ? lake.z + Math.sin(angle) * lake.rz * radius : (roll(1406) * 2 - 1) * halfZ)
      if (Math.hypot(x, z) < 36 || nearHarbor(x, z, 10)) continue
      const y = this.findBase(design, x, z)
      if (y === undefined) continue
      const structure = new IslandPrefab(design, [x, y, z], this.seed, prefabPalette(biome, design, Math.floor(roll(1407) * 24)),
        (px, pz) => this.terrain.surface(px, pz))
      if (!this.fits(structure, placed) || !this.submerged(structure)) continue
      placed.push(structure)
      count++
    }
  }

  private submerged(prefab: IslandPrefab) {
    const level = this.terrain.waterlineAt(prefab.x, prefab.z)
    if (prefab.topY >= level) return false
    for (let z = prefab.minZ; z <= prefab.maxZ; z++) for (let x = prefab.minX; x <= prefab.maxX; x++) {
      if (this.terrain.waterlineAt(x, z) !== level || this.terrain.surface(x, z) >= level - 1) return false
    }
    return true
  }

  private fits(prefab: IslandPrefab, placed: readonly IslandPrefab[], allowTrails = false) {
    const { minX, maxX, minZ, maxZ } = prefab
    const { terrain } = this
    if (prefab.design.profile.requiresAccess && !prefab.accessPoints.length) return false
    if (prefab.topY >= HEIGHT) return false
    if (prefab.design === totemstadt && minX <= STARTER_CLEARING_HALF && maxX >= -STARTER_CLEARING_HALF &&
      minZ <= STARTER_CLEARING_HALF && maxZ >= -STARTER_CLEARING_HALF) return false
    if (!allowTrails && terrain.reservesTrail?.(prefab)) return false
    if (terrain.reservesMountainAscent?.((minX + maxX) / 2, (minZ + maxZ) / 2, Math.hypot(maxX - minX, maxZ - minZ) / 2 + 1)) return false
    return this.vacant(prefab, placed, prefab.design.profile.waterBody !== 'freshwater')
  }

  /**
   * Whether a footprint lies on the island and clear of the dock, the starter clearing and everything placed,
   * and of the lakes unless the building belongs on one. A footprint that fails here fails at any larger size too.
   */
  private vacant({ minX, maxX, minZ, maxZ }: Footprint, placed: readonly IslandPrefab[], avoidLakes: boolean) {
    const { terrain } = this
    if (minX < terrain.minX || maxX > terrain.maxX || minZ < terrain.minZ || maxZ > terrain.maxZ) return false
    if (terrain.reservesDock?.(minX, maxX, minZ, maxZ)) return false
    if (avoidLakes && terrain.lakes.some(({ x, z }) => minX <= x + 3 && maxX >= x - 3 && minZ <= z + 3 && maxZ >= z - 3)) return false
    if (minX <= 19 && maxX >= -19 && maxZ > 20) return false
    return !placed.some(p => p.minX <= maxX + 2 && p.maxX >= minX - 2 && p.minZ <= maxZ + 2 && p.maxZ >= minZ - 2)
  }

  private findBase({ site, family, profile, landmark }: PrefabDesign, x: number, z: number) {
    const { terrain } = this
    if (site !== 'urban' && (terrain.urban?.reserves(x, z) || terrain.urban?.roads.reserves(x, z, profile.groundProbeReach))) return
    const surfaceWater = terrain.waterlineAt(x, z)
    if (profile.waterBody === 'ocean' && surfaceWater !== WATERLINE) return
    const lake = site === 'shore' && profile.waterBody !== 'ocean'
      ? terrain.lakes.find(lake => profile.waterBody === 'freshwater' ? lake.proximity(x, z, 2.25) <= 2.25 : lake.onShore(x, z))
      : undefined
    if (profile.waterBody === 'freshwater' && !lake && (site !== 'reef' || surfaceWater <= WATERLINE)) return
    const water = lake?.level ?? surfaceWater
    const center = terrain.surface(x, z)
    const depth = water - center
    if (terrain.forbiddenPrefabGround(x, z, center)) return
    const wet = site === 'reef' || site === 'shallows'
    if (wet && (depth < (profile.minimumWaterDepth ?? (site === 'reef' ? 6 : 2)) || depth > 20)) return
    if (!wet && depth >= -(profile.minimumDryRise ?? 0)) return
    if (site === 'mountain' && center < 55) return
    if (site === 'shore' && center > water + (landmark ? 15 : 8)) return
    if (site === 'field' && center > WATERLINE + 65) return
    if (site === 'forest' && terrain.forestCoverage(x, z, center, Block.Meadow) < (landmark ? .17 : .23)) return

    const reach = profile.groundProbeReach - (site === 'urban' && profile.width <= 4 ? 1 : 0)
    const maxGroundRelief = profile.maxGroundRelief ?? (site === 'mountain' ? landmark ? 10 : 15 : wet ? 12 : landmark ? 5 : 8)
    let low = center, high = center
    let nearWater = false
    for (const [dx, dz] of GROUND_PROBES) {
      const px = x + dx * reach, pz = z + dz * reach, height = terrain.surface(px, pz)
      low = Math.min(low, height)
      high = Math.max(high, height)
      if (high - low > maxGroundRelief) return
      const level = terrain.waterlineAt(px, pz)
      nearWater ||= level >= height
      if (terrain.forbiddenPrefabGround(px, pz, height)) return
      if (wet && (level !== water || height > water - (profile.minimumWaterDepth ?? Number(site === 'reef')) || height < water - 24)) return
      if (!wet && site !== 'shore' && level + (profile.minimumDryRise ?? 0) >= height) return
    }
    if (site === 'shore' && !nearWater && !landmark && center > water + 3) return
    if (site === 'reef') return high + 1
    if (site === 'shallows') return family === 'wreck' ? Math.max(high + 1, water - 3) : water + Number(family === 'stilt-house' || family === 'beacon' || landmark === true)
    if (family === 'summit-marker' || family === 'fallen-log' || family === 'shore-arch') return center + 1
    return landmark ? high + 1 : Math.max(high, center + 1)
  }
}
