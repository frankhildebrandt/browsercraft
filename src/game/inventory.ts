import { Block } from '../world/block-ids'
import { itemInfo } from '../items/catalog'

export const HOTBAR_SIZE = 8
export const INVENTORY_SIZE = 24
export const STACK_LIMIT = 50
export interface Stack { id: number; count: number }
export type Slots = Array<Stack | null>

const copySlots = (slots: Slots): Slots => slots.map(stack => stack ? { ...stack } : null)

export function stackLimit(id: number): number {
  return itemInfo(id)?.tool ? 1 : STACK_LIMIT
}

export function validSlots(value: unknown): value is Slots {
  return Array.isArray(value) && value.length === INVENTORY_SIZE && Array.from(value).every(validSlot)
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

export class Inventory {
  slots: Slots

  constructor(slots: Slots = Array<null>(INVENTORY_SIZE).fill(null)) {
    this.slots = copySlots(slots)
  }

  snapshot(): Slots { return copySlots(this.slots) }
  restore(slots: Slots) { this.slots = copySlots(slots) }

  count(id: number): number {
    return this.slots.reduce((sum, stack) => sum + (stack?.id === id ? stack.count : 0), 0)
  }

  add(id: number, count: number): boolean {
    return this.exchange([], { id, count })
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
