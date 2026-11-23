import { sporeLight } from './moonbell'
import { Block } from '../../../../world/block-ids'
import { FloraBlock } from '../../../families/flora-block'

export default new FloraBlock(Block.VeilMushroom, 'Schleierleuchtling', '#bb80e2', {
  pattern: 'veil', light: sporeLight,
  shape: [
    [[.44, 0, .44], [.57, .53, .58]],
    [[.19, .51, .21], [.80, .65, .79]],
    [[.28, .65, .31], [.71, .76, .70]],
    [[.20, 0, .65], [.29, .26, .74]],
    [[.13, .26, .57], [.38, .37, .83]],
  ],
})
