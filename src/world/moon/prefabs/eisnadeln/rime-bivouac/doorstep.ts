import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'

const X = -4
const Z = 6

/** Crates and a spare bottle under a corner of canvas. */
export function stores(p: PrefabBuilder) {
  p.box(X - 1, 1, Z, X, 1, Z, B.FreightCrate)
  p.cell(X - 1, 2, Z, B.CanvasLinen)
  p.box(X + 1, 1, Z, X + 1, 2, Z, B.OrganFlue)
}

/** One drilled core, set upright like a trophy. */
export function coreSample(p: PrefabBuilder) {
  p.cell(X, 1, Z, B.StormCopper)
  p.box(X, 2, Z, X, 3, Z, B.Rimeglass)
  p.cell(X, 4, Z, B.Obsidian)
  p.box(X, 5, Z, X, 6, Z, B.Ice)
}

/** A snow figure with arms of pipe and a kettle for a hat. */
export function snowFigure(p: PrefabBuilder) {
  p.box(X, 1, Z, X, 3, Z, B.Snow)
  for (const side of [-1, 1]) p.cell(X + side, 2, Z, B.IronFence)
  p.cell(X, 4, Z, B.CeramicJug)
}
