import type { OnlineClient } from '../multiplayer/client'
import type { SessionSave } from '../save/session-save'
import type { ChunkManager } from '../world/chunk-manager'
import type { InteractionSystem } from './interaction'
import type { InventoryCommands } from './inventory-commands'
import type { IslandClock } from './island-clock'
import type { LocalIslands } from './local-islands'
import type { Session } from './session'

interface LocalSource {
  kind: 'local'
  local: LocalIslands
  online?: never
}

interface OnlineSource {
  kind: 'online'
  online: OnlineClient
  clock: IslandClock
  legacyPending?: true
  islandRevision: number
  local?: never
}

interface IslandViewState {
  session: Session
  chunks: ChunkManager
  interaction: InteractionSystem
  inventory: InventoryCommands
}

export type LocalIsland = IslandViewState & LocalSource & { save: SessionSave }
export type OnlineIsland = IslandViewState & OnlineSource & { save?: never }
export type ActiveIsland = LocalIsland | OnlineIsland
export type IslandStart = (LocalSource & { revision: number }) | OnlineSource

export function islandMoment(active: ActiveIsland, now: number) {
  const { island, weather } = active.session
  return active.kind === 'online' ? active.clock.sample(now, weather) : island.moment
}
