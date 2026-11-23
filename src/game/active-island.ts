import type { OnlineClient } from '../multiplayer/client'
import type { SessionSave } from '../save/session-save'
import type { ChunkManager } from '../world/chunk-manager'
import type { InteractionSystem } from './interaction'
import type { InventoryCommands } from './inventory-commands'
import type { LocalIslands } from './local-islands'
import type { Session } from './session'

export interface IslandOptions {
  online?: OnlineClient
  local?: LocalIslands
  legacyPending?: true
  islandRevision?: number
}

export interface ActiveIsland extends IslandOptions {
  session: Session
  chunks: ChunkManager
  interaction: InteractionSystem
  inventory: InventoryCommands
  save?: SessionSave
}
