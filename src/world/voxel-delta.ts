import { Block } from './block-ids'
import { blocks, isDockBlock } from '../blocks/catalog'
import { EXTENDED_CELL_COUNT, EXTENDED_CELL_START, MIN_Y, OUTER_CELL_START, SURFACE_HEIGHT, WIDTH, validCellIndex } from './grid'
import { isFlow } from './water-level'

const FLOW = 0x80000000
const EXTENDED = 0x40000000
const HIGH_FLOW = 0x20000000
const HIGH_BLOCK = 0x10000000
const HIGH_INDEX = 128 * WIDTH ** 2
const BLOCK_STEP = 128
const WATER_STEP = 256
const WIDE = 2 ** 32
const WIDE_STEP = 512
const FURNITURE = 2 ** 48
const UINT16_STEP = 2 ** 16
const OUTER = 2 ** 50
const OUTER_STEP = UINT16_STEP * 2
const EXTENDED_FLOW_AIR = EXTENDED_CELL_COUNT * UINT16_STEP
const FLOOR_INDEX = MIN_Y * WIDTH ** 2
const SURFACE_INDEX_LIMIT = SURFACE_HEIGHT * WIDTH ** 2

export type VoxelDeltas = Uint32Array | Float64Array

function needsWideDelta(index: number) { return index < WIDTH ** 2 || index >= SURFACE_INDEX_LIMIT }

function packWide(index: number, value: number) { return WIDE + (index - FLOOR_INDEX) * WIDE_STEP + value }

export function packBlockDelta(index: number, id: number) {
  if (index >= EXTENDED_CELL_START) return -(1 + (index - EXTENDED_CELL_START) * UINT16_STEP + id)
  if (index >= OUTER_CELL_START) return OUTER + (index - OUTER_CELL_START) * OUTER_STEP + id
  if (id >= WATER_STEP) return FURNITURE + (index - FLOOR_INDEX) * UINT16_STEP + id
  if (needsWideDelta(index) || id >= BLOCK_STEP) return packWide(index, id)
  if (index >= HIGH_INDEX) return HIGH_BLOCK + (index - HIGH_INDEX) * BLOCK_STEP + id
  return id <= 15 ? index * 16 + id : EXTENDED + index * BLOCK_STEP + id
}

export function packFlowDelta(index: number, id: number) {
  if (index >= EXTENDED_CELL_START) return id === Block.Air ? -(1 + EXTENDED_FLOW_AIR + index - EXTENDED_CELL_START) : packBlockDelta(index, id)
  if (index >= OUTER_CELL_START) return OUTER + (index - OUTER_CELL_START) * OUTER_STEP + UINT16_STEP + id
  if (needsWideDelta(index)) return packWide(index, WATER_STEP + id)
  return index >= HIGH_INDEX ? HIGH_FLOW + (index - HIGH_INDEX) * WATER_STEP + id : FLOW + index * WATER_STEP + id
}

/** Decode legacy words and the extended safe-integer format for the new heights. */
export function unpackDelta(packed: number) {
  if (packed < 0) {
    const offset = -packed - 1
    if (offset >= EXTENDED_FLOW_AIR) return { index: EXTENDED_CELL_START + offset - EXTENDED_FLOW_AIR, id: Block.Air, kind: 'flow' } as const
    const id = offset % UINT16_STEP
    return { index: EXTENDED_CELL_START + Math.floor(offset / UINT16_STEP), id, kind: isFlow(id) ? 'flow' : 'block' } as const
  }
  if (packed >= OUTER) {
    const offset = packed - OUTER
    const payload = offset % OUTER_STEP
    return { index: OUTER_CELL_START + Math.floor(offset / OUTER_STEP), id: payload % UINT16_STEP,
      kind: payload < UINT16_STEP ? 'block' : 'flow' } as const
  }
  if (packed >= FURNITURE) {
    const offset = packed - FURNITURE
    return { index: FLOOR_INDEX + Math.floor(offset / UINT16_STEP), id: offset % UINT16_STEP, kind: 'block' } as const
  }
  if (packed >= WIDE) {
    const offset = packed - WIDE
    const value = offset % WIDE_STEP
    return { index: FLOOR_INDEX + Math.floor(offset / WIDE_STEP), id: value % WATER_STEP,
      kind: value < WATER_STEP ? 'block' : 'flow' } as const
  }
  if (packed >= FLOW) return { index: (packed - FLOW) >>> 8, id: packed & 255, kind: 'flow' } as const
  if (packed >= EXTENDED) return { index: (packed - EXTENDED) >>> 7, id: packed & 127, kind: 'extended' } as const
  if (packed >= HIGH_FLOW) return { index: HIGH_INDEX + ((packed - HIGH_FLOW) >>> 8), id: packed & 255, kind: 'flow' } as const
  if (packed >= HIGH_BLOCK) return { index: HIGH_INDEX + ((packed - HIGH_BLOCK) >>> 7), id: packed & 127, kind: 'block' } as const
  return { index: packed >>> 4, id: packed & 15, kind: 'block' } as const
}

export function validPackedDelta(packed: number): boolean {
  return deltaFitsIsland(packed)
}

export function deltaFitsIsland(packed: number, width?: number, depth = width): boolean {
  if (!Number.isSafeInteger(packed)) return false
  const { index, id, kind } = unpackDelta(packed)
  if (!validCellIndex(index, width, depth)) return false
  if (packed >= 0 && ((packed >= OUTER) !== (index >= OUTER_CELL_START) || index >= EXTENDED_CELL_START)) return false
  if (packed < OUTER && packed >= FURNITURE && id < WATER_STEP) return false
  if (packed >= 0 && packed < OUTER && (packed >= WIDE) !== (needsWideDelta(index) || (kind !== 'flow' && id >= BLOCK_STEP))) return false
  if (kind === 'flow') return id === Block.Air || isFlow(id)
  return Boolean(blocks[id]) && id !== Block.Base && !isDockBlock(id) && (kind !== 'extended' || id > 15)
}

export function deltaArray(packed: number[]): VoxelDeltas {
  return packed.some(word => word < 0 || word >= WIDE) ? Float64Array.from(packed) : Uint32Array.from(packed)
}
