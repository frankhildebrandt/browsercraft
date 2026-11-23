import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'
import type { LightEmission } from '../../../light'

const fjordLight: LightEmission = {
  kind: 'glow', color: 0xffad65, reach: 18, power: 12, height: .65,
  distant: { color: [1, .52, .25], core: [3.2, 2.0, 1.12] },
}

export default new DecorativeBlock(Block.FjordBeacon, 'Windlaterne', '#8c6852', {
  category: 'light', pattern: 'signal', light: fjordLight, harvestByHand: true,
  shape: [
    [[.20, 0, .20], [.80, .16, .80]], [[.29, .16, .29], [.71, .78, .71]],
    [[.19, .78, .19], [.81, .92, .81]], [[.36, .92, .36], [.64, 1, .64]],
  ], ingredients: [[Block.TarredTimber, 1], [Item.IronIngot, 1], [Item.Crystal, 1]],
})
