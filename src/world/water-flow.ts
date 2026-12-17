import { DisplacementSearch } from 'slop3.js/voxel/displacement'
import { LiquidFlow } from 'slop3.js/voxel/liquid'
import { Block } from './block-ids'
import { HEIGHT, MIN_Y, cellCoordinates, cellIndex, compareCells, type Vec3 } from './grid'
import { FALLING_WATER, WATER_STRENGTH, flowingWater, waterStrength } from './water-level'
import type { World } from './world'

const TICK = 1 / 15
const WORK_LIMIT = 512

export class WaterFlow extends LiquidFlow {
  private readonly displacement: DisplacementSearch

  constructor(world: World) {
    const passable = (x: number, y: number, z: number) => {
      if (y <= MIN_Y || !world.inBounds(x, y, z) || world.dock.voxel(x, y, z) !== undefined) return false
      const id = world.baseAt(x, y, z)
      return id === Block.Air || id === Block.Water
    }
    super({
      index: cellIndex, coordinates: cellCoordinates, compare: compareCells, passable,
      feeds: (x, y, z) => world.riverFeeds(x, y, z),
      read(x, y, z) {
        const voxel = world.voxelAt(x, y, z)
        return voxel === FALLING_WATER ? -1 : waterStrength(voxel)
      },
      write: (x, y, z, amount, falling) => world.writeFlow(x, y, z, falling ? FALLING_WATER : flowingWater(amount)),
    }, WATER_STRENGTH, TICK, WORK_LIMIT)
    this.displacement = new DisplacementSearch({
      index: cellIndex, passable,
      volume: (x, y, z) => waterStrength(world.voxelAt(x, y, z)),
    }, WATER_STRENGTH, HEIGHT, WORK_LIMIT)
  }

  makeRoom(cell: Vec3, volume: number) {
    return this.displacement.makeRoom(cell, volume)?.map(({ cell, level }) => ({ cell, level: flowingWater(level) })) ?? null
  }
}
