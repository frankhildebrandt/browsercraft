import { Block } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'

interface Tent { halfWidth: number; halfLength: number; ochre: boolean; furnished?: boolean; repaired?: boolean }

/** A-frame shelter with an open front and a supported fabric ridge. */
export function tent(p: PrefabBuilder, { halfWidth: w, halfLength: l, ochre, furnished = true, repaired = false }: Tent) {
  const fabric = ochre ? Block.CanvasOchre : Block.CanvasLinen
  const slope = ochre ? Block.OchreCanvasRoof : Block.CanvasRoof
  for (const x of [-w, 0, w]) for (const z of [-l, l]) p.post(x, 0, z, p.palette.beam)
  p.box(-w, 0, -l, w, 0, l, p.palette.wood)
  for (let x = -w; x <= w; x++) {
    const h = w + 1 - Math.abs(x)
    const roof = x === 0 ? fabric : slope + (p.rotation + (x < 0 ? 3 : 1)) % 4
    p.box(x, h, -l, x, h, l, roof)
    if (h > 1) {
      p.box(x, 1, -l, x, h - 1, -l, fabric)
      if (Math.abs(x) > 1) p.box(x, 1, l, x, h - 1, l, fabric)
    }
  }
  if (repaired) {
    const patch = ochre ? Block.CanvasRoof : Block.OchreCanvasRoof
    p.cell(1, w, 0, patch + (p.rotation + 1) % 4)
  }
  for (const x of [-w, w]) for (const z of [-l, l]) p.post(x + Math.sign(x), 0, z, Block.StoneHalf)
  if (!furnished) return
  p.cell(-1, 1, -l + 1, Block.FreightCrate)
  p.cell(-1, 2, -l + 1, Block.PaperLantern)
  p.cell(1, 1, -l + 1, Block.CeramicJug)
}
