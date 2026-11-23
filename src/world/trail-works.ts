import { Block } from './block-ids'
import { trailKey, type TrailCell, type TrailGround } from './graded-trail'
import { chunkOf, columnKey, type Vec3 } from './grid'
import type { PrefabColumn } from './prefabs/prefab-column'
import type { TrailMaterials } from './trail-engineering'
import { trailVerge } from './trail-verge'

type Voxel = [Vec3, number]
const address = ([x, , z]: Vec3) => trailKey(x, z)

/** Keep excavation, pier foundations and tunnel dressing separate from the graded walking surface. */
export class TrailWorks {
  private readonly columns = new Map<string, Voxel[]>()
  private readonly visible: Voxel[] = []
  private readonly footprints = new Set<number>()

  occupied(x: number, z: number) { return this.footprints.has(trailKey(x, z)) }
  overview() { return this.visible.values() }

  decorate(path: readonly TrailCell[], style: TrailMaterials, ground: TrailGround,
    occupied: (x: number, z: number) => boolean, cellAt: (x: number, z: number) => TrailCell | undefined) {
    const points = path.map(cell => cell.at)
    const centerline = new Set(points.map(address))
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
      if (station % (style.timber ? 5 : 7) === 0) this.rib(cell, sides[0], style, ground, occupied, cellAt)
      if (station % 7 === 0) {
        const [x, y, z] = cell.at
        this.put([x, y + 4, z], style.light)
      }
    }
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
      this.put([ex, fenceY, ez], style.timber ? Block.RidgeHandrail : Block.RidgeRope, true)
    }
  }

  private rib(cell: TrailCell, [dx, dz]: readonly [number, number], style: TrailMaterials, ground: TrailGround,
    occupied: (x: number, z: number) => boolean, cellAt: (x: number, z: number) => TrailCell | undefined) {
    const [x, y, z] = cell.at
    const material = style.timber ? style.beam : style.stone
    this.put([x, y + 5, z], material)
    for (const side of [-1, 1]) {
      for (let lane = 1; lane <= 2; lane++) {
        const nx = x + dx * side * lane, nz = z + dz * side * lane
        const adjacent = cellAt(nx, nz)
        if (adjacent?.work === 'tunnel' && adjacent.at[1] === y) {
          this.put([nx, y + 5, nz], material)
          continue
        }
        const native = ground(nx, nz)
        if (!occupied(nx, nz) && native && native[1] >= y + 5 && native[1] <= y + 45) {
          for (let offset = 1; offset <= 5; offset++) {
            this.put([nx, y + offset, nz], offset === 1 || offset === 4 ? style.trim : material)
          }
        }
        break
      }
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
