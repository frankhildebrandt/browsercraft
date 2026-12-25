import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

export interface FireTempleStyle { readonly wall: number; readonly trim: number; readonly dome: number }

/** Outer wall and inner sanctuary, both square around the fire. */
export const OUTER = 9
export const INNER = 5
const EAVES = 6
const SPRING = 9
/** Outer and inner radius of each course. Every course rests on the one below. */
const domeCourses = [[5.4, 4.1], [5, 3.7], [4.3, 3], [3.2, 1.2], [1.6, .3]] as const

/** A walkway under a flat roof runs around the domed sanctuary with its four open arches. */
export function fireHall(p: PrefabBuilder, style: FireTempleStyle) {
  for (let x = -OUTER; x <= OUTER; x++) for (let z = -OUTER; z <= OUTER; z++) {
    p.post(x, 0, z, Math.max(Math.abs(x), Math.abs(z)) <= INNER ? style.trim : style.wall)
  }
  p.box(-OUTER, 1, -OUTER, OUTER, EAVES, OUTER, style.wall)
  p.box(1 - OUTER, 1, 1 - OUTER, OUTER - 1, EAVES - 1, OUTER - 1, B.Air)
  p.box(-INNER, 1, -INNER, INNER, SPRING - 1, INNER, style.wall)
  p.box(1 - INNER, 1, 1 - INNER, INNER - 1, SPRING, INNER - 1, B.Air)
  for (const turn of [0, 1, 2, 3] as const) p.place(side, [0, 0, 0], style, turn)
  gate(p, style)
  dome(p, style)
}

/** One arch of the sanctuary, the slit windows of the outer wall behind it and a stretch of battlement. */
function side(p: PrefabBuilder, { trim }: FireTempleStyle) {
  p.box(-2, 1, INNER, 2, 4, INNER, B.Air)
  p.box(-1, 5, INNER, 1, 5, INNER, B.Air)
  for (const x of [-3, 3]) p.box(x, 1, INNER, x, 5, INNER, trim)
  p.cell(0, 6, INNER, B.CarvedKeystone)
  for (const x of [-6, 6]) p.box(x, 2, OUTER, x, 3, OUTER, B.StoneWindow + p.rotation % 2)
  for (let x = -OUTER; x <= OUTER; x += 2) p.cell(x, EAVES + 1, OUTER, trim)
  p.box(-OUTER, EAVES, OUTER, OUTER, EAVES, OUTER, trim)
}

function gate(p: PrefabBuilder, { trim, dome: glaze }: FireTempleStyle) {
  p.box(-3, 1, OUTER, 3, EAVES + 2, OUTER, trim)
  p.box(-1, 1, OUTER, 1, 4, OUTER, B.Air)
  p.cell(0, 5, OUTER, B.Air)
  p.box(-2, EAVES + 1, OUTER, 2, EAVES + 1, OUTER, glaze)
}

/** Stack shrinking rings and leave the crown open for the smoke. */
function dome(p: PrefabBuilder, { dome: glaze, wall }: FireTempleStyle) {
  p.box(-INNER, SPRING, -INNER, INNER, SPRING, INNER, wall)
  for (const [i, [outer, inner]] of domeCourses.entries()) {
    disc(p, SPRING + i, outer, glaze)
    disc(p, SPRING + i, inner, B.Air)
  }
}

function disc(p: PrefabBuilder, y: number, radius: number, block: number) {
  for (let z = -Math.floor(radius); z <= radius; z++) {
    const half = Math.floor(Math.sqrt(radius ** 2 - z ** 2))
    p.box(-half, y, z, half, y, z, block)
  }
}

/** The fire on its stepped altar, rugs for the visitors and the keepers' store in the back walkway. */
export function furnishings(p: PrefabBuilder, { trim }: FireTempleStyle) {
  p.box(-1, 1, -1, 1, 1, 1, trim)
  p.cell(0, 2, 0, B.SandstoneCarving)
  p.cell(0, 3, 0, B.Campfire)
  for (const x of [-1, 1]) for (const z of [-1, 1]) p.cell(x, 2, z, B.CopperLantern)
  for (const x of [-4, 4]) for (const z of [-4, 4]) p.cell(x, 7, z, B.CopperLantern)
  for (const x of [-3, 3]) p.box(x, 1, -2, x, 1, 2, B.RedCarpet)
  for (const x of [-8, 8]) for (const z of [-8, 8]) p.cell(x, 1, z, B.CopperLantern)
  p.box(-3, 1, -8, -1, 2, -8, B.Bookcase)
  p.cell(1, 1, -8, B.CeramicJug)
  p.treasure(3, 1, -8, [{ id: Item.Ruby, count: 1 }, { id: Item.GoldIngot, count: 2 }, { id: B.CopperLantern, count: 2 }])
  p.workspot('sweep', 0, 3, [0, 0], 1)
}
