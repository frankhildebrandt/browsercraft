import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { earthwardChair, pane, Side, turned } from '../../drawing/bearings'

/** A one-storey shelter beside the nose, low enough to leave the hull and the break in view. */
const SHELTER = { left: 10, right: 15, back: 9, front: 12, eaves: 4 } as const
/** Planks laid across the back of the bow, with a ladder against the post at their front edge. */
const LOOKOUT = { left: 6, right: 9, back: 2, front: 8, deck: 8, ladder: 7 } as const

interface Shelter { readonly wall: number; readonly roof: number; readonly turns: boolean }
const shelters = {
  Zeltplane: { wall: B.LinenCurtain, roof: B.LinenAwning, turns: true },
  Ockerplane: { wall: B.OchreCurtain, roof: B.OchreAwning, turns: true },
  Rumpfbleche: { wall: B.WhiteStrake, roof: B.TinPlate, turns: false },
} as const satisfies Record<string, Shelter>

/** The survivors' camp: bunks and a stove in the lee of the bow, and a deck chair up on the hull. */
export function camp(p: PrefabBuilder, shelter: keyof typeof shelters) {
  cover(p, shelters[shelter])
  bunks(p)
  lookout(p)
}

/** Cloth or hull plates on four posts, closed towards the nose and open to the front. */
function cover(p: PrefabBuilder, { wall, roof, turns }: Shelter) {
  const { left, right, back, front, eaves } = SHELTER
  for (const x of [left, right]) for (const z of [back, front]) p.box(x, p.ground(x, z) + 1, z, x, eaves - 1, z, B.IronFence)
  p.box(right, 1, back + 1, right, eaves - 1, front - 1, turns ? pane(p, wall, true) : wall)
  p.box(left, eaves, back, right, eaves, front + 1, roof)
}

/** Two beds, a warm stove and a crate for a table. */
function bunks(p: PrefabBuilder) {
  const { left, right, back, front, eaves } = SHELTER
  for (const z of [back, front]) p.bed(right - 1, 1, z, Side.left)
  p.cell(left + 1, 1, back, B.LitBoilerFurnace)
  p.box(left + 1, 2, back, left + 1, eaves + 2, back, B.GlassworksFlue)
  p.cell(left + 2, 1, back + 2, B.FreightCrate)
  p.cell(left + 2, 2, back + 2, B.PlaceSetting)
  p.cell(left + 3, eaves - 1, back + 1, B.HangingLantern)
}

/** A chair for the one who keeps watch, with a crate for a table and the expedition's flag above it. */
function lookout(p: PrefabBuilder) {
  const { left, right, back, front, deck, ladder } = LOOKOUT
  p.box(left, deck, back, right, deck, front, B.PineDeck)
  for (const x of [left, right]) p.box(x, p.ground(x, front) + 1, front, x, deck - 1, front, B.IronFence)
  p.box(ladder, p.ground(ladder, front) + 1, front, ladder, deck - 1, front, B.WhiteStrake)
  p.box(ladder, p.ground(ladder, front + 1) + 1, front + 1, ladder, deck, front + 1, turned(p, B.IronLadder, Side.back))
  p.box(left, deck + 1, back, left, deck + 1, front, B.HempBridgeGuard)
  p.box(right, deck + 1, front, right, deck + 1, front, B.HempBridgeGuard)
  earthwardChair(p, left + 1, deck + 1, back + 1)
  p.cell(left + 2, deck + 1, back + 1, B.FreightCrate)
  p.cell(left + 2, deck + 2, back + 1, B.PlaceSetting)
  p.box(right, deck + 1, back, right, deck + 5, back, B.IronFence)
  p.box(right, deck + 4, back + 1, right, deck + 5, back + 3, pane(p, B.LinenCurtain, true))
}
