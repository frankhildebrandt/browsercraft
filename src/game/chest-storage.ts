import { isChest } from '../blocks/catalog'
import { Block } from '../world/block-ids'
import { isCreativeItem } from '../items/catalog'
import { cellIndex, validCellIndex } from '../world/grid'
import type { Vec3 } from '../world/grid'
import { unpackDelta } from '../world/voxel-delta'
import { INVENTORY_SIZE, Inventory, stackLimit, validSlots } from './inventory'
import type { Slots } from './inventory'

export type ChestRecord = [index: number, slots: Slots]
export interface ChestView { cell: Vec3; slots: Slots }
export const CHEST_SIZE = 24
/** Chest transfers address the backpack first (0 … INVENTORY_SIZE - 1) and the chest behind it. */
export const TRANSFER_SLOTS = INVENTORY_SIZE + CHEST_SIZE

/** Create a chest inventory, padding smaller saved chest layouts to the chest capacity. */
export const chestInventory = (slots?: Slots) => new Inventory(slots, CHEST_SIZE)

export function validChests(value: unknown, deltas: Iterable<number>, width?: number, depth = width,
  validGenerated?: (indices: ReadonlySet<number>) => boolean): value is ChestRecord[] {
  if (!Array.isArray(value)) return false
  const keys = new Set<number>()
  for (const entry of value) {
    if (!Array.isArray(entry) || entry.length !== 2 || !validCellIndex(entry[0], width, depth) ||
      keys.has(entry[0]) || !validSlots(entry[1], CHEST_SIZE) || !entry[1].some(Boolean)) return false
    keys.add(entry[0])
  }
  if (!keys.size) return true
  const edited = new Map<number, boolean>()
  for (const packed of deltas) {
    const { kind, index, id } = unpackDelta(packed)
    if (kind === 'flow' || !keys.has(index)) continue
    edited.set(index, isChest(id))
  }
  for (const [index, chest] of edited) {
    if (!chest) return false
    keys.delete(index)
  }
  return keys.size === 0 || (validGenerated?.(keys) ?? false)
}

export class ChestStorage {
  private loaded?: Map<number, Slots>

  constructor(private readonly blockAt: (cell: Vec3) => number, saved?: ChestRecord[],
    private readonly generate?: () => ChestRecord[]) {
    if (saved || !generate) this.loaded = this.copy(saved)
  }

  private get contents() {
    return this.loaded ??= this.copy(this.generate?.())
  }

  private copy(records?: ChestRecord[]) {
    return new Map(records?.map(([key, slots]) => [key, chestInventory(slots).slots]))
  }

  hasItems(cell: Vec3) { return this.contents.has(cellIndex(...cell)) }

  read(cell: Vec3) { return chestInventory(this.contents.get(cellIndex(...cell))) }

  write(cell: Vec3, inventory: Inventory) {
    if (!isChest(this.blockAt(cell)) || !validSlots(inventory.slots, CHEST_SIZE)) return false
    const key = cellIndex(...cell)
    if (inventory.slots.some(Boolean)) this.contents.set(key, inventory.snapshot())
    else this.contents.delete(key)
    return true
  }

  relocate(from: Vec3, to: Vec3) {
    const source = cellIndex(...from)
    const slots = this.contents.get(source)
    if (!slots) return
    this.contents.delete(source)
    this.contents.set(cellIndex(...to), slots)
  }

  snapshot(): ChestRecord[] {
    return Array.from(this.contents, ([key, slots]) => [key, chestInventory(slots).slots])
  }
}

export function moveChestStack(chest: Inventory, pack: Inventory, from: number, to: number, creative: boolean) {
  if (![from, to].every(index => Number.isInteger(index) && index >= 0 && index < TRANSFER_SLOTS)) return false
  if (creative && (from < INVENTORY_SIZE || to < INVENTORY_SIZE)) return false
  const [source, sourceSlot] = transferSlot(chest, pack, from)
  const [target, targetSlot] = transferSlot(chest, pack, to)
  return source.move(sourceSlot, targetSlot, target)
}

/** Resolve a transfer index to its inventory and the slot inside it. */
function transferSlot(chest: Inventory, pack: Inventory, index: number): [Inventory, number] {
  return index < INVENTORY_SIZE ? [pack, index] : [chest, index - INVENTORY_SIZE]
}

export function fillChestSlot(chest: Inventory, slot: number, id: number | null) {
  if (!Number.isInteger(slot) || slot < 0 || slot >= CHEST_SIZE) return false
  if (id === null) {
    if (!chest.slots[slot]) return false
    chest.slots[slot] = null
    return true
  }
  if (!isCreativeItem(id) || id === Block.Water || (chest.slots[slot] && chest.slots[slot]?.id !== id)) return false
  const count = stackLimit(id)
  if (chest.slots[slot]?.count === count) return false
  chest.slots[slot] = { id, count }
  return true
}
