import { Block } from './block-ids'
import { trailKey, type TrailCell, type TrailGround } from './graded-trail'
import { chunkOf, columnKey, type Vec3 } from './grid'
import type { PrefabColumn } from './prefabs/prefab-column'
import type { TrailMaterials } from './trail-engineering'
import { dressSuspensionDeck } from './suspension-deck'
import { TunnelDressing } from './tunnel-dressing'
import { trailVerge } from './trail-verge'

type Voxel = [Vec3, number]
const address = ([x, , z]: Vec3) => trailKey(x, z)

/** Keep excavation, pier foundations and tunnel dressing separate from the graded walking surface. */
export class TrailWorks {
  private readonly columns = new Map<string, Voxel[]>()
  private readonly visible: Voxel[] = []
  private readonly footprints = new Set<number>()
  private readonly tunnels: TunnelDressing

  constructor(recessedTunnels = false) {
    this.tunnels = new TunnelDressing(recessedTunnels, (at, block) => this.put(at, block))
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
    occupied: (x: number, z: number) => boolean, cellAt: (x: number, z: number) => TrailCell | undefined) {
    const points = path.map(cell => cell.at)
    const centerline = new Set(points.map(address))
    const survey = { ground, occupied, cellAt }
    dressSuspensionDeck(path, style, cellAt, (at, block) => this.put(at, block, true))
    let gallery = 0
    for (let i = 1; i < path.length - 1; i++) {
      const cell = path[i]
      if (cell.work === 'deck') this.decorateDeck(cell, trailVerge(points, i), style, cellAt, centerline)
      if (cell.work !== 'tunnel') {
        gallery = 0
        continue
      }
      const station = gallery++
      const sides = trailVerge(points, i)
      if (sides.length !== 1) continue
      const rib = station % (style.timber ? 5 : 7) === 0
      const lamp = station % 7 === 0
      if (rib || lamp) this.tunnels.station({ cell, side: sides[0], style, rib, lamp }, survey)
    }
  }

  finishTunnels(ground: TrailGround, occupied: (x: number, z: number) => boolean,
    cellAt: (x: number, z: number) => TrailCell | undefined) {
    this.tunnels.finish({ ground, occupied, cellAt })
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
