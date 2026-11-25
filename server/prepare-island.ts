import { setImmediate } from 'node:timers/promises'
import type { Terrain } from '../src/world/terrain'

/** Yield to HTTP and the game loop between batches of deterministic route planning. */
export async function prepareIsland(terrain: Terrain) {
  let deadline = performance.now() + 16
  for (const _ of terrain.trailPlanningSteps()) {
    if (performance.now() < deadline) continue
    await setImmediate()
    deadline = performance.now() + 16
  }
  void terrain.metro
}
