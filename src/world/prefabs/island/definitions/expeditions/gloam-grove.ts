import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'

export default definePrefab({ id: 'expedition-gloam-grove', name: 'Lichterhain', site: 'forest', family: 'expedition-grove',
  profile: { width: 5, length: 5, height: 5, groundProbeReach: 7 }, trimOffset: 1, landmark: true }, p => {
  const glow = p.appearance('Unterwuchs', ['Mondkelche', 'Glutsporlinge']) === 'Mondkelche' ? Block.Moonbell : Block.GroundSpore
  p.foundation(4, 4, p.palette.stone)
  p.box(-1, 0, -4, 1, 0, 4, Block.Moss)
  p.box(-4, 0, -1, 4, 0, 1, Block.Moss)
  for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) {
    const height = 2 + Math.floor(p.roll(90, x, z) * 4)
    p.box(x, 1, z, x, height, z, p.palette.beam)
    p.box(x - 1, height, z - 1, x + 1, height, z + 1, Block.RootWicker)
    p.cell(x, height + 1, z, glow)
    p.cell(x / 3 * 2, 1, z, glow)
  }
  p.cell(0, 1, 0, Block.ChartPlinth)
  p.cell(0, 2, 0, Block.Moonbell)
})
