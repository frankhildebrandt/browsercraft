import { Block } from './block-ids'
import { hashAt } from './noise'

export const STREET_GRID = 28
const GRID = STREET_GRID
const roadDistance = (n: number) => Math.abs(n - Math.round(n / GRID) * GRID)

export type UrbanLot = readonly [x: number, z: number, facing: 0 | 1 | 2 | 3]

export const urbanHousingLots = [[-14, -14, 0], [14, -14, 0]] as const satisfies readonly UrbanLot[]
export const urbanSquareLots = [[-14, 14, 2], [14, 14, 2]] as const satisfies readonly UrbanLot[]

/** Private lots face the surrounding street, leaving the central spawn and the dock route open. */
export const urbanBuildingLots = [
  [-14, -42, 0], [14, -42, 0],
  [-42, -14, 3], [42, -14, 1], [-42, 14, 3], [42, 14, 1],
  [-42, -42, 0], [42, -42, 0], [-42, 42, 2], [42, 42, 2],
] as const satisfies readonly UrbanLot[]

export class UrbanDistrict {
  constructor(readonly x: number, readonly z: number, readonly radius: number, readonly height: number,
    readonly title: string, readonly capacity: number) {}

  distance(x: number, z: number) { return Math.hypot(x - this.x, z - this.z) }
  contains(x: number, z: number) { return (x - this.x) ** 2 + (z - this.z) ** 2 <= this.radius ** 2 }

  /** Extend the street grid with more buildable lots as the settlement grows. */
  *lots(): Generator<UrbanLot> {
    yield* urbanBuildingLots
    for (let ring = 2; ring * GRID <= this.radius + GRID / 2; ring++) {
      for (let gx = -ring - 1; gx <= ring; gx++) for (let gz = -ring - 1; gz <= ring; gz++) {
        if (Math.max(Math.abs(gx + .5), Math.abs(gz + .5)) !== ring + .5) continue
        const x = (gx + .5) * GRID, z = (gz + .5) * GRID
        if (Math.hypot(x, z) > this.radius - 8) continue
        yield [x, z, Math.abs(x) > Math.abs(z) ? x < 0 ? 3 : 1 : z < 0 ? 0 : 2]
      }
    }
  }
}

export function urbanSurface(x: number, z: number, seed: number) {
  const dx = roadDistance(x), dz = roadDistance(z)
  const distance = Math.min(dx, dz)
  if (distance < 3) {
    const crossing = Math.max(dx, dz)
    return crossing === 4 && distance % 2 === 0 ? Block.IvoryTile : Block.Asphalt
  }
  if (distance <= 4) return Block.Concrete
  const gx = Math.floor(x / GRID), gz = Math.floor(z / GRID)
  if (Math.hypot(gx + .5, gz + .5) * GRID > 49 && hashAt(gx, 2328, gz, seed) < .62) return Block.Meadow
  return Block.Brick
}
