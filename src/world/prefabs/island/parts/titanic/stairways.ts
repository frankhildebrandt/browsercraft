import { Block as B } from '../../../../block-ids'
import { plaqueId } from '../../../../../blocks/families/brass-plaque'
import { AIR, Toward, type ShipCanvas } from './canvas'
import { Deck, Station } from './frame'
import { stairTower } from './fittings'
import { clearRoom, type Tween } from './joinery'
import { Tweens } from './tweens'

const { tankTop, orlop, G, F, E, D, C, B: bridgeDeck, A, boat } = Deck

/** Stations where each stair tower starts to climb. */
export const Stairs = { grand: 97, aft: 154, second: 197, firemen: 44, steerage: 221 } as const

/** An open hall round a staircase with a parquet floor, a guard on the open sides of the well and lamps. */
function hall(c: ShipCanvas, tween: Tween, start: number, half: number, floor: number = B.OakParquet) {
  clearRoom(c, tween, -half, start - 4, half, start + 8, floor)
  for (const s of [start - 3, start + 5]) c.pair(half - 1, tween.top, s, B.ElectricLamp)
}

/** The forward grand staircase from the boat deck to E deck under its glass dome, with the carved clock. */
function grandStaircase(c: ShipCanvas) {
  const s = Stairs.grand
  for (const tween of [Tweens.E, Tweens.D, Tweens.C, Tweens.B, Tweens.A, Tweens.boat]) hall(c, tween, s, 6)
  stairTower(c, -2, 2, s, [E, D, C, bridgeDeck, A, boat])
  for (const tween of [Tweens.E, Tweens.D, Tweens.C, Tweens.B, Tweens.A]) {
    for (const x of [-3, 3]) c.set(x, tween.level + 1, s, B.OakFence)
    c.fill(-2, tween.level, s - 3, 2, tween.level, s - 1, B.RedCarpet)
    for (const x of [-5, 5]) c.set(x, tween.level + 1, s + 7, B.ClayPlanter)
  }
  c.fill(-3, Deck.roof, s - 2, 3, Deck.roof, s + 5, c.across(B.RoofSkylight))
  c.set(0, Tweens.boat.top, s + 8, B.StaircaseClock)
  c.set(2, A + 1, s - 3, plaqueId('Wegweiser · Große Treppe'))
}

/** The after first-class staircase between A and C deck. */
function aftStaircase(c: ShipCanvas) {
  const s = Stairs.aft
  for (const tween of [Tweens.C, Tweens.B, Tweens.A]) hall(c, tween, s, 6)
  stairTower(c, -2, 2, s, [C, bridgeDeck, A])
  c.fill(-2, boat, s, 2, boat, s + 3, c.across(B.RoofSkylight))
}

/** The second-class stairs through seven decks, as panelled in oak as the first class had them. */
function secondClassStairs(c: ShipCanvas) {
  const s = Stairs.second
  for (const tween of [Tweens.F, Tweens.E, Tweens.D, Tweens.C, Tweens.B, Tweens.A, Tweens.boat]) hall(c, tween, s, 5, B.Linoleum)
  stairTower(c, -1, 1, s, [F, E, D, C, bridgeDeck, A, boat])
}

/** Steel stairs for the firemen forward and the steerage aft, each ending on a well deck. */
function workingStairs(c: ShipCanvas) {
  for (const tween of [Tweens.tankTop, Tweens.orlop, Tweens.G, Tweens.F, Tweens.E, Tweens.D]) clearRoom(c, tween, 8, 42, 12, 56)
  stairTower(c, 10, 11, Stairs.firemen, [tankTop, orlop, G, F, E, D, C], B.BasaltStairs, Toward.aft, B.WhiteStrake)
  for (const tween of [Tweens.G, Tweens.F, Tweens.E, Tweens.D]) clearRoom(c, tween, -12, 216, -8, 228)
  stairTower(c, -11, -10, Stairs.steerage, [G, F, E, D, C], B.BasaltStairs, Toward.aft, B.WhiteStrake)
}

/** Ladders of the well decks up to the forecastle and the poop, and the doors into the deckhouses there. */
function wellDeckSteps(c: ShipCanvas) {
  const { forecastleEnd, poopStart, bridgeFront, bridgeDeckEnd } = Station
  const rise = bridgeDeck - C
  for (const x of [-10, -9, 9, 10]) {
    for (let i = 0; i < rise; i++) {
      for (const [s, toward] of [[forecastleEnd + rise - 1 - i, Toward.forward], [poopStart - rise + i, Toward.aft]] as const) {
        if (i) c.fill(x, C + 1, s, x, C + i, s, B.WhiteStrake)
        c.set(x, C + 1 + i, s, c.facing(B.OakStairs, toward))
      }
    }
    for (const s of [forecastleEnd - 1, poopStart]) {
      c.plate(x, bridgeDeck, s, c.across(B.PineDeck, 1))
      c.plate(x, bridgeDeck + 1, s, AIR)
    }
  }
  for (const x of [-6, -5, 5, 6]) for (const s of [bridgeFront, bridgeDeckEnd - 1]) for (const y of [C + 1, C + 2]) c.plate(x, y, s, AIR)
  for (const x of [-3, 3]) for (const s of [forecastleEnd - 1, poopStart]) for (const y of [C + 1, C + 2]) c.plate(x, y, s, AIR)
}

/** Cut every stairway after the rooms are in place, so the wells stay open. */
export function buildStairways(c: ShipCanvas) {
  grandStaircase(c)
  aftStaircase(c)
  secondClassStairs(c)
  workingStairs(c)
  wellDeckSteps(c)
}
