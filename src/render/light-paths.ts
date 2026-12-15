import { firstVoxel } from 'slop3.js/voxel/ray'
import { blocks } from '../blocks/catalog'
import { UNKNOWN, type BlockReader, type Vec3 } from '../world/grid'

const transmission = Uint8Array.from(blocks, block => Number(block?.transmitsLocalLight ?? !block?.occludes))
export const lightPasses = (id: number) => id !== UNKNOWN && transmission[id] !== 0

/** Cast from the viewer's cell center, ignoring the source block when its glow sits inside solid geometry. */
export function clearLightPath(read: BlockReader, origin: Vec3, point: Readonly<Vec3>, emitter?: Vec3) {
  const ray: Vec3 = [point[0] - origin[0], point[1] - origin[1], point[2] - origin[2]]
  return !firstVoxel(origin, ray, Math.hypot(...ray), (x, y, z) => {
    if (emitter && x === emitter[0] && y === emitter[1] && z === emitter[2]) return false
    return !lightPasses(read(x, y, z))
  })
}
