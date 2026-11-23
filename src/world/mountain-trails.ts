import { architectureDirections } from '../blocks/geometry'
import { Block } from './block-ids'
import { HEIGHT, MOUNTAIN_TRAILS_GENERATOR_VERSION, SUMMIT_VARIANTS_GENERATOR_VERSION,
  chunkOf, columnKey, insideIsland, type Vec3 } from './grid'
import type { MountainAscent } from './mountain-ascent'
import { traceTrail } from './mountain-trail-path'
import { hashAt } from './noise'
import gipfelkreuz from './prefabs/island/definitions/mountain/gipfelkreuz'
import invertedCross, { decorateInvertedSummit } from './prefabs/island/definitions/mountain/inverted-gipfelkreuz'
import almhuette from './prefabs/island/definitions/mountain/wander-almhuette'
import { IslandPrefab } from './prefabs/island/island-prefab'
import { prefabPalette } from './prefabs/island/palette'
import type { PrefabColumn } from './prefabs/prefab-column'
import type { Terrain } from './terrain'

interface MountainTrail {
  readonly ascent: readonly Vec3[]
  readonly hutApproach: readonly Vec3[]
  readonly hut: IslandPrefab
  readonly cross: IslandPrefab
}

interface TrailCell {
  readonly at: Vec3
  stair?: number
}

const key = (x: number, z: number) => x + z * 65_536
const inFootprint = ([x, , z]: Vec3, prefab: IslandPrefab) =>
  x >= prefab.minX && x <= prefab.maxX && z >= prefab.minZ && z <= prefab.maxZ

/** Survey complete trails once per island and index the finished route by column. */
export class MountainTrails {
  readonly trails: readonly MountainTrail[]
  readonly features: readonly IslandPrefab[]
  private readonly cells = new Map<number, TrailCell>()
  private readonly columns = new Map<string, TrailCell[]>()

  constructor(private readonly terrain: Terrain, private readonly seed: number) {
    const trails: MountainTrail[] = []
    const features: IslandPrefab[] = []
    this.trails = trails
    this.features = features
    const density = terrain.discoveryDensity
    if (terrain.version < MOUNTAIN_TRAILS_GENERATOR_VERSION || density === 'wild' || density === 'vereinzelt') return
    const rich = density === 'reich'
    for (const [index, route] of terrain.mountainAscents.entries()) {
      if (!rich && hashAt(index, 1391, 0, seed) > .74) continue
      const trail = this.plan(route)
      if (!trail) continue
      trails.push(trail)
      features.push(trail.hut, trail.cross)
      this.index(trail.ascent)
      this.index(trail.hutApproach)
      if (trails.length >= (rich ? 3 : 2)) break
    }
  }

  has(x: number, z: number) { return Number.isInteger(x) && Number.isInteger(z) && this.cells.has(key(x, z)) }

  intersects(prefab: IslandPrefab) {
    if (this.features.some(feature =>
      prefab.minX <= feature.maxX && prefab.maxX >= feature.minX &&
      prefab.minZ <= feature.maxZ && prefab.maxZ >= feature.minZ)) return true
    for (let cz = chunkOf(prefab.minZ); cz <= chunkOf(prefab.maxZ); cz++) {
      for (let cx = chunkOf(prefab.minX); cx <= chunkOf(prefab.maxX); cx++) {
        if (this.columns.get(columnKey(cx, cz))?.some(cell => inFootprint(cell.at, prefab))) return true
      }
    }
    return false
  }

  stamp(column: PrefabColumn, cx: number, cz: number) {
    for (const { at: [x, y, z], stair } of this.columns.get(columnKey(cx, cz)) ?? []) {
      column.write(x, y, z, Block.GardenPaving)
      column.fill([x, y + 1, z], [x, y + 3, z], Block.Air)
      if (stair !== undefined) column.write(x, y + 1, z, stair)
    }
  }

  private ground = (x: number, z: number): Vec3 | undefined => {
    const terrain = this.terrain
    if (!insideIsland(x, z, terrain.width, terrain.depth) || (Math.abs(x) < 22 && z > 19)) return
    const y = terrain.surface(x, z)
    if (y <= terrain.waterlineAt(x, z) || y >= HEIGHT - 8 || terrain.forbiddenPrefabGround(x, z, y)) return
    return [x, y, z]
  }

  private plan(route: MountainAscent): MountainTrail | undefined {
    const ascent = traceTrail(route.points, this.ground)
    if (!ascent || ascent.length < 20 || ascent.some(at => this.occupied(at))) return
    const summit = ascent.at(-1)!
    if (!this.summitFits(summit)) return
    const hut = this.findHut(ascent)
    if (!hut) return
    const cross = this.invertedSummit(summit, ascent, hut.prefab) ?? this.prefab(gipfelkreuz, summit)
    cross.describe('Aufstieg', `${ascent.length - 1} m`)
    cross.describe('Höhengewinn', `${summit[1] - ascent[0][1]} m`)
    return { ascent, hutApproach: hut.approach, hut: hut.prefab, cross }
  }

  private invertedSummit(summit: Vec3, ascent: readonly Vec3[], hut: IslandPrefab) {
    const [sx, sy, sz] = summit
    if (this.terrain.version < SUMMIT_VARIANTS_GENERATOR_VERSION || hashAt(sx, sy + 4200, sz, this.seed) >= .19) return
    const path = new Map(ascent.slice(0, -1).map(([x, y, z]) => [key(x, z), y]))
    const [px, , pz] = ascent[ascent.length - 2]
    const facing = architectureDirections.findIndex(([dx, dz]) => sx + dx === px && sz + dz === pz)
    for (const direction of [facing, (facing + 2) % 4]) {
      const cross = this.prefab(invertedCross, summit, direction)
      const available = (x: number, z: number) => {
        const ground = this.ground(x, z)
        if (ground && !path.has(key(x, z)) && !this.occupied(ground) && !inFootprint(ground, hut)) return ground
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

  private findHut(ascent: readonly Vec3[]) {
    const main = new Set(ascent.map(([x, , z]) => key(x, z)))
    const midpoint = Math.floor(ascent.length * .52)
    const reach = Math.min(40, Math.floor(ascent.length * .18))
    const directions = architectureDirections.length
    for (let delta = 0; delta <= reach; delta += 3) {
      for (const offset of delta ? [-delta, delta] : [0]) {
        const [x, , z] = ascent[midpoint + offset]
        const bearing = Math.floor(hashAt(x, 1392, z, this.seed) * directions)
        for (let turn = 0; turn < directions; turn++) {
          const direction = (bearing + turn) % directions
          const [dx, dz] = architectureDirections[direction]
          const porchX = x + dx * 4, porchZ = z + dz * 4
          const approach = traceTrail([[x, z], [porchX, porchZ]], this.ground)
          if (!approach || approach.slice(1).some(at => main.has(key(at[0], at[2])) || this.occupied(at))) continue
          const base = approach.at(-1)![1]
          const prefab = this.prefab(almhuette, [porchX + dx * 3, base, porchZ + dz * 3], (direction + 2) % directions)
          if (this.hutFits(prefab, main)) {
            prefab.describe('Zugang', 'Wanderweg zum Gipfel')
            return { prefab, approach }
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
    if (design === almhuette) palette.trim = hue % 2 ? Block.BlueSlate : Block.LarchBoards
    return new IslandPrefab(design, at, this.seed, palette,
      (x, z) => this.terrain.surface(x, z), undefined, facing)
  }

  private occupied(at: Vec3) {
    return this.has(at[0], at[2]) || this.features.some(feature => inFootprint(at, feature))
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
      this.cells.set(address, cell)
      const chunk = columnKey(chunkOf(x), chunkOf(z))
      const cells = this.columns.get(chunk)
      if (cells) cells.push(cell)
      else this.columns.set(chunk, [cell])
    }
  }
}
