import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'
import type { LightEmission } from '../../../light'

const sulfurLight: LightEmission = {
  kind: 'glow', color: 0xb0e553, reach: 15, power: 10, height: .46,
  distant: { color: [.55, 1, .15], core: [1.65, 2.8, .83] },
}

export default new DecorativeBlock(Block.SulfurGlass, 'Schwefelglas', '#778632', {
  category: 'light', pattern: 'sulfurVeins', light: sulfurLight, output: 2,
  ingredients: [[Block.Obsidian, 1], [Block.Sulfur, 2]],
})
