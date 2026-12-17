import { SlotInventory, type Slots, type Stack } from 'slop3.js/simulation/inventory'
import { Block } from '../world/block-ids'
import { itemInfo } from '../items/catalog'

export type { Slots, Stack }

export const HOTBAR_SIZE = 8
export const INVENTORY_SIZE = 200
export const STACK_LIMIT = 50

export function stackLimit(id: number): number {
  return itemInfo(id)?.tool ? 1 : STACK_LIMIT
}

/** Accept stored slots of at most `capacity` entries; shorter layouts from older saves are padded when loaded. */
export function validSlots(value: unknown, capacity = INVENTORY_SIZE): value is Slots {
  return Array.isArray(value) && value.length <= capacity && Array.from(value).every(validSlot)
}

export function validSlot(value: unknown): value is Stack | null {
  if (value === null) return true
  if (!value || typeof value !== 'object') return false
  const { id, count } = value as Partial<Stack>
  return typeof id === 'number' && Number.isInteger(id) && id !== Block.Water && Boolean(itemInfo(id)) &&
    typeof count === 'number' && Number.isInteger(count) && count >= 1 && count <= stackLimit(id)
}

export class Inventory extends SlotInventory {
  constructor(slots: Slots = [], capacity = INVENTORY_SIZE) {
    super(stackLimit, capacity, slots)
  }
}
