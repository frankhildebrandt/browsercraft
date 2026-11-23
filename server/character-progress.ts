import { Inventory } from '../src/game/inventory'
import type { CharacterProgress, PlayerProgress, StoredPlayer } from '../src/multiplayer/protocol'

export function isCharacter(player: StoredPlayer): player is CharacterProgress {
  return player.revision !== undefined
}

/** Preserve the active backpack layout while claiming a legacy island inventory. */
export function inheritInventory(current: CharacterProgress | undefined, legacy: PlayerProgress): CharacterProgress | undefined {
  if (!current) return { ...legacy, revision: 1 }
  const inventory = new Inventory(current.inventory)
  for (const stack of legacy.inventory) {
    if (stack && !inventory.add(stack.id, stack.count)) return
  }
  return { ...current, revision: current.revision + 1, inventory: inventory.snapshot() }
}
