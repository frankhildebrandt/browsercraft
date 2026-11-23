import { Block } from '../world/block-ids'
import type { BlockReader, Vec3 } from '../world/grid'
import { raycast } from '../world/raycast'
import { LightPaths, lightPasses } from './light-paths'

const ADJACENT: readonly Vec3[] = [[-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1]]
const CELLS_PER_LIGHT = 96
const EXTRA_PROBES_PER_LAYOUT = 384

/** Check whether a source can reach any air the camera sees, including around a nearby obstruction. */
export class LightVisibility {
  private readonly probes = new Map<string, boolean>()
  private remaining = EXTRA_PROBES_PER_LAYOUT
  private readonly cell: Vec3
  private room?: LightPaths
  readonly center: Vec3

  constructor(private readonly read: BlockReader, [x, y, z]: Vec3) {
    this.cell = [Math.floor(x), Math.floor(y), Math.floor(z)]
    this.center = [this.cell[0] + .5, this.cell[1] + .5, this.cell[2] + .5]
  }

  illuminates(emitter: Vec3, position: Vec3, reach: number) {
    if (this.clear(position, emitter)) return true
    const stepsToEmitter = Math.abs(emitter[0] - this.cell[0]) + Math.abs(emitter[1] - this.cell[1]) +
      Math.abs(emitter[2] - this.cell[2])
    if (stepsToEmitter <= reach && (this.room ??= new LightPaths(this.read, this.cell)).reaches(emitter, reach)) return true

    const queue = [{ cell: emitter, steps: 0 }]
    const visited = new Set([emitter.join(',')])
    for (let cursor = 0; cursor < queue.length && cursor < CELLS_PER_LIGHT; cursor++) {
      const { cell: [x, y, z], steps } = queue[cursor]
      if (steps >= reach || !this.remaining) break
      for (const [dx, dy, dz] of ADJACENT) {
        const cell: Vec3 = [x + dx, y + dy, z + dz]
        const key = cell.join(',')
        if (visited.has(key)) continue
        visited.add(key)
        if (!lightPasses(this.read(...cell))) continue
        let visible = this.probes.get(key)
        if (visible === undefined) {
          if (!this.remaining) return false
          this.remaining--
          visible = this.clear([cell[0] + .5, cell[1] + .5, cell[2] + .5])
          this.probes.set(key, visible)
        }
        if (visible) return true
        queue.push({ cell, steps: steps + 1 })
      }
    }
    return false
  }

  private clear(point: Vec3, emitter?: Vec3) {
    const ray: Vec3 = [point[0] - this.center[0], point[1] - this.center[1], point[2] - this.center[2]]
    return !raycast(this.center, ray, (x, y, z) => {
      if (emitter && x === emitter[0] && y === emitter[1] && z === emitter[2]) return Block.Air
      return lightPasses(this.read(x, y, z)) ? Block.Air : Block.Stone
    }, Math.hypot(...ray))
  }
}
