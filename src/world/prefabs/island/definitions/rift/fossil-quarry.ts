import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'

export default definePrefab({ id: 'rift-fossil-quarry', name: 'Rippenfeld', site: 'field', family: 'rift-quarry', landmark: true,
  profile: { width: 5, length: 8, height: 5, groundProbeReach: 9 }, trimOffset: 2 }, p => {
  const ribs = p.appearance('Freigelegte Rippenpaare', [3, 4, 5])
  p.box(-2, 0, -p.length, 2, 0, p.length, Block.RedDust)
  for (let i = 0; i < ribs; i++) {
    const z = (i - 2) * 3
    p.post(0, 0, z, Block.FossilRib)
    for (const side of [-1, 1]) {
      const base = side * 3
      p.post(base, 2, z, Block.FossilRib)
      p.box(Math.min(base, side * 2), 3, z, Math.max(base, side * 2), 3, z, Block.FossilRib)
      if (p.roll(37, side, z) < .65) {
        p.cell(side * 2, 4, z, Block.FossilRib)
        p.cell(side, 4, z, Block.FossilRib)
      }
    }
  }
  p.cell(-2, 1, p.length - 1, Block.FreightCrate)
  p.cell(2, 1, p.length - 1, Block.SulfurGlass)
})
