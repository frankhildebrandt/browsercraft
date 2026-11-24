import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'

export type RingShape = 'Ellipsenring' | 'Doppelring' | 'Offene Sichel'

/** Vary the field stones and their bank around the public causeway. */
export function windMonoliths(p: IslandPrefab, { count, shape, stone, loss }: { count: number; shape: RingShape; stone: number; loss: number }) {
  const { width: w, length: l } = p
  const open = shape === 'Offene Sichel'
  const rx = w - 2, rz = (l - 2) * (shape === 'Ellipsenring' ? .72 : 1)
  for (let i = 0; i < count; i++) {
    const angle = (open ? .52 : 0) + (i + .5) / count * (2 * Math.PI - (open ? 1.04 : 0))
    const x = Math.round(Math.sin(angle) * rx), z = Math.round(Math.cos(angle) * rz)
    const height = p.roll(411, x, z) < loss ? 1 : 2 + Math.floor(p.roll(413, x, z) * 5)
    const foot = Math.abs(x) < 4 && z > 0 ? (x < 0 ? -4 : 4) : x
    const material = i % 2 ? stone : Block.SunstoneBrick
    p.post(foot, 0, z, Block.VioletTuff)
    p.box(foot, 1, z, foot, height, z, material)
    if (height > 2) p.cell(foot, height + 1, z, i % 3 ? Block.CompassMosaic : Block.CobaltVane)
    else p.cell(foot, 1, z + 1, material)
  }
  for (let z = -l; z <= l; z++) for (let x = -w; x <= w; x++) {
    if (z > 0 && Math.abs(x) < 4) continue
    const radius = Math.hypot(x / (w - .5), z / (l - .5))
    if (radius >= .9 && radius <= 1.03 && p.ground(x, z) >= -2) {
      p.post(x, -1, z, Block.VioletTuff)
      p.cell(x, 0, z, Block.Air)
    }
  }
  if (shape === 'Doppelring') for (const x of [-4, 4]) for (const z of [-4, 4]) {
    p.post(x, 1, z, Block.MossedAshlar)
    p.cell(x, 2, z, Block.StormCopper)
  }
}
