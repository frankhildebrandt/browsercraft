import { Block } from './block-ids'
import type { BlockReader } from './grid'
import { WATER_STRENGTH } from './water-level'

export const LAVA_STRENGTH = 8
/** A full moving cell is distinct from placed or generated reservoir lava. */
export const LAVA_FLOW_OFFSET = 902

export const lavaStrength = (id: number) => id === Block.Lava ? LAVA_STRENGTH :
  id > LAVA_FLOW_OFFSET && id <= LAVA_FLOW_OFFSET + LAVA_STRENGTH ? id - LAVA_FLOW_OFFSET : 0
export const isLava = (id: number) => lavaStrength(id) > 0
export const flowingLava = (amount: number) => amount > 0 ? LAVA_FLOW_OFFSET + amount : Block.Air

export function cooledLava(lava: number, coolant: number) {
  return lava === Block.Lava ? Block.Obsidian : coolant >= WATER_STRENGTH ? Block.Basalt : Block.Stone
}

/** Same lattice corner on either side of a cell or chunk boundary. */
export function lavaCorner(read: BlockReader, x: number, y: number, z: number) {
  let mass = 0, cells = 0
  for (let dz = -1; dz <= 0; dz++) for (let dx = -1; dx <= 0; dx++) {
    const amount = lavaStrength(read(x + dx, y, z + dz))
    if (!amount) continue
    if (isLava(read(x + dx, y + 1, z + dz))) return 1
    mass += amount
    cells++
  }
  return cells ? mass / (cells * LAVA_STRENGTH) : 0
}
