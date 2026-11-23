import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'

export default definePrefab({ id: 'fjord-drowned-mooring', name: 'Versunkener Kettenkai', site: 'reef', family: 'fjord-reef', landmark: true,
  profile: { width: 4, length: 5, height: 4, groundProbeReach: 7 }, trimOffset: 0 }, p => {
  const state = p.appearance('Zustand', ['Abgerissen', 'Verschüttet'])
  p.foundation(4, 4, Block.FjordStonework)
  p.box(-4, 1, -4, 4, 1, -4, Block.KnotworkStone)
  for (const side of [-1, 1]) {
    p.box(side * 3, 1, -2, side * 3, 2, 1, Block.TarredTimber)
    p.box(side * 3, 3, -1, side * 3, 4, -1, Block.IronFence)
    p.cell(side * 3, 1, 3, Block.TideBlossom)
  }
  p.cell(state === 'Abgerissen' ? 2 : -2, 1, -1, Block.DriftPearl)
  p.cell(1, 1, 3, Block.FjordShingle)
})
