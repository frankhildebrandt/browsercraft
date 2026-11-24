import { DataTexture, FloatType, RGBAFormat } from 'three'
import { blocks, isTreeFoliage, isTreeTrunk } from '../blocks/catalog'
import { AREA, HEIGHT, MIN_Y, chunkOf, columnIndex, columnKey, localOf } from '../world/grid'
import type { Column, World } from '../world/world'
import { isWater } from '../world/water-level'
import { isLava } from '../world/lava-level'

const unset = -32768
const isTree = (block: number) => isTreeFoliage(block) || isTreeTrunk(block)

/** Cache natural ground and firefly habitat independently of the precipitation roof. */
export class MistFloor {
  readonly data: Float32Array<ArrayBuffer>
  private readonly natural = new WeakMap<Column, Int16Array>()
  readonly texture: DataTexture

  constructor(readonly size: number) {
    this.data = new Float32Array(size ** 2 * 4)
    for (let i = 0; i < this.data.length; i += 4) this.data[i] = HEIGHT
    this.texture = new DataTexture(this.data, size, size, RGBAFormat, FloatType)
  }

  write(index: number, world: World, x: number, z: number, ceiling: number, fireflies = false, volumetric = false) {
    const floor = this.height(world, x, z, ceiling, fireflies || volumetric)
    this.data[index * 4] = floor
    this.data[index * 4 + 1] = fireflies ? this.habitat(world, x, z, floor, ceiling) : 0
  }

  private habitat(world: World, x: number, z: number, floor: number, ceiling: number) {
    if (floor >= HEIGHT || !world.contains(x, z)) return 0
    const surface = world.voxelAt(x, floor - 1, z)
    if (isWater(surface) || isLava(surface)) return 0
    if (blocks[world.voxelAt(x, floor, z)]?.solid) return 0
    return ceiling > floor + 1 ? 1 : .25
  }

  private height(world: World, x: number, z: number, ceiling: number, scanBelowCanopy: boolean) {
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
    const exposed = ceiling <= floor + 1
    if (exposed && !scanBelowCanopy) return Math.min(floor, ceiling)
    const canopy = isTree(world.voxelAt(x, ceiling - 1, z))
    if (canopy) return scanBelowCanopy ? this.underTree(world, x, z, ceiling) : floor
    return exposed ? Math.min(floor, ceiling) : HEIGHT
  }

  private underTree(world: World, x: number, z: number, ceiling: number) {
    for (let y = ceiling - 2; y >= Math.max(MIN_Y, ceiling - 40); y--) {
      const block = world.voxelAt(x, y, z)
      if (!isTree(block) && (blocks[block]?.solid || isWater(block) || isLava(block))) return y + 1
    }
    return HEIGHT
  }
}
