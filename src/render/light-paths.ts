import { blocks, MAX_LIGHT_REACH } from '../blocks/catalog'
import { UNKNOWN } from '../world/grid'
import type { BlockReader, Vec3 } from '../world/grid'
const PAD = MAX_LIGHT_REACH + 1
const SIDE = 2 * PAD + 1
const PLANE = SIDE * SIDE
const STEPS = [-1, 1, -SIDE, SIDE, -PLANE, PLANE]
const BLOCKED = 255
const transmission = Uint8Array.from(blocks, block => Number(block?.transmitsLocalLight ?? !block?.occludes))
export const lightPasses = (id: number) => id !== UNKNOWN && transmission[id] !== 0

/** Reuse a breadth-first walk of the connected air for all nearby emitters in a layout. */
export class LightPaths {
  private readonly distances = new Uint8Array(SIDE * PLANE)
  private readonly queue: number[]
  private cursor = 0
  private readonly min: Vec3

  constructor(private readonly read: BlockReader, private readonly origin: Vec3) {
    this.min = [origin[0] - PAD, origin[1] - PAD, origin[2] - PAD]
    const index = PAD * (1 + SIDE + PLANE)
    this.distances[index] = 1
    this.queue = lightPasses(read(...origin)) ? [index] : []
  }

  reaches(cell: Vec3, reach: number) {
    const [x, y, z] = cell
    const distance = Math.abs(x - this.origin[0]) + Math.abs(y - this.origin[1]) + Math.abs(z - this.origin[2])
    if (distance > reach || !this.queue.length) return false
    const index = x - this.min[0] + (y - this.min[1]) * SIDE + (z - this.min[2]) * PLANE
    // A solid emitter can light the air touching any of its open faces.
    const open = lightPasses(this.read(x, y, z))
    const targets = open ? [index] : STEPS.map(step => index + step)
    const limit = reach + Number(open)
    const reached = () => targets.some(target => this.distances[target] > 0 && this.distances[target] <= limit)
    if (reached()) return true
    const [minX, minY, minZ] = this.min
    while (this.cursor < this.queue.length) {
      const current = this.queue[this.cursor]
      const nextDistance = this.distances[current] + 1
      if (nextDistance > limit) break
      this.cursor++
      for (const step of STEPS) {
        const next = current + step
        if (this.distances[next]) continue
        const nx = next % SIDE + minX
        const ny = Math.floor(next / SIDE) % SIDE + minY
        const nz = Math.floor(next / PLANE) + minZ
        const passable = lightPasses(this.read(nx, ny, nz))
        this.distances[next] = passable ? nextDistance : BLOCKED
        if (passable) this.queue.push(next)
      }
      if (reached()) return true
    }
    return false
  }
}
