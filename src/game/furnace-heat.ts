import { cellIndex, validCellIndex } from '../world/grid'
import type { Vec3 } from '../world/grid'
import { COAL_HEAT } from './crafting'

export type FurnaceRecord = [cell: number, heat: number]

/** Store only warm furnaces, using the same stable cell addresses as block edits. */
export class FurnaceHeat {
  private readonly heat = new Map<number, number>()

  constructor(width: number, depth: number, records: unknown) {
    if (!Array.isArray(records)) return
    for (const record of records) {
      if (!Array.isArray(record) || record.length !== 2) continue
      const [cell, heat] = record
      if (validCellIndex(cell, width, depth) && Number.isInteger(heat) && heat > 0 && heat <= COAL_HEAT + 1) {
        this.heat.set(cell, heat)
      }
    }
  }

  at(cell: Vec3) { return this.heat.get(cellIndex(...cell)) ?? 0 }

  set(cell: Vec3, heat: number) {
    const index = cellIndex(...cell)
    if (heat > 0) this.heat.set(index, heat)
    else this.heat.delete(index)
  }

  clear() { this.heat.clear() }
  snapshot(): FurnaceRecord[] { return [...this.heat] }
}
