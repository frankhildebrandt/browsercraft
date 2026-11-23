import { Block } from './block-ids'
import { AREA, GENERATOR_VERSION, SIZE, columnIndex } from './grid'
import { BiomeLandscape } from './biome-landscape'
import { BiomeVariation, REGIONAL_TERRAIN_HEIGHT } from './biome-variation'
import { islandBiome } from './biomes'
import type { IslandBiome } from './biomes'
import { foodForBiome } from './foods'
import { forageSpot } from './forage'
import { veinBlock } from './geology'
import type { Geology } from './geology'
import { IslandShape } from './island-shape'
import { islandWidth } from './island-size'
import type { IslandWidth } from './island-size'
import { islandOutline } from './island-outlines'
import type { IslandOutline } from './island-outlines'
import { hashAt, noise, seedHash } from './noise'
import { CROWN_RADIUS, treeKind } from './tree-crowns'
import type { TreeAnchor, TreeKind } from './tree-crowns'
import { PrefabColumn } from './prefabs/prefab-column'
import { TreePrefab } from './prefabs/tree'

import { OCEAN_FLOOR, WATERLINE, deepOceanFloor, islandCoastHeight, islandSeabed } from './ocean'

export { WATERLINE } from './ocean'
type StarterTree = readonly [x: number, z: number, kind: TreeKind]
const TREES: readonly StarterTree[] = [[1, 7, 'oak'], [7, 1, 'poplar'], [-7, 3, 'willow'], [9, -5, 'spruce']]
const TREE_GRID = 5

export class Terrain {
  readonly biome: IslandBiome
  readonly width: IslandWidth
  readonly shape: IslandOutline
  readonly geology: Geology
  private readonly landscape?: BiomeLandscape
  private readonly regional?: BiomeVariation
  private readonly seed: number
  private readonly outline: IslandShape
  private readonly ridge: [number, number]
  private readonly lake: [number, number]
  private readonly starterTrees: readonly StarterTree[]

  constructor(seed: string, readonly version = GENERATOR_VERSION, width?: IslandWidth, shape?: IslandOutline,
    readonly biomeOverride?: IslandBiome) {
    if (version !== GENERATOR_VERSION) throw new Error('Die Insel muss mit dem aktuellen Generator neu erzeugt werden.')
    this.seed = seedHash(seed)
    this.width = islandWidth(seed, version, width)
    this.shape = islandOutline(seed, version, shape)
    this.outline = new IslandShape(this.seed, this.width, this.shape)
    this.biome = biomeOverride ?? islandBiome(seed, version)
    if (this.biome !== 'temperate') this.landscape = new BiomeLandscape(this.biome, this.seed, this.outline)
    this.geology = { seed: this.seed, minerals: this.landscape?.expanded?.minerals }
    this.ridge = this.outline.point(-.42, -.31)
    this.lake = this.outline.point(.43, -.35)
    if (this.biome === 'temperate') {
      this.regional = new BiomeVariation(this.biome, this.seed, this.outline.scale, this.ridge)
    }
    const look = this.landscape?.spawnLook
    this.starterTrees = look ? alpineStarterTrees(look.yaw) : TREES
  }

  get spawnLook() { return this.landscape?.spawnLook }

  surface(x: number, z: number): number {
    const floor = this.seaFloor(x, z)
    if (floor < OCEAN_FLOOR) return floor
    if (this.landscape) return this.landscape.surface(x, z)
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
    const height = islandCoastHeight(this.outline.inlandDistance(x, z), inland)
    return Math.floor(Math.min(REGIONAL_TERRAIN_HEIGHT - SIZE, height))
  }

  private seaFloor(x: number, z: number) {
    const outline = this.outline
    const distance = outline.inlandDistance(x, z)
    const edge = this.width / 2 - Math.max(Math.abs(x + .5), Math.abs(z + .5))
    if (distance < -17) {
      const shelf = outline.offshoreShelf(x, z)
      const bank = shelf > 0 ? 2 - noise(x / 39, z / 42, this.seed + 1117) * 21 : 0
      return islandSeabed(distance / Math.sqrt(outline.scale), edge, shelf, bank)
    }
    return deepOceanFloor(distance, edge)
  }

  /** Store one seabed height per horizontal cell instead of allocating deep water voxels. */
  underwaterFloors(cx: number, cz: number, surface: Uint16Array) {
    let floors: Int16Array<ArrayBuffer> | undefined
    for (let index = 0; index < AREA; index++) {
      if (surface[index] !== Block.Water) continue
      const floor = this.seaFloor(cx * SIZE + index % SIZE, cz * SIZE + Math.floor(index / SIZE))
      if (floor < 0) (floors ??= new Int16Array(AREA))[index] = floor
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
    const height = this.surface(x, z)
    if (this.landscape?.frozen(x, z, height)) return [WATERLINE, Block.Ice]
    return [height, this.surfaceLayer(x, z, height)[0]]
  }

  get forestLeaves() { return this.landscape?.profile.leaves ?? Block.Leaves }

  /** Estimate the visible canopy from the same density and treeline as the voxel trees. */
  forestCoverage(x: number, z: number, height: number, block: number) {
    if (height <= WATERLINE || block === Block.Lava || (!this.landscape && block !== Block.Meadow)) return 0
    return this.treeChance(x, z, height) * Math.min(1, Math.max(0, (Math.hypot(x, z) - 14) / 8))
  }

  private treeChance(x: number, z: number, height?: number) {
    const forest = noise(x / 29, z / 29, this.seed + 8)
    return this.landscape?.treeChance(x, z, height ?? this.surface(x, z), forest) ??
      (forest > .52 ? .72 : .08) * (this.regional?.treeCover(x, z) ?? 1)
  }

  private surfaceLayer(x: number, z: number, height: number) {
    return this.landscape?.layer(x, z, height) ?? this.temperateLayer(x, z, height)
  }

  generate(cx: number, cz: number): Uint16Array<ArrayBuffer> {
    const startX = cx * SIZE
    const startZ = cz * SIZE
    const heights = new Int16Array(AREA)
    let peak = WATERLINE
    for (let index = 0; index < AREA; index++) {
      const height = this.surface(startX + index % SIZE, startZ + Math.floor(index / SIZE))
      heights[index] = height
      peak = Math.max(peak, height)
    }
    const limit = this.landscape?.terrainHeight ?? REGIONAL_TERRAIN_HEIGHT
    const terrainHeight = Math.min(limit, Math.ceil((peak + 32) / SIZE) * SIZE)
    const cells = new Uint16Array(AREA * terrainHeight)
    const food = foodForBiome.get(this.biome)!
    const plants: number[] = []
    const rock = this.landscape?.mountainRock ?? Block.Stone
    for (let lz = 0; lz < SIZE; lz++) {
      for (let lx = 0; lx < SIZE; lx++) {
        const x = startX + lx
        const z = startZ + lz
        const index = columnIndex(lx, 0, lz)
        const surface = heights[index]
        const [top, fill] = this.surfaceLayer(x, z, surface)
        const frozen = this.landscape?.frozen(x, z, surface)
        const dirt = 2 + Math.floor(hashAt(x, 0, z, this.seed) * 3)
        cells[index] = surface < 0 ? Block.Water : surface === 0 ? top : Block.Stone
        for (let y = 1; y <= Math.max(surface, WATERLINE); y++) {
          let block: number = rock
          if (y > surface) block = frozen && y === WATERLINE ? Block.Ice : Block.Water
          else if (y === surface) block = top
          else if (y >= surface - dirt) block = fill
          else if ((y < surface - 5 && hashAt(x, y, z, this.seed + 18) < .012)
            || (x >= 3 && x <= 4 && z >= 2 && z <= 3 && y === surface - 5)) block = Block.Ore
          else if (y < surface - 5) block = veinBlock(x, y, z, rock, this.geology)
          cells[index + y * AREA] = block
        }
        const decoration = this.landscape?.decoration(x, z, surface, top) ?? []
        for (let offset = 0; offset < decoration.length && surface + 1 + offset < terrainHeight; offset++) {
          cells[index + (surface + 1 + offset) * AREA] = decoration[offset]
        }
        if (surface + 1 < terrainHeight && forageSpot(x, z, surface, top, this.biome, this.seed)) {
          plants.push(index + (surface + 1) * AREA)
        }
      }
    }
    this.placeTrees(new PrefabColumn(cells, cx, cz))
    for (const index of plants) if (cells[index] === Block.Air) cells[index] = food.block
    return cells
  }

  private temperateLayer(x: number, z: number, height: number): [number, number] {
    const top = this.temperateSurface(x, z, height)
    return [top, top === Block.Sand || top === Block.Stone ? top : Block.Earth]
  }

  /** Enumerate natural trunk anchors independently of the loaded columns. */
  visitTrees(minX: number, minZ: number, maxX: number, maxZ: number, visit: (tree: TreeAnchor) => void) {
    const edge = this.width / 2
    const inside = (x: number, z: number) => x >= Math.max(-edge, minX) && x <= Math.min(edge - 1, maxX) &&
      z >= Math.max(-edge, minZ) && z <= Math.min(edge - 1, maxZ)
    const profile = this.landscape?.profile
    const leaves = profile?.leaves ?? Block.Leaves
    const log = this.landscape?.expanded?.log ?? Block.Log
    const snow = this.biome === 'winterlande' || Boolean(this.landscape?.expanded?.frozen)
    const emit = (x: number, z: number, height: number, style: number, starter?: TreeKind) => {
      const y = this.surface(x, z)
      if (this.landscape ? y <= WATERLINE : this.temperateSurface(x, z, y) !== Block.Meadow) return
      if (this.landscape?.layer(x, z, y)[0] === Block.Lava) return
      const kind = profile?.tree ?? starter ?? treeKind(y, hashAt(x, 73, z, this.seed))
      visit({ x, y, z, kind, height: height + (profile ? profile.treeHeight - 4 : 0), style, leaves, snow, log })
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
  private placeTrees(column: PrefabColumn) {
    this.visitTrees(column.minX - CROWN_RADIUS, column.minZ - CROWN_RADIUS, column.maxX + CROWN_RADIUS,
      column.maxZ + CROWN_RADIUS, tree => column.place(new TreePrefab(tree, this.seed)))
  }
}

/** Keep reachable starter timber behind and to either side of the mountain view. */
function alpineStarterTrees(yaw: number): StarterTree[] {
  const sin = Math.sin(yaw), cos = Math.cos(yaw)
  return [[4, -7], [4, 7], [9, -3], [9, 3]].map(([back, side]) =>
    [Math.round(sin * back + cos * side), Math.round(cos * back - sin * side), 'spruce'])
}
