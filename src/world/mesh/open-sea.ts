import { Block } from '../block-ids'
import { AREA } from '../grid'
import { WATERLINE } from '../ocean'
import type { MeshColumn } from './neighborhood'

/** Use the common ocean sheet only for deep, full water exposed to the sky. */
export function continuousSea(column: MeshColumn) {
  if (column instanceof Uint16Array || column.sections.size ||
    !column.oceanFloor?.every(floor => floor < -20) || column.data.length < (WATERLINE + 1) * AREA) return false
  return column.data.subarray(0, (WATERLINE + 1) * AREA).every(id => id === Block.Water) &&
    column.data.subarray((WATERLINE + 1) * AREA).every(id => id === Block.Air)
}
