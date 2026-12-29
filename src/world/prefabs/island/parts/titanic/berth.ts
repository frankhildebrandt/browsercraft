import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { BOW, Deck, HALF_BEAM, KEEL, LENGTH } from './frame'

/** Local level of the quay surface above the waterline block. */
export const QUAY = 2
/** Face of the quay wall, two blocks of water clear of the ship's port side. */
export const QUAY_EDGE = -HALF_BEAM - 3
const APRON_WIDTH = 30
const BAND = 8
const DREDGED = KEEL - 2
const BASIN_FLOOR = DREDGED - 1
const SEA_REACH = 64
const MARGIN = 12
const fore = BOW - MARGIN
const aft = BOW + LENGTH - 1 + MARGIN

/** Ground every berth covers whatever the seabed is like: the quay apron and the basin under the ship. */
export const berthGround = { minX: QUAY_EDGE - APRON_WIDTH, maxX: HALF_BEAM + 10, minZ: fore, maxZ: aft } as const

/** Highest and lowest ground of a strip, sampled every third block. */
function relief(p: IslandPrefab, x0: number, x1: number, z0: number, z1: number) {
  let high = -Infinity, low = Infinity
  for (let z = z0; z <= z1; z += 3) for (let x = x0; x <= x1; x += 3) {
    const ground = p.ground(x, z)
    high = Math.max(high, ground)
    low = Math.min(low, ground)
  }
  return { high, low }
}

/** How far to starboard the seabed has to be dredged before it drops to the depth of the basin by itself. */
function seaward(p: IslandPrefab, z0: number, z1: number) {
  for (let x = HALF_BEAM + 10; x < SEA_REACH; x += 3) {
    if (relief(p, x, x + 2, z0, z1).high <= BASIN_FLOOR) return x
  }
  return SEA_REACH
}

/** Dredge the basin band by band: water down to two blocks under the keel and open sky above it. */
function dredge(p: IslandPrefab) {
  for (let z = fore; z <= aft; z += BAND) {
    const end = Math.min(aft, z + BAND - 1)
    const reach = seaward(p, z, end)
    const { high } = relief(p, QUAY_EDGE + 1, reach, z, end)
    p.box(QUAY_EDGE + 1, BASIN_FLOOR - 4, z, reach, BASIN_FLOOR, end, B.Silt)
    p.box(QUAY_EDGE + 1, DREDGED, z, reach, 0, end, B.Water)
    if (high > 0) p.box(QUAY_EDGE + 1, 1, z, reach, high + 1, end, B.Air)
  }
}

/** A granite quay on fill: wall, paved apron and cut ground wherever the island rises above it. */
function quay(p: IslandPrefab, paving: number) {
  const back = QUAY_EDGE - APRON_WIDTH
  for (let z = fore; z <= aft; z += BAND) {
    const end = Math.min(aft, z + BAND - 1)
    const { high, low } = relief(p, back, QUAY_EDGE, z, end)
    p.box(back, Math.min(low, BASIN_FLOOR - 4), z, QUAY_EDGE, QUAY - 1, end, B.DockStone)
    p.box(back, QUAY, z, QUAY_EDGE, QUAY, end, paving)
    if (high > QUAY) p.box(back, QUAY + 1, z, QUAY_EDGE, high + 1, end, B.Air)
  }
  p.box(QUAY_EDGE, BASIN_FLOOR, fore, QUAY_EDGE, QUAY, aft, B.GraniteAshlar)
  for (const z of [fore, aft]) p.box(QUAY_EDGE, BASIN_FLOOR, z, QUAY_EDGE + 2, QUAY, z, B.GraniteAshlar)
}

/** Bollards, lamp standards and the crane rails along the edge of the quay. */
function quayFittings(p: IslandPrefab) {
  const rail = p.rotation % 2 ? B.MetroRailX : B.MetroRailZ
  p.box(QUAY_EDGE - 5, QUAY + 1, fore + 4, QUAY_EDGE - 5, QUAY + 1, aft - 4, rail)
  for (let z = fore + 6; z <= aft - 6; z += 20) {
    p.cell(QUAY_EDGE - 1, QUAY + 1, z, B.MooringBollard + p.rotation % 4)
    p.box(QUAY_EDGE - 8, QUAY + 1, z + 10, QUAY_EDGE - 8, QUAY + 4, z + 10, B.IronFence)
    p.cell(QUAY_EDGE - 8, QUAY + 5, z + 10, B.CopperLantern)
  }
}

/** The jib leaves the crane post at the height of the well decks it plumbs. */
const JIB_ROOT = Deck.C

/** A travelling quay crane: a portal over the rail track with a slewing jib that reaches over the ship's side. */
function crane(p: IslandPrefab, z: number, reach: number) {
  const x = QUAY_EDGE - 5
  for (const dx of [-2, 2]) for (const dz of [-2, 2]) p.box(x + dx, QUAY + 1, z + dz, x + dx, QUAY + 6, z + dz, B.SteelGrating)
  p.box(x - 2, QUAY + 7, z - 2, x + 2, QUAY + 7, z + 2, B.EngineCasting)
  p.box(x - 1, QUAY + 8, z - 1, x + 1, QUAY + 10, z + 1, B.WhiteStrake)
  p.box(x, QUAY + 11, z, x, JIB_ROOT + 5, z, B.SteelGrating)
  const jib = (i: number) => JIB_ROOT + Math.floor(i * .6)
  for (let i = 0; i <= reach; i++) p.box(x + i, jib(Math.max(0, i - 1)), z, x + i, jib(i), z, B.SteelGrating)
  const tip = x + reach, top = jib(reach)
  p.box(tip, top - 5, z, tip, top - 1, z, B.AnchorChain)
  p.cell(tip, top - 6, z, B.FreightCrate)
}

/** A brick transit shed with a sheet roof, open to the quay through wide doors and stacked with baggage. */
function shed(p: IslandPrefab, z0: number, z1: number, wall: number) {
  const front = QUAY_EDGE - 12, back = QUAY_EDGE - APRON_WIDTH + 2, eaves = QUAY + 5
  p.box(back, QUAY + 1, z0, front, eaves, z1, wall)
  p.box(back + 1, QUAY + 1, z0 + 1, front - 1, eaves, z1 - 1, B.Air)
  p.box(back - 1, eaves + 1, z0 - 1, front + 1, eaves + 1, z1 + 1, B.TinPlate)
  for (let z = z0 + 4; z + 3 < z1; z += 12) {
    p.box(front, QUAY + 1, z, front, QUAY + 3, z + 3, B.Air)
    p.box(back + 4, eaves + 1, z, front - 4, eaves + 1, z + 1, B.RoofSkylight + p.rotation % 2)
    p.cell(back + 6, eaves, z + 2, B.ElectricLamp)
    for (let x = back + 2; x < front - 2; x += 3) {
      const pile = p.roll(120, x, z)
      if (pile < .55) p.box(x, QUAY + 1, z + 6, x, QUAY + 1 + Math.floor(pile * 4), z + 7, pile < .25 ? B.SteamerTrunk : B.FreightCrate)
    }
  }
  p.box(back, QUAY + 1, z0 + 20, back, QUAY + 2, z0 + 21, B.Air)
}

/** The boat train from the capital at the platform behind the shed: a tank engine and three carriages. */
function boatTrain(p: IslandPrefab, z: number) {
  const x = QUAY_EDGE - 5
  p.box(x, QUAY + 2, z, x, QUAY + 3, z + 5, B.BoilerShell)
  p.box(x, QUAY + 2, z + 4, x, QUAY + 4, z + 5, B.HullPlate)
  p.cell(x, QUAY + 4, z + 1, B.FunnelPlate)
  for (let car = 0; car < 3; car++) {
    const start = z + 7 + car * 9
    p.box(x, QUAY + 2, start, x, QUAY + 4, start + 7, B.OxbloodPanel)
    for (let i = 1; i < 7; i += 2) p.cell(x, QUAY + 3, start + i, B.IronCasement + (p.rotation + 1) % 2)
  }
}

/** A gangway: stairs up a timber tower on the quay and a railed brow across to a door in the ship's side. */
function gangway(p: IslandPrefab, s: number, level: number) {
  const z = BOW + s, rise = level - QUAY
  const stair = B.OakStairs + p.rotation % 4
  for (let i = 0; i < rise; i++) {
    p.box(QUAY_EDGE - 2, QUAY + 1 + i, z - rise + i, QUAY_EDGE - 1, QUAY + 1 + i, z - rise + i, stair)
    if (i) p.box(QUAY_EDGE - 2, QUAY + 1, z - rise + i, QUAY_EDGE - 1, QUAY + i, z - rise + i, B.TarredTimber)
  }
  p.box(QUAY_EDGE - 2, QUAY + 1, z, QUAY_EDGE - 1, level - 1, z + 1, B.TarredTimber)
  p.box(QUAY_EDGE - 2, level, z, -HALF_BEAM - 1, level, z + 1, B.Boards)
  for (const side of [z - 1, z + 2]) p.box(QUAY_EDGE, level + 1, side, -HALF_BEAM - 1, level + 1, side, B.RidgeRope)
}

/** Stations where the bows of the coal lighters lie in a coaling port. */
export const lighterBerths = [70, 120, 150] as const
/** A coal lighter alongside to starboard: its sides athwartships, bottom and coal heap as levels, and its length. */
export const Lighter = { inboard: HALF_BEAM + 3, outboard: HALF_BEAM + 7, bottom: -1, heap: 2, length: 14 } as const

/** Coal lighters alongside to starboard, loaded to the coamings. Their plated bottoms keep them afloat. */
function coalLighters(p: IslandPrefab, stations: readonly number[]) {
  const { inboard, outboard, bottom, heap, length } = Lighter
  for (const s of stations) {
    const z = BOW + s, end = z + length - 1
    p.box(inboard, bottom, z, outboard, bottom, end, B.AntifoulingPlate)
    p.box(inboard, 0, z, outboard, 1, end, B.TarredTimber)
    p.box(inboard + 1, 0, z + 1, outboard - 1, 1, end - 1, B.Coal)
    p.box(inboard + 1, heap, z + 3, outboard - 1, heap, end - 3, B.Coal)
  }
}

export interface BerthScene {
  readonly paving: number
  readonly shedWall: number
  readonly train: boolean
  readonly lighters: readonly number[]
  readonly cranes: readonly number[]
}

/** Stations and decks of the two shell doors that the gangways serve. */
export const gangways = [[92, Deck.D], [206, Deck.E]] as const

/** Dredge the basin and build the quay with everything that stands on it. The ship is drawn afterwards. */
export function buildBerth(p: IslandPrefab, scene: BerthScene) {
  dredge(p)
  quay(p, scene.paving)
  quayFittings(p)
  shed(p, BOW + 40, BOW + 130, scene.shedWall)
  shed(p, BOW + 150, BOW + 230, scene.shedWall)
  for (const s of scene.cranes) crane(p, BOW + s, 12)
  if (scene.train) boatTrain(p, BOW + 100)
  coalLighters(p, scene.lighters)
  p.access(QUAY_EDGE - APRON_WIDTH - 1, BOW + 134)
}

/** Lay the gangways once the ship is in place, so their brows end at her shell doors. */
export function riggGangways(p: IslandPrefab) {
  for (const [s, level] of gangways) gangway(p, s, level)
}
