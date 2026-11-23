import type { Vec3 } from './grid'
import { smoothRelief } from './island-relief'
import { WATERLINE } from './ocean'

const CELL = 32
const key = (x: number, z: number) => x + z * 65_536
interface Segment { start: Vec3; dx: number; dz: number; dy: number; lengthSquared: number; width: number; endWidth: number }

export interface RiverSample { distance: number; width: number; level: number }

/** A downhill channel with a shared bed and water level for voxel generation and the map. */
export class RiverChannel {
  private readonly cells = new Map<number, Segment[]>()

  constructor(readonly points: readonly Vec3[], readonly mouthWidth: number) {
    for (let i = 1; i < points.length; i++) {
      const start = points[i - 1], [x, y, z] = points[i]
      const dx = x - start[0], dz = z - start[2]
      const endWidth = 2 + (mouthWidth - 2) * i / (points.length - 1)
      const width = endWidth - (mouthWidth - 2) / (points.length - 1)
      const segment = { start, dx, dz, dy: y - start[1], lengthSquared: dx * dx + dz * dz, width, endWidth }
      const margin = endWidth * 2.25
      for (let row = Math.floor((Math.min(z, start[2]) - margin) / CELL); row <= Math.floor((Math.max(z, start[2]) + margin) / CELL); row++) {
        for (let col = Math.floor((Math.min(x, start[0]) - margin) / CELL); col <= Math.floor((Math.max(x, start[0]) + margin) / CELL); col++) {
          const id = key(col, row)
          const entries = this.cells.get(id)
          if (entries) entries.push(segment)
          else this.cells.set(id, [segment])
        }
      }
    }
  }

  sample(x: number, z: number): RiverSample | undefined {
    const segments = this.cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)))
    if (!segments) return
    let best: RiverSample | undefined
    for (const { start: [sx, sy, sz], dx, dz, dy, lengthSquared, width, endWidth } of segments) {
      const ex = x - sx, ez = z - sz
      const t = Math.max(0, Math.min(1, (ex * dx + ez * dz) / lengthSquared))
      const radius = width + (endWidth - width) * t
      const distance = Math.hypot(ex - t * dx, ez - t * dz)
      if (distance <= radius * 2.25 && (!best || distance < best.distance)) {
        best = { distance, width: radius, level: Math.max(WATERLINE, Math.round(sy + dy * t)) }
      }
    }
    return best
  }
}

export function riverbed(natural: number, { level, width, distance }: RiverSample) {
  if (distance <= width) return Math.min(natural, level - 1 - Math.round(2 * (1 - distance / width)))
  if (level === WATERLINE && natural < WATERLINE - 12) return natural
  const weight = 1 - smoothRelief(width + 1.2, width * 2.25, distance)
  if (!weight) return natural
  const bank = level + 2
  return Math.round(natural + (bank - natural) * weight)
}
