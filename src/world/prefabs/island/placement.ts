import { Block } from '../../block-ids'
import type { IslandBiome } from '../../biomes'
import { chunkOf, columnKey } from '../../grid'
import type { Vec3 } from '../../grid'
import { hashAt } from '../../noise'
import { WATERLINE } from '../../ocean'
import type { UplandLake } from '../../upland-lakes'
import { islandPrefabCatalog, prefabSites, type PrefabCatalog } from './catalog'
import type { PrefabDesign } from './prefab-design'
import { IslandPrefab } from './island-prefab'
import { prefabPalette } from './palette'

interface PrefabTerrain {
  readonly width: number
  readonly depth: number
  readonly minX: number
  readonly minZ: number
  readonly maxX: number
  readonly maxZ: number
  readonly biome: IslandBiome
  readonly lakes: readonly UplandLake[]
  reservesMountainAscent?(x: number, z: number, reach: number): boolean
  surface(x: number, z: number): number
  waterlineAt(x: number, z: number): number
  forbiddenPrefabGround(x: number, z: number, height: number): boolean
  forestCoverage(x: number, z: number, height: number, block: number): number
}

const divingBiomes = new Set<IslandBiome>(['mondseen', 'leuchtmoor', 'kelpkueste', 'perlenlagune',
  'nebelwald', 'sumpf', 'mangroven', 'suedsee', 'smaragdtal', 'kristallhochland'])

function nearHarbor(x: number, z: number, reach: number) {
  return Math.abs(x) < reach + 19 && z + reach > 20
}

export class IslandPrefabs {
  readonly features: readonly IslandPrefab[]
  private readonly columns = new Map<string, IslandPrefab[]>()

  constructor(private readonly terrain: PrefabTerrain, private readonly seed: number,
    private readonly catalog: PrefabCatalog = islandPrefabCatalog, crossings: readonly IslandPrefab[] = []) {
    const features = this.plan(crossings)
    this.planUnderwater(features)
    this.features = features
    for (const feature of this.features) {
      for (let z = chunkOf(feature.minZ - 5); z <= chunkOf(feature.maxZ + 5); z++) {
        for (let x = chunkOf(feature.minX - 5); x <= chunkOf(feature.maxX + 5); x++) {
          const key = columnKey(x, z)
          const cached = this.columns.get(key)
          if (cached) cached.push(feature)
          else this.columns.set(key, [feature])
        }
      }
    }
  }

  at(cx: number, cz: number): readonly IslandPrefab[] { return this.columns.get(columnKey(cx, cz)) ?? [] }

  private plan(crossings: readonly IslandPrefab[]) {
    const { width, depth, biome } = this.terrain
    if (hashAt(0, 601, 0, this.seed) < .13) return [...crossings]
    const target = 1 + Math.floor(hashAt(0, 602, 0, this.seed) * Math.min(24, 5 + Math.sqrt(width * depth) / 100))
    const sites = prefabSites(biome)
    const result: IslandPrefab[] = [...crossings]
    const used = new Set<string>()
    for (let attempt = 0; attempt < Math.min(520, 42 * target) && result.length < target + crossings.length; attempt++) {
      const roll = (id: number) => hashAt(attempt, id, 0, this.seed)
      const site = sites[Math.floor(roll(603) * sites.length)]
      const pool = this.catalog.forSite(site)
      const design = pool[Math.floor(roll(604) * pool.length)]
      if (!design) continue
      if (used.has(design.id) && roll(605) < .8) continue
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
      const prefab = new IslandPrefab(design, [x, y, z], this.seed, prefabPalette(biome, design, hue),
        (px, pz) => this.terrain.surface(px, pz))
      if (!this.fits(prefab, result)) continue
      result.push(prefab)
      used.add(design.id)
    }
    return result
  }

  /** Search both freshwater basins and coastal shelves for structures that stay entirely submerged. */
  private planUnderwater(placed: IslandPrefab[]) {
    const { biome, width, depth, lakes } = this.terrain
    const pool = this.catalog.underwater
    if (!pool.length || !divingBiomes.has(biome) || hashAt(0, 1400, 0, this.seed) < .19) return
    const target = width >= 768 ? 2 : 1
    let count = 0
    for (let attempt = 0; attempt < 220 && count < target; attempt++) {
      const roll = (tag: number) => hashAt(attempt, tag, 0, this.seed)
      const design = pool[Math.floor(roll(1401) * pool.length)]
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

  private fits(prefab: IslandPrefab, placed: readonly IslandPrefab[]) {
    const { minX, maxX, minZ, maxZ } = prefab
    const { terrain } = this
    if (minX < terrain.minX || maxX > terrain.maxX || minZ < terrain.minZ || maxZ > terrain.maxZ) return false
    if (terrain.reservesMountainAscent?.((minX + maxX) / 2, (minZ + maxZ) / 2, Math.hypot(maxX - minX, maxZ - minZ) / 2 + 1)) return false
    if (terrain.lakes.some(({ x, z }) =>
      minX <= x + 3 && maxX >= x - 3 && minZ <= z + 3 && maxZ >= z - 3)) return false
    if (minX <= 19 && maxX >= -19 && maxZ > 20) return false
    return !placed.some(p => p.minX <= maxX + 2 && p.maxX >= minX - 2 && p.minZ <= maxZ + 2 && p.maxZ >= minZ - 2)
  }

  private findBase({ site, family, profile }: PrefabDesign, x: number, z: number) {
    const { terrain } = this
    const water = (site === 'shore' ? terrain.lakes.find(lake => lake.onShore(x, z))?.level : undefined) ??
      terrain.waterlineAt(x, z)
    const center = terrain.surface(x, z)
    const depth = water - center
    if (terrain.forbiddenPrefabGround(x, z, center)) return
    const wet = site === 'reef' || site === 'shallows'
    if (wet && (depth < (site === 'reef' ? 6 : 2) || depth > 20)) return
    if (!wet && depth >= 0) return
    if (site === 'mountain' && center < 55) return
    if (site === 'shore' && center > water + 8) return
    if (site === 'field' && center > WATERLINE + 65) return
    const trees = terrain.forestCoverage(x, z, center, Block.Meadow)
    if (site === 'forest' && trees < .23) return

    const reach = profile.groundProbeReach
    const points: Vec3[] = [[-reach, 0, -reach], [-reach, 0, 0], [-reach, 0, reach], [0, 0, -reach], [0, 0, reach],
      [reach, 0, -reach], [reach, 0, 0], [reach, 0, reach]]
    let low = center, high = center
    let nearWater = false
    for (const [dx, , dz] of points) {
      const px = x + dx, pz = z + dz, height = terrain.surface(px, pz)
      const level = terrain.waterlineAt(px, pz)
      low = Math.min(low, height)
      high = Math.max(high, height)
      nearWater ||= level >= height
      if (terrain.forbiddenPrefabGround(px, pz, height)) return
      if (wet && (level !== water || height > water - Number(site === 'reef') || height < water - 24)) return
      if (!wet && site !== 'shore' && level >= height) return
    }
    if (site === 'shore' && !nearWater && center > water + 3) return
    if (high - low > (site === 'mountain' ? 15 : wet ? 12 : 8)) return
    if (site === 'reef') return high + 1
    if (site === 'shallows') return family === 'wreck' ? Math.max(high + 1, water - 3) : water + Number(family === 'stilt-house')
    if (family === 'summit-marker' || family === 'fallen-log' || family === 'shore-arch') return center + 1
    return Math.max(high, center + 1)
  }
}
