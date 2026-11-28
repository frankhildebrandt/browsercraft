import { architectureDirections } from '../blocks/geometry'
import { Block } from './block-ids'
import type { Vec3 } from './grid'

/** Resolve the matching half from either persisted bed state. */
export function bedPartner([x, y, z]: Vec3, state: number) {
  const offset = state - Block.Bed
  if (offset < 0 || offset >= 8) return
  const [dx, dz] = architectureDirections[offset % 4]
  const sign = offset < 4 ? 1 : -1
  const cell: Vec3 = [x + sign * dx, y, z + sign * dz]
  return { cell, block: Block.Bed + (offset ^ 4) }
}
