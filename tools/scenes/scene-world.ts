import { blocks } from '../../src/blocks/catalog'
import { IslandSimulation, SIMULATION_STEP } from '../../src/game/island-simulation'
import { Block } from '../../src/world/block-ids'
import type { IslandBiome } from '../../src/world/biomes'
import { AREA, HEIGHT, MIN_Y, SIZE, WIDTH } from '../../src/world/grid'
import type { IslandOutline } from '../../src/world/island-outlines'
import type { IslandWidth } from '../../src/world/island-size'
import { WATERLINE } from '../../src/world/ocean'
import { VoxelBrush } from '../../src/world/prefabs/voxel-brush'
import type { ReplaceRule } from '../../src/world/prefabs/voxel-brush'
import { useTransitions } from '../../src/world/block-use'
import { WATER_STRENGTH, waterStrength } from '../../src/world/water-level'
import { World } from '../../src/world/world'

export interface SceneArea { x: [number, number]; z: [number, number] }
export interface SceneIsland { seed: string; width?: IslandWidth; depth?: IslandWidth; generator?: number; shape?: IslandOutline; biome?: IslandBiome }
export const FLAT_FLOOR_Y = WATERLINE + 1
const unoccupied = () => false

function flatColumn() {
  const data = new Uint16Array(AREA * (FLAT_FLOOR_Y + 1))
  data.fill(Block.Stone, 0, AREA * (FLAT_FLOOR_Y - 2))
  data.fill(Block.Earth, AREA * (FLAT_FLOOR_Y - 2), AREA * FLAT_FLOOR_Y)
  data.fill(Block.Meadow, AREA * FLAT_FLOOR_Y)
  return data
}

/** Isolated authoritative world with the same edits and fixed-step physics as a local game. */
export class SceneWorld extends VoxelBrush {
  readonly world: World
  readonly simulation: IslandSimulation
  ticks = 0

  constructor(area: SceneArea, island?: SceneIsland) {
    const { x: [x0, x1], z: [z0, z1] } = area
    super([x0 * SIZE, MIN_Y + 1, z0 * SIZE], [(x1 + 1) * SIZE - 1, HEIGHT - 1, (z1 + 1) * SIZE - 1])
    this.world = new World('scene', island?.seed ?? 'Szenenwerkstatt', [], island?.generator, true, undefined,
      island ? island.width : WIDTH, island?.shape, island?.biome, island?.depth)
    if (![x0, x1, z0, z1].every(Number.isSafeInteger) || x0 > x1 || z0 > z1 ||
      !this.world.contains(this.minX, this.minZ) || !this.world.contains(this.maxX, this.maxZ)) {
      throw new Error('Der Chunkbereich muss vollständig auf der Insel liegen und aufsteigend angegeben sein.')
    }
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const column = this.world.request(x, z)
      const { data, oceanFloor, sections } = island ? this.world.terrain.generateColumn(x, z)
        : { data: flatColumn(), oceanFloor: null, sections: new Map() }
      this.world.acceptData(x, z, column.revision, data, oceanFloor, sections)
    }
    this.simulation = new IslandSimulation(this.world)
  }

  advance(ticks: number) {
    if (!Number.isSafeInteger(ticks) || ticks < 0) throw new Error('Die Schrittzahl muss eine nichtnegative Ganzzahl sein.')
    for (let i = 0; i < ticks; i++) this.simulation.advance(SIMULATION_STEP, unoccupied)
    this.ticks += ticks
  }

  /** Use a block the way a player's hand does: switch it together with every linked block, or not at all. */
  use(x: number, y: number, z: number) {
    const block = this.world.voxelAt(x, y, z)
    const { useReplacement: next, useLinks: links = [] } = blocks[block] ?? {}
    if (next === undefined) return false
    return links.length ? this.world.replaceBlockStates(useTransitions([x, y, z], block, next, links)) : this.world.set(x, y, z, next)
  }

  protected paint(x: number, y: number, z: number, block: number, replace?: ReplaceRule) {
    if (!blocks[block]) {
      throw new Error(`Ungültige Blockplatzierung bei ${x}, ${y}, ${z} (ID ${block}).`)
    }
    const current = this.world.voxelAt(x, y, z)
    if (current === block || (replace && !replace(current, block))) return
    if (block === Block.Water && waterStrength(current) === WATER_STRENGTH) return
    if (!this.world.set(x, y, z, block)) throw new Error(`Spielregel verhindert ${blocks[block].name} bei ${x}, ${y}, ${z}.`)
  }
}
