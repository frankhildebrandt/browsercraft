import { Block as B, Item } from '../../../../block-ids'
import { safeCluePlaque } from '../../../../../blocks/families/brass-plaque'
import type { SafeCode } from '../../../../../blocks/families/purser-safe'
import type { IslandPrefab } from '../../island-prefab'
import { prefabChoice, prefabRoll, type PrefabOrigin } from '../../prefab-dice'
import { fitAccommodation } from './accommodation'
import { buildBerth, gangways, lighterBerths, riggGangways } from './berth'
import { fitBoatDeck } from './boat-deck'
import { fitBoilerRooms } from './boiler-rooms'
import { AIR, ShipCanvas } from './canvas'
import { musterCrew } from './crew'
import { fenceWeatherDecks, layDecks, raiseBulkheads } from './decks'
import { fitEngineRooms } from './engine-rooms'
import { BOW, Deck, HALF_BEAM } from './frame'
import { raiseFunnels, stepMasts } from './funnels'
import { cutSidelights, hangSternGear, plateHull } from './hull'
import { clearRoom, door, type Roll } from './joinery'
import { fitLowerDecks } from './lower-decks'
import { fitPublicRooms, strongroomAt } from './public-rooms'
import { buildStairways } from './stairways'
import { raiseSuperstructure } from './superstructure'
import { Tweens } from './tweens'

/** Stations of the quay cranes, plumbing the hatches of the well decks clear of their ladders. */
const FORWARD_CRANE = 47
const AFTER_CRANE = 225

const SCENE = 'Hafenszene'
const scenes = ['Kohlenübernahme', 'Einschiffung', 'Dampf auf'] as const
const pavings = { Gartenpflaster: B.GardenPaving, Granitquader: B.GraniteAshlar, Beton: B.Concrete } as const
const shedWalls = { Ziegel: B.Brick, 'Roter Ziegelverband': B.FlemishBrick, Bernsteinklinker: B.HoneyClinker } as const

/** Let the seed pick one named material, so the prefab records the name and not a block number. */
function material<const Name extends string>(p: IslandPrefab, feature: string, choices: Readonly<Record<Name, number>>) {
  const [first, ...others] = Object.keys(choices) as Name[]
  return choices[p.appearance(feature, [first, ...others])]
}

/** Everything the world seed decides about the ship herself, drawn once so puzzle and scenery agree. */
function rollState(origin: PrefabOrigin) {
  const pick = (tag: number, count: number) => Math.floor(prefabRoll(origin, tag) * count)
  const code: SafeCode = [pick(41, 4), pick(42, 4), pick(43, 4)]
  const dials: SafeCode = [(code[0] + 1 + pick(44, 3)) % 4, (code[1] + 1 + pick(45, 3)) % 4, (code[2] + 1 + pick(46, 3)) % 4]
  return {
    code, dials, scene: prefabChoice(origin, SCENE, scenes),
    harbourBoiler: pick(47, 5), order: pick(48, 4), drill: prefabRoll(origin, 49) < .7 ? pick(50, 16) : -1,
  }
}

/** Stations of the coal lighters alongside in the harbour scene of `state`. */
const lighters = ({ scene }: ReturnType<typeof rollState>) => scene === 'Kohlenübernahme' ? lighterBerths : []

/** Stations of the coal lighters that lie alongside the ship of the berth at `origin`. */
export const lightersAlongside = (origin: PrefabOrigin) => lighters(rollState(origin))

/** Shell doors on the port side and the lobby behind the after one. */
function openShellDoors(c: ShipCanvas) {
  for (const [s, level] of gangways) for (const ds of [0, 1]) for (const dy of [1, 2]) c.plate(-HALF_BEAM, level + dy, s + ds, AIR)
  clearRoom(c, Tweens.E, -13, 205, -8, 207)
  door(c, Tweens.E, -7, 206)
}

const treasure = [
  { id: Item.GoldIngot, count: 6 }, { id: Item.Sapphire, count: 2 }, { id: Item.Diamond, count: 1 }, { id: Item.SilverIngot, count: 8 },
] as const

/**
 * Draw the liner at her berth around the prefab anchor, which lies on the waterline amidships.
 * The bow points to local -Z and the quay runs along the port side.
 */
export function buildLiner(p: IslandPrefab) {
  const state = rollState(p)
  p.describe(SCENE, state.scene)
  const steaming = state.scene === 'Dampf auf'
  buildBerth(p, {
    paving: material(p, 'Kaipflaster', pavings), shedWall: material(p, 'Schuppenmauerwerk', shedWalls), train: state.scene === 'Einschiffung',
    lighters: lighters(state), cranes: steaming ? [FORWARD_CRANE] : [FORWARD_CRANE, AFTER_CRANE],
  })
  const c = new ShipCanvas(p.rotation)
  drawShip(c, state, (tag, x, s) => prefabRoll(p, tag, x, s))
  c.emit(p)
  const [x, y, s] = strongroomAt
  p.treasure(x, y, BOW + s, treasure)
  riggGangways(p)
  musterCrew(p)
}

/** The ship of the berth at `origin` on her own, drawn in her own frame with the bow to -Z, for a model that puts to sea. */
export function linerAfloat(origin: PrefabOrigin) {
  const c = new ShipCanvas(0)
  drawShip(c, rollState(origin), (tag, x, s) => prefabRoll(origin, tag, x, s))
  return c
}

/** Draw hull, decks, rooms, machinery and rigging of the ship that `state` describes. */
function drawShip(c: ShipCanvas, state: ReturnType<typeof rollState>, roll: Roll) {
  const steaming = state.scene === 'Dampf auf'
  plateHull(c)
  layDecks(c)
  raiseBulkheads(c)
  fenceWeatherDecks(c)
  raiseSuperstructure(c)
  fitAccommodation(c, roll)
  fitPublicRooms(c, state, roll)
  fitLowerDecks(c, roll)
  fitBoilerRooms(c, { harbourBoiler: state.harbourBoiler, steam: steaming ? .55 : 0, coal: state.scene === 'Kohlenübernahme' ? 2 : 4, roll })
  fitEngineRooms(c, { order: state.order, roll })
  raiseFunnels(c, [steaming, steaming, false, false])
  stepMasts(c, safeCluePlaque(0, state.code[0]))
  buildStairways(c)
  fitBoatDeck(c, { order: state.order, drill: state.drill, marconiClue: safeCluePlaque(1, state.code[1]) }, roll)
  c.set(0, Deck.B + 1, 262, safeCluePlaque(2, state.code[2]))
  cutSidelights(c)
  hangSternGear(c)
  openShellDoors(c)
}
