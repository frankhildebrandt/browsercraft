import { Block as B, Item } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { axisAt, deckAt, middleAt, stern } from './plan'

/** What the Wanderstern carried, as blocks for the stacks along the hull. */
const cargoes = {
  Saatgut: [B.SeedDrawer, B.ClayPlanter, B.FreightCrate],
  Bohrkerne: [B.ScrollCase, B.GraniteColumn, B.FreightCrate],
  Proviant: [B.MilkChurn, B.HayBale, B.SteamerTrunk],
} as const
const BULKHEAD = -14

/** Place something on the sloping deck, counted from its floor and middle line. */
function stow(p: PrefabBuilder, x: number, up: number, aside: number, block: number) {
  p.cell(x, deckAt(stern, x) + up, middleAt(stern, x) + aside, block)
}

/** Cargo lashed along both walls, lamps on the ceiling and the strongbox against the engine bulkhead. */
export function hold(p: IslandPrefab, cargo: keyof typeof cargoes) {
  for (const x of [-5, -6, -8, -9, -11, -12]) for (const side of [-1, 1]) {
    const height = 1 + Math.floor(p.roll(61, x, side) * 2.6)
    for (let up = 1; up <= height; up++) stow(p, x, up, side * 3, cargoes[cargo][Math.floor(p.roll(62 + up, x, side) * 3)])
  }
  for (const x of [-6, -11]) p.cell(x, Math.round(axisAt(stern, x).y) + 3, middleAt(stern, x), B.ElectricLamp)
  for (const aside of [-2, 2]) p.box(BULKHEAD, deckAt(stern, BULKHEAD) + 1, middleAt(stern, BULKHEAD) + aside,
    BULKHEAD, deckAt(stern, BULKHEAD) + 4, middleAt(stern, BULKHEAD) + aside, B.AnchorChain)
  p.treasure(BULKHEAD, deckAt(stern, BULKHEAD) + 1, middleAt(stern, BULKHEAD), [
    { id: Item.IronIngot, count: 6 }, { id: Item.TitaniumIngot, count: 2 }, { id: Item.OatCakes, count: 5 }, { id: Item.Glass, count: 4 },
  ])
}

/** Crates that fell through the tear and rolled out in front of the wreck. */
export function spilledCargo(p: IslandPrefab, cargo: keyof typeof cargoes) {
  for (const [i, [x, z]] of [[-3, 7], [-5, 8], [-4, 8], [-1, 10], [3, 8], [-7, 10]].entries()) {
    p.post(x, p.ground(x, z) + 1, z, cargoes[cargo][Math.floor(p.roll(66, i) * 3)])
  }
}
