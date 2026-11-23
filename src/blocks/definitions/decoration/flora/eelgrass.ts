import { Block } from '../../../../world/block-ids'
import { FloraBlock } from '../../../families/flora-block'

export default new FloraBlock(Block.Eelgrass, 'Seegrasbüschel', '#62835f', {
  pattern: 'fronds', aquatic: true,
  shape: [
    [[.24, 0, .34], [.31, .43, .45]],
    [[.19, .38, .34], [.26, .65, .45]],
    [[.46, 0, .48], [.53, .81, .59]],
    [[.66, 0, .54], [.74, .34, .66]],
    [[.72, .32, .54], [.83, .56, .66]],
  ],
})
