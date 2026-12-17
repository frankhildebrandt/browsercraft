import { MIN_Y } from '../grid'
import type { Terrain } from '../terrain'
import { CROSSING_SEPARATION } from './grades'
import { stationFootprint, type MetroLine, type MetroStop, WIDE_METRO_PLATFORM_END } from './network'
import { metroStairs, metroTransferLevel } from './stairs'
import { trackCrossings } from './track-crossings'
import { METRO_WATER_TUNNEL_COVER, wetTunnelCeiling } from './water-clearance'

/** Leave space under the seabed for the new line to pass below the complete station. */
export function clearsBedrock(terrain: Terrain, line: MetroLine, earlier: readonly MetroLine[]) {
  const radius = WIDE_METRO_PLATFORM_END + 1
  const minimum = MIN_Y + 2 + line.id * CROSSING_SEPARATION
  return earlier.every(other => trackCrossings(other, line).every(([x, z]) =>
    wetTunnelCeiling(terrain, [x - radius, z - radius, x + radius, z + radius]) >= minimum))
}

/** Keep both ends of a platform stair and its landing at the same relative height. */
function lowerTransfer(stop: MetroStop, drop: number, moved: Set<MetroStop>) {
  stop.rail[1] -= drop
  stop.oppositeRail![1] -= drop
  stop.platform[1] -= drop
  stop.transferLevel = metroTransferLevel(stop) - drop
  moved.add(stop)
}

/** Move both landings together, or add complete switchbacks below an already graded upper line. */
export function lowerStairPlatform(stop: MetroStop, peer: MetroStop, limit: number, moved: Set<MetroStop>) {
  const drop = stop.rail[1] - limit
  if (stop.line < peer.line) {
    const shift = Math.min(drop, peer.rail[1] - MIN_Y - 2)
    lowerTransfer(stop, shift, moved)
    lowerTransfer(peer, shift, moved)
    return
  }
  const room = Math.floor((stop.rail[1] - MIN_Y - 2) / CROSSING_SEPARATION)
  const switchbacks = Math.min(room, Math.ceil(drop / CROSSING_SEPARATION))
  lowerTransfer(stop, switchbacks * CROSSING_SEPARATION, moved)
}

/** Lower all tracks and their connecting passage together, preserving the rise of each flight. */
export function lowerSubmergedTransfers(terrain: Terrain, stops: readonly MetroStop[]) {
  const lowered = new Set<MetroStop>()
  const transfers = stops.filter(stop => stop.interchange !== undefined)
  for (const id of new Set(transfers.map(stop => stop.interchange))) {
    const group = transfers.filter(stop => stop.interchange === id)
    const cover = (stop: MetroStop) => wetTunnelCeiling(terrain, stationFootprint(stop, -18, 18, -5, 21))
    let drop = Math.max(...group.map(stop => stop.rail[1] - cover(stop)))
    if (group[0].platformStair === undefined) {
      const halls = group.map(stop => {
        const [left, top, right, bottom] = stationFootprint(stop, -7, 22, 3, 13)
        const port = stop.straightStairs && metroStairs(stop).port
        if (!port) return [left, top, right, bottom]
        return [Math.min(left, port[0] - 2), Math.min(top, port[1] - 2),
          Math.max(right, port[0] + 2), Math.max(bottom, port[1] + 2)]
      })
      const bed = wetTunnelCeiling(terrain, [
        Math.min(...halls.map(area => area[0])), Math.min(...halls.map(area => area[1])),
        Math.max(...halls.map(area => area[2])), Math.max(...halls.map(area => area[3])),
      ]) + METRO_WATER_TUNNEL_COVER
      drop = Math.max(drop, metroTransferLevel(group[0]) + 4 - bed)
    }
    drop = Math.min(drop, ...group.map(stop => stop.rail[1] - MIN_Y - 2))
    if (drop <= 0) continue
    for (const stop of group) lowerTransfer(stop, drop, lowered)
  }
  return lowered
}
