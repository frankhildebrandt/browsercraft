import type { Vec3 } from '../grid'
import type { MetroNetwork, MetroStop } from './network'

export const METRO_ENTRANCE_SPACING = 64

const entranceDistance = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2])

/** Leave close surface entrances to the station complex with a pedestrian connection. */
export function clearsMetroEntrances(entrance: Readonly<Vec3>, stops: readonly MetroStop[], interchange?: MetroStop) {
  return stops.every(stop => stop === interchange || stop.sharedEntrance === 'underground' ||
    (interchange?.interchange !== undefined && stop.interchange === interchange.interchange) ||
    entranceDistance(entrance, stop.entrance) >= METRO_ENTRANCE_SPACING)
}

/** Keep the signed dock or trail entrance when two platforms can use one street entrance. */
export function consolidateMetroEntrances(network: MetroNetwork) {
  const priority = (stop: MetroStop) => stop.sharedEntrance === 'underground' ? -1 :
    Number(!!stop.dockAccess) * 4 + Number(stop.hub) * 2 + Number(!!stop.trail)
  const owners: MetroStop[] = []
  const entrances = network.stops.filter(stop => stop.transfer && typeof stop.sharedEntrance !== 'number')
  for (const stop of entrances.sort((a, b) => priority(b) - priority(a))) {
    const owner = owners.find(other => other.interchange === stop.interchange &&
      (stop.sharedEntrance === 'underground' || entranceDistance(stop.entrance, other.entrance) < METRO_ENTRANCE_SPACING))
    if (!owner) {
      owners.push(stop)
      continue
    }
    stop.sharedEntrance = owner.id
    stop.entrance = [...owner.entrance]
    delete stop.trail
    delete stop.trailApproach
  }
  return network
}
