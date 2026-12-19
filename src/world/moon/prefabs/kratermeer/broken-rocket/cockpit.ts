import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { pane, Side, turned } from '../../drawing/bearings'
import { HULL, axisAt, bow, deckAt, middleAt, stern, type Section } from './plan'

/** Row of the bulkhead behind the nose, with the controls in front of it. */
const PANEL = 14
const DOOR = 8

/** Put a pane into the flank of the hull, where its skin stands upright. */
function glaze(p: PrefabBuilder, section: Section, x: number, side: number, up: number, block: number) {
  const { y, z } = axisAt(section, x)
  p.cell(x, Math.round(y) + up, Math.round(z + side * (HULL - .5)), pane(p, block))
}

/** Portholes along the hold and the mess, a wide window band beside the pilots. */
export function windows(p: PrefabBuilder) {
  for (const side of [-1, 1]) {
    for (const x of [-12, -9]) glaze(p, stern, x, side, 0, B.WhitePorthole)
    for (const x of [10, 11, 12, 13]) for (const up of [0, 1]) glaze(p, bow, x, side, up, B.PromenadeWindow)
  }
}

/** Two seats, the wheel, the telegraph and a wall of instruments that still glow. */
export function cockpit(p: PrefabBuilder) {
  const deck = deckAt(bow, PANEL), middle = middleAt(bow, PANEL)
  p.box(PANEL, deck + 1, middle - 3, PANEL, deck + 5, middle + 3, B.IronCasement)
  for (const [aside, up, block] of [[-2, 3, B.Witchglass], [0, 4, B.CompassMosaic], [2, 3, B.Witchglass]]) {
    p.cell(PANEL, deck + up, middle + aside, block)
  }
  for (const aside of [-2, 0, 2]) p.cell(PANEL - 1, deck + 1, middle + aside, B.EngineCasting)
  p.cell(PANEL - 1, deck + 2, middle, turned(p, B.ShipWheel, Side.left))
  p.cell(PANEL - 1, deck + 2, middle - 2, B.WeatherGlass)
  p.cell(PANEL - 1, deck + 2, middle + 2, B.MarconiSet)
  for (const aside of [-1, 1]) p.cell(PANEL - 3, deckAt(bow, PANEL - 3) + 1, middle + aside, turned(p, B.WickerChair, Side.left))
  p.cell(PANEL - 2, Math.round(axisAt(bow, PANEL - 2).y) + 3, middle, B.ElectricLamp)
  bulkhead(p)
}

/** The airtight wall between mess and cockpit, its door left open. */
function bulkhead(p: PrefabBuilder) {
  const deck = deckAt(bow, DOOR), middle = middleAt(bow, DOOR)
  p.box(DOOR, deck + 1, middle - 3, DOOR, deck + 5, middle + 3, B.IronCasement)
  p.box(DOOR, deck + 1, middle - 1, DOOR, deck + 3, middle + 1, B.Air)
  p.cell(DOOR - 1, deck + 4, middle, B.ElectricLamp)
}
