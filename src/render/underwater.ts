import { Color } from 'three'
import { blocks } from '../blocks/catalog'
import { isWater, waterHeight } from '../world/water-level'
import type { Vec3 } from '../world/grid'
import type { World } from '../world/world'

const MAX_DEPTH = 24

export const waterOptics = `
  float waterLens(float depth) {
    return mix(1.0, 1.333, smoothstep(0.0, 1.6, depth));
  }

  float airWindow(float facing, float index) {
    float critical = sqrt(max(0.0, 1.0 - 1.0 / (index * index)));
    return smoothstep(critical, critical + 0.14, facing);
  }

  float waterTransmission(float travel) {
    return exp(-travel * 0.10);
  }
`

export class UnderwaterView {
  readonly active = { value: false }
  readonly depth = { value: 0 }
  readonly surface = { value: 0 }
  readonly sunlight = { value: 0 }
  readonly haze = new Color()
  private readonly shallows = new Color(0x478c9a)
  private readonly deep = new Color(0x15445b)
  private readonly night = new Color(0x0c2638)

  /** Sample the water above the camera for depth, including pools below roofs. */
  update(eye: Vec3, submerged: boolean, daylight: number, sun: number, world?: World) {
    this.active.value = submerged
    if (!submerged) return

    const [x, y, z] = eye
    const bx = Math.floor(x), bz = Math.floor(z)
    const start = Math.floor(y)
    let surface = y
    let covered = false
    if (world) {
      for (let by = start; by <= start + MAX_DEPTH; by++) {
        const voxel = world.voxelAt(bx, by, bz)
        if (!isWater(voxel)) {
          covered = blocks[voxel]?.solid ?? true
          break
        }
        surface = by + waterHeight(voxel)
      }
    }

    const depth = Math.max(0, surface - y)
    const shade = Math.max(covered ? .68 : 0, Math.min(1, depth / MAX_DEPTH))
    this.haze.copy(this.shallows).lerp(this.deep, shade).lerp(this.night, 1 - daylight)
    this.depth.value = depth
    this.surface.value = surface
    this.sunlight.value = covered ? 0 : sun * (1 - shade)
  }
}
