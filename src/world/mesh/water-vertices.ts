import { BlockFaces } from 'slop3.js/voxel/block-faces'
import { WaterMesh } from 'slop3.js/voxel/water-mesh'
import { WaterVertices } from 'slop3.js/voxel/water-vertices'
import { MIN_Y, SIZE, type BlockReader } from '../grid'
import { WATERLINE } from '../ocean'
import { floodedReefOrnament } from '../reef-water'
import { FALLING_WATER, waterHeight } from '../water-level'
import { fallingRivers, openSwellCorner, waterCorner } from '../water-surface'
import { atlas, SurfaceBuffer } from './surface-buffer'

const faces = new BlockFaces(atlas)
const water = {
  size: SIZE, minY: MIN_Y, maxDepth: 36, height: waterHeight, falling: FALLING_WATER,
  flooded: floodedReefOrnament, corner: waterCorner,
}

/** Share a column's optical samples and keep the swell continuous at the ocean backdrop. */
export class ColumnWater extends WaterVertices {
  private readonly swellCorners = new Uint8Array((SIZE + 1) ** 2)

  constructor(read: BlockReader, private readonly ocean: BlockReader) { super(fallingRivers(read), water) }

  private swell = (x: number, z: number) => {
    const index = x + z * (SIZE + 1)
    const corner = this.swellCorners[index] ||= openSwellCorner(this.ocean, x, z) ? 255 : 1
    return corner === 255 ? 255 : 0
  }

  section(base: number) {
    return new WaterMesh(new SurfaceBuffer(), faces, this, { base, waterline: WATERLINE, swell: this.swell })
  }
}
