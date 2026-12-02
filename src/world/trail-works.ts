import { Block } from './block-ids'
import { trailKey, type TrailCell, type TrailGround } from './graded-trail'
import { chunkOf, columnKey, type Vec3 } from './grid'
import { hashAt } from './noise'
import type { PrefabColumn } from './prefabs/prefab-column'
import type { TrailMaterials } from './trail-engineering'
import { dressSuspensionDeck } from './suspension-deck'
import { TunnelDressing } from './tunnel-dressing'
import { trailVerge } from './trail-verge'
import { trailTunnelRoof } from './trail-headroom'

type Voxel = [Vec3, number]
const address = ([x, , z]: Vec3) => trailKey(x, z)

/** Keep excavation, pier foundations and tunnel dressing separate from the graded walking surface. */
export class TrailWorks {
  private readonly columns = new Map<string, Voxel[]>()
  private readonly visible: Voxel[] = []
  private readonly footprints = new Set<number>()
  private readonly tunnels: TunnelDressing
  private readonly waymarks: { path: readonly TrailCell[]; markOpen: boolean }[] = []

  constructor(recessedTunnels = false, private readonly dressingSeed?: number) {
    this.tunnels = new TunnelDressing(recessedTunnels, (at, block) => this.put(at, block), dressingSeed !== undefined)
  }

  occupied(x: number, z: number) { return this.footprints.has(trailKey(x, z)) }
  overview() { return this.visible.values() }
  topY(chunk: string) {
    let top = 0
    for (const [[, y]] of this.columns.get(chunk) ?? []) top = Math.max(top, y)
    return top
  }

  openDiveHole([x, , z]: Vec3, ice: number) {
    this.put([x, ice, z], Block.Water)
  }

  decorate(path: readonly TrailCell[], style: TrailMaterials, ground: TrailGround,
    occupied: (x: number, z: number) => boolean, cellAt: (x: number, z: number) => TrailCell | undefined, markOpen = false) {
    const points = path.map(cell => cell.at)
    const centerline = new Set(points.map(address))
    const survey = { ground, occupied, cellAt }
    dressSuspensionDeck(path, style, cellAt, (at, block) => this.put(at, block, true))
    const seed = this.dressingSeed
    const covered = (cell?: TrailCell) => cell?.work === 'tunnel' &&
      (cell.nativeY ?? cell.at[1]) >= trailTunnelRoof(cell, cellAt, true)
    let gallery = 0
    for (let i = 0; i < path.length; i++) {
      if (seed === undefined && (i === 0 || i === path.length - 1)) continue
      const cell = path[i]
      const [x, y, z] = cell.at
      if (cell.work === 'deck') this.decorateDeck(cell, trailVerge(points, i), style, cellAt, centerline)
      if (cell.work !== 'tunnel') {
        gallery = 0
        continue
      }
      const station = gallery++
      const sides = trailVerge(points, i)
      if (seed === undefined ? sides.length !== 1 : !sides.length || !cellAt(x, z)) continue
      const edge = seed !== undefined && covered(cell) && (!covered(path[i - 1]) || !covered(path[i + 1]))
      const portal = seed !== undefined && edge && sides.length === 1 && hashAt(x, y + 6043, z, seed) < .6
      const rib = sides.length === 1 && station % (style.timber ? 5 : 7) === 0
      const lamp = station % 7 === 0 || edge || (seed !== undefined && path[i + 1]?.work !== 'tunnel')
      if (rib || lamp || portal) this.tunnels.station({ cell, side: sides[0], style, rib, lamp, portal }, survey)
    }
    if (seed !== undefined) this.markTrail(path, markOpen)
  }

  markTrail(path: readonly TrailCell[], markOpen = true) {
    this.waymarks.push({ path, markOpen })
  }

  /** Mark turns, ladder landings and straight runs without putting obstacles on the tread. */
  private stampWaymarks(path: readonly TrailCell[], markOpen: boolean, ground: TrailGround,
    occupied: (x: number, z: number) => boolean, cellAt: (x: number, z: number) => TrailCell | undefined) {
    const points = path.map(cell => cell.at)
    let last = -8
    for (let i = 1; i < path.length - 1; i++) {
      const cell = path[i]
      if (cell.work ? cell.work !== 'tunnel' : !markOpen) continue
      const [x, y, z] = cell.at
      if (cellAt(x, z)?.at[1] !== y) continue
      const sides = trailVerge(points, i)
      const landing = cell.ladder || path[i - 1].ladder || path[i + 1].ladder
      const turn = sides.length > 1 && i - last >= 4
      if (!landing && !turn && i - last < 10) continue
      let wall: Vec3 | undefined
      for (const [dx, dz] of sides) for (const side of [-1, 1]) {
        const nx = x + dx * side, nz = z + dz * side
        if (!wall && !occupied(nx, nz) && (ground(nx, nz)?.[1] ?? -Infinity) >= y + 2) wall = [nx, y + 2, nz]
      }
      if (wall) this.put(wall, Block.GlazedTerracotta)
      else if (cell.stair === undefined) this.put(cell.at, Block.CompassMosaic)
      else continue
      last = i
    }
  }

  finish(ground: TrailGround, occupied: (x: number, z: number) => boolean,
    cellAt: (x: number, z: number) => TrailCell | undefined) {
    this.tunnels.finish({ ground, occupied, cellAt })
    for (const { path, markOpen } of this.waymarks) this.stampWaymarks(path, markOpen, ground, occupied, cellAt)
    this.waymarks.length = 0
  }

  stamp(column: PrefabColumn, chunk: string) {
    for (const [[x, y, z], block] of this.columns.get(chunk) ?? []) column.write(x, y, z, block)
  }

  private decorateDeck(cell: TrailCell, sides: ReturnType<typeof trailVerge>, style: TrailMaterials,
    cellAt: (x: number, z: number) => TrailCell | undefined, centerline: ReadonlySet<number>) {
    const [x, y, z] = cell.at
    for (const [dx, dz] of sides) for (const side of [-1, 1]) {
      const edge = cellAt(x + dx * side, z + dz * side)
      if (edge?.work !== 'deck' || edge.at[1] !== y || centerline.has(address(edge.at))) continue
      const [ex, , ez] = edge.at
      const fenceY = y + (edge.stair === undefined ? 1 : 2)
      if (cell.columnSupport) this.put([ex, fenceY + 1, ez], style.light, true)
      this.put([ex, fenceY, ez], edge.surface === style.stone ? style.bridge.parapet :
        style.timber ? Block.RidgeHandrail : Block.RidgeRope, true)
    }
  }

  private put(at: Vec3, block: number, visible = false) {
    const [x, , z] = at
    const key = columnKey(chunkOf(x), chunkOf(z))
    const list = this.columns.get(key)
    const voxel: Voxel = [at, block]
    if (list) list.push(voxel)
    else this.columns.set(key, [voxel])
    this.footprints.add(address(at))
    if (visible) this.visible.push(voxel)
  }
}
