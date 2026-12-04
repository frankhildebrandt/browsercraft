import { Block as B } from '../../../../block-ids'
import { plaqueId, type PlaqueText } from '../../../../../blocks/families/brass-plaque'
import { safeDialId, safeDoorId, type SafeCode } from '../../../../../blocks/families/purser-safe'
import { AIR, Toward, type ShipCanvas } from './canvas'
import { Deck } from './frame'
import { cabinRow, clearRoom, door, enclose, layRug, partition, type Roll, type Tween } from './joinery'
import { HOUSE } from './superstructure'
import { Tweens } from './tweens'

const SIDE = 13
const INNER = HOUSE - 1
/** The lounge rises through the boat deck into its own low house. */
const LOUNGE_ROOF = Deck.roof - 1

/** A full-width saloon between two panelled bulkheads with a door on each corridor line. */
function saloon(c: ShipCanvas, tween: Tween, from: number, to: number, floor: number, wall: number, half = SIDE) {
  clearRoom(c, tween, -half, from, half, to, floor)
  for (const s of [from, to]) {
    partition(c, tween, -half, s, half, s, wall)
    for (const x of [-6, -5, 5, 6]) door(c, tween, x, s)
  }
  for (let s = from + 3; s < to; s += 6) for (const x of [-half + 3, half - 3]) c.set(x, tween.top, s, B.ElectricLamp)
}

/** A saloon with a rug from wall to wall on its parquet. */
function carpetedSaloon(c: ShipCanvas, tween: Tween, from: number, to: number, rug: number, wall: number, half = SIDE) {
  saloon(c, tween, from, to, B.OakParquet, wall, half)
  layRug(c, tween, -half, from + 1, half, to - 1, rug)
}

function sign(c: ShipCanvas, tween: Tween, x: number, s: number, text: PlaqueText) {
  c.set(x, tween.level + 1, s, plaqueId(text))
}

/** Tables in fore-and-aft rows with a seat on either side of each. */
function tables(c: ShipCanvas, { level }: Tween, rows: readonly number[], from: number, to: number, pitch: number, seat: number) {
  for (const x of rows) for (let s = from; s <= to; s += pitch) {
    c.set(x, level + 1, s, B.DiningTable)
    for (const side of [-1, 1]) c.set(x + side, level + 1, s, seat)
  }
}

/** Wicker chairs in pairs round small tables, as in the reception and the cafés. */
function wickerGroups(c: ShipCanvas, { level }: Tween, rows: readonly number[], from: number, to: number) {
  for (const x of rows) for (let s = from; s <= to; s += 4) {
    c.set(x, level + 1, s, B.DiningTable)
    c.set(x, level + 1, s - 1, c.facing(B.WickerChair, Toward.forward))
    c.set(x, level + 1, s + 1, c.facing(B.WickerChair, Toward.aft))
  }
}

function saloonDeck(c: ShipCanvas) {
  const { D } = Tweens
  carpetedSaloon(c, D, 87, 106, B.RedCarpet, B.WoodPaneling)
  wickerGroups(c, D, [-11, -8, 8, 11], 90, 104)
  for (const x of [-12, 12]) for (const s of [88, 105]) c.set(x, D.level + 1, s, B.ClayPlanter)
  sign(c, D, 4, 88, 'Wegweiser · Empfangssalon')
  saloon(c, D, 106, 148, B.Linoleum, B.PlasterMolding)
  tables(c, D, [-11, -8, -5, 5, 8, 11], 109, 145, 3, B.UpholsteredBench)
  sign(c, D, 4, 107, 'Wegweiser · Speisesaal Erster Klasse')
  saloon(c, D, 148, 177, B.TravertineTile, B.WhiteStrake)
  c.fill(-2, D.level + 1, 156, 2, D.level + 1, 160, B.Furnace)
  c.fill(-2, D.level + 2, 156, 2, D.level + 2, 160, B.BeatenCopper)
  for (const x of [-10, 10]) c.fill(x, D.level + 1, 152, x, D.level + 1, 172, B.DiningTable)
  for (const s of [151, 163, 174]) for (const x of [-12, 12]) c.fill(x, D.level + 1, s, x, D.level + 2, s, B.FreightCrate)
  for (const s of [154, 166]) c.pair(12, D.level + 1, s, B.MilkChurn)
  sign(c, D, 4, 149, 'Wegweiser · Hauptküche')
  saloon(c, D, 185, 207, B.Linoleum, B.OchrePanel)
  tables(c, D, [-11, -8, 8, 11], 188, 205, 2, B.WoodenSeat)
  sign(c, D, 4, 186, 'Wegweiser · Speisesaal Zweiter Klasse')
}

export interface PurserState {
  readonly code: SafeCode
  /** Symbols the three dials show when the island is new. */
  readonly dials: SafeCode
}

/** The chest behind the safe door, as a ship point. */
export const strongroomAt = [10, Deck.C + 1, 95] as const

/** The purser's office beside the grand staircase on C deck, with the strongroom behind its counter. */
function purserOffice(c: ShipCanvas, state: PurserState) {
  const { C } = Tweens
  clearRoom(c, C, 8, 92, SIDE, 105)
  enclose(c, C, 7, 91, SIDE + 1, 106, B.WoodPaneling)
  door(c, C, 7, 102)
  c.fill(7, C.level + 2, 98, 7, C.level + 2, 100, AIR)
  c.fill(8, C.level + 1, 96, SIDE, C.top, 96, B.TinPlate)
  c.set(10, C.level + 1, 96, safeDoorId(state.code, c.bearing))
  state.dials.forEach((symbol, wheel) => c.set(9 + wheel, C.level + 2, 96, safeDialId(symbol)))
  c.fill(12, C.level + 1, 92, 12, C.level + 2, 94, B.FreightCrate)
  c.set(11, C.top, 100, B.ElectricLamp)
  c.fill(9, C.level + 1, 103, 11, C.level + 1, 103, B.DiningTable)
  c.set(12, C.level + 1, 99, B.Bookcase)
  sign(c, C, 6, 101, 'Wegweiser · Büro des Zahlmeisters')
}

function shelterDeck(c: ShipCanvas, purser: PurserState) {
  const { C } = Tweens
  purserOffice(c, purser)
  carpetedSaloon(c, C, 163, 189, B.MossCarpet, B.WoodPaneling)
  for (const x of [-SIDE, SIDE]) for (let s = 165; s <= 187; s += 3) c.fill(x, C.level + 1, s, x, C.level + 2, s, B.Bookcase)
  wickerGroups(c, C, [-9, 9], 167, 185)
  sign(c, C, 4, 164, 'Wegweiser · Bibliothek Zweiter Klasse')
  clearRoom(c, C, -11, 8, 11, 37)
  tables(c, C, [-4, 4], 16, 34, 2, B.WoodenSeat)
  sign(c, C, 2, 36, 'Wegweiser · Mannschaftslogis')
  clearRoom(c, C, -11, 238, 11, 262)
  partition(c, C, 0, 238, 0, 258, B.WhiteStrake)
  for (const x of [-9, -5, 5, 9]) c.fill(x, C.level + 1, 240, x, C.level + 1, 254, B.WoodenSeat)
  c.pair(3, C.top, 246, B.ElectricLamp)
  sign(c, C, -2, 238, 'Wegweiser · Aufenthaltsraum Dritter Klasse')
}

function bridgeDeck(c: ShipCanvas) {
  const { B: tween } = Tweens
  saloon(c, tween, 162, 192, B.OakParquet, B.WoodPaneling)
  layRug(c, tween, -SIDE, 163, 6, 191, B.RedCarpet)
  wickerGroups(c, tween, [-11, -8, -2, 2], 165, 189)
  partition(c, tween, 7, 163, 7, 191, B.MossTrellis)
  for (const s of [168, 178, 188]) door(c, tween, 7, s)
  c.fill(8, tween.level, 163, SIDE, tween.level, 191, B.TravertineTile)
  wickerGroups(c, tween, [11], 165, 189)
  sign(c, tween, 4, 163, 'Wegweiser · À-la-carte-Restaurant')
  sign(c, tween, 9, 163, 'Wegweiser · Café Parisien')
  saloon(c, tween, 206, 218, B.Linoleum, B.OchrePanel)
  for (const x of [-11, 11]) c.fill(x, tween.level + 1, 208, x, tween.level + 1, 216, B.UpholsteredBench)
  tables(c, tween, [-4, 4], 209, 215, 3, B.WoodenSeat)
}

/** A hearth of marble with a coal fire, on the given wall of a saloon. */
function hearth(c: ShipCanvas, { level }: Tween, s: number) {
  c.fill(-1, level + 1, s, 1, level + 2, s, B.MarbleFrieze)
  c.set(0, level + 1, s, B.Furnace)
}

function promenadeDeck(c: ShipCanvas, roll: Roll) {
  const { A } = Tweens
  for (const side of [-1, 1]) cabinRow(c, { tween: A, side, wall: 4, outer: INNER, from: 62, to: 92, klass: 1, roll })
  carpetedSaloon(c, A, 106, 117, B.BlueCarpet, B.PlasterMolding, INNER)
  for (const x of [-7, 7]) for (const s of [109, 113]) {
    c.set(x, A.level + 1, s, B.DiningTable)
    c.set(x, A.level + 1, s + 1, c.facing(B.WickerChair, Toward.aft))
  }
  c.fill(-INNER, A.level + 1, 115, -INNER, A.top, 116, B.Bookcase)
  sign(c, A, 4, 107, 'Wegweiser · Lese- und Schreibzimmer')
  carpetedSaloon(c, A, 118, 138, B.MossCarpet, B.WoodPaneling, INNER)
  c.fill(-5, Deck.boat, 121, 5, LOUNGE_ROOF - 1, 133, AIR)
  hearth(c, A, 137)
  for (const x of [-7, -3, 3, 7]) for (const s of [122, 128, 134]) {
    c.set(x, A.level + 1, s, B.DiningTable)
    c.set(x, A.level + 1, s - 1, B.UpholsteredBench)
    c.set(x, A.level + 1, s + 1, B.UpholsteredBench)
  }
  c.fill(INNER, A.level + 1, 126, INNER, A.top, 130, B.Bookcase)
  c.pair(4, LOUNGE_ROOF - 1, 127, B.ElectricLamp)
  sign(c, A, 4, 119, 'Wegweiser · Gesellschaftssalon')
  carpetedSaloon(c, A, 163, 177, B.RedCarpet, B.WoodPaneling, INNER)
  hearth(c, A, 176)
  for (const x of [-7, 7]) for (const s of [166, 170, 174]) {
    c.set(x, A.level + 1, s, B.DiningTable)
    c.set(x - 1, A.level + 1, s, B.UpholsteredBench)
    c.set(x + 1, A.level + 1, s, B.UpholsteredBench)
  }
  for (const x of [-HOUSE, HOUSE]) for (const s of [167, 171, 175]) c.swap(x, A.level + 1, s, x, A.top, s, c.across(B.PromenadeWindow, 1), c.across(B.AmberAbbeyWindow, 1))
  sign(c, A, 4, 164, 'Wegweiser · Rauchsalon Erster Klasse')
  saloon(c, A, 186, 193, B.TravertineTile, B.MossTrellis, INNER)
  wickerGroups(c, A, [-7, -3, 3, 7], 189, 190)
  for (const x of [-INNER, INNER]) for (const s of [187, 192]) c.set(x, A.level + 1, s, B.ClayPlanter)
  sign(c, A, 4, 187, 'Wegweiser · Verandacafé und Palmenhof')
  for (const s of [64, 99, 128, 156, 170, 190]) for (const x of [-HOUSE, HOUSE]) door(c, A, x, s)
}

/** Furnish the saloons, cafés, offices and mess rooms from D deck up to the promenade deck. */
export function fitPublicRooms(c: ShipCanvas, purser: PurserState, roll: Roll) {
  saloonDeck(c)
  shelterDeck(c, purser)
  bridgeDeck(c)
  promenadeDeck(c, roll)
}
