import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'

export default definePrefab({ id: 'rift-split-needle', name: 'Gespaltene Brandnadel', site: 'mountain', family: 'rift-needle', landmark: true,
  profile: { width: 4, length: 4, height: 10, groundProbeReach: 6 }, trimOffset: 3 }, p => {
  const height = p.appearance('Kammhöhe', [9, 12, 15])
  p.foundation(3, 3, Block.GlassScree)
  for (const side of [-1, 1]) {
    const top = height - (side < 0 ? 2 : 0)
    p.box(side * 2, 1, -2, side * 2, top, 2, Block.SlagBrick)
    p.box(side * 3, 1, -1, side * 3, top - 4, 1, Block.ScarRock)
    p.box(side * 2, 2, 2, side * 2, top - 1, 2, Block.ScorchedKeystone)
    p.cell(side * 2, top + 1, 0, Block.SulfurGlass)
    p.cell(side * 2, 1, 3, Block.SulfurGlass)
  }
  p.box(-2, 4, -1, 2, 4, 1, Block.SlagBrick)
  p.cell(0, 5, 0, Block.SulfurGlass)
})
