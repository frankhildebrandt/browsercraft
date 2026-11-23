import { bloomLight } from './starwort'
import { Block } from '../../../../world/block-ids'
import { FloraBlock } from '../../../families/flora-block'

export default new FloraBlock(Block.GlowMoss, 'Leuchtmoos', '#72c88c', {
  pattern: 'glowMoss', light: bloomLight,
  shape: [
    [[.14, 0, .29], [.83, .08, .69]],
    [[.24, .08, .34], [.60, .17, .48]],
    [[.55, .08, .49], [.80, .15, .61]],
    [[.17, .08, .54], [.37, .12, .71]],
  ],
})
