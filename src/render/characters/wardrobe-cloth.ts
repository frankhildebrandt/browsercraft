import type { Vec3 } from '../../world/grid'
import type { PixelMesh } from './pixel-mesh'
import { shade } from './pixel-mesh'
import { wardrobeMeshes } from './wardrobe-mesh-data'

/** Dress the joint in a fitted garment using tonal variations of one dye. */
export function wearBaseCloth(mesh: PixelMesh, garment: Exclude<keyof typeof wardrobeMeshes, 'pauldron'>,
  position: Vec3, dimensions: Vec3, dye: number) {
  mesh.sculpt(wardrobeMeshes[garment], position, dimensions, [shade(dye, .57), dye, shade(dye, .87), shade(dye, .72)], 'cloth')
}
