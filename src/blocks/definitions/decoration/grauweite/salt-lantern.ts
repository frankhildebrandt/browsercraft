import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SaltLantern, 'Salzlaterne', '#6baba0', {
  category: 'light', pattern: 'saltCrystal', harvestByHand: true, output: 2,
  ingredients: [[Block.ShellGravel, 2], [Item.Crystal, 1]],
  shape: [[[.18, 0, .18], [.82, .18, .82]], [[.30, .18, .30], [.70, .84, .70]], [[.21, .84, .21], [.79, 1, .79]]],
  light: { kind: 'glow', color: 0x75d8c8, reach: 15, power: 10, height: .49, tintSurface: true,
    distant: { color: [.39, .91, .81], core: [1.0, 2.0, 1.74] } },
})
