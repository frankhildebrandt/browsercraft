import type { CrewRole } from '../../../../../game/npcs/crew-roles'
import type { IslandPrefab } from '../../island-prefab'
import { gangways } from './berth'
import { BOW, Deck, Station } from './frame'
import { engineTelegraphAt, harbourFurnaceStation, stopValveAt, throttleAt, wheelAt } from './machinery-plan'
import { strongroomAt } from './public-rooms'

/** Where one of the company stands and the deck point it looks at: athwartships X, feet level and station. */
interface CrewPost {
  readonly role: CrewRole
  readonly at: readonly [x: number, y: number, station: number]
  readonly toward: readonly [x: number, station: number]
}

const BRIDGE = Station.boatDeckFront - 1
const [[forwardGangway, forwardDeck], [afterGangway, afterDeck]] = gangways

/**
 * The ship's company at the places it explains: captain and first officer on the bridge and at the wheel, the chief
 * engineer on the manoeuvring platform, a stoker before the harbour boilers, the purser behind the counter beside the
 * strongroom and a steward inside either shell door.
 */
export const crewPosts: readonly CrewPost[] = [
  { role: 'captain', at: [5, Deck.boat + 1, BRIDGE], toward: [5, BRIDGE - 12] },
  { role: 'officer', at: [wheelAt[0] - 2, wheelAt[1], wheelAt[2]], toward: [wheelAt[0], wheelAt[2]] },
  { role: 'engineer', at: [throttleAt[0] + 3, throttleAt[1], throttleAt[2] + 1], toward: [engineTelegraphAt[0], engineTelegraphAt[2]] },
  { role: 'stoker', at: [stopValveAt[0] + 2, stopValveAt[1], harbourFurnaceStation - 2], toward: [stopValveAt[0] + 2, harbourFurnaceStation] },
  { role: 'purser', at: [strongroomAt[0] + 2, strongroomAt[1], strongroomAt[2] + 3], toward: [strongroomAt[0] - 3, strongroomAt[2] + 3] },
  { role: 'steward', at: [-12, forwardDeck + 1, forwardGangway - 1], toward: [-15, forwardGangway] },
  { role: 'steward', at: [-9, afterDeck + 1, afterGangway - 1], toward: [-15, afterGangway] },
]

/** Muster the company at their posts. */
export function musterCrew(p: IslandPrefab) {
  for (const { role, at: [x, y, s], toward: [tx, ts] } of crewPosts) p.stationResident(role, x, y, BOW + s, [tx, BOW + ts])
}
