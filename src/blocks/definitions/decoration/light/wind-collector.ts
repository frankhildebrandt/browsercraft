import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.WindCollector, 'Windsammler', '#6bcae9', {
  category: 'light', pattern: 'signal',
  shape: [
    [[.13, 0, .13], [.87, .2, .87]], [[.39, .2, .39], [.61, .53, .61]],
    [[.22, .49, .22], [.78, .75, .78]], [[.1, .58, .34], [.9, .66, .66]], [[.34, .58, .1], [.66, .66, .9]],
    [[.42, .72, .42], [.58, .94, .58]],
  ],
  light: { kind: 'glow', color: 0x67d0eb, reach: 18, power: 5, height: .7, windGain: 2.4,
    particles: { color: [.55, 1.98, 2.65] }, distant: { color: [.36, .85, 1], core: [1, 2.12, 2.8] } },
  ingredients: [[Item.StormRivet, 1], [Block.OxidizedCopper, 2], [Item.Crystal, 1]],
})
