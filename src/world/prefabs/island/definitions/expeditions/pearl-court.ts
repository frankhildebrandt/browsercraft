import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'

export default definePrefab({ id: 'expedition-pearl-court', name: 'Versunkener Perlenhof', site: 'reef', family: 'expedition-reef',
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 6 }, trimOffset: 1, landmark: true }, p => {
  const border = p.appearance('Mosaik', ['Gezeitenwellen', 'Muschelband']) === 'Gezeitenwellen' ? Block.TideMosaic : Block.ShellRelief
  p.foundation(4, 3, Block.TideLimestone)
  p.box(-2, 0, -2, 2, 0, 2, border)
  p.box(-2, 1, -2, 2, 1, -2, Block.StoneHalf)
  for (const [x, z] of [[-3, -2], [3, -2], [-3, 2], [3, 2]]) {
    const height = z < 0 || p.roll(28, x, z) > .55 ? 4 : 2
    p.box(x, 1, z, x, height, z, Block.TideLimestone)
    if (height === 4) p.cell(x + (x < 0 ? 1 : -1), height, z, Block.ShellRelief)
    p.cell(x + (x > 0 ? -1 : 1), 1, z, Block.TideBlossom)
  }
  p.cell(0, 1, 0, Block.DriftPearl)
  p.cell(1, 1, -2, Block.DriftPearl)
})
