import { Block } from '../world/block-ids'
import { itemInfo } from '../items/catalog'

export const HOTBAR_SIZE = 8
export const INVENTORY_SIZE = 200
export const STACK_LIMIT = 50
export interface Stack { id: number; count: number }
export type Slots = Array<Stack | null>

const copySlots = (slots: Slots): Slots => slots.map(stack => stack ? { ...stack } : null)

/** Copy slots and pad them with empty slots up to `capacity`, so smaller saved layouts keep every stack in place. */
function fitSlots(slots: Slots, capacity: number): Slots {
  const copy = copySlots(slots)
  while (copy.length < capacity) copy.push(null)
  return copy
}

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

function stackInto(slots: Slots, { id, count }: Stack): boolean {
  const limit = stackLimit(id)
  for (const stack of slots) {
    if (stack?.id !== id) continue
    const amount = Math.min(count, limit - stack.count)
    stack.count += amount
    count -= amount
    if (!count) return true
  }
  for (let index = 0; index < slots.length && count > 0; index++) {
    if (slots[index]) continue
    const amount = Math.min(count, limit)
    slots[index] = { id, count: amount }
    count -= amount
  }
  return count === 0
}

function takeFrom(slots: Slots, { id, count }: Stack): boolean {
  for (let index = 0; index < slots.length && count > 0; index++) {
    const stack = slots[index]
    if (stack?.id !== id) continue
    const amount = Math.min(count, stack.count)
    stack.count -= amount
    count -= amount
    if (stack.count === 0) slots[index] = null
  }
  return count === 0
}

/** Slot container for backpacks and chests; loaded slots are padded to the container's capacity. */
export class Inventory {
  slots: Slots

  constructor(slots: Slots = [], private readonly capacity = INVENTORY_SIZE) {
    this.slots = fitSlots(slots, capacity)
  }

  snapshot(): Slots { return copySlots(this.slots) }
  restore(slots: Slots) { this.slots = fitSlots(slots, this.capacity) }

  count(id: number): number {
    return this.slots.reduce((sum, stack) => sum + (stack?.id === id ? stack.count : 0), 0)
  }

  add(id: number, count: number): boolean {
    return this.exchange([], { id, count })
  }

  /** Take `count` of item `id` from wherever it lies, all or nothing. */
  remove(id: number, count: number): boolean {
    const slots = this.snapshot()
    if (!takeFrom(slots, { id, count })) return false
    this.slots = slots
    return true
  }

  consume(slot: number, id: number): boolean {
    const stack = this.slots[slot]
    if (stack?.id !== id) return false
    if (--stack.count === 0) this.slots[slot] = null
    return true
  }

  move(from: number, to: number, destination: Inventory = this): boolean {
    const source = this.slots[from]
    if (!source || (this === destination && from === to) || !Number.isInteger(to) || to < 0 || to >= destination.slots.length) return false
    const target = destination.slots[to]
    if (target?.id === source.id && stackLimit(source.id) > 1) {
      const amount = Math.min(source.count, stackLimit(source.id) - target.count)
      if (!amount) return false
      target.count += amount
      source.count -= amount
      if (!source.count) this.slots[from] = null
      return true
    }
    this.slots[from] = target
    destination.slots[to] = source
    return true
  }

  /** Evaluate the complete exchange after ingredients release their slots. */
  plan(ingredients: readonly Stack[], output: Stack, ...additionalOutputs: Stack[]): Slots | null {
    const slots = this.snapshot()
    for (const ingredient of ingredients) {
      if (!takeFrom(slots, ingredient)) return null
    }
    return stackInto(slots, output) && additionalOutputs.every(stack => stackInto(slots, stack)) ? slots : null
  }

  exchange(ingredients: readonly Stack[], output: Stack): boolean {
    const result = this.plan(ingredients, output)
    if (!result) return false
    this.slots = result
    return true
  }
}
