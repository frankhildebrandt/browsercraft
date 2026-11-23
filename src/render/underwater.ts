import { Color } from 'three'
import { WATER_DAYLIGHT_LIMIT, waterDaylight } from '../world/skylight'
import { isWater } from '../world/water-level'
import { waterSurfaceAt } from '../world/water-surface'
import type { Vec3 } from '../world/grid'
import type { World } from '../world/world'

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
  readonly skyOpen = { value: 1 }
  readonly haze = new Color()
  private readonly shallows = new Color(0x478c9a)
  private readonly deep = new Color(0x15445b)
  private readonly night = new Color(0x0c2638)

  /** Sample the water above the camera for depth, including pools below roofs. */
  update(eye: Vec3, submerged: boolean, daylight: number, sun: number, exposure: number, world?: World) {
    this.active.value = submerged
    this.skyOpen.value = exposure
    if (!submerged) return

    const [x, y, z] = eye
    const bx = Math.floor(x), bz = Math.floor(z)
    const start = Math.floor(y)
    let surface = y
    if (world) {
      const max = start + WATER_DAYLIGHT_LIMIT
      let top = start
      while (top < max && isWater(world.voxelAt(bx, top + 1, bz))) top++
      if (isWater(world.voxelAt(bx, top, bz))) surface = top + waterSurfaceAt(world.voxelAt, x, top, z)
    }

    const depth = Math.max(0, surface - y)
    const shade = Math.min(1, depth / 24)
    const transmission = Math.min(exposure, waterDaylight(depth))
    this.haze.copy(this.shallows).lerp(this.deep, shade).lerp(this.night, 1 - daylight)
      .multiplyScalar(transmission)
    this.depth.value = depth
    this.surface.value = surface
    this.sunlight.value = sun * transmission * (1 - shade)
  }
}
