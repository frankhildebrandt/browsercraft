import { Block as B } from '../../../../block-ids'
import { plaqueId } from '../../../../../blocks/families/brass-plaque'
import { AIR, Toward, type ShipCanvas } from './canvas'
import { watertightDoor } from './fittings'
import { clearRoom, door, enclose, partition, type Roll, type Tween } from './joinery'
import { Tweens } from './tweens'

const { F, G, orlop, tankTop } = Tweens

/** Long mess tables with benches, as the third class dined at them. */
function messTables(c: ShipCanvas, { level, top }: Tween, from: number, to: number) {
  for (const x of [-10, -6, 6, 10]) {
    c.fill(x, level + 1, from, x, level + 1, to, B.DiningTable)
    for (const side of [-1, 1]) c.fill(x + side, level + 1, from, x + side, level + 1, to, B.WoodenSeat)
  }
  for (let s = from + 2; s <= to; s += 6) c.pair(8, top, s, B.ElectricLamp)
}

/** The third-class dining saloon in two compartments above the forward boiler rooms. */
function thirdClassSaloon(c: ShipCanvas) {
  for (const [from, to] of [[75, 90], [92, 108]] as const) {
    clearRoom(c, F, -13, from, 13, to)
    messTables(c, F, from + 2, to - 2)
  }
  c.set(4, F.level + 1, 76, plaqueId('Wegweiser · Speisesaal Dritter Klasse'))
}

/** Tiled swimming bath to starboard and the Turkish bath with its cooling room to port. */
function baths(c: ShipCanvas) {
  clearRoom(c, F, -13, 110, 13, 125, B.BlueCeramic)
  partition(c, F, 0, 110, 0, 125, B.DelftTile)
  door(c, F, 0, 112)
  c.fill(3, F.level + 1, 112, 11, F.level + 1, 123, B.IvoryTile)
  c.fill(4, F.level + 1, 113, 10, F.level + 1, 122, B.Water)
  c.set(2, F.level + 1, 111, plaqueId('Wegweiser · Schwimmbad'))
  for (const s of [113, 117, 121]) c.set(12, F.top, s, B.ElectricLamp)
  for (const x of [-13, -1]) partition(c, F, x, 111, x, 124, B.DelftTile)
  c.fill(-13, F.level + 1, 118, -1, F.top, 118, B.GoldFiligree)
  door(c, F, -6, 118)
  for (const s of [112, 115]) for (const x of [-11, -4]) c.fill(x, F.level + 1, s, x, F.level + 1, s + 1, B.UpholsteredBench)
  for (const x of [-10, -7, -4]) c.set(x, F.level + 1, 122, B.SteamingBathStone)
  c.fill(-12, F.level + 1, 124, -2, F.level + 1, 124, B.BathQuartzite)
  for (const s of [114, 121]) c.set(-7, F.top, s, B.CopperLantern)
  c.set(-2, F.level + 1, 111, plaqueId('Wegweiser · Türkisches Bad'))
}

/** The post office on G deck and the squash court that rises through F deck beside it. */
function sportsAndMail(c: ShipCanvas, roll: Roll) {
  clearRoom(c, G, -13, 42, 6, 57)
  enclose(c, G, -13, 42, -2, 48, B.OchrePanel)
  door(c, G, -2, 45)
  c.fill(-11, G.level + 1, 44, -5, G.level + 1, 44, B.DiningTable)
  for (let x = -12; x <= -4; x += 2) c.set(x, G.level + 1, 47, roll(91, x, 47) < .5 ? B.ScrollCase : B.CanvasLinen)
  c.set(-1, G.level + 1, 43, plaqueId('Wegweiser · Postraum'))
  enclose(c, G, -12, 50, -4, 56, B.Limewash)
  c.fill(-11, G.level + 1, 51, -5, F.top, 55, AIR)
  c.fill(-12, F.level, 50, -4, F.top, 56, B.Limewash)
  c.fill(-11, G.top + 1, 51, -5, F.top, 55, AIR)
  c.fill(-11, G.level, 51, -5, G.level, 55, B.OakParquet)
  door(c, G, -4, 53)
  c.fill(-4, F.level + 2, 52, -4, F.level + 2, 54, c.across(B.IronCasement, 1))
  c.set(-8, F.top, 53, B.ElectricLamp)
  c.set(-3, G.level + 1, 51, plaqueId('Wegweiser · Squashhalle'))
}

/** Stack crates, trunks and sacks in a hold, leaving the centreline clear. */
function stow(c: ShipCanvas, { level, top }: Tween, from: number, to: number, roll: Roll, goods: readonly number[]) {
  for (let s = from; s <= to; s++) for (let x = -11; x <= 11; x++) {
    if (Math.abs(x) < 2 || roll(92, x, s + level) > .42) continue
    const height = 1 + Math.floor(roll(93, x, s + level) * Math.min(3, top - level - 1))
    c.fill(x, level + 1, s, x, level + height, s, goods[Math.floor(roll(94, x, s + level) * goods.length)])
  }
}

/** Cargo and mail forward, provisions and the cold rooms aft, with ways through the hold bulkheads. */
function holds(c: ShipCanvas, roll: Roll) {
  const cargo = [B.FreightCrate, B.FreightCrate, B.SteamerTrunk, B.CanvasLinen]
  for (const tween of [orlop, tankTop]) {
    for (const [from, to] of [[14, 24], [28, 39], [43, 56]] as const) stow(c, tween, from, to, roll, cargo)
    for (const [x, s] of [[0, 20], [0, 34], [0, 50]] as const) c.set(x, tween.top, s, B.ElectricLamp)
  }
  c.set(1, orlop.level + 1, 43, plaqueId('Wegweiser · Laderaum'))
  for (const s of [26, 41]) {
    door(c, orlop, 0, s)
    watertightDoor(c, 0, s, roll(95, 0, s) < .5)
  }
  watertightDoor(c, 0, 58, true)
  stow(c, orlop, 200, 212, roll, [B.FreightCrate, B.MilkChurn, B.CeramicJug])
  stow(c, orlop, 216, 228, roll, [B.Ice, B.FreightCrate, B.Ice])
  stow(c, G, 200, 212, roll, [B.FreightCrate, B.CanvasLinen, B.HayBale])
  for (const s of [214, 230]) door(c, orlop, 0, s)
  for (const s of [206, 222]) for (const tween of [orlop, G]) c.set(0, tween.top, s, B.ElectricLamp)
}

/** The firemen's quarters in the bow and stores above the after boiler room. */
function crewSpaces(c: ShipCanvas, roll: Roll) {
  clearRoom(c, F, -13, 145, 13, 159)
  stow(c, F, 146, 158, roll, [B.FreightCrate, B.CanvasLinen])
  c.fill(-4, Tweens.D.level + 1, 14, -4, Tweens.D.level + 1, 36, B.WoodenSeat)
  for (let s = 14; s <= 34; s += 3) for (const x of [-8, 6]) c.bed(x, Tweens.D.level + 1, s, Toward.aft)
  for (const s of [18, 30]) c.set(0, Tweens.D.top, s, B.ElectricLamp)
}

/** Fit the decks below the saloon deck: mess rooms, baths, the court, the post office and the holds. */
export function fitLowerDecks(c: ShipCanvas, roll: Roll) {
  thirdClassSaloon(c)
  baths(c)
  sportsAndMail(c, roll)
  holds(c, roll)
  crewSpaces(c, roll)
}
