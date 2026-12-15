import { MistFloor as MistField } from 'slop3.js/terrain/mist-floor'
import { DataTexture, FloatType, RGBAFormat } from 'three'
import { blocks, isTreeFoliage, isTreeTrunk } from '../blocks/catalog'
import { AREA, HEIGHT, MIN_Y, chunkOf, columnIndex, localOf } from '../world/grid'
import type { Column, World } from '../world/world'
import { isWater } from '../world/water-level'
import { isLava } from '../world/lava-level'

const unset = -32768
const isTree = (block: number) => isTreeFoliage(block) || isTreeTrunk(block)

/** Cache the natural surface separately from edited trees and roofs. */
function naturalGround() {
  const natural = new WeakMap<Column, Int16Array>()
  return (world: World, x: number, z: number) => {
    const column = world.columnAt(chunkOf(x), chunkOf(z))
    if (!column?.data) return
    let heights = natural.get(column)
    if (!heights) {
      heights = new Int16Array(AREA).fill(unset)
      natural.set(column, heights)
    }
    const index = columnIndex(localOf(x), 0, localOf(z))
    let floor = heights[index]
    if (floor === unset) {
      floor = 1 + Math.max(world.terrain.surface(x, z), world.terrain.waterlineAt(x, z))
      heights[index] = floor
    }
    return floor
  }
}

export class MistFloor extends MistField<World> {
  readonly texture: DataTexture

  constructor(size: number) {
    super(size, {
      minY: MIN_Y, maxY: HEIGHT, scan: 40, ground: naturalGround(), canopy: isTree,
      solid: id => !!blocks[id]?.solid, liquid: id => isWater(id) || isLava(id),
    })
    this.texture = new DataTexture(this.data, size, size, RGBAFormat, FloatType)
  }
}
