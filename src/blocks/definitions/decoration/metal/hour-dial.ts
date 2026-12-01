import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.HourDial, 'Stundentafel', '#b89155', {
  category: 'metal', pattern: 'metal', top: 'weatherDial', inspection: 'sundial',
  shape: [
    [[.16, 0, .16], [.84, .13, .84]], [[.24, .13, .24], [.76, .21, .76]],
    [[.36, .21, .36], [.64, .48, .64]], [[.24, .48, .24], [.76, .55, .76]],
    [[.04, .55, .04], [.96, .64, .96]],
    [[.46, .64, .30], [.54, .71, .71]], [[.46, .71, .37], [.54, .78, .71]],
    [[.46, .78, .44], [.54, .85, .71]], [[.46, .85, .51], [.54, .92, .71]],
    [[.46, .92, .58], [.54, .99, .71]],
  ],
})
