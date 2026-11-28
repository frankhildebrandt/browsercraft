import { dyes } from '../../characters/catalog'
import type { FolkId } from '../../characters/catalog'
import type { Gear } from '../../characters/wardrobe'
import type { Vec3 } from '../../world/grid'
import { pixelPattern } from './gear-pattern'
import { shade } from './pixel-mesh'
import type { PixelMesh } from './pixel-mesh'
import { trailBootMeshes } from './trail-boot-mesh-data'

/** Fit the walking boot in knee space with its shaft and sole on separate joints. */
export function wearTrailBoot(shin: PixelMesh, foot: PixelMesh, gear: Gear, size: number, anatomy: FolkId, mirror: number) {
  if (gear.piece !== 2 || anatomy === 'ox' || anatomy === 'satyr') return false
  const primary = dyes[gear.primary][1], secondary = dyes[gear.secondary][1], trim = dyes[gear.trim][1]
  const swatches = [primary, shade(primary, .81), shade(primary, .57), secondary, trim, shade(trim, .56), 0x302c33]
  const fit: Vec3 = [mirror * size, 1, size]
  shin.sculpt(trailBootMeshes.shaft, [0, 0, 0], fit, swatches, 'leather')
  foot.sculpt(trailBootMeshes.foot, [0, 0, .039 * (1 - size)], fit, swatches, 'leather')
  pixelPattern(shin, gear, [0, -.21, .105 * size], .087 * size, .080, 1, 'matte', false)
  return true
}
