import type { TransitRide } from '../world/cableway/service'
import type { MetroNetwork } from '../world/metro/network'
import type { MetroFrame } from '../world/metro/timetable'
import type { OnlineClient } from '../multiplayer/client'
import type { ChunkManager } from '../world/chunk-manager'
import type { Vec3 } from '../world/grid'
import type { InteractionSystem } from './interaction'
import type { InventoryCommands } from './inventory-commands'
import type { IslandClock } from './island-clock'
import type { Rest } from './rest'
import type { Session } from './session'

export interface IslandStart {
  online: OnlineClient
  clock: IslandClock
  legacyPending?: true
  islandRevision: number
  metro?: MetroNetwork
}

/** The seat or bed the player rests on and the place they stood before, to which they get up again. */
export type Resting = Rest & { cell: Vec3; spot: Vec3; leave: Vec3 }

export interface ActiveIsland extends IslandStart {
  ride?: TransitRide
  rest?: Resting
  wagonView?: Pick<MetroFrame, 'yaw' | 'pitch'>
  session: Session
  chunks: ChunkManager
  interaction: InteractionSystem
  inventory: InventoryCommands
}

export function islandMoment(active: ActiveIsland, now: number) {
  return active.clock.sample(now, active.session.weather)
}
