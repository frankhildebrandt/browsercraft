import { hashAt } from '../noise'
import { WATERLINE } from '../ocean'
import type { Terrain } from '../terrain'
import { DISTRICT, districtsFromCenter, dryAbove, type CaveHub } from './cave-hub'
import type { MouthGround } from './cave-mouth'
import { OpenRift } from './open-rift'

const LAND_CHANCE = .75
const SEA_CHANCE = .7
const MOST_RIFTS = 24
const MARGIN = 12
const TRIES = 12

type FindHub = (tx: number, tz: number) => CaveHub | undefined

/** Open some districts to the sky or the sea floor, starting around the middle of the island. */
export function* planRifts(terrain: Terrain, seed: number, hubAt: FindHub, ground: MouthGround): Generator<OpenRift, void> {
  let found = 0
  for (const [tx, tz] of districtsFromCenter(terrain)) {
    const rift = surveyDistrict(terrain, seed, tx, tz, hubAt(tx, tz), ground)
    if (!rift) continue
    yield rift
    if (++found === MOST_RIFTS) return
  }
}

/** Try a few courses through the same district. A crack never leaves it, so it cannot tap a neighbour's lake. */
function surveyDistrict(terrain: Terrain, seed: number, tx: number, tz: number, hub: CaveHub | undefined, ground: MouthGround) {
  const roll = (tag: number) => hashAt(tx, tag, tz, seed)
  const drowned = Boolean(hub?.drowned)
  if (roll(8700) > (drowned ? SEA_CHANCE : LAND_CHANCE)) return
  const reach = DISTRICT / 2 - MARGIN
  const local: MouthGround = { ...ground, blocked: (x, z) =>
    Math.abs(x - tx * DISTRICT) > reach || Math.abs(z - tz * DISTRICT) > reach || ground.blocked(x, z) ||
    (drowned && terrain.iceSurface(x, z, terrain.surface(x, z)) !== undefined) }
  for (let i = 0; i < TRIES; i++) {
    const at = (tag: number) => hashAt(tx, tag + i * 10, tz, seed)
    const rift = OpenRift.survey({
      name: drowned ? 'Blaues Loch' : 'Klaffende Spalte', drowned,
      center: [tx * DISTRICT + Math.round((at(8701) - .5) * 90), tz * DISTRICT + Math.round((at(8702) - .5) * 90)],
      heading: at(8703) * Math.PI * 2, length: 38 + Math.floor(at(8704) * 34),
      width: 2.2 + at(8705) * (drowned ? 3.4 : 2.4), depth: 20 + Math.floor(at(8706) * 18),
      lowest: drowned ? hub!.floor + 2 : Math.max(WATERLINE - 24, hub ? dryAbove(hub) + 2 : -Infinity),
    }, seed, local)
    if (rift) return rift
  }
}
