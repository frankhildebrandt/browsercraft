import { Block as B, Item } from '../../../../block-ids'
import { onOutline } from '../../../../prefabs/island/parts/glass-bud/plan'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { disc, eachInDisc } from '../../drawing/disc'
import { GALLERY, SHAFT } from './plan'

/** The balcony before the tablet reaches out along the cleft. */
const TABLET = -GALLERY - 4
const BALCONY = 4
/** A left hand in light, drawn from the fingertips down. */
const handprint = [
  '....#.#..',
  '..#.#.#..',
  '..#.#.#.#',
  '..#.#.#.#',
  '#.#######',
  '#.#######',
  '.########',
  '...#####.',
]

/** Free the stair and the gallery from rock where the cleft is narrower than they are. */
export function hollow(p: PrefabBuilder, floor: number) {
  eachInDisc(GALLERY, (x, z) => carve(p, x, z, floor, 0))
  for (let x = TABLET; x < 0; x++) for (let z = -BALCONY; z <= BALCONY; z++) carve(p, x, z, floor, floor + 10)
}

/** Take away the rock of one column together with a vent that may burn on top of it. */
function carve(p: PrefabBuilder, x: number, z: number, floor: number, ceiling: number) {
  const top = Math.min(ceiling, p.ground(x, z) + 1)
  if (top > floor) p.box(x, floor + 1, z, x, top, z, B.Air)
}

/**
 * A ring of grating four blocks above the embers, hung from the deck on four chains. Two piers fill the corners
 * beside the balcony, where a visitor could otherwise slip into a pit.
 */
export function gallery(p: PrefabBuilder, floor: number) {
  disc(p, GALLERY, floor, B.SteelGrating)
  eachInDisc(GALLERY, (x, z) => {
    if (!onOutline(GALLERY, x, z)) return
    p.cell(x, floor, z, B.ScorchedKeystone)
    if (p.ground(x, z) < floor) p.cell(x, floor + 1, z, B.IronFence)
  })
  for (const z of [-5, 5]) p.post(1 - GALLERY, floor, z, B.ScorchedKeystone)
  for (const x of [-SHAFT - 1, SHAFT + 1]) for (const z of [-SHAFT - 1, SHAFT + 1]) {
    p.box(x, floor + 1, z, x, -1, z, B.AnchorChain)
  }
}

/** A tall black tablet at the end of the balcony keeps the print of a hand in glowing glass. */
export function tablet(p: PrefabBuilder, floor: number, melt: number) {
  p.box(TABLET, floor, -BALCONY, -SHAFT - 2, floor, BALCONY, B.SteelGrating)
  p.box(TABLET + 1, floor + 1, 1 - BALCONY, -SHAFT - 2, floor + 1, BALCONY - 1, B.Air)
  for (const z of [-BALCONY, BALCONY]) {
    p.box(TABLET, floor, z, -SHAFT - 2, floor, z, B.ScorchedKeystone)
    p.box(TABLET + 1, floor + 1, z, -GALLERY, floor + 1, z, B.IronFence)
  }
  p.box(TABLET, floor, -BALCONY - 1, TABLET, floor + handprint.length + 1, BALCONY + 1, B.PolishedObsidian)
  for (const [row, marks] of handprint.entries()) for (const [i, mark] of [...marks].entries()) {
    if (mark === '#') p.cell(TABLET, floor + handprint.length - row, i - BALCONY, melt)
  }
  for (const z of [-BALCONY - 1, BALCONY + 1]) p.box(TABLET, floor + 1, z, TABLET, floor + handprint.length + 2, z, B.BeatenCopper)
}

/** The place where the makers left their best piece, beside the geologist's crate and rope. */
export function hoard(p: PrefabBuilder, floor: number) {
  const x = TABLET + 1
  p.treasure(x, floor + 1, 0, [{ id: Item.TitaniumIngot, count: 3 }, { id: Item.Garnet, count: 2 },
    { id: Item.CopperIngot, count: 6 }, { id: B.SulfurGlass, count: 4 }])
  p.cell(x, floor + 1, 3, B.FreightCrate)
  p.cell(x, floor + 1, -3, B.RopeCoil)
}

/** Vents on the lower slopes and bright fires along the bottom of the cleft paint the forge from below. */
export function embers(p: PrefabBuilder) {
  for (let x = -22; x <= 22; x += 2) {
    const z = lowest(p, x)
    kindle(p, x, z, x % 4 ? B.LitGlassworksFlue : B.LitCoastLens)
    for (const side of [-1, 1]) kindle(p, x + 1, z + side * (x % 4 ? 3 : 7), B.LitGlassworksFlue)
  }
}

function kindle(p: PrefabBuilder, x: number, z: number, fire: number) {
  const y = p.ground(x, z)
  p.cell(x, y, z, B.Emberstone)
  p.cell(x, y + 1, z, fire)
}

function lowest(p: PrefabBuilder, x: number) {
  const rows = Array.from({ length: 2 * GALLERY + 1 }, (_, i) => i - GALLERY)
  return rows.reduce((best, z) => p.ground(x, z) < p.ground(x, best) ? z : best)
}
