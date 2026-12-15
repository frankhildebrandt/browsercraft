import { liquidSurface } from 'slop3.js/voxel/submersion'
import { Color } from 'three'
import { WATER_DAYLIGHT_LIMIT, waterDaylight } from '../world/skylight'
import { isWater } from '../world/water-level'
import { waterSurfaceAt } from '../world/water-surface'
import type { Vec3 } from '../world/grid'
import type { World } from '../world/world'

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

    const surface = world ? liquidSurface(eye, world.voxelAt, WATER_DAYLIGHT_LIMIT, isWater, waterSurfaceAt) : eye[1]
    const depth = Math.max(0, surface - eye[1])
    const shade = Math.min(1, depth / 24)
    const transmission = Math.min(exposure, waterDaylight(depth))
    this.haze.copy(this.shallows).lerp(this.deep, shade).lerp(this.night, 1 - daylight)
      .multiplyScalar(transmission)
    this.depth.value = depth
    this.surface.value = surface
    this.sunlight.value = sun * transmission * (1 - shade)
  }
}
