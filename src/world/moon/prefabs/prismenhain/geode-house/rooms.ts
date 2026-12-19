import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { pane, Side, turned } from '../../drawing/bearings'
import { sculpt } from '../../drawing/sculpt'
import { HOUSE, depthIn, layers } from './plan'

const { x: MX, floor: FLOOR, loft: LOFT } = HOUSE
/** Row of the glazed timber front and of the loft's edge. */
const SCREEN = -1, EDGE = -8
const WINDOW = { y: LOFT + 3, half: 2 }

const hollow = (x: number, y: number, z: number) => depthIn(HOUSE, x, y, z) >= layers.crystal
const inHouse = (x: number, y: number, z: number) => depthIn(HOUSE, x, y, z) >= layers.band

/** Boards on two levels, cut to the curve of the stone. */
export function floors(p: PrefabBuilder) {
  sculpt(p, [MX - 9, 1, EDGE - 8], [MX + 9, FLOOR, HOUSE.cut], (x, y, z) =>
    inHouse(x, y, z) ? y === FLOOR ? B.LarchBoards : B.Stone : undefined)
  sculpt(p, [MX - 9, LOFT, EDGE - 8], [MX + 9, LOFT, EDGE], (x, y, z) => inHouse(x, y, z) ? B.LarchBoards : undefined)
  for (let x = MX - 3; x <= MX + 7; x++) if (hollow(x, LOFT + 1, EDGE)) p.cell(x, LOFT + 1, EDGE, B.LarchFence)
}

/** Posts and panes up to the height of the loft; the crystals above stay open to the sky. */
export function front(p: PrefabBuilder) {
  sculpt(p, [MX - 8, FLOOR + 1, SCREEN], [MX + 8, LOFT, SCREEN], (x, y, z) => {
    if (!inHouse(x, y, z)) return
    if (y === LOFT) return B.LarchLog
    return Math.abs(x - MX) % 3 === 2 ? B.LarchLog : pane(p, B.WhiteCasement)
  })
  p.box(MX - 1, FLOOR + 1, SCREEN, MX + 1, FLOOR + 3, HOUSE.cut, B.Air)
  for (const x of [MX - 2, MX + 2]) p.cell(x, FLOOR + 3, HOUSE.cut, B.CopperLantern)
}

/** Three treads from the ground to the door sill, cut into the lower rim. */
export function doorSteps(p: PrefabBuilder) {
  for (let step = 1; step <= FLOOR; step++) {
    const z = HOUSE.cut + 1 + FLOOR - step
    if (step > 1) p.box(MX - 1, 0, z, MX + 1, step - 1, z, B.Granite)
    p.box(MX - 1, step, z, MX + 1, step, z, turned(p, B.StoneStairs, Side.back))
  }
  p.access(MX, HOUSE.cut + FLOOR + 1)
}

/** The flight along the left wall up to the loft. */
export function loftStair(p: PrefabBuilder) {
  const x = MX - 5
  for (let y = FLOOR + 1; y <= LOFT; y++) {
    const z = EDGE + 1 + LOFT - y
    p.box(x, FLOOR + 1, z, x, y, z, B.LarchBoards)
    p.cell(x, y, z, turned(p, B.OakStairs, Side.back))
    p.box(x, y + 1, z, x, y + 3, z, B.Air)
  }
  p.box(x, LOFT + 1, EDGE, x, LOFT + 3, EDGE, B.Air)
}

/** A round window through all layers of the stone, with the bed right under it. */
export function bedroom(p: PrefabBuilder) {
  const { y: wy, half } = WINDOW, back = HOUSE.z - HOUSE.radius - 1
  sculpt(p, [MX - half, wy - half, back], [MX + half, wy + half, EDGE - 4], (x, y, z) => {
    if (Math.hypot(x - MX, y - wy) > half + .4) return
    return z === back + 3 ? pane(p, B.WhiteCasement) : B.Air
  })
  p.bed(MX, LOFT + 1, EDGE - 3, Side.back)
  p.cell(MX - 2, LOFT + 1, EDGE - 4, B.LitGuestWick)
  p.cell(MX + 5, LOFT + 1, EDGE - 1, B.CopperLantern)
  p.box(MX + 1, LOFT + 1, EDGE - 2, MX + 2, LOFT + 1, EDGE - 1, B.BlueCarpet)
  p.treasure(MX + 3, LOFT + 1, EDGE - 3, [{ id: Item.Opal, count: 2 }, { id: Item.Garnet, count: 2 },
    { id: Item.BakedDewcaps, count: 3 }, { id: Item.IronPick, count: 1 }])
}

const finds = [B.RubyOre, B.EmeraldOre, B.OpalOre, B.CopperOre, B.FossilImprint, B.SilverOre, B.SapphireOre, B.Jade, B.Sulfur]

/** The collection behind wooden shelves, the desk with the finest piece and a stove. */
export function study(p: PrefabBuilder) {
  const back = EDGE - 2
  p.box(MX - 3, FLOOR + 1, back, MX + 5, LOFT - 1, back, B.EbonyBoards)
  for (const [i, find] of finds.entries()) p.cell(MX - 2 + i % 3 * 2, FLOOR + 1 + Math.floor(i / 3), back, find)
  p.cell(MX + 5, FLOOR + 1, -4, B.DiningTable)
  p.cell(MX + 5, FLOOR + 1, -3, B.DiningTable)
  p.cell(MX + 5, FLOOR + 2, -4, B.WeatherGlass)
  p.cell(MX + 4, FLOOR + 1, -3, turned(p, B.WickerChair, Side.right))
  p.cell(MX + 4, FLOOR + 1, EDGE, B.Furnace)
  p.box(MX - 1, FLOOR + 1, -6, MX + 1, FLOOR + 1, -4, B.RedCarpet)
  p.cell(MX, LOFT - 1, EDGE, B.HangingLantern)
}
