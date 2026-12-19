import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { pane, Side, turned } from '../../drawing/bearings'

/** Half-width of the shell along local X and half-length along local Z. The door is in the side at -X. */
const HUT = { width: 3, length: 5, height: 4 } as const

/** The crew's pressurised hut: a white shell with a coloured belt, portholes and a round roof. */
export function hut(p: PrefabBuilder, belt: number) {
  const { width: w, length: l, height: h } = HUT
  p.box(-w, 0, -l, w, 0, l, B.HullPlate)
  p.box(-w, 1, -l, w, h, l, B.WhiteStrake)
  p.box(-w, 1, -l, w, 1, l, belt)
  p.box(1 - w, 1, 1 - l, w - 1, h, l - 1, B.Air)
  p.box(1 - w, 0, 1 - l, w - 1, 0, l - 1, B.Linoleum)
  p.box(1 - w, h + 1, -l, w - 1, h + 1, l, B.WhiteStrake)
  p.box(-1, h + 2, -l, 1, h + 2, l, B.Snow)
  for (const x of [-w, w]) for (const z of [-l, l]) p.box(x, 1, z, x, h, z, belt)
  for (const z of [-3, 0, 3]) p.cell(w, 2, z, pane(p, B.WhitePorthole, true))
  for (const z of [-3, 3]) p.cell(-w, 2, z, pane(p, B.WhitePorthole, true))
  for (const z of [-l, l]) p.cell(0, 2, z, pane(p, B.WhitePorthole))
  p.box(-w, 1, 0, -w, 2, 0, B.Air)
  p.box(-w - 1, 3, -1, -w - 1, 3, 1, belt)
  p.cell(-w - 1, 2, -1, B.IronFence)
  p.cell(-w - 1, 1, -1, B.IronFence)
  p.cell(-w - 1, 4, 0, B.QuartzLantern)
  mast(p)
  furnish(p)
}

/** The radio mast behind the hut, guyed to its corner, with the pennant of the expedition. */
function mast(p: PrefabBuilder) {
  const x = HUT.width + 1, z = HUT.length
  p.box(x, 0, z, x, 2, z, B.HullPlate)
  p.box(x, 3, z, x, 13, z, B.IronFence)
  p.box(x, 11, z - 3, x, 12, z - 1, B.AntifoulingPlate)
  p.cell(x, 14, z, B.CobaltVane)
}

/** Two bunks, the stove with its flue, the radio and a table that was never cleared. */
function furnish(p: PrefabBuilder) {
  for (const x of [-2, 2]) p.bed(x, 1, -3, Side.back)
  p.cell(0, 1, -4, B.SteamerTrunk)
  p.cell(0, 2, -4, B.GuestWick)
  p.cell(2, 1, 1, B.LitBoilerFurnace)
  p.box(2, 2, 1, 2, 8, 1, B.OrganFlue)
  p.cell(2, 9, 1, B.FunnelCrown)
  p.cell(2, 1, 4, B.DiningTable)
  p.cell(2, 2, 4, B.MarconiSet)
  p.cell(1, 1, 4, turned(p, B.WickerChair, Side.left))
  p.box(-2, 1, 4, -2, 2, 4, B.Bookcase)
  p.cell(-2, 1, 3, B.DiningTable)
  p.cell(-2, 2, 3, B.PlaceSetting)
  for (const z of [-2, 2]) p.cell(0, HUT.height, z, B.ElectricLamp)
}
