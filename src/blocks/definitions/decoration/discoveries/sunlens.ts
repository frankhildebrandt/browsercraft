import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'
import type { LightEmission } from '../../../light'

const sunlensLight: LightEmission = {
  kind: 'glow', color: 0xffbb6d, reach: 14, power: 8, height: .65,
  distant: { color: [1, .59, .26], core: [2.8, 1.7, .92] },
}

export default new DecorativeBlock(Block.Sunlens, 'Sonnenlinse', '#f0bb67', {
  category: 'light', pattern: 'lens', harvestByHand: true, light: sunlensLight, drop: Item.Sunprism,
  ingredients: [[Item.Sunprism, 1], [Item.CopperIngot, 1]],
  shape: [
    [[.12, 0, .12], [.88, .16, .88]], [[.26, .16, .26], [.74, .83, .74]],
    [[.17, .33, .33], [.83, .68, .67]], [[.35, .82, .35], [.65, .97, .65]],
  ],
})
