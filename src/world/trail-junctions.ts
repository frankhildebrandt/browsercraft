import { architectureDirections } from '../blocks/geometry'
import { trailKey, type TrailCell } from './graded-trail'
import { sameCell, type Vec3 } from './grid'
import { trailDistance } from './trail-engineering'
import { trailVerge } from './trail-verge'

const keyAt = ([x, , z]: Vec3) => trailKey(x, z)

interface Station {
  readonly path: readonly Vec3[]
  readonly index: number
  readonly verge: readonly Vec3[]
}

const at = ({ verge }: Station) => verge.at(-1)!
const prefix = ({ path, index, verge }: Station) => [...path.slice(0, index), ...verge]

/** Find separate approaches along the walked network and keep only the unbuilt tail of a new route. */
export class TrailJunctions {
  private readonly stations = new Map<number, Station>()
  private indexedPaths = 0

  candidates(paths: readonly (readonly Vec3[])[], destination: Vec3, allowed: (x: number, z: number) => boolean,
    cellAt: (x: number, z: number) => TrailCell | undefined) {
    for (const path of paths.slice(this.indexedPaths)) this.index(path, cellAt)
    this.indexedPaths = paths.length
    const ranked = Array.from(this.stations.values(), station => {
      const start = at(station)
      const distance = trailDistance(start, destination) + Math.abs(start[1] - destination[1]) * 1.5 + station.index * .04
      return { station, distance }
    }).sort((a, b) => a.distance - b.distance)
    const selected: Station[] = []
    const separation = Math.max(6, Math.min(24, Math.round(trailDistance(paths[0]?.[0] ?? destination, destination) / 15)))
    for (const { station } of ranked) {
      const [x, , z] = at(station)
      if (selected.every(other => trailDistance(at(other), at(station)) >= separation) && allowed(x, z)) selected.push(station)
      if (selected.length === 7) break
    }
    return selected.map(prefix)
  }

  private index(path: readonly Vec3[], cellAt: (x: number, z: number) => TrailCell | undefined) {
    for (const [index, point] of path.entries()) {
      if (!this.flat(point, cellAt)) continue
      this.add({ path, index, verge: [point] })
      if (index % 4 !== 0) continue
      const [x, y, z] = point
      for (const [dx, dz] of trailVerge(path, index)) for (const side of [-1, 1]) {
        const verge = [point]
        for (let offset = 1; offset <= 3; offset++) {
          const next: Vec3 = [x + dx * side * offset, y, z + dz * side * offset]
          if (!this.flat(next, cellAt)) break
          verge.push(next)
          this.add({ path, index, verge: [...verge] })
        }
      }
    }
  }

  join(entry: readonly Vec3[], cells: readonly TrailCell[]) {
    for (let i = cells.length - 1; i > 0; i--) {
      const cell = cells[i]
      if (cell.stair !== undefined || cell.work) continue
      const station = this.stations.get(keyAt(cell.at))
      if (station && sameCell(cell.at, at(station))) return { prefix: prefix(station), cells: cells.slice(i) }
      const [x, y, z] = cell.at
      for (const [dx, dz] of architectureDirections) {
        const neighbor = this.stations.get(trailKey(x + dx, z + dz))
        if (!neighbor || at(neighbor)[1] !== y) continue
        return { prefix: prefix(neighbor), cells: [{ at: at(neighbor) }, ...cells.slice(i)] }
      }
    }
    return { prefix: entry, cells }
  }

  private add(station: Station) {
    const key = keyAt(at(station))
    const old = this.stations.get(key)
    if (!old || station.index + station.verge.length < old.index + old.verge.length) this.stations.set(key, station)
  }

  private flat([x, y, z]: Vec3, cellAt: (x: number, z: number) => TrailCell | undefined) {
    const cell = cellAt(x, z)
    return cell?.at[1] === y && cell.stair === undefined && !cell.work && !cell.ladder
  }
}
