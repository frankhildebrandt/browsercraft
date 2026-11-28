import { Block } from '../../block-ids'
import type { IslandPrefab } from '../island/island-prefab'
import type { CitadelRidge } from './ridge'
import { arch, blade, drum } from './spires'

/** A second enceinte closes around the keep. Its inclined ribs spring across the lower arcades. */
export function ramparts(p: IslandPrefab, ridge: CitadelRidge) {
  const { width, height, keep, rise } = ridge
  const reach = Math.floor(width * .37), front = Math.min(keep + Math.floor(width * .37), -Math.ceil(ridge.length * .06))
  const h = Math.floor(height * .20), gate = Math.floor(width * .060)
  for (const s of [-1, 1]) {
    const outer = s * reach
    // Gate curtain, parapet walk and luminous arrow slits.
    p.box(s * (gate + 1), rise, front, outer, rise + h, front, Block.BlackfrostIron)
    p.box(s * (gate + 1), rise + h, front - 4, outer, rise + h, front + 1, Block.BlueSlate)
    for (let x = gate + 7; x < reach; x += 13) {
      p.box(s * x, rise + 8, front, s * x, rise + h - 6, front, Block.Rimeglass)
      blade(p, s * (x + 3), rise, front + 1, h + 9, 3, s * 2)
    }
    const r = Math.floor(width * .035)
    drum(p, outer, front, rise, r, h + 7, Block.BlackfrostIron)
    drum(p, outer, front, rise + h + 6, r + 1, 2, Block.BlueSlate)
    blade(p, outer, rise + h + 8, front, h, r - 2, -s * 5)
    // Flying buttresses connect the octagonal satellites to the nave at two successive heights.
    for (const dz of [-1, 1]) {
      const length = reach - Math.floor(width * .137)
      const zz = keep + dz * Math.floor(width * .085)
      for (let i = 0; i <= length; i++) {
        const fraction = i / length
        const level = rise + h + Math.floor(.70 * h * fraction * fraction)
        p.box(outer - s * i, level, zz - 2, outer - s * i, level + 3, zz + 2, Block.BlueSlate)
        if (i % 12 === 0) p.cell(outer - s * i, level + 4, zz, Block.Rimeglass)
      }
      drum(p, outer, zz, rise, r - 1, h + 4, Block.BlackfrostIron)
      blade(p, outer, rise + h + 3, zz, h + 9, r - 3, s * 4)
    }
    p.box(outer, rise, keep - Math.floor(width * .14), outer, rise + h, front, Block.BlackfrostIron)
    p.box(outer - s * 4, rise + h, keep - Math.floor(width * .14), outer, rise + h, front, Block.BlueSlate)
    // Descend from the parapet to the interior of the gate court.
    for (let i = 0; i <= h; i++) {
      p.box(outer - s * 6, rise + i, front - h - 8 + i, outer - s * 4, rise + i, front - h - 8 + i,
        Block.SlateAshlarStairs + p.rotation)
    }
    p.box(outer - s * 6, rise + h, front - 8, outer, rise + h, front - 4, Block.BlueSlate)
  }
  arch(p, 0, rise, front, gate, h - gate)
}
