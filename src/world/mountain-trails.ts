import { architectureDirections } from '../blocks/geometry'
import { Block } from './block-ids'
import { connectDockTrail } from './dock-trail-approach'
import { GradedTrail, trailKey as key, type TrailCell } from './graded-trail'
import { CONNECTED_TRAILS_GENERATOR_VERSION, HEIGHT, LANTERN_TRAILS_GENERATOR_VERSION, MOUNTAIN_TRAILS_GENERATOR_VERSION,
  SUMMIT_VARIANTS_GENERATOR_VERSION, VARIED_TRAILS_GENERATOR_VERSION,
  WIDE_TRAILS_GENERATOR_VERSION,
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
import { TrailLanterns } from './trail-lanterns'
import { TrailRails } from './trail-rails'
import { TrailSigns, trailDirection, type TrailDirection } from './trail-signs'
import { trailVerge } from './trail-verge'

interface MountainTrail {
  readonly ascent: readonly Vec3[]
  readonly hutApproach: readonly Vec3[]
  readonly hut: IslandPrefab
  readonly cross: IslandPrefab
  readonly grade?: GradedTrail
  readonly dockApproach?: readonly Vec3[]
}

const inFootprint = ([x, , z]: Vec3, prefab: IslandPrefab) =>
  x >= prefab.minX && x <= prefab.maxX && z >= prefab.minZ && z <= prefab.maxZ

/** Survey complete trails once per island and index the finished route by column. */
export class MountainTrails {
  readonly trails: readonly MountainTrail[]
  readonly features: readonly IslandPrefab[]
  private readonly cells = new Map<number, TrailCell>()
  private readonly columns = new Map<string, TrailCell[]>()
  private readonly lamps = new TrailLanterns()
  private readonly rails = new TrailRails()
  private readonly signs = new TrailSigns()
  private readonly approachBudget = { remaining: 6500 }

  constructor(private readonly terrain: Terrain, private readonly seed: number) {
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
    if (this.connected) this.markTrailheads()
    if (this.broad) this.lightTrails()
  }

  surface(x: number, z: number): [number, number] | undefined {
    const cell = this.cell(x, z)
    if (cell) return [cell.at[1], cell.surface ?? Block.GardenPaving]
  }

  private cell(x: number, z: number) {
    if (Number.isInteger(x) && Number.isInteger(z)) return this.cells.get(key(x, z))
  }

  has(x: number, z: number) { return this.cell(x, z) !== undefined }
  reserveTree(x: number, z: number) {
    return this.has(x, z) || this.lamps.has(x, z) || this.rails.has(x, z) || this.signs.has(x, z)
  }
  lanternBlocks() { return this.lamps.overview() }
  railBlocks() { return this.rails.overview() }
  signBlocks() { return this.signs.overview() }
  directions(at: Vec3) { return this.signs.atBlock(at) }

  intersects(prefab: IslandPrefab) {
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
    for (const { at: [x, y, z], stair, nativeY = y, surface = Block.GardenPaving } of this.columns.get(chunk) ?? []) {
      if (nativeY < y) column.fill([x, nativeY + 1, z], [x, y, z], Block.Stone)
      column.write(x, y, z, surface)
      column.fill([x, y + 1, z], [x, Math.max(nativeY, y + (this.wide ? 4 : 3)), z], Block.Air)
      if (stair !== undefined) column.write(x, y + 1, z, stair)
    }
    this.lamps.stamp(column, chunk)
    this.rails.stamp(column, chunk)
    this.signs.stamp(column, chunk)
  }

  private get wide() { return this.terrain.version >= WIDE_TRAILS_GENERATOR_VERSION }
  private get varied() { return this.terrain.version >= VARIED_TRAILS_GENERATOR_VERSION }
  private get connected() { return this.terrain.version >= CONNECTED_TRAILS_GENERATOR_VERSION }
  private get broad() { return this.terrain.version >= LANTERN_TRAILS_GENERATOR_VERSION }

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
    return { ascent, hutApproach: hut.approach, hut: hut.prefab, cross, grade, dockApproach: approach?.path }
  }

  private approachGround(x: number, z: number): Vec3 | undefined {
    const { terrain } = this
    if (!insideIsland(x, z, terrain.width, terrain.depth) || Math.hypot(x, z) < 13 ||
      (z >= terrain.dock.trailHead[2] && terrain.dock.reserves(x, x, z, z))) return
    const y = terrain.surface(x, z)
    if (y <= terrain.waterlineAt(x, z) || y >= HEIGHT - 8 || terrain.forbiddenPrefabGround(x, z, y)) return
    return [x, y, z]
  }

  private widenApproach(path: readonly Vec3[]) {
    // Leave the last cell to the original junction or to the hut's doorway.
    for (let i = 0; i < path.length - 1; i++) {
      const [x, y, z] = path[i]
      const center = this.cell(x, z)
      if (!center || center.at[1] !== y) continue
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
      (x, z) => this.cell(x, z), ground, this.approachBudget)
  }

  private markTrailheads() {
    const junctions = new Map<number, { at: Vec3; start: boolean; directions: TrailDirection[] }>()
    const verge = (x: number, z: number) => this.occupied([x, 0, z]) ? undefined : this.approachGround(x, z)
    for (const [index, trail] of this.trails.entries()) {
      const path = trail.dockApproach!
      const name = this.trails.length > 1 ? `Gipfel ${index + 1}` : 'Gipfel'
      for (let i = 0; i < path.length - 1; i++) {
        const at = path[i]
        const id = key(at[0], at[2])
        const direction = trailDirection(name, at, path[i + 1], path.length - i + trail.ascent.length - 2)
        const junction = junctions.get(id)
        if (junction) junction.directions.push(direction)
        else junctions.set(id, { at, start: i === 0, directions: [direction] })
      }
      const fork = trail.hutApproach[0]
      const along = trail.ascent.findIndex(at => trail.grade!.axis === 0 ? at[0] === fork[0] : at[2] === fork[2])
      this.signs.mark(fork, [
        trailDirection('Almhütte', fork, trail.hutApproach[1], trail.hutApproach.length - 1),
        trailDirection(name, fork, trail.ascent[along + 1], trail.ascent.length - along - 1),
      ], verge)
    }
    for (const { at, start, directions } of junctions.values()) {
      if (start) {
        const path = this.trails[0].dockApproach!
        for (let i = 0; i < Math.min(10, path.length - 1); i++) {
          const hints = junctions.get(key(path[i][0], path[i][2]))!.directions
          if (this.signs.mark(path[i], hints, verge)) break
        }
      } else if (directions.some(direction => direction.dx !== directions[0].dx || direction.dz !== directions[0].dz)) {
        this.signs.mark(at, directions, verge)
      }
    }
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
    if (design === almhuette) palette.trim = hue % 2 ? Block.BlueSlate : Block.LarchBoards
    return new IslandPrefab(design, at, this.seed, palette,
      (x, z) => this.terrain.surface(x, z), undefined, facing)
  }

  private occupied(at: Vec3) {
    return this.reserveTree(at[0], at[2]) || this.features.some(feature => inFootprint(at, feature))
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
