import { Block } from '../../../../world/block-ids'
import { FloraBlock } from '../../../families/flora-block'
import { sporeLight } from '../flora/moonbell'

export default new FloraBlock(Block.GroundSpore, 'Glutsporling', '#f68bce', {
  pattern: 'veil', light: sporeLight,
  shape: [
    [[0.42, 0, 0.42], [0.57, 0.35, 0.57]],
    [[0.21, 0.31, 0.26], [0.79, 0.48, 0.73]],
    [[0.31, 0.48, 0.34], [0.69, 0.59, 0.64]],
    [[0.43, 0.58, 0.43], [0.55, 0.67, 0.55]],
  ],
})
