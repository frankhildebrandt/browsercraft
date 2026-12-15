import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { YARD } from './mound'

/** Floor row of the refuge chamber, high enough above the yard to stay dry when the warft itself floods. */
export const REFUGE = { half: 2, floor: YARD + 5, eaves: YARD + 9 } as const

/** The `side` of the pond the refuge stands on decides where its flight and door lie: they always face the pond. */
export interface RefugeStyle { readonly side: -1 | 1; readonly wall: number }

/**
 * The refuge: a chamber on four stone piers with an open flight up to its door. A slate tent roof and the flood
 * mast with its lantern carry it above the reed roofs.
 */
export function storehouse(p: PrefabBuilder, style: RefugeStyle) {
  const { half, floor, eaves } = REFUGE, { side, wall } = style
  p.box(-half, YARD - 1, -half, half, YARD - 1, half, B.ShellGravel)
  p.box(-half, floor, -half, half, floor, half, B.TarredTimber)
  p.box(-half, floor + 1, -half, half, eaves - 1, half, wall)
  p.box(-half + 1, floor + 1, -half + 1, half - 1, eaves - 1, half - 1, B.Air)
  for (const x of [-half, half]) for (const z of [-half, half]) {
    p.box(x, YARD, z, x, floor - 1, z, B.Shale)
    p.box(x, floor, z, x, eaves - 1, z, B.TarredTimber)
  }
  const along = B.WhiteCasement + p.rotation % 2, across = B.WhiteCasement + (p.rotation + 1) % 2
  for (const z of [-half, half]) p.box(0, floor + 2, z, 0, floor + 3, z, along)
  p.box(side * half, floor + 2, 0, side * half, floor + 3, 0, across)
  tentRoof(p)
  openFlight(p, side)
  chamber(p, side)

  // Between the piers lies what may get wet: crates, firewood and the mooring line.
  const store = side * (half - 1)
  p.box(store, YARD, -half + 1, store, YARD + 1, -half + 1, B.FreightCrate)
  p.cell(0, YARD, -half + 1, B.FreightCrate)
  p.cell(store, YARD, 0, B.SplitFirewood + p.rotation % 2)
  p.cell(store, YARD, half - 1, B.RopeCoil)
  p.cell(0, floor - 1, 0, B.HangingLantern)
  p.workspot('hammer', 0, half, [store, half - 1], YARD)
}

/** Four slate planes meeting in diagonal hips, with the flood mast standing on their tip. */
function tentRoof(p: PrefabBuilder) {
  const { half, eaves } = REFUGE
  p.box(-half, eaves, -half, half, eaves, half, B.SlateMosaic)
  for (let r = half + 1; r > 0; r--) {
    const y = eaves + half + 1 - r
    p.box(-r + 1, y, -r + 1, r - 1, y, r - 1, B.SlateMosaic)
    for (const end of [-1, 1]) {
      p.box(-r + 1, y, end * r, r - 1, y, end * r, B.SlateRoof + (p.rotation + (end < 0 ? 0 : 2)) % 4)
      p.box(end * r, y, -r + 1, end * r, y, r - 1, B.SlateRoof + (p.rotation + (end < 0 ? 3 : 1)) % 4)
      p.cell(-r, y, end * r, B.SlateHipToe + (p.rotation + (end < 0 ? 0 : 3)) % 4)
      p.cell(r, y, end * r, B.SlateHipToe + (p.rotation + (end < 0 ? 1 : 2)) % 4)
    }
  }
  const tip = eaves + half + 1
  p.box(0, tip, 0, 0, tip + 3, 0, B.OakFence)
  p.cell(0, tip + 4, 0, B.CopperLantern)
}

/** Brick steps climb towards -Z along the pond side to a landing in front of the chamber door. */
function openFlight(p: PrefabBuilder, side: number) {
  const { half, floor } = REFUGE
  const x = -side * (half + 1), landing = -half + 1
  p.box(x, floor, landing - 1, x, floor, landing, B.TarredTimber)
  p.box(x, YARD, landing - 1, x, floor - 1, landing - 1, B.Shale)
  p.cell(x, floor + 1, landing - 1, B.OakFence)
  for (let step = 1; step <= floor - YARD + 1; step++) {
    const z = landing + step, y = floor + 1 - step
    if (y > YARD) p.box(x, YARD, z, x, y - 1, z, B.Shale)
    p.cell(x, y, z, B.BrickStairs + (p.rotation + 2) % 4)
  }
  p.box(-side * half, floor + 1, landing, -side * half, floor + 2, landing, B.Air)
}

/** Dry stores, a bench for whoever waits out the flood, and the chest with the papers and seed grain. */
function chamber(p: PrefabBuilder, side: number) {
  const { half, floor, eaves } = REFUGE
  const y = floor + 1, wall = half - 1
  p.cell(-side * wall, y, wall, B.UpholsteredBench)
  p.cell(0, y, wall, B.UpholsteredBench)
  p.cell(side * wall, y, -wall, B.FreightCrate)
  p.cell(side * wall, y + 1, -wall, B.CeramicJug)
  p.treasure(side * wall, y, wall, [{ id: Item.OatCakes, count: 3 }, { id: Item.HarborOats, count: 4 },
    { id: Item.TinIngot, count: 2 }, { id: B.DelftTile, count: 4 }, { id: p.palette.food.item, count: 4 }])
  p.cell(0, eaves - 1, 0, B.HangingLantern)
}
