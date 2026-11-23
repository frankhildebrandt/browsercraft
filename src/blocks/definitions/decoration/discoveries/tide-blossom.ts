import { Block } from '../../../../world/block-ids'
import { FloraBlock } from '../../../families/flora-block'
import { bloomLight } from '../flora/starwort'

export default new FloraBlock(Block.TideBlossom, 'Gezeitenblüte', '#79cecc', {
  pattern: 'starwort', light: bloomLight, aquatic: true,
  shape: [
    [[0.43, 0, 0.43], [0.57, 0.46, 0.57]],
    [[0.14, 0.37, 0.43], [0.86, 0.47, 0.57]],
    [[0.43, 0.37, 0.14], [0.57, 0.47, 0.86]],
    [[0.34, 0.47, 0.34], [0.66, 0.6, 0.66]],
  ],
})
