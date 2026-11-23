import { DataTexture, FloatType, RedFormat } from 'three'
import { isTreeFoliage, isTreeTrunk } from '../blocks/catalog'
import { AREA, HEIGHT, chunkOf, columnIndex, columnKey, localOf } from '../world/grid'
import type { Column, World } from '../world/world'

const unset = -32768

/** Keep near mist on natural floor or water, with a mask over covered cells. */
export class MistFloor {
  private readonly data: Float32Array<ArrayBuffer>
  private readonly natural = new WeakMap<Column, Int16Array>()
  readonly texture: DataTexture

  constructor(size: number) {
    this.data = new Float32Array(size ** 2)
    this.data.fill(HEIGHT)
    this.texture = new DataTexture(this.data, size, size, RedFormat, FloatType)
  }

  write(index: number, world: World, x: number, z: number, ceiling: number) {
    this.data[index] = this.height(world, x, z, ceiling)
  }

  private height(world: World, x: number, z: number, ceiling: number) {
    if (!world.contains(x, z) || ceiling === HEIGHT) return ceiling
    const column = world.columns.get(columnKey(chunkOf(x), chunkOf(z)))
    if (!column?.data) return HEIGHT
    let heights = this.natural.get(column)
    if (!heights) {
      heights = new Int16Array(AREA).fill(unset)
      this.natural.set(column, heights)
    }
    const index = columnIndex(localOf(x), 0, localOf(z))
    let floor = heights[index]
    if (floor === unset) {
      floor = 1 + Math.max(world.terrain.surface(x, z), world.terrain.waterlineAt(x, z))
      heights[index] = floor
    }
    if (ceiling <= floor + 1) return Math.min(floor, ceiling)
    const canopy = world.voxelAt(x, ceiling - 1, z)
    return isTreeFoliage(canopy) || isTreeTrunk(canopy) ? floor : HEIGHT
  }
}
