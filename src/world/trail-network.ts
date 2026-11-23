import { blocks } from '../blocks/catalog'
import type { IslandBiome } from './biomes'
import { Block } from './block-ids'
import { trailKey, type GradedTrail, type TrailCell, type TrailGround } from './graded-trail'
import type { Vec3 } from './grid'
import type { IslandPrefab } from './prefabs/island/island-prefab'
import { engineerTrail, sameTrailColumn, trailDistance, trailMaterials } from './trail-engineering'
import { searchTrail } from './trail-route-search'
import { trailVerge } from './trail-verge'

export interface TrailDestination {
  readonly name: string
  readonly approach: readonly Vec3[]
  readonly grade: GradedTrail
}

export interface AccessRoute {
  readonly kind: 'building' | 'ridge'
  readonly name: string
  readonly path: readonly Vec3[]
  readonly cells: readonly TrailCell[]
  readonly from?: string
}

type Footprint = (x: number, z: number, except?: IslandPrefab) => boolean

interface TrailSurvey {
  readonly ground: TrailGround
  readonly structuralGround: TrailGround
  readonly waterline: (x: number, z: number) => number
  readonly footprint: Footprint
  readonly occupied: (x: number, z: number) => boolean
  readonly cellAt: (x: number, z: number) => TrailCell | undefined
  readonly accept: (route: AccessRoute) => void
}

const keyAt = ([x, , z]: Vec3) => trailKey(x, z)
const contains = (prefab: IslandPrefab, x: number, z: number) =>
  x >= prefab.minX && x <= prefab.maxX && z >= prefab.minZ && z <= prefab.maxZ

/** Plan a small connected network without reserving space for unsuccessful routes. */
export class TrailNetwork {
  readonly routes: AccessRoute[] = []
  private readonly budget = { remaining: 4500 }
  private readonly trunks: (readonly Vec3[])[]

  constructor(private readonly root: Vec3, private readonly summits: readonly TrailDestination[],
    private readonly survey: TrailSurvey, private readonly biome: IslandBiome, private readonly seed: number) {
    this.trunks = summits.map(summit => [...summit.approach, ...summit.grade.centers.slice(1)])
  }

  plan(prefabs: readonly IslandPrefab[], limit: number) {
    if (!this.survey.ground(this.root[0], this.root[2])) return
    this.connectBuildings(prefabs, limit)
    this.connectRidges()
  }

  private add(route: AccessRoute) {
    this.routes.push(route)
    this.survey.accept(route)
  }

  private connectBuildings(prefabs: readonly IslandPrefab[], limit: number) {
    const nearest = prefabs.filter(prefab => prefab.accessPoints.length)
      .sort((a, b) => trailDistance(this.root, [a.x, a.y, a.z]) - trailDistance(this.root, [b.x, b.y, b.z]))
      .slice(0, limit * 4)
    const names = new Map<string, number>()
    for (const prefab of nearest) {
      if (this.routes.length >= limit) break
      for (const entrance of prefab.accessPoints) {
        const [x, y, z] = entrance.at
        if (!this.survey.ground(x, z) || this.survey.occupied(x, z)) continue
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
          const cells = this.link(start, destination, allowed)
          if (!cells) continue
          const count = (names.get(prefab.design.name) ?? 0) + 1
          names.set(prefab.design.name, count)
          const name = count === 1 ? prefab.design.name : `${prefab.design.name} ${count}`
          const path = [...prefix.slice(0, -1), ...cells.map(cell => cell.at)]
          this.add({ kind: 'building', name, path, cells })
          this.trunks.push(path)
          prefab.describe('Zugang', 'Ausgeschilderter Weg vom Bootssteg')
          break
        }
        if (prefab.configuration.has('Zugang')) break
      }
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

  private link(start: Vec3, end: Vec3, allowed: (x: number, z: number) => boolean, band?: readonly [number, number]) {
    const distance = trailDistance(start, end)
    if (distance === 0 || distance > 1900) return
    const free = (x: number, z: number) => allowed(x, z) && (!this.survey.occupied(x, z) ||
      sameTrailColumn([x, 0, z], start) || sameTrailColumn([x, 0, z], end))
    const cached = new Map<number, Vec3 | undefined>()
    const level = (ground: TrailGround, x: number, z: number) => {
      if (!free(x, z)) return
      const native = ground(x, z)
      if (native && (!band || (native[1] >= band[0] && native[1] <= band[1]))) return native
    }
    const survey: TrailGround = (x, z) => {
      const key = trailKey(x, z)
      if (!cached.has(key)) cached.set(key, level(this.survey.ground, x, z))
      return cached.get(key)
    }
    if (!survey(start[0], start[2]) || !survey(end[0], end[2])) return
    const style = trailMaterials(this.biome, this.seed, end)
    const budget = { remaining: Math.max(0, Math.min(this.budget.remaining, band ? 190 : 420)) }
    const initial = budget.remaining
    const natural = searchTrail(start, end, survey, distance > 500 ? 24 : 12, budget) ??
      searchTrail(start, end, survey, band ? 5 : 7, budget)
    this.budget.remaining -= initial - budget.remaining
    const direct = (path: readonly TrailCell[]) => path.length <= distance * (band ? 1.6 : 1.9) + 12
    const route = natural && direct(natural) ? natural : undefined
    const cells = route?.map(cell => ({ ...cell, surface: style.paving,
      stair: cell.stair === undefined ? undefined : style.stairs + cell.stair - Block.StoneStairs })) ??
      (distance <= 206 ? engineerTrail(start, end, (x, z) => free(x, z) ? this.survey.structuralGround(x, z) : undefined,
        style, (x, y, z) => y > this.survey.waterline(x, z) && (!band || (y >= band[0] && y <= band[1]))) : undefined)
    return cells ?? natural
  }
}

/** Expand where the terrain can carry the width, keeping the graded center intact. */
export function widenNetworkRoute(cells: readonly TrailCell[], ground: TrailGround, available: (x: number, z: number) => boolean,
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
      if (!available(nx, nz) || result.has(trailKey(nx, nz))) break
      const native = ground(nx, nz)
      if (!native) break
      const offset = native[1] - y
      if (cell.work === 'tunnel' ? offset < 5 || offset > 45 : cell.work === 'deck' ? offset < -30 || offset > 2 : Math.abs(offset) > 2) break
      if (lane === 2 && (Math.floor(i / 17) + seed) % 3 === 0) break
      result.set(trailKey(nx, nz), { ...cell, at: [nx, y, nz], nativeY: native[1] })
    }
  }
  return result.values()
}
