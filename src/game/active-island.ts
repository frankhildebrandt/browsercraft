import type { TransitRide } from '../world/cableway/service'
import type { MetroNetwork } from '../world/metro/network'
import type { MetroFrame } from '../world/metro/timetable'
import type { OnlineClient } from '../multiplayer/client'
import type { ChunkManager } from '../world/chunk-manager'
import type { InteractionSystem } from './interaction'
import type { InventoryCommands } from './inventory-commands'
import type { IslandClock } from './island-clock'
import type { Session } from './session'

export interface IslandStart {
  online: OnlineClient
  clock: IslandClock
  legacyPending?: true
  islandRevision: number
  metro?: MetroNetwork
}

export interface ActiveIsland extends IslandStart {
  ride?: TransitRide
  wagonView?: Pick<MetroFrame, 'yaw' | 'pitch'>
  session: Session
  chunks: ChunkManager
  interaction: InteractionSystem
  inventory: InventoryCommands
}

export function islandMoment(active: ActiveIsland, now: number) {
  return active.clock.sample(now, active.session.weather)
}
