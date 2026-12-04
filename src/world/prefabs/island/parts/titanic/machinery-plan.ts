import type { Vec3 } from '../../../../grid'
import { BOW, Deck } from './frame'

/** A point in the ship: athwartships X, level Y and the station aft of the stem. */
type ShipPoint = readonly [x: number, y: number, station: number]

const local = ([x, y, s]: ShipPoint): Vec3 => [x, y, BOW + s]
const between = (from: ShipPoint, to: ShipPoint): Vec3 => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]

/** Centrelines of the five boilers standing abreast in every boiler room. */
export const boilerCentres = [-10, -5, 0, 5, 10] as const
export const furnaceLevel = Deck.tankTop + 2

/** Boiler room No. 1 keeps one boiler under steam in port. Its furnaces face the forward stokehold. */
export const harbourFurnaceStation = 151
export const stopValveAt: ShipPoint = [0, Deck.tankTop + 1, 147]
export const harbourPlaqueAt: ShipPoint = [-1, Deck.tankTop + 1, 147]

/** Funnels rake one block aft for every six of height. */
export const FUNNEL_TOP = Deck.roof + 21
export const funnelRake = (y: number) => Math.floor(Math.max(0, y - Deck.boat) / 6)
/** The third funnel carries the smoke of boiler rooms 1 and 2. */
export const harbourCrownAt: ShipPoint = [0, FUNNEL_TOP - 1, 145 + funnelRake(FUNNEL_TOP - 1)]

/** Starting platform at the forward end of the reciprocating engine room. */
export const throttleAt: ShipPoint = [0, Deck.tankTop + 1, 162]
export const engineTelegraphAt: ShipPoint = [1, Deck.tankTop + 1, 162]
export const engineCentres = [-6, 6] as const
export const crankStations = [165, 169, 173, 177] as const
export const crankLevel = Deck.tankTop + 2

/** Wheelhouse fittings, the helmsman's place behind the wheel and the whistle on the forward side of the first funnel. */
export const wheelAt: ShipPoint = [0, Deck.boat + 1, 62]
export const helmAt: ShipPoint = [0, Deck.boat + 1, 63]
export const whistlePullAt: ShipPoint = [2, Deck.boat + 1, 63]
const WHISTLE_LEVEL = Deck.roof + 11
export const whistleAt: ShipPoint = [0, WHISTLE_LEVEL, 71 + funnelRake(WHISTLE_LEVEL)]

export const furnaceLinks = (boiler: number): Vec3[] => [-1, 0, 1].map(dx =>
  between(stopValveAt, [boilerCentres[boiler] + dx, furnaceLevel, harbourFurnaceStation]))
export const crownLink = between(stopValveAt, harbourCrownAt)
export const valveLink = between(throttleAt, stopValveAt)
export const telegraphLink = between(throttleAt, engineTelegraphAt)
export const crankLinks: Vec3[] = engineCentres.flatMap(x => crankStations.map(s => between(throttleAt, [x, crankLevel, s])))
export const whistleLink = between(whistlePullAt, whistleAt)

export const shipPoint = local
